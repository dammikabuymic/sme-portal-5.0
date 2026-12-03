import { Hono } from 'hono';
import { StaffRepository } from '../../database/repositories/staffRepository';
import { EdgeAuthService } from '../../../services/authService';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { tenantContextMiddleware, requireOnboardingCompleted, rejectSuperAdminBusinessOp, TenantContext, HonoTenantEnv } from '../../middleware/tenantGuard';

export function createStaffRouter() {
  const router = new Hono<HonoTenantEnv>();

  // GET /staff - Server-side paginated staff member list
  router.get('/staff', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant staff operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    try {
      const tenant = c.get('tenant') as TenantContext;
      const role = c.req.query('role');
      const search = c.req.query('search') || c.req.query('q');
      const limit = c.req.query('limit') ? parseInt(c.req.query('limit')!, 10) : 50;
      const cursor = c.req.query('cursor');
      const offset = c.req.query('offset') ? parseInt(c.req.query('offset')!, 10) : 0;

      const result = await StaffRepository.listStaff(tenant.id, {
        role,
        search,
        limit,
        cursor,
        offset
      });

      return c.json({
        success: true,
        count: result.items.length,
        total: result.total,
        staff: result.items,
        nextCursor: result.nextCursor,
        hasMore: result.hasMore
      }, 200);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FETCH_STAFF_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // GET /staff/:id - Single staff member details
  router.get('/staff/:id', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant staff operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    const tenant = c.get('tenant') as TenantContext;
    try {
      const staffMember = await StaffRepository.getStaffById(id, tenant.id);
      if (!staffMember) {
        return c.json({ error: 'STAFF_NOT_FOUND', message: `Staff member '${id}' not found.` }, 404);
      }
      return c.json({ success: true, staff: staffMember }, 200);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FETCH_STAFF_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // POST /staff - Create or update staff member profile
  router.post('/staff', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant staff operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid staff JSON payload.' }, 400);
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
      const saved = await StaffRepository.saveStaff(body, tenant.id);
      return c.json({
        success: true,
        message: 'Staff profile saved successfully to PostgreSQL',
        staff: saved
      }, 201);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'SAVE_STAFF_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  return router;
}

