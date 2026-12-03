export type UserRole =
  | 'SuperAdmin'
  | 'MerchantAdmin'
  | 'StoreManager'
  | 'Finance'
  | 'Staff'
  | 'CustomerSupport';

export type AnyUserRole = UserRole | 'Customer';

export const ADMIN_PORTAL_ROLES: readonly UserRole[] = [
  'MerchantAdmin',
  'StoreManager',
  'Finance',
  'CustomerSupport',
  'Staff',
];

export function isAdminPortalRole(role?: string | null): boolean {
  if (!role) return false;
  const trimmed = role.trim();
  return (ADMIN_PORTAL_ROLES as readonly string[]).includes(trimmed);
}

export function isStaffOrAdminRole(role?: string | null): boolean {
  if (!role) return false;
  const trimmed = role.trim();
  return trimmed === 'SuperAdmin' || (ADMIN_PORTAL_ROLES as readonly string[]).includes(trimmed);
}

export type AppResource =
  | 'overview'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'customers'
  | 'promotions'
  | 'cms'
  | 'finance'
  | 'reports'
  | 'staff'
  | 'config'
  | 'templates'
  | 'audit'
  | 'superadmin';

export type PermissionAction = 'view' | 'edit' | 'create' | 'delete' | 'export';

/**
 * Standard enterprise RBAC permission matrix (NIST/OWASP compliant)
 */
export const ROLE_PERMISSIONS: Record<UserRole, Partial<Record<AppResource, PermissionAction[]>>> = {
  SuperAdmin: {
    overview: ['view', 'export'],
    orders: ['view', 'create', 'edit', 'delete', 'export'],
    products: ['view', 'create', 'edit', 'delete', 'export'],
    inventory: ['view', 'edit', 'export'],
    customers: ['view', 'create', 'edit', 'delete', 'export'],
    promotions: ['view', 'create', 'edit', 'delete'],
    cms: ['view', 'edit'],
    finance: ['view', 'edit', 'export'],
    reports: ['view', 'export'],
    staff: ['view', 'create', 'edit', 'delete'],
    config: ['view', 'edit'],
    templates: ['view', 'edit'],
    audit: ['view', 'export'],
    superadmin: ['view', 'edit', 'create', 'delete', 'export'],
  },
  MerchantAdmin: {
    overview: ['view', 'export'],
    orders: ['view', 'create', 'edit', 'delete', 'export'],
    products: ['view', 'create', 'edit', 'delete', 'export'],
    inventory: ['view', 'edit', 'export'],
    customers: ['view', 'create', 'edit', 'delete', 'export'],
    promotions: ['view', 'create', 'edit', 'delete'],
    cms: ['view', 'edit'],
    finance: ['view', 'edit', 'export'],
    reports: ['view', 'export'],
    staff: ['view', 'create', 'edit', 'delete'],
    config: ['view', 'edit'],
    templates: ['view', 'edit'],
    audit: ['view', 'export'],
    superadmin: [],
  },
  StoreManager: {
    overview: ['view'],
    orders: ['view', 'create', 'edit', 'export'],
    products: ['view', 'create', 'edit', 'delete'],
    inventory: ['view', 'edit', 'export'],
    customers: ['view', 'create', 'edit'],
    promotions: ['view', 'create', 'edit'],
    cms: ['view', 'edit'],
    reports: ['view', 'export'],
    finance: ['view'],
    staff: ['view'],
    config: ['view'],
    templates: ['view'],
    audit: ['view'],
    superadmin: [],
  },
  Finance: {
    overview: ['view', 'export'],
    orders: ['view', 'edit', 'export'], // verify payments & bank slips
    finance: ['view', 'edit', 'export'],
    reports: ['view', 'export'],
    customers: ['view', 'export'],
    products: ['view'],
    inventory: ['view'],
    audit: ['view'],
    promotions: [],
    cms: [],
    staff: [],
    config: [],
    templates: [],
    superadmin: [],
  },
  Staff: {
    orders: ['view', 'edit'], // process fulfillment and status
    inventory: ['view', 'edit'], // adjust stock quantities
    overview: ['view'],
    products: ['view'],
    customers: ['view'],
    promotions: [],
    cms: [],
    finance: [],
    reports: [],
    staff: [],
    config: [],
    templates: [],
    audit: [],
    superadmin: [],
  },
  CustomerSupport: {
    orders: ['view'],
    customers: ['view', 'edit'],
    products: ['view'],
    overview: ['view'],
    inventory: ['view'],
    promotions: ['view'],
    cms: [],
    finance: [],
    reports: [],
    staff: [],
    config: [],
    templates: [],
    audit: [],
    superadmin: [],
  },
};

/**
 * Maps tab names to resources
 */
