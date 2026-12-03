import { Hono } from 'hono';
import { OrderRepository } from '../../database/repositories/orderRepository';
import { EdgeAuthService, BACK_OFFICE_AUTH_ROLES } from '../../../services/authService';
import {
  tenantContextMiddleware,
  requireOnboardingCompleted,
  resolveTenantOnboardingState,
  rejectSuperAdminBusinessOp,
  TenantContext,
  HonoTenantEnv
} from '../../middleware/tenantGuard';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';

export function registerOrderReadRoutes(router: Hono<HonoTenantEnv>): void {
  // GET /orders - List orders with tenant scoping (Supports Staff and Customer account queries)
  router.get('/orders', tenantContextMiddleware, async (c) => {
    try {
      const tenant = c.get('tenant') as TenantContext;

      let authUser: any = null;
      let token: string | undefined;
      const authHeader = c.req.header('Authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      } else {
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
      if (token) {
        authUser = await EdgeAuthService.verifyToken(token);
      }

      if (authUser?.role === 'SuperAdmin') {
        return c.json({
          error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
          message: 'SuperAdmin cannot perform merchant order operations.'
        }, 403);
      }

      const isStaff = authUser && BACK_OFFICE_AUTH_ROLES.has(authUser.role);
      const isCustomer = authUser && authUser.role === 'Customer';
      const customerEmailQuery = (c.req.query('customerEmail') || '').toLowerCase().trim();

      if (!isStaff && !isCustomer && !customerEmailQuery) {
        return c.json({ success: false, error: 'Unauthorized: Authentication required to view orders.' }, 401);
      }

      const onboardingResolution = await resolveTenantOnboardingState(tenant.id);
      if (onboardingResolution.unavailable) {
        return c.json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          reason: onboardingResolution.reason,
          message: onboardingResolution.message
        }, 503);
      }

      if (!onboardingResolution.completed) {
        return c.json({
          success: false,
          code: 'STORE_SETUP_REQUIRED',
          error: 'STORE_SETUP_REQUIRED',
          reason: onboardingResolution.reason,
          message: 'Store setup must be completed before accessing orders.'
        }, 403);
      }

      const status = c.req.query('status');
      let search = c.req.query('search') || '';

      if (isCustomer) {
        search = authUser.email || authUser.phone || '';
      } else if (!isStaff && customerEmailQuery) {
        search = customerEmailQuery;
      }

      const limit = c.req.query('limit') ? parseInt(c.req.query('limit') || '100', 10) : undefined;
      const cursor = c.req.query('cursor');
      const offset = c.req.query('offset') ? parseInt(c.req.query('offset')!, 10) : undefined;
      const isPaginated = c.req.query('paginated') === 'true' || Boolean(cursor) || offset !== undefined;

      if (isPaginated) {
        const result = await OrderRepository.listOrdersPaginated(tenant.id, {
          status,
          search,
          limit,
          cursor,
          offset
        });
        return c.json({
          success: true,
          count: result.items.length,
          total: result.total,
          orders: result.items,
          nextCursor: result.nextCursor,
          hasMore: result.hasMore
        }, 200);
      }

      const orders = await OrderRepository.listOrders(tenant.id, { status, search, limit });

      return c.json({
        success: true,
        count: orders.length,
        orders
      }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_ORDERS_FAILED', message: err.message }, 500);
    }
  });

  // GET /orders/metrics - PostgreSQL-Aggregated Store Order & Revenue Metrics
  router.get('/orders/metrics', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot view merchant metrics.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    try {
      const tenant = c.get('tenant') as TenantContext;
      const metrics = await OrderRepository.getOrderMetrics(tenant.id);
      return c.json({ success: true, metrics }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_METRICS_FAILED', message: err.message }, 500);
    }
  });

  // GET /orders/:id - Get single order with strict tenant isolation
  router.get('/orders/:id', async (c) => {
    const id = c.req.param('id') || '';

    let authUser: any = null;
    let token: string | undefined;
    const authHeader = c.req.header('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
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
    if (token) {
      authUser = await EdgeAuthService.verifyToken(token);
    }

    if (authUser?.role === 'SuperAdmin') {
      return c.json({
        error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        message: 'SuperAdmin cannot perform merchant order operations.'
      }, 403);
    }

    const clientSuppliedTenant = c.req.header('x-tenant-id') || c.req.query('tenantId');
    let tenantId: string | undefined;

    if (authUser) {
      const tokenTenant = authUser.tenantId;
      if (!tokenTenant) {
        return c.json({
          error: 'INVALID_TENANT_CREDENTIALS',
          message: 'Access denied: Token missing merchant tenant identifier.'
        }, 403);
      }
      if (clientSuppliedTenant && resolveCanonicalTenantId(clientSuppliedTenant) !== resolveCanonicalTenantId(tokenTenant)) {
        return c.json({
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Access denied: You cannot view orders belonging to another merchant tenant.'
        }, 403);
      }
      tenantId = tokenTenant;
    } else {
      tenantId = clientSuppliedTenant;
    }

    if (!tenantId) {
      return c.json({
        error: 'MISSING_TENANT_IDENTIFIER',
        message: 'Tenant identifier is required to view order details.'
      }, 400);
    }

    const onboardingResolution = await resolveTenantOnboardingState(tenantId);
    if (onboardingResolution.unavailable) {
      return c.json({
        success: false,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        error: 'ONBOARDING_STATUS_UNAVAILABLE',
        reason: onboardingResolution.reason,
        message: onboardingResolution.message
      }, 503);
    }
    if (!onboardingResolution.completed) {
      return c.json({
        success: false,
        code: 'STORE_SETUP_REQUIRED',
        error: 'STORE_SETUP_REQUIRED',
        reason: onboardingResolution.reason,
        message: 'Store setup must be completed before accessing order details.'
      }, 403);
    }

    try {
      const order = await OrderRepository.getOrderById(id, tenantId);
      if (!order) {
        return c.json({ error: 'ORDER_NOT_FOUND', message: `Order '${id}' not found.` }, 404);
      }

      if (authUser && authUser.role === 'Customer') {
        const userEmail = (authUser.email || '').toLowerCase().trim();
        const orderEmail = (order.customerEmail || '').toLowerCase().trim();
        if (userEmail !== orderEmail) {
          return c.json({
            error: 'ORDER_ACCESS_FORBIDDEN',
            message: 'Access denied: You are not authorized to view orders belonging to other customers.'
          }, 403);
        }
      }

      if (!authUser) {
        const guestEmail = (c.req.query('email') || c.req.header('x-customer-email') || '').toLowerCase().trim();
        const orderEmail = (order.customerEmail || '').toLowerCase().trim();
        if (!guestEmail || guestEmail !== orderEmail) {
          return c.json({
            error: 'CUSTOMER_VERIFICATION_REQUIRED',
            message: 'Authentication or matching customer email verification is required to view order details.'
          }, 401);
        }
      }

      return c.json({ success: true, order }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_ORDER_FAILED', message: err.message }, 500);
    }
  });
}
