import { isProductionEnvironment } from '../core/environment';
import { logSanitizedEvent } from '../kernel';
import {
  escapeHtml,
  buildPasswordResetEmailContent,
  buildInquiryReplyEmailContent,
  buildSupportTicketReplyEmailContent,
  buildUpgradeDecisionEmailContent,
  buildDirectCommunicationEmailContent
} from './emailTemplates';
import {
  isValidEmailAddress,
  readResendConfig,
  sanitizeEmailTagValue,
  formatEmailFromHeader
} from './emailConfigHelper';
export { escapeHtml, isValidEmailAddress };

export interface EmailProviderStatus {
  configured: boolean;
  provider: 'resend' | 'none';
  fromEmail: string;
  replyToConfigured: boolean;
  hasCustomVerifiedSender: boolean;
}

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  fromName?: string;
  tags?: Array<{ name: string; value: string }>;
  contextEnv?: any;
}

export interface SendEmailResult {
  sent: boolean;
  provider: 'resend' | 'none';
  messageId?: string;
  messageIds?: string[];
  error?: string;
  code?: string;
  unconfigured?: boolean;
  deliveredCount?: number;
  failedCount?: number;
  failures?: Array<{ email: string; error: string }>;
}

type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

let customEmailFetch: FetchLike | null = null;

/**
 * Allows automated tests to intercept outbound Resend HTTP calls deterministically.
 */
export function setEmailFetchForTest(fetchImpl: FetchLike | null): void {
  customEmailFetch = fetchImpl;
}



