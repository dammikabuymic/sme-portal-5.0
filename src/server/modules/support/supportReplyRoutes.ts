import { Hono } from 'hono';
import { EdgeAuthService } from '../../../services/authService';
import { AdminSupportRepository } from '../../database/repositories/adminSupportRepository';
import { getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { SupportThreadMessage } from '../../../types';
import { generateAuditLogId, generateRawUuid, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  tenantContextMiddleware,
  requireOnboardingCompleted,
  rejectSuperAdminBusinessOp,
  TenantContext,
  HonoTenantEnv
} from '../../middleware/tenantGuard';

export const VALID_SUPPORT_PRIORITIES = new Set(['low', 'normal', 'high', 'urgent']);
export const VALID_SUPPORT_REQUEST_TYPES = new Set(['inquiry', 'support']);
export const VALID_SUPPORT_CATEGORIES = new Set([
  'technical',
  'billing',
  'account',
  'onboarding',
  'integration',
  'feature_request',
  'security',
  'general'
]);

export function recordSupportAudit(action: string, caller: any, tenantId: string, ticketId: string, details: Record<string, any>) {
  try {
    const db = getCachedDb() || readDatabase();
    if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
    db.auditLogs.unshift({
      id: generateAuditLogId('SUP'),
      userId: caller?.id || caller?.email || 'admin',
      userEmail: caller?.email || 'admin',
      action,
      entityType: 'admin_support_ticket',
      entityId: ticketId,
      tenantId,
      details: JSON.stringify(details),
      createdAt: new Date().toISOString()
    } as any);
    writeDatabase(db).catch(() => {});
  } catch {}
}

export function registerSupportReplyRoutes(router: Hono<HonoTenantEnv>): void {
  // POST /support/tickets/:id/reply - Store Admin posts a follow-up reply on their own ticket
  router.post(
    '/support/tickets/:id/reply',
    EdgeAuthService.middleware('Staff'),
    rejectSuperAdminBusinessOp('Use /central/support/tickets/:id/reply for SuperAdmin replies.'),
    requireOnboardingCompleted(),
    tenantContextMiddleware,
    async (c) => {
      const id = c.req.param('id') || '';
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ success: false, error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
      }

      const replyText = String(body.message || '').trim();
      if (!replyText) {
        return c.json({ success: false, error: 'VALIDATION_FAILED', message: 'Reply message cannot be empty.' }, 400);
      }

      const caller = (c.get('jwtPayload') as any) || (c.get('user') as any);
      const tenant = c.get('tenant') as TenantContext;
      const callerTenantId = resolveCanonicalTenantId(tenant.id);

      try {
        const existing = await AdminSupportRepository.getTicketById(id);
        if (!existing) {
          return c.json({ success: false, error: 'TICKET_NOT_FOUND', message: `Support ticket '${id}' not found.` }, 404);
        }

        if (resolveCanonicalTenantId(existing.tenantId) !== callerTenantId) {
          return c.json({
            success: false,
            code: 'CROSS_TENANT_FORBIDDEN',
            error: 'CROSS_TENANT_FORBIDDEN',
            message: 'Access denied: Support ticket belongs to a different merchant tenant.'
          }, 403);
        }

        const now = new Date().toISOString();
        const replyMessage: SupportThreadMessage = {
          id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
          senderRole: caller?.role || 'MerchantAdmin',
          senderName: caller?.name || caller?.email || 'Store Admin',
          senderEmail: caller?.email,
          message: replyText,
          createdAt: now
        };

        const nextStatus = existing.status === 'resolved' || existing.status === 'closed' || existing.status === 'awaiting_merchant'
          ? 'open'
          : existing.status;

        const saved = await AdminSupportRepository.saveUpdatedTicket({
          ...existing,
          status: nextStatus,
          resolvedAt: nextStatus === 'open' ? undefined : existing.resolvedAt,
          messages: [...(existing.messages || []), replyMessage],
          updatedAt: now
        });

        recordSupportAudit('ADMIN_SUPPORT_TICKET_REPLIED', caller, callerTenantId, saved.id, {
          nextStatus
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
            const senderLabel = caller?.name || caller?.email || 'Store Admin';
            await EmailService.sendEmail({
              to: superAdminEmail,
              subject: `[Support Ticket #${saved.id}] Merchant Follow-up: ${existing.subject}`,
              html: `
                <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px;max-width:600px;margin:0 auto;background:#f8fafc;color:#0f172a;">
                  <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
                    <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#4f46e5;margin-bottom:6px;">
                      Platform Support Desk · ${escapeHtml(existing.tenantName || callerTenantId)} · #${escapeHtml(saved.id)}
                    </div>
                    <h3 style="color:#0f172a;margin:0 0 10px;font-size:17px;">Re: ${escapeHtml(existing.subject)}</h3>
                    <p style="margin:0 0 10px;font-size:13px;color:#334155;"><strong>From:</strong> ${escapeHtml(senderLabel)} (${escapeHtml(caller?.email || existing.adminEmail || '')})</p>
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:14px;border-radius:8px;margin:14px 0;font-size:14px;line-height:1.6;">${escapeHtml(replyText).replace(/\n/g, '<br/>')}</div>
                    <p style="font-size:12px;color:#64748b;margin:0;">Ticket status is now <strong>${escapeHtml(nextStatus)}</strong>.</p>
                  </div>
                </div>
              `,
              text: `Support Ticket #${saved.id} Follow-up (${existing.tenantName || callerTenantId})\nFrom: ${senderLabel}\n\n${replyText}`,
              replyTo: caller?.email || existing.adminEmail,
              tags: [{ name: 'type', value: 'admin_support_followup' }],
              contextEnv: reqSecrets || process.env
            });
          } catch (emailErr: any) {
            console.warn('[SupportRouter] Failed to notify SuperAdmin on follow-up reply:', emailErr?.message);
          }
        }

        return c.json({
          success: true,
          message: 'Follow-up reply posted successfully.',
          ticket: AdminSupportRepository.sanitizeForMerchant(saved)
        }, 200);
      } catch (err: any) {
        return c.json({
          success: false,
          code: err.code || 'SUPPORT_REPLY_FAILED',
          error: err.code || 'SUPPORT_REPLY_FAILED',
          message: err.message
        }, err.statusCode || err.status || 500);
      }
    }
  );

  // PATCH /support/tickets/:id/status - Store Admin closes or reopens their own ticket
  router.patch(
    '/support/tickets/:id/status',
    EdgeAuthService.middleware('Staff'),
    rejectSuperAdminBusinessOp('Use /central/support/tickets/:id for SuperAdmin updates.'),
    requireOnboardingCompleted(),
    tenantContextMiddleware,
    async (c) => {
      const id = c.req.param('id') || '';
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ success: false, error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
      }

      const nextStatus = String(body.status || '').trim();
      if (!['open', 'closed'].includes(nextStatus)) {
        return c.json({
          success: false,
          error: 'INVALID_STATUS',
          message: "Store Admin may only transition ticket status to 'closed' or 'open'."
        }, 400);
      }

      const caller = (c.get('jwtPayload') as any) || (c.get('user') as any);
      const tenant = c.get('tenant') as TenantContext;
      const callerTenantId = resolveCanonicalTenantId(tenant.id);

      try {
        const existing = await AdminSupportRepository.getTicketById(id);
        if (!existing) {
          return c.json({ success: false, error: 'TICKET_NOT_FOUND', message: `Support ticket '${id}' not found.` }, 404);
        }

        if (resolveCanonicalTenantId(existing.tenantId) !== callerTenantId) {
          return c.json({
            success: false,
            code: 'CROSS_TENANT_FORBIDDEN',
            error: 'CROSS_TENANT_FORBIDDEN',
            message: 'Access denied: Support ticket belongs to a different merchant tenant.'
          }, 403);
        }

        const now = new Date().toISOString();
        const saved = await AdminSupportRepository.saveUpdatedTicket({
          ...existing,
          status: nextStatus,
          resolvedAt: nextStatus === 'closed' ? (existing.resolvedAt || now) : undefined,
          updatedAt: now
        });

        recordSupportAudit('ADMIN_SUPPORT_TICKET_STATUS_UPDATED', caller, callerTenantId, saved.id, {
          previousStatus: existing.status,
          status: nextStatus
        });

        return c.json({
          success: true,
          message: `Ticket status updated to '${nextStatus}'.`,
          ticket: AdminSupportRepository.sanitizeForMerchant(saved)
        }, 200);
      } catch (err: any) {
        return c.json({
          success: false,
          code: err.code || 'SUPPORT_STATUS_UPDATE_FAILED',
          error: err.code || 'SUPPORT_STATUS_UPDATE_FAILED',
          message: err.message
        }, err.statusCode || err.status || 500);
      }
    }
  );
}
