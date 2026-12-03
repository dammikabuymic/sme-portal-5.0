import { Hono } from 'hono';
import { getCachedDb, readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { EdgeAuthService } from '../../../services/authService';
import { ContactInquiry, SupportThreadMessage } from '../../../types';
import { generateRawUuid, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  tenantContextMiddleware,
  requireOnboardingCompleted,
  rejectSuperAdminBusinessOp,
  TenantContext
} from '../../middleware/tenantGuard';
import {
  VALID_INQUIRY_PRIORITIES,
  VALID_INQUIRY_STATUSES,
  isCustomerOwner,
  mapRowToInquiry,
  notifyMerchantAdminOnInquiryEvent,
  persistInquiryUpdate,
  sanitizeInquiryForCustomer,
  selectInquiriesByTenant
} from './inquiriesRepositoryHelpers';

export function registerInquiryThreadAndAdminRoutes(router: Hono<any>): void {
  // POST /api/customer/inquiries/:id/reply - Authenticated customer posts follow-up reply to own inquiry
  router.post(
    '/customer/inquiries/:id/reply',
    EdgeAuthService.middleware('Customer'),
    rejectSuperAdminBusinessOp('SuperAdmin cannot perform customer inquiry operations.'),
    requireOnboardingCompleted(),
    tenantContextMiddleware,
    async (c) => {
      const id = c.req.param('id') || '';
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
      }

      const replyBody = String(body.message || '').trim();
      if (!replyBody) {
        return c.json({ success: false, error: 'VALIDATION_FAILED', message: 'Reply message cannot be empty.' }, 400);
      }

      const caller = (c as any).get('jwtPayload') || (c as any).get('user');
      const tenant = c.get('tenant') as TenantContext;
      const callerTenantId = resolveCanonicalTenantId(tenant.id);
      const updatedAt = new Date().toISOString();

      try {
        const isProd = isProductionEnvironment();
        const useNeon = isUseNeon();
        const neonSql = getNeonSql();

        if (isProd && (!useNeon || !neonSql)) {
          return c.json({
            success: false,
            error: 'DATABASE_UNAVAILABLE',
            message: 'Authoritative database connection is unavailable in production.'
          }, 503);
        }

        let existingRow: any = null;
        if (useNeon && neonSql) {
          const rows = await neonSql`SELECT * FROM contact_inquiries WHERE id = ${id} LIMIT 1`;
          if (Array.isArray(rows) && rows.length > 0) {
            existingRow = rows[0];
          }
        }

        const db = getCachedDb() || readDatabase();
        if (!Array.isArray(db.inquiries)) db.inquiries = [];
        const itemIndex = db.inquiries.findIndex((i: any) => i.id === id);

        if (!existingRow && itemIndex === -1) {
          return c.json({ success: false, error: 'INQUIRY_NOT_FOUND', message: `Inquiry '${id}' not found.` }, 404);
        }

        const current = mapRowToInquiry(existingRow || db.inquiries[itemIndex]);
        if (!current.tenantId || resolveCanonicalTenantId(current.tenantId) !== callerTenantId) {
          return c.json({
            success: false,
            code: 'CROSS_TENANT_FORBIDDEN',
            error: 'CROSS_TENANT_FORBIDDEN',
            message: 'Access denied: Inquiry belongs to a different merchant tenant.'
          }, 403);
        }

        if (!isCustomerOwner(current, caller)) {
          return c.json({
            success: false,
            code: 'INQUIRY_OWNERSHIP_FORBIDDEN',
            error: 'INQUIRY_OWNERSHIP_FORBIDDEN',
            message: 'Access denied: You may only reply to your own inquiries.'
          }, 403);
        }

        const followUpMsg: SupportThreadMessage = {
          id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
          senderRole: 'Customer',
          senderName: caller?.name || current.name || 'Customer',
          senderEmail: caller?.email || current.email,
          message: replyBody,
          createdAt: updatedAt
        };

        const updatedInquiry: ContactInquiry = {
          ...current,
          status: 'unread',
          messages: [...(current.messages || []), followUpMsg],
          updatedAt
        };

        if (useNeon && neonSql) {
          await persistInquiryUpdate(neonSql, updatedInquiry);
        }

        if (itemIndex !== -1) {
          db.inquiries[itemIndex] = updatedInquiry;
        } else {
          db.inquiries.unshift(updatedInquiry);
        }
        await writeDatabase(db);

        const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
        await notifyMerchantAdminOnInquiryEvent({
          db,
          reqSecrets,
          contextEnv: reqSecrets || process.env,
          replyToEmail: caller?.email || current.email,
          inquiryId: current.id,
          subject: current.subject || 'Inquiry',
          customerName: followUpMsg.senderName,
          customerEmail: followUpMsg.senderEmail || '',
          bodyText: replyBody,
          isFollowUp: true
        });

        return c.json({
          success: true,
          message: 'Follow-up reply added successfully.',
          inquiry: sanitizeInquiryForCustomer(updatedInquiry)
        }, 200);
      } catch (err: any) {
        return c.json({
          success: false,
          code: err.code || 'CUSTOMER_REPLY_FAILED',
          error: err.code || 'CUSTOMER_REPLY_FAILED',
          message: err.message
        }, err.statusCode || err.status || 500);
      }
    }
  );

  // GET /api/inquiries - List and search inquiries (Admin / Staff only)
  router.get('/inquiries', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant inquiry operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    try {
      const status = c.req.query('status');
      const requestType = c.req.query('requestType');
      const priority = c.req.query('priority');
      const search = (c.req.query('search') || '').toLowerCase().trim();
      const tenant = c.get('tenant') as TenantContext;
      const tenantId = resolveCanonicalTenantId(tenant.id);

      let inquiries: ContactInquiry[] = [];

      const isProd = isProductionEnvironment();
      const useNeon = isUseNeon();
      const neonSql = getNeonSql();

      if (isProd && (!useNeon || !neonSql)) {
        return c.json({
          error: 'DATABASE_UNAVAILABLE',
          message: 'Authoritative database connection is unavailable in production.'
        }, 503);
      }

      if (useNeon && neonSql) {
        try {
          inquiries = await selectInquiriesByTenant(neonSql, tenantId);
        } catch (e: any) {
          if (isProd) {
            return c.json({ error: 'DURABLE_READ_FAILED', message: `Failed to query durable inquiries table: ${e.message}` }, 500);
          }
          console.warn('[Inquiries] PostgreSQL select notice:', e.message);
        }
      }

      if (!inquiries.length && !isProd) {
        const db = getCachedDb() || readDatabase();
        const memInquiries = Array.isArray(db.inquiries) ? [...db.inquiries] : [];
        inquiries = memInquiries
          .filter((i: any) => resolveCanonicalTenantId(i.tenantId || i.tenant_id) === tenantId)
          .map(mapRowToInquiry);
      }

      if (status && status !== 'all') {
        inquiries = inquiries.filter(i => i.status === status);
      }
      if (requestType && requestType !== 'all') {
        inquiries = inquiries.filter(i => (i.requestType || 'inquiry') === requestType);
      }
      if (priority && priority !== 'all') {
        inquiries = inquiries.filter(i => (i.priority || 'normal') === priority);
      }
      if (search) {
        inquiries = inquiries.filter(i =>
          (i.id && i.id.toLowerCase().includes(search)) ||
          (i.name && i.name.toLowerCase().includes(search)) ||
          (i.email && i.email.toLowerCase().includes(search)) ||
          (i.subject && i.subject.toLowerCase().includes(search)) ||
          (i.message && i.message.toLowerCase().includes(search)) ||
          (i.orderId && i.orderId.toLowerCase().includes(search))
        );
      }

      return c.json({
        success: true,
        count: inquiries.length,
        inquiries
      }, 200);
    } catch (err: any) {
      const code = err.code || 'FETCH_INQUIRIES_FAILED';
      const status = err.statusCode || err.status || 500;
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  // PATCH /api/inquiries/:id - Update status and record admin reply / draft notes
  router.patch('/inquiries/:id', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant inquiry operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
    }

    const { status, adminNotes, replyMessage, markAsReplied, priority, category } = body;
    const authUser = (c as any).get('jwtPayload') || (c as any).get('user');
    const tenant = c.get('tenant') as TenantContext;
    const callerTenantId = resolveCanonicalTenantId(tenant.id);
    const repliedBy = authUser?.name || authUser?.email || authUser?.username || 'Store Staff';
    const updatedAt = new Date().toISOString();

    if (status && !VALID_INQUIRY_STATUSES.has(String(status))) {
      return c.json({ success: false, error: 'INVALID_STATUS', message: `Unsupported inquiry status '${status}'.` }, 400);
    }

    try {
      const isProd = isProductionEnvironment();
      const useNeon = isUseNeon();
      const neonSql = getNeonSql();

      if (isProd && (!useNeon || !neonSql)) {
        return c.json({
          error: 'DATABASE_UNAVAILABLE',
          message: 'Authoritative database connection is unavailable in production.'
        }, 503);
      }

      let existingRecord: any = null;
      if (useNeon && neonSql) {
        try {
          const rows = await neonSql`SELECT * FROM contact_inquiries WHERE id = ${id} LIMIT 1`;
          if (rows && rows.length > 0) {
            existingRecord = rows[0];
          }
        } catch (e: any) {
          if (isProd) {
            return c.json({ error: 'DURABLE_READ_FAILED', message: `Failed to query durable inquiry record: ${e.message}` }, 500);
          }
        }
      }

      const db = getCachedDb() || readDatabase();
      if (!Array.isArray(db.inquiries)) db.inquiries = [];
      const itemIndex = db.inquiries.findIndex((i: any) => i.id === id);

      if (itemIndex === -1 && !existingRecord) {
        return c.json({ error: 'INQUIRY_NOT_FOUND', message: `Inquiry '${id}' not found.` }, 404);
      }

      const recordTenant = existingRecord?.tenant_id || db.inquiries[itemIndex]?.tenantId;
      if (!recordTenant || resolveCanonicalTenantId(recordTenant) !== callerTenantId) {
        return c.json({
          success: false,
          code: 'CROSS_TENANT_FORBIDDEN',
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Access denied: Inquiry belongs to a different merchant tenant.'
        }, 403);
      }

      const currentInquiry = mapRowToInquiry(existingRecord || db.inquiries[itemIndex]);
      const trimmedReply = typeof replyMessage === 'string' ? replyMessage.trim() : '';
      const hasNewReply = Boolean(trimmedReply) && (
        Boolean(markAsReplied) ||
        trimmedReply !== (currentInquiry.replyMessage || '').trim()
      );

      const currentStatus = (status || (markAsReplied || hasNewReply ? 'replied' : currentInquiry.status || 'unread')) as ContactInquiry['status'];
      const currentAdminNotes = adminNotes !== undefined ? adminNotes : currentInquiry.adminNotes;
      const currentReplyMsg = trimmedReply ? trimmedReply : (replyMessage !== undefined ? undefined : currentInquiry.replyMessage);
      const currentRepliedAt = hasNewReply ? updatedAt : currentInquiry.repliedAt;
      const currentRepliedBy = hasNewReply ? repliedBy : currentInquiry.repliedBy;
      const currentPriority = priority && VALID_INQUIRY_PRIORITIES.has(String(priority).toLowerCase())
        ? String(priority).toLowerCase()
        : (currentInquiry.priority || 'normal');
      const currentCategory = category ? String(category).trim().toLowerCase() : (currentInquiry.category || 'general');

      const nextMessages: SupportThreadMessage[] = [...(currentInquiry.messages || [])];
      if (hasNewReply) {
        nextMessages.push({
          id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
          senderRole: authUser?.role || 'MerchantAdmin',
          senderName: repliedBy,
          senderEmail: authUser?.email,
          message: trimmedReply,
          createdAt: updatedAt
        });
      }

      let isEmailDelivered = false;
      if (hasNewReply && currentInquiry.email) {
        try {
          const { EmailService } = await import('../../services/emailService');
          const storeTitle = typeof db.config?.title === 'string'
            ? db.config.title
            : (db.config?.title?.en || 'Store Support');
          const emailRes = await EmailService.sendInquiryReplyEmail({
            to: currentInquiry.email,
            customerName: currentInquiry.name,
            storeName: storeTitle,
            ticketId: currentInquiry.id,
            subject: currentInquiry.subject,
            replyMessage: trimmedReply,
            repliedBy,
            contextEnv: (c.env as any) || process.env
          });
          if (emailRes.sent) {
            isEmailDelivered = true;
          }
        } catch (emailErr: any) {
          console.warn('[Inquiries] Resend dispatch failed for customer inquiry:', emailErr?.message);
        }
      }

      const updatedInquiry: ContactInquiry = {
        ...currentInquiry,
        status: currentStatus,
        adminNotes: currentAdminNotes,
        replyMessage: currentReplyMsg,
        repliedAt: currentRepliedAt,
        repliedBy: currentRepliedBy,
        priority: currentPriority,
        category: currentCategory,
        isEmailDelivered,
        messages: nextMessages,
        updatedAt
      };

      if (useNeon && neonSql) {
        try {
          await persistInquiryUpdate(neonSql, updatedInquiry);
        } catch (e: any) {
          console.error('[Inquiries] Relational update failed:', e.message);
          return c.json({ error: 'DURABLE_UPDATE_FAILED', message: `Failed to update durable inquiry record: ${e.message}` }, 500);
        }
      }

      if (itemIndex !== -1) {
        db.inquiries[itemIndex] = updatedInquiry;
      } else {
        db.inquiries.unshift(updatedInquiry);
      }

      await writeDatabase(db);

      return c.json({
        success: true,
        message: 'Inquiry updated successfully.',
        inquiry: updatedInquiry
      }, 200);
    } catch (err: any) {
      const code = err.code || 'UPDATE_INQUIRY_FAILED';
      const errStatus = err.statusCode || err.status || 500;
      return c.json({ success: false, code, error: code, message: err.message }, errStatus);
    }
  });
}
