import { Hono } from 'hono';
import { AuditLogRepository } from '../../database/repositories/auditLogRepository';
import { EdgeAuthService } from '../../../services/authService';
import { tenantContextMiddleware, requireOnboardingCompleted, rejectSuperAdminBusinessOp, TenantContext, HonoTenantEnv } from '../../middleware/tenantGuard';

export function createAuditRouter() {
  const router = new Hono<HonoTenantEnv>();

  const getAuditLogsHandler = async (c: any) => {
    try {
      const tenant = c.get('tenant') as TenantContext;
      const action = c.req.query('action');
      const search = c.req.query('search') || c.req.query('q');
      const limit = c.req.query('limit') ? parseInt(c.req.query('limit')!, 10) : 50;
      const cursor = c.req.query('cursor');
      const offset = c.req.query('offset') ? parseInt(c.req.query('offset')!, 10) : 0;

      const result = await AuditLogRepository.listAuditLogs(tenant.id, {
        action,
        search,
        limit,
        cursor,
        offset
      });

      return c.json({
        success: true,
        count: result.items.length,
        total: result.total,
        auditLogs: result.items,
        nextCursor: result.nextCursor,
        hasMore: result.hasMore
      }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_AUDIT_LOGS_FAILED', message: err.message }, 500);
    }
  };

  const createAuditLogHandler = async (c: any) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid audit log JSON payload.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;
    try {
      const log = await AuditLogRepository.createAuditLog({
        ...body,
        tenantId: tenant.id
      });

      return c.json({
        success: true,
        message: 'Audit log recorded in PostgreSQL',
        auditLog: log
      }, 201);
    } catch (err: any) {
      return c.json({ error: 'CREATE_AUDIT_LOG_FAILED', message: err.message }, 500);
    }
  };

  // GET /audit-logs & /audit - Server-side paginated and cursor-filtered audit logs
  router.get('/audit-logs', EdgeAuthService.middleware('Staff'), tenantContextMiddleware, getAuditLogsHandler);
  router.get('/audit', EdgeAuthService.middleware('Staff'), tenantContextMiddleware, getAuditLogsHandler);

  // POST /audit-logs & /audit - Record an authoritative audit log entry in PostgreSQL
  router.post('/audit-logs', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot record merchant audit logs.'), requireOnboardingCompleted(), tenantContextMiddleware, createAuditLogHandler);
  router.post('/audit', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot record merchant audit logs.'), requireOnboardingCompleted(), tenantContextMiddleware, createAuditLogHandler);

  return router;
}
