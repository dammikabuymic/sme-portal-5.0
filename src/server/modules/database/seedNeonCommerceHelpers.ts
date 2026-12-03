import { StoreDatabase } from '../../../types';
import { INITIAL_DATABASE } from '../../../data';
import { normalizeCustomId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  SEED_PAYMENTS,
  SEED_PAYMENT_AUDIT_LOGS,
  SEED_SHIPMENTS,
  normalizeBadgesString
} from '../../database/seedManifest';
import { seedPromotionsDomainTables } from './seedNeonPromotionsHelper';

export async function seedCommercialDomainTables(
  neonSql: any,
  freshSeed: StoreDatabase,
  insertedCounts: Record<string, number>
): Promise<void> {
  // 4. Categories (parent FK for products)
  const categoriesToSeed = Array.isArray(freshSeed.categories) && freshSeed.categories.length > 0
    ? freshSeed.categories
    : (INITIAL_DATABASE.categories || []);
  for (const cat of categoriesToSeed) {
    const catAny: any = cat;
    const isSampleSeed = Boolean(catAny.isSampleSeed ?? catAny.is_sample_seed ?? false);
    const seedIndustryId = catAny.seedIndustryId || catAny.seed_industry_id || null;
    const seedIdentifier = catAny.seedIdentifier || catAny.seed_identifier || null;
    const isCustomized = Boolean(catAny.isCustomized ?? catAny.is_customized ?? false);
    try {
      await neonSql`
        INSERT INTO categories (id, custom_id, tenant_id, name, description, image, icon, visual_type, is_sample_seed, seed_industry_id, seed_identifier, is_customized)
        VALUES (
          ${cat.id},
          ${normalizeCustomId(cat.customId) || null},
          ${resolveCanonicalTenantId(cat.tenantId)},
          ${JSON.stringify(typeof cat.name === 'string' ? { en: cat.name } : cat.name)},
          ${JSON.stringify(typeof cat.description === 'string' ? { en: cat.description } : (cat.description || { en: '' }))},
          ${cat.image || null},
          ${cat.icon || null},
          ${cat.visualType || 'icon'},
          ${isSampleSeed},
          ${seedIndustryId},
          ${seedIdentifier},
          ${isCustomized}
        )
        ON CONFLICT (id) DO NOTHING
      `;
    } catch {
      await neonSql`
        INSERT INTO categories (id, custom_id, tenant_id, name, description, image)
        VALUES (
          ${cat.id},
          ${normalizeCustomId(cat.customId) || null},
          ${resolveCanonicalTenantId(cat.tenantId)},
          ${JSON.stringify(typeof cat.name === 'string' ? { en: cat.name } : cat.name)},
          ${JSON.stringify(typeof cat.description === 'string' ? { en: cat.description } : (cat.description || { en: '' }))},
          ${cat.image || null}
        )
        ON CONFLICT (id) DO NOTHING
      `;
    }
    insertedCounts.categories++;
  }

  // 5. Products (depends on categories & tenants)
  const productsToSeed = Array.isArray(freshSeed.products) && freshSeed.products.length > 0
    ? freshSeed.products
    : (INITIAL_DATABASE.products || []);
  for (const prod of productsToSeed) {
    const prodAny: any = prod;
    const isSampleSeed = Boolean(prodAny.isSampleSeed ?? prodAny.is_sample_seed ?? false);
    const seedIndustryId = prodAny.seedIndustryId || prodAny.seed_industry_id || null;
    const seedIdentifier = prodAny.seedIdentifier || prodAny.seed_identifier || null;
    const isCustomized = Boolean(prodAny.isCustomized ?? prodAny.is_customized ?? false);
    try {
      await neonSql`
        INSERT INTO products (id, custom_id, tenant_id, name, description, category_id, price, discount_price, images, stock, is_featured, rating, reviews, sku, weight, variants, attributes, notes, additional_info, badges, is_sample_seed, seed_industry_id, seed_identifier, is_customized)
        VALUES (
          ${prod.id},
          ${normalizeCustomId(prod.customId) || null},
          ${resolveCanonicalTenantId(prod.tenantId)},
          ${JSON.stringify(typeof prod.name === 'string' ? { en: prod.name } : prod.name)},
          ${JSON.stringify(typeof prod.description === 'string' ? { en: prod.description } : (prod.description || { en: '' }))},
          ${prod.categoryId || null},
          ${prod.price},
          ${prod.discountPrice || null},
          ${JSON.stringify(prod.images || [])},
          ${prod.stock},
          ${prod.isFeatured !== false},
          ${prod.rating || 0},
          ${JSON.stringify(prod.reviews || [])},
          ${prod.sku || null},
          ${prod.weight || null},
          ${JSON.stringify(prod.variants || [])},
          ${JSON.stringify(prod.attributes || null)},
          ${JSON.stringify(prod.notes || null)},
          ${JSON.stringify(prod.additionalInfo || null)},
          ${normalizeBadgesString(prod.badges)},
          ${isSampleSeed},
          ${seedIndustryId},
          ${seedIdentifier},
          ${isCustomized}
        )
        ON CONFLICT (id) DO NOTHING
      `;
    } catch {
      await neonSql`
        INSERT INTO products (id, custom_id, tenant_id, name, description, category_id, price, discount_price, images, stock, is_featured, rating, reviews, sku, weight, variants, attributes, notes, additional_info, badges)
        VALUES (
          ${prod.id},
          ${normalizeCustomId(prod.customId) || null},
          ${resolveCanonicalTenantId(prod.tenantId)},
          ${JSON.stringify(typeof prod.name === 'string' ? { en: prod.name } : prod.name)},
          ${JSON.stringify(typeof prod.description === 'string' ? { en: prod.description } : (prod.description || { en: '' }))},
          ${prod.categoryId || null},
          ${prod.price},
          ${prod.discountPrice || null},
          ${JSON.stringify(prod.images || [])},
          ${prod.stock},
          ${prod.isFeatured !== false},
          ${prod.rating || 0},
          ${JSON.stringify(prod.reviews || [])},
          ${prod.sku || null},
          ${prod.weight || null},
          ${JSON.stringify(prod.variants || [])},
          ${JSON.stringify(prod.attributes || null)},
          ${JSON.stringify(prod.notes || null)},
          ${JSON.stringify(prod.additionalInfo || null)},
          ${normalizeBadgesString(prod.badges)}
        )
        ON CONFLICT (id) DO NOTHING
      `;
    }
    insertedCounts.products++;
  }

  // 6. Customers (05_customer_seed.sql — MUST precede referral_tracking)
  const seededCustomerIds = new Set<string>();
  const customersToSeed = Array.isArray(freshSeed.customers) && freshSeed.customers.length > 0
    ? freshSeed.customers
    : (INITIAL_DATABASE.customers || []);
  for (const cust of customersToSeed) {
    const c: any = cust;
    await neonSql`
      INSERT INTO customers (id, tenant_id, name, first_name, surname, email, phone, address, addr_home_no, addr_street, addr_line1, addr_line2, postal_code, wishlist, risk_score, is_blacklisted, created_at)
      VALUES (
        ${c.id},
        ${resolveCanonicalTenantId(c.tenantId)},
        ${c.name},
        ${c.firstName || (c.name ? String(c.name).split(' ')[0] : null)},
        ${c.surname || null},
        ${c.email},
        ${c.phone || null},
        ${c.address || null},
        ${c.addrHomeNo || null},
        ${c.addrStreet || null},
        ${c.addrLine1 || null},
        ${c.addrLine2 || null},
        ${c.postalCode || null},
        ${JSON.stringify(c.wishlist || [])},
        ${c.riskScore || null},
        ${c.isBlacklisted || false},
        ${c.createdAt ? new Date(c.createdAt) : new Date()}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    seededCustomerIds.add(c.id);
    insertedCounts.customers++;
  }

  // 7. Orders (06_sales_seed.sql — MUST precede payments, shipments, payment_audit_logs, referral_tracking)
  const seededOrderIds = new Set<string>();
  const ordersToSeed = Array.isArray(freshSeed.orders) && freshSeed.orders.length > 0
    ? freshSeed.orders
    : (INITIAL_DATABASE.orders || []);
  for (const ord of ordersToSeed) {
    const o: any = ord;
    await neonSql`
      INSERT INTO orders (id, tenant_id, customer_name, customer_first_name, customer_surname, customer_email, customer_phone, items, total, status, shipping_address, district, courier, tracking_number, notes, payment_method, shipping_fee, coupon_code, payment_status, fulfillment_status, last_courier_update, risk_score, is_blacklisted, created_at)
      VALUES (
        ${o.id},
        ${resolveCanonicalTenantId(o.tenantId)},
        ${o.customerName},
        ${o.customerFirstName || (o.customerName ? String(o.customerName).split(' ')[0] : null)},
        ${o.customerSurname || null},
        ${o.customerEmail},
        ${o.customerPhone || null},
        ${JSON.stringify(o.items)},
        ${o.total},
        ${o.status},
        ${o.shippingAddress},
        ${o.district},
        ${o.courier || null},
        ${o.trackingNumber || null},
        ${o.notes || null},
        ${o.paymentMethod},
        ${o.shippingFee},
        ${o.couponCode || null},
        ${o.payment_status || 'pending'},
        ${o.fulfillment_status || 'pending_acceptance'},
        ${o.last_courier_update || null},
        ${o.riskScore || null},
        ${o.isBlacklisted || false},
        ${o.createdAt ? new Date(o.createdAt) : new Date()}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    seededOrderIds.add(o.id);
    insertedCounts.orders++;
  }

  // 8. Payments & Shipments (06_sales_seed.sql — depends on orders)
  const seededPaymentIds = new Set<string>();
  const paymentsToSeed = Array.isArray(freshSeed.payments) && freshSeed.payments.length > 0
    ? freshSeed.payments
    : SEED_PAYMENTS;
  for (const pay of paymentsToSeed) {
    if (!seededOrderIds.has(pay.orderId)) continue;
    try {
      await neonSql`
        INSERT INTO payments (id, payment_id, order_id, tenant_id, provider, transaction_id, amount, currency, normalized_status, idempotency_key)
        VALUES (
          ${pay.id},
          ${pay.paymentId || pay.id},
          ${pay.orderId},
          ${resolveCanonicalTenantId(pay.tenantId)},
          ${pay.provider},
          ${pay.transactionId || null},
          ${Number(pay.amount || 0)},
          ${pay.currency || 'LKR'},
          ${pay.normalizedStatus || 'CREATED'},
          ${pay.idempotencyKey || null}
        )
        ON CONFLICT (id) DO NOTHING
      `;
      seededPaymentIds.add(pay.paymentId || pay.id);
      insertedCounts.payments++;
    } catch {}
  }

  const shipmentsToSeed = Array.isArray(freshSeed.shipments) && freshSeed.shipments.length > 0
    ? freshSeed.shipments
    : SEED_SHIPMENTS;
  for (const shp of shipmentsToSeed) {
    if (!seededOrderIds.has(shp.orderId)) continue;
    try {
      await neonSql`
        INSERT INTO shipments (id, shipment_id, order_id, tenant_id, provider, tracking_number, tracking_url, status, shipping_cost_lkr, is_cod, cod_amount_lkr)
        VALUES (
          ${shp.id},
          ${shp.shipmentId || shp.id},
          ${shp.orderId},
          ${resolveCanonicalTenantId(shp.tenantId)},
          ${shp.provider},
          ${shp.trackingNumber},
          ${shp.trackingUrl || null},
          ${shp.status || 'PENDING'},
          ${Number(shp.shippingCostLkr || 0)},
          ${Boolean(shp.isCod)},
          ${Number(shp.codAmountLkr || 0)}
        )
        ON CONFLICT (id) DO NOTHING
      `;
      insertedCounts.shipments++;
    } catch {}
  }

  // 9. Payment Audit Logs (11_audit_seed.sql — depends on payments & orders)
  const paymentAuditLogsToSeed = Array.isArray(freshSeed.paymentAuditLogs) && freshSeed.paymentAuditLogs.length > 0
    ? freshSeed.paymentAuditLogs
    : SEED_PAYMENT_AUDIT_LOGS;
  for (const pal of paymentAuditLogsToSeed) {
    if (!seededOrderIds.has(pal.orderId) || !seededPaymentIds.has(pal.paymentId)) continue;
    try {
      await neonSql`
        INSERT INTO payment_audit_logs (id, audit_uid, payment_id, order_id, tenant_id, previous_state, new_state, provider_id, transaction_id, actor, reason)
        VALUES (
          ${pal.id},
          ${pal.auditUid || pal.id},
          ${pal.paymentId},
          ${pal.orderId},
          ${resolveCanonicalTenantId(pal.tenantId)},
          ${pal.previousState},
          ${pal.newState},
          ${pal.providerId},
          ${pal.transactionId || null},
          ${pal.actor || 'SYSTEM'},
          ${pal.reason || null}
        )
        ON CONFLICT (id) DO NOTHING
      `;
      insertedCounts.payment_audit_logs++;
    } catch {}
  }

  await seedPromotionsDomainTables(neonSql, freshSeed, insertedCounts, seededCustomerIds, seededOrderIds);
}
