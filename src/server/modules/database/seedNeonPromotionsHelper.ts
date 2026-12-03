import { StoreDatabase } from '../../../types';
import { INITIAL_DATABASE } from '../../../data';
import { normalizeCustomId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { toVarcharText } from '../../database/seedManifest';

export async function seedPromotionsDomainTables(
  neonSql: any,
  freshSeed: StoreDatabase,
  insertedCounts: Record<string, number>,
  seededCustomerIds: Set<string>,
  seededOrderIds: Set<string>
): Promise<void> {
  // 10. Promotions Domain (07_promotion_seed.sql — coupons, referral_promoters -> promotion_events, referral_tracking)
  const couponsToSeed = Array.isArray(freshSeed.coupons) && freshSeed.coupons.length > 0
    ? freshSeed.coupons
    : (INITIAL_DATABASE.coupons || []);
  for (const c of couponsToSeed) {
    const couponAny: any = c;
    await neonSql`
      INSERT INTO coupons (id, custom_id, tenant_id, code, name, description, discount_type, discount_value, minimum_order_amount, usage_limit, usage_count, is_active)
      VALUES (
        ${c.id},
        ${normalizeCustomId(c.customId) || null},
        ${resolveCanonicalTenantId(couponAny.tenantId)},
        ${c.code},
        ${toVarcharText(c.name, 255)},
        ${toVarcharText(c.description, 2000)},
        ${c.discountType},
        ${c.discountValue},
        ${couponAny.minimumOrderAmount ?? couponAny.minOrderValue ?? 0},
        ${c.usageLimit || null},
        ${couponAny.usageCount ?? couponAny.usedCount ?? 0},
        ${c.isActive !== false}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    insertedCounts.coupons++;
  }

  const seededPromoterIds = new Set<string>();
  const promotersToSeed = Array.isArray(freshSeed.referralPromoters) && freshSeed.referralPromoters.length > 0
    ? freshSeed.referralPromoters
    : (INITIAL_DATABASE.referralPromoters || []);
  for (const p of promotersToSeed) {
    await neonSql`
      INSERT INTO referral_promoters (id, custom_id, tenant_id, name, email, mobile_no, referral_code, commission_rate, total_earnings, is_active)
      VALUES (
        ${p.id},
        ${normalizeCustomId(p.customId) || null},
        ${resolveCanonicalTenantId(p.tenantId)},
        ${p.name},
        ${p.email || null},
        ${p.mobileNo || null},
        ${p.referralCode},
        ${p.commissionRate || 0},
        ${p.totalEarnings || 0},
        ${p.isActive !== false}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    seededPromoterIds.add(p.id);
    insertedCounts.referral_promoters++;
  }

  const eventsToSeed = Array.isArray(freshSeed.announcements) && freshSeed.announcements.length > 0
    ? freshSeed.announcements
    : (INITIAL_DATABASE.announcements || []);
  for (const ev of eventsToSeed) {
    const linkedPromoterId = ev.promoterId && seededPromoterIds.has(ev.promoterId) ? ev.promoterId : null;
    await neonSql`
      INSERT INTO promotion_events (id, custom_id, tenant_id, title, subtitle, message, badge, banner_image, coupon_code, promoter_id, start_date, end_date, is_active, target_page, bg_gradient, text_color, link_url)
      VALUES (
        ${ev.id},
        ${normalizeCustomId(ev.customId) || null},
        ${resolveCanonicalTenantId(ev.tenantId)},
        ${JSON.stringify(typeof ev.title === 'string' ? { en: ev.title } : (ev.title || { en: 'Promotion' }))},
        ${ev.subtitle ? JSON.stringify(typeof ev.subtitle === 'string' ? { en: ev.subtitle } : ev.subtitle) : null},
        ${ev.message ? JSON.stringify(typeof ev.message === 'string' ? { en: ev.message } : ev.message) : null},
        ${ev.badge ? JSON.stringify(typeof ev.badge === 'string' ? { en: ev.badge } : ev.badge) : null},
        ${ev.bannerImage || null},
        ${ev.couponCode || null},
        ${linkedPromoterId},
        ${ev.startDate ? new Date(ev.startDate) : null},
        ${ev.endDate ? new Date(ev.endDate) : null},
        ${ev.isActive !== false},
        ${ev.targetPage || 'all'},
        ${ev.bgGradient || null},
        ${ev.textColor || null},
        ${ev.linkUrl || null}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    insertedCounts.promotion_events++;
  }

  const trackingToSeed = Array.isArray(freshSeed.referralTracking) && freshSeed.referralTracking.length > 0
    ? freshSeed.referralTracking
    : (INITIAL_DATABASE.referralTracking || []);
  for (const t of trackingToSeed) {
    if (!t.promoterId || !seededPromoterIds.has(t.promoterId)) continue;
    const linkedCustomerId = t.customerId && seededCustomerIds.has(t.customerId) ? t.customerId : null;
    const linkedOrderId = t.orderId && seededOrderIds.has(t.orderId) ? t.orderId : null;
    await neonSql`
      INSERT INTO referral_tracking (id, promoter_id, customer_id, customer_name, order_id, order_no, order_total, coupon_code, commission_amount, status)
      VALUES (
        ${t.id},
        ${t.promoterId},
        ${linkedCustomerId},
        ${t.customerName || null},
        ${linkedOrderId},
        ${t.orderNo || null},
        ${t.orderTotal || 0},
        ${t.couponCode || null},
        ${t.commissionAmount || 0},
        ${t.status || 'PENDING'}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    insertedCounts.referral_tracking++;
  }
}
