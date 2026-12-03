import { Hono } from 'hono';
import { EdgeAuthService } from '../../../services/authService';
import { EmailService, isValidEmailAddress, escapeHtml } from '../../services/emailService';
import { getNeonSql, isUseNeon, getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { rateLimit } from '../../security/rateLimiter';
import { generateAuditLogId } from '../../../utils/idGenerator';
import { HonoTenantEnv } from '../../middleware/tenantGuard';

export function createCommunicationsRouter(): Hono<HonoTenantEnv> {
  const router = new Hono<HonoTenantEnv>();

  // GET /communications/status - Retrieve real-time email & communication provider status (Resend)
  router.get('/communications/status', async (c) => {
    try {
      const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
      const status = EmailService.getProviderStatus(reqSecrets || process.env);
      return c.json({
        success: true,
        ...status
      }, 200);
    } catch (err: any) {
      return c.json({
        success: false,
        error: err?.message || 'Failed to determine email provider status'
      }, 500);
    }
  });

  // POST /communications/test - Test outbound email delivery via Resend
  const testLimiter = rateLimit({ limit: 5, windowSeconds: 60, keyPrefix: 'rl:comm-test' });
  router.post(
    '/communications/test',
    testLimiter,
    EdgeAuthService.middleware('Staff'),
    async (c) => {
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        body = {};
      }

      const caller = (c.get('jwtPayload') as any) || (c.get('user') as any);
      const recipient = String(body.to || caller?.email || '').trim().toLowerCase();

      if (!isValidEmailAddress(recipient)) {
        return c.json({
          success: false,
          error: 'VALIDATION_FAILED',
          message: 'A valid recipient email address is required for test email dispatch.'
        }, 400);
      }

      const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
      const callerRole = caller?.role || 'Staff';
      const callerName = caller?.name || caller?.email || 'System Administrator';

      const sendResult = await EmailService.sendEmail({
        to: recipient,
        subject: `[Test Verification] Resend Integration Active — ${callerRole}`,
        html: `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
            <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#059669;margin-bottom:8px;">
                Resend Outbound Delivery Verified
              </div>
              <h2 style="margin:0 0 12px;font-size:20px;font-weight:800;color:#0f172a;">Communication Channel Active</h2>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
                Hello <strong>${escapeHtml(callerName)}</strong>,<br/>
                This confirmation email verifies that the Resend API integration is operational and able to dispatch transactional notifications, password recovery codes, and direct communications.
              </p>
              <div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:12px 16px;font-size:13px;color:#334155;margin:16px 0;">
                <div><strong>Timestamp:</strong> ${new Date().toISOString()}</div>
                <div><strong>Initiated By:</strong> ${escapeHtml(caller?.email || 'admin')} (${escapeHtml(callerRole)})</div>
                <div><strong>Delivery Target:</strong> ${escapeHtml(recipient)}</div>
              </div>
              <p style="margin:0;font-size:12px;color:#64748b;">
                Platform automated verification. No reply is required.
              </p>
            </div>
          </div>
        `,
        text: `Resend Outbound Delivery Verified\nInitiated By: ${caller?.email} (${callerRole})\nTarget: ${recipient}\nTimestamp: ${new Date().toISOString()}`,
        fromName: 'Platform Verification',
        tags: [{ name: 'type', value: 'diagnostic_test' }],
        contextEnv: reqSecrets || process.env
      });

      if (!sendResult.sent) {
        return c.json({
          success: false,
          code: sendResult.code || 'DELIVERY_FAILED',
          error: sendResult.error || 'Failed to dispatch test email via Resend.',
          unconfigured: sendResult.unconfigured
        }, sendResult.unconfigured ? 422 : 502);
      }

      return c.json({
        success: true,
        message: `Diagnostic test email successfully dispatched to ${recipient}.`,
        messageId: sendResult.messageId
      }, 200);
    }
  );

  // POST /communications/send - Direct multi-recipient communications from Admin / Super Admin
  const sendLimiter = rateLimit({ limit: 10, windowSeconds: 60, keyPrefix: 'rl:comm-send' });
  router.post(
    '/communications/send',
    sendLimiter,
    EdgeAuthService.middleware('Staff'),
    async (c) => {
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ success: false, error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
      }

      const subject = String(body.subject || '').trim();
      const message = String(body.message || '').trim();
      const target = String(body.target || 'custom').trim().toLowerCase();

      if (!subject || subject.length < 3) {
        return c.json({ success: false, error: 'VALIDATION_FAILED', message: 'Subject must be at least 3 characters.' }, 400);
      }
      if (!message || message.length < 5) {
        return c.json({ success: false, error: 'VALIDATION_FAILED', message: 'Message content must be at least 5 characters.' }, 400);
      }

      const caller = (c.get('jwtPayload') as any) || (c.get('user') as any);
      const isSuperAdmin = caller?.role === 'SuperAdmin';
      const callerRole = isSuperAdmin ? 'SuperAdmin' : (caller?.role === 'MerchantAdmin' ? 'MerchantAdmin' : 'Staff');
      const callerTenantId = caller?.tenantId || 'default-tenant';
      const callerName = caller?.name || caller?.email || 'Platform Admin';

      // Role check: non-superadmins cannot target all_merchants
      if (target === 'all_merchants' && !isSuperAdmin) {
        return c.json({
          success: false,
          code: 'FORBIDDEN',
          error: 'FORBIDDEN',
          message: 'Access denied: Only Super Admin can broadcast to all merchants.'
        }, 403);
      }

      const resolvedRecipients: Array<{ email: string; name?: string }> = [];

      if (target === 'all_merchants') {
        // Collect merchant admin emails
        const sql = getNeonSql();
        if (sql && isUseNeon()) {
          try {
            const rows = await sql`
              SELECT DISTINCT email, name
              FROM users
              WHERE role = 'MerchantAdmin' AND is_active = TRUE;
            `;
            for (const r of rows || []) {
              if (isValidEmailAddress(r.email)) {
                resolvedRecipients.push({ email: r.email, name: r.name });
              }
            }
          } catch (e: any) {
            console.warn('[Communications] SQL lookup for merchants failed:', e?.message);
          }
        }
        if (resolvedRecipients.length === 0) {
          const db = getCachedDb() || readDatabase();
          for (const u of db.users || []) {
            if (u.role === 'MerchantAdmin' && isValidEmailAddress(u.email)) {
              resolvedRecipients.push({ email: u.email, name: u.name });
            }
          }
        }
      } else if (target === 'all_customers') {
        const sql = getNeonSql();
        if (sql && isUseNeon()) {
          try {
            const rows = isSuperAdmin
              ? await sql`SELECT DISTINCT email, name FROM users WHERE role = 'Customer' AND is_active = TRUE;`
              : await sql`SELECT DISTINCT email, name FROM users WHERE role = 'Customer' AND is_active = TRUE AND tenant_id = ${callerTenantId};`;
            for (const r of rows || []) {
              if (isValidEmailAddress(r.email)) {
                resolvedRecipients.push({ email: r.email, name: r.name });
              }
            }
          } catch (e: any) {
            console.warn('[Communications] SQL lookup for customers failed:', e?.message);
          }
        }
        if (resolvedRecipients.length === 0) {
          const db = getCachedDb() || readDatabase();
          for (const u of db.users || []) {
            if (u.role === 'Customer' && isValidEmailAddress(u.email)) {
              if (isSuperAdmin || !u.tenantId || u.tenantId === callerTenantId) {
                resolvedRecipients.push({ email: u.email, name: u.name });
              }
            }
          }
        }
      } else {
        // Custom recipient list
        const rawList = Array.isArray(body.recipients) ? body.recipients : [];
        for (const item of rawList) {
          const em = typeof item === 'string' ? item : item?.email;
          const nm = typeof item === 'object' ? item?.name : undefined;
          if (isValidEmailAddress(em)) {
            resolvedRecipients.push({ email: em.trim().toLowerCase(), name: nm });
          }
        }
      }

      if (resolvedRecipients.length === 0) {
        return c.json({
          success: false,
          error: 'NO_RECIPIENTS',
          message: 'No valid recipient email addresses found for the requested target.'
        }, 400);
      }

      const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;

      const result = await EmailService.sendDirectCommunicationEmail({
        recipients: resolvedRecipients,
        subject,
        message,
        senderName: callerName,
        senderRole: callerRole,
        contextTitle: body.contextTitle,
        category: body.category || 'announcement',
        replyTo: caller?.email,
        contextEnv: reqSecrets || process.env
      });

      // Audit log recording
      try {
        const db = getCachedDb() || readDatabase();
        if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
        db.auditLogs.unshift({
          id: generateAuditLogId('COMM'),
          userId: caller?.id || caller?.email || 'admin',
          userEmail: caller?.email || 'admin',
          action: 'DIRECT_COMMUNICATION_DISPATCHED',
          entityType: 'communications',
          entityId: result.messageId || 'COMM-LOG',
          tenantId: callerTenantId,
          details: JSON.stringify({
            target,
            subject,
            recipientCount: resolvedRecipients.length,
            deliveredCount: result.deliveredCount || 0,
            failedCount: result.failedCount || 0,
            provider: result.provider
          }),
          createdAt: new Date().toISOString()
        } as any);
        writeDatabase(db).catch(() => {});
      } catch {}

      if (!result.sent) {
        return c.json({
          success: false,
          code: result.code || 'COMMUNICATION_DELIVERY_FAILED',
          error: result.error || 'Failed to dispatch direct communication via Resend.',
          unconfigured: result.unconfigured
        }, result.unconfigured ? 422 : 502);
      }

      return c.json({
        success: true,
        provider: result.provider,
        deliveredCount: result.deliveredCount,
        failedCount: result.failedCount,
        messageIds: result.messageIds,
        message: `Direct communication dispatched to ${result.deliveredCount} recipient(s) via Resend.`
      }, 200);
    }
  );

  // GET /communications/recipients - List eligible recipient targets for Admin / SuperAdmin composer
  router.get(
    '/communications/recipients',
    EdgeAuthService.middleware('Staff'),
    async (c) => {
      const caller = (c.get('jwtPayload') as any) || (c.get('user') as any);
      const isSuperAdmin = caller?.role === 'SuperAdmin';
      const callerTenantId = caller?.tenantId || 'default-tenant';

      const merchantsMap = new Map<string, { email: string; name?: string; tenantId?: string }>();
      const customersMap = new Map<string, { email: string; name?: string; tenantId?: string }>();

      const sql = getNeonSql();
      if (sql && isUseNeon()) {
        try {
          if (isSuperAdmin) {
            const mRows = await sql`SELECT DISTINCT email, name, tenant_id FROM users WHERE role = 'MerchantAdmin' AND is_active = TRUE;`;
            for (const r of mRows || []) {
              const em = String(r.email || '').trim().toLowerCase();
              if (isValidEmailAddress(em) && !merchantsMap.has(em)) {
                merchantsMap.set(em, { email: em, name: r.name || undefined, tenantId: r.tenant_id || undefined });
              }
            }
          }
          const cRows = isSuperAdmin
            ? await sql`SELECT DISTINCT email, name, tenant_id FROM users WHERE role = 'Customer' AND is_active = TRUE;`
            : await sql`SELECT DISTINCT email, name, tenant_id FROM users WHERE role = 'Customer' AND is_active = TRUE AND tenant_id = ${callerTenantId};`;
          for (const r of cRows || []) {
            const em = String(r.email || '').trim().toLowerCase();
            if (isValidEmailAddress(em) && !customersMap.has(em)) {
              customersMap.set(em, { email: em, name: r.name || undefined, tenantId: r.tenant_id || undefined });
            }
          }
        } catch (e: any) {
          console.warn('[Communications] SQL recipient preview error:', e?.message);
        }
      }

      const db = getCachedDb() || readDatabase();
      if (db) {
        for (const u of db.users || []) {
          const em = String(u.email || '').trim().toLowerCase();
          if (!isValidEmailAddress(em)) continue;
          if (isSuperAdmin && u.role === 'MerchantAdmin' && !merchantsMap.has(em)) {
            merchantsMap.set(em, { email: em, name: u.name, tenantId: u.tenantId });
          }
          if (u.role === 'Customer' && (isSuperAdmin || !u.tenantId || u.tenantId === callerTenantId) && !customersMap.has(em)) {
            customersMap.set(em, { email: em, name: u.name, tenantId: u.tenantId });
          }
        }
        for (const cust of db.customers || []) {
          const em = String(cust.email || '').trim().toLowerCase();
          if (isValidEmailAddress(em) && (isSuperAdmin || !cust.tenantId || cust.tenantId === callerTenantId) && !customersMap.has(em)) {
            customersMap.set(em, { email: em, name: cust.name, tenantId: cust.tenantId });
          }
        }
      }

      return c.json({
        success: true,
        isSuperAdmin,
        merchants: isSuperAdmin ? Array.from(merchantsMap.values()) : [],
        customers: Array.from(customersMap.values())
      }, 200);
    }
  );

  return router;
}
