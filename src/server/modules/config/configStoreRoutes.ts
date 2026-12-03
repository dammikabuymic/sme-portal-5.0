import { Hono } from 'hono';
import { adaptHandler, readDatabase, getNeonSql, isUseNeon } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';
import { getFeatureFlagsFromDb } from '../registry/featureFlags';
import { CANONICAL_DEFAULT_TENANT_ID, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  requireOnboardingCompleted,
  resolveTenantOnboardingState,
  rejectSuperAdminBusinessOp,
  tenantContextMiddleware,
  HonoTenantEnv,
  TenantContext
} from '../../middleware/tenantGuard';
import { normalizeAdminViewMode, resolveAdminWorkspaceState } from '../../../utils/adminViewMode';

const SENSITIVE_CONFIG_KEYS = [
  'licenseKey', 'geminiApiKey', 'payhereSecret', 'centralUpgradeSecret',
  'payhereMerchantSecret', 'payhereWebhookSecret', 'webxpaySecretKey', 'kokoSecretKey', 'genieApiKey',
  'cloudinaryApiSecret', 'jwtSecret', 'adminPassword', 'smtpPassword',
  'webhookSecret', 'merchantSecret', 'superadminPassword', 'databaseUrl', 'neonDatabaseUrl'
];

function stripSensitiveConfigKeys(cfg: Record<string, any>): Record<string, any> {
  const copy = { ...(cfg || {}) };
  for (const k of SENSITIVE_CONFIG_KEYS) {
    delete copy[k];
  }
  return copy;
}

