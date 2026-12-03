import { getNeonSql, invalidateAppCache } from '../kernel';
import {
  isProductionEnvironment,
  CommercialPlan,
  COMMERCIAL_PLANS,
  validateAndResolvePlan,
  PlanFeatures
} from '../core/environment';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  generateDeterministicSystemId,
  ID_PREFIX,
  isDefaultTenantIdentifier,
  isValidStandardSystemId,
  resolveCanonicalTenantId
} from '../../utils/idGenerator';

import type { AdminViewMode } from '../../types/configSubtypes';
import { normalizeAdminViewMode } from '../../utils/adminViewMode';

export type TenantFeatures = PlanFeatures & {
  adminViewMode?: AdminViewMode;
  maxAdminViewMode?: AdminViewMode;
  adminViewLocked?: boolean;
  commitmentExtended?: boolean;
};

export interface TenantContext {
  id: string;
  name: string;
  planType: CommercialPlan;
  trialEndsAt: Date | string;
  maxCouriers: number;
  maxProducts: number;
  maxBanners?: number;
  allowedCouriers: string[];
  allowedPaymentMethods: string[];
  features: TenantFeatures;
  adminViewMode?: AdminViewMode;
  maxAdminViewMode?: AdminViewMode;
  adminViewLocked?: boolean;
  commitmentExtended?: boolean;
}

export interface HonoTenantEnv {
  Variables: {
    tenant: TenantContext;
    jwtPayload?: any;
    user?: any;
  };
}

export const DEFAULT_FREE_TRIAL_FEATURES: TenantFeatures = { ...COMMERCIAL_PLANS.free_trial.features };

// Memory Cache for fast Edge performance & test isolation
export const tenantStore = new Map<string, TenantContext>();

export function getDefaultTenant(tenantId: string = 'default-tenant', planType: CommercialPlan = 'free_trial'): TenantContext {
  const trialEndsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const planDef = COMMERCIAL_PLANS[planType] || COMMERCIAL_PLANS.free_trial;
  return {
    id: tenantId,
    name: isDefaultTenantIdentifier(tenantId) ? 'Default Store' : `Tenant (${tenantId})`,
    planType,
    trialEndsAt,
    maxCouriers: planDef.quotas.maxCouriers,
    maxProducts: planDef.quotas.maxProducts,
    maxBanners: planDef.quotas.maxBanners,
    allowedCouriers: [...planDef.quotas.allowedCouriers],
    allowedPaymentMethods: [...planDef.quotas.allowedPaymentMethods],
    features: { ...planDef.features },
  };
}

export async function getTenantFromDb(tenantId: string = 'default-tenant'): Promise<TenantContext | null> {
  if (!tenantId) return null;
  const canonicalId = resolveCanonicalTenantId(tenantId);
  if (tenantStore.has(tenantId)) {
    return tenantStore.get(tenantId)!;
  }
  if (canonicalId !== tenantId && tenantStore.has(canonicalId)) {
    return tenantStore.get(canonicalId)!;
  }

  const sql = getNeonSql();
  if (sql) {
    try {
      const rows = await sql`
        SELECT * FROM tenants
        WHERE id = ${tenantId} OR id = ${canonicalId}
        LIMIT 1
      `;
      if (rows && rows.length > 0) {
        const row = rows[0];
        const { plan: planType } = validateAndResolvePlan(row.plan_type);
        const planDef = COMMERCIAL_PLANS[planType];
        const parsedFeatures = typeof row.features === 'object' && row.features !== null ? { ...planDef.features, ...row.features } : { ...planDef.features };
        const resolvedMaxBanners = Number(row.max_banners ?? parsedFeatures.maxBanners);
        const adminViewMode = normalizeAdminViewMode(parsedFeatures.adminViewMode);
        const maxAdminViewMode = normalizeAdminViewMode(parsedFeatures.maxAdminViewMode);
        const adminViewLocked = parsedFeatures.adminViewLocked !== undefined ? Boolean(parsedFeatures.adminViewLocked) : undefined;
        const commitmentExtended = parsedFeatures.commitmentExtended !== undefined ? Boolean(parsedFeatures.commitmentExtended) : undefined;
        const rawTrialDate = row.trial_ends_at ? new Date(row.trial_ends_at) : null;
        const safeTrialEndsAt = (rawTrialDate && !Number.isNaN(rawTrialDate.getTime()))
          ? rawTrialDate
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        const tenant: TenantContext = {
          id: row.id,
          name: row.name,
          planType,
          trialEndsAt: safeTrialEndsAt,
          maxCouriers: row.max_couriers || planDef.quotas.maxCouriers,
          maxProducts: row.max_products || planDef.quotas.maxProducts,
          maxBanners: Number.isFinite(resolvedMaxBanners) && resolvedMaxBanners >= 1 ? Math.floor(resolvedMaxBanners) : planDef.quotas.maxBanners,
          allowedCouriers: Array.isArray(row.allowed_couriers) ? row.allowed_couriers : [...planDef.quotas.allowedCouriers],
          allowedPaymentMethods: Array.isArray(row.allowed_payment_methods) ? row.allowed_payment_methods : [...planDef.quotas.allowedPaymentMethods],
          features: parsedFeatures,
          ...(adminViewMode ? { adminViewMode } : {}),
          ...(maxAdminViewMode ? { maxAdminViewMode } : {}),
          ...(adminViewLocked !== undefined ? { adminViewLocked } : {}),
          ...(commitmentExtended !== undefined ? { commitmentExtended } : {})
        };
        tenantStore.set(tenant.id, tenant);
        tenantStore.set(tenantId, tenant);
        return tenant;
      }
    } catch {
      // Fallback on neon failure
    }
  }

  if (isProductionEnvironment()) {
    return null;
  }

  const fallback = getDefaultTenant(tenantId);
  tenantStore.set(tenantId, fallback);
  return fallback;
}

