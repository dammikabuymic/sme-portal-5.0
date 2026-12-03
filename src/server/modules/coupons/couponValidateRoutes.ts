import { Hono } from 'hono';
import { adaptHandler, readDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { HonoTenantEnv, resolveTenantOnboardingState } from '../../middleware/tenantGuard';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';

export function registerCouponValidateRoutes(router: Hono<HonoTenantEnv>): void {
  // Coupon & Referral Live Validation API
  router.get('/coupons/validate', adaptHandler(async (req, res) => {
    try {
      const headerTenant = req.headers && req.headers['x-tenant-id'] ? String(req.headers['x-tenant-id']) : '';
      const queryTenant = req.query?.tenantId ? String(req.query.tenantId) : '';
      if (headerTenant && queryTenant && resolveCanonicalTenantId(headerTenant) !== resolveCanonicalTenantId(queryTenant)) {
        return res.status(403).json({
          valid: false,
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Cannot validate coupons across conflicting tenant identifiers.'
        });
      }

      let tenantId = headerTenant || queryTenant || 'default-tenant';

      let token: string | undefined;
      const authHeader = req.headers?.['authorization'] || req.headers?.['Authorization'];
      if (authHeader && String(authHeader).startsWith('Bearer ')) {
        token = String(authHeader).substring(7);
      } else if (req.headers?.['cookie']) {
        const match = String(req.headers['cookie']).match(/(?:^|;\s*)auth_token=([^;]+)/);
        if (match) {
          try {
            token = decodeURIComponent(match[1]);
          } catch {
            token = match[1];
          }
        }
      }
      if (token) {
        const authUser = await EdgeAuthService.verifyToken(token);
        if (authUser && authUser.tenantId && authUser.role !== 'SuperAdmin') {
          const clientSupplied = headerTenant || queryTenant;
          if (clientSupplied && resolveCanonicalTenantId(clientSupplied) !== resolveCanonicalTenantId(authUser.tenantId)) {
            return res.status(403).json({
              valid: false,
              error: 'CROSS_TENANT_FORBIDDEN',
              message: 'Cannot validate coupons for another tenant.'
            });
          }
          tenantId = authUser.tenantId;
        }
      }

      const onboardingResolution = await resolveTenantOnboardingState(tenantId);
      if (onboardingResolution.unavailable) {
        return res.status(503).json({
          valid: false,
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          reason: onboardingResolution.reason,
          message: onboardingResolution.message
        });
      }
      if (!onboardingResolution.completed) {
        return res.status(403).json({
          valid: false,
          success: false,
          code: 'STORE_SETUP_REQUIRED',
          error: 'STORE_SETUP_REQUIRED',
          reason: onboardingResolution.reason,
          message: 'Store setup must be completed before validating coupons.'
        });
      }

      const code = String(req.query.code || '').trim().toUpperCase();
      const subtotal = Number(req.query.subtotal || 0);

      if (!code) {
        return res.status(400).json({ valid: false, error: 'Code is required' });
      }

      const neonSql = getNeonSql();
      if (isUseNeon() && neonSql) {
        const dbTenantId = resolveCanonicalTenantId(tenantId);
        const coupons = await neonSql`SELECT * FROM coupons WHERE code = ${code} AND tenant_id = ${dbTenantId} AND is_active = TRUE`;
        if (coupons && coupons.length > 0) {
          const c = coupons[0];
          const minAmount = Number(c.minimum_order_amount || 0);
          if (subtotal < minAmount) {
            return res.json({
              valid: false,
              error: `Minimum order amount of Rs. ${minAmount} is required to use this coupon.`
            });
          }

          return res.json({
            valid: true,
            type: 'coupon',
            code: c.code,
            discountType: c.discount_type,
            discountValue: Number(c.discount_value),
            description: c.description || `${c.discount_type === 'percentage' ? c.discount_value + '%' : 'Rs. ' + c.discount_value} Discount`
          });
        }

        const promoters = await neonSql`SELECT * FROM referral_promoters WHERE referral_code = ${code} AND tenant_id = ${dbTenantId} AND is_active = TRUE`;
        if (promoters && promoters.length > 0) {
          const p = promoters[0];
          return res.json({
            valid: true,
            type: 'referral',
            code: p.referral_code,
            discountType: 'percentage',
            discountValue: 10,
            promoterId: p.id,
            promoterName: p.name,
            description: `Special 10% promoter discount from ${p.name}`
          });
        }
      } else if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({ valid: false, error: 'Authoritative database connection is unavailable in production.' });
      } else {
        const db = readDatabase();
        const canonicalTenantId = resolveCanonicalTenantId(tenantId);
        const c = db.coupons?.find((item: any) => item.code.trim().toUpperCase() === code && (!item.tenantId || resolveCanonicalTenantId(item.tenantId) === canonicalTenantId) && item.isActive);
        if (c) {
          const minAmount = Number(c.minimumOrderAmount || 0);
          if (subtotal < minAmount) {
            return res.json({
              valid: false,
              error: `Minimum order amount of Rs. ${minAmount} is required to use this coupon.`
            });
          }
          return res.json({
            valid: true,
            type: 'coupon',
            code: c.code,
            discountType: c.discountType,
            discountValue: Number(c.discountValue),
            description: c.description || `${c.discountType === 'percentage' ? c.discountValue + '%' : 'Rs. ' + c.discountValue} Discount`
          });
        }

        const p = db.referralPromoters?.find((item: any) => item.referralCode.trim().toUpperCase() === code && (!item.tenantId || resolveCanonicalTenantId(item.tenantId) === canonicalTenantId) && item.isActive);
        if (p) {
          return res.json({
            valid: true,
            type: 'referral',
            code: p.referralCode,
            discountType: 'percentage',
            discountValue: 10,
            promoterId: p.id,
            promoterName: p.name,
            description: `Special 10% promoter discount from ${p.name}`
          });
        }
      }

      return res.json({ valid: false, error: 'Invalid or inactive coupon/referral code.' });
    } catch (err: any) {
      return res.status(500).json({ valid: false, error: 'Validation pipeline error', details: err.message });
    }
  }));
}