export function registerConfigStoreRoutes(router: Hono<HonoTenantEnv>): void {
  router.get('/config', adaptHandler(async (req, res) => {
    try {
      let authUser: any = null;
      const authHeader = req.header('Authorization');
      let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : undefined;
      if (!token) {
        const cookieHeader = req.header('cookie') || '';
        const match = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
        if (match) {
          try {
            token = decodeURIComponent(match[1]);
          } catch {
            token = match[1];
          }
        }
      }
      if (token) {
        authUser = await EdgeAuthService.verifyToken(token).catch(() => null);
      }
      const tenantId = (authUser && authUser.role !== 'SuperAdmin' && authUser.tenantId)
        ? authUser.tenantId
        : (req.header('x-tenant-id') || req.query?.tenantId || 'TNT-DEF-001');
      const onboardingResolution = await resolveTenantOnboardingState(tenantId);
      const onboardingStatus = onboardingResolution.status;

      if (onboardingResolution.unavailable && authUser?.role !== 'SuperAdmin') {
        return res.status(503).json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          reason: onboardingResolution.reason,
          message: onboardingResolution.message
        });
      }

      if (!onboardingResolution.completed && authUser?.role !== 'SuperAdmin') {
        return res.json({
          success: true,
          storefrontSetupRequired: true,
          onboardingStatus: onboardingStatus || 'PENDING_SETUP',
          config: {
            title: { en: 'Store Setup in Progress', si: 'වෙළඳසැල සැකසෙමින් පවතී', ta: 'கடை அமைப்பு நடைபெறுகிறது' },
            storefrontSetupRequired: true,
            onboardingStatus: onboardingStatus || 'PENDING_SETUP',
            currency: 'LKR',
            language: 'en'
          },
          systemConfiguration: []
        });
      }

      const config = await ConfigurationRepository.getConfig(tenantId);
      const systemConfiguration = await ConfigurationRepository.getSystemConfiguration();
      const rawDb = readDatabase();
      const authoritativeFlags = await getFeatureFlagsFromDb(
        isUseNeon() ? getNeonSql() : null,
        config?.featureFlags || rawDb?.config?.featureFlags
      ).catch(() => config?.featureFlags || rawDb?.config?.featureFlags);

      const configToSend = stripSensitiveConfigKeys({
        ...(config || {}),
        ...(Array.isArray(authoritativeFlags) ? { featureFlags: authoritativeFlags } : {}),
        ...(onboardingStatus ? { onboardingStatus } : {}),
        storefrontSetupRequired: !onboardingResolution.completed
      });

      res.json({
        success: true,
        config: configToSend,
        systemConfiguration: systemConfiguration || []
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to read store configuration', details: err.message });
    }
  }));

  router.post('/config', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant store configuration.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    try {
      let updateData: any = {};
      try {
        updateData = await c.req.json();
      } catch {
        return c.json({ success: false, error: 'INVALID_JSON', message: 'Invalid configuration JSON payload.' }, 400);
      }
      const tenant = c.get('tenant') as TenantContext;
      const canonicalTenantId = tenant?.id ? resolveCanonicalTenantId(tenant.id) : '';
      if (!canonicalTenantId) {
        return c.json({
          success: false,
          code: 'INVALID_TENANT_CREDENTIALS',
          error: 'INVALID_TENANT_CREDENTIALS',
          message: 'Access denied: Valid merchant tenant context is required.'
        }, 403);
      }
      if (updateData?.tenantId && resolveCanonicalTenantId(updateData.tenantId) !== canonicalTenantId) {
        return c.json({
          success: false,
          code: 'CROSS_TENANT_FORBIDDEN',
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Access denied: You cannot modify configuration belonging to another merchant tenant.'
        }, 403);
      }
      const callerUser = (c.get('jwtPayload') || c.get('user')) as any;
      const isSuperAdmin = callerUser?.role === 'SuperAdmin';
      const payloadToSave = { ...updateData };
      delete payloadToSave.tenantId;

      if (!isSuperAdmin) {
        const existingConfig = await ConfigurationRepository.getConfig(canonicalTenantId).catch(() => ({}));
        if (existingConfig) {
          if (existingConfig.tier !== undefined) payloadToSave.tier = existingConfig.tier;
          if (existingConfig.limitsActive !== undefined) payloadToSave.limitsActive = existingConfig.limitsActive;
          if (existingConfig.licenseKey !== undefined) payloadToSave.licenseKey = existingConfig.licenseKey;
          if (existingConfig.featureLimits) payloadToSave.featureLimits = { ...existingConfig.featureLimits };
          if (existingConfig.featureFlags !== undefined) {
            payloadToSave.featureFlags = existingConfig.featureFlags;
          } else {
            delete payloadToSave.featureFlags;
          }
          const protectedSubscriptionFlags = [
            'enableAiDescriptions',
            'enableAutoTranslation',
            'enableRiskProfiling',
            'enableWhatsappSlip',
            'enableBulkCourier',
            'enableAuditCsv'
          ] as const;
          for (const flagKey of protectedSubscriptionFlags) {
            if (existingConfig[flagKey] !== undefined) {
              payloadToSave[flagKey] = existingConfig[flagKey];
            } else {
              delete payloadToSave[flagKey];
            }
          }
          if (existingConfig.adminWorkspacePolicy !== undefined) {
            payloadToSave.adminWorkspacePolicy = { ...existingConfig.adminWorkspacePolicy };
          } else {
            delete payloadToSave.adminWorkspacePolicy;
          }
        } else {
          delete payloadToSave.adminWorkspacePolicy;
          delete payloadToSave.featureFlags;
        }

        if (payloadToSave.adminViewMode !== undefined) {
          const requestedView = normalizeAdminViewMode(payloadToSave.adminViewMode);
          const resolved = resolveAdminWorkspaceState({ config: existingConfig, tenant });
          if (!requestedView || !resolved.allowedModes.includes(requestedView)) {
            payloadToSave.adminViewMode = resolved.activeMode;
          } else {
            payloadToSave.adminViewMode = requestedView;
          }
        }
      }

      const savedConfig = await ConfigurationRepository.updateConfig(payloadToSave, canonicalTenantId);
      const configToSend = stripSensitiveConfigKeys(savedConfig || {});
      return c.json({
        success: true,
        message: 'Store configuration saved successfully to PostgreSQL database',
        config: configToSend
      }, 200);
    } catch (err: any) {
      const status = (err.statusCode || err.status || 500) as any;
      const code = err.code || 'FAILED_TO_SAVE_CONFIG';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  router.post('/config/sections', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant store configuration.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    try {
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ success: false, error: 'INVALID_JSON', message: 'Invalid sections JSON payload.' }, 400);
      }
      const tenant = c.get('tenant') as TenantContext;
      const canonicalTenantId = tenant?.id ? resolveCanonicalTenantId(tenant.id) : '';
      if (!canonicalTenantId) {
        return c.json({
          success: false,
          code: 'INVALID_TENANT_CREDENTIALS',
          error: 'INVALID_TENANT_CREDENTIALS',
          message: 'Access denied: Valid merchant tenant context is required.'
        }, 403);
      }
      if (body?.tenantId && resolveCanonicalTenantId(body.tenantId) !== canonicalTenantId) {
        return c.json({
          success: false,
          code: 'CROSS_TENANT_FORBIDDEN',
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Access denied: You cannot modify sections belonging to another merchant tenant.'
        }, 403);
      }

      const { page, key, enabled, pageSections } = body || {};
      const currentConfig = await ConfigurationRepository.getConfig(canonicalTenantId);
      const currentSections = currentConfig.pageSections || {};

      let updatedSections = { ...currentSections };

      if (pageSections && typeof pageSections === 'object') {
        updatedSections = {
          ...updatedSections,
          ...pageSections,
          homeViewports: pageSections.homeViewports
            ? {
                mobile: { ...(updatedSections.homeViewports?.mobile || {}), ...(pageSections.homeViewports.mobile || {}) },
                tablet: { ...(updatedSections.homeViewports?.tablet || {}), ...(pageSections.homeViewports.tablet || {}) },
                desktop: { ...(updatedSections.homeViewports?.desktop || {}), ...(pageSections.homeViewports.desktop || {}) }
              }
            : updatedSections.homeViewports,
          productGridColumns: pageSections.productGridColumns
            ? {
                home: { ...(updatedSections.productGridColumns?.home || {}), ...(pageSections.productGridColumns.home || {}) },
                shop: { ...(updatedSections.productGridColumns?.shop || {}), ...(pageSections.productGridColumns.shop || {}) }
              }
            : updatedSections.productGridColumns
        };
      } else if (page) {
        if (!['home', 'shop', 'about', 'contact'].includes(page)) {
          return c.json({ error: 'INVALID_PAGE', message: 'Page must be one of home, shop, about, or contact' }, 400);
        }
        if (!key || typeof enabled !== 'boolean') {
          return c.json({ error: 'INVALID_PAYLOAD', message: 'key (string) and enabled (boolean) are required' }, 400);
        }
        updatedSections[page] = {
          ...(updatedSections[page] || {}),
          [key]: enabled
        };
        if (page === 'home' && updatedSections.homeViewports) {
          updatedSections.homeViewports = {
            mobile: { ...(updatedSections.homeViewports.mobile || {}), ...(enabled ? {} : { [key]: false }) },
            tablet: { ...(updatedSections.homeViewports.tablet || {}), [key]: enabled },
            desktop: { ...(updatedSections.homeViewports.desktop || {}), [key]: enabled }
          };
        }
      } else {
        return c.json({ error: 'INVALID_PAYLOAD', message: 'Must provide either pageSections object or page, key, enabled' }, 400);
      }

      const saved = await ConfigurationRepository.updateConfig({ pageSections: updatedSections }, canonicalTenantId);
      return c.json({
        success: true,
        message: 'Section visibility configuration updated successfully',
        pageSections: saved.pageSections
      }, 200);
    } catch (err: any) {
      const status = (err.statusCode || err.status || 500) as any;
      const code = err.code || 'FAILED_TO_UPDATE_SECTIONS';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  router.get('/config/system', adaptHandler(async (_req, res) => {
    try {
      const systemConfiguration = await ConfigurationRepository.getSystemConfiguration();
      res.json({
        success: true,
        systemConfiguration: systemConfiguration || []
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to read system configuration table', details: err.message });
    }
  }));

  router.post('/config/system', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const { key, value } = req.body || {};
      if (!key) {
        return res.status(400).json({ error: 'Missing configuration key' });
      }

      const updatedSystemConfig = await ConfigurationRepository.setSystemConfig(String(key), String(value));
      if (key === 'layout_template' || key === 'active_theme' || key === 'template_configured') {
        const db = readDatabase();
        if (db?.config) {
          await ConfigurationRepository.updateConfig({
            layoutTemplate: db.config.layoutTemplate,
            activeThemeLayout: db.config.activeThemeLayout,
            templateConfigured: db.config.templateConfigured
          }, CANONICAL_DEFAULT_TENANT_ID, { bypassOnboardingForSystemOp: true });
        }
      }
      res.json({
        success: true,
        message: `System configuration key '${key}' updated and saved to database table`,
        systemConfiguration: updatedSystemConfig
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to write system configuration', details: err.message });
    }
  }));
}