export async function updateTenantRecord(updated: TenantContext): Promise<TenantContext> {
  const canonicalId = resolveCanonicalTenantId(updated.id);
  const planDef = COMMERCIAL_PLANS[updated.planType] || COMMERCIAL_PLANS.free_trial;
  const normalizedMaxBanners = Number.isFinite(Number(updated.maxBanners)) && Number(updated.maxBanners) >= 1
    ? Math.floor(Number(updated.maxBanners))
    : planDef.quotas.maxBanners;
  const resolvedAdminViewMode = normalizeAdminViewMode(updated.adminViewMode ?? (updated.features as any)?.adminViewMode);
  const resolvedMaxAdminViewMode = normalizeAdminViewMode(updated.maxAdminViewMode ?? (updated.features as any)?.maxAdminViewMode);
  const resolvedAdminViewLocked = updated.adminViewLocked !== undefined
    ? Boolean(updated.adminViewLocked)
    : ((updated.features as any)?.adminViewLocked !== undefined ? Boolean((updated.features as any).adminViewLocked) : undefined);
  const resolvedCommitmentExtended = updated.commitmentExtended !== undefined
    ? Boolean(updated.commitmentExtended)
    : ((updated.features as any)?.commitmentExtended !== undefined ? Boolean((updated.features as any).commitmentExtended) : undefined);

  const normalizedUpdated: TenantContext = {
    ...updated,
    maxBanners: normalizedMaxBanners,
    ...(resolvedAdminViewMode ? { adminViewMode: resolvedAdminViewMode } : {}),
    ...(resolvedMaxAdminViewMode ? { maxAdminViewMode: resolvedMaxAdminViewMode } : {}),
    ...(resolvedAdminViewLocked !== undefined ? { adminViewLocked: resolvedAdminViewLocked } : {}),
    ...(resolvedCommitmentExtended !== undefined ? { commitmentExtended: resolvedCommitmentExtended } : {}),
    features: {
      ...updated.features,
      maxBanners: normalizedMaxBanners,
      ...(resolvedAdminViewMode ? { adminViewMode: resolvedAdminViewMode } : {}),
      ...(resolvedMaxAdminViewMode ? { maxAdminViewMode: resolvedMaxAdminViewMode } : {}),
      ...(resolvedAdminViewLocked !== undefined ? { adminViewLocked: resolvedAdminViewLocked } : {}),
      ...(resolvedCommitmentExtended !== undefined ? { commitmentExtended: resolvedCommitmentExtended } : {})
    } as any
  };
  tenantStore.set(normalizedUpdated.id, normalizedUpdated);
  if (canonicalId !== normalizedUpdated.id) {
    tenantStore.set(canonicalId, normalizedUpdated);
  }
  invalidateAppCache(`tenant_onboarding:${canonicalId}`);
  invalidateAppCache(`tenant_onboarding:${normalizedUpdated.id}`);

  const sql = getNeonSql();
  if (sql) {
    try {
      const dbId = isDefaultTenantIdentifier(normalizedUpdated.id) ? CANONICAL_DEFAULT_TENANT_ID : normalizedUpdated.id;
      const tenantUid = isValidStandardSystemId(dbId, ID_PREFIX.TENANT)
        ? dbId
        : generateDeterministicSystemId(ID_PREFIX.TENANT, dbId, normalizedUpdated.name);
      await sql`
        INSERT INTO tenants (system_uid, id, name, plan_type, trial_ends_at, max_couriers, max_products, allowed_couriers, allowed_payment_methods, features)
        VALUES (
          ${tenantUid},
          ${dbId},
          ${normalizedUpdated.name},
          ${normalizedUpdated.planType},
          ${(() => {
            const d = normalizedUpdated.trialEndsAt ? new Date(normalizedUpdated.trialEndsAt) : null;
            return (d && !Number.isNaN(d.getTime())) ? d.toISOString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
          })()},
          ${normalizedUpdated.maxCouriers},
          ${normalizedUpdated.maxProducts},
          ${JSON.stringify(normalizedUpdated.allowedCouriers)}::jsonb,
          ${JSON.stringify(normalizedUpdated.allowedPaymentMethods)}::jsonb,
          ${JSON.stringify(normalizedUpdated.features)}::jsonb
        )
        ON CONFLICT (id) DO UPDATE SET
          system_uid = COALESCE(tenants.system_uid, EXCLUDED.system_uid),
          name = EXCLUDED.name,
          plan_type = EXCLUDED.plan_type,
          trial_ends_at = EXCLUDED.trial_ends_at,
          max_couriers = EXCLUDED.max_couriers,
          max_products = EXCLUDED.max_products,
          allowed_couriers = EXCLUDED.allowed_couriers,
          allowed_payment_methods = EXCLUDED.allowed_payment_methods,
          features = EXCLUDED.features,
          updated_at = CURRENT_TIMESTAMP;
      `;
    } catch (err: any) {
      console.warn('[TenantStore] DB write warning:', err.message);
    }
  }

  return normalizedUpdated;
}

export function getAllTenantsInStore(): TenantContext[] {
  if (tenantStore.size === 0) {
    const def = getDefaultTenant(CANONICAL_DEFAULT_TENANT_ID);
    tenantStore.set(def.id, def);
  }
  return Array.from(tenantStore.values());
}
