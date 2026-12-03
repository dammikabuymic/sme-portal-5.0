import { Hono } from 'hono';
import { readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import {
  tenantContextMiddleware,
  TenantContext,
  HonoTenantEnv,
  resolveTenantOnboardingState,
  requireOnboardingCompleted,
  rejectSuperAdminBusinessOp
} from '../../middleware/tenantGuard';
import { isProductionEnvironment } from '../../core/environment';
import {
  generatePromotionEventId,
  normalizeCustomId,
  isDuplicateCustomId,
  resolveCanonicalTenantId,
  CANONICAL_DEFAULT_TENANT_ID
} from '../../../utils/idGenerator';
import { resolveBannerQuota, countActiveTenantBanners } from '../../../utils/bannerQuota';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';

export function registerPromotionEventRoutes(router: Hono<HonoTenantEnv>): void {
  router.get('/promotion-events', tenantContextMiddleware, async (c) => {
    const tenant = c.get('tenant') as TenantContext;
    const callerRole = (c.get('jwtPayload') as any)?.role;
    if (callerRole !== 'SuperAdmin') {
      const onboardingResolution = await resolveTenantOnboardingState(tenant.id);
      if (onboardingResolution.unavailable) {
        c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return c.json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          reason: onboardingResolution.reason,
          message: onboardingResolution.message
        }, 503);
      }
      if (!onboardingResolution.completed) {
        c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return c.json({
          success: true,
          storefrontSetupRequired: true,
          promotionEvents: []
        }, 200);
      }
    }
    try {
      const neonSql = getNeonSql();
      if (isUseNeon() && neonSql) {
        try {
          const dbTenantId = resolveCanonicalTenantId(tenant.id);
          const rows = await neonSql`
            SELECT * FROM promotion_events WHERE tenant_id = ${dbTenantId} ORDER BY created_at DESC;
          `;
          const promotionEvents = rows.map((ev: any) => ({
            id: ev.id,
            customId: ev.custom_id || undefined,
            title: typeof ev.title === 'string' ? JSON.parse(ev.title) : ev.title,
            subtitle: ev.subtitle ? (typeof ev.subtitle === 'string' ? JSON.parse(ev.subtitle) : ev.subtitle) : undefined,
            message: ev.message ? (typeof ev.message === 'string' ? JSON.parse(ev.message) : ev.message) : undefined,
            badge: ev.badge ? (typeof ev.badge === 'string' ? JSON.parse(ev.badge) : ev.badge) : undefined,
            bannerImage: ev.banner_image || undefined,
            couponCode: ev.coupon_code || undefined,
            promoterId: ev.promoter_id || undefined,
            startDate: ev.start_date ? new Date(ev.start_date).toISOString() : undefined,
            endDate: ev.end_date ? new Date(ev.end_date).toISOString() : undefined,
            isActive: ev.is_active !== false,
            targetPage: ev.target_page || 'all',
            bgGradient: ev.bg_gradient || undefined,
            textColor: ev.text_color || undefined,
            linkUrl: ev.link_url || undefined,
            createdAt: ev.created_at ? new Date(ev.created_at).toISOString() : undefined,
            tenantId: ev.tenant_id || tenant.id
          }));
          return c.json({ success: true, promotionEvents }, 200);
        } catch (err: any) {
          if (isProductionEnvironment()) throw err;
        }
      } else if (isProductionEnvironment()) {
        return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative PostgreSQL database connection is unavailable.' }, 503);
      }

      const db = readDatabase();
      const canonicalTenantId = resolveCanonicalTenantId(tenant.id);
      const isDefaultTenant = canonicalTenantId === CANONICAL_DEFAULT_TENANT_ID;
      const promotionEvents = (db.announcements || []).filter((item: any) =>
        !item.tenantId ? isDefaultTenant : resolveCanonicalTenantId(item.tenantId) === canonicalTenantId
      );
      return c.json({ success: true, promotionEvents }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_PROMOTION_EVENTS_FAILED', message: err.message }, 500);
    }
  });

  const savePromotionEventHandler = async (c: any, explicitId?: string) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid promotion event JSON payload.' }, 400);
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
    const id = explicitId || body.id || generatePromotionEventId();
    const customId = normalizeCustomId(body.customId);

    const db = readDatabase();
    if (!Array.isArray(db.announcements)) db.announcements = [];

    if (customId && isDuplicateCustomId(db.announcements, customId, id, tenant.id)) {
      return c.json({
        error: 'DUPLICATE_CUSTOM_ID',
        message: `Promotion event custom ID '${customId}' is already assigned in this store.`
      }, 409);
    }

    const willBeActive = body.isActive !== false;
    if (willBeActive) {
      const tenantConfig = await ConfigurationRepository.getConfig(tenant.id).catch(() => ({}));
      const quota = resolveBannerQuota({ tenant, config: tenantConfig });
      if (!quota.isUnlimited) {
        const activeCount = countActiveTenantBanners(db.announcements, tenant.id, id);
        if (activeCount >= quota.maxBanners) {
          return c.json({
            success: false,
            code: 'BANNER_QUOTA_EXCEEDED',
            error: 'BANNER_QUOTA_EXCEEDED',
            limit: quota.maxBanners,
            activeCount,
            message: `Active promotional banner limit reached (${activeCount}/${quota.maxBanners}). Upgrade your subscription or archive an existing banner to publish a new one.`
          }, 403);
        }
      }
    }

    const existing = db.announcements.find((item: any) => item.id === id);
    const normalizeLoc = (v: any) => (v === undefined || v === null ? undefined : typeof v === 'string' ? { en: v } : v);
    const entity = {
      ...(existing || {}),
      ...body,
      id,
      customId,
      title: normalizeLoc(body.title) || existing?.title || { en: 'Promotion Event' },
      subtitle: normalizeLoc(body.subtitle) ?? existing?.subtitle,
      message: normalizeLoc(body.message ?? body.ctaText) ?? existing?.message,
      ctaText: normalizeLoc(body.ctaText ?? body.message) ?? existing?.ctaText,
      badge: normalizeLoc(body.badge) ?? existing?.badge,
      bannerImage: body.bannerImage || existing?.bannerImage,
      bgGradient: body.bgGradient || existing?.bgGradient,
      textColor: body.textColor || existing?.textColor,
      linkUrl: body.linkUrl || existing?.linkUrl,
      isActive: willBeActive,
      targetPage: body.targetPage || existing?.targetPage || 'all',
      createdAt: existing?.createdAt || body.createdAt || new Date().toISOString(),
      tenantId: tenant.id
    };

    const neonSql = getNeonSql();
    if (isUseNeon() && neonSql) {
      try {
        const dbTenantId = resolveCanonicalTenantId(tenant.id);
        if (customId) {
          const dupRows = await neonSql`
            SELECT id FROM promotion_events
            WHERE tenant_id = ${dbTenantId} AND UPPER(custom_id) = ${customId} AND id != ${id}
            LIMIT 1;
          `;
          if (dupRows && dupRows.length > 0) {
            return c.json({
              error: 'DUPLICATE_CUSTOM_ID',
              message: `Promotion event custom ID '${customId}' is already assigned in this store.`
            }, 409);
          }
        }

        if (willBeActive) {
          const tenantConfig = await ConfigurationRepository.getConfig(tenant.id).catch(() => ({}));
          const quota = resolveBannerQuota({ tenant, config: tenantConfig });
          if (!quota.isUnlimited) {
            const activeNeonRows = await neonSql`
              SELECT COUNT(*)::int as count FROM promotion_events
              WHERE tenant_id = ${dbTenantId} AND is_active = TRUE AND id != ${id};
            `;
            const activeCount = Number(activeNeonRows?.[0]?.count || 0);
            if (activeCount >= quota.maxBanners) {
              return c.json({
                success: false,
                code: 'BANNER_QUOTA_EXCEEDED',
                error: 'BANNER_QUOTA_EXCEEDED',
                limit: quota.maxBanners,
                activeCount,
                message: `Active promotional banner limit reached (${activeCount}/${quota.maxBanners}). Upgrade your subscription or archive an existing banner to publish a new one.`
              }, 403);
            }
          }
        }

        await neonSql`
          INSERT INTO promotion_events (
            id, custom_id, tenant_id, title, subtitle, message, badge,
            banner_image, coupon_code, promoter_id, start_date, end_date,
            is_active, target_page, bg_gradient, text_color, link_url,
            created_at, updated_at
          ) VALUES (
            ${id},
            ${customId || null},
            ${dbTenantId},
            ${JSON.stringify(entity.title)},
            ${entity.subtitle ? JSON.stringify(entity.subtitle) : null},
            ${entity.message ? JSON.stringify(entity.message) : null},
            ${entity.badge ? JSON.stringify(entity.badge) : null},
            ${entity.bannerImage || null},
            ${entity.couponCode || null},
            ${entity.promoterId || null},
            ${entity.startDate ? new Date(entity.startDate) : null},
            ${entity.endDate ? new Date(entity.endDate) : null},
            ${entity.isActive},
            ${entity.targetPage},
            ${entity.bgGradient || null},
            ${entity.textColor || null},
            ${entity.linkUrl || null},
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO UPDATE SET
            custom_id = EXCLUDED.custom_id,
            title = EXCLUDED.title,
            subtitle = EXCLUDED.subtitle,
            message = EXCLUDED.message,
            badge = EXCLUDED.badge,
            banner_image = EXCLUDED.banner_image,
            coupon_code = EXCLUDED.coupon_code,
            promoter_id = EXCLUDED.promoter_id,
            start_date = EXCLUDED.start_date,
            end_date = EXCLUDED.end_date,
            is_active = EXCLUDED.is_active,
            target_page = EXCLUDED.target_page,
            bg_gradient = EXCLUDED.bg_gradient,
            text_color = EXCLUDED.text_color,
            link_url = EXCLUDED.link_url,
            updated_at = CURRENT_TIMESTAMP;
        `;
      } catch (err: any) {
        if (isProductionEnvironment()) {
          return c.json({ error: 'PROMOTION_EVENT_SAVE_FAILED', message: err.message }, 500);
        }
        console.warn('[CouponsRouter] Neon promotion_events save warning:', err.message);
      }
    } else if (isProductionEnvironment()) {
      return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative PostgreSQL database connection is unavailable.' }, 503);
    }

    const idx = db.announcements.findIndex((item: any) => item.id === id);
    if (idx >= 0) db.announcements[idx] = entity;
    else db.announcements.unshift(entity);
    await writeDatabase(db);

    return c.json({ success: true, promotionEvent: entity }, isEdit ? 200 : 201);
  };

  router.post('/promotion-events', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant promotion operations.'), requireOnboardingCompleted(), tenantContextMiddleware, (c) => savePromotionEventHandler(c));
  router.put('/promotion-events/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant promotion operations.'), requireOnboardingCompleted(), tenantContextMiddleware, (c) => savePromotionEventHandler(c, c.req.param('id')));

  router.delete('/promotion-events/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant promotion operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    const tenant = c.get('tenant') as TenantContext;
    try {
      const neonSql = getNeonSql();
      if (isUseNeon() && neonSql) {
        const dbTenantId = resolveCanonicalTenantId(tenant.id);
        await neonSql`DELETE FROM promotion_events WHERE id = ${id} AND tenant_id = ${dbTenantId};`;
      } else if (isProductionEnvironment()) {
        return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative PostgreSQL database connection is unavailable.' }, 503);
      }
      const db = readDatabase();
      if (Array.isArray(db.announcements)) {
        const canonicalTenantId = resolveCanonicalTenantId(tenant.id);
        db.announcements = db.announcements.filter((item: any) => !(item.id === id && (!item.tenantId || resolveCanonicalTenantId(item.tenantId) === canonicalTenantId)));
        await writeDatabase(db);
      }
      return c.json({ success: true, id }, 200);
    } catch (err: any) {
      return c.json({ error: 'PROMOTION_EVENT_DELETE_FAILED', message: err.message }, 500);
    }
  });
}
