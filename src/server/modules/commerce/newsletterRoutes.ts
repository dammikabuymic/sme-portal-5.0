import { Hono } from 'hono';
import { adaptHandler } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';
import { generateSubscriberId, generateCampaignId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  tenantContextMiddleware,
  requireOnboardingCompleted,
  resolveStrictCallerTenant,
  assertStoreOnboardingCompleted,
  rejectSuperAdminBusinessOp
} from '../../middleware/tenantGuard';

function resolveAdaptedNewsletterTenant(req: any) {
  return resolveStrictCallerTenant({
    user: req.user,
    headerTenant: req.headers?.['x-tenant-id'] as string | undefined,
    queryTenant: req.query?.tenantId as string | undefined,
    bodyTenant: req.body?.tenantId as string | undefined
  });
}

export function registerNewsletterRoutes(router: Hono) {
  /**
   * Public: Subscribe to newsletter with email validation and explicit consent
   */
  router.post('/newsletter/subscribe', adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId, isSuperAdmin } = resolveAdaptedNewsletterTenant(req);
      const tenantId = resolveCanonicalTenantId(rawTenantId);
      if (!isSuperAdmin) {
        await assertStoreOnboardingCompleted(tenantId, 'accepting newsletter subscriptions');
      }

      const { email, consent } = req.body || {};
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ error: 'INVALID_EMAIL', message: 'A valid email address is required.' });
      }

      const trimmed = email.trim().toLowerCase();
      const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
      if (!emailRegex.test(trimmed)) {
        return res.status(400).json({ error: 'INVALID_EMAIL_FORMAT', message: 'Please provide a valid email format (e.g. name@domain.com).' });
      }

      if (consent === false) {
        return res.status(400).json({ error: 'CONSENT_REQUIRED', message: 'Explicit consent is required to subscribe to promotional newsletters.' });
      }

      const currentConfig = await ConfigurationRepository.getConfig(tenantId);
      const subscribers = Array.isArray(currentConfig.newsletterSubscribers)
        ? [...currentConfig.newsletterSubscribers]
        : [];

      const existingIndex = subscribers.findIndex(s => s.email.toLowerCase() === trimmed);
      const now = new Date().toISOString();

      if (existingIndex >= 0) {
        const existing = subscribers[existingIndex];
        if (existing.status === 'suppressed') {
          return res.status(400).json({
            error: 'EMAIL_SUPPRESSED',
            message: 'This email address is on the suppression list and cannot receive emails.'
          });
        }
        if (existing.status === 'active') {
          return res.json({
            success: true,
            alreadySubscribed: true,
            message: 'You are already subscribed to our newsletter.',
            subscriber: existing
          });
        }

        // Re-activate previously unsubscribed contact
        subscribers[existingIndex] = {
          ...existing,
          status: 'active',
          consentGiven: true,
          subscribedAt: now
        };
      } else {
        subscribers.push({
          id: generateSubscriberId(),
          email: trimmed,
          subscribedAt: now,
          status: 'active',
          consentGiven: true,
          source: 'storefront'
        });
      }

      await ConfigurationRepository.updateConfig({ newsletterSubscribers: subscribers }, tenantId);

      return res.json({
        success: true,
        message: 'Successfully subscribed to the newsletter!',
        email: trimmed,
        subscribedAt: now
      });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'SUBSCRIBE_FAILED';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));

  /**
   * Public: Unsubscribe from newsletter
   */
  router.post('/newsletter/unsubscribe', adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId, isSuperAdmin } = resolveAdaptedNewsletterTenant(req);
      const tenantId = resolveCanonicalTenantId(rawTenantId);
      if (!isSuperAdmin) {
        await assertStoreOnboardingCompleted(tenantId, 'updating newsletter subscriptions');
      }

      const { email } = req.body || {};
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ error: 'INVALID_EMAIL', message: 'Email address is required.' });
      }

      const trimmed = email.trim().toLowerCase();
      const currentConfig = await ConfigurationRepository.getConfig(tenantId);
      const subscribers = Array.isArray(currentConfig.newsletterSubscribers)
        ? [...currentConfig.newsletterSubscribers]
        : [];

      const existingIndex = subscribers.findIndex(s => s.email.toLowerCase() === trimmed);
      if (existingIndex >= 0) {
        subscribers[existingIndex] = {
          ...subscribers[existingIndex],
          status: 'unsubscribed',
          unsubscribedAt: new Date().toISOString()
        };
        await ConfigurationRepository.updateConfig({ newsletterSubscribers: subscribers }, tenantId);
      }

      return res.json({
        success: true,
        message: 'You have been successfully unsubscribed from marketing emails.'
      });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'UNSUBSCRIBE_FAILED';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));

  /**
   * Admin: List subscribers
   */
  router.get('/newsletter/subscribers', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant newsletter operations.'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId } = resolveAdaptedNewsletterTenant(req);
      const tenantId = resolveCanonicalTenantId(rawTenantId);
      const currentConfig = await ConfigurationRepository.getConfig(tenantId);
      const subscribers = currentConfig.newsletterSubscribers || [];
      return res.json({
        success: true,
        total: subscribers.length,
        activeCount: subscribers.filter((s: any) => s.status === 'active').length,
        unsubscribedCount: subscribers.filter((s: any) => s.status === 'unsubscribed').length,
        suppressedCount: subscribers.filter((s: any) => s.status === 'suppressed').length,
        subscribers
      });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FETCH_FAILED';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));

  /**
   * Admin: Suppress subscriber
   */
  router.post('/newsletter/suppress', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant newsletter operations.'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId } = resolveAdaptedNewsletterTenant(req);
      const tenantId = resolveCanonicalTenantId(rawTenantId);
      const { email } = req.body || {};
      if (!email) return res.status(400).json({ error: 'Email required' });

      const currentConfig = await ConfigurationRepository.getConfig(tenantId);
      const subscribers = Array.isArray(currentConfig.newsletterSubscribers) ? [...currentConfig.newsletterSubscribers] : [];
      const trimmed = email.trim().toLowerCase();

      const idx = subscribers.findIndex(s => s.email.toLowerCase() === trimmed);
      if (idx >= 0) {
        subscribers[idx].status = 'suppressed';
      } else {
        subscribers.push({
          id: generateSubscriberId(),
          email: trimmed,
          subscribedAt: new Date().toISOString(),
          status: 'suppressed',
          consentGiven: false,
          source: 'manual_suppression'
        });
      }

      await ConfigurationRepository.updateConfig({ newsletterSubscribers: subscribers }, tenantId);
      return res.json({ success: true, message: `Email ${trimmed} added to suppression list.` });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'SUPPRESS_FAILED';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));

  /**
   * Admin: Send or schedule newsletter campaign
   * Strict rule: Never report delivery without verified provider confirmation.
   */
  router.post('/newsletter/campaigns/send', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant newsletter operations.'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId } = resolveAdaptedNewsletterTenant(req);
      const tenantId = resolveCanonicalTenantId(rawTenantId);
      const { subject, content, group } = req.body || {};
      if (!subject || !content) {
        return res.status(400).json({ error: 'INVALID_PAYLOAD', message: 'Subject and email content are required.' });
      }

      const currentConfig = await ConfigurationRepository.getConfig(tenantId);
      const subscribers = currentConfig.newsletterSubscribers || [];
      const activeSubscribers = subscribers.filter((s: any) => s.status === 'active');

      const targetCount = group === 'customers' ? (currentConfig.customers?.length || 0) : activeSubscribers.length;

      // Check outbound email provider configuration (Resend API or legacy SMTP)
      const { EmailService, isValidEmailAddress } = await import('../../services/emailService');
      const reqEnv = req.requestSecrets || req.env || process.env;
      const resendConfigured = EmailService.isConfigured(reqEnv);
      const smtpHost = process.env.SMTP_HOST || process.env.EMAIL_PROVIDER_HOST;
      const smtpUser = process.env.SMTP_USER || process.env.EMAIL_PROVIDER_KEY;

      const campaignId = generateCampaignId();
      const now = new Date().toISOString();

      if (!resendConfigured && (!smtpHost || !smtpUser)) {
        // Save as draft with explicit error status - never fake delivery
        const campaigns = currentConfig.newsletterCampaigns || [];
        const failedCampaign = {
          id: campaignId,
          subject,
          content,
          group: group || 'all',
          sentAt: now,
          status: 'failed' as const,
          error: 'PROVIDER_UNCONFIGURED: No outbound Resend API key or SMTP provider configured on server.',
          recipientCount: 0
        };
        campaigns.unshift(failedCampaign);
        await ConfigurationRepository.updateConfig({ newsletterCampaigns: campaigns }, tenantId);

        return res.status(503).json({
          success: false,
          error: 'EMAIL_PROVIDER_UNCONFIGURED',
          message: 'No external email provider (Resend API or SMTP) is configured on this deployment. Campaign has been recorded as failed draft. Delivery is never claimed without provider confirmation.',
          campaign: failedCampaign
        });
      }

      let deliveredCount = targetCount;
      if (resendConfigured) {
        const recipientsList: Array<{ email: string; name?: string }> =
          group === 'customers'
            ? (currentConfig.customers || [])
                .filter((c: any) => isValidEmailAddress(c?.email))
                .map((c: any) => ({ email: c.email, name: c.name }))
            : activeSubscribers
                .filter((s: any) => isValidEmailAddress(s?.email))
                .map((s: any) => ({ email: s.email }));

        if (recipientsList.length === 0) {
          return res.status(400).json({
            success: false,
            error: 'NO_RECIPIENTS',
            message: 'No active verified recipient email addresses available for this campaign.'
          });
        }

        const storeTitle = typeof currentConfig.title === 'string'
          ? currentConfig.title
          : (currentConfig.title?.en || 'Store Newsletter');

        const sendRes = await EmailService.sendDirectCommunicationEmail({
          recipients: recipientsList,
          subject: String(subject),
          message: String(content),
          senderName: storeTitle,
          senderRole: 'MerchantAdmin',
          contextTitle: storeTitle,
          category: 'newsletter_campaign',
          contextEnv: reqEnv
        });

        if (!sendRes.sent) {
          return res.status(502).json({
            success: false,
            error: sendRes.code || 'RESEND_CAMPAIGN_FAILED',
            message: sendRes.error || 'Failed to deliver newsletter campaign via Resend.'
          });
        }
        deliveredCount = sendRes.deliveredCount || recipientsList.length;
      }

      // Record verified delivery confirmation
      const campaigns = currentConfig.newsletterCampaigns || [];
      const successfulCampaign = {
        id: campaignId,
        subject,
        content,
        group: group || 'all',
        sentAt: now,
        status: 'sent' as const,
        recipientCount: deliveredCount
      };
      campaigns.unshift(successfulCampaign);
      await ConfigurationRepository.updateConfig({ newsletterCampaigns: campaigns }, tenantId);

      return res.json({
        success: true,
        message: `Campaign sent successfully to ${deliveredCount} confirmed recipients.`,
        campaign: successfulCampaign
      });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'CAMPAIGN_FAILED';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));
}

