import { Hono } from 'hono';
import { adaptHandler, readDatabase, writeDatabase, getCachedDb } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { getInstallationIdentity, validateAndResolvePlan } from '../../core/environment';
import { generateAuditLogId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { UpgradeRequestRepository } from '../../database/repositories/upgradeRequestRepository';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';

export function registerCsrlmpPolicyRoutes(router: Hono): void {
  router.get('/v1/csrlmp/limits', adaptHandler((req, res) => {
    const cachedDb = getCachedDb() || readDatabase();
    return res.json(cachedDb.csrlmpLimits || cachedDb.config?.featureLimits || null);
  }));

  router.post('/v1/csrlmp/limits', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const caller = req.user;
      const body = req.body || {};
      const cachedDb = getCachedDb() || readDatabase();
      if (!cachedDb.csrlmpLimits) {
        cachedDb.csrlmpLimits = { ...(cachedDb.config?.featureLimits || {}) };
      }

      const {
        products,
        categories,
        bankAccounts,
        pickupLocations,
        deliveryDistricts,
        couriers,
        adminUsers,
        banners,
        variants,
        variantsPerProduct,
        tenantId
      } = body;

      const resolvedVariants = variantsPerProduct !== undefined ? variantsPerProduct : variants;
      if (products !== undefined) cachedDb.csrlmpLimits.products = Number(products);
      if (categories !== undefined) cachedDb.csrlmpLimits.categories = Number(categories);
      if (bankAccounts !== undefined) cachedDb.csrlmpLimits.bankAccounts = Number(bankAccounts);
      if (pickupLocations !== undefined) cachedDb.csrlmpLimits.pickupLocations = Number(pickupLocations);
      if (deliveryDistricts !== undefined) cachedDb.csrlmpLimits.deliveryDistricts = Number(deliveryDistricts);
      if (couriers !== undefined) cachedDb.csrlmpLimits.couriers = Number(couriers);
      if (adminUsers !== undefined) cachedDb.csrlmpLimits.adminUsers = Number(adminUsers);
      if (banners !== undefined) cachedDb.csrlmpLimits.banners = Math.max(1, Number(banners));
      if (resolvedVariants !== undefined) cachedDb.csrlmpLimits.variantsPerProduct = Math.max(1, Number(resolvedVariants));

      if (!cachedDb.config) cachedDb.config = {};
      cachedDb.config.featureLimits = {
        ...(cachedDb.config.featureLimits || {}),
        ...cachedDb.csrlmpLimits
      };

      const targetTenantId = tenantId ? resolveCanonicalTenantId(String(tenantId)) : 'default-tenant';
      await UpgradeRequestRepository.applyTenantEntitlements({
        tenantId: targetTenantId,
        featureLimits: cachedDb.config.featureLimits,
        actorId: caller?.id,
        actorEmail: caller?.email,
        actorRole: 'SuperAdmin',
        reason: 'Super Admin CSRLMP limits updated',
        secrets: req.requestSecrets || req.env
      }).catch(() => {});

      if (!cachedDb.auditLogs) cachedDb.auditLogs = [];
      cachedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: caller?.email || 'SuperAdmin',
        action: 'CSRLMP Limits Updated',
        details: `Super Admin updated resource quotas for ${targetTenantId}.`,
        timestamp: new Date().toISOString()
      });

      await writeDatabase(cachedDb);
      return res.json({ success: true, limits: cachedDb.csrlmpLimits });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }));

  router.post('/v1/csrlmp/feature-engine', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const caller = req.user;
      const body = req.body || {};
      const reqSecrets = req.requestSecrets || req.env;
      const targetTenantId = body.tenantId ? resolveCanonicalTenantId(String(body.tenantId)) : 'default-tenant';

      const requestedTierRaw = body.planType || body.tier;
      let resolvedPlan = requestedTierRaw ? validateAndResolvePlan(String(requestedTierRaw)).plan : undefined;
      if (!resolvedPlan && requestedTierRaw === 'ENTERPRISE_UNLIMITED') {
        resolvedPlan = 'custom';
      }

      const incomingLimits = body.featureLimits || body.limits || {};
      const applied = await UpgradeRequestRepository.applyTenantEntitlements({
        tenantId: targetTenantId,
        planType: resolvedPlan,
        featureLimits: incomingLimits,
        featureFlags: body.featureFlags,
        limitsActive: body.limitsActive !== undefined ? Boolean(body.limitsActive) : undefined,
        licenseKey: body.licenseKey !== undefined ? String(body.licenseKey) : undefined,
        actorId: caller?.id,
        actorEmail: caller?.email,
        actorRole: 'SuperAdmin',
        reason: 'Super Admin Feature Engine configuration saved',
        secrets: reqSecrets
      });

      const storeToggleUpdates: Record<string, any> = {};
      const toggleKeys = [
        'enableAiDescriptions',
        'enableAutoTranslation',
        'enableRiskProfiling',
        'enableWhatsappSlip',
        'enableBulkCourier',
        'enableAuditCsv',
        'maintenanceMode',
        'maintenanceMessage',
        'maxSingleOrderLimit',
        'restrictToRegisteredDistrictsOnly',
        'enableCod',
        'limitsActive',
        'licenseKey'
      ];
      for (const k of toggleKeys) {
        if (body[k] !== undefined) {
          storeToggleUpdates[k] = body[k];
        }
      }

      let updatedConfig: any = (getCachedDb() || readDatabase())?.config || {};
      if (Object.keys(storeToggleUpdates).length > 0) {
        updatedConfig = await ConfigurationRepository.updateConfig(storeToggleUpdates, targetTenantId, {
          bypassOnboardingForSystemOp: true,
          actorId: caller?.id || 'SUPERADMIN',
          actorEmail: caller?.email,
          actorRole: 'SuperAdmin',
          reason: 'Super Admin Feature Engine controls updated',
          operationMode: 'SYSTEM_UPDATE',
          secrets: reqSecrets
        });
      }

      const cachedDb = getCachedDb() || readDatabase();
      if (!cachedDb.auditLogs) cachedDb.auditLogs = [];
      cachedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: caller?.email || 'SuperAdmin',
        action: 'Feature Engine Updated',
        details: `Super Admin updated tier (${applied.tier}), limitsActive=${applied.limitsActive}, variants=${applied.featureLimits.variantsPerProduct}, banners=${applied.featureLimits.banners} for ${targetTenantId}.`,
        timestamp: new Date().toISOString()
      });
      await writeDatabase(cachedDb);

      return res.json({
        success: true,
        tier: applied.tier,
        planType: applied.planType,
        limitsActive: applied.limitsActive,
        limits: applied.featureLimits,
        config: updatedConfig
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || 'Failed to save feature engine settings.' });
    }
  }));

  router.get('/v1/csrlmp/config', adaptHandler((req, res) => {
    const cachedDb = getCachedDb() || readDatabase();
    const identity = getInstallationIdentity();
    const centralFeatureLimits = cachedDb.csrlmpLimits || cachedDb.config?.featureLimits || null;
    return res.json({
      merchantId: cachedDb.config?.merchantId || identity.tenantId,
      limits: centralFeatureLimits,
      features: {
        translation: true,
        seo: false,
        aiAssistant: false
      },
      configuration: {
        translation: {
          enabled: true,
          timeout: 2000,
          retryCount: 2,
          syncInterval: 86400,
          apiVersion: 'v1',
          endpoint: '/api/v1/translation'
        }
      }
    });
  }));
}
