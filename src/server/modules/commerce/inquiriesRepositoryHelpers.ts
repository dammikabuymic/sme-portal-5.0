import { ContactInquiry, SupportThreadMessage } from '../../../types';
import { ensureSupportAndInquiriesSchema } from '../../database/migrations';
import { generateRawUuid, resolveCanonicalTenantId } from '../../../utils/idGenerator';

// Standard practical RFC 5322-compliant email validation regex
export const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export const VALID_INQUIRY_PRIORITIES = new Set(['low', 'normal', 'high', 'urgent']);
export const VALID_INQUIRY_REQUEST_TYPES = new Set(['inquiry', 'support']);
export const VALID_INQUIRY_STATUSES = new Set(['unread', 'read', 'in_progress', 'replied', 'archived']);

export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length > 254) return false;
  return EMAIL_REGEX.test(trimmed);
}

export function isUndefinedColumnError(err: any): boolean {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return code === '42703' || (msg.includes('column') && msg.includes('does not exist'));
}

export function parseInquiryMessages(row: any): SupportThreadMessage[] {
  const raw = row?.thread_messages ?? row?.messages;
  let list: SupportThreadMessage[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {}
  }

  if (list.length === 0 && row?.message) {
    const createdAt = row.created_at
      ? new Date(row.created_at).toISOString()
      : (row.createdAt || new Date().toISOString());
    list.push({
      id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
      senderRole: 'Customer',
      senderName: row.name || 'Customer',
      senderEmail: row.email || undefined,
      message: row.message,
      createdAt
    });
    const replyMsg = row.reply_message ?? row.replyMessage;
    if (replyMsg) {
      const repliedAt = row.replied_at
        ? new Date(row.replied_at).toISOString()
        : (row.repliedAt || row.updatedAt || createdAt);
      list.push({
        id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
        senderRole: 'MerchantAdmin',
        senderName: row.replied_by ?? row.repliedBy ?? 'Store Support',
        message: replyMsg,
        createdAt: repliedAt
      });
    }
  }
  return list;
}

export function mapRowToInquiry(row: any): ContactInquiry {
  const createdAt = row.created_at
    ? new Date(row.created_at).toISOString()
    : (row.createdAt || new Date().toISOString());
  const updatedAt = row.updated_at
    ? new Date(row.updated_at).toISOString()
    : (row.updatedAt || createdAt);
  const repliedAt = row.replied_at
    ? new Date(row.replied_at).toISOString()
    : row.repliedAt;

  return {
    id: row.id,
    name: row.name || 'Customer',
    email: row.email || '',
    phone: row.phone || undefined,
    subject: row.subject || 'General Customer Inquiry',
    message: row.message || '',
    status: (row.status || 'unread') as ContactInquiry['status'],
    requestType: row.request_type || row.requestType || 'inquiry',
    category: row.category || 'general',
    priority: row.priority || 'normal',
    orderId: row.order_id || row.orderId || undefined,
    userId: row.user_id || row.userId || undefined,
    channel: row.channel || 'portal',
    adminNotes: row.admin_notes ?? row.adminNotes ?? undefined,
    replyMessage: row.reply_message ?? row.replyMessage ?? undefined,
    repliedAt: repliedAt || undefined,
    repliedBy: row.replied_by ?? row.repliedBy ?? undefined,
    isEmailDelivered: Boolean(row.is_email_delivered ?? row.isEmailDelivered),
    messages: parseInquiryMessages(row),
    tenantId: resolveCanonicalTenantId(row.tenant_id || row.tenantId),
    createdAt,
    updatedAt
  };
}

export function sanitizeInquiryForCustomer(inq: ContactInquiry): ContactInquiry {
  const { adminNotes: _redacted, ...safe } = inq;
  return safe;
}

