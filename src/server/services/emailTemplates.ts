export function escapeHtml(input: unknown): string {
  const s = String(input ?? '');
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPasswordResetEmailContent(params: {
  recipientName?: string;
  code: string;
  portalType: 'customer' | 'admin' | 'superadmin';
}): { portalLabel: string; subject: string; html: string; text: string } {
  const portalLabel =
    params.portalType === 'superadmin'
      ? 'Super Admin System Console'
      : params.portalType === 'admin'
      ? 'Merchant Admin & Staff Console'
      : 'Customer Account Portal';

  const safeName = escapeHtml(params.recipientName || 'Account Holder');
  const safeCode = escapeHtml(params.code);
  const safePortal = escapeHtml(portalLabel);

  const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#059669;margin-bottom:8px;">
            ${safePortal}
          </div>
          <h1 style="margin:0 0 12px;font-size:20px;font-weight:800;color:#0f172a;">Password Reset Verification Code</h1>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
            Hello ${safeName},<br/>Use the one-time 6-digit security code below to verify your identity and set a new personal password.
          </p>
          <div style="background:#f1f5f9;border:1px dashed #94a3b8;border-radius:12px;padding:18px;text-align:center;margin:20px 0;">
            <span style="font-family:'SFMono-Regular',Consolas,monospace;font-size:30px;font-weight:800;letter-spacing:0.25em;color:#0f172a;">${safeCode}</span>
          </div>
          <p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#475569;">
            <strong>Expires in 10 minutes.</strong> Never share this code with anyone.
          </p>
          <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
            If you did not request a password reset, please ignore this email or contact your system administrator immediately.
          </p>
        </div>
      </div>
    `.trim();

  const text = [
    `${portalLabel} - Password Reset Verification Code`,
    '',
    `Hello ${params.recipientName || 'Account Holder'},`,
    '',
    `Your 6-digit password reset verification code is: ${params.code}`,
    '',
    'This code expires in 10 minutes. Never share this code with anyone.',
    'If you did not request this reset, you can safely ignore this email.'
  ].join('\n');

  return {
    portalLabel,
    subject: `Your Password Reset Code (${params.code}) — ${portalLabel}`,
    html,
    text
  };
}

export function buildInquiryReplyEmailContent(params: {
  customerName?: string;
  storeName?: string;
  ticketId: string;
  subject?: string;
  replyMessage: string;
  repliedBy?: string;
}): { storeTitle: string; subject: string; html: string; text: string } {
  const storeTitle = params.storeName || 'Store Support';
  const safeStore = escapeHtml(storeTitle);
  const safeName = escapeHtml(params.customerName || 'Customer');
  const safeTicketId = escapeHtml(params.ticketId);
  const safeSubject = escapeHtml(params.subject || 'Customer Inquiry');
  const safeReply = escapeHtml(params.replyMessage).replace(/\n/g, '<br/>');
  const safeRepliedBy = escapeHtml(params.repliedBy || 'Store Support Team');

  const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#059669;margin-bottom:6px;">
            ${safeStore} · Ticket #${safeTicketId}
          </div>
          <h2 style="margin:0 0 12px;font-size:18px;font-weight:800;color:#0f172a;">Re: ${safeSubject}</h2>
          <p style="margin:0 0 14px;font-size:14px;color:#334155;">Hello ${safeName},</p>
          <div style="background:#f8fafc;border-left:4px solid #059669;border-radius:8px;padding:14px 16px;font-size:14px;line-height:1.6;color:#1e293b;margin-bottom:18px;">
            ${safeReply}
          </div>
          <p style="margin:0;font-size:12px;color:#64748b;">
            Responded by <strong>${safeRepliedBy}</strong>. You can also view the full conversation inside your Customer Portal.
          </p>
        </div>
      </div>
    `.trim();

  const text = [
    `${storeTitle} - Ticket #${params.ticketId}`,
    `Re: ${params.subject || 'Customer Inquiry'}`,
    '',
    `Hello ${params.customerName || 'Customer'},`,
    '',
    params.replyMessage,
    '',
    `Responded by: ${params.repliedBy || 'Store Support Team'}`
  ].join('\n');

  return {
    storeTitle,
    subject: `Re: [Ticket #${params.ticketId}] ${params.subject || 'Customer Inquiry'} — ${storeTitle}`,
    html,
    text
  };
}

export function buildSupportTicketReplyEmailContent(params: {
  adminName?: string;
  tenantName?: string;
  ticketId: string;
  subject: string;
  replyMessage: string;
  repliedBy?: string;
  status?: string;
}): { subject: string; html: string; text: string } {
  const safeName = escapeHtml(params.adminName || 'Store Administrator');
  const safeTenant = escapeHtml(params.tenantName || 'Merchant Store');
  const safeTicketId = escapeHtml(params.ticketId);
  const safeSubject = escapeHtml(params.subject);
  const safeReply = escapeHtml(params.replyMessage).replace(/\n/g, '<br/>');
  const safeStatus = escapeHtml(params.status || 'awaiting_merchant');
  const safeRepliedBy = escapeHtml(params.repliedBy || 'Platform Super Admin');

  const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#4f46e5;margin-bottom:6px;">
            Platform Support Desk · ${safeTenant} · #${safeTicketId}
          </div>
          <h2 style="margin:0 0 12px;font-size:18px;font-weight:800;color:#0f172a;">${safeSubject}</h2>
          <p style="margin:0 0 12px;font-size:14px;color:#334155;">Hello ${safeName},</p>
          <div style="background:#eef2ff;border-left:4px solid #4f46e5;border-radius:8px;padding:14px 16px;font-size:14px;line-height:1.6;color:#1e1b4b;margin-bottom:16px;">
            ${safeReply}
          </div>
          <p style="margin:0;font-size:12px;color:#64748b;">
            Status: <strong>${safeStatus}</strong> · Responded by <strong>${safeRepliedBy}</strong>
          </p>
        </div>
      </div>
    `.trim();

  const text = [
    `Platform Support Desk (${params.tenantName || 'Merchant Store'}) - Ticket #${params.ticketId}`,
    `Subject: ${params.subject}`,
    `Status: ${params.status || 'awaiting_merchant'}`,
    '',
    `Hello ${params.adminName || 'Store Administrator'},`,
    '',
    params.replyMessage,
    '',
    `Responded by: ${params.repliedBy || 'Platform Super Admin'}`
  ].join('\n');

  return {
    subject: `[Platform Support #${params.ticketId}] ${params.subject}`,
    html,
    text
  };
}

