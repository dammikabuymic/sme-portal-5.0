process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';
process.env.PAYHERE_MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID || '1234567';
process.env.PAYHERE_SECRET = process.env.PAYHERE_SECRET || 'sandbox_secret_key_88';
process.env.WEBXPAY_SECRET_KEY = process.env.WEBXPAY_SECRET_KEY || 'wxp_sec_test_1122';
process.env.WEBXPAY_PUBLIC_KEY = process.env.WEBXPAY_PUBLIC_KEY || 'wxp_pub_test_9981';

import assert from 'node:assert';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import { IAMService } from '../../src/server/services/iamService';
import { transitionPaymentState } from '../../src/server/providers/stateMachine';
import { InventoryReservationService } from '../../src/server/services/inventoryReservationService';
import { md5HashUpper, hmacSha256 } from '../../src/server/providers/common/signatures';
import {
  getNeonSql,
  setNeonSql,
  isUseNeon,
  setUseNeon,
  getDbPool,
  setDbPool,
  getCachedDb,
  setCachedDb,
  setMemoryCachedDb
} from '../../src/server/kernel';

interface Step06bSeed {
  tenants: any[];
  users?: any[];
  products?: any[];
  orders?: any[];
  payments?: any[];
  inventory_reservations?: any[];
  coupons?: any[];
  customers?: any[];
}

