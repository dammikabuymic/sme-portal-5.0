import { getNeonSql, isUseNeon, readDatabase } from '../kernel';
import { isProductionEnvironment } from '../core/environment';
import { resolveCanonicalTenantId } from '../../utils/idGenerator';

export async function handleValidateCouponRoute(req: any, res: any) {
  try {
    const code = (req.query?.code || '').trim().toUpperCase();
    const subtotal = parseFloat(req.query?.subtotal || '0');
    const tenantId = req.headers?.['x-tenant-id'] || req.query?.tenantId || 'default-tenant';

    if (!code) {
      return res.status(400).json({ valid: false, error: 'Coupon code is required.' });
    }

    let coupon: any = null;
    const neonSql = getNeonSql();
    const isProd = isProductionEnvironment();

    if (isUseNeon() && neonSql) {
      const canonicalTenantId = resolveCanonicalTenantId(tenantId);
      const rows = await neonSql`
        SELECT * FROM coupons
        WHERE UPPER(code) = ${code}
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
          minimumOrderAmount: Number(r.minimum_order_amount ?? r.min_cart_value ?? 0),
          expiresAt: r.end_date || r.valid_until || null,
          description: r.description || '',
          isActive: Boolean(r.is_active)
        };
      }
    } else if (isProd) {
      return res.status(503).json({ valid: false, error: 'Authoritative database connection is unavailable in production.' });
    } else {
      const db = readDatabase();
      const canonicalTenantId = resolveCanonicalTenantId(tenantId);
      coupon = (db?.coupons || []).find((cp: any) =>
        cp.code?.trim().toUpperCase() === code &&
        (!cp.tenantId || resolveCanonicalTenantId(cp.tenantId) === canonicalTenantId) &&
        cp.isActive !== false
      );
    }

    if (!coupon) {
      return res.json({ valid: false, error: 'Invalid or expired promotional code.' });
    }

    const exp = coupon.expiresAt || coupon.validUntil || coupon.endDate;
    if (exp && new Date(exp) < new Date()) {
      return res.json({ valid: false, error: 'This promotional code has expired.' });
    }

    const minAmount = Number(coupon.minimumOrderAmount ?? coupon.minOrderValue ?? 0);
    if (minAmount > 0 && subtotal < minAmount) {
      return res.json({
        valid: false,
        error: `Minimum order subtotal of Rs. ${minAmount.toLocaleString()} required for this coupon.`
      });
    }

    return res.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      description: typeof coupon.description === 'string' ? coupon.description : (coupon.description?.en || '')
    });
  } catch (err: any) {
    return res.status(500).json({ valid: false, error: 'Failed to validate coupon' });
  }
}