export const TAB_TO_RESOURCE: Record<string, AppResource> = {
  overview: 'overview',
  orders: 'orders',
  products: 'products',
  categories: 'products',
  inventory: 'inventory',
  customers: 'customers',
  inquiries: 'customers',
  returns: 'orders',
  platform_support: 'overview',
  promotions: 'promotions',
  cms: 'cms',
  page_sections: 'cms',
  cloudinary: 'cms',
  glossary: 'cms',
  finance: 'finance',
  reports: 'reports',
  staff: 'staff',
  config: 'config',
  configuration: 'config',
  settings: 'config',
  shipping: 'config',
  templates: 'templates',
  select_template: 'templates',
  customize_template: 'templates',
  audit: 'audit',
  superadmin: 'superadmin',
};

/**
 * Normalizes role string to canonical UserRole
 */
export function normalizeRole(rawRole?: string | null): UserRole {
  if (!rawRole) return 'MerchantAdmin';
  const cleaned = rawRole.trim().toLowerCase();
  if (cleaned.includes('super')) return 'SuperAdmin';
  if (cleaned.includes('merchant') || cleaned.includes('admin') || cleaned.includes('owner')) return 'MerchantAdmin';
  if (cleaned.includes('manager')) return 'StoreManager';
  if (cleaned.includes('finance') || cleaned.includes('account')) return 'Finance';
  if (cleaned.includes('support')) return 'CustomerSupport';
  if (cleaned.includes('staff') || cleaned.includes('fulfillment') || cleaned.includes('inventory')) return 'Staff';
  return 'MerchantAdmin';
}

/**
 * Checks whether a given role can access a specific admin tab
 */
export function canAccessTab(role: string | undefined | null, tabId: string): boolean {
  const normRole = normalizeRole(role);
  if (normRole === 'SuperAdmin') return true;

  const resource = TAB_TO_RESOURCE[tabId] || (tabId as AppResource);
  const permissions = ROLE_PERMISSIONS[normRole]?.[resource];
  return Array.isArray(permissions) && permissions.length > 0;
}

/**
 * Checks if a user has a specific permission for a resource and action
 */
export function hasPermission(
  role: string | undefined | null,
  resource: AppResource,
  action: PermissionAction = 'view'
): boolean {
  const normRole = normalizeRole(role);
  if (normRole === 'SuperAdmin') return true;

  const actions = ROLE_PERMISSIONS[normRole]?.[resource];
  return Array.isArray(actions) && actions.includes(action);
}

/**
 * Role badge styling & metadata
 */
export function getRoleBadge(role: string | undefined | null): {
  label: string;
  badgeClass: string;
  textClass: string;
  borderClass: string;
  description: string;
} {
  const normRole = normalizeRole(role);
  switch (normRole) {
    case 'SuperAdmin':
      return {
        label: 'Super Admin',
        badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
        textClass: 'text-purple-700',
        borderClass: 'border-purple-500',
        description: 'Root system privileges across all tenants and modules',
      };
    case 'MerchantAdmin':
      return {
        label: 'Merchant Admin',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        textClass: 'text-emerald-700',
        borderClass: 'border-emerald-500',
        description: 'Full store owner authority across catalog, orders, finance, and staff',
      };
    case 'StoreManager':
      return {
        label: 'Store Manager',
        badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
        textClass: 'text-blue-700',
        borderClass: 'border-blue-500',
        description: 'Store operations, catalog management, and customer relations',
      };
    case 'Finance':
      return {
        label: 'Finance / Accounts',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
        textClass: 'text-amber-700',
        borderClass: 'border-amber-500',
        description: 'Financial ledger, bank transfer verification, and revenue reports',
      };
    case 'Staff':
      return {
        label: 'Fulfillment Staff',
        badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
        textClass: 'text-slate-700',
        borderClass: 'border-slate-500',
        description: 'Daily order packing, dispatching, and inventory adjustments',
      };
    case 'CustomerSupport':
      return {
        label: 'Customer Support',
        badgeClass: 'bg-teal-100 text-teal-800 border-teal-300',
        textClass: 'text-teal-700',
        borderClass: 'border-teal-500',
        description: 'Customer inquiry resolution and order lookup',
      };
    default:
      return {
        label: normRole,
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        textClass: 'text-slate-600',
        borderClass: 'border-slate-400',
        description: 'Standard back-end operational role',
      };
  }
}

/**
 * Returns the default initial tab for a given role
 */
export function getDefaultTabForRole(role: string | undefined | null): string {
  const normRole = normalizeRole(role);
  switch (normRole) {
    case 'Staff':
      return 'orders';
    case 'Finance':
      return 'finance';
    case 'CustomerSupport':
      return 'orders';
    default:
      return 'overview';
  }
}
