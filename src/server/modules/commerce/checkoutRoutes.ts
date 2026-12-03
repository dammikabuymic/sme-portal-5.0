import { Hono } from 'hono';
import { CheckoutService } from '../../services/checkoutService';
import { rateLimit, claimIdempotencyKey, completeIdempotencyKey } from '../../security/rateLimiter';
import { logSanitizedEvent, readDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { EdgeAuthService } from '../../../services/authService';
import { resolveTenantOnboardingState, rejectSuperAdminBusinessOp, optionalAuthIdentityMiddleware } from '../../middleware/tenantGuard';
import { CANONICAL_DEFAULT_TENANT_ID, resolveCanonicalTenantId } from '../../../utils/idGenerator';

export function registerCheckoutRoutes(router: Hono): void {
  // Full Orchestrated Checkout Endpoint (Rate-Limited, Idempotent, Server-Authoritative Totals & Inventory Reservation)
  router.post(
    '/checkout/process',
    rateLimit({ limit: 20, windowSeconds: 60, keyPrefix: 'rl:checkout' }),
    optionalAuthIdentityMiddleware,
    rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant or customer checkout operations.'),
    async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch (e) {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid checkout payload.' }, 400);
    }

    const { items, providerId, customerName, customerEmail, customerPhone, destinationDistrict, shippingAddress, couponCode, tenantId, orderId } = body;
    if (!items || !Array.isArray(items) || items.length === 0 || !providerId || !destinationDistrict) {
      return c.json({ error: 'MISSING_FIELDS', message: 'items, providerId, and destinationDistrict are required.' }, 400);
    }

    // Verify authenticated tenant boundary: ordinary merchants cannot create checkouts for other tenants
    let authUser: any = (typeof (c as any).get === 'function') ? ((c as any).get('jwtPayload') || (c as any).get('user')) : undefined;
    if (!authUser) {
      let token: string | undefined;
      const authHeader = c.req.header('Authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
      if (token) {
        authUser = await EdgeAuthService.verifyToken(token);
      }
    }

    if (authUser) {
      if (!authUser.tenantId || typeof authUser.tenantId !== 'string' || !authUser.tenantId.trim()) {
        return c.json({
          success: false,
          code: 'INVALID_TENANT_CREDENTIALS',
          error: 'INVALID_TENANT_CREDENTIALS',
          message: 'Access denied: Authenticated token is missing a valid merchant tenant identifier.'
        }, 403);
      }
      if (tenantId && resolveCanonicalTenantId(tenantId) !== resolveCanonicalTenantId(authUser.tenantId)) {
        return c.json({
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Access denied: You cannot create checkouts for another merchant tenant.'
        }, 403);
      }
    }

    const headerTenant = c.req.header('x-tenant-id');
    if (headerTenant && tenantId && resolveCanonicalTenantId(headerTenant) !== resolveCanonicalTenantId(tenantId)) {
      return c.json({
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Header tenant ID and payload tenant ID conflict.'
      }, 403);
    }

    const effectiveTenantId = authUser?.tenantId || tenantId || headerTenant || 'default-tenant';

    const onboardingResolution = await resolveTenantOnboardingState(effectiveTenantId);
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
        error: 'STORE_SETUP_REQUIRED',
        reason: onboardingResolution.reason,
        message: 'Store setup must be completed before initiating checkout.'
      }, 403);
    }

    // Idempotency check (prevents duplicate checkout execution on retries / double-clicks)
    const idempotencyKey = c.req.header('Idempotency-Key') || (orderId ? `idemp:order:${orderId}` : null);
    if (idempotencyKey) {
      const claim = await claimIdempotencyKey(idempotencyKey, effectiveTenantId);
      if (claim.isDuplicate) {
        if (claim.responsePayload) {
          return c.json(claim.responsePayload, 200);
        }
        return c.json({
          error: 'TRANSACTION_IN_PROGRESS',
          message: 'An order checkout is currently in progress for this request key. Please wait a moment.'
        }, 409);
      }
    }

    const host = c.req.header('host') || 'localhost:3000';
    const proto = c.req.header('x-forwarded-proto') || 'https';
    const baseUrl = `${proto}://${host}`;

    try {
      const checkoutResult = await CheckoutService.processCheckout({
        items,
        providerId,
        customerName: customerName || '',
        customerEmail: customerEmail || (authUser?.email ?? ''),
        customerPhone,
        destinationDistrict,
        shippingAddress: shippingAddress || '',
        couponCode,
        tenantId: effectiveTenantId,
        orderId
      }, baseUrl);

      if (idempotencyKey && checkoutResult.success) {
        await completeIdempotencyKey(idempotencyKey, checkoutResult);
      }

      if (!checkoutResult.success && checkoutResult.error?.includes('STORE_SETUP_REQUIRED')) {
        return c.json({ ...checkoutResult, code: 'STORE_SETUP_REQUIRED' }, 403);
      }

      return c.json(checkoutResult, 200);
    } catch (err: any) {
      logSanitizedEvent('warn', 'checkout_process_error', `Checkout process error: ${err.message}`, { providerId });
      return c.json({ error: 'CHECKOUT_FAILED', message: err.message }, 400);
    }
  });

  // Validates coupon against active limits & minimum spend
  router.post('/checkout/validate-coupon', rateLimit({ limit: 30, windowSeconds: 60, keyPrefix: 'rl:coupon' }), async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch (e) {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid payload' }, 400);
    }

    const { code, cartTotal } = body;
    if (!code) {
      return c.json({ error: 'CODE_REQUIRED', message: 'Coupon code is required' }, 400);
    }

    const cleanCode = code.trim().toUpperCase();
    const tenantId = c.req.header('x-tenant-id') || body.tenantId || 'default-tenant';
    const onboardingResolution = await resolveTenantOnboardingState(tenantId);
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
        error: 'STORE_SETUP_REQUIRED',
        reason: onboardingResolution.reason,
        message: 'Store setup must be completed before validating checkout coupons.'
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
            code: r.code,
            discountType: r.discount_type,
            discountValue: Number(r.discount_value),
            minCartValue: r.min_cart_value ? Number(r.min_cart_value) : (r.minimum_order_amount ? Number(r.minimum_order_amount) : 0),
            maxDiscount: r.max_discount ? Number(r.max_discount) : undefined,
            usageLimit: r.usage_limit ? Number(r.usage_limit) : undefined,
            usageCount: r.usage_count ? Number(r.usage_count) : 0,
            validFrom: r.valid_from ? new Date(r.valid_from).toISOString() : undefined,
            validUntil: r.valid_until ? new Date(r.valid_until).toISOString() : undefined,
            isActive: Boolean(r.is_active),
            description: r.description
          };
        }
      } catch (err: any) {
        console.error('[Checkout] Error querying coupon from Neon:', err.message);
        if (isProductionEnvironment()) {
          return c.json({ error: 'COUPON_QUERY_FAILED', message: 'Authoritative coupon verification failed: ' + err.message }, 500);
        }
      }
    } else if (isProductionEnvironment()) {
      return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative database connection is unavailable in production.' }, 503);
    }

    if (!coupon) {
      if (isProductionEnvironment() || (isUseNeon() && getNeonSql())) {
        return c.json({ success: false, valid: false, message: 'Invalid promo code' }, 404);
      }
      const db = readDatabase();
      const canonicalTenantId = resolveCanonicalTenantId(tenantId);
      coupon = (db?.coupons || []).find((cp: any) => 
        cp.code.toUpperCase() === cleanCode && 
        (resolveCanonicalTenantId(cp.tenantId) === canonicalTenantId || (canonicalTenantId === CANONICAL_DEFAULT_TENANT_ID && !cp.tenantId))
      );
    }

    if (!coupon) {
      return c.json({ success: false, valid: false, message: 'Invalid promo code' }, 404);
    }

    if (!coupon.isActive) {
      return c.json({ success: false, valid: false, message: 'This coupon is no longer active' }, 400);
    }

    const now = new Date();
    if (coupon.validFrom && new Date(coupon.validFrom) > now) {
      return c.json({ success: false, valid: false, message: 'This coupon is not active yet' }, 400);
    }
    if (coupon.validUntil && new Date(coupon.validUntil) < now) {
      return c.json({ success: false, valid: false, message: 'This coupon has expired' }, 400);
    }

    if (coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit) {
      return c.json({ success: false, valid: false, message: 'Coupon usage limit reached' }, 400);
    }

    const numTotal = Number(cartTotal || 0);
    if (coupon.minCartValue && numTotal < coupon.minCartValue) {
      return c.json({ 
        success: false, 
        valid: false, 
        message: `Minimum order amount of Rs. ${coupon.minCartValue.toLocaleString()} required to use this coupon` 
      }, 400);
    }

    let discountAmount = 0;
    if (coupon.discountType === 'percentage') {
      discountAmount = (numTotal * coupon.discountValue) / 100;
      if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
        discountAmount = coupon.maxDiscount;
      }
    } else {
      discountAmount = Math.min(coupon.discountValue, numTotal);
    }

    return c.json({
      success: true,
      valid: true,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discountAmount: Math.round(discountAmount * 100) / 100,
        description: coupon.description || `Save ${coupon.discountType === 'percentage' ? `${coupon.discountValue}%` : `Rs. ${coupon.discountValue}`}`
      }
    }, 200);
  });
}
