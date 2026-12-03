import { Hono } from 'hono';
import { getNeonSql, getCachedDb, readDatabase, isUseNeon } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { EdgeAuthService } from '../../../services/authService';
import { rateLimit } from '../../security/rateLimiter';
import { HonoTenantEnv, resolveTenantOnboardingState } from '../../middleware/tenantGuard';
import { CANONICAL_DEFAULT_TENANT_ID, resolveCanonicalTenantId } from '../../../utils/idGenerator';

export function registerCouponValidationRoutes(router: Hono<HonoTenantEnv>): void {
  // POST /coupons/validate - High-Security Rate-Limited Coupon Validation (Zero Client Exposure)
  router.post('/coupons/validate', rateLimit({ limit: 30, windowSeconds: 60, keyPrefix: 'rl:coupon' }), async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ valid: false, message: 'Invalid JSON payload.' }, 400);
    }

    const { code, cartTotal } = body;
    if (!code || typeof code !== 'string') {
      return c.json({ valid: false, message: 'Coupon code is required.' }, 400);
    }

    const cleanCode = code.trim().toUpperCase();
    const isProd = isProductionEnvironment();
    let tenantId = c.req.header('x-tenant-id') || body.tenantId || 'default-tenant';

    // Enforce authenticated tenant identity if Bearer token is provided
    const authHeader = c.req.header('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const authUser = await EdgeAuthService.verifyToken(authHeader.substring(7));
      if (authUser && authUser.tenantId && authUser.role !== 'SuperAdmin') {
        const clientSupplied = c.req.header('x-tenant-id') || body.tenantId;
        if (clientSupplied && resolveCanonicalTenantId(clientSupplied) !== resolveCanonicalTenantId(authUser.tenantId)) {
          return c.json({ valid: false, error: 'CROSS_TENANT_FORBIDDEN', message: 'Cannot validate coupons for another tenant.' }, 403);
        }
        tenantId = authUser.tenantId;
      }
    }

    const onboardingResolution = await resolveTenantOnboardingState(tenantId);
    if (onboardingResolution.unavailable) {
      return c.json({
        valid: false,
        success: false,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        error: 'ONBOARDING_STATUS_UNAVAILABLE',
        reason: onboardingResolution.reason,
        message: onboardingResolution.message
      }, 503);
    }
    if (!onboardingResolution.completed) {
      return c.json({
        valid: false,
        code: 'STORE_SETUP_REQUIRED',
        error: 'STORE_SETUP_REQUIRED',
        reason: onboardingResolution.reason,
        message: 'Store setup must be completed before validating coupons.'
      }, 403);
    }

    let coupon: any = null;

    if (isUseNeon() && getNeonSql()) {
      try {
        const sql = getNeonSql();
        const canonicalTenantId = resolveCanonicalTenantId(tenantId);
        const rows = await sql`
          SELECT * FROM coupons 
          WHERE UPPER(code) = ${cleanCode} 
            AND tenant_id = ${canonicalTenantId}
            AND is_active = true
          LIMIT 1;
        `;
        if (rows && rows.length > 0) {
          const r = rows[0];
          coupon = {
            id: r.id,
            code: r.code,
            name: r.name,
            discountType: r.discount_type,
            discountValue: Number(r.discount_value),
            minimumOrderAmount: r.minimum_order_amount ? Number(r.minimum_order_amount) : undefined,
            usageLimit: r.usage_limit ? Number(r.usage_limit) : undefined,
            usageCount: r.usage_count ? Number(r.usage_count) : 0,
            startDate: r.start_date,
            endDate: r.end_date,
            isActive: Boolean(r.is_active)
          };
        }
      } catch (err: any) {
        console.error('[Commerce] Error querying coupon from Neon:', err.message);
        if (isProd) {
          return c.json({ valid: false, message: 'Authoritative coupon verification failed: ' + err.message }, 500);
        }
      }
    } else if (isProd) {
      return c.json({ valid: false, message: 'Authoritative database connection is unavailable in production.' }, 503);
    }

    if (!coupon) {
      if (isProd || (isUseNeon() && getNeonSql())) {
        return c.json({ valid: false, message: 'Invalid or inactive promotional code.' }, 404);
      }
      const db = getCachedDb() || readDatabase();
      const canonicalTenantId = resolveCanonicalTenantId(tenantId);
      coupon = (db?.coupons || []).find((cp: any) => 
        cp.code?.trim().toUpperCase() === cleanCode && 
        (resolveCanonicalTenantId(cp.tenantId) === canonicalTenantId || (canonicalTenantId === CANONICAL_DEFAULT_TENANT_ID && !cp.tenantId))
      );
    }

    if (!coupon || !coupon.isActive) {
      return c.json({ valid: false, message: 'Invalid or inactive promotional code.' }, 404);
    }

    const now = new Date();
    if (coupon.startDate && new Date(coupon.startDate) > now) {
      return c.json({ valid: false, message: 'Promotional code is not yet active.' }, 400);
    }
    if (coupon.endDate && new Date(coupon.endDate) < now) {
      return c.json({ valid: false, message: 'Promotional code has expired.' }, 400);
    }
    if (coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit) {
      return c.json({ valid: false, message: 'Promotional code usage limit reached.' }, 400);
    }
    const orderTotalNum = Number(cartTotal || 0);
    if (coupon.minimumOrderAmount && orderTotalNum < Number(coupon.minimumOrderAmount)) {
      return c.json({
        valid: false,
        message: `Minimum order amount of Rs. ${coupon.minimumOrderAmount} required for this promotional code.`
      }, 400);
    }

    return c.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      minimumOrderAmount: coupon.minimumOrderAmount ? Number(coupon.minimumOrderAmount) : 0
    }, 200);
  });
}