export const EmailService = {
  isConfigured(contextEnv?: any): boolean {
    return readResendConfig(contextEnv).isConfigured;
  },

  getProviderStatus(contextEnv?: any): EmailProviderStatus {
    const cfg = readResendConfig(contextEnv);
    return {
      configured: cfg.isConfigured,
      provider: cfg.isConfigured ? 'resend' : 'none',
      fromEmail: cfg.isConfigured ? cfg.fromEmail : 'Not configured',
      replyToConfigured: Boolean(cfg.replyTo && isValidEmailAddress(cfg.replyTo)),
      hasCustomVerifiedSender: cfg.isConfigured && cfg.hasCustomSender
    };
  },

  async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    const cfg = readResendConfig(input.contextEnv);
    if (!cfg.isConfigured) {
      return {
        sent: false,
        provider: 'none',
        unconfigured: true,
        code: 'EMAIL_PROVIDER_UNCONFIGURED',
        error: 'Resend API key is not configured on this server (RESEND_API_KEY missing).'
      };
    }

    const recipients = (Array.isArray(input.to) ? input.to : [input.to])
      .map((r) => String(r || '').trim().toLowerCase())
      .filter((r) => isValidEmailAddress(r));

    if (recipients.length === 0) {
      return {
        sent: false,
        provider: 'resend',
        code: 'INVALID_RECIPIENT',
        error: 'No valid recipient email address provided.'
      };
    }

    const cleanSubject = String(input.subject || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
    if (!cleanSubject) {
      return {
        sent: false,
        provider: 'resend',
        code: 'INVALID_SUBJECT',
        error: 'Email subject cannot be empty.'
      };
    }

    const fromHeader = formatEmailFromHeader(cfg.fromEmail, input.fromName);
    const replyToHeader =
      input.replyTo && isValidEmailAddress(input.replyTo)
        ? input.replyTo.trim()
        : (cfg.replyTo && isValidEmailAddress(cfg.replyTo) ? cfg.replyTo : undefined);

    const fetchFn = customEmailFetch || (typeof fetch === 'function' ? fetch : null);
    if (!fetchFn) {
      return {
        sent: false,
        provider: 'resend',
        code: 'FETCH_UNAVAILABLE',
        error: 'Runtime HTTP fetch client is unavailable for Resend delivery.'
      };
    }

    const payload: Record<string, any> = {
      from: fromHeader,
      to: recipients,
      subject: cleanSubject,
      html: input.html,
      text: input.text
    };
    if (replyToHeader) {
      payload.reply_to = replyToHeader;
    }
    if (Array.isArray(input.tags) && input.tags.length > 0) {
      payload.tags = input.tags.slice(0, 5).map((t) => ({
        name: sanitizeEmailTagValue(t.name),
        value: sanitizeEmailTagValue(t.value)
      }));
    }

    try {
      const response = await fetchFn('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const respJson: any = await response.json().catch(() => ({}));
      if (!response.ok || !respJson?.id) {
        const providerMsg = respJson?.message || respJson?.error?.message || respJson?.name || `HTTP ${response.status}`;
        logSanitizedEvent('warn', 'resend_delivery_failed', `Resend API rejected email delivery (${response.status})`, {
          status: response.status,
          providerMsg
        });
        return {
          sent: false,
          provider: 'resend',
          code: 'RESEND_API_ERROR',
          error: `Resend rejected email delivery: ${providerMsg}`
        };
      }

      logSanitizedEvent('info', 'resend_email_sent', 'Transactional email dispatched via Resend', {
        messageId: String(respJson.id),
        recipientCount: recipients.length
      });

      return {
        sent: true,
        provider: 'resend',
        messageId: String(respJson.id),
        messageIds: [String(respJson.id)],
        deliveredCount: recipients.length,
        failedCount: 0
      };
    } catch (err: any) {
      const isProd = isProductionEnvironment(input.contextEnv);
      logSanitizedEvent('warn', 'resend_network_error', `Resend delivery request failed: ${err?.message || 'Network error'}`);
      return {
        sent: false,
        provider: 'resend',
        code: 'RESEND_NETWORK_ERROR',
        error: isProd ? 'Unable to reach Resend email service.' : (err?.message || 'Resend network error')
      };
    }
  },

  async sendPasswordResetEmail(params: {
    to: string;
    recipientName?: string;
    code: string;
    portalType: 'customer' | 'admin' | 'superadmin';
    contextEnv?: any;
  }): Promise<SendEmailResult> {
    const { subject, html, text } = buildPasswordResetEmailContent(params);
    return this.sendEmail({
      to: params.to,
      subject,
      html,
      text,
      tags: [
        { name: 'type', value: 'password_reset' },
        { name: 'portal', value: params.portalType }
      ],
      contextEnv: params.contextEnv
    });
  },

  async sendInquiryReplyEmail(params: {
    to: string;
    customerName?: string;
    storeName?: string;
    ticketId: string;
    subject?: string;
    replyMessage: string;
    repliedBy?: string;
    contextEnv?: any;
  }): Promise<SendEmailResult> {
    const { storeTitle, subject, html, text } = buildInquiryReplyEmailContent(params);
    return this.sendEmail({
      to: params.to,
      subject,
      html,
      text,
      fromName: storeTitle,
      tags: [{ name: 'type', value: 'inquiry_reply' }],
      contextEnv: params.contextEnv
    });
  },

  async sendSupportTicketReplyEmail(params: {
    to: string;
    adminName?: string;
    tenantName?: string;
    ticketId: string;
    subject: string;
    replyMessage: string;
    repliedBy?: string;
    status?: string;
    contextEnv?: any;
  }): Promise<SendEmailResult> {
    const { subject, html, text } = buildSupportTicketReplyEmailContent(params);
    return this.sendEmail({
      to: params.to,
      subject,
      html,
      text,
      fromName: 'Platform Support',
      tags: [{ name: 'type', value: 'admin_support_reply' }],
      contextEnv: params.contextEnv
    });
  },

  async sendUpgradeDecisionEmail(params: {
    to: string;
    adminName?: string;
    tenantName?: string;
    requestId: string;
    decision: 'approved' | 'rejected';
    planType?: string;
    reviewNote?: string;
    contextEnv?: any;
  }): Promise<SendEmailResult> {
    const { subject, html, text } = buildUpgradeDecisionEmailContent(params);
    return this.sendEmail({
      to: params.to,
      subject,
      html,
      text,
      fromName: 'Platform Licensing',
      tags: [{ name: 'type', value: 'upgrade_decision' }],
      contextEnv: params.contextEnv
    });
  },

  /**
   * Sends direct communication individually to each valid recipient so email addresses remain private.
   */
  async sendDirectCommunicationEmail(params: {
    recipients: Array<{ email: string; name?: string }>;
    subject: string;
    message: string;
    senderName: string;
    senderRole: 'SuperAdmin' | 'MerchantAdmin' | 'Staff';
    contextTitle?: string;
    replyTo?: string;
    category?: string;
    contextEnv?: any;
  }): Promise<SendEmailResult> {
    if (!this.isConfigured(params.contextEnv)) {
      return {
        sent: false,
        provider: 'none',
        unconfigured: true,
        code: 'EMAIL_PROVIDER_UNCONFIGURED',
        error: 'Resend API key is not configured on this server (RESEND_API_KEY missing).'
      };
    }

    const uniqueMap = new Map<string, { email: string; name?: string }>();
    for (const r of params.recipients || []) {
      const em = String(r?.email || '').trim().toLowerCase();
      if (isValidEmailAddress(em) && !uniqueMap.has(em)) {
        uniqueMap.set(em, { email: em, name: r?.name });
      }
    }

    const targets = Array.from(uniqueMap.values());
    if (targets.length === 0) {
      return {
        sent: false,
        provider: 'resend',
        code: 'NO_VALID_RECIPIENTS',
        error: 'At least one valid recipient email address is required.'
      };
    }

    const isSuperAdmin = params.senderRole === 'SuperAdmin';
    const accent = isSuperAdmin ? '#4f46e5' : '#059669';
    const roleBadge = isSuperAdmin ? 'Platform Super Admin' : (params.senderRole === 'MerchantAdmin' ? 'Store Administrator' : 'Store Team');
    const headerTitle = params.contextTitle || (isSuperAdmin ? 'Platform Operations' : 'Store Communications');

    const messageIds: string[] = [];
    const failures: Array<{ email: string; error: string }> = [];

    for (const recipient of targets) {
      const { html, text } = buildDirectCommunicationEmailContent({
        recipientName: recipient.name,
        subject: params.subject,
        message: params.message,
        senderName: params.senderName,
        headerTitle,
        roleBadge,
        accent
      });

      const single = await this.sendEmail({
        to: recipient.email,
        subject: params.subject,
        html,
        text,
        replyTo: params.replyTo,
        fromName: headerTitle,
        tags: [
          { name: 'type', value: isSuperAdmin ? 'superadmin_comm' : 'admin_comm' },
          ...(params.category ? [{ name: 'category', value: params.category }] : [])
        ],
        contextEnv: params.contextEnv
      });

      if (single.sent && single.messageId) {
        messageIds.push(single.messageId);
      } else {
        failures.push({ email: recipient.email, error: single.error || 'Delivery failed' });
      }
    }

    return {
      sent: messageIds.length > 0,
      provider: 'resend',
      messageId: messageIds[0],
      messageIds,
      deliveredCount: messageIds.length,
      failedCount: failures.length,
      failures: failures.length > 0 ? failures : undefined,
      error: messageIds.length === 0 ? (failures[0]?.error || 'Failed to deliver email via Resend.') : undefined
    };
  }
};
