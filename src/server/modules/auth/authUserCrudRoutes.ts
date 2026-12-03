import { Hono } from 'hono';
import { adaptHandler } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { IAMService } from '../../services/iamService';
import { getInstallationIdentity, COMMERCIAL_PLANS } from '../../core/environment';
import { tenantContextMiddleware, requireOnboardingCompleted, getTenantFromDb } from '../../middleware/tenantGuard';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';

export const CANONICAL_ROLE_MAP: Record<string, 'SuperAdmin' | 'MerchantAdmin' | 'StoreManager' | 'Finance' | 'CustomerSupport' | 'Staff' | 'Customer'> = {
  superadmin: 'SuperAdmin',
  merchantadmin: 'MerchantAdmin',
  storemanager: 'StoreManager',
  'store manager': 'StoreManager',
  manager: 'StoreManager',
  finance: 'Finance',
  customersupport: 'CustomerSupport',
  'customer support': 'CustomerSupport',
  support: 'CustomerSupport',
  staff: 'Staff',
  customer: 'Customer'
};

export const MERCHANT_MANAGED_ROLES = new Set(['StoreManager', 'Finance', 'CustomerSupport', 'Staff', 'Customer']);

export async function resolveAuthManagementCaller(req: any) {
  if (req.user) return req.user;
  const authHeader = req.headers?.['authorization'];
  let token: string | undefined;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies?.auth_token) {
    token = req.cookies.auth_token;
  } else if (req.headers?.['cookie']) {
    const match = req.headers['cookie'].match(/(?:^|;\s*)auth_token=([^;]+)/);
    if (match) {
      try {
        token = decodeURIComponent(match[1]);
      } catch {
        token = match[1];
      }
    }
  }
  const reqEnv = req.requestSecrets || req.env;
  return token ? await EdgeAuthService.verifyToken(token, reqEnv) : null;
}

