import { Hono } from 'hono';
import { EdgeAuthService } from '../../../services/authService';
import { AdminSupportRepository } from '../../database/repositories/adminSupportRepository';
import { getCachedDb, readDatabase } from '../../kernel';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  tenantContextMiddleware,
  requireOnboardingCompleted,
  rejectSuperAdminBusinessOp,
  TenantContext,
  HonoTenantEnv
} from '../../middleware/tenantGuard';
import {
  VALID_SUPPORT_CATEGORIES,
  VALID_SUPPORT_PRIORITIES,
  VALID_SUPPORT_REQUEST_TYPES,
  recordSupportAudit,
  registerSupportReplyRoutes
} from './supportReplyRoutes';

export function createSupportRouter(): Hono<HonoTenantEnv> {
  const router = new Hono<HonoTenantEnv>();

  // GET /support/tickets - Store Admin views ONLY their own store's support tickets to Super Admin
  router.get(
    '/support/tickets',
    EdgeAuthService.middleware('Staff'),
    rejectSuperAdminBusinessOp('Use /central/support/tickets for SuperAdmin platform desk.'),
    requireOnboardingCompleted(),
    tenantContextMiddleware,
    async (c) => {
      try {
        const tenant = c.get('tenant') as TenantContext;
        const tenantId = resolveCanonicalTenantId(tenant.id);
        const status = c.req.query('status');
        const priority = c.req.query('priority');
        const category = c.req.query('category');
        const search = c.req.query('search');

        const tickets = await AdminSupportRepository.listTickets({
          tenantId,
          status,
          priority,
          category,
          search
        });

        const sanitized = tickets.map(AdminSupportRepository.sanitizeForMerchant);

        return c.json({
          success: true,
          count: sanitized.length,
          tickets: sanitized
        }, 200);
      } catch (err: any) {
        return c.json({
          success: false,
          code: err.code || 'FETCH_SUPPORT_TICKETS_FAILED',
          error: err.code || 'FETCH_SUPPORT_TICKETS_FAILED',
          message: err.message
        }, err.statusCode || err.status || 500);
      }
    }
  );

  // POST /support/tickets - Store Admin creates a new inquiry or support ticket to Super Admin
  router.post(
    '/support/tickets',
    EdgeAuthService.middleware('Staff'),
    rejectSuperAdminBusinessOp('SuperAdmin cannot submit merchant support requests.'),
    requireOnboardingCompleted(),
    tenantContextMiddleware,
    async (c) => {
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ success: false, error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
      }

      const caller = (c.get('jwtPayload') as any) || (c.get('user') as any);
      const tenant = c.get('tenant') as TenantContext;
      const tenantId = resolveCanonicalTenantId(tenant.id);

      if (body?.tenantId && resolveCanonicalTenantId(body.tenantId) !== tenantId) {
        return c.json({
          success: false,
          code: 'CROSS_TENANT_FORBIDDEN',
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Access denied: Body tenant ID conflicts with authoritative store tenant.'
        }, 403);
      }

      const subject = String(body.subject || '').trim();
      const message = String(body.message || '').trim();
      const rawCategory = String(body.category || 'technical').trim().toLowerCase();
      const category = VALID_SUPPORT_CATEGORIES.has(rawCategory) ? rawCategory : 'general';
      const rawPriority = String(body.priority || 'normal').trim().toLowerCase();
      const priority = VALID_SUPPORT_PRIORITIES.has(rawPriority) ? rawPriority : 'normal';
      const rawType = String(body.requestType || 'support').trim().toLowerCase();
      const requestType = VALID_SUPPORT_REQUEST_TYPES.has(rawType) ? rawType : 'support';

      if (!subject || subject.length < 3) {
        return c.json({ success: false, error: 'VALIDATION_FAILED', message: 'Please provide a clear subject (at least 3 characters).' }, 400);
      }
      if (!message || message.length < 5) {
        return c.json({ success: false, error: 'VALIDATION_FAILED', message: 'Please describe your support request or inquiry.' }, 400);
      }

      const db = getCachedDb() || readDatabase();
      const configTitle = typeof db.config?.title === 'string'
        ? db.config.title
        : (db.config?.title?.en || '');
      const tenantName = body.tenantName || configTitle || tenant.id;
      const adminEmail = String(caller?.email || 'merchant@store.local').toLowerCase().trim();
      const adminName = String(caller?.name || caller?.username || adminEmail.split('@')[0] || 'Store Admin').trim();

      try {
        const created = await AdminSupportRepository.createTicket({
          tenantId,
          tenantName,
          adminUserId: caller?.id ? String(caller.id) : undefined,
          adminName,
          adminEmail,
          requestType,
          category,
          priority,
          subject,
          message
        });

        recordSupportAudit('ADMIN_SUPPORT_TICKET_CREATED', caller, tenantId, created.id, {
          subject,
          category,
          priority,
          requestType
        });

        const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
        const superAdminEmail = String(
          reqSecrets?.SUPERADMIN_EMAIL ||
          reqSecrets?.SUPER_ADMIN_EMAIL ||
          process.env.SUPERADMIN_EMAIL ||
          process.env.SUPER_ADMIN_EMAIL ||
          ''
        ).trim();
        if (superAdminEmail) {
          try {
            const { EmailService, escapeHtml } = await import('../../services/emailService');
            await EmailService.sendEmail({
              to: superAdminEmail,
              subject: `[New Support Ticket #${created.id}] ${subject} (${tenantName})`,
              html: `
                <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px;max-width:600px;margin:0 auto;background:#f8fafc;color:#0f172a;">
                  <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
                    <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#4f46e5;margin-bottom:6px;">
                      Platform Support Desk · Ticket #${escapeHtml(created.id)}
                    </div>
                    <h3 style="color:#0f172a;margin:0 0 12px;font-size:18px;">New Support Ticket Received</h3>
                    <p style="margin:0 0 6px;font-size:13px;"><strong>Tenant:</strong> ${escapeHtml(tenantName)} (<code>${escapeHtml(tenantId)}</code>)</p>
                    <p style="margin:0 0 6px;font-size:13px;"><strong>Submitted By:</strong> ${escapeHtml(adminName)} (${escapeHtml(adminEmail)})</p>
                    <p style="margin:0 0 6px;font-size:13px;"><strong>Category:</strong> ${escapeHtml(category)} | <strong>Priority:</strong> ${escapeHtml(priority)}</p>
                    <p style="margin:0 0 12px;font-size:13px;"><strong>Subject:</strong> ${escapeHtml(subject)}</p>
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:14px;border-radius:8px;margin:14px 0;font-size:14px;line-height:1.6;">${escapeHtml(message).replace(/\n/g, '<br/>')}</div>
                    <p style="font-size:12px;color:#64748b;margin:0;">Review and reply in Super Admin Platform Operations Desk.</p>
                  </div>
                </div>
              `,
              text: `New Support Ticket #${created.id}\nTenant: ${tenantName}\nFrom: ${adminName} (${adminEmail})\nSubject: ${subject}\n\n${message}`,
              tags: [{ name: 'type', value: 'admin_support_created' }],
              contextEnv: reqSecrets || process.env
            });
          } catch (emailErr: any) {
            console.warn('[SupportRouter] Failed to notify SuperAdmin via email:', emailErr?.message);
          }
        }

        return c.json({
          success: true,
          message: 'Support request submitted to Platform Super Admin Desk.',
          ticket: AdminSupportRepository.sanitizeForMerchant(created)
        }, 201);
      } catch (err: any) {
        return c.json({
          success: false,
          code: err.code || 'CREATE_SUPPORT_TICKET_FAILED',
          error: err.code || 'CREATE_SUPPORT_TICKET_FAILED',
          message: err.message
        }, err.statusCode || err.status || 500);
      }
    }
  );

  registerSupportReplyRoutes(router);

  return router;
}
