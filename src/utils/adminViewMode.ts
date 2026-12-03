import { AdminViewMode, AdminWorkspacePolicy } from '../types/configSubtypes';

export type PackagePlanKey = 'free_trial' | 'basic' | 'pro' | 'custom';

export const ADMIN_VIEW_MODES: readonly AdminViewMode[] = ['basic', 'moderate', 'complete'];

const MODE_WEIGHT: Record<AdminViewMode, number> = {
  basic: 1,
  moderate: 2,
  complete: 3
};

export interface AdminViewModeDescriptor {
  id: AdminViewMode;
  label: string;
  shortLabel: string;
  description: string;
  includedHeading: string;
  features: readonly string[];
}

export const ADMIN_VIEW_MODE_DESCRIPTORS: Record<AdminViewMode, AdminViewModeDescriptor> = {
  basic: {
    id: 'basic',
    label: 'Basic Function View',
    shortLabel: 'Basic',
    description: 'Essential daily store operations: overview, orders, products, customers, and core settings.',
    includedHeading: 'Core features included',
    features: [
      'Dashboard Overview (KPIs & quick store shortcuts)',
      'Customer Orders (processing, status updates & bank slip checks)',
      'Products Registry & Categories management',
      'Customer Directory & order history',
      'Core System Configuration (General & Localization, Bank Accounts, Pickup Locations, Shipping Districts & Limits)',
      'Platform Support Desk (submit & track support tickets)'
    ]
  },
  moderate: {
    id: 'moderate',
    label: 'Moderate Function View',
    shortLabel: 'Moderate',
    description: 'Adds inventory stock, returns, finance ledger, promotions, reports, and storefront design tools.',
    includedHeading: 'Everything in Basic, plus',
    features: [
      'Inventory Stock Management (stock adjustments & damaged logs)',
      'Returns & RMA Management workflow',
      'Customer Inquiries inbox',
      'Financial Ledger & Banking reconciliation',
      'Template Management (10 templates) & Theme Customizer',
      'Homepage CMS Builder & Page Sections (Mobile / Tablet / Desktop visibility & column layout)',
      'Media Cloud Library (images & banners)',
      'Marketing, Promos & Banners (coupons & announcements)',
      'Operation & Reports (analytics & operational reports)',
      'Extended Config: Courier Partners & Product Variant Matrix'
    ]
  },
  complete: {
    id: 'complete',
    label: 'Advance (Complete) Function View',
    shortLabel: 'Advance',
    description: 'Full operational suite including staff role access, glossary translations, audit trails, and integrity tools.',
    includedHeading: 'Everything in Basic & Moderate, plus',
    features: [
      'Glossary & Translations (multi-language dictionary EN / SI / TA)',
      'Staff & Role Access (multi-admin seats & role permissions)',
      'System Audit Trail (activity & security change logs)',
      'Advanced Config: Data Integrity Monitor (sweeps & seed verification)',
      'Advanced Config: System Audit Matrix'
    ]
  }
};

export function normalizeAdminViewMode(raw?: unknown): AdminViewMode | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'basic' || cleaned === 'moderate' || cleaned === 'complete') {
    return cleaned;
  }
  return undefined;
}

export function resolvePackagePlanKey(rawPlanOrTier?: string | null): PackagePlanKey {
  if (!rawPlanOrTier || typeof rawPlanOrTier !== 'string') return 'free_trial';
  const clean = rawPlanOrTier.trim().toLowerCase();
  if (clean === 'custom' || clean === 'enterprise' || clean === 'enterprise_unlimited') return 'custom';
  if (clean === 'pro' || clean === 'premium' || clean === 't3') return 'pro';
  if (clean === 'basic' || clean === 'standard' || clean === 't2') return 'basic';
  return 'free_trial';
}

export function getPackageCeilingViewMode(_plan: PackagePlanKey): AdminViewMode {
  // All three view modes (Basic, Moderate, Advance/Complete) are toggleable unless restricted
  // by Platform Super Admin or when an active free trial has expired without commitment extension.
  return 'complete';
}

export function getDefaultAdminViewModeForPlan(plan: PackagePlanKey): AdminViewMode {
  switch (plan) {
    case 'pro':
    case 'custom':
      return 'complete';
    case 'basic':
      return 'moderate';
    case 'free_trial':
    default:
      return 'basic';
  }
}

