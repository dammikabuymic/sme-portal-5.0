import { Hono } from 'hono';
import { globalProviderRegistry } from '../../providers/registry';
import { logSanitizedEvent, getNeonSql, getCachedDb, readDatabase, isUseNeon } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { CheckoutService } from '../../services/checkoutService';
import { ProductService } from '../../services/productService';
import { tenantContextMiddleware, getTenantFromDb, getDefaultTenant, clearTenantEntitlementCache, requireFeature, requireOnboardingCompleted, updateTenantRecord, TenantContext, HonoTenantEnv, resolveTenantOnboardingState, rejectSuperAdminBusinessOp, optionalAuthIdentityMiddleware, resolveStrictCallerTenant } from '../../middleware/tenantGuard';
import { getAllTenantsInStore } from '../../middleware/tenantStore';
import { IAMService } from '../../services/iamService';
import { sanitizeProductContract } from './sanitizeProduct';
import { EdgeAuthService } from '../../../services/authService';
import { rateLimit, claimIdempotencyKey, completeIdempotencyKey } from '../../security/rateLimiter';
import { CatalogRepository } from '../../database/repositories/catalogRepository';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { getCategoryCache, getCategoryCacheStats } from '../../core/categoryCache';
import {
  normalizeAdminViewMode,
  isModeWithinCeiling,
  clampAdminViewMode,
  resolveAdminWorkspaceState,
  getPackageCeilingViewMode
} from '../../../utils/adminViewMode';
import { registerCheckoutRoutes } from './checkoutRoutes';
import { registerCatalogRoutes } from './catalogRoutes';
import { registerPaymentLogisticsRoutes } from './paymentLogisticsRoutes';
import { registerCouponValidationRoutes } from './couponValidationRoutes';
import { registerNewsletterRoutes } from './newsletterRoutes';
import { registerSliderRoutes } from './sliderRoutes';
import { registerInquiriesAndReturnsRoutes } from './inquiriesAndReturnsRoutes';
import { registerBankSlipRoutes } from './bankSlipRoutes';

export { sanitizeProductContract, registerCatalogRoutes, registerPaymentLogisticsRoutes, registerCouponValidationRoutes, registerNewsletterRoutes, registerSliderRoutes, registerInquiriesAndReturnsRoutes, registerBankSlipRoutes };

