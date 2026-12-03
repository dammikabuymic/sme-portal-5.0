import { Hono } from 'hono';
import { generateRawUuid } from '../../../utils/idGenerator';
import { AdminSupportRepository } from '../../database/repositories/adminSupportRepository';
import { SupportThreadMessage } from '../../../types';

export function registerCentralSupportRoutes(router: Hono): void {
  // GET /api/v1/central/support/tickets - Super Admin cross-tenant Admin Support & Inquiries Desk
  router.get('/central/support/tickets', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const tenantId = c.req.query('tenantId');
      const status = c.req.query('status');
      const priority = c.req.query('priority');
      const category = c.req.query('category');
      const search = c.req.query('search');

      const allTenantFiltered = await AdminSupportRepository.listTickets({ tenantId });
      const tickets = await AdminSupportRepository.listTickets({
        tenantId,
        status,
        priority,
        category,
        search
      });

      const counts = {
        total: allTenantFiltered.length,
        open: allTenantFiltered.filter((t) => t.status === 'open').length,
        inProgress: allTenantFiltered.filter((t) => t.status === 'in_progress').length,
        awaitingMerchant: allTenantFiltered.filter((t) => t.status === 'awaiting_merchant').length,
        resolved: allTenantFiltered.filter((t) => t.status === 'resolved' || t.status === 'closed').length,
        urgent: allTenantFiltered.filter((t) => t.priority === 'urgent' && t.status !== 'resolved' && t.status !== 'closed').length
      };

      return c.json({
        success: true,
        count: tickets.length,
        counts,
        tickets
      }, 200);
    } catch (err: any) {
      return c.json({
        success: false,
        code: err?.code || 'FETCH_CENTRAL_SUPPORT_FAILED',
        error: err?.message || 'Failed to retrieve admin support tickets.'
      }, err?.statusCode || err?.status || 500);
    }
  });

  // PATCH /api/v1/central/support/tickets/:id - Super Admin updates ticket status, priority, internal notes, or posts reply
  router.patch('/central/support/tickets/:id', async (c) => {
    const id = c.req.param('id') || '';
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ success: false, error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
    }

    const authUser = (c as any).get('jwtPayload') || (c as any).get('user');
    const validStatuses = new Set(['open', 'in_progress', 'awaiting_merchant', 'resolved', 'closed']);
    const validPriorities = new Set(['low', 'normal', 'high', 'urgent']);

    if (body.status && !validStatuses.has(String(body.status))) {
      return c.json({ success: false, error: 'INVALID_STATUS', message: `Unsupported status '${body.status}'.` }, 400);
    }
    if (body.priority && !validPriorities.has(String(body.priority))) {
      return c.json({ success: false, error: 'INVALID_PRIORITY', message: `Unsupported priority '${body.priority}'.` }, 400);
    }

    try {
      const existing = await AdminSupportRepository.getTicketById(id);
      if (!existing) {
        return c.json({ success: false, error: 'TICKET_NOT_FOUND', message: `Support ticket '${id}' not found.` }, 404);
      }

      const now = new Date().toISOString();
      const trimmedReply = typeof body.replyMessage === 'string' ? body.replyMessage.trim() : '';
      const replierName = authUser?.name || authUser?.email || 'Platform Super Admin';

      const nextMessages: SupportThreadMessage[] = [...(existing.messages || [])];
      if (trimmedReply) {
        nextMessages.push({
          id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
          senderRole: 'SuperAdmin',
          senderName: replierName,
          senderEmail: authUser?.email,
          message: trimmedReply,
          createdAt: now
        });
      }

      const nextStatus = body.status
        ? String(body.status)
        : (trimmedReply ? 'awaiting_merchant' : existing.status);

      const saved = await AdminSupportRepository.saveUpdatedTicket({
        ...existing,
        status: nextStatus,
        priority: body.priority ? String(body.priority) : existing.priority,
        internalNotes: body.internalNotes !== undefined ? String(body.internalNotes) : existing.internalNotes,
        replyMessage: trimmedReply || existing.replyMessage,
        lastRepliedAt: trimmedReply ? now : existing.lastRepliedAt,
        lastRepliedBy: trimmedReply ? replierName : existing.lastRepliedBy,
        resolvedAt: (nextStatus === 'resolved' || nextStatus === 'closed') ? (existing.resolvedAt || now) : undefined,
        messages: nextMessages,
        updatedAt: now
      });

      if (trimmedReply && existing.adminEmail) {
        try {
          const { EmailService } = await import('../../services/emailService');
          await EmailService.sendSupportTicketReplyEmail({
            to: existing.adminEmail,
            adminName: existing.adminName,
            tenantName: existing.tenantName,
            ticketId: existing.id,
            subject: existing.subject,
            replyMessage: trimmedReply,
            repliedBy: replierName,
            status: nextStatus,
            contextEnv: (c.env as any) || process.env
          });
        } catch (emailErr: any) {
          console.warn('[CentralSupport] Failed to dispatch Resend email to store admin:', emailErr?.message);
        }
      }

      return c.json({
        success: true,
        message: 'Support ticket updated successfully.',
        ticket: saved
      }, 200);
    } catch (err: any) {
      return c.json({
        success: false,
        code: err?.code || 'UPDATE_CENTRAL_SUPPORT_FAILED',
        error: err?.message || 'Failed to update support ticket.'
      }, err?.statusCode || err?.status || 500);
    }
  });

  // POST /api/v1/central/support/tickets/:id/reply - Super Admin replies to a Store Admin ticket
  router.post('/central/support/tickets/:id/reply', async (c) => {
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

    const authUser = (c as any).get('jwtPayload') || (c as any).get('user');
    const validStatuses = new Set(['open', 'in_progress', 'awaiting_merchant', 'resolved', 'closed']);
    const requestedStatus = body.status && validStatuses.has(String(body.status))
      ? String(body.status)
      : 'awaiting_merchant';

    try {
      const existing = await AdminSupportRepository.getTicketById(id);
      if (!existing) {
        return c.json({ success: false, error: 'TICKET_NOT_FOUND', message: `Support ticket '${id}' not found.` }, 404);
      }

      const now = new Date().toISOString();
      const replierName = authUser?.name || authUser?.email || 'Platform Super Admin';

      const replyMsg: SupportThreadMessage = {
        id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
        senderRole: 'SuperAdmin',
        senderName: replierName,
        senderEmail: authUser?.email,
        message: replyText,
        createdAt: now
      };

      const saved = await AdminSupportRepository.saveUpdatedTicket({
        ...existing,
        status: requestedStatus,
        internalNotes: body.internalNotes !== undefined ? String(body.internalNotes) : existing.internalNotes,
        replyMessage: replyText,
        lastRepliedAt: now,
        lastRepliedBy: replierName,
        resolvedAt: (requestedStatus === 'resolved' || requestedStatus === 'closed') ? (existing.resolvedAt || now) : undefined,
        messages: [...(existing.messages || []), replyMsg],
        updatedAt: now
      });

      if (existing.adminEmail) {
        try {
          const { EmailService } = await import('../../services/emailService');
          await EmailService.sendSupportTicketReplyEmail({
            to: existing.adminEmail,
            adminName: existing.adminName,
            tenantName: existing.tenantName,
            ticketId: existing.id,
            subject: existing.subject,
            replyMessage: replyText,
            repliedBy: replierName,
            status: requestedStatus,
            contextEnv: (c.env as any) || process.env
          });
        } catch (emailErr: any) {
          console.warn('[CentralSupport] Failed to dispatch Resend email on ticket reply:', emailErr?.message);
        }
      }

      return c.json({
        success: true,
        message: 'Reply sent to Store Admin.',
        ticket: saved
      }, 200);
    } catch (err: any) {
      return c.json({
        success: false,
        code: err?.code || 'CENTRAL_SUPPORT_REPLY_FAILED',
        error: err?.message || 'Failed to send reply.'
      }, err?.statusCode || err?.status || 500);
    }
  });
}
