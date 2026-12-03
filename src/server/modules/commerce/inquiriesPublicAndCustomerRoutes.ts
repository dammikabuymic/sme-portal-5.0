import { Hono } from 'hono';
import { getCachedDb, readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { EdgeAuthService } from '../../../services/authService';
import { ContactInquiry } from '../../../types';
import { generateInquiryId, generateRawUuid, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  tenantContextMiddleware,
  requireOnboardingCompleted,
  rejectSuperAdminBusinessOp,
  TenantContext
} from '../../middleware/tenantGuard';
import {
  VALID_INQUIRY_PRIORITIES,
  VALID_INQUIRY_REQUEST_TYPES,
  isCustomerOwner,
  isValidEmail,
  mapRowToInquiry,
  persistInquiryInsert,
  sanitizeInquiryForCustomer,
  selectInquiriesByTenant
} from './inquiriesRepositoryHelpers';
import { registerPublicInquiryRoutes } from './inquiriesPublicRoutes';

export function registerPublicAndCustomerInquiryRoutes(router: Hono<any>): void {
  registerPublicInquiryRoutes(router);

  // GET /api/customer/inquiries - Authenticated customer views ONLY their own inquiries/support requests for this tenant
  router.get(
    '/customer/inquiries',
    EdgeAuthService.middleware('Customer'),
    rejectSuperAdminBusinessOp('SuperAdmin cannot perform customer inquiry operations.'),
    requireOnboardingCompleted(),
    tenantContextMiddleware,
    async (c) => {
      try {
        const caller = (c as any).get('jwtPayload') || (c as any).get('user');
        const tenant = c.get('tenant') as TenantContext;
        const tenantId = resolveCanonicalTenantId(tenant.id);
        const statusFilter = c.req.query('status');
        const requestTypeFilter = c.req.query('requestType');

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

        let inquiries: ContactInquiry[] = [];
        if (useNeon && neonSql) {
          try {
            inquiries = await selectInquiriesByTenant(neonSql, tenantId);
          } catch (e: any) {
            if (isProd) {
              return c.json({ success: false, error: 'DURABLE_READ_FAILED', message: `Failed to query customer inquiries: ${e.message}` }, 500);
            }
          }
        }

        if (!inquiries.length && !isProd) {
          const db = getCachedDb() || readDatabase();
          const memInquiries = Array.isArray(db.inquiries) ? [...db.inquiries] : [];
          inquiries = memInquiries
            .filter((i: any) => resolveCanonicalTenantId(i.tenantId || i.tenant_id) === tenantId)
            .map(mapRowToInquiry);
        }

        inquiries = inquiries
          .filter((inq) => isCustomerOwner(inq, caller))
          .map(sanitizeInquiryForCustomer);

        if (statusFilter && statusFilter !== 'all') {
          inquiries = inquiries.filter((i) => i.status === statusFilter);
        }
        if (requestTypeFilter && requestTypeFilter !== 'all') {
          inquiries = inquiries.filter((i) => (i.requestType || 'inquiry') === requestTypeFilter);
        }

        return c.json({
          success: true,
          count: inquiries.length,
          inquiries
        }, 200);
      } catch (err: any) {
        return c.json({
          success: false,
          code: err.code || 'FETCH_CUSTOMER_INQUIRIES_FAILED',
          error: err.code || 'FETCH_CUSTOMER_INQUIRIES_FAILED',
          message: err.message
        }, err.statusCode || err.status || 500);
      }
    }
  );

  // POST /api/customer/inquiries - Authenticated customer creates inquiry or support request
  router.post(
    '/customer/inquiries',
    EdgeAuthService.middleware('Customer'),
    rejectSuperAdminBusinessOp('SuperAdmin cannot perform customer inquiry operations.'),
    requireOnboardingCompleted(),
    tenantContextMiddleware,
    async (c) => {
      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'INVALID_JSON', message: 'Malformed JSON payload.' }, 400);
      }

      const caller = (c as any).get('jwtPayload') || (c as any).get('user');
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
      const requestType = VALID_INQUIRY_REQUEST_TYPES.has(String(body.requestType || 'support').toLowerCase())
        ? String(body.requestType || 'support').toLowerCase()
        : 'support';
      const category = String(body.category || (requestType === 'support' ? 'order' : 'general'))
        .trim()
        .toLowerCase()
        .slice(0, 64);
      const priority = VALID_INQUIRY_PRIORITIES.has(String(body.priority || '').toLowerCase())
        ? String(body.priority).toLowerCase()
        : 'normal';
      const orderId = body.orderId ? String(body.orderId).trim().slice(0, 100) : undefined;
      const callerEmail = String(caller?.email || '').toLowerCase().trim();
      const callerName = String(body.name || caller?.name || callerEmail.split('@')[0] || 'Customer').trim();
      const phone = body.phone ? String(body.phone).trim() : undefined;

      if (!subject) {
        return c.json({ success: false, error: 'VALIDATION_FAILED', message: 'Subject is required.' }, 400);
      }
      if (!message) {
        return c.json({ success: false, error: 'VALIDATION_FAILED', message: 'Message cannot be empty.' }, 400);
      }
      if (!isValidEmail(callerEmail)) {
        return c.json({ success: false, error: 'INVALID_EMAIL_FORMAT', message: 'Authenticated customer email is invalid.' }, 400);
      }

      if (orderId) {
        const dbSnapshot = getCachedDb() || readDatabase();
        const matchingOrder = (dbSnapshot.orders || []).find((o: any) => o.id === orderId);
        if (matchingOrder) {
          const orderTenant = matchingOrder.tenantId ? resolveCanonicalTenantId(matchingOrder.tenantId) : tenantId;
          if (orderTenant !== tenantId) {
            return c.json({
              success: false,
              code: 'CROSS_TENANT_FORBIDDEN',
              error: 'CROSS_TENANT_FORBIDDEN',
              message: 'Referenced order does not belong to this store.'
            }, 403);
          }
          const matchesOwner =
            (caller?.id && matchingOrder.userId === caller.id) ||
            (matchingOrder.customerEmail && matchingOrder.customerEmail.toLowerCase().trim() === callerEmail);
          if (!matchesOwner && caller?.role === 'Customer') {
            return c.json({
              success: false,
              code: 'ORDER_OWNERSHIP_FORBIDDEN',
              error: 'ORDER_OWNERSHIP_FORBIDDEN',
              message: 'You may only attach your own orders to support requests.'
            }, 403);
          }
        }
      }

      const now = new Date().toISOString();
      const newInquiry: ContactInquiry = {
        id: generateInquiryId(),
        name: callerName,
        email: callerEmail,
        phone,
        subject,
        message,
        status: 'unread',
        requestType,
        category,
        priority,
        orderId,
        userId: caller?.id ? String(caller.id) : undefined,
        channel: 'portal',
        isEmailDelivered: false,
        messages: [
          {
            id: `MSG-${generateRawUuid().slice(0, 8).toUpperCase()}`,
            senderRole: 'Customer',
            senderName: callerName,
            senderEmail: callerEmail,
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
            success: false,
            error: 'DATABASE_UNAVAILABLE',
            message: 'Authoritative database connection is unavailable in production.'
          }, 503);
        }

        if (useNeon && neonSql) {
          await persistInquiryInsert(neonSql, newInquiry);
        }

        const db = getCachedDb() || readDatabase();
        if (!Array.isArray(db.inquiries)) db.inquiries = [];
        db.inquiries.unshift(newInquiry);
        await writeDatabase(db);

        return c.json({
          success: true,
          message: 'Your support request has been submitted to the store team.',
          inquiry: sanitizeInquiryForCustomer(newInquiry)
        }, 201);
      } catch (err: any) {
        return c.json({
          success: false,
          error: 'CUSTOMER_INQUIRY_CREATE_FAILED',
          message: err.message
        }, err.statusCode || err.status || 500);
      }
    }
  );
}
