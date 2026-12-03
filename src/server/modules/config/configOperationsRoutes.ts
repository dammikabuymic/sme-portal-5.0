import { Hono } from 'hono';
import { adaptHandler, readDatabase, writeDatabase } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';
import { CatalogRepository } from '../../database/repositories/catalogRepository';
import { getMaskedSecretInventory, validateSecrets, initializeDotenv, verifySecretConfigurationIsolated } from '../../core/secrets';
import { evaluateSiteSuspension, resolveAppEnvironment, SiteSuspensionConfig } from '../../core/environment';
import { CANONICAL_DEFAULT_TENANT_ID, generateAuditLogId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  requireOnboardingCompleted,
  rejectSuperAdminBusinessOp,
  tenantContextMiddleware,
  resolveStrictCallerTenant,
  HonoTenantEnv,
  TenantContext
} from '../../middleware/tenantGuard';

export function registerConfigOperationsRoutes(router: Hono<HonoTenantEnv>): void {
  router.get('/config/secrets/status', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const reqEnv = req.requestSecrets || req.env;
      const inventory = getMaskedSecretInventory(reqEnv);
      const validation = validateSecrets(reqEnv);

      res.json({
        success: true,
        environment: resolveAppEnvironment(reqEnv),
        runtime: typeof process !== 'undefined' && process.release?.name === 'node' ? 'Node.js' : 'Cloudflare Edge / V8',
        totalSecrets: inventory.length,
        configuredSecrets: inventory.filter(s => s.isConfigured).length,
        missingSecrets: inventory.filter(s => !s.isConfigured).length,
        validation,
        secrets: inventory
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to inspect secret status', details: err.message });
    }
  }));

  router.post('/config/secrets/verify', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      await initializeDotenv();
      const reqEnv = req.requestSecrets || req.env;
      const verification = verifySecretConfigurationIsolated(req.body, reqEnv);

      res.json({
        success: true,
        isolatedVerification: true,
        message: 'Environment secrets verified in isolated non-mutating scope',
        environment: resolveAppEnvironment(reqEnv),
        runtime: typeof process !== 'undefined' && process.release?.name === 'node' ? 'Node.js' : 'Cloudflare Edge / V8',
        totalSecrets: verification.inventory.length,
        configuredSecrets: verification.inventory.filter(s => s.isConfigured).length,
        missingSecrets: verification.inventory.filter(s => !s.isConfigured).length,
        rejectedProtectedOverrides: verification.rejectedProtectedOverrides,
        validation: verification.validation,
        secrets: verification.inventory
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to verify secrets', details: err.message });
    }
  }));

  router.get('/site/suspension', adaptHandler(async (_req, res) => {
    try {
      const config = await ConfigurationRepository.getConfig();
      const status = evaluateSiteSuspension(config?.siteSuspension, config?.storefrontDisabled);
      res.json({
        success: true,
        suspension: config?.siteSuspension || {
          disabled: Boolean(config?.storefrontDisabled),
          mode: config?.storefrontDisabled ? 'permanent' : 'none',
          title: config?.storefrontDisabledTitle || 'Storefront Offline for Scheduled Maintenance',
          notice: config?.storefrontDisabledNotice || 'Our online store is temporarily undergoing scheduled improvements.',
          timezone: 'Asia/Colombo'
        },
        evaluation: status
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to inspect site suspension status', details: err.message });
    }
  }));

  router.post('/site/suspension', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const { disabled, mode, startTime, endTime, timezone, title, notice, confirmedPermanent } = req.body || {};
      const isDisabling = Boolean(disabled);
      const chosenMode = (mode === 'temporary' || mode === 'permanent') ? mode : (isDisabling ? 'permanent' : 'none');

      if (isDisabling && chosenMode === 'permanent' && !confirmedPermanent) {
        return res.status(400).json({
          success: false,
          error: 'PERMANENT_DISABLE_REQUIRES_CONFIRMATION',
          message: 'Permanent storefront disablement requires explicit confirmation (confirmedPermanent: true).'
        });
      }

      const suspensionConfig: SiteSuspensionConfig = {
        disabled: isDisabling,
        mode: isDisabling ? chosenMode : 'none',
        startTime: startTime ? String(startTime) : (isDisabling ? new Date().toISOString() : undefined),
        endTime: endTime ? String(endTime) : undefined,
        timezone: timezone ? String(timezone) : 'Asia/Colombo',
        title: title ? String(title) : 'Storefront Offline for Scheduled Maintenance',
        notice: notice ? String(notice) : 'Our online store is temporarily undergoing scheduled improvements. We apologize for any inconvenience and will be back shortly!',
        updatedBy: req.user?.email || 'SuperAdmin',
        updatedAt: new Date().toISOString(),
        confirmedPermanent: Boolean(confirmedPermanent)
      };

      const db = readDatabase();
      if (!db.auditLogs) db.auditLogs = [];
      db.auditLogs.unshift({
        id: generateAuditLogId(),
        user: req.user?.email || 'SuperAdmin',
        action: isDisabling ? `Site Suspended (${chosenMode.toUpperCase()})` : 'Site Resumed',
        details: isDisabling
          ? `Operational suspension engaged (${chosenMode}). End time: ${endTime || 'indefinite'}. Timezone: ${suspensionConfig.timezone}`
          : 'Installation suspension cleared. Storefront restored to active public operations.',
        timestamp: new Date().toISOString()
      });

      const updatedConfig = await ConfigurationRepository.updateConfig({
        siteSuspension: suspensionConfig,
        storefrontDisabled: isDisabling,
        storefrontDisabledTitle: suspensionConfig.title,
        storefrontDisabledNotice: suspensionConfig.notice
      }, CANONICAL_DEFAULT_TENANT_ID, { bypassOnboardingForSystemOp: true });

      await writeDatabase(db);

      const evaluation = evaluateSiteSuspension(updatedConfig?.siteSuspension, updatedConfig?.storefrontDisabled);

      res.json({
        success: true,
        message: isDisabling
          ? `Storefront operational suspension successfully engaged (${chosenMode}).`
          : 'Storefront resumed successfully. Public operations active.',
        suspension: updatedConfig?.siteSuspension,
        evaluation
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to update site suspension', details: err.message });
    }
  }));

  router.get('/config/promotional-badge', async (c) => {
    try {
      let authUser: any = null;
      const authHeader = c.req.header('Authorization');
      let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : undefined;
      if (!token) {
        const cookieHeader = c.req.header('cookie') || '';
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

      let tenantId: string;
      try {
        const resolved = resolveStrictCallerTenant({
          user: authUser,
          headerTenant: c.req.header('x-tenant-id'),
          queryTenant: c.req.query('tenantId'),
          defaultTenant: CANONICAL_DEFAULT_TENANT_ID
        });
        tenantId = resolveCanonicalTenantId(resolved.tenantId);
      } catch (err: any) {
        const status = (err.statusCode || err.status || 403) as any;
        const code = err.code || 'CROSS_TENANT_FORBIDDEN';
        return c.json({ success: false, code, error: code, message: err.message }, status);
      }

      const config = await ConfigurationRepository.getConfig(tenantId);
      return c.json({
        success: true,
        promotionalBadge: config?.promotionalBadge || {
          enabled: false,
          productId: '',
          label: { en: 'Featured Spotlight', si: 'විශේෂ නිර්දේශය', ta: 'சிறப்பு தேர்வு' },
          badgeType: 'spotlight'
        }
      }, 200);
    } catch (err: any) {
      return c.json({ error: 'Failed to fetch promotional badge config', details: err.message }, 500);
    }
  });

  router.post('/config/promotional-badge', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant store configuration.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    try {
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ success: false, error: 'INVALID_JSON', message: 'Invalid promotional badge JSON payload.' }, 400);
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
          message: 'Access denied: You cannot modify promotional badge settings belonging to another merchant tenant.'
        }, 403);
      }

      const { enabled, productId, label, badgeType } = body || {};
      const isEnabled = Boolean(enabled);

      if (isEnabled && productId) {
        const product = await CatalogRepository.getProductById(String(productId).trim(), canonicalTenantId);
        if (!product) {
          return c.json({
            success: false,
            error: 'INVALID_PRODUCT_ID',
            message: `Associated promotional badge product ID '${productId}' was not found in the active catalog.`
          }, 400);
        }
      }

      const badgeData = {
        enabled: isEnabled,
        productId: productId ? String(productId).trim() : undefined,
        label: label || { en: 'Product Spotlight', si: 'විශේෂ නිර්දේශය', ta: 'சிறப்பு தேர்வு' },
        badgeType: badgeType || 'spotlight'
      };

      const updated = await ConfigurationRepository.updateConfig({
        promotionalBadge: badgeData
      }, canonicalTenantId);

      return c.json({
        success: true,
        message: 'Promotional badge configuration successfully updated',
        promotionalBadge: updated.promotionalBadge
      }, 200);
    } catch (err: any) {
      const status = (err.statusCode || err.status || 500) as any;
      const code = err.code || 'FAILED_TO_UPDATE_PROMOTIONAL_BADGE';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });
}
