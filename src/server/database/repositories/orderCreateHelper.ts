import { isUseNeon, getNeonSql, getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { isProdEnv, OrderEntity } from './orderQueryHelpers';
import { generateOrderId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { assertStoreOnboardingCompleted, createOnboardingError } from '../../middleware/tenantGuard';
import type { DbTransactionClient } from '../transaction';

export async function createOrderRecord(
  order: Partial<OrderEntity>,
  tenantId: string = 'default-tenant',
  options?: { tx?: DbTransactionClient }
): Promise<OrderEntity> {
  const tx = options?.tx;
  if (isProdEnv() && (!isUseNeon() || (!tx && !getNeonSql()))) {
    throw createOnboardingError(
      503,
      'ONBOARDING_STATUS_UNAVAILABLE',
      'FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.',
      'DB_UNAVAILABLE'
    );
  }
  await assertStoreOnboardingCompleted(tenantId, 'creating orders', tx);

  const id = order.id || generateOrderId();
  const customerFirstName = order.customerFirstName || (order.customerName ? order.customerName.split(' ')[0] : 'Valued');
  const customerSurname = order.customerSurname || (order.customerName && order.customerName.includes(' ') ? order.customerName.split(' ').slice(1).join(' ') : 'Customer');
  const customerName = order.customerName || `${customerFirstName} ${customerSurname}`.trim();
  const customerEmail = order.customerEmail || 'guest@example.com';
  const customerPhone = order.customerPhone || '';
  const itemsJson = Array.isArray(order.items) ? order.items : [];
  const total = Number(order.total || 0);
  const status = order.status || 'pending';
  const addrHomeNo = order.addrHomeNo || '';
  const addrStreet = order.addrStreet || '';
  const addrLine1 = order.addrLine1 || '';
  const addrLine2 = order.addrLine2 || '';
  const postalCode = order.postalCode || '';
  const shippingAddress = order.shippingAddress || (addrHomeNo || addrStreet ? `${addrHomeNo}, ${addrStreet}, ${addrLine1}${addrLine2 ? ', ' + addrLine2 : ''}, Postal Code: ${postalCode}` : 'Store Pickup');
  const district = order.district || 'Colombo';
  const courier = order.courier || '';
  const trackingNumber = order.trackingNumber || '';
  const notes = order.notes || '';
  const paymentMethod = order.paymentMethod || 'cod';
  const shippingFee = Number(order.shippingFee || 0);
  const couponCode = order.couponCode || null;
  const payment_status = order.payment_status || (paymentMethod === 'cod' ? 'pending' : 'verified');
  const fulfillment_status = order.fulfillment_status || 'pending_acceptance';
  const riskScore = Number(order.riskScore || 0);
  const isBlacklisted = Boolean(order.isBlacklisted);
  const statusHistoryJson = Array.isArray(order.statusHistory) ? order.statusHistory : [{
    status,
    fulfillment_status,
    timestamp: new Date().toISOString(),
    note: 'Order placed'
  }];
  const now = order.createdAt || new Date().toISOString();

  const entity: OrderEntity = {
    id,
    userId: order.userId,
    customerName,
    customerFirstName,
    customerSurname,
    customerEmail,
    customerPhone,
    items: itemsJson,
    total,
    status,
    shippingAddress,
    addrHomeNo,
    addrStreet,
    addrLine1,
    addrLine2,
    postalCode,
    district,
    courier,
    trackingNumber,
    notes,
    paymentMethod,
    shippingFee,
    couponCode: couponCode || undefined,
    payment_status,
    bankSlipUrl: order.bankSlipUrl,
    bankSlipTiming: order.bankSlipTiming,
    bankSlipUploadedAt: order.bankSlipUploadedAt,
    bankSlipDetails: order.bankSlipDetails,
    fulfillment_status,
    riskScore,
    isBlacklisted,
    statusHistory: statusHistoryJson,
    tenantId,
    createdAt: now
  };

  if (isUseNeon() && (tx || getNeonSql())) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      if (tx) {
        await tx.query(
          `INSERT INTO orders (
            id, user_id, customer_name, customer_first_name, customer_surname, customer_email, customer_phone, items,
            total, status, shipping_address, addr_home_no, addr_street, addr_line1, addr_line2, postal_code,
            district, courier, tracking_number, notes, payment_method, shipping_fee,
            coupon_code, payment_status, bank_slip_url, bank_slip_timing, bank_slip_uploaded_at, bank_slip_details,
            fulfillment_status, risk_score,
            is_blacklisted, status_history, tenant_id, created_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8,
            $9, $10, $11, $12, $13, $14, $15, $16,
            $17, $18, $19, $20, $21, $22,
            $23, $24, $25, $26, $27, $28,
            $29, $30, $31, $32, $33, CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO UPDATE SET
            user_id = COALESCE(EXCLUDED.user_id, orders.user_id),
            status = CASE 
              WHEN UPPER(COALESCE(orders.payment_status, '')) IN ('PAID', 'VERIFIED', 'COMPLETED') OR orders.status IN ('processing', 'completed', 'delivered') THEN orders.status 
              ELSE EXCLUDED.status 
            END,
            payment_status = CASE 
              WHEN UPPER(COALESCE(orders.payment_status, '')) IN ('PAID', 'VERIFIED', 'COMPLETED') THEN orders.payment_status 
              ELSE EXCLUDED.payment_status 
            END,
            bank_slip_url = COALESCE(EXCLUDED.bank_slip_url, orders.bank_slip_url),
            bank_slip_timing = COALESCE(EXCLUDED.bank_slip_timing, orders.bank_slip_timing),
            bank_slip_uploaded_at = COALESCE(EXCLUDED.bank_slip_uploaded_at, orders.bank_slip_uploaded_at),
            bank_slip_details = COALESCE(EXCLUDED.bank_slip_details, orders.bank_slip_details),
            fulfillment_status = CASE 
              WHEN orders.fulfillment_status IN ('fulfilled', 'shipped', 'dispatched') THEN orders.fulfillment_status 
              ELSE EXCLUDED.fulfillment_status 
            END,
            courier = COALESCE(NULLIF(EXCLUDED.courier, ''), orders.courier),
            tracking_number = COALESCE(NULLIF(EXCLUDED.tracking_number, ''), orders.tracking_number);`,
          [
            id,
            order.userId || null,
            customerName,
            customerFirstName,
            customerSurname,
            customerEmail,
            customerPhone,
            JSON.stringify(itemsJson),
            total,
            status,
            shippingAddress,
            addrHomeNo,
            addrStreet,
            addrLine1,
            addrLine2,
            postalCode,
            district,
            courier,
            trackingNumber,
            notes,
            paymentMethod,
            shippingFee,
            couponCode,
            payment_status,
            order.bankSlipUrl || null,
            order.bankSlipTiming || null,
            order.bankSlipUploadedAt || null,
            order.bankSlipDetails ? JSON.stringify(order.bankSlipDetails) : null,
            fulfillment_status,
            riskScore,
            isBlacklisted,
            JSON.stringify(statusHistoryJson),
            dbTenantId
          ]
        );
      } else {
        await neonSql`
          INSERT INTO orders (
            id, user_id, customer_name, customer_first_name, customer_surname, customer_email, customer_phone, items,
            total, status, shipping_address, addr_home_no, addr_street, addr_line1, addr_line2, postal_code,
            district, courier, tracking_number, notes, payment_method, shipping_fee,
            coupon_code, payment_status, bank_slip_url, bank_slip_timing, bank_slip_uploaded_at, bank_slip_details,
            fulfillment_status, risk_score,
            is_blacklisted, status_history, tenant_id, created_at
          ) VALUES (
            ${id}, ${order.userId || null}, ${customerName}, ${customerFirstName}, ${customerSurname}, ${customerEmail}, ${customerPhone}, ${JSON.stringify(itemsJson)},
            ${total}, ${status}, ${shippingAddress}, ${addrHomeNo}, ${addrStreet}, ${addrLine1}, ${addrLine2}, ${postalCode},
            ${district}, ${courier}, ${trackingNumber}, ${notes}, ${paymentMethod}, ${shippingFee},
            ${couponCode}, ${payment_status}, ${order.bankSlipUrl || null}, ${order.bankSlipTiming || null},
            ${order.bankSlipUploadedAt || null}, ${order.bankSlipDetails ? JSON.stringify(order.bankSlipDetails) : null},
            ${fulfillment_status}, ${riskScore},
            ${isBlacklisted}, ${JSON.stringify(statusHistoryJson)}, ${dbTenantId}, CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO UPDATE SET
            user_id = COALESCE(EXCLUDED.user_id, orders.user_id),
            status = CASE 
              WHEN UPPER(COALESCE(orders.payment_status, '')) IN ('PAID', 'VERIFIED', 'COMPLETED') OR orders.status IN ('processing', 'completed', 'delivered') THEN orders.status 
              ELSE EXCLUDED.status 
            END,
            payment_status = CASE 
              WHEN UPPER(COALESCE(orders.payment_status, '')) IN ('PAID', 'VERIFIED', 'COMPLETED') THEN orders.payment_status 
              ELSE EXCLUDED.payment_status 
            END,
            bank_slip_url = COALESCE(EXCLUDED.bank_slip_url, orders.bank_slip_url),
            bank_slip_timing = COALESCE(EXCLUDED.bank_slip_timing, orders.bank_slip_timing),
            bank_slip_uploaded_at = COALESCE(EXCLUDED.bank_slip_uploaded_at, orders.bank_slip_uploaded_at),
            bank_slip_details = COALESCE(EXCLUDED.bank_slip_details, orders.bank_slip_details),
            fulfillment_status = CASE 
              WHEN orders.fulfillment_status IN ('fulfilled', 'shipped', 'dispatched') THEN orders.fulfillment_status 
              ELSE EXCLUDED.fulfillment_status 
            END,
            courier = COALESCE(NULLIF(EXCLUDED.courier, ''), orders.courier),
            tracking_number = COALESCE(NULLIF(EXCLUDED.tracking_number, ''), orders.tracking_number);
        `;
      }
    } catch (err: any) {
      console.error('[OrderRepository] Error inserting order into Neon:', err.message);
      if (tx || isProdEnv()) {
        throw new Error('FAIL_CLOSED: Failed to persist order to authoritative PostgreSQL database: ' + err.message);
      }
    }
  } else if (isProdEnv()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (!Array.isArray(db.orders)) db.orders = [];
  const existingIdx = db.orders.findIndex((o: any) => o.id === id);
  if (existingIdx >= 0) {
    const existingOrd = db.orders[existingIdx];
    const isPaidOrProcessing = ['paid', 'completed'].includes(existingOrd.payment_status) || ['processing', 'completed', 'delivered'].includes(existingOrd.status);
    const isFulfilled = ['fulfilled', 'shipped', 'dispatched'].includes(existingOrd.fulfillment_status);

    entity.status = isPaidOrProcessing ? existingOrd.status : entity.status;
    entity.payment_status = (['paid', 'completed'].includes(existingOrd.payment_status)) ? existingOrd.payment_status : entity.payment_status;
    entity.fulfillment_status = isFulfilled ? existingOrd.fulfillment_status : entity.fulfillment_status;
    entity.courier = entity.courier || existingOrd.courier;
    entity.trackingNumber = entity.trackingNumber || existingOrd.trackingNumber;
    entity.statusHistory = existingOrd.statusHistory || entity.statusHistory;

    db.orders[existingIdx] = entity;
  } else {
    db.orders.unshift(entity);
  }
  await writeDatabase(db);

  return entity;
}
