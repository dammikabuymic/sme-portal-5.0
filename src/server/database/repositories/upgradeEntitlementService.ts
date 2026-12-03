import { getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import {
  COMMERCIAL_PLANS,
  CommercialPlan,
  isProductionEnvironment,
  validateAndResolvePlan
} from '../../core/environment';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  isDefaultTenantIdentifier,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';
import { ConfigurationRepository } from './configurationRepository';
import {
  clearTenantEntitlementCache,
  getDefaultTenant,
  getTenantFromDb,
  updateTenantRecord
} from '../../middleware/tenantGuard';
import {
  getDefaultAdminViewModeForPlan,
  getPackageCeilingViewMode
} from '../../../utils/adminViewMode';

export function mapPlanToLegacyTier(plan: CommercialPlan): 'FREE' | 'STANDARD' | 'PREMIUM' | 'ENTERPRISE_UNLIMITED' {
  if (plan === 'custom') return 'ENTERPRISE_UNLIMITED';
  if (plan === 'pro') return 'PREMIUM';
  if (plan === 'basic') return 'STANDARD';
  return 'FREE';
}

export function buildPlanFeatureLimits(plan: CommercialPlan, overrides?: Record<string, any>) {
  const planDef = COMMERCIAL_PLANS[plan] || COMMERCIAL_PLANS.free_trial;
  const baseByPlan: Record<CommercialPlan, Record<string, number>> = {
    free_trial: {
      products: planDef.quotas.maxProducts,
      categories: 5,
      bankAccounts: 1,
      pickupLocations: 1,
      deliveryDistricts: 5,
      couriers: planDef.quotas.maxCouriers,
      adminUsers: planDef.quotas.maxAdminProfiles,
      banners: planDef.quotas.maxBanners,
      variantsPerProduct: 3
    },
    basic: {
      products: planDef.quotas.maxProducts,
      categories: 20,
      bankAccounts: 5,
      pickupLocations: 3,
      deliveryDistricts: 15,
      couriers: planDef.quotas.maxCouriers,
      adminUsers: planDef.quotas.maxAdminProfiles,
      banners: planDef.quotas.maxBanners,
      variantsPerProduct: 10
    },
    pro: {
      products: planDef.quotas.maxProducts,
      categories: 100,
      bankAccounts: 20,
      pickupLocations: 15,
      deliveryDistricts: 25,
      couriers: planDef.quotas.maxCouriers,
      adminUsers: planDef.quotas.maxAdminProfiles,
      banners: planDef.quotas.maxBanners,
      variantsPerProduct: 20
    },
    custom: {
      products: planDef.quotas.maxProducts,
      categories: 9999,
      bankAccounts: 9999,
      pickupLocations: 9999,
      deliveryDistricts: 9999,
      couriers: planDef.quotas.maxCouriers,
      adminUsers: planDef.quotas.maxAdminProfiles,
      banners: planDef.quotas.maxBanners,
      variantsPerProduct: 50
    }
  };

  const merged = { ...baseByPlan[plan] };
  if (overrides && typeof overrides === 'object') {
    for (const key of [
      'products',
      'categories',
      'bankAccounts',
      'pickupLocations',
      'deliveryDistricts',
      'couriers',
      'adminUsers',
      'banners',
      'variantsPerProduct'
    ]) {
      const rawVal = overrides[key];
      if (rawVal !== undefined && rawVal !== null && Number.isFinite(Number(rawVal))) {
        merged[key] = Math.max(1, Math.floor(Number(rawVal)));
      }
    }
  }
  return merged;
}

export async function applyTenantEntitlementsRecord(params: {
  tenantId: string;
  planType?: CommercialPlan;
  featureLimits?: Record<string, any>;
  featureFlags?: Record<string, boolean>;
  limitsActive?: boolean;
  licenseKey?: string;
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  reason?: string;
  secrets?: Record<string, any> | null;
}): Promise<{
  planType: CommercialPlan;
  tier: string;
  limitsActive: boolean;
  featureLimits: Record<string, number>;
}> {
  const canonicalTenantId = resolveCanonicalTenantId(params.tenantId || CANONICAL_DEFAULT_TENANT_ID);
  const isDefault = isDefaultTenantIdentifier(params.tenantId) || canonicalTenantId === CANONICAL_DEFAULT_TENANT_ID;

  let currentTenant = await getTenantFromDb(canonicalTenantId).catch(() => null);
  if (!currentTenant) {
    currentTenant = getDefaultTenant(canonicalTenantId, params.planType || 'free_trial');
  }

  const nextPlan: CommercialPlan = params.planType
    ? validateAndResolvePlan(params.planType).plan
    : (currentTenant.planType || 'free_trial');
  const planDef = COMMERCIAL_PLANS[nextPlan] || COMMERCIAL_PLANS.free_trial;

  let existingStoreCfg: Record<string, any> = {};
  try {
    existingStoreCfg = await ConfigurationRepository.getConfig(canonicalTenantId);
  } catch {
    existingStoreCfg = (getCachedDb() || readDatabase())?.config || {};
  }

  const currentLimits = existingStoreCfg?.featureLimits || {};
  const mergedLimits = buildPlanFeatureLimits(nextPlan, {
    ...currentLimits,
    ...(params.featureLimits || {})
  });

  const nextTier = mapPlanToLegacyTier(nextPlan);
  const nextLimitsActive =
    params.limitsActive !== undefined
      ? Boolean(params.limitsActive)
      : nextPlan !== 'custom';

  const nextMaxAdmins = mergedLimits.adminUsers || planDef.quotas.maxAdminProfiles;
  const nextMaxProducts = mergedLimits.products || planDef.quotas.maxProducts;
  const nextMaxCouriers = mergedLimits.couriers || planDef.quotas.maxCouriers;
  const nextMaxBanners = mergedLimits.banners || planDef.quotas.maxBanners;

  const nextPackageCeiling = getPackageCeilingViewMode(nextPlan);
  const nextDefaultView = getDefaultAdminViewModeForPlan(nextPlan);
  const isPaidUpgrade = nextPlan !== 'free_trial';

  const updatedFeatures: any = {
    ...planDef.features,
    ...(currentTenant.features || {}),
    ...planDef.features,
    ...(params.featureFlags || {}),
    maxBanners: nextMaxBanners,
    maxAdminUsers: nextMaxAdmins,
    variantsPerProduct: mergedLimits.variantsPerProduct,
    maxAdminViewMode: nextPackageCeiling,
    ...(isPaidUpgrade ? { adminViewLocked: false, commitmentExtended: true } : {})
  };

  await updateTenantRecord({
    ...currentTenant,
    id: canonicalTenantId,
    planType: nextPlan,
    maxProducts: nextMaxProducts,
    maxCouriers: nextMaxCouriers,
    maxBanners: nextMaxBanners,
    allowedCouriers: [...planDef.quotas.allowedCouriers],
    allowedPaymentMethods: [...planDef.quotas.allowedPaymentMethods],
    features: updatedFeatures,
    maxAdminViewMode: nextPackageCeiling,
    ...(isPaidUpgrade ? { adminViewLocked: false, commitmentExtended: true } : {})
  });
  clearTenantEntitlementCache(canonicalTenantId);
  if (isDefault) clearTenantEntitlementCache('default-tenant');

  const storeConfigUpdates: Record<string, any> = {
    tier: nextTier,
    limitsActive: nextLimitsActive,
    featureLimits: mergedLimits,
    upgradeRequested: false,
    ...(params.licenseKey !== undefined ? { licenseKey: params.licenseKey } : {}),
    ...(isPaidUpgrade && !existingStoreCfg?.adminViewMode ? { adminViewMode: nextDefaultView } : {}),
    adminWorkspacePolicy: {
      ...(existingStoreCfg?.adminWorkspacePolicy || {}),
      packagePlan: nextPlan,
      maxAllowedViewMode: nextPackageCeiling,
      lockedBySuperAdmin: isPaidUpgrade ? false : Boolean(existingStoreCfg?.adminWorkspacePolicy?.lockedBySuperAdmin),
      commitmentExtended: isPaidUpgrade || Boolean(existingStoreCfg?.adminWorkspacePolicy?.commitmentExtended),
      trialEndsAt: (() => {
        const d = currentTenant.trialEndsAt ? new Date(currentTenant.trialEndsAt) : null;
        return (d && !Number.isNaN(d.getTime())) ? d.toISOString() : undefined;
      })(),
      updatedBy: params.actorEmail || params.actorRole || 'SuperAdmin',
      updatedAt: new Date().toISOString()
    },
    enableAiDescriptions: nextPlan === 'pro' || nextPlan === 'custom' || Boolean(existingStoreCfg?.enableAiDescriptions),
    enableAutoTranslation: nextPlan !== 'free_trial' || Boolean(existingStoreCfg?.enableAutoTranslation),
    enableRiskProfiling: nextPlan !== 'free_trial' || Boolean(existingStoreCfg?.enableRiskProfiling),
    enableWhatsappSlip: nextPlan !== 'free_trial' || Boolean(existingStoreCfg?.enableWhatsappSlip),
    enableBulkCourier: nextPlan === 'pro' || nextPlan === 'custom' || Boolean(existingStoreCfg?.enableBulkCourier),
    enableAuditCsv: nextPlan !== 'free_trial' || Boolean(existingStoreCfg?.enableAuditCsv)
  };

  try {
    await ConfigurationRepository.updateConfig(storeConfigUpdates, canonicalTenantId, {
      bypassOnboardingForSystemOp: true,
      actorId: params.actorId || 'SYSTEM',
      actorEmail: params.actorEmail,
      actorRole: params.actorRole || 'SuperAdmin',
      reason: params.reason || `Entitlements updated to plan ${nextPlan}`,
      operationMode: 'SYSTEM_UPDATE',
      secrets: params.secrets
    });
  } catch (cfgErr: any) {
    if (isProductionEnvironment(params.secrets)) {
      throw cfgErr;
    }
  }

  const db = getCachedDb() || readDatabase();
  if (db) {
    if (isDefault) {
      db.csrlmpLimits = { ...mergedLimits };
      db.config = { ...(db.config || {}), ...storeConfigUpdates };
    } else {
      if (!db.tenantConfigs || typeof db.tenantConfigs !== 'object') db.tenantConfigs = {};
      db.tenantConfigs[canonicalTenantId] = {
        ...(db.tenantConfigs[canonicalTenantId] || {}),
        ...storeConfigUpdates
      };
    }
    await writeDatabase(db).catch(() => {});
  }

  return {
    planType: nextPlan,
    tier: nextTier,
    limitsActive: nextLimitsActive,
    featureLimits: mergedLimits
  };
}