export function createCommerceRouter() {
  const router = new Hono<HonoTenantEnv>();

  // GET /config/public - Edge-Cached Public Storefront Configuration
  router.get('/config/public', async (c) => {
    try {
      const tenantId = c.req.header('x-tenant-id') || c.req.query('tenantId') || 'TNT-DEF-001';
      const onboardingResolution = await resolveTenantOnboardingState(tenantId);
      if (onboardingResolution.unavailable) {
        c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return c.json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          reason: onboardingResolution.reason,
          message: onboardingResolution.message
        }, 503);
      }

      if (!onboardingResolution.completed) {
        c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return c.json({
          success: true,
          storefrontSetupRequired: true,
          onboardingStatus: onboardingResolution.status || 'PENDING_SETUP',
          title: { en: 'Store Setup in Progress', si: 'වෙළඳසැල සැකසෙමින් පවතී', ta: 'கடை அமைப்பு நடைபெறுகிறது' },
          currency: 'LKR'
        }, 200);
      }

      c.header('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=300');
      const db = getCachedDb() || readDatabase();
      const cfg = db?.config || {};
      return c.json({
        success: true,
        storefrontSetupRequired: false,
        onboardingStatus: onboardingResolution.status,
        title: cfg.title,
        storeName: cfg.storeName,
        businessName: cfg.businessName,
        currency: cfg.currency || 'LKR',
        language: cfg.language || cfg.defaultLanguage || 'en',
        industry: cfg.industry || '',
        layoutTemplate: cfg.layoutTemplate,
        contactEmail: cfg.contactEmail,
        contactPhone: cfg.contactPhone,
        address: cfg.contactAddress || cfg.address,
        heroTitle: cfg.heroTitle || cfg.heroSlogan,
        heroSubtitle: cfg.heroSubtitle || cfg.heroSubtext,
        heroBadge: cfg.heroBadge,
        aboutTitle: cfg.aboutTitle,
        aboutDescription: cfg.aboutDescription || cfg.aboutText,
        aboutImage: cfg.aboutImage,
        paymentConfig: {
          acceptCod: cfg.paymentConfig?.acceptCod ?? true,
          acceptBankTransfer: cfg.paymentConfig?.acceptBankTransfer ?? true,
          acceptCard: cfg.paymentConfig?.acceptCard ?? true
        }
      }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_CONFIG_FAILED', message: err.message }, 500);
    }
  });

  // Mount modular high-security rate-limited coupon validation routes
  registerCouponValidationRoutes(router);

  // Mount modular catalog routes (products and categories with edge-caching)
  registerCatalogRoutes(router);

  // GET /tenant/entitlements - Fetch tenant tiering & feature flags
  router.get('/tenant/entitlements', tenantContextMiddleware, async (c) => {
    const tenant = c.get('tenant') as TenantContext;
    return c.json({
      success: true,
      tenant
    }, 200);
  });

  // GET /tenant/workspace-view - Authoritative workspace view mode & package/trial lock status
  router.get(
    '/tenant/workspace-view',
    EdgeAuthService.middleware('Staff'),
    async (c) => {
      c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      const authUser = (c.get('jwtPayload') || c.get('user')) as any;
      const isSuperAdmin = authUser?.role === 'SuperAdmin';
      let targetTenantId = '';

      if (isSuperAdmin) {
        const rawTenant = c.req.header('x-tenant-id') || c.req.query('tenantId') || authUser?.tenantId || 'default-tenant';
        targetTenantId = resolveCanonicalTenantId(rawTenant);
      } else {
        try {
          const callerRes = resolveStrictCallerTenant({
            user: authUser,
            headerTenant: c.req.header('x-tenant-id'),
            queryTenant: c.req.query('tenantId')
          });
          targetTenantId = callerRes.tenantId;
        } catch (err: any) {
          return c.json({
            success: false,
            code: err?.code || 'CROSS_TENANT_FORBIDDEN',
            error: err?.message || 'Access denied.'
          }, (err?.status || 403) as any);
        }
      }

      const tenant = await getTenantFromDb(targetTenantId);
      if (!tenant) {
        return c.json({ success: false, code: 'INVALID_TENANT', error: 'Tenant not found.' }, 404);
      }
      const existingCfg = await ConfigurationRepository.getConfig(resolveCanonicalTenantId(tenant.id)).catch(() => ({}));
      const workspaceState = resolveAdminWorkspaceState({ config: existingCfg, tenant });
      return c.json({
        success: true,
        tenantId: resolveCanonicalTenantId(tenant.id),
        workspaceState,
        ...(isSuperAdmin ? { tenant } : {})
      }, 200);
    }
  );

  // GET /tenant/workspace-policies - SuperAdmin batch overview of store admin workspace view policies
  router.get(
    '/tenant/workspace-policies',
    EdgeAuthService.middleware('SuperAdmin'),
    async (c) => {
      c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      const queryIdsRaw = c.req.query('tenantIds') || '';
      const candidateIds = new Set<string>(['TNT-DEF-001']);
      queryIdsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((id) => candidateIds.add(resolveCanonicalTenantId(id)));

      getAllTenantsInStore().forEach((t) => {
        if (t?.id) candidateIds.add(resolveCanonicalTenantId(t.id));
      });

      const users = await IAMService.listUsers({ role: 'MerchantAdmin' }).catch(() => []);
      for (const u of users) {
        const rawTid = (u as any).tenant_id || (u as any).tenantId;
        if (rawTid) candidateIds.add(resolveCanonicalTenantId(String(rawTid)));
      }

      const policies: Record<string, any> = {};
      for (const tid of candidateIds) {
        const tenant = await getTenantFromDb(tid).catch(() => null);
        if (!tenant) continue;
        const cfg = await ConfigurationRepository.getConfig(tid).catch(() => ({}));
        const ws = resolveAdminWorkspaceState({ config: cfg, tenant });
        policies[tid] = {
          tenantId: tid,
          name: tenant.name,
          planType: ws.packagePlan,
          activeMode: ws.activeMode,
          maxAllowedMode: ws.maxAllowedMode,
          isLockedBySuperAdmin: ws.isLockedBySuperAdmin,
          isTrialExpired: ws.isTrialExpired,
          commitmentExtended: ws.commitmentExtended,
          trialEndsAt: ws.trialEndsAt,
          trialDaysRemaining: ws.trialDaysRemaining
        };
      }

      return c.json({
        success: true,
        policies
      }, 200);
    }
  );

  // POST /tenant/workspace-view - MerchantAdmin switches workspace view within package & SuperAdmin entitlements
  router.post(
    '/tenant/workspace-view',
    EdgeAuthService.middleware('MerchantAdmin'),
    rejectSuperAdminBusinessOp('SuperAdmin must configure vendor workspace views via central vendor controls.'),
    requireOnboardingCompleted(),
    async (c) => {
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ success: false, code: 'INVALID_JSON', error: 'Invalid workspace view payload.' }, 400);
      }

      const requestedMode = normalizeAdminViewMode(body?.viewMode || body?.adminViewMode);
      if (!requestedMode) {
        return c.json({
          success: false,
          code: 'INVALID_VIEW_MODE',
          error: "Invalid workspace view mode. Allowed values: 'basic', 'moderate', 'complete'."
        }, 400);
      }

      const authUser = (c.get('jwtPayload') || c.get('user')) as any;
      let callerTenantId = '';
      try {
        const callerRes = resolveStrictCallerTenant({
          user: authUser,
          headerTenant: c.req.header('x-tenant-id'),
          queryTenant: c.req.query('tenantId'),
          bodyTenant: body?.tenantId
        });
        callerTenantId = callerRes.tenantId;
      } catch (err: any) {
        return c.json({
          success: false,
          code: err?.code || 'CROSS_TENANT_FORBIDDEN',
          error: err?.message || 'Access denied.'
        }, (err?.status || 403) as any);
      }

      const canonicalTenantId = resolveCanonicalTenantId(callerTenantId);
      const tenant = await getTenantFromDb(canonicalTenantId);
      if (!tenant) {
        return c.json({ success: false, code: 'INVALID_TENANT', error: 'Tenant not found.' }, 404);
      }

      const existingCfg = await ConfigurationRepository.getConfig(canonicalTenantId).catch(() => ({}));
      const currentResolved = resolveAdminWorkspaceState({ config: existingCfg, tenant });

      if (currentResolved.isTrialExpired && requestedMode !== 'basic') {
        return c.json({
          success: false,
          code: 'TRIAL_EXPIRED_LOCKED',
          error: 'Free trial has ended without commitment extension. Workspace is restricted to Basic Function View.',
          workspaceState: currentResolved
        }, 403);
      }

      if (currentResolved.isLockedBySuperAdmin && requestedMode !== currentResolved.activeMode) {
        return c.json({
          success: false,
          code: 'ADMIN_VIEW_MODE_LOCKED',
          error: 'Workspace view mode has been locked by Platform Super Admin.',
          workspaceState: currentResolved
        }, 403);
      }

      if (!isModeWithinCeiling(requestedMode, currentResolved.maxAllowedMode)) {
        return c.json({
          success: false,
          code: 'ADMIN_VIEW_RESTRICTED',
          error: `Super Admin has restricted this workspace to '${currentResolved.maxAllowedMode}' view. Contact Platform Super Admin to unlock '${requestedMode}' view.`,
          workspaceState: currentResolved
        }, 403);
      }

      const updatedTenant = await updateTenantRecord({
        ...tenant,
        adminViewMode: requestedMode,
        features: {
          ...tenant.features,
          adminViewMode: requestedMode
        }
      });

      const savedCfg = await ConfigurationRepository.updateConfig({
        adminViewMode: requestedMode
      }, canonicalTenantId, {
        actorId: authUser?.id ? String(authUser.id) : undefined,
        actorEmail: authUser?.email ? String(authUser.email) : undefined,
        actorRole: authUser?.role || 'MerchantAdmin',
        reason: `Merchant switched admin workspace view to '${requestedMode}'`
      }).catch(() => ({ ...(existingCfg || {}), adminViewMode: requestedMode }));

      const nextState = resolveAdminWorkspaceState({ config: savedCfg, tenant: updatedTenant });

      return c.json({
        success: true,
        adminViewMode: nextState.activeMode,
        workspaceState: nextState
      }, 200);
    }
  );

  // POST /tenant/update - Update tenant entitlements (SuperAdmin only)
  router.post('/tenant/update', EdgeAuthService.middleware('SuperAdmin'), async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid tenant update payload.' }, 400);
    }
    if (!body || !body.id) {
      return c.json({ error: 'MISSING_TENANT_ID', message: 'Tenant id is required.' }, 400);
    }
    const canonicalReqId = resolveCanonicalTenantId(body.id);
    const existingTenant = await getTenantFromDb(canonicalReqId).catch(() => null);
    const baseTenant = existingTenant || getDefaultTenant(canonicalReqId);
    const mergedFeatures = {
      ...(baseTenant.features || {}),
      ...(body.features || {})
    };
    const nextMaxView = normalizeAdminViewMode(body.maxAdminViewMode ?? mergedFeatures.maxAdminViewMode);
    const rawNextAdminView = normalizeAdminViewMode(body.adminViewMode ?? mergedFeatures.adminViewMode);
    const effectiveMaxForClamp = nextMaxView || normalizeAdminViewMode(baseTenant.maxAdminViewMode) || 'complete';
    const nextAdminView = rawNextAdminView
      ? clampAdminViewMode(rawNextAdminView, effectiveMaxForClamp)
      : (nextMaxView && baseTenant.adminViewMode
          ? clampAdminViewMode(baseTenant.adminViewMode, nextMaxView)
          : undefined);

    const nextLocked = body.adminViewLocked !== undefined
      ? Boolean(body.adminViewLocked)
      : (mergedFeatures.adminViewLocked !== undefined ? Boolean(mergedFeatures.adminViewLocked) : undefined);
    const nextCommitment = body.commitmentExtended !== undefined
      ? Boolean(body.commitmentExtended)
      : (mergedFeatures.commitmentExtended !== undefined ? Boolean(mergedFeatures.commitmentExtended) : undefined);

    let nextTrialEndsAt = body.trialEndsAt ?? baseTenant.trialEndsAt;
    const extendDaysNum = Number(body.extendTrialDays);
    if (Number.isFinite(extendDaysNum) && extendDaysNum > 0) {
      const currentMs = nextTrialEndsAt ? new Date(nextTrialEndsAt as any).getTime() : 0;
      const baseMs = Number.isFinite(currentMs) ? Math.max(Date.now(), currentMs) : Date.now();
      nextTrialEndsAt = new Date(baseMs + extendDaysNum * 86400 * 1000).toISOString();
    }

    const updated = await updateTenantRecord({
      ...baseTenant,
      ...body,
      id: baseTenant.id,
      trialEndsAt: nextTrialEndsAt,
      features: {
        ...mergedFeatures,
        ...(nextAdminView ? { adminViewMode: nextAdminView } : {}),
        ...(nextMaxView ? { maxAdminViewMode: nextMaxView } : {}),
        ...(nextLocked !== undefined ? { adminViewLocked: nextLocked } : {}),
        ...(nextCommitment !== undefined ? { commitmentExtended: nextCommitment } : {})
      },
      ...(nextAdminView ? { adminViewMode: nextAdminView } : {}),
      ...(nextMaxView ? { maxAdminViewMode: nextMaxView } : {}),
      ...(nextLocked !== undefined ? { adminViewLocked: nextLocked } : {}),
      ...(nextCommitment !== undefined ? { commitmentExtended: nextCommitment } : {})
    });
    const canonicalTenantId = resolveCanonicalTenantId(updated.id);
    clearTenantEntitlementCache(canonicalTenantId);

    let nextWorkspaceState: any = null;
    try {
      const existingCfg = await ConfigurationRepository.getConfig(canonicalTenantId).catch(() => ({}));
      const pkgPlan = updated.planType || 'free_trial';
      const defaultCeiling = getPackageCeilingViewMode(pkgPlan);
      const effectiveMax = nextMaxView || normalizeAdminViewMode(existingCfg?.adminWorkspacePolicy?.maxAllowedViewMode) || defaultCeiling;
      const effectivePolicy = {
        ...(existingCfg?.adminWorkspacePolicy || {}),
        packagePlan: pkgPlan,
        maxAllowedViewMode: effectiveMax,
        lockedBySuperAdmin: nextLocked ?? existingCfg?.adminWorkspacePolicy?.lockedBySuperAdmin ?? false,
        lockedMode: (nextLocked ?? existingCfg?.adminWorkspacePolicy?.lockedBySuperAdmin)
          ? (nextAdminView || updated.adminViewMode || 'basic')
          : undefined,
        commitmentExtended: nextCommitment ?? existingCfg?.adminWorkspacePolicy?.commitmentExtended ?? (pkgPlan !== 'free_trial'),
        trialEndsAt: (() => {
          const d = updated.trialEndsAt ? new Date(updated.trialEndsAt) : null;
          return (d && !Number.isNaN(d.getTime())) ? d.toISOString() : undefined;
        })(),
        updatedBy: 'SuperAdmin',
        updatedAt: new Date().toISOString()
      };
      nextWorkspaceState = resolveAdminWorkspaceState({
        config: { ...existingCfg, adminViewMode: nextAdminView ?? existingCfg?.adminViewMode, adminWorkspacePolicy: effectivePolicy },
        tenant: updated
      });
      await ConfigurationRepository.updateConfig({
        featureLimits: {
          ...(existingCfg?.featureLimits || {}),
          products: updated.maxProducts,
          couriers: updated.maxCouriers,
          ...(updated.maxBanners !== undefined ? { banners: updated.maxBanners } : {})
        },
        adminViewMode: nextWorkspaceState.activeMode,
        adminWorkspacePolicy: effectivePolicy
      }, canonicalTenantId, { bypassOnboardingForSystemOp: true, operationMode: 'SYSTEM_UPDATE', actorRole: 'SuperAdmin' });
    } catch (cfgSyncErr: any) {
      console.warn('[CommerceRouter] Tenant config limits sync notice:', cfgSyncErr.message);
    }
    return c.json({
      success: true,
      tenant: updated,
      ...(nextWorkspaceState ? { workspaceState: nextWorkspaceState } : {})
    }, 200);
  });

  // Feature-gated commercial endpoints (enforced server-side)
  router.post('/features/booking', optionalAuthIdentityMiddleware, rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant booking operations.'), requireOnboardingCompleted(), tenantContextMiddleware, requireFeature('serviceBooking'), async (c) => {
    return c.json({ success: true, message: 'Service booking appointment slot reserved.' }, 200);
  });

  router.post('/features/quotes', optionalAuthIdentityMiddleware, rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant quote operations.'), requireOnboardingCompleted(), tenantContextMiddleware, requireFeature('b2bQuotes'), async (c) => {
    return c.json({ success: true, message: 'B2B RFQ quotation submitted.' }, 200);
  });

  router.post('/features/bnpl', optionalAuthIdentityMiddleware, rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant BNPL operations.'), requireOnboardingCompleted(), tenantContextMiddleware, requireFeature('bnplWidgets'), async (c) => {
    return c.json({ success: true, message: 'BNPL installment schedule calculated.' }, 200);
  });

  router.get('/features/remittance', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant remittance operations.'), requireOnboardingCompleted(), tenantContextMiddleware, requireFeature('codRemittance'), async (c) => {
    return c.json({ success: true, message: 'COD courier remittance ledger retrieved.' }, 200);
  });

  router.post('/features/sms-gateway', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant SMS gateway operations.'), requireOnboardingCompleted(), tenantContextMiddleware, requireFeature('customSmsGateway'), async (c) => {
    return c.json({ success: true, message: 'Custom telco SMS gateway configuration verified.' }, 200);
  });

  // Mount modular checkout & coupon validation endpoints
  registerCheckoutRoutes(router as any);

  // Mount modular payment & logistics routes
  registerPaymentLogisticsRoutes(router);

  // Mount bank slip evidence upload, reconciliation, verification & retention routes
  registerBankSlipRoutes(router);

  // Mount newsletter & subscription endpoints
  registerNewsletterRoutes(router as any);

  // Mount hero slider entitlement & trial endpoints
  registerSliderRoutes(router as any);

  // Mount inquiries & customer returns endpoints
  registerInquiriesAndReturnsRoutes(router as any);

  return router;
}