export function buildUpgradeDecisionEmailContent(params: {
  adminName?: string;
  tenantName?: string;
  requestId: string;
  decision: 'approved' | 'rejected';
  planType?: string;
  reviewNote?: string;
}): { subject: string; html: string; text: string } {
  const isApproved = params.decision === 'approved';
  const safeName = escapeHtml(params.adminName || 'Store Administrator');
  const safeTenant = escapeHtml(params.tenantName || 'Merchant Store');
  const safePlan = escapeHtml((params.planType || 'upgraded').toUpperCase());
  const safeNote = escapeHtml(params.reviewNote || (isApproved ? 'Your upgraded tier and quotas are now active.' : 'Please contact platform support for details.'));
  const accent = isApproved ? '#059669' : '#dc2626';

  const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${accent};margin-bottom:6px;">
            ${safeTenant} · Upgrade Request ${escapeHtml(params.requestId)}
          </div>
          <h2 style="margin:0 0 12px;font-size:18px;font-weight:800;color:#0f172a;">
            Upgrade Request ${isApproved ? 'Approved' : 'Declined'} (${safePlan})
          </h2>
          <p style="margin:0 0 14px;font-size:14px;color:#334155;">Hello ${safeName},</p>
          <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">${safeNote}</p>
        </div>
      </div>
    `.trim();

  const text = [
    `Upgrade Request ${params.requestId} - ${isApproved ? 'Approved' : 'Declined'} (${params.planType || 'plan'})`,
    '',
    `Hello ${params.adminName || 'Store Administrator'},`,
    '',
    params.reviewNote || (isApproved ? 'Your upgraded tier and quotas are now active.' : 'Please contact platform support for details.')
  ].join('\n');

  return {
    subject: `Upgrade Request ${isApproved ? 'Approved' : 'Declined'}: ${params.requestId}`,
    html,
    text
  };
}

export function buildDirectCommunicationEmailContent(params: {
  recipientName?: string;
  subject: string;
  message: string;
  senderName: string;
  headerTitle: string;
  roleBadge: string;
  accent: string;
}): { html: string; text: string } {
  const safeHeader = escapeHtml(params.headerTitle);
  const safeRole = escapeHtml(params.roleBadge);
  const safeSender = escapeHtml(params.senderName);
  const safeSubject = escapeHtml(params.subject);
  const safeMessageHtml = escapeHtml(params.message).replace(/\n/g, '<br/>');
  const safeRecipientName = escapeHtml(params.recipientName || 'Valued Member');

  const html = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${params.accent};margin-bottom:6px;">
              ${safeHeader} · ${safeRole}
            </div>
            <h2 style="margin:0 0 14px;font-size:18px;font-weight:800;color:#0f172a;">${safeSubject}</h2>
            <p style="margin:0 0 14px;font-size:14px;color:#334155;">Hello ${safeRecipientName},</p>
            <div style="background:#f8fafc;border-left:4px solid ${params.accent};border-radius:8px;padding:16px;font-size:14px;line-height:1.65;color:#1e293b;margin-bottom:18px;">
              ${safeMessageHtml}
            </div>
            <p style="margin:0;font-size:12px;color:#64748b;">
              Sent by <strong>${safeSender}</strong> (${safeRole}) via ${safeHeader}.
            </p>
          </div>
        </div>
      `.trim();

  const text = [
    `${params.headerTitle} (${params.roleBadge})`,
    `Subject: ${params.subject}`,
    '',
    `Hello ${params.recipientName || 'Valued Member'},`,
    '',
    params.message,
    '',
    `Sent by: ${params.senderName}`
  ].join('\n');

  return { html, text };
}
