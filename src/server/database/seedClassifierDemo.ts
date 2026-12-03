import { INITIAL_DATABASE } from '../../data';
import {
  normalizeCustomId,
  resolveCanonicalTenantId
} from '../../utils/idGenerator';
import {
  SEED_PAYMENTS,
  SEED_PAYMENT_AUDIT_LOGS,
  SEED_SHIPMENTS,
  normalizeBadgesString,
  toVarcharText
} from './seedManifest';

/**
 * 2. DEMO / TEST DATA SEEDING
 * Sample catalog, demo orders, payments, shipments, customers, promotions & audit logs.
 * EXCLUSIVELY used for test/development environments.
 * STRICTLY FORBIDDEN to execute on production database migrations.
 */
export async function seedDemoTestData(sql: any): Promise<{ applied: boolean; counts: Record<string, number> }> {
  console.log('[Seed Architecture] Applying DEMO / TEST DATA (Categories, Products, Sample Orders)...');
  const counts: Record<string, number> = {
    categories: 0,
    products: 0,
    customers: 0,
    orders: 0,
    payments: 0,
    shipments: 0,
    coupons: 0,
    referral_promoters: 0,
    promotion_events: 0,
    referral_tracking: 0,
    glossary: 0,
    audit_logs: 0,
    payment_audit_logs: 0
  };

  // A. Demo Categories (04_catalog_seed.sql)
  if (Array.isArray(INITIAL_DATABASE.categories)) {
    for (const cat of INITIAL_DATABASE.categories) {
      await sql`
        INSERT INTO categories (id, custom_id, name, description, image, tenant_id)
        VALUES (${cat.id}, ${normalizeCustomId(cat.customId) || null}, ${JSON.stringify(cat.name)}, ${JSON.stringify(cat.description || '')}, ${cat.image || ''}, ${resolveCanonicalTenantId(cat.tenantId)})
        ON CONFLICT (id) DO NOTHING;
      `;
      counts.categories++;
    }
  }

  // B. Demo Products (04_catalog_seed.sql)
  if (Array.isArray(INITIAL_DATABASE.products)) {
    for (const prod of INITIAL_DATABASE.products) {
      await sql`
        INSERT INTO products (
          id, custom_id, name, description, category_id, price, discount_price, images, stock,
          is_featured, rating, reviews, sku, weight, variants, attributes, notes,
          additional_info, badges, tenant_id
        )
        VALUES (
          ${prod.id}, ${normalizeCustomId(prod.customId) || null}, ${JSON.stringify(prod.name)}, ${JSON.stringify(prod.description || '')},
          ${prod.categoryId}, ${prod.price}, ${prod.discountPrice || null},
          ${JSON.stringify(prod.images || [])}, ${prod.stock ?? 10}, ${prod.isFeatured ?? false},
          ${prod.rating || 5}, ${JSON.stringify(prod.reviews || [])}, ${prod.sku || `SKU-${prod.id}`},
          ${prod.weight || null}, ${JSON.stringify(prod.variants || [])},
          ${JSON.stringify(prod.attributes || {})}, ${JSON.stringify(prod.notes || '')},
          ${JSON.stringify(prod.additionalInfo || {})}, ${normalizeBadgesString(prod.badges)}, ${resolveCanonicalTenantId(prod.tenantId)}
        )
        ON CONFLICT (id) DO NOTHING;
      `;
      counts.products++;
    }
  }

  // C. Demo Customers (05_customer_seed.sql)
  for (const cust of INITIAL_DATABASE.customers || []) {
    const c: any = cust;
    await sql`
      INSERT INTO customers (id, name, first_name, surname, email, phone, address, wishlist, risk_score, is_blacklisted, tenant_id)
      VALUES (
        ${c.id}, ${c.name}, ${c.firstName || null}, ${c.surname || null}, ${c.email},
        ${c.phone || null}, ${c.address || null}, ${JSON.stringify(c.wishlist || [])},
        ${c.riskScore || 0}, ${Boolean(c.isBlacklisted)}, ${resolveCanonicalTenantId(c.tenantId)}
      )
      ON CONFLICT (id) DO NOTHING;
    `;
    counts.customers++;
  }

  // D. Demo Orders, Payments & Shipments (06_sales_seed.sql)
  for (const ord of INITIAL_DATABASE.orders || []) {
    const o: any = ord;
    await sql`
      INSERT INTO orders (
        id, customer_name, customer_first_name, customer_surname, customer_email, customer_phone,
        items, total, status, shipping_address, district, courier, tracking_number,
        payment_method, shipping_fee, payment_status, fulfillment_status, tenant_id
      )
      VALUES (
        ${o.id}, ${o.customerName}, ${o.customerFirstName || null}, ${o.customerSurname || null},
        ${o.customerEmail}, ${o.customerPhone || null}, ${JSON.stringify(o.items || [])},
        ${o.total}, ${o.status}, ${o.shippingAddress}, ${o.district},
        ${o.courier || null}, ${o.trackingNumber || null}, ${o.paymentMethod || 'cod'},
        ${o.shippingFee || 0}, ${o.payment_status || 'PENDING'}, ${o.fulfillment_status || 'accepted'},
        ${resolveCanonicalTenantId(o.tenantId)}
      )
      ON CONFLICT (id) DO NOTHING;
    `;
    counts.orders++;
  }

  for (const pay of SEED_PAYMENTS) {
    try {
      await sql`
        INSERT INTO payments (id, payment_id, order_id, tenant_id, provider, transaction_id, amount, currency, normalized_status, idempotency_key)
        VALUES (${pay.id}, ${pay.paymentId}, ${pay.orderId}, ${pay.tenantId}, ${pay.provider}, ${pay.transactionId}, ${pay.amount}, ${pay.currency}, ${pay.normalizedStatus}, ${pay.idempotencyKey})
        ON CONFLICT (id) DO NOTHING;
      `;
      counts.payments++;
    } catch {}
  }

  for (const shp of SEED_SHIPMENTS) {
    try {
      await sql`
        INSERT INTO shipments (id, shipment_id, order_id, tenant_id, provider, tracking_number, tracking_url, status, shipping_cost_lkr, is_cod, cod_amount_lkr)
        VALUES (${shp.id}, ${shp.shipmentId}, ${shp.orderId}, ${shp.tenantId}, ${shp.provider}, ${shp.trackingNumber}, ${shp.trackingUrl}, ${shp.status}, ${shp.shippingCostLkr}, ${shp.isCod}, ${shp.codAmountLkr})
        ON CONFLICT (id) DO NOTHING;
      `;
      counts.shipments++;
    } catch {}
  }

  // E. Demo Coupons, Referral Promoters, Promotion Events & Referral Tracking (07_promotion_seed.sql)
  for (const c of INITIAL_DATABASE.coupons || []) {
    const couponAny: any = c;
    await sql`
      INSERT INTO coupons (id, custom_id, code, name, description, discount_type, discount_value, minimum_order_amount, is_active, tenant_id)
      VALUES (
        ${c.id},
        ${normalizeCustomId(c.customId) || null},
        ${c.code},
        ${toVarcharText(c.name, 255)},
        ${toVarcharText(c.description, 2000)},
        ${c.discountType},
        ${c.discountValue},
        ${couponAny.minimumOrderAmount ?? couponAny.minOrderValue ?? 0},
        ${c.isActive !== false},
        ${resolveCanonicalTenantId(couponAny.tenantId)}
      )
      ON CONFLICT (id) DO NOTHING;
    `;
    counts.coupons++;
  }

  for (const p of INITIAL_DATABASE.referralPromoters || []) {
    await sql`
      INSERT INTO referral_promoters (id, custom_id, tenant_id, name, email, mobile_no, referral_code, commission_rate, total_earnings, is_active)
      VALUES (${p.id}, ${normalizeCustomId(p.customId) || null}, ${resolveCanonicalTenantId(p.tenantId)}, ${p.name}, ${p.email || null}, ${p.mobileNo || null}, ${p.referralCode}, ${p.commissionRate || 0}, ${p.totalEarnings || 0}, ${p.isActive !== false})
      ON CONFLICT (id) DO NOTHING;
    `;
    counts.referral_promoters++;
  }

  for (const ev of INITIAL_DATABASE.announcements || []) {
    await sql`
      INSERT INTO promotion_events (id, custom_id, tenant_id, title, subtitle, message, badge, coupon_code, promoter_id, is_active, target_page)
      VALUES (
        ${ev.id},
        ${normalizeCustomId(ev.customId) || null},
        ${resolveCanonicalTenantId(ev.tenantId)},
        ${JSON.stringify(typeof ev.title === 'string' ? { en: ev.title } : ev.title)},
        ${ev.subtitle ? JSON.stringify(typeof ev.subtitle === 'string' ? { en: ev.subtitle } : ev.subtitle) : null},
        ${ev.message ? JSON.stringify(typeof ev.message === 'string' ? { en: ev.message } : ev.message) : null},
        ${ev.badge ? JSON.stringify(typeof ev.badge === 'string' ? { en: ev.badge } : ev.badge) : null},
        ${ev.couponCode || null},
        ${ev.promoterId || null},
        ${ev.isActive !== false},
        ${ev.targetPage || 'all'}
      )
      ON CONFLICT (id) DO NOTHING;
    `;
    counts.promotion_events++;
  }

  for (const rt of INITIAL_DATABASE.referralTracking || []) {
    await sql`
      INSERT INTO referral_tracking (id, promoter_id, customer_id, customer_name, order_id, order_no, order_total, coupon_code, commission_amount, status)
      VALUES (${rt.id}, ${rt.promoterId}, ${rt.customerId || null}, ${rt.customerName || null}, ${rt.orderId}, ${rt.orderNo || null}, ${rt.orderTotal || 0}, ${rt.couponCode || null}, ${rt.commissionAmount || 0}, ${rt.status || 'PENDING'})
      ON CONFLICT (id) DO NOTHING;
    `;
    counts.referral_tracking++;
  }

  // F. Glossary & Audit Logs (10_localization & 11_audit)
  for (const g of INITIAL_DATABASE.glossary || []) {
    await sql`
      INSERT INTO glossary (id, term, definition, category)
      VALUES (${g.id}, ${g.term}, ${JSON.stringify(g.definition)}, ${g.category || null})
      ON CONFLICT (id) DO NOTHING;
    `;
    counts.glossary++;
  }

  for (const a of INITIAL_DATABASE.auditLogs || []) {
    const l: any = a;
    await sql`
      INSERT INTO audit_logs (id, username, action, details, user_email, user_role, tenant_id)
      VALUES (${l.id}, ${l.user || 'System'}, ${l.action}, ${l.details || null}, ${l.userEmail || null}, ${l.userRole || null}, ${resolveCanonicalTenantId(l.tenantId)})
      ON CONFLICT (id) DO NOTHING;
    `;
    counts.audit_logs++;
  }

  for (const pal of SEED_PAYMENT_AUDIT_LOGS) {
    try {
      await sql`
        INSERT INTO payment_audit_logs (id, audit_uid, payment_id, order_id, tenant_id, previous_state, new_state, provider_id, transaction_id, actor, reason)
        VALUES (${pal.id}, ${pal.auditUid}, ${pal.paymentId}, ${pal.orderId}, ${pal.tenantId}, ${pal.previousState}, ${pal.newState}, ${pal.providerId}, ${pal.transactionId}, ${pal.actor}, ${pal.reason})
        ON CONFLICT (id) DO NOTHING;
      `;
      counts.payment_audit_logs++;
    } catch {}
  }

  console.log('[Seed Architecture] DEMO / TEST DATA completed:', counts);
  return { applied: true, counts };
}
