import { readDatabase, isUseNeon, getNeonSql, getCachedDb } from '../../kernel';
import { ensureTemplateSettings, DEFAULT_TEMPLATE_ID } from '../../../utils/templateHelper';
import { normalizeConfigLocalization } from '../../../utils/configLocalizationNormalizer';
import { stripTemplateSettingsAliases } from '../../../utils/industry/industryFooterDefaults';
import {
  refreshCacheFromRelational,
  getRuntimeSchemaStatus,
  getLastDbInitError,
  sanitizeDbErrorMessage
} from '../../database/initDb';
import {
  getLastRelationalSyncError,
  getLastRelationalSyncAttemptAt
} from '../../database/relationalSync';
import { EdgeAuthService } from '../../../services/authService';
import { IndustrySeedService } from '../../services/industrySeedService';
import {
  CANONICAL_INDUSTRY_TYPES,
  INDUSTRY_PROFILES,
  getIndustryContentDefaults,
  registerRuntimeIndustryTemplates
} from '../../../data/industryProfiles';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';
import { resolveTenantOnboardingState } from '../../middleware/tenantGuard';
import { isDefaultTenantIdentifier, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { isForeignSampleCategory, isForeignSampleProduct } from '../../core/industryAuthority';
import { BASELINE_SPICE_CATEGORY_IDS, isUntouchedBaselineSeedCategory } from '../../../utils/industry/baselineSeedRegistry';
import { buildSanitizedRecentOrderHighlights, getRecentOrdersPopupSource, isRecentOrdersPopupEnabled } from '../../../utils/recentOrdersPopupHelper';
import { isProductionEnvironment } from '../../core/environment';

const ADMIN_ROLES = ['SuperAdmin', 'MerchantAdmin', 'StoreAdmin', 'admin', 'StoreManager', 'Finance', 'Staff', 'CustomerSupport'];

const SECRETS_TO_PURGE = [
  'licenseKey', 'geminiApiKey', 'payhereSecret', 'centralUpgradeSecret',
  'webhookSecret', 'merchantSecret', 'jwtSecret', 'adminPassword', 'smtpPassword',
  'payhereMerchantSecret', 'payhereWebhookSecret', 'webxpaySecretKey', 'kokoSecretKey',
  'genieApiKey', 'cloudinaryApiSecret', 'superadminPassword', 'databaseUrl', 'neonDatabaseUrl'
];

export function sanitizePublicOrAdminConfig(rawConfig: any) {
  const sanitized = normalizeConfigLocalization(JSON.parse(JSON.stringify(rawConfig || {})));
  for (const secret of SECRETS_TO_PURGE) {
    delete (sanitized as any)[secret];
  }
  return stripTemplateSettingsAliases(sanitized);
}

function isEligibleProduct(p: any, activeIndustry: string, targetTenant: string) {
  const pTenant = p.tenantId || p.tenant_id;
  if (pTenant && resolveCanonicalTenantId(pTenant) !== resolveCanonicalTenantId(targetTenant)) return false;
  if (pTenant?.startsWith('test-') || (isDefaultTenantIdentifier(targetTenant) && pTenant?.startsWith('tenant-'))) return false;
  if (p.id?.startsWith('PROD-') && (p.name?.en === 'Prod 1' || p.name?.en === 'Prod 2' || p.name?.en?.includes('Quota'))) return false;
  const nameEn = typeof p.name === 'string' ? p.name : (p.name?.en || '');
  if (['Prod 1', 'Prod 2', 'Prod 3 (Exceeds Quota)', 'Authoritative Cinnamon Pack', 'Commit Stock Product', 'Rare Spices Item', 'Concurrent Webhook Product', 'Authoritative Organic Ceylon Tea', 'Release Stock Product', 'Retry Product', 'Limited Stock Spices', 'Webhook Product'].includes(nameEn)) return false;
  if (p.id?.startsWith('PROD-CONCUR') || p.id?.startsWith('PROD-RETRY') || p.id?.startsWith('PROD-PRICE') || p.id?.startsWith('PROD-STOCK') || p.id?.startsWith('PROD-COMMIT') || p.id?.startsWith('PROD-RELEASE')) return false;
  if (p.badges === 'ARCHIVED_SAMPLE' || (p.stock === 0 && p.badges === 'ARCHIVED_SAMPLE')) return false;
  if (isForeignSampleProduct(p, activeIndustry, targetTenant)) return false;

  const seedInd = p.seedIndustryId || (p as any).seed_industry_id;
  if (seedInd && seedInd !== activeIndustry) return false;
  if (p.isCustomized || (p as any).is_customized) return true;

  const isSample = Boolean(p.isSampleSeed || (p as any).is_sample_seed);
  if (!isSample) return true;

  const seedIdent = p.seedIdentifier || (p as any).seed_identifier;
  if (!seedInd && !seedIdent) return true;
  if (seedInd) return seedInd === activeIndustry;

  return Boolean(p.id?.startsWith(`prod-${activeIndustry}-`) || (p.id?.startsWith('PRD-') && activeIndustry === 'spices_condiments') || seedIdent?.startsWith(`seed-${activeIndustry}-`));
}

function isEligibleCategory(cat: any, activeIndustry: string, targetTenant: string) {
  const cTenant = cat.tenantId || cat.tenant_id;
  if (cTenant && resolveCanonicalTenantId(cTenant) !== resolveCanonicalTenantId(targetTenant)) return false;
  if (cTenant?.startsWith('test-') || (isDefaultTenantIdentifier(targetTenant) && cTenant?.startsWith('tenant-'))) return false;
  if (isForeignSampleCategory(cat, activeIndustry, targetTenant)) return false;

  const isLegacySpiceCat = isUntouchedBaselineSeedCategory(cat) || BASELINE_SPICE_CATEGORY_IDS.includes(cat.id);
  if (isLegacySpiceCat && activeIndustry !== 'spices_condiments') return false;

  const seedInd = cat.seedIndustryId || (cat as any).seed_industry_id;
  if (seedInd && seedInd !== activeIndustry) return false;
  if (cat.isCustomized || (cat as any).is_customized) return true;

  const isSample = Boolean(cat.isSampleSeed || (cat as any).is_sample_seed);
  if (!isSample) return true;

  const seedIdent = cat.seedIdentifier || (cat as any).seed_identifier;
  if (!seedInd && !seedIdent) return true;
  if (seedInd) return seedInd === activeIndustry;

  return Boolean(cat.id?.startsWith(`cat-${activeIndustry}-`) || (cat.id?.startsWith('CAT-') && !isLegacySpiceCat) || seedIdent?.startsWith(`seed-${activeIndustry}-`));
}

export async function handleGetDatabase(c: any) {
  c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  c.header('Pragma', 'no-cache');
  try {
    const reqSecrets = (c.get('requestSecrets' as never) || c.env) as Record<string, any> | undefined;
    const isProd = isProductionEnvironment(reqSecrets);

    if (isProd && (!isUseNeon() || !getNeonSql())) {
      const initErr = getLastDbInitError();
      return c.json({
        success: false,
        code: 'DATABASE_UNAVAILABLE',
        error: 'DATABASE_UNAVAILABLE',
        message: initErr
          ? `Authoritative Neon PostgreSQL database connection is unavailable in production (${initErr}).`
          : 'Authoritative Neon PostgreSQL database connection is unavailable in production.'
      }, 503);
    }

    const schemaStatus = getRuntimeSchemaStatus();
    if ((isProd || (isUseNeon() && getNeonSql())) && schemaStatus.checked && !schemaStatus.compatible) {
      return c.json({
        success: false,
        code: 'SCHEMA_MIGRATION_REQUIRED',
        error: 'SCHEMA_MIGRATION_REQUIRED',
        message: `Database schema version '${schemaStatus.recordedVersion}' is behind required version '${schemaStatus.requiredVersion}'. Run 'npm run db:migrate' to update the database schema.`,
        recordedVersion: schemaStatus.recordedVersion,
        requiredVersion: schemaStatus.requiredVersion,
        pendingVersions: schemaStatus.pendingVersions
      }, 503);
    }

    if (isUseNeon() && getNeonSql() && (!getCachedDb() || !(getCachedDb() as any)._hydratedFromRelational)) {
      const recentFailureInCycle =
        !getCachedDb() &&
        Boolean(getLastRelationalSyncError()) &&
        (Date.now() - getLastRelationalSyncAttemptAt()) < 1000;
      if (!recentFailureInCycle) {
        await refreshCacheFromRelational(true);
      }
    }

    if (isProd && !getCachedDb()) {
      const detail = getLastRelationalSyncError() || getLastDbInitError();
      const sanitizedDetail = detail ? sanitizeDbErrorMessage(detail) : null;
      return c.json({
        success: false,
        code: 'DATABASE_UNAVAILABLE',
        error: 'DATABASE_UNAVAILABLE',
        message: sanitizedDetail
          ? `Authoritative PostgreSQL database state could not be initialized (${sanitizedDetail}).`
          : 'Authoritative PostgreSQL database state could not be initialized.'
      }, 503);
    }

    const db = ensureTemplateSettings(readDatabase());
    if (!Array.isArray(db.industryTemplates) || db.industryTemplates.length === 0) {
      db.industryTemplates = await IndustrySeedService.listTemplates().catch(() => []);
    } else {
      const presentIds = new Set(db.industryTemplates.map((t: any) => String(t?.industry_id || t?.id || '')));
      for (const cid of CANONICAL_INDUSTRY_TYPES) {
        if (presentIds.has(cid)) continue;
        const profile = INDUSTRY_PROFILES[cid];
        if (!profile) continue;
        const base = getIndustryContentDefaults(cid);
        const footerDef = getIndustryFooterDefaults(cid, base.title, base.trustPillars);
        db.industryTemplates.push({
          id: profile.id,
          industry_id: profile.id,
          group_id: profile.group,
          name: profile.name,
          description: profile.description,
          icon_name: profile.iconName,
          default_unit: profile.defaultUnit,
          workflow_type: profile.workflowType,
          pricing_model: profile.pricingModel,
          inventory_model: profile.inventoryModel,
          shipping_workflow: profile.shippingOrBookingWorkflow,
          hero_badge: profile.heroBadge,
          hero_slogan: profile.heroSlogan,
          hero_subtext: profile.heroSubtext,
          sample_categories: profile.sampleCategories || [],
          sample_products: profile.sampleProducts || [],
          sample_coupons: profile.sampleCoupons || [],
          attributes: profile.attributes || [],
          content_defaults: { ...base, ...footerDef },
          version: '1.0.0'
        });
      }
    }
    registerRuntimeIndustryTemplates(db.industryTemplates);

    const authHeader = c.req.header('Authorization');
    let token: string | undefined;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }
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

    const authUser = token ? await EdgeAuthService.verifyToken(token, reqSecrets).catch(() => null) : null;
    const activeIndustry = db.config?.industry || db.config?.industrySector || 'spices_condiments';

    const requestedTenantId =
      (authUser && authUser.role !== 'SuperAdmin' && authUser.tenantId)
        ? authUser.tenantId
        : (c.req.header('x-tenant-id') || c.req.query('tenantId') || 'TNT-DEF-001');
    const onboardingResolution = await resolveTenantOnboardingState(requestedTenantId);
    const onboardingStatus = onboardingResolution.status;
    const setupIncomplete = !onboardingResolution.completed;

    if (onboardingResolution.unavailable && authUser?.role !== 'SuperAdmin') {
      return c.json({
        success: false,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        error: 'ONBOARDING_STATUS_UNAVAILABLE',
        reason: onboardingResolution.reason,
        message: onboardingResolution.message
      }, 503);
    }

    if (setupIncomplete && authUser?.role !== 'SuperAdmin') {
      return c.json({
        products: [],
        categories: [],
        config: {
          title: {
            en: 'Store Setup in Progress',
            si: 'වෙළඳසැල සැකසෙමින් පවතී',
            ta: 'கடை அமைப்பு நடைபெறுகிறது'
          },
          storefrontSetupRequired: true,
          onboardingStatus: onboardingStatus || 'PENDING_SETUP',
          layoutTemplate: DEFAULT_TEMPLATE_ID,
          activeThemeLayout: DEFAULT_TEMPLATE_ID,
          templateConfigured: false,
          currency: 'LKR',
          language: 'en'
        },
        coupons: [],
        announcements: [],
        glossary: [],
        pickupLocations: [],
        districts: [],
        deliveryDistricts: [],
        couriers: [],
        systemConfiguration: [],
        siteTemplates: db.siteTemplates || [],
        industries: [],
        industryTemplates: [],
        mediaAssets: []
      });
    }

    if (authUser && ADMIN_ROLES.includes(authUser.role)) {
      if (authUser.role === 'SuperAdmin') {
        const safeCfg = sanitizePublicOrAdminConfig(db.config);
        if (onboardingStatus) {
          safeCfg.onboardingStatus = onboardingStatus;
          safeCfg.storefrontSetupRequired = setupIncomplete;
        }
        return c.json({
          ...db,
          products: (db.products || []).filter((p: any) => isEligibleProduct(p, activeIndustry, 'default-tenant')),
          categories: (db.categories || []).filter((cat: any) => isEligibleCategory(cat, activeIndustry, 'default-tenant')),
          config: safeCfg
        });
      }
      const tenantId = authUser.tenantId || 'default-tenant';
      const canonicalTenantId = resolveCanonicalTenantId(tenantId);
      const scopedProducts = (db.products || []).filter((p: any) => isEligibleProduct(p, activeIndustry, tenantId));
      const scopedOrders = (db.orders || []).filter((o: any) => !o.tenantId || resolveCanonicalTenantId(o.tenantId) === canonicalTenantId);
      const scopedCustomers = (db.customers || []).filter((cust: any) => !cust.tenantId || resolveCanonicalTenantId(cust.tenantId) === canonicalTenantId);
      const scopedCategories = (db.categories || []).filter((cat: any) => isEligibleCategory(cat, activeIndustry, tenantId));
      let baseConfig = db.config || {};
      if (!isDefaultTenantIdentifier(tenantId)) {
        try {
          const { ConfigurationRepository } = await import('../../database/repositories/configurationRepository');
          const tenantCfg = await ConfigurationRepository.getConfig(tenantId);
          if (tenantCfg && typeof tenantCfg === 'object') {
            baseConfig = { ...baseConfig, ...tenantCfg };
          }
        } catch {}
      }
      const safeCfg = sanitizePublicOrAdminConfig(baseConfig);
      safeCfg.onboardingStatus = onboardingStatus;
      safeCfg.storefrontSetupRequired = false;

      return c.json({
        ...db,
        config: safeCfg,
        products: scopedProducts,
        orders: scopedOrders,
        customers: scopedCustomers,
        categories: scopedCategories
      });
    }

    const rawDeliveryDistricts = (db as any).deliveryDistricts;
    const publicDistricts = (Array.isArray(db.districts) && db.districts.length > 0 ? db.districts : rawDeliveryDistricts) || [];
    const publicConfig = sanitizePublicOrAdminConfig(db.config);
    publicConfig.onboardingStatus = onboardingStatus;
    publicConfig.storefrontSetupRequired = false;

    const canonicalPublicTenantId = resolveCanonicalTenantId(requestedTenantId || 'TNT-DEF-001');
    const shouldIncludeRecentHighlights =
      isRecentOrdersPopupEnabled(publicConfig) && getRecentOrdersPopupSource(publicConfig) === 'actual';
    const recentOrderHighlights = shouldIncludeRecentHighlights
      ? buildSanitizedRecentOrderHighlights(
          (db.orders || []).filter(
            (o: any) => !o.tenantId || resolveCanonicalTenantId(o.tenantId) === canonicalPublicTenantId
          ),
          12
        )
      : [];

    return c.json({
      products: (db.products || []).filter((p: any) => isEligibleProduct(p, activeIndustry, 'default-tenant')),
      categories: (db.categories || []).filter((c: any) => isEligibleCategory(c, activeIndustry, 'default-tenant')),
      config: publicConfig,
      recentOrderHighlights,
      coupons: db.coupons || [],
      announcements: db.announcements || [],
      glossary: db.glossary || [],
      pickupLocations: db.pickupLocations || [],
      districts: publicDistricts,
      deliveryDistricts: (Array.isArray(rawDeliveryDistricts) && rawDeliveryDistricts.length > 0 ? rawDeliveryDistricts : publicDistricts) || [],
      couriers: db.couriers || [],
      systemConfiguration: db.systemConfiguration || [],
      siteTemplates: db.siteTemplates || [],
      industries: db.industries || [],
      industryTemplates: db.industryTemplates || [],
      mediaAssets: db.mediaAssets || []
    });
  } catch (err: any) {
    const reqSecrets = (c.get('requestSecrets' as never) || c.env) as Record<string, any> | undefined;
    const isProd = isProductionEnvironment(reqSecrets);
    return c.json({
      error: 'Failed to read database',
      details: isProd ? sanitizeDbErrorMessage(err?.message || 'Internal database error') : err.message
    }, 500);
  }
}
