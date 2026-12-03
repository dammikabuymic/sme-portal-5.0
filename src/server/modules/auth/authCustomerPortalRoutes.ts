import { Hono } from 'hono';
import { adaptHandler, getNeonSql, readDatabase } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { mapRowToOrderEntity } from '../../database/repositories/orderMapper';
import { CustomerRepository } from '../../database/repositories/customerRepository';
import {
  validateCustomerName,
  validateCustomerPhone
} from '../../utils/dataValidation';
import { isProductionEnvironment } from '../../core/environment';
import {
  rejectSuperAdminBusinessOp,
  resolveStrictCallerTenant,
  resolveTenantOnboardingState
} from '../../middleware/tenantGuard';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';

export function registerAuthCustomerPortalRoutes(router: Hono): void {
  router.get(
    '/customer/orders',
    EdgeAuthService.middleware('Customer'),
    rejectSuperAdminBusinessOp('SuperAdmin cannot access customer order history.'),
    adaptHandler(async (req, res) => {
    try {
      const user = req.user;
      if (!user) {
        return res.status(401).json({ success: false, error: 'Unauthorized.' });
      }

      let canonicalTenantId: string;
      try {
        const resolved = resolveStrictCallerTenant({
          user,
          headerTenant: req.headers?.['x-tenant-id'],
          queryTenant: req.query?.tenantId
        });
        canonicalTenantId = resolveCanonicalTenantId(resolved.tenantId);
      } catch (err: any) {
        const status = err.statusCode || err.status || 403;
        const code = err.code || 'CROSS_TENANT_FORBIDDEN';
        return res.status(status).json({ success: false, code, error: code, message: err.message });
      }

      const onboardingResolution = await resolveTenantOnboardingState(canonicalTenantId);
      if (onboardingResolution.unavailable) {
        return res.status(503).json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          reason: onboardingResolution.reason,
          message: onboardingResolution.message
        });
      }
      if (!onboardingResolution.completed) {
        return res.status(403).json({
          success: false,
          code: 'STORE_SETUP_REQUIRED',
          error: 'STORE_SETUP_REQUIRED',
          reason: onboardingResolution.reason,
          onboardingStatus: onboardingResolution.status,
          message: 'Store setup must be completed before accessing customer orders.'
        });
      }

      const sql = getNeonSql();
      const customerEmail = user.email.toLowerCase().trim();
      const isProd = isProductionEnvironment();

      if (isProd && !sql) {
        return res.status(503).json({ success: false, error: 'DATABASE_UNAVAILABLE', message: 'Authoritative database connection is unavailable in production.' });
      }

      if (sql) {
        const rows = await sql`
          SELECT * FROM orders
          WHERE (user_id = ${user.id} OR LOWER(TRIM(customer_email)) = ${customerEmail})
            AND tenant_id = ${canonicalTenantId}
          ORDER BY created_at DESC;
        `;
        return res.json({ success: true, orders: rows.map((r: any) => mapRowToOrderEntity(r, canonicalTenantId)) });
      }

      if (isProd) {
        return res.status(503).json({ success: false, error: 'DATABASE_UNAVAILABLE', message: 'Authoritative database connection is unavailable in production.' });
      }

      const db = readDatabase();
      const userOrders = (db.orders || []).filter(
        (o: any) =>
          (o.userId === user.id || (o.customerEmail && o.customerEmail.toLowerCase().trim() === customerEmail)) &&
          resolveCanonicalTenantId(o.tenantId) === canonicalTenantId
      );
      return res.json({ success: true, orders: userOrders });
    } catch {
      return res.status(500).json({ success: false, error: 'Failed to fetch customer orders.' });
    }
  }));

  router.get(
    '/customer/profile',
    EdgeAuthService.middleware('Customer'),
    rejectSuperAdminBusinessOp('SuperAdmin cannot access customer profile.'),
    adaptHandler(async (req, res) => {
      try {
        const user = req.user;
        if (!user?.email) {
          return res.status(401).json({ success: false, error: 'Unauthorized.' });
        }
        const resolved = resolveStrictCallerTenant({
          user,
          headerTenant: req.headers?.['x-tenant-id'],
          queryTenant: req.query?.tenantId
        });
        const canonicalTenantId = resolveCanonicalTenantId(resolved.tenantId);

        let customer = await CustomerRepository.getCustomerByEmail(user.email, canonicalTenantId);
        if (!customer) {
          customer = {
            id: user.id,
            name: user.name || user.email.split('@')[0],
            firstName: user.firstName || (user.name ? user.name.split(' ')[0] : ''),
            surname: user.surname || (user.name ? user.name.split(' ').slice(1).join(' ') : ''),
            email: user.email,
            phone: user.phone || '',
            address: user.address || '',
            addrHomeNo: '',
            addrStreet: '',
            addrLine1: '',
            addrLine2: '',
            postalCode: '',
            mobileLocked: Boolean(user.phone && String(user.phone).trim()),
            mobileChangeStatus: 'none',
            tenantId: canonicalTenantId
          };
        }

        return res.json({ success: true, profile: customer });
      } catch (err: any) {
        const status = err.statusCode || err.status || 500;
        return res.status(status).json({ success: false, error: err.message || 'Failed to load customer profile.' });
      }
    })
  );

  router.put(
    '/customer/profile',
    EdgeAuthService.middleware('Customer'),
    rejectSuperAdminBusinessOp('SuperAdmin cannot update customer profile.'),
    adaptHandler(async (req, res) => {
      try {
        const user = req.user;
        if (!user?.email) {
          return res.status(401).json({ success: false, error: 'Unauthorized.' });
        }
        const resolved = resolveStrictCallerTenant({
          user,
          headerTenant: req.headers?.['x-tenant-id'],
          queryTenant: req.query?.tenantId
        });
        const canonicalTenantId = resolveCanonicalTenantId(resolved.tenantId);

        const body = req.body || {};
        const firstName = String(body.firstName || '').trim();
        const surname = String(body.surname || '').trim();
        const phone = body.phone !== undefined ? String(body.phone).trim() : undefined;
        const addrHomeNo = String(body.addrHomeNo || '').trim();
        const addrStreet = String(body.addrStreet || '').trim();
        const addrLine1 = String(body.addrLine1 || '').trim();
        const addrLine2 = String(body.addrLine2 || '').trim();
        const postalCode = String(body.postalCode || '').trim();

        const fVal = validateCustomerName(firstName, 'First Name');
        if (!fVal.isValid) {
          return res.status(400).json({ success: false, error: fVal.error });
        }
        const sVal = validateCustomerName(surname, 'Surname');
        if (!sVal.isValid) {
          return res.status(400).json({ success: false, error: sVal.error });
        }
        if (phone) {
          const pVal = validateCustomerPhone(phone, 'Mobile');
          if (!pVal.isValid) {
            return res.status(400).json({ success: false, error: pVal.error });
          }
        }

        const existing = await CustomerRepository.getCustomerByEmail(user.email, canonicalTenantId);
        const rawCurrentPhone = (existing?.phone || user.phone || '').trim();
        const { extractNormalizedPhone } = await import('../../../utils/customerFormatters');
        const currentPhone = extractNormalizedPhone(rawCurrentPhone) || rawCurrentPhone;
        const normalizedIncomingPhone = phone !== undefined ? (extractNormalizedPhone(phone) || phone) : undefined;

        if (existing && currentPhone && normalizedIncomingPhone !== undefined && normalizedIncomingPhone !== currentPhone) {
          const isUnlocked = existing.mobileLocked === false || existing.mobileChangeStatus === 'approved';
          if (!isUnlocked) {
            return res.status(403).json({
              success: false,
              code: 'MOBILE_NUMBER_LOCKED',
              error: 'MOBILE_NUMBER_LOCKED: Your registered mobile number is locked. Please request admin approval to change it.'
            });
          }
        }

        const fullName = `${fVal.normalized || firstName} ${sVal.normalized || surname}`.trim();
        const combinedAddress = [
          addrHomeNo,
          addrStreet,
          addrLine1,
          addrLine2,
          postalCode ? `Postal Code: ${postalCode}` : ''
        ].filter(Boolean).join(', ');

        const saved = await CustomerRepository.saveCustomer(
          {
            id: existing?.id,
            email: user.email,
            name: fullName,
            firstName: fVal.normalized || firstName,
            surname: sVal.normalized || surname,
            phone: phone !== undefined ? phone : currentPhone,
            addrHomeNo,
            addrStreet,
            addrLine1,
            addrLine2,
            postalCode,
            address: combinedAddress || body.address || existing?.address || ''
          },
          canonicalTenantId,
          { allowLockedPhoneChange: false, relockPhoneAfterChange: true }
        );

        return res.json({
          success: true,
          message: 'Personal profile details updated successfully.',
          profile: saved
        });
      } catch (err: any) {
        const status = err.statusCode || err.status || 500;
        return res.status(status).json({
          success: false,
          code: err.code || 'PROFILE_UPDATE_FAILED',
          error: err.message || 'Failed to update customer profile.'
        });
      }
    })
  );

  router.post(
    '/customer/mobile-change-request',
    EdgeAuthService.middleware('Customer'),
    rejectSuperAdminBusinessOp('SuperAdmin cannot submit customer mobile change requests.'),
    adaptHandler(async (req, res) => {
      try {
        const user = req.user;
        if (!user?.email) {
          return res.status(401).json({ success: false, error: 'Unauthorized.' });
        }
        const resolved = resolveStrictCallerTenant({
          user,
          headerTenant: req.headers?.['x-tenant-id'],
          queryTenant: req.query?.tenantId
        });
        const canonicalTenantId = resolveCanonicalTenantId(resolved.tenantId);

        const requestedPhone = String(req.body?.requestedPhone || '').trim();
        const reason = String(req.body?.reason || '').trim();

        const phoneVal = validateCustomerPhone(requestedPhone, 'Mobile');
        if (!phoneVal.isValid) {
          return res.status(400).json({ success: false, error: phoneVal.error });
        }

        let existing = await CustomerRepository.getCustomerByEmail(user.email, canonicalTenantId);
        if (!existing) {
          existing = await CustomerRepository.saveCustomer(
            {
              email: user.email,
              name: user.name || user.email.split('@')[0],
              firstName: user.firstName || (user.name ? user.name.split(' ')[0] : 'Customer'),
              surname: user.surname || '',
              phone: user.phone || '',
              mobileLocked: true
            },
            canonicalTenantId
          );
        }

        const updated = await CustomerRepository.requestMobileChange(
          existing.id,
          requestedPhone,
          reason || 'Customer requested mobile number change',
          canonicalTenantId
        );

        return res.json({
          success: true,
          message: 'Mobile number change request submitted for administrator review.',
          profile: updated
        });
      } catch (err: any) {
        const status = err.statusCode || err.status || 500;
        return res.status(status).json({
          success: false,
          code: err.code || 'MOBILE_CHANGE_REQUEST_FAILED',
          error: err.message || 'Failed to submit mobile number change request.'
        });
      }
    })
  );
}