export function isCustomerOwner(inq: ContactInquiry, caller: any): boolean {
  if (!caller) return false;
  const callerId = caller.id ? String(caller.id).trim() : '';
  const callerEmail = caller.email ? String(caller.email).toLowerCase().trim() : '';
  if (callerId && inq.userId && String(inq.userId).trim() === callerId) {
    return true;
  }
  if (callerEmail && inq.email && inq.email.toLowerCase().trim() === callerEmail) {
    return true;
  }
  return false;
}

export async function persistInquiryInsert(neonSql: any, inquiry: ContactInquiry): Promise<void> {
  const threadJson = JSON.stringify(inquiry.messages || []);
  try {
    await neonSql`
      INSERT INTO contact_inquiries (
        id, name, email, phone, subject, message, status, is_email_delivered, tenant_id, created_at, updated_at,
        request_type, category, priority, order_id, user_id, thread_messages
      ) VALUES (
        ${inquiry.id}, ${inquiry.name}, ${inquiry.email}, ${inquiry.phone || null},
        ${inquiry.subject}, ${inquiry.message}, ${inquiry.status}, false,
        ${inquiry.tenantId}, ${inquiry.createdAt}, ${inquiry.updatedAt},
        ${inquiry.requestType || 'inquiry'}, ${inquiry.category || 'general'},
        ${inquiry.priority || 'normal'}, ${inquiry.orderId || null},
        ${inquiry.userId || null}, ${threadJson}::jsonb
      )
    `;
  } catch (err: any) {
    if (isUndefinedColumnError(err)) {
      await ensureSupportAndInquiriesSchema(neonSql);
      try {
        await neonSql`
          INSERT INTO contact_inquiries (
            id, name, email, phone, subject, message, status, is_email_delivered, tenant_id, created_at, updated_at,
            request_type, category, priority, order_id, user_id, thread_messages
          ) VALUES (
            ${inquiry.id}, ${inquiry.name}, ${inquiry.email}, ${inquiry.phone || null},
            ${inquiry.subject}, ${inquiry.message}, ${inquiry.status}, false,
            ${inquiry.tenantId}, ${inquiry.createdAt}, ${inquiry.updatedAt},
            ${inquiry.requestType || 'inquiry'}, ${inquiry.category || 'general'},
            ${inquiry.priority || 'normal'}, ${inquiry.orderId || null},
            ${inquiry.userId || null}, ${threadJson}::jsonb
          )
        `;
        return;
      } catch (retryErr: any) {
        if (!isUndefinedColumnError(retryErr)) throw retryErr;
      }
      await neonSql`
        INSERT INTO contact_inquiries (
          id, name, email, phone, subject, message, status, is_email_delivered, tenant_id, created_at, updated_at
        ) VALUES (
          ${inquiry.id}, ${inquiry.name}, ${inquiry.email}, ${inquiry.phone || null},
          ${inquiry.subject}, ${inquiry.message}, ${inquiry.status}, false,
          ${inquiry.tenantId}, ${inquiry.createdAt}, ${inquiry.updatedAt}
        )
      `;
      return;
    }
    throw err;
  }
}

