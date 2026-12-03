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
  generatePromoterId,
  normalizeCustomId,
  isDuplicateCustomId,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';

export function registerPromoterRoutes(router: Hono<HonoTenantEnv>): void {
  router.get('/promoters', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const tenant = c.get('tenant') as TenantContext;
    try {
      const neonSql = getNeonSql();
      if (isUseNeon() && neonSql) {
        const dbTenantId = resolveCanonicalTenantId(tenant.id);
        const rows = await neonSql`
          SELECT * FROM referral_promoters WHERE tenant_id = ${dbTenantId} ORDER BY created_at DESC;
        `;
        const promoters = rows.map((p: any) => ({
          id: p.id,
          customId: p.custom_id || undefined,
          name: p.name,
          email: p.email || undefined,
          mobileNo: p.mobile_no || undefined,
          referralCode: p.referral_code,
          commissionRate: Number(p.commission_rate || 0),
          totalEarnings: Number(p.total_earnings || 0),
          isActive: Boolean(p.is_active),
          createdAt: p.created_at ? new Date(p.created_at).toISOString() : undefined,
          tenantId: p.tenant_id || tenant.id
        }));
        return c.json({ success: true, promoters }, 200);
      }
      if (isProductionEnvironment()) {
        return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative PostgreSQL database connection is unavailable.' }, 503);
      }
      const db = readDatabase();
      const canonicalTenantId = resolveCanonicalTenantId(tenant.id);
      const promoters = (db.referralPromoters || []).filter((item: any) => !item.tenantId || resolveCanonicalTenantId(item.tenantId) === canonicalTenantId);
      return c.json({ success: true, promoters }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_PROMOTERS_FAILED', message: err.message }, 500);
    }
  });

  const savePromoterHandler = async (c: any, explicitId?: string) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid promoter JSON payload.' }, 400);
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
    const id = explicitId || body.id || generatePromoterId();
    const referralCode = String(body.referralCode || '').trim().toUpperCase();
    const name = String(body.name || `${body.firstName || ''} ${body.lastName || ''}`.trim()).trim();

    if (!name || !referralCode) {
      return c.json({ error: 'MISSING_PROMOTER_FIELDS', message: 'Promoter name and referral code are required.' }, 400);
    }

    const customId = normalizeCustomId(body.customId);
    const db = readDatabase();
    if (!Array.isArray(db.referralPromoters)) db.referralPromoters = [];

    if (customId && isDuplicateCustomId(db.referralPromoters, customId, id, tenant.id)) {
      return c.json({
        error: 'DUPLICATE_CUSTOM_ID',
        message: `Promoter custom ID '${customId}' is already assigned in this store.`
      }, 409);
    }

    const canonicalTenantId = resolveCanonicalTenantId(tenant.id);
    const dupCode = db.referralPromoters.some(
      (item: any) =>
        item.id !== id &&
        (!item.tenantId || resolveCanonicalTenantId(item.tenantId) === canonicalTenantId) &&
        String(item.referralCode || '').trim().toUpperCase() === referralCode
    );
    if (dupCode) {
      return c.json({ error: 'DUPLICATE_REFERRAL_CODE', message: `Referral code '${referralCode}' already exists.` }, 409);
    }

    const existing = db.referralPromoters.find((item: any) => item.id === id);
    const entity = {
      ...(existing || {}),
      ...body,
      id,
      customId,
      name,
      referralCode,
      commissionRate: Number(body.commissionRate || 0),
      totalEarnings: Number(body.totalEarnings ?? existing?.totalEarnings ?? 0),
      isActive: body.isActive !== false,
      createdAt: existing?.createdAt || body.createdAt || new Date().toISOString(),
      tenantId: tenant.id
    };

    const neonSql = getNeonSql();
    if (isUseNeon() && neonSql) {
      try {
        const dbTenantId = resolveCanonicalTenantId(tenant.id);
        if (customId) {
          const dupRows = await neonSql`
            SELECT id FROM referral_promoters
            WHERE tenant_id = ${dbTenantId} AND UPPER(custom_id) = ${customId} AND id != ${id}
            LIMIT 1;
          `;
          if (dupRows && dupRows.length > 0) {
            return c.json({
              error: 'DUPLICATE_CUSTOM_ID',
              message: `Promoter custom ID '${customId}' is already assigned in this store.`
            }, 409);
          }
        }
        const dupCodeRows = await neonSql`
          SELECT id FROM referral_promoters WHERE UPPER(referral_code) = ${referralCode} AND id != ${id} LIMIT 1;
        `;
        if (dupCodeRows && dupCodeRows.length > 0) {
          return c.json({ error: 'DUPLICATE_REFERRAL_CODE', message: `Referral code '${referralCode}' already exists.` }, 409);
        }

        await neonSql`
          INSERT INTO referral_promoters (
            id, custom_id, tenant_id, name, email, mobile_no, referral_code,
            commission_rate, total_earnings, is_active, created_at
          ) VALUES (
            ${id},
            ${customId || null},
            ${dbTenantId},
            ${name},
            ${entity.email || null},
            ${entity.mobileNo || null},
            ${referralCode},
            ${entity.commissionRate},
            ${entity.totalEarnings},
            ${entity.isActive},
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO UPDATE SET
            custom_id = EXCLUDED.custom_id,
            name = EXCLUDED.name,
            email = EXCLUDED.email,
            mobile_no = EXCLUDED.mobile_no,
            referral_code = EXCLUDED.referral_code,
            commission_rate = EXCLUDED.commission_rate,
            is_active = EXCLUDED.is_active;
        `;
      } catch (err: any) {
        if (isProductionEnvironment()) {
          return c.json({ error: 'PROMOTER_SAVE_FAILED', message: err.message }, 500);
        }
        console.warn('[CouponsRouter] Neon promoter save warning:', err.message);
      }
    } else if (isProductionEnvironment()) {
      return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative PostgreSQL database connection is unavailable.' }, 503);
    }

    const idx = db.referralPromoters.findIndex((item: any) => item.id === id);
    if (idx >= 0) db.referralPromoters[idx] = entity;
    else db.referralPromoters.unshift(entity);
    await writeDatabase(db);

    return c.json({ success: true, promoter: entity }, isEdit ? 200 : 201);
  };

  router.post('/promoters', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant promoter operations.'), requireOnboardingCompleted(), tenantContextMiddleware, (c) => savePromoterHandler(c));
  router.put('/promoters/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant promoter operations.'), requireOnboardingCompleted(), tenantContextMiddleware, (c) => savePromoterHandler(c, c.req.param('id')));

  router.delete('/promoters/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant promoter operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    const tenant = c.get('tenant') as TenantContext;
    try {
      const neonSql = getNeonSql();
      if (isUseNeon() && neonSql) {
        const dbTenantId = resolveCanonicalTenantId(tenant.id);
        await neonSql`DELETE FROM referral_promoters WHERE id = ${id} AND tenant_id = ${dbTenantId};`;
      } else if (isProductionEnvironment()) {
        return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative PostgreSQL database connection is unavailable.' }, 503);
      }
      const db = readDatabase();
      if (Array.isArray(db.referralPromoters)) {
        const canonicalTenantId = resolveCanonicalTenantId(tenant.id);
        db.referralPromoters = db.referralPromoters.filter((item: any) => !(item.id === id && (!item.tenantId || resolveCanonicalTenantId(item.tenantId) === canonicalTenantId)));
        await writeDatabase(db);
      }
      return c.json({ success: true, id }, 200);
    } catch (err: any) {
      return c.json({ error: 'PROMOTER_DELETE_FAILED', message: err.message }, 500);
    }
  });
}