export function clampAdminViewMode(mode: AdminViewMode, maxMode: AdminViewMode): AdminViewMode {
  return MODE_WEIGHT[mode] <= MODE_WEIGHT[maxMode] ? mode : maxMode;
}

export function minAdminViewMode(a: AdminViewMode, b: AdminViewMode): AdminViewMode {
  return MODE_WEIGHT[a] <= MODE_WEIGHT[b] ? a : b;
}

export function isModeWithinCeiling(mode: AdminViewMode, maxMode: AdminViewMode): boolean {
  return MODE_WEIGHT[mode] <= MODE_WEIGHT[maxMode];
}

export interface TenantWorkspaceLike {
  planType?: string;
  trialEndsAt?: Date | string | null;
  adminViewMode?: AdminViewMode;
  maxAdminViewMode?: AdminViewMode;
  adminViewLocked?: boolean;
  commitmentExtended?: boolean;
  features?: Record<string, any>;
}

export interface ConfigWorkspaceLike {
  tier?: string;
  adminViewMode?: AdminViewMode;
  adminWorkspacePolicy?: AdminWorkspacePolicy;
}

export interface ResolvedAdminWorkspaceState {
  activeMode: AdminViewMode;
  requestedMode: AdminViewMode;
  maxAllowedMode: AdminViewMode;
  packageCeilingMode: AdminViewMode;
  allowedModes: AdminViewMode[];
  packagePlan: PackagePlanKey;
  isLockedBySuperAdmin: boolean;
  isTrialExpired: boolean;
  commitmentExtended: boolean;
  trialEndsAt: string | null;
  trialDaysRemaining: number | null;
  canSwitchMode: boolean;
  lockReason: 'none' | 'trial_expired' | 'super_admin_locked';
}

export function resolveAdminWorkspaceState(params: {
  config?: ConfigWorkspaceLike | null;
  tenant?: TenantWorkspaceLike | null;
  nowMs?: number;
}): ResolvedAdminWorkspaceState {
  const { config, tenant, nowMs = Date.now() } = params;
  const policy = config?.adminWorkspacePolicy;
  const tenantFeatures = tenant?.features || {};

  const packagePlan = resolvePackagePlanKey(
    tenant?.planType ||
    policy?.packagePlan ||
    config?.tier
  );

  const packageCeilingMode = getPackageCeilingViewMode(packagePlan);

  const rawTrialEnd = tenant?.trialEndsAt ?? policy?.trialEndsAt ?? tenantFeatures.trialEndsAt ?? null;
  let trialEndsAtIso: string | null = null;
  let trialDaysRemaining: number | null = null;
  let trialTimeElapsed = false;

  if (rawTrialEnd) {
    const endMs = new Date(rawTrialEnd as any).getTime();
    if (Number.isFinite(endMs) && endMs > 0) {
      trialEndsAtIso = new Date(endMs).toISOString();
      const diffMs = endMs - nowMs;
      trialDaysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      if (diffMs <= 0) {
        trialTimeElapsed = true;
      }
    }
  }

  const commitmentExtended = Boolean(
    tenant?.commitmentExtended ??
    tenantFeatures.commitmentExtended ??
    policy?.commitmentExtended ??
    (packagePlan !== 'free_trial')
  );

  const isTrialExpired = packagePlan === 'free_trial' && trialTimeElapsed && !commitmentExtended;

  const superAdminMax =
    normalizeAdminViewMode(tenant?.maxAdminViewMode) ||
    normalizeAdminViewMode(tenantFeatures.maxAdminViewMode) ||
    normalizeAdminViewMode(policy?.maxAllowedViewMode) ||
    packageCeilingMode;

  const isLockedBySuperAdmin = Boolean(
    tenant?.adminViewLocked ??
    tenantFeatures.adminViewLocked ??
    policy?.lockedBySuperAdmin
  );

  const maxAllowedMode: AdminViewMode = isTrialExpired
    ? 'basic'
    : minAdminViewMode(packageCeilingMode, superAdminMax);

  const requestedMode: AdminViewMode =
    normalizeAdminViewMode(config?.adminViewMode) ||
    normalizeAdminViewMode(tenant?.adminViewMode) ||
    normalizeAdminViewMode(tenantFeatures.adminViewMode) ||
    normalizeAdminViewMode(policy?.lockedMode) ||
    getDefaultAdminViewModeForPlan(packagePlan);

  const pinnedLockedMode =
    normalizeAdminViewMode(policy?.lockedMode) ||
    normalizeAdminViewMode(tenant?.adminViewMode) ||
    normalizeAdminViewMode(tenantFeatures.adminViewMode) ||
    requestedMode;

  const activeMode: AdminViewMode = isTrialExpired
    ? 'basic'
    : isLockedBySuperAdmin
      ? clampAdminViewMode(pinnedLockedMode, maxAllowedMode)
      : clampAdminViewMode(requestedMode, maxAllowedMode);

  const allowedModes: AdminViewMode[] = (isTrialExpired || isLockedBySuperAdmin)
    ? [activeMode]
    : ADMIN_VIEW_MODES.filter((m) => isModeWithinCeiling(m, maxAllowedMode));

  const canSwitchMode = allowedModes.length > 1 && !isLockedBySuperAdmin && !isTrialExpired;

  const lockReason: ResolvedAdminWorkspaceState['lockReason'] = isTrialExpired
    ? 'trial_expired'
    : isLockedBySuperAdmin
      ? 'super_admin_locked'
      : 'none';

  return {
    activeMode,
    requestedMode,
    maxAllowedMode,
    packageCeilingMode,
    allowedModes,
    packagePlan,
    isLockedBySuperAdmin,
    isTrialExpired,
    commitmentExtended,
    trialEndsAt: trialEndsAtIso,
    trialDaysRemaining,
    canSwitchMode,
    lockReason
  };
}