function createStep06bDatabase(seed: Step06bSeed) {
  const db: Record<string, any[]> = {
    tenants: JSON.parse(JSON.stringify(seed.tenants || [])),
    users: JSON.parse(JSON.stringify(seed.users || [])),
    products: JSON.parse(JSON.stringify(seed.products || [])),
    orders: JSON.parse(JSON.stringify(seed.orders || [])),
    payments: JSON.parse(JSON.stringify(seed.payments || [])),
    payment_audit_logs: [],
    inventory_reservations: JSON.parse(JSON.stringify(seed.inventory_reservations || [])),
    webhook_events: [],
    coupons: JSON.parse(JSON.stringify(seed.coupons || [])),
    referral_promoters: [],
    customers: JSON.parse(JSON.stringify(seed.customers || [])),
    shipments: [],
    bank_slips: [],
    entitlements: [],
    audit_logs: []
  };

  function parseParams(strings: TemplateStringsArray | string, values: any[]) {
    if (typeof strings === 'string') {
      return { text: strings, params: Array.isArray(values[0]) ? values[0] : values };
    }
    const text = strings.reduce((prev, curr, i) => prev + '$' + i + curr);
    return { text, params: values };
  }

  async function executeSql(
    sqlText: string,
    params: any[],
    txPending: Record<string, any[]> | null
  ): Promise<any[]> {
    const text = sqlText.replace(/\s+/g, ' ').trim();
    const table = (name: string) => {
      if (txPending) {
        if (!txPending[name]) txPending[name] = JSON.parse(JSON.stringify(db[name] || []));
        return txPending[name];
      }
      return db[name] || [];
    };

    // tenants
    if (/^SELECT .+ FROM tenants/i.test(text)) {
      const rows = table('tenants').filter((t) => params.includes(t.id) || params.includes(t.system_uid));
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    // users
    if (/^SELECT is_active FROM users/i.test(text)) {
      const u = table('users').find((r) => r.id === params[0]);
      return u ? [{ is_active: u.is_active !== false }] : [];
    }

    if (/^SELECT .+ FROM users/i.test(text)) {
      const key = String(params[0] || '').toLowerCase().trim();
      const rows = table('users').filter(
        (u) => String(u.email || '').toLowerCase().trim() === key || u.id === params[0]
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    // webhook_events
    if (/^SELECT .+ FROM webhook_events/i.test(text)) {
      const idempKey = params[0];
      const rows = table('webhook_events').filter((w) => w.idempotency_key === idempKey);
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO webhook_events/i.test(text)) {
      const [id, webhookUid, provider, eventId, eventType, idempotencyKey, status, requestId, attemptVersion, leaseExpiresAt] = params;
      const rows = table('webhook_events');
      const dup = rows.find((w) => w.idempotency_key === idempotencyKey);
      if (dup) {
        return [];
      }
      const row = {
        id,
        webhook_uid: webhookUid,
        provider,
        event_id: eventId,
        event_type: eventType,
        idempotency_key: idempotencyKey,
        status,
        request_id: requestId,
        attempt_version: Number(attemptVersion || 1),
        lease_expires_at: leaseExpiresAt || null,
        failure_reason: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      rows.push(row);
      return [{ id: row.id, attempt_version: row.attempt_version, status: row.status }];
    }

    if (/^UPDATE webhook_events/i.test(text)) {
      const rows = table('webhook_events');
      if (text.includes("SET status = 'failed'")) {
        const [failureReason, idempotencyKey] = params;
        const target = rows.find((w) => w.idempotency_key === idempotencyKey);
        if (target) {
          target.status = 'failed';
          target.failure_reason = failureReason;
          target.updated_at = new Date().toISOString();
        }
      } else if (text.includes("SET status = 'completed'")) {
        const [idempotencyKey] = params;
        const target = rows.find((w) => w.idempotency_key === idempotencyKey);
        if (target) {
          target.status = 'completed';
          target.updated_at = new Date().toISOString();
          return [{ id: target.id, status: target.status }];
        }
      }
      return [];
    }

    // orders
    if (/^SELECT .+ FROM orders/i.test(text)) {
      const orders = table('orders');
      if (text.includes('WHERE id =') && text.includes('AND tenant_id =')) {
        return JSON.parse(JSON.stringify(orders.filter((o) => o.id === params[0] && o.tenant_id === params[1])));
      }
      if (text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(orders.filter((o) => o.id === params[0])));
      }
      return JSON.parse(JSON.stringify(orders));
    }

    if (/^UPDATE orders/i.test(text)) {
      const orders = table('orders');
      if (text.includes('payment_status =')) {
        const [nextStatus, nextFulfillmentStatus, paymentStatus, _deliveredAt, statusHistoryJson, id, tenantId] = params;
        const target = orders.find((o) => o.id === id && o.tenant_id === tenantId);
        if (target) {
          target.status = nextStatus;
          target.fulfillment_status = nextFulfillmentStatus;
          target.payment_status = paymentStatus;
          target.status_history = typeof statusHistoryJson === 'string' ? JSON.parse(statusHistoryJson) : statusHistoryJson;
          target.updated_at = new Date().toISOString();
        }
      } else {
        const [nextStatus, nextFulfillmentStatus, _deliveredAt, statusHistoryJson, id, tenantId] = params;
        const target = orders.find((o) => o.id === id && o.tenant_id === tenantId);
        if (target) {
          target.status = nextStatus;
          target.fulfillment_status = nextFulfillmentStatus;
          target.status_history = typeof statusHistoryJson === 'string' ? JSON.parse(statusHistoryJson) : statusHistoryJson;
          target.updated_at = new Date().toISOString();
        }
      }
      return [];
    }

    // payments
    if (/^SELECT .+ FROM payments/i.test(text)) {
      const [idMatch, paymentIdMatch, idempMatch, orderIdMatch] = params;
      const rows = table('payments').filter(
        (p) =>
          p.id === idMatch ||
          p.payment_id === paymentIdMatch ||
          p.idempotency_key === idempMatch ||
          p.order_id === orderIdMatch
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO payment_audit_logs/i.test(text)) {
      const [id, auditUid, paymentId, orderId, tenantId, previousState, newState, providerId, transactionId, requestId, webhookEventId, actor, reason] = params;
      table('payment_audit_logs').push({
        id,
        audit_uid: auditUid,
        payment_id: paymentId,
        order_id: orderId,
        tenant_id: tenantId,
        previous_state: previousState,
        new_state: newState,
        provider_id: providerId,
        transaction_id: transactionId,
        request_id: requestId,
        webhook_event_id: webhookEventId,
        actor,
        reason,
        created_at: new Date().toISOString()
      });
      return [];
    }

    if (/^UPDATE payments/i.test(text)) {
      const normalizedState = params[0];
      const txnId = params[1];
      const matchKeys = params.slice(2);
      for (const p of table('payments')) {
        if (matchKeys.includes(p.id) || matchKeys.includes(p.order_id) || matchKeys.includes(p.idempotency_key)) {
          p.normalized_status = normalizedState;
          if (txnId) p.transaction_id = txnId;
          p.updated_at = new Date().toISOString();
        }
      }
      return [];
    }

    // inventory_reservations (SELECT, CTE commit, release)
    if (/^SELECT .+ FROM inventory_reservations/i.test(text)) {
      const orderId = params[0];
      const rows = table('inventory_reservations').filter((r) => r.order_id === orderId);
      return JSON.parse(JSON.stringify(rows));
    }

    if (/WITH committed_items AS/i.test(text)) {
      const orderId = params[0];
      const reservations = table('inventory_reservations');
      const products = table('products');
      const committed: Array<{ product_id: string; quantity: number }> = [];
      for (const r of reservations) {
        if (r.order_id === orderId && r.status === 'RESERVED') {
          r.status = 'COMMITTED';
          r.updated_at = new Date().toISOString();
          committed.push({ product_id: r.product_id, quantity: Number(r.quantity) });
        }
      }
      for (const ci of committed) {
        const prod = products.find((p) => p.id === ci.product_id);
        if (prod) {
          prod.stock = Math.max(0, Number(prod.stock) - ci.quantity);
        }
      }
      return [{ count: committed.length }];
    }

    if (/^UPDATE inventory_reservations/i.test(text) && text.includes("status = 'RELEASED'")) {
      const orderId = params[0];
      for (const r of table('inventory_reservations')) {
        if (r.order_id === orderId && r.status === 'RESERVED') {
          r.status = 'RELEASED';
          r.updated_at = new Date().toISOString();
        }
      }
      return [];
    }

    // coupons & referral_promoters
    if (/^SELECT .+ FROM coupons/i.test(text)) {
      const code = String(params[0] || '').trim().toUpperCase();
      const tenantId = params[1];
      const rows = table('coupons').filter(
        (c) => String(c.code || '').trim().toUpperCase() === code && c.tenant_id === tenantId && c.is_active !== false
      );
      return JSON.parse(JSON.stringify(rows));
    }

    if (/^SELECT .+ FROM referral_promoters/i.test(text)) {
      const code = String(params[0] || '').trim().toUpperCase();
      const tenantId = params[1];
      const rows = table('referral_promoters').filter(
        (p) => String(p.referral_code || '').trim().toUpperCase() === code && p.tenant_id === tenantId && p.is_active !== false
      );
      return JSON.parse(JSON.stringify(rows));
    }

    // customers
    if (/^INSERT INTO customers/i.test(text)) {
      const [id, name, firstName, surname, email, phone, address, addrHomeNo, addrStreet, addrLine1, addrLine2, postalCode, wishlistJson, riskScore, isBlacklisted, tenantId] = params;
      const customers = table('customers');
      const existing = customers.find((c) => c.id === id);
      const row = {
        id,
        name,
        first_name: firstName,
        surname,
        email,
        phone,
        address,
        addr_home_no: addrHomeNo,
        addr_street: addrStreet,
        addr_line1: addrLine1,
        addr_line2: addrLine2,
        postal_code: postalCode,
        wishlist: typeof wishlistJson === 'string' ? JSON.parse(wishlistJson) : wishlistJson,
        risk_score: Number(riskScore || 0),
        is_blacklisted: Boolean(isBlacklisted),
        tenant_id: tenantId,
        created_at: new Date().toISOString()
      };
      if (existing) Object.assign(existing, row);
      else customers.push(row);
      return [];
    }

    // audit_logs
    if (/^INSERT INTO audit_logs/i.test(text)) {
      const [id, username, action, details, entityType, entityId, tenantId] = params;
      table('audit_logs').unshift({
        id,
        username,
        action,
        details,
        entity_type: entityType,
        entity_id: entityId,
        tenant_id: tenantId,
        timestamp: new Date().toISOString()
      });
      return [];
    }

    return [];
  }

  const neonSql: any = async (strings: TemplateStringsArray | string, ...values: any[]) => {
    const { text, params } = parseParams(strings, values);
    return executeSql(text, params, null);
  };
  neonSql.query = async (sqlText: string, params: any[] = []) => executeSql(sqlText, params, null);

  const pool: any = {
    connect: async () => {
      let inTx = false;
      let txPending: Record<string, any[]> | null = null;
      return {
        query: async (sqlText: string, params: any[] = []) => {
          const upper = sqlText.trim().toUpperCase();
          if (upper === 'BEGIN') {
            inTx = true;
            txPending = {};
            return { rows: [] };
          }
          if (upper === 'COMMIT') {
            if (txPending) {
              for (const [tbl, rows] of Object.entries(txPending)) {
                db[tbl] = rows;
              }
            }
            inTx = false;
            txPending = null;
            return { rows: [] };
          }
          if (upper === 'ROLLBACK') {
            inTx = false;
            txPending = null;
            return { rows: [] };
          }
          const rows = await executeSql(sqlText, params, inTx ? txPending : null);
          return { rows };
        },
        release: () => {}
      };
    }
  };

  return { db, neonSql, pool };
}

async function signPayHerePayload(orderId: string, amountStr: string, paymentId: string, statusCode = '2', currency = 'LKR') {
  const merchantId = process.env.PAYHERE_MERCHANT_ID || '1234567';
  const secret = process.env.PAYHERE_MERCHANT_SECRET || process.env.PAYHERE_SECRET || 'sandbox_secret_key_88';
  const secretHash = await md5HashUpper(secret);
  const md5sig = await md5HashUpper(`${merchantId}${orderId}${amountStr}${currency}${statusCode}${secretHash}`);
  return {
    merchant_id: merchantId,
    order_id: orderId,
    payment_id: paymentId,
    payhere_amount: amountStr,
    payhere_currency: currency,
    status_code: statusCode,
    md5sig
  };
}

async function signWebxpayPayload(orderId: string, amountStr: string, transactionId: string, status = 'PAID', currency = 'LKR') {
  const secret = process.env.WEBXPAY_SECRET_KEY || 'wxp_sec_test_1122';
  const signature = await hmacSha256(secret, `${orderId}|${amountStr}|${currency}|${status}`);
  return {
    order_id: orderId,
    transaction_id: transactionId,
    amount: amountStr,
    currency,
    status,
    signature
  };
}

export async function runStep06bWebhookAndGuardsSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  const prevSql = getNeonSql();
  const prevPool = getDbPool();
  const prevUseNeon = isUseNeon();
  const prevCached = getCachedDb();

  const staffHash = await IAMService.hashPassword('StaffPass!123');
  const merchantHash = await IAMService.hashPassword('MerchPass!123');
  const customerHash = await IAMService.hashPassword('CustPass!123');

  const baseSeed = (status: string, tenantId = 'TNT-DEF-001', orderId = 'ORD-06B-001'): Step06bSeed => ({
    tenants: [
      {
        id: tenantId,
        system_uid: tenantId,
        name: `Store ${tenantId}`,
        onboarding_status: status,
        plan_type: 'free_trial',
        trial_ends_at: new Date(Date.now() + 30 * 86400000).toISOString()
      }
    ],
    users: [
      { id: 'USR-MERCH-06B', tenant_id: tenantId, email: 'merchant@06b.lk', name: 'Merchant', role: 'MerchantAdmin', password_hash: merchantHash, is_active: true },
      { id: 'USR-STAFF-06B', tenant_id: tenantId, email: 'staff@06b.lk', name: 'Staff', role: 'Staff', password_hash: staffHash, is_active: true },
      { id: 'USR-CUST-06B', tenant_id: tenantId, email: 'cust@06b.lk', name: 'Customer', role: 'Customer', password_hash: customerHash, is_active: true }
    ],
    products: [
      { id: 'PRD-06B-001', tenant_id: tenantId, name: 'Cinnamon Reserve', price: 1500, stock: 20, is_active: true }
    ],
    orders: [
      {
        id: orderId,
        tenant_id: tenantId,
        customer_name: 'Buyer One',
        customer_email: 'buyer@06b.lk',
        total: 1500,
        status: 'pending',
        payment_status: 'PENDING',
        fulfillment_status: 'pending_acceptance',
        status_history: [],
        items: [{ productId: 'PRD-06B-001', quantity: 2, price: 750 }],
        created_at: new Date().toISOString()
      }
    ],
    payments: [
      {
        id: `PAY-${orderId}`,
        payment_id: `PAY-${orderId}`,
        order_id: orderId,
        tenant_id: tenantId,
        normalized_status: 'PENDING',
        idempotency_key: `init:${orderId}`
      }
    ],
    inventory_reservations: [
      {
        id: `RES-${orderId}`,
        reservation_id: `RES-${orderId}`,
        order_id: orderId,
        tenant_id: tenantId,
        product_id: 'PRD-06B-001',
        quantity: 2,
        status: 'RESERVED',
        expires_at: new Date(Date.now() + 900000).toISOString()
      }
    ],
    coupons: [
      {
        id: 'CPN-06B-001',
        tenant_id: tenantId,
        code: 'WELCOME15',
        discount_type: 'percentage',
        discount_value: 15,
        minimum_order_amount: 500,
        is_active: true
      }
    ],
    customers: []
  });

  try {
    setCachedDb(null as any);
    setMemoryCachedDb(null);

    // 1. Unknown order webhook: no payment, order, inventory, shipment, bank-slip, or entitlement side effects
    await test('STEP 06B-1: Unknown order webhooks fail with 404 across /api & /api/v1 with zero mutations', async () => {
      const env = createStep06bDatabase(baseSeed('COMPLETED', 'TNT-DEF-001', 'ORD-EXISTING-001'));
      setNeonSql(env.neonSql);
      setDbPool(env.pool);
      setUseNeon(true);

      const app = createApp();
      const routes = [
        { path: '/api/webhooks/payhere', kind: 'payhere', orderId: 'ORD-NONEXISTENT-API', payId: `PH-UNK-1-${Date.now()}` },
        { path: '/api/v1/webhooks/payhere', kind: 'payhere', orderId: 'ORD-NONEXISTENT-V1', payId: `PH-UNK-2-${Date.now()}` },
        { path: '/api/webhooks/webxpay', kind: 'webxpay', orderId: 'ORD-NONEXISTENT-WXP', payId: `WXP-UNK-3-${Date.now()}` }
      ];

      for (const r of routes) {
        const payload = r.kind === 'payhere'
          ? await signPayHerePayload(r.orderId, '1500.00', r.payId)
          : await signWebxpayPayload(r.orderId, '1500.00', r.payId);
        const res = await app.request(r.path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 404, `Expected 404 for unknown order on ${r.path}`);
        const json: any = await res.json();
        assert.strictEqual(json.success, false);
        assert.strictEqual(json.code, 'ORDER_NOT_FOUND');
        assert.notStrictEqual(json.status, 'PROCESSED');
      }

      // Verify zero side effects across all tables
      assert.strictEqual(env.db.orders[0].status, 'pending');
      assert.strictEqual(env.db.orders[0].payment_status, 'PENDING');
      assert.strictEqual(env.db.payments[0].normalized_status, 'PENDING');
      assert.strictEqual(env.db.payment_audit_logs.length, 0);
      assert.strictEqual(env.db.inventory_reservations[0].status, 'RESERVED');
      assert.strictEqual(env.db.products[0].stock, 20);
      assert.strictEqual(env.db.shipments.length, 0);
      assert.strictEqual(env.db.bank_slips.length, 0);
      assert.strictEqual(env.db.entitlements.length, 0);

      // Verify webhook_events persisted failed status + failure_reason for auditability
      assert.strictEqual(env.db.webhook_events.length, 3);
      for (const evt of env.db.webhook_events) {
        assert.strictEqual(evt.status, 'failed');
        assert.ok(String(evt.failure_reason).includes('ORDER_NOT_FOUND'));
      }

      // Direct transitionPaymentState & InventoryReservationService calls also fail closed for unknown order
      const directState = await transitionPaymentState({
        paymentId: 'PAY-UNK',
        orderId: 'ORD-DOES-NOT-EXIST',
        tenantId: 'TNT-DEF-001',
        currentState: 'PENDING',
        requestedState: 'PAID',
        providerId: 'payhere'
      });
      assert.strictEqual(directState.success, false);
      assert.ok(directState.error?.includes('ORDER_NOT_FOUND'));
      assert.strictEqual(env.db.payment_audit_logs.length, 0);

      const directCommit = await InventoryReservationService.commitInventoryReservation('ORD-DOES-NOT-EXIST');
      assert.strictEqual(directCommit, false);
      const directRelease = await InventoryReservationService.releaseInventoryReservation('ORD-DOES-NOT-EXIST', 'TEST');
      assert.strictEqual(directRelease, false);
    });

    // 2. Validly signed webhook for an incomplete-store order: no payment, order, or inventory transition
    await test('STEP 06B-2: Validly signed webhooks for PENDING_SETUP/IN_PROGRESS/FAILED stores are blocked (ignores spoofed headers) & direct handlers block too', async () => {
      const app = createApp();
      for (const state of ['PENDING_SETUP', 'IN_PROGRESS', 'FAILED'] as const) {
        const orderId = `ORD-INC-${state}`;
        const seed = baseSeed(state, 'TNT-DEF-001', orderId);
        // Add a COMPLETED decoy tenant to verify spoofed x-tenant-id header cannot bypass persisted order's tenant
        seed.tenants.push({
          id: 'TNT-COMPLETED-DECOY',
          system_uid: 'TNT-COMPLETED-DECOY',
          name: 'Completed Decoy',
          onboarding_status: 'COMPLETED',
          plan_type: 'free_trial',
          trial_ends_at: new Date(Date.now() + 30 * 86400000).toISOString()
        });
        const env = createStep06bDatabase(seed);
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);

        for (const prefix of ['/api/webhooks/payhere', '/api/v1/webhooks/payhere']) {
          const payId = `PH-${state}-${prefix.includes('v1') ? 'V1' : 'API'}-${Date.now()}`;
          const payload = await signPayHerePayload(orderId, '1500.00', payId);
          const res = await app.request(prefix, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-tenant-id': 'TNT-COMPLETED-DECOY'
            },
            body: JSON.stringify(payload)
          });
          assert.strictEqual(res.status, 403, `Expected 403 for ${state} on ${prefix}`);
          const json: any = await res.json();
          assert.strictEqual(json.success, false);
          assert.strictEqual(json.code, 'STORE_SETUP_REQUIRED');
        }

        // Zero mutations on order, payment, audit logs, inventory, stock, shipments, bank slips, entitlements
        assert.strictEqual(env.db.orders[0].status, 'pending');
        assert.strictEqual(env.db.orders[0].payment_status, 'PENDING');
        assert.strictEqual(env.db.payments[0].normalized_status, 'PENDING');
        assert.strictEqual(env.db.payment_audit_logs.length, 0);
        assert.strictEqual(env.db.inventory_reservations[0].status, 'RESERVED');
        assert.strictEqual(env.db.products[0].stock, 20);
        assert.strictEqual(env.db.shipments.length, 0);
        assert.strictEqual(env.db.bank_slips.length, 0);
        assert.strictEqual(env.db.entitlements.length, 0);

        for (const evt of env.db.webhook_events) {
          assert.strictEqual(evt.status, 'failed');
          assert.ok(String(evt.failure_reason).includes('STORE_SETUP_REQUIRED'));
        }

        // Direct handler protections
        const stateRes = await transitionPaymentState({
          paymentId: `PAY-${orderId}`,
          orderId,
          tenantId: 'TNT-COMPLETED-DECOY',
          currentState: 'PENDING',
          requestedState: 'PAID',
          providerId: 'payhere'
        });
        assert.strictEqual(stateRes.success, false);
        assert.ok(stateRes.error?.includes('STORE_SETUP_REQUIRED'));

        const commitRes = await InventoryReservationService.commitInventoryReservation(orderId);
        assert.strictEqual(commitRes, false);
        const releaseRes = await InventoryReservationService.releaseInventoryReservation(orderId, 'CANCELLED');
        assert.strictEqual(releaseRes, false);
        assert.strictEqual(env.db.inventory_reservations[0].status, 'RESERVED');
        assert.strictEqual(env.db.products[0].stock, 20);
      }
    });

    // 3. Duplicate rejected webhook: no repeated side effects
    await test('STEP 06B-3: Duplicate rejected webhooks return deterministic 4xx with zero repeated writes or mutations', async () => {
      const env = createStep06bDatabase(baseSeed('PENDING_SETUP', 'TNT-DEF-001', 'ORD-DUP-REJ-1'));
      setNeonSql(env.neonSql);
      setDbPool(env.pool);
      setUseNeon(true);

      const app = createApp();
      const unkPayload = await signPayHerePayload('ORD-DUP-UNK', '1500.00', `PH-DUP-UNK-${Date.now()}`);
      const r1 = await app.request('/api/v1/webhooks/payhere', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': `dup-unk-key-${Date.now()}` },
        body: JSON.stringify(unkPayload)
      });
      assert.strictEqual(r1.status, 404);
      const idempKeyUnk = (await r1.json() as any).event_id;
      const auditCountAfterFirst = env.db.audit_logs.length;

      // Replay exact same unknown-order event
      const r2 = await app.request('/api/v1/webhooks/payhere', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempKeyUnk },
        body: JSON.stringify(unkPayload)
      });
      assert.strictEqual(r2.status, 404);
      const r2Json: any = await r2.json();
      assert.strictEqual(r2Json.duplicate, true);
      assert.strictEqual(r2Json.status, 'REJECTED');
      assert.strictEqual(r2Json.code, 'ORDER_NOT_FOUND');
      assert.strictEqual(env.db.audit_logs.length, auditCountAfterFirst, 'Duplicate rejected webhook must not append duplicate audit logs');

      // Now incomplete-store duplicate rejection
      const incPayload = await signWebxpayPayload('ORD-DUP-REJ-1', '1500.00', `WXP-DUP-INC-${Date.now()}`);
      const inc1 = await app.request('/api/webhooks/webxpay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(incPayload)
      });
      assert.strictEqual(inc1.status, 403);
      const evtCountBeforeReplay = env.db.webhook_events.length;
      const auditCountBeforeReplay = env.db.audit_logs.length;

      const inc2 = await app.request('/api/webhooks/webxpay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(incPayload)
      });
      assert.strictEqual(inc2.status, 403);
      const inc2Json: any = await inc2.json();
      assert.strictEqual(inc2Json.duplicate, true);
      assert.strictEqual(inc2Json.status, 'REJECTED');
      assert.strictEqual(inc2Json.code, 'STORE_SETUP_REQUIRED');
      assert.strictEqual(env.db.webhook_events.length, evtCountBeforeReplay);
      assert.strictEqual(env.db.audit_logs.length, auditCountBeforeReplay);
      assert.strictEqual(env.db.payments[0].normalized_status, 'PENDING');
      assert.strictEqual(env.db.inventory_reservations[0].status, 'RESERVED');
      assert.strictEqual(env.db.products[0].stock, 20);
    });

    // 4. Valid webhook for a completed-store order: existing behavior preserved
    await test('STEP 06B-4: Valid webhooks for COMPLETED store orders process cleanly & replay idempotently', async () => {
      const env = createStep06bDatabase(baseSeed('COMPLETED', 'TNT-DEF-001', 'ORD-COMPLETED-001'));
      setNeonSql(env.neonSql);
      setDbPool(env.pool);
      setUseNeon(true);

      const app = createApp();
      const payload = await signPayHerePayload('ORD-COMPLETED-001', '1500.00', `PH-OK-${Date.now()}`);

      const res = await app.request('/api/v1/webhooks/payhere', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      assert.strictEqual(res.status, 200);
      const json: any = await res.json();
      assert.strictEqual(json.success, true);
      assert.strictEqual(json.status, 'PROCESSED');
      assert.strictEqual(json.paymentStatus, 'PAID');

      assert.strictEqual(env.db.orders[0].status, 'processing');
      assert.strictEqual(env.db.orders[0].payment_status, 'paid');
      assert.strictEqual(env.db.payments[0].normalized_status, 'PAID');
      assert.strictEqual(env.db.payment_audit_logs.length, 1);
      assert.strictEqual(env.db.inventory_reservations[0].status, 'COMMITTED');
      assert.strictEqual(env.db.products[0].stock, 18);
      assert.strictEqual(env.db.webhook_events[0].status, 'completed');

      // Replay must return 200 IDEMPOTENT_SUCCESS without double-decrementing stock
      const replay = await app.request('/api/v1/webhooks/payhere', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      assert.strictEqual(replay.status, 200);
      const replayJson: any = await replay.json();
      assert.strictEqual(replayJson.status, 'IDEMPOTENT_SUCCESS');
      assert.strictEqual(env.db.products[0].stock, 18);
      assert.strictEqual(env.db.payment_audit_logs.length, 1);
    });

    // 5 & 6. GET coupon validation aliases (/api and /api/v1)
    await test('STEP 06B-5 & 6: GET /api & /api/v1 /coupons/validate returns 403 for incomplete stores and works normally for COMPLETED stores', async () => {
      const app = createApp();

      for (const state of ['PENDING_SETUP', 'IN_PROGRESS', 'FAILED'] as const) {
        const env = createStep06bDatabase(baseSeed(state, 'TNT-DEF-001'));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);

        for (const path of [
          '/api/coupons/validate?code=WELCOME15&subtotal=2000',
          '/api/v1/coupons/validate?code=WELCOME15&subtotal=2000',
          '/api/coupons/validate?subtotal=2000'
        ]) {
          const res = await app.request(path, {
            headers: { 'x-tenant-id': 'TNT-DEF-001' }
          });
          assert.strictEqual(res.status, 403, `Expected 403 STORE_SETUP_REQUIRED for ${state} on ${path}`);
          const json: any = await res.json();
          assert.strictEqual(json.valid, false);
          assert.strictEqual(json.code, 'STORE_SETUP_REQUIRED');
        }
      }

      // COMPLETED store preserves normal coupon validation
      const completedEnv = createStep06bDatabase(baseSeed('COMPLETED', 'TNT-DEF-001'));
      setNeonSql(completedEnv.neonSql);
      setDbPool(completedEnv.pool);
      setUseNeon(true);

      for (const path of [
        '/api/coupons/validate?code=WELCOME15&subtotal=2000',
        '/api/v1/coupons/validate?code=WELCOME15&subtotal=2000'
      ]) {
        const res = await app.request(path, {
          headers: { 'x-tenant-id': 'TNT-DEF-001' }
        });
        assert.strictEqual(res.status, 200);
        const json: any = await res.json();
        assert.strictEqual(json.valid, true);
        assert.strictEqual(json.code, 'WELCOME15');
        assert.strictEqual(json.discountValue, 15);
      }

      // Minimum subtotal check & missing code check still work when COMPLETED
      const minRes = await app.request('/api/v1/coupons/validate?code=WELCOME15&subtotal=100', {
        headers: { 'x-tenant-id': 'TNT-DEF-001' }
      });
      assert.strictEqual(minRes.status, 200);
      assert.strictEqual((await minRes.json() as any).valid, false);

      const missingRes = await app.request('/api/coupons/validate', {
        headers: { 'x-tenant-id': 'TNT-DEF-001' }
      });
      assert.strictEqual(missingRes.status, 400);
    });

    // 7, 8 & 9. Customer creation aliases (/api/customers & /api/v1/customers)
    await test('STEP 06B-7, 8 & 9: POST /api & /api/v1 /customers blocked for incomplete stores and allowed for COMPLETED stores', async () => {
      const app = createApp();
      const customerToken = await EdgeAuthService.generateToken({
        id: 'USR-CUST-06B',
        name: 'Customer User',
        email: 'cust@06b.lk',
        role: 'Customer',
        tenantId: 'TNT-DEF-001'
      });

      for (const state of ['PENDING_SETUP', 'IN_PROGRESS', 'FAILED'] as const) {
        const env = createStep06bDatabase(baseSeed(state, 'TNT-DEF-001'));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);

        for (const path of ['/api/customers', '/api/v1/customers']) {
          // Canonical public creation with x-tenant-id
          const pubRes = await app.request(path, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-tenant-id': 'TNT-DEF-001'
            },
            body: JSON.stringify({
              name: 'Blocked Customer',
              email: 'blocked@06b.lk',
              phone: '+94771112233'
            })
          });
          assert.strictEqual(pubRes.status, 403, `Expected 403 for ${state} on ${path}`);
          const pubJson: any = await pubRes.json();
          assert.strictEqual(pubJson.code, 'STORE_SETUP_REQUIRED');

          // Authenticated non-SuperAdmin creation
          const authRes = await app.request(path, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${customerToken}`
            },
            body: JSON.stringify({
              name: 'Blocked Auth Customer',
              email: 'blocked-auth@06b.lk',
              phone: '+94771112244'
            })
          });
          assert.strictEqual(authRes.status, 403);
          assert.strictEqual((await authRes.json() as any).code, 'STORE_SETUP_REQUIRED');
        }

        assert.strictEqual(env.db.customers.length, 0);
        assert.strictEqual(env.db.orders.length, 1);
        assert.strictEqual(env.db.payments.length, 1);
        assert.strictEqual(env.db.inventory_reservations.length, 1);
      }

      // COMPLETED store allows POST /api/customers & POST /api/v1/customers
      const completedEnv = createStep06bDatabase(baseSeed('COMPLETED', 'TNT-DEF-001'));
      setNeonSql(completedEnv.neonSql);
      setDbPool(completedEnv.pool);
      setUseNeon(true);

      const apiRes = await app.request('/api/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': 'TNT-DEF-001'
        },
        body: JSON.stringify({
          name: 'Valid Buyer API',
          email: 'valid-api@06b.lk',
          phone: '+94772223344'
        })
      });
      assert.strictEqual(apiRes.status, 201);
      const apiJson: any = await apiRes.json();
      assert.strictEqual(apiJson.success, true);

      const v1Res = await app.request('/api/v1/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': 'TNT-DEF-001'
        },
        body: JSON.stringify({
          name: 'Valid Buyer V1',
          email: 'valid-v1@06b.lk',
          phone: '+94772223355'
        })
      });
      assert.strictEqual(v1Res.status, 201);
      assert.strictEqual(completedEnv.db.customers.length, 2);
    });
  } finally {
    setNeonSql(prevSql);
    setDbPool(prevPool);
    setUseNeon(prevUseNeon);
    setCachedDb(prevCached);
    setMemoryCachedDb(prevCached);
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('step06bWebhookAndGuardsSuite.ts')) {
  (async () => {
    let passed = 0;
    let failed = 0;
    const test = async (name: string, fn: () => Promise<void> | void) => {
      try {
        await fn();
        passed++;
        console.log(`PASS: ${name}`);
      } catch (err: any) {
        failed++;
        console.error(`FAIL: ${name}\n`, err);
      }
    };
    await runStep06bWebhookAndGuardsSuite(test);
    console.log(`\nSummary: ${passed} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  })();
}