export function registerAuthUserCrudRoutes(router: Hono): void {
  router.get('/users', EdgeAuthService.middleware('Staff'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const caller = await resolveAuthManagementCaller(req);
      if (!caller) {
        return res.status(401).json({ success: false, error: 'Unauthorized.' });
      }

      const roleFilter = req.query?.role ? String(req.query.role) : undefined;
      const users = caller.role === 'SuperAdmin'
        ? await IAMService.listUsers({ role: roleFilter })
        : await IAMService.listUsers({
            role: roleFilter,
            tenantId: caller.tenantId || 'default-tenant',
            excludeSuperAdmin: true
          });

      return res.json({ success: true, users });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to list users: ' + err.message });
    }
  }));

  router.post('/users', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const caller = await resolveAuthManagementCaller(req);
      if (!caller) {
        return res.status(401).json({ success: false, error: 'Unauthorized.' });
      }

      const { email, name, role, password, tenantId, mustChangePassword } = req.body || {};

      if (!email || !name || !role) {
        return res.status(400).json({ success: false, error: 'Name, email, and role are required.' });
      }

      const canonicalRole = CANONICAL_ROLE_MAP[String(role).trim().toLowerCase()];
      if (!canonicalRole) {
        return res.status(400).json({ success: false, error: `Unsupported role: ${role}` });
      }

      if (caller.role !== 'SuperAdmin') {
        if (tenantId && caller.tenantId && resolveCanonicalTenantId(tenantId) !== resolveCanonicalTenantId(caller.tenantId)) {
          return res.status(403).json({
            success: false,
            code: 'CROSS_TENANT_FORBIDDEN',
            error: 'CROSS_TENANT_FORBIDDEN',
            message: 'Access denied: Cannot provision users in another merchant tenant.'
          });
        }
        if (canonicalRole === 'SuperAdmin' || canonicalRole === 'MerchantAdmin') {
          return res.status(403).json({
            success: false,
            error: 'Store Admins are not permitted to provision SuperAdmin or MerchantAdmin profiles. Only Super Admin has this privilege.'
          });
        }
        if (!MERCHANT_MANAGED_ROLES.has(canonicalRole)) {
          return res.status(403).json({
            success: false,
            error: 'Store Admins may only provision StoreManager, Finance, CustomerSupport, Staff, or Customer profiles.'
          });
        }
      }

      const normTargetRole = canonicalRole.toLowerCase();
      const targetTenantId = caller.role === 'SuperAdmin' ? (tenantId || 'default-tenant') : (caller.tenantId || 'default-tenant');

      if (normTargetRole === 'merchantadmin') {
        const identity = getInstallationIdentity();
        const tenantCtx = await getTenantFromDb(targetTenantId).catch(() => null);
        const storeCfg = await ConfigurationRepository.getConfig(targetTenantId).catch(() => ({}));
        const effectivePlan = tenantCtx?.planType || identity.configuredPlan || 'free_trial';
        const planDef = COMMERCIAL_PLANS[effectivePlan] || COMMERCIAL_PLANS.free_trial;
        const maxAdmins = Math.max(
          Number((tenantCtx?.features as any)?.maxAdminUsers || 0),
          Number(storeCfg?.featureLimits?.adminUsers || 0),
          planDef?.quotas?.maxAdminProfiles ?? 1
        );

        const existingUsers = await IAMService.listUsers({ tenantId: targetTenantId });
        const currentAdminCount = existingUsers.filter((u: any) => (u.role === 'MerchantAdmin' || u.role === 'Admin') && u.isActive !== false).length;

        if (currentAdminCount >= maxAdmins) {
          return res.status(403).json({
            success: false,
            error: 'FREE_TIER_ADMIN_LIMIT_EXCEEDED',
            message: `Plan quota exceeded: ${planDef.displayName} allows maximum ${maxAdmins} Store Administrator profile(s). Upgrade your commercial plan to provision additional admin accounts.`
          });
        }
      }

      const { generateRawUuid } = await import('../../../utils/idGenerator');
      const initialPassword = password || `Pass#${generateRawUuid().slice(0, 8).toUpperCase()}!`;

      const result = await IAMService.createUser({
        email: String(email),
        name: String(name),
        role: canonicalRole,
        initialPassword,
        tenantId: targetTenantId,
        mustChangePassword: mustChangePassword !== undefined ? Boolean(mustChangePassword) : true
      });

      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error });
      }

      return res.json({
        success: true,
        user: result.user,
        initialPassword
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to create user: ' + err.message });
    }
  }));

  router.put('/users/:id', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const caller = await resolveAuthManagementCaller(req);
      if (!caller) {
        return res.status(401).json({ success: false, error: 'Unauthorized.' });
      }

      const { id } = req.params;
      const { name, email, role, isActive, tenantId, mustChangePassword } = req.body || {};

      const users = await IAMService.listUsers();
      const target = users.find((u: any) => u.id === id);

      if (!target) {
        return res.status(404).json({ success: false, error: 'User not found.' });
      }

      if (caller.role !== 'SuperAdmin') {
        const targetTenant = (target as any).tenant_id || target.tenantId;
        if (targetTenant && caller.tenantId && resolveCanonicalTenantId(targetTenant) !== resolveCanonicalTenantId(caller.tenantId)) {
          return res.status(403).json({
            success: false,
            code: 'CROSS_TENANT_FORBIDDEN',
            error: 'CROSS_TENANT_FORBIDDEN',
            message: 'Access denied: Cannot modify users belonging to another merchant tenant.'
          });
        }

        if (target.role === 'SuperAdmin') {
          return res.status(403).json({
            success: false,
            error: 'Permission Denied: Admins are strictly forbidden from modifying Super Admin profiles.'
          });
        }

        if (target.role === 'MerchantAdmin' && target.id !== caller.id) {
          return res.status(403).json({
            success: false,
            error: 'Permission Denied: Only Super Admin can modify other Admin profile accounts.'
          });
        }
      }

      let resolvedUpdateRole: (typeof CANONICAL_ROLE_MAP)[string] | undefined = undefined;
      if (role !== undefined) {
        const mapped = CANONICAL_ROLE_MAP[String(role).trim().toLowerCase()];
        if (!mapped) {
          return res.status(400).json({ success: false, error: `Unsupported role: ${role}` });
        }
        if (caller.role === 'SuperAdmin') {
          resolvedUpdateRole = mapped;
        } else if (mapped !== target.role) {
          if (mapped === 'SuperAdmin' || mapped === 'MerchantAdmin' || !MERCHANT_MANAGED_ROLES.has(mapped)) {
            return res.status(403).json({
              success: false,
              error: 'Permission Denied: Admins cannot elevate roles to SuperAdmin or MerchantAdmin.'
            });
          }
          resolvedUpdateRole = mapped;
        }
      }

      const result = await IAMService.updateUser(id, {
        name,
        email,
        role: resolvedUpdateRole,
        isActive,
        tenantId: caller.role === 'SuperAdmin' ? tenantId : undefined,
        mustChangePassword: mustChangePassword !== undefined ? Boolean(mustChangePassword) : undefined
      });

      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error });
      }

      return res.json({ success: true, user: result.user });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to update user: ' + err.message });
    }
  }));

  router.delete('/users/:id', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const caller = await resolveAuthManagementCaller(req);
      if (!caller) {
        return res.status(401).json({ success: false, error: 'Unauthorized.' });
      }

      const { id } = req.params;
      const users = await IAMService.listUsers();
      const target = users.find((u: any) => u.id === id);

      if (!target) {
        return res.status(404).json({ success: false, error: 'User not found.' });
      }

      if (target.role === 'SuperAdmin') {
        return res.status(403).json({ success: false, error: 'SuperAdmin account cannot be deleted.' });
      }

      if (caller.role !== 'SuperAdmin') {
        const targetTenant = (target as any).tenant_id || target.tenantId;
        if (targetTenant && caller.tenantId && resolveCanonicalTenantId(targetTenant) !== resolveCanonicalTenantId(caller.tenantId)) {
          return res.status(403).json({
            success: false,
            code: 'CROSS_TENANT_FORBIDDEN',
            error: 'CROSS_TENANT_FORBIDDEN',
            message: 'Access denied: Cannot delete users belonging to another merchant tenant.'
          });
        }

        if (target.role === 'MerchantAdmin') {
          return res.status(403).json({
            success: false,
            error: 'Permission Denied: Only Super Admin can remove Merchant Admin accounts.'
          });
        }
      }

      const result = await IAMService.deleteUser(id);
      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error });
      }

      return res.json({ success: true, message: 'User removed successfully.' });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to delete user: ' + err.message });
    }
  }));
}