// Tabs visible in each function view level (evaluated after RBAC role check; SuperAdmin always sees all)
const BASIC_VIEW_TABS: ReadonlySet<string> = new Set([
  'overview',
  'orders',
  'products',
  'categories',
  'customers',
  'configuration',
  'settings',
  'shipping',
  'platform_support'
]);

const MODERATE_VIEW_TABS: ReadonlySet<string> = new Set([
  ...BASIC_VIEW_TABS,
  'inventory',
  'returns',
  'inquiries',
  'finance',
  'select_template',
  'customize_template',
  'cms',
  'page_sections',
  'cloudinary',
  'promotions',
  'reports'
]);

const COMPLETE_VIEW_TABS: ReadonlySet<string> = new Set([
  ...MODERATE_VIEW_TABS,
  'glossary',
  'staff',
  'audit',
  'superadmin'
]);

export function isTabVisibleInAdminViewMode(
  tabId: string,
  viewMode: AdminViewMode,
  userRole?: string | null
): boolean {
  if (userRole === 'SuperAdmin') return true;
  if (tabId === 'superadmin') return false;
  if (viewMode === 'complete') return COMPLETE_VIEW_TABS.has(tabId);
  if (viewMode === 'moderate') return MODERATE_VIEW_TABS.has(tabId);
  return BASIC_VIEW_TABS.has(tabId);
}

const BASIC_CONFIG_SUBTABS: ReadonlySet<string> = new Set([
  'general',
  'banks',
  'pickups',
  'districts',
  'limits'
]);

const MODERATE_CONFIG_SUBTABS: ReadonlySet<string> = new Set([
  ...BASIC_CONFIG_SUBTABS,
  'couriers',
  'variants'
]);

export function isConfigSubTabVisibleInAdminViewMode(
  subTabId: string,
  viewMode: AdminViewMode,
  userRole?: string | null
): boolean {
  if (userRole === 'SuperAdmin' || viewMode === 'complete') return true;
  if (viewMode === 'moderate') return MODERATE_CONFIG_SUBTABS.has(subTabId);
  return BASIC_CONFIG_SUBTABS.has(subTabId);
}

export interface SubscriptionGateConfigLike {
  featureFlags?: Array<{ feature_key?: string; enabled?: boolean }> | null;
  enableAiDescriptions?: boolean;
  enableAutoTranslation?: boolean;
  enableRiskProfiling?: boolean;
  enableWhatsappSlip?: boolean;
  enableBulkCourier?: boolean;
  enableAuditCsv?: boolean;
  [key: string]: any;
}

