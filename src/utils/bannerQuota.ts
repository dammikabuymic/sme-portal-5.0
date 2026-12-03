import { AnnouncementBanner, Config } from '../types';
import { CANONICAL_DEFAULT_TENANT_ID, resolveCanonicalTenantId } from './idGenerator';

export interface BannerQuotaResolution {
  maxBanners: number;
  isUnlimited: boolean;
  isFreeTier: boolean;
}

/**
 * Resolves the authoritative maximum active promotional banner limit for a merchant/tenant.
 * Free plan / trial strictly defaults to 1 active promotional banner unless upgraded by Super Admin.
 */
export function resolveBannerQuota(params: {
  config?: Partial<Config> | null;
  tenant?: { planType?: string; maxBanners?: number; features?: Record<string, any> } | null;
}): BannerQuotaResolution {
  const { config, tenant } = params;

  const tierRaw = String(config?.tier || '').trim().toUpperCase();
  const planRaw = String(tenant?.planType || '').trim().toLowerCase();

  const isUnlimitedTier =
    config?.limitsActive === false ||
    tierRaw === 'ENTERPRISE_UNLIMITED' ||
    tierRaw === 'T3' ||
    tierRaw === 'PREMIUM';

  if (isUnlimitedTier) {
    const explicit = Number(tenant?.maxBanners ?? config?.featureLimits?.banners);
    return {
      maxBanners: Number.isFinite(explicit) && explicit > 0 ? Math.floor(explicit) : 9999,
      isUnlimited: true,
      isFreeTier: false
    };
  }

  // Prefer explicit tenant quota (managed by Super Admin), then featureLimits.banners
  const tenantMax = Number(tenant?.maxBanners ?? tenant?.features?.maxBanners);
  if (Number.isFinite(tenantMax) && tenantMax >= 1) {
    return {
      maxBanners: Math.floor(tenantMax),
      isUnlimited: false,
      isFreeTier: planRaw === 'free_trial' && tenantMax <= 1
    };
  }

  const configMax = Number(config?.featureLimits?.banners);
  if (Number.isFinite(configMax) && configMax >= 1) {
    return {
      maxBanners: Math.floor(configMax),
      isUnlimited: false,
      isFreeTier: (tierRaw === 'FREE' || tierRaw === 'DEMO_LOCKED' || tierRaw === 'T1' || planRaw === 'free_trial') && configMax <= 1
    };
  }

  // Plan-derived defaults
  if (planRaw === 'custom') return { maxBanners: 50, isUnlimited: false, isFreeTier: false };
  if (planRaw === 'pro' || tierRaw === 'STANDARD' || tierRaw === 'T2') {
    return { maxBanners: planRaw === 'pro' ? 10 : 3, isUnlimited: false, isFreeTier: false };
  }
  if (planRaw === 'basic') return { maxBanners: 3, isUnlimited: false, isFreeTier: false };

  // Strict Free Version default: 1 promotional banner
  return {
    maxBanners: 1,
    isUnlimited: false,
    isFreeTier: true
  };
}

/**
 * Counts active promotional banners scoped to a specific tenant.
 */
export function countActiveTenantBanners(
  announcements: AnnouncementBanner[] = [],
  tenantId: string = CANONICAL_DEFAULT_TENANT_ID,
  excludeBannerId?: string
): number {
  const canonicalTarget = resolveCanonicalTenantId(tenantId);
  const isDefault = canonicalTarget === CANONICAL_DEFAULT_TENANT_ID;

  return (announcements || []).filter((item) => {
    if (!item || item.isActive === false) return false;
    if (excludeBannerId && item.id === excludeBannerId) return false;

    if (!item.tenantId) {
      return isDefault;
    }
    return resolveCanonicalTenantId(item.tenantId) === canonicalTarget;
  }).length;
}

/**
 * Filters active, scheduled-valid, home-page promotional banners up to the tenant's allowed limit.
 */
export function getActiveHomePromotionalBanners(
  announcements: AnnouncementBanner[] = [],
  config?: Partial<Config> | null,
  tenant?: { planType?: string; maxBanners?: number; features?: Record<string, any> } | null,
  nowMs: number = Date.now()
): AnnouncementBanner[] {
  const quota = resolveBannerQuota({ config, tenant });
  const maxAllowed = quota.isUnlimited ? Infinity : Math.max(1, quota.maxBanners);

  const eligible = (announcements || []).filter((b) => {
    if (!b || b.isActive === false) return false;
    const target = (b.targetPage || 'all').toLowerCase();
    if (target !== 'all' && target !== 'home') return false;

    if (b.startDate) {
      const startMs = new Date(b.startDate).getTime();
      if (!Number.isNaN(startMs) && nowMs < startMs) return false;
    }
    if (b.endDate) {
      // Treat YYYY-MM-DD end dates as inclusive through end of day
      const rawEnd = String(b.endDate).trim();
      const endMs = /^\d{4}-\d{2}-\d{2}$/.test(rawEnd)
        ? new Date(`${rawEnd}T23:59:59.999Z`).getTime()
        : new Date(rawEnd).getTime();
      if (!Number.isNaN(endMs) && nowMs > endMs) return false;
    }
    return true;
  });

  return Number.isFinite(maxAllowed) ? eligible.slice(0, maxAllowed) : eligible;
}
