import { Hono } from 'hono';
import { CustomerRepository } from '../../database/repositories/customerRepository';
import { EdgeAuthService, BACK_OFFICE_AUTH_ROLES } from '../../../services/authService';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { tenantContextMiddleware, requireOnboardingCompleted, rejectSuperAdminBusinessOp, optionalAuthIdentityMiddleware, TenantContext, HonoTenantEnv } from '../../middleware/tenantGuard';

export function createCustomersRouter() {
  const router = new Hono<HonoTenantEnv>();

  // GET /customers - List customers with tenant scoping
  router.get('/customers', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant customer operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    try {
      const tenant = c.get('tenant') as TenantContext;
      const search = c.req.query('search');
      const limit = c.req.query('limit') ? parseInt(c.req.query('limit') || '50', 10) : undefined;
      const cursor = c.req.query('cursor');
      const offset = c.req.query('offset') ? parseInt(c.req.query('offset')!, 10) : undefined;
      const isPaginated = c.req.query('paginated') === 'true' || Boolean(cursor) || offset !== undefined;

      if (isPaginated) {
        const result = await CustomerRepository.listCustomersPaginated(tenant.id, {
          search,
          limit,
          cursor,
          offset
        });
        return c.json({
          success: true,
          count: result.items.length,
          total: result.total,
          customers: result.items,
          nextCursor: result.nextCursor,
          hasMore: result.hasMore
        }, 200);
      }

      const customers = await CustomerRepository.listCustomers(tenant.id, { search });

      return c.json({
        success: true,
        count: customers.length,
        customers
      }, 200);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FETCH_CUSTOMERS_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // GET /customers/:id - Get single customer
  router.get('/customers/:id', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant customer operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    const tenant = c.get('tenant') as TenantContext;
    try {
      const customer = await CustomerRepository.getCustomerById(id, tenant.id);
      if (!customer) {
        return c.json({ error: 'CUSTOMER_NOT_FOUND', message: `Customer '${id}' not found.` }, 404);
      }
      return c.json({ success: true, customer }, 200);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FETCH_CUSTOMER_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // POST /customers - Create or update customer profile
  router.post('/customers', optionalAuthIdentityMiddleware, rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant customer operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid customer JSON payload.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;
    if (
      body?.tenantId &&
      resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(tenant.id)
    ) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Body tenant ID conflicts with authoritative store tenant.'
      }, 403);
    }

    try {
      const caller = (c.get('jwtPayload') as any) || (c.get('user') as any);
      const isStaff = caller && BACK_OFFICE_AUTH_ROLES.has(caller.role);
      const saved = await CustomerRepository.saveCustomer(body, tenant.id, {
        allowLockedPhoneChange: Boolean(isStaff),
        relockPhoneAfterChange: !isStaff
      });
      return c.json({
        success: true,
        message: 'Customer profile saved to PostgreSQL database',
        customer: saved
      }, 201);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'CUSTOMER_SAVE_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // PUT /customers/:id - Update customer profile (Staff/MerchantAdmin)
  router.put('/customers/:id', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant customer operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid customer JSON payload.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;
    if (
      body?.tenantId &&
      resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(tenant.id)
    ) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Body tenant ID conflicts with authoritative store tenant.'
      }, 403);
    }

    try {
      const saved = await CustomerRepository.saveCustomer({ ...body, id }, tenant.id, {
        allowLockedPhoneChange: true,
        relockPhoneAfterChange: false
      });
      return c.json({
        success: true,
        message: 'Customer profile updated in PostgreSQL',
        customer: saved
      }, 200);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'CUSTOMER_UPDATE_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // PATCH /customers/:id/mobile-change - Admin approves/applies/unlocks/rejects mobile change request
  router.patch('/customers/:id/mobile-change', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant customer operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid JSON payload.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;
    if (
      body?.tenantId &&
      resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(tenant.id)
    ) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Body tenant ID conflicts with authoritative store tenant.'
      }, 403);
    }

    const action = String(body.action || '').trim() as 'approve_apply' | 'approve_unlock' | 'reject' | 'lock' | 'clear' | 'reset';
    if (!['approve_apply', 'approve_unlock', 'reject', 'lock', 'clear', 'reset'].includes(action)) {
      return c.json({
        success: false,
        code: 'INVALID_MOBILE_ACTION',
        error: 'INVALID_MOBILE_ACTION',
        message: "Action must be one of 'approve_apply', 'approve_unlock', 'reject', 'lock', 'clear', or 'reset'."
      }, 400);
    }

    const caller = (c.get('jwtPayload') as any) || (c.get('user') as any);
    const adminIdentity = caller?.email || caller?.username || 'Store Staff';

    try {
      const updated = await CustomerRepository.decideMobileChange(
        id,
        action,
        adminIdentity,
        tenant.id,
        body.phone ? String(body.phone).trim() : undefined
      );
      return c.json({
        success: true,
        message: `Mobile number change action '${action}' processed successfully.`,
        customer: updated
      }, 200);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'MOBILE_CHANGE_DECISION_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // PATCH /customers/:id/blacklist - Toggle blacklist
  router.patch('/customers/:id/blacklist', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant customer operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid JSON payload.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;
    if (
      body?.tenantId &&
      resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(tenant.id)
    ) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Body tenant ID conflicts with authoritative store tenant.'
      }, 403);
    }

    const isBlacklisted = Boolean(body.isBlacklisted);
    try {
      await CustomerRepository.toggleBlacklist(id, isBlacklisted, tenant.id);
      return c.json({
        success: true,
        message: `Customer ${isBlacklisted ? 'blacklisted' : 'whitelisted'} in PostgreSQL database`,
        isBlacklisted
      }, 200);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'BLACKLIST_UPDATE_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // POST /customers/:id/reset-password - Provision or reset customer IAM credentials with mandatory password change
  router.post('/customers/:id/reset-password', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant customer operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    const tenant = c.get('tenant') as TenantContext;
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {}

    try {
      const customer = await CustomerRepository.getCustomerById(id, tenant.id);
      if (!customer) {
        return c.json({ success: false, error: 'CUSTOMER_NOT_FOUND', message: `Customer '${id}' not found.` }, 404);
      }

      const normEmail = String(customer.email || '').trim().toLowerCase();
      if (!normEmail || !normEmail.includes('@')) {
        return c.json({ success: false, error: 'INVALID_CUSTOMER_EMAIL', message: 'Customer does not have a valid email address.' }, 400);
      }

      const requestedPassword = typeof body?.newPassword === 'string' && body.newPassword.trim().length > 0
        ? body.newPassword
        : undefined;

      const { IAMService } = await import('../../services/iamService');
      const { generateRawUuid } = await import('../../../utils/idGenerator');

      if (requestedPassword !== undefined && requestedPassword.trim().length < 8) {
        return c.json({ success: false, error: 'WEAK_PASSWORD', message: 'Temporary password must be at least 8 characters in length.' }, 400);
      }

      const reqEnv = (typeof c?.get === 'function' ? c.get('requestSecrets' as any) : undefined) || c.env;
      const existingUsers = await IAMService.listUsers({ role: 'Customer', tenantId: tenant.id });
      const matchingUser = existingUsers.find((u: any) => String(u.email || '').trim().toLowerCase() === normEmail);

      if (matchingUser) {
        const resetRes = await IAMService.adminResetPassword(matchingUser.id, requestedPassword, true, reqEnv);
        if (!resetRes.success) {
          return c.json({ success: false, error: 'RESET_FAILED', message: resetRes.error || 'Failed to reset customer password.' }, 400);
        }
        return c.json({
          success: true,
          temporaryPassword: resetRes.temporaryPassword,
          mustChangePassword: true,
          user: { ...matchingUser, mustChangePassword: true },
          message: 'Customer password reset successfully. Customer must change password on next login.'
        }, 200);
      }

      const initialPassword = requestedPassword || `CustPass#${generateRawUuid().slice(0, 8).toUpperCase()}!`;
      const createRes = await IAMService.createUser({
        email: normEmail,
        name: customer.name || 'Customer',
        role: 'Customer',
        initialPassword,
        tenantId: tenant.id,
        mustChangePassword: true
      });

      if (!createRes.success) {
        return c.json({ success: false, error: 'PROVISION_FAILED', message: createRes.error || 'Failed to provision customer credentials.' }, 400);
      }

      return c.json({
        success: true,
        temporaryPassword: initialPassword,
        mustChangePassword: true,
        user: createRes.user,
        message: 'Customer login credentials provisioned. Customer must change password on first login.'
      }, 200);
    } catch (err: any) {
      const status = (err.statusCode || err.status || 500) as any;
      const code = err.code || 'CUSTOMER_PASSWORD_RESET_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // DELETE /customers/:id - Delete customer
  router.delete('/customers/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant customer operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    const tenant = c.get('tenant') as TenantContext;
    try {
      await CustomerRepository.deleteCustomer(id, tenant.id);
      return c.json({
        success: true,
        message: `Customer '${id}' deleted successfully from PostgreSQL`
      }, 200);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'CUSTOMER_DELETE_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  return router;
}