const DEFAULT_MODULE_FLAG_STATES: Record<string, boolean> = {
  core_storefront: true,
  product_management: true,
  inventory_management: true,
  order_processing: true,
  customer_management: true,
  coupons_promotions: true,
  referral_system: true,
  translation_cts: true,
  site_templates: true,
  cloudinary_media: true,
  logistics_delivery: true,
  reports_analytics: true,
  hero_slider: false,
  ai_content_gen: false,
  future_payment_gateway: false,
  future_central_sync: false
};

export function hasSubscriptionFeatureFlagEntry(
  config: SubscriptionGateConfigLike | null | undefined,
  featureKey: string
): boolean {
  if (!config || !Array.isArray(config.featureFlags)) return false;
  return config.featureFlags.some((f) => f && f.feature_key === featureKey);
}

export function isSubscriptionFeatureFlagEnabled(
  config: SubscriptionGateConfigLike | null | undefined,
  featureKey: string,
  fallbackDefault?: boolean
): boolean {
  if (config && Array.isArray(config.featureFlags) && config.featureFlags.length > 0) {
    const match = config.featureFlags.find((f) => f && f.feature_key === featureKey);
    if (match !== undefined) {
      return Boolean(match.enabled);
    }
  }
  if (fallbackDefault !== undefined) return fallbackDefault;
  return DEFAULT_MODULE_FLAG_STATES[featureKey] ?? true;
}

export function isTabEnabledBySubscription(
  tabId: string,
  config?: SubscriptionGateConfigLike | null,
  tenantFeatures?: Record<string, any> | null,
  userRole?: string | null
): boolean {
  if (userRole === 'SuperAdmin' || tabId === 'superadmin') return true;
  if (!config && !tenantFeatures) return true;

  switch (tabId) {
    case 'promotions':
      return isSubscriptionFeatureFlagEnabled(config, 'coupons_promotions', true);
    case 'glossary':
      return isSubscriptionFeatureFlagEnabled(config, 'translation_cts', true);
    case 'select_template':
    case 'customize_template':
      return isSubscriptionFeatureFlagEnabled(config, 'site_templates', true);
    case 'cloudinary':
      return isSubscriptionFeatureFlagEnabled(config, 'cloudinary_media', true);
    case 'reports':
    case 'audit':
      return isSubscriptionFeatureFlagEnabled(config, 'reports_analytics', true);
    default:
      return true;
  }
}

export function isConfigSubTabEnabledBySubscription(
  subTabId: string,
  config?: SubscriptionGateConfigLike | null,
  userRole?: string | null
): boolean {
  if (userRole === 'SuperAdmin') return true;
  if (!config) return true;
  if (subTabId === 'couriers' || subTabId === 'districts') {
    return isSubscriptionFeatureFlagEnabled(config, 'logistics_delivery', true);
  }
  return true;
}

export function isAutoTranslationEnabled(config?: SubscriptionGateConfigLike | null): boolean {
  if (!config) return true;
  if (config.enableAutoTranslation === false) return false;
  return isSubscriptionFeatureFlagEnabled(config, 'translation_cts', true);
}

export function isAiDescriptionsEnabled(config?: SubscriptionGateConfigLike | null): boolean {
  if (!config) return true;
  if (config.enableAiDescriptions === false) return false;
  if (hasSubscriptionFeatureFlagEntry(config, 'ai_content_gen')) {
    return isSubscriptionFeatureFlagEnabled(config, 'ai_content_gen', false);
  }
  return true;
}

export function isRiskProfilingEnabled(config?: SubscriptionGateConfigLike | null): boolean {
  return config?.enableRiskProfiling !== false;
}

export function isWhatsappSlipEnabled(
  config?: SubscriptionGateConfigLike | null,
  tenantFeatures?: Record<string, any> | null
): boolean {
  if (config?.enableWhatsappSlip === false) return false;
  if (tenantFeatures?.whatsappCheckout === false) return false;
  return true;
}

export function isBulkCourierEnabled(config?: SubscriptionGateConfigLike | null): boolean {
  if (!config) return true;
  if (config.enableBulkCourier === false) return false;
  return isSubscriptionFeatureFlagEnabled(config, 'logistics_delivery', true);
}

export function isAuditCsvEnabled(config?: SubscriptionGateConfigLike | null): boolean {
  if (!config) return true;
  if (config.enableAuditCsv === false) return false;
  return isSubscriptionFeatureFlagEnabled(config, 'reports_analytics', true);
}
