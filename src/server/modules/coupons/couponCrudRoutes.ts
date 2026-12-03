import { Hono } from 'hono';
import { readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import {
  tenantContextMiddleware,
  TenantContext,
  HonoTenantEnv,
  requireOnboardingCompleted,
  rejectSuperAdminBusinessOp
} from '../../middleware/tenantGuard';
import { isProductionEnvironment } from '../../core/environment';
import {
  generateCouponId,
  normalizeCustomId,
  isDuplicateCustomId,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';

export function registerCouponCrudRoutes(router: Hono<HonoTenantEnv>): void {
  router.get('/coupons', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const tenant = c.get('tenant') as TenantContext;
    try {
      const neonSql = getNeonSql();
      if (isUseNeon() && neonSql) {
        const dbTenantId = resolveCanonicalTenantId(tenant.id);
        const rows = await neonSql`
          SELECT * FROM coupons WHERE tenant_id = ${dbTenantId} ORDER BY created_at DESC;
        `;
        const coupons = rows.map((r: any) => ({
          id: r.id,
          customId: r.custom_id || undefined,
          code: r.code,
          name: r.name || undefined,
          description: r.description || undefined,
          discountType: r.discount_type,
          discountValue: Number(r.discount_value),
          minimumOrderAmount: r.minimum_order_amount ? Number(r.minimum_order_amount) : undefined,
          usageLimit: r.usage_limit ? Number(r.usage_limit) : undefined,
          usageCount: r.usage_count ? Number(r.usage_count) : 0,
          startDate: r.start_date ? new Date(r.start_date).toISOString() : undefined,
          endDate: r.end_date ? new Date(r.end_date).toISOString() : undefined,
          isActive: Boolean(r.is_active),
          tenantId: r.tenant_id || tenant.id
        }));
        return c.json({ success: true, coupons }, 200);
      }
      if (isProductionEnvironment()) {
        return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative PostgreSQL database connection is unavailable.' }, 503);
      }
      const db = readDatabase();
      const canonicalTenantId = resolveCanonicalTenantId(tenant.id);
      const coupons = (db.coupons || []).filter((item: any) => !item.tenantId || resolveCanonicalTenantId(item.tenantId) === canonicalTenantId);
      return c.json({ success: true, coupons }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_COUPONS_FAILED', message: err.message }, 500);
    }
  });

  const saveCouponHandler = async (c: any, explicitId?: string) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid coupon JSON payload.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;
    if (body.tenantId && resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(tenant.id)) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Payload tenantId does not match authenticated merchant tenant.'
      }, 403);
    }
    const isEdit = Boolean(explicitId);
    const id = explicitId || body.id || generateCouponId();
    const code = String(body.code || '').trim().toUpperCase();
    if (!code) {
      return c.json({ error: 'MISSING_COUPON_CODE', message: 'Coupon code is required.' }, 400);
    }

    const customId = normalizeCustomId(body.customId);
    const db = readDatabase();
    if (!Array.isArray(db.coupons)) db.coupons = [];

    if (customId && isDuplicateCustomId(db.coupons, customId, id, tenant.id)) {
      return c.json({
        error: 'DUPLICATE_CUSTOM_ID',
        message: `Coupon custom ID '${customId}' is already assigned in this store.`
      }, 409);
    }

    const canonicalTenantId = resolveCanonicalTenantId(tenant.id);
    const dupCode = db.coupons.some(
      (item: any) =>
        item.id !== id &&
        (!item.tenantId || resolveCanonicalTenantId(item.tenantId) === canonicalTenantId) &&
        String(item.code || '').trim().toUpperCase() === code
    );
    if (dupCode) {
      return c.json({ error: 'DUPLICATE_COUPON_CODE', message: `Coupon code '${code}' already exists.` }, 409);
    }

    const existing = db.coupons.find((item: any) => item.id === id);
    const entity = {
      ...(existing || {}),
      ...body,
      id,
      customId,
      code,
      discountType: body.discountType === 'fixed' ? 'fixed' : 'percentage',
      discountValue: Number(body.discountValue || 0),
      minimumOrderAmount: Number(body.minimumOrderAmount || body.minOrderValue || 0),
      minOrderValue: Number(body.minOrderValue || body.minimumOrderAmount || 0),
      usageLimit: body.usageLimit ? Number(body.usageLimit) : undefined,
      usageCount: Number(body.usageCount ?? body.usedCount ?? existing?.usageCount ?? 0),
      isActive: body.isActive !== false,
      tenantId: tenant.id
    };

    const neonSql = getNeonSql();
    if (isUseNeon() && neonSql) {
      try {
        const dbTenantId = resolveCanonicalTenantId(tenant.id);
        if (customId) {
          const dupRows = await neonSql`
            SELECT id FROM coupons
            WHERE tenant_id = ${dbTenantId} AND UPPER(custom_id) = ${customId} AND id != ${id}
            LIMIT 1;
          `;
          if (dupRows && dupRows.length > 0) {
            return c.json({
              error: 'DUPLICATE_CUSTOM_ID',
              message: `Coupon custom ID '${customId}' is already assigned in this store.`
            }, 409);
          }
        }
        const dupCodeRows = await neonSql`
          SELECT id FROM coupons WHERE UPPER(code) = ${code} AND id != ${id} LIMIT 1;
        `;
        if (dupCodeRows && dupCodeRows.length > 0) {
          return c.json({ error: 'DUPLICATE_COUPON_CODE', message: `Coupon code '${code}' already exists.` }, 409);
        }

        await neonSql`
          INSERT INTO coupons (
            id, custom_id, code, name, description, discount_type, discount_value,
            minimum_order_amount, usage_limit, usage_count, start_date, end_date,
            is_active, tenant_id, created_at, updated_at
          ) VALUES (
            ${id},
            ${customId || null},
            ${code},
            ${typeof entity.name === 'string' ? entity.name : (entity.name ? JSON.stringify(entity.name) : null)},
            ${typeof entity.description === 'string' ? entity.description : (entity.description ? JSON.stringify(entity.description) : null)},
            ${entity.discountType},
            ${entity.discountValue},
            ${entity.minimumOrderAmount || 0},
            ${entity.usageLimit || null},
            ${entity.usageCount || 0},
            ${entity.startDate ? new Date(entity.startDate) : null},
            ${entity.endDate || entity.expiresAt ? new Date(entity.endDate || entity.expiresAt) : null},
            ${entity.isActive},
            ${dbTenantId},
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO UPDATE SET
            custom_id = EXCLUDED.custom_id,
            code = EXCLUDED.code,
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            discount_type = EXCLUDED.discount_type,
            discount_value = EXCLUDED.discount_value,
            minimum_order_amount = EXCLUDED.minimum_order_amount,
            usage_limit = EXCLUDED.usage_limit,
            start_date = EXCLUDED.start_date,
            end_date = EXCLUDED.end_date,
            is_active = EXCLUDED.is_active,
            updated_at = CURRENT_TIMESTAMP;
        `;
      } catch (err: any) {
        if (isProductionEnvironment()) {
          return c.json({ error: 'COUPON_SAVE_FAILED', message: err.message }, 500);
        }
        console.warn('[CouponsRouter] Neon coupon save warning:', err.message);
      }
    } else if (isProductionEnvironment()) {
      return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative PostgreSQL database connection is unavailable.' }, 503);
    }

    const idx = db.coupons.findIndex((item: any) => item.id === id);
    if (idx >= 0) db.coupons[idx] = entity;
    else db.coupons.unshift(entity);
    await writeDatabase(db);

    return c.json({ success: true, coupon: entity }, isEdit ? 200 : 201);
  };

  router.post('/coupons', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, (c) => saveCouponHandler(c));
  router.put('/coupons/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, (c) => saveCouponHandler(c, c.req.param('id')));

  router.delete('/coupons/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    const tenant = c.get('tenant') as TenantContext;
    try {
      const neonSql = getNeonSql();
      if (isUseNeon() && neonSql) {
        const dbTenantId = resolveCanonicalTenantId(tenant.id);
        await neonSql`DELETE FROM coupons WHERE id = ${id} AND tenant_id = ${dbTenantId};`;
      } else if (isProductionEnvironment()) {
        return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative PostgreSQL database connection is unavailable.' }, 503);
      }
      const db = readDatabase();
      if (Array.isArray(db.coupons)) {
        const canonicalTenantId = resolveCanonicalTenantId(tenant.id);
        db.coupons = db.coupons.filter((item: any) => !(item.id === id && (!item.tenantId || resolveCanonicalTenantId(item.tenantId) === canonicalTenantId)));
        await writeDatabase(db);
      }
      return c.json({ success: true, id }, 200);
    } catch (err: any) {
      return c.json({ error: 'COUPON_DELETE_FAILED', message: err.message }, 500);
    }
  });
}