export async function persistInquiryUpdate(neonSql: any, inquiry: ContactInquiry): Promise<void> {
  const threadJson = JSON.stringify(inquiry.messages || []);
  try {
    await neonSql`
      UPDATE contact_inquiries
      SET status = ${inquiry.status},
          admin_notes = ${inquiry.adminNotes || null},
          reply_message = ${inquiry.replyMessage || null},
          replied_at = ${inquiry.repliedAt || null},
          replied_by = ${inquiry.repliedBy || null},
          is_email_delivered = FALSE,
          request_type = ${inquiry.requestType || 'inquiry'},
          category = ${inquiry.category || 'general'},
          priority = ${inquiry.priority || 'normal'},
          order_id = ${inquiry.orderId || null},
          thread_messages = ${threadJson}::jsonb,
          updated_at = ${inquiry.updatedAt}
      WHERE id = ${inquiry.id}
    `;
  } catch (err: any) {
    if (isUndefinedColumnError(err)) {
      await ensureSupportAndInquiriesSchema(neonSql);
      try {
        await neonSql`
          UPDATE contact_inquiries
          SET status = ${inquiry.status},
              admin_notes = ${inquiry.adminNotes || null},
              reply_message = ${inquiry.replyMessage || null},
              replied_at = ${inquiry.repliedAt || null},
              replied_by = ${inquiry.repliedBy || null},
              is_email_delivered = FALSE,
              request_type = ${inquiry.requestType || 'inquiry'},
              category = ${inquiry.category || 'general'},
              priority = ${inquiry.priority || 'normal'},
              order_id = ${inquiry.orderId || null},
              thread_messages = ${threadJson}::jsonb,
              updated_at = ${inquiry.updatedAt}
          WHERE id = ${inquiry.id}
        `;
        return;
      } catch (retryErr: any) {
        if (!isUndefinedColumnError(retryErr)) throw retryErr;
      }
      await neonSql`
        UPDATE contact_inquiries
        SET status = ${inquiry.status},
            admin_notes = ${inquiry.adminNotes || null},
            reply_message = ${inquiry.replyMessage || null},
            replied_at = ${inquiry.repliedAt || null},
            replied_by = ${inquiry.repliedBy || null},
            is_email_delivered = FALSE,
            updated_at = ${inquiry.updatedAt}
        WHERE id = ${inquiry.id}
      `;
      return;
    }
    throw err;
  }
}

export async function selectInquiriesByTenant(neonSql: any, tenantId: string): Promise<ContactInquiry[]> {
  try {
    const rows = await neonSql`
      SELECT id, name, email, phone, subject, message, status,
             request_type as "requestType", category, priority,
             order_id as "orderId", user_id as "userId",
             admin_notes as "adminNotes", reply_message as "replyMessage",
             replied_at as "repliedAt", replied_by as "repliedBy",
             is_email_delivered as "isEmailDelivered",
             thread_messages as "messages",
             tenant_id as "tenantId",
             created_at as "createdAt", updated_at as "updatedAt"
      FROM contact_inquiries
      WHERE tenant_id = ${tenantId}
      ORDER BY created_at DESC
      LIMIT 250
    `;
    return (Array.isArray(rows) ? rows : []).map(mapRowToInquiry);
  } catch (err: any) {
    if (isUndefinedColumnError(err)) {
      await ensureSupportAndInquiriesSchema(neonSql);
      try {
        const rows = await neonSql`
          SELECT id, name, email, phone, subject, message, status,
                 request_type as "requestType", category, priority,
                 order_id as "orderId", user_id as "userId",
                 admin_notes as "adminNotes", reply_message as "replyMessage",
                 replied_at as "repliedAt", replied_by as "repliedBy",
                 is_email_delivered as "isEmailDelivered",
                 thread_messages as "messages",
                 tenant_id as "tenantId",
                 created_at as "createdAt", updated_at as "updatedAt"
          FROM contact_inquiries
          WHERE tenant_id = ${tenantId}
          ORDER BY created_at DESC
          LIMIT 250
        `;
        return (Array.isArray(rows) ? rows : []).map(mapRowToInquiry);
      } catch (retryErr: any) {
        if (!isUndefinedColumnError(retryErr)) throw retryErr;
      }
      const rows = await neonSql`
        SELECT id, name, email, phone, subject, message, status, admin_notes as "adminNotes",
               reply_message as "replyMessage", replied_at as "repliedAt", replied_by as "repliedBy",
               is_email_delivered as "isEmailDelivered", tenant_id as "tenantId",
               created_at as "createdAt", updated_at as "updatedAt"
        FROM contact_inquiries
        WHERE tenant_id = ${tenantId}
        ORDER BY created_at DESC
        LIMIT 250
      `;
      return (Array.isArray(rows) ? rows : []).map(mapRowToInquiry);
    }
    throw err;
  }
}

