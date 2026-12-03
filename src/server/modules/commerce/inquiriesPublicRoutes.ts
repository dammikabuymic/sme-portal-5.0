import { Hono } from 'hono';
import { getCachedDb, readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { ContactInquiry } from '../../../types';
import { generateInquiryId, generateRawUuid, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  resolveTenantOnboardingState,
  resolveStrictCallerTenant,
  rejectSuperAdminBusinessOp,
  optionalAuthIdentityMiddleware
} from '../../middleware/tenantGuard';
import {
  VALID_INQUIRY_PRIORITIES,
  VALID_INQUIRY_REQUEST_TYPES,
  isValidEmail,
  notifyMerchantAdminOnInquiryEvent,
  persistInquiryInsert,
  sanitizeInquiryForCustomer
} from './inquiriesRepositoryHelpers';

export function registerPublicInquiryRoutes(router: Hono<any>): void {
  // POST /api/inquiries - Public inquiry submission with fail-closed store readiness and validation
  router.post(
    '/inquiries',
    optionalAuthIdentityMiddleware,
    rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant or customer inquiry operations.'),
    async (c) => {
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
      }

      let resolvedTenantId: string;
      const caller = (typeof c.get === 'function') ? ((c as any).get('jwtPayload') || (c as any).get('user')) : undefined;
      try {
        const resolved = resolveStrictCallerTenant({
          user: caller,
          headerTenant: c.req.header('x-tenant-id'),
          queryTenant: c.req.query('tenantId'),
          bodyTenant: body?.tenantId
        });
        resolvedTenantId = resolveCanonicalTenantId(resolved.tenantId);

        const onboardingResolution = await resolveTenantOnboardingState(resolvedTenantId);
        if (onboardingResolution.unavailable) {
          return c.json({
            success: false,
            code: 'ONBOARDING_STATUS_UNAVAILABLE',
            error: 'ONBOARDING_STATUS_UNAVAILABLE',
            reason: onboardingResolution.reason,
            message: onboardingResolution.message
          }, 503);
        }
        if (!onboardingResolution.completed) {
          return c.json({
            success: false,
            code: 'STORE_SETUP_REQUIRED',
            error: 'STORE_SETUP_REQUIRED: Store setup must be completed before accepting customer inquiries.',
            reason: onboardingResolution.reason,
            onboardingStatus: onboardingResolution.status
          }, 403);
        }
      } catch (err: any) {
        const status = err.statusCode || err.status || 403;
        const code = err.code || 'STORE_SETUP_REQUIRED';
        return c.json({ success: false, code, error: code, message: err.message }, status);
      }

      const name = String(body.name || '').trim();
      const rawEmail = String(body.email || '').trim();
      const phone = body.phone ? String(body.phone).trim() : undefined;
      const subject = String(body.subject || '').trim();
      const message = String(body.message || '').trim();
      const requestType = VALID_INQUIRY_REQUEST_TYPES.has(String(body.requestType || '').toLowerCase())
        ? String(body.requestType).toLowerCase()
        : 'inquiry';
      const category = String(body.category || 'general').trim().toLowerCase().slice(0, 64) || 'general';
      const priority = VALID_INQUIRY_PRIORITIES.has(String(body.priority || '').toLowerCase())
        ? String(body.priority).toLowerCase()
        : 'normal';
      const orderId = body.orderId ? String(body.orderId).trim().slice(0, 100) : undefined;
      const tenantId = resolvedTenantId;

      if (!name) {
        return c.json({ error: 'VALIDATION_FAILED', message: 'Name is required to submit an inquiry.' }, 400);
      }

      if (!isValidEmail(rawEmail)) {
        return c.json({
          error: 'INVALID_EMAIL_FORMAT',
          message: 'Please provide a valid email address (e.g. name@domain.com).'
        }, 400);
      }

      if (!message) {
        return c.json({ error: 'VALIDATION_FAILED', message: 'Inquiry message cannot be empty.' }, 400);
      }

      const normalizedEmail = rawEmail.toLowerCase();
      const inquiryId = generateInquiryId();
      const now = new Date().toISOString();

      const newInquiry: ContactInquiry = {
        id: inquiryId,
        name,
        email: normalizedEmail,
        phone,
        subject: subject || 'General Customer Inquiry',
        message,
        status: 'unread',
        requestType,
        category,
        priority,
        orderId,
        userId: caller?.role === 'Customer' && caller?.id ? String(caller.id) : undefined,
        channel: body.channel ? String(body.channel).trim() : 'portal',
        isEmailDelivered: false,
        messages: [
          {
            id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
            senderRole: 'Customer',
            senderName: name,
            senderEmail: normalizedEmail,
            message,
            createdAt: now
          }
        ],
        tenantId,
        createdAt: now,
        updatedAt: now
      };

      try {
        const isProd = isProductionEnvironment();
        const useNeon = isUseNeon();
        const neonSql = getNeonSql();

        if (isProd && (!useNeon || !neonSql)) {
          return c.json({
            error: 'DATABASE_UNAVAILABLE',
            message: 'Authoritative database connection is unavailable in production. Inquiry could not be persisted.'
          }, 503);
        }

        if (useNeon && neonSql) {
          try {
            await persistInquiryInsert(neonSql, newInquiry);
          } catch (dbErr: any) {
            console.error('[Inquiries] Durable relational insert failed:', dbErr.message);
            return c.json({
              error: 'DURABLE_PERSISTENCE_FAILED',
              message: `Durable database persistence failed: ${dbErr.message}`
            }, 500);
          }
        }

        const db = getCachedDb() || readDatabase();
        if (!Array.isArray(db.inquiries)) {
          db.inquiries = [];
        }
        db.inquiries.unshift(newInquiry);
        await writeDatabase(db);

        const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
        await notifyMerchantAdminOnInquiryEvent({
          db,
          reqSecrets,
          contextEnv: reqSecrets || process.env,
          replyToEmail: normalizedEmail,
          inquiryId: newInquiry.id,
          subject: newInquiry.subject,
          customerName: name,
          customerEmail: normalizedEmail,
          phone,
          orderId,
          bodyText: message,
          isFollowUp: false
        });

        return c.json({
          success: true,
          message: 'Your inquiry has been submitted successfully. Our communications desk will review it shortly.',
          inquiryId: newInquiry.id,
          inquiry: sanitizeInquiryForCustomer(newInquiry)
        }, 201);
      } catch (err: any) {
        console.error('[Inquiries] Submission failed:', err);
        return c.json({ error: 'INQUIRY_SUBMISSION_FAILED', message: err.message }, 500);
      }
    }
  );
}
