import { Hono } from 'hono';
import { getCachedDb, readDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { EdgeAuthService, BACK_OFFICE_AUTH_ROLES } from '../../../services/authService';
import { ReturnRequest } from '../../../types';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  tenantContextMiddleware,
  requireOnboardingCompleted,
  resolveTenantOnboardingState,
  resolveStrictCallerTenant,
  rejectSuperAdminBusinessOp,
  TenantContext
} from '../../middleware/tenantGuard';
import { submitReturnRequestService, updateReturnRequestService } from '../../services/returnsService';

async function resolveOptionalAuthUser(c: any): Promise<any> {
  const existing = (typeof c.get === 'function') ? (c.get('jwtPayload') || c.get('user')) : undefined;
  if (existing) return existing;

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
    return await EdgeAuthService.verifyToken(token);
  }
  return null;
}

export function registerReturnsRoutes(router: Hono<any>) {
  // POST /api/returns/request - Customer return request
  router.post('/returns/request', async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
    }

    try {
      const authUser = await resolveOptionalAuthUser(c);
      const { returnRequest } = await submitReturnRequestService({
        body,
        authUser,
        headerTenant: c.req.header('x-tenant-id'),
        queryTenant: c.req.query('tenantId')
      });

      return c.json({
        success: true,
        message: 'Return request submitted successfully. Our team will review your request.',
        returnRequest
      }, 201);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || err.error || 'SUBMIT_RETURN_FAILED';
      return c.json({
        success: false,
        code,
        error: code,
        message: err.message
      }, status);
    }
  });

  // GET /api/returns - List returns (Staff gets all for tenant, Customer gets only their own)
  router.get('/returns', async (c) => {
    const authUser = await resolveOptionalAuthUser(c);
    if (authUser?.role === 'SuperAdmin') {
      return c.json({
        error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        message: 'SuperAdmin cannot perform merchant return operations.'
      }, 403);
    }
    const emailQuery = (c.req.query('customerEmail') || '').toLowerCase().trim();
    const isStaff = authUser && BACK_OFFICE_AUTH_ROLES.has(authUser.role);

    if (!isStaff && !authUser && !emailQuery) {
      return c.json({ error: 'UNAUTHORIZED', message: 'Authentication required to view return requests.' }, 401);
    }

    try {
      const { tenantId: rawTenantId } = resolveStrictCallerTenant({
        user: authUser && authUser.role !== 'Customer' ? authUser : undefined,
        headerTenant: c.req.header('x-tenant-id'),
        queryTenant: c.req.query('tenantId')
      });
      const tenantId = resolveCanonicalTenantId(rawTenantId);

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
          error: 'STORE_SETUP_REQUIRED: Store setup must be completed before accessing return operations.',
          reason: onboardingResolution.reason,
          onboardingStatus: onboardingResolution.status
        }, 403);
      }

      const isProd = isProductionEnvironment();
      const useNeon = isUseNeon();
      const neonSql = getNeonSql();

      if (isProd && (!useNeon || !neonSql)) {
        return c.json({
          error: 'DATABASE_UNAVAILABLE',
          message: 'Authoritative database connection is unavailable in production.'
        }, 503);
      }

      let returns: ReturnRequest[] = [];

      if (useNeon && neonSql) {
        try {
          const rows = await neonSql`
            SELECT id, order_id as "orderId", customer_email as "customerEmail", customer_name as "customerName",
                   items, reason, customer_notes as "customerNotes", admin_notes as "adminNotes",
                   rejection_reason as "rejectionReason", estimated_refund as "estimatedRefund",
                   confirmed_refund as "confirmedRefund", status, refund_status as "refundStatus",
                   is_restocked as "isRestocked", tenant_id as "tenantId",
                   created_at as "createdAt", updated_at as "updatedAt"
            FROM return_requests
            WHERE tenant_id = ${tenantId}
            ORDER BY created_at DESC
            LIMIT 200
          `;

          returns = (rows as any[]).map(r => ({
            ...r,
            items: typeof r.items === 'string' ? JSON.parse(r.items) : (r.items || []),
            estimatedRefund: Number(r.estimatedRefund) || 0,
            confirmedRefund: Number(r.confirmedRefund) || 0
          }));
        } catch (e: any) {
          if (isProd) {
            return c.json({ error: 'DURABLE_READ_FAILED', message: `Failed to query durable return_requests table: ${e.message}` }, 500);
          }
          console.warn('[Returns] Relational query fallback:', e.message);
        }
      }

      if (!returns.length && !isProd) {
        const db = getCachedDb() || readDatabase();
        const memReturns = Array.isArray(db.returnRequests) ? [...db.returnRequests] : [];
        returns = memReturns.filter((r: any) => resolveCanonicalTenantId(r.tenantId || r.tenant_id) === tenantId);
      }

      if (!isStaff) {
        const targetEmail = authUser ? (authUser.email || '').toLowerCase().trim() : emailQuery;
        returns = returns.filter(r => r.customerEmail.toLowerCase() === targetEmail);
      }

      return c.json({ success: true, count: returns.length, returnRequests: returns }, 200);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || err.error || 'FETCH_RETURNS_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // PATCH /api/returns/:id - Workflow transitions and inventory restocking by authorized Staff
  router.patch('/returns/:id', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant return operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
    }

    try {
      const callerUser = (c as any).get('jwtPayload') || (c as any).get('user');
      const tenant = (c as any).get('tenant') as TenantContext | undefined;

      const { returnRequest } = await updateReturnRequestService({
        id,
        body,
        callerUser,
        callerTenant: tenant?.id
      });

      return c.json({
        success: true,
        message: `Return request '${id}' updated to '${returnRequest.status}'.`,
        returnRequest
      }, 200);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || err.error || 'UPDATE_RETURN_FAILED';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });
}