export async function notifyMerchantAdminOnInquiryEvent(params: {
  db: any;
  reqSecrets: Record<string, any> | undefined;
  contextEnv: any;
  replyToEmail: string;
  inquiryId: string;
  subject: string;
  customerName: string;
  customerEmail: string;
  phone?: string;
  orderId?: string;
  bodyText: string;
  isFollowUp: boolean;
}): Promise<void> {
  const { db, reqSecrets, contextEnv, replyToEmail, inquiryId, subject, customerName, customerEmail, phone, orderId, bodyText, isFollowUp } = params;
  const merchantNotifyEmail = String(
    db.config?.contactEmail ||
    reqSecrets?.MERCHANT_ADMIN_EMAIL ||
    reqSecrets?.ADMIN_EMAIL ||
    process.env.MERCHANT_ADMIN_EMAIL ||
    process.env.ADMIN_EMAIL ||
    ''
  ).trim();
  if (!merchantNotifyEmail || !merchantNotifyEmail.includes('@')) return;

  try {
    const { EmailService, escapeHtml, isValidEmailAddress } = await import('../../services/emailService');
    if (isValidEmailAddress(merchantNotifyEmail) && EmailService.isConfigured(reqSecrets || process.env)) {
      const storeTitle = typeof db.config?.title === 'string'
        ? db.config.title
        : (db.config?.title?.en || 'Store Desk');
      const emailSubject = isFollowUp
        ? `[Customer Follow-up #${inquiryId}] ${subject || 'Inquiry'}`
        : `[New Customer Inquiry #${inquiryId}] ${subject}`;
      const heading = isFollowUp
        ? `Customer Follow-up: ${escapeHtml(subject || 'Inquiry')}`
        : escapeHtml(subject);
      await EmailService.sendEmail({
        to: merchantNotifyEmail,
        replyTo: replyToEmail,
        fromName: `${storeTitle} Inquiries`,
        subject: emailSubject,
        html: `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px;max-width:600px;margin:0 auto;background:#f8fafc;color:#0f172a;">
            <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#059669;margin-bottom:6px;">
                ${escapeHtml(storeTitle)} · Inquiry #${escapeHtml(inquiryId)}
              </div>
              <h3 style="margin:0 0 12px;font-size:18px;color:#0f172a;">${heading}</h3>
              <p style="margin:0 0 6px;font-size:13px;"><strong>Customer:</strong> ${escapeHtml(customerName)} (${escapeHtml(customerEmail)})</p>
              ${!isFollowUp && phone ? `<p style="margin:0 0 6px;font-size:13px;"><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ''}
              ${!isFollowUp && orderId ? `<p style="margin:0 0 6px;font-size:13px;"><strong>Order Ref:</strong> ${escapeHtml(orderId)}</p>` : ''}
              <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:14px;border-radius:8px;margin:14px 0;font-size:14px;line-height:1.6;">${escapeHtml(bodyText).replace(/\n/g, '<br/>')}</div>
              ${!isFollowUp ? '<p style="font-size:12px;color:#64748b;margin:0;">Reply directly to this email or open Admin Portal → Inquiries to respond.</p>' : ''}
            </div>
          </div>
        `,
        text: `${isFollowUp ? 'Customer Follow-up' : 'New Customer Inquiry'} #${inquiryId}\nFrom: ${customerName} (${customerEmail})\n${isFollowUp ? '' : `Subject: ${subject}\n`}\n${bodyText}`,
        tags: [{ name: 'type', value: isFollowUp ? 'customer_inquiry_followup' : 'customer_inquiry_created' }],
        contextEnv
      });
    }
  } catch (emailErr: any) {
    console.warn(`[Inquiries] Failed to notify admin on ${isFollowUp ? 'customer follow-up' : 'new inquiry'}:`, emailErr?.message);
  }
}
