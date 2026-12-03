process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';
process.env.PAYHERE_MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID || '1234567';
process.env.PAYHERE_SECRET = process.env.PAYHERE_SECRET || 'sandbox_secret_key_88';
process.env.WEBXPAY_SECRET_KEY = process.env.WEBXPAY_SECRET_KEY || 'wxp_sec_test_1122';
process.env.WEBXPAY_PUBLIC_KEY = process.env.WEBXPAY_PUBLIC_KEY || 'wxp_pub_test_9981';

import assert from 'node:assert';
import { createApp } from '../../src/server/app';
import { setWebhookTestHook, clearWebhookTestHook, clearIdempotencyRecord } from '../../src/server/modules/webhooks/router';
import { migration038WebhookFencingAndRecovery } from '../../src/server/database/migrations/038_webhook_fencing_and_recovery';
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

type FaultTarget =
  | 'payment_audit'
  | 'payment_update'
  | 'order_update'
  | 'inventory_commit'
  | 'inventory_release'
  | 'webhook_complete'
  | 'commit'
  | 'onboarding_lookup'
  | 'webhook_claim'
  | null;

interface Step06fSeed {
  tenants: any[];
  products?: any[];
  orders?: any[];
  payments?: any[];
  inventory_reservations?: any[];
  webhook_events?: any[];
  shipments?: any[];
  bank_slips?: any[];
  entitlements?: any[];
}

/**
 * Transaction-aware PostgreSQL test double supporting BEGIN/COMMIT/ROLLBACK snapshot isolation,
 * monotonic attempt_version CAS + lease_expires_at recovery, and per-operation transient fault injection.
 * Note: This is a mock transactional test double (NOT a live Neon PostgreSQL instance).
 */
function createStep06fTransactionalDb(seed: Step06fSeed) {
  const db: Record<string, any[]> = {
    tenants: JSON.parse(JSON.stringify(seed.tenants || [])),
    products: JSON.parse(JSON.stringify(seed.products || [])),
    orders: JSON.parse(JSON.stringify(seed.orders || [])),
    payments: JSON.parse(JSON.stringify(seed.payments || [])),
    payment_audit_logs: [],
    inventory_reservations: JSON.parse(JSON.stringify(seed.inventory_reservations || [])),
    webhook_events: JSON.parse(JSON.stringify(seed.webhook_events || [])),
    shipments: JSON.parse(JSON.stringify(seed.shipments || [])),
    bank_slips: JSON.parse(JSON.stringify(seed.bank_slips || [])),
    entitlements: JSON.parse(JSON.stringify(seed.entitlements || [])),
    audit_logs: []
  };

  let activeFault: FaultTarget = null;
  let commitCount = 0;
  let rollbackCount = 0;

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
    const readTable = (name: string) => {
      if (txPending && txPending[name]) {
        return txPending[name];
      }
      return db[name] || [];
    };

    const writeTable = (name: string) => {
      if (txPending) {
        if (!txPending[name]) txPending[name] = JSON.parse(JSON.stringify(db[name] || []));
        return txPending[name];
      }
      return db[name] || [];
    };

    // tenants / onboarding lookup
    if (/^SELECT .+ FROM tenants/i.test(text)) {
      if (activeFault === 'onboarding_lookup') {
        throw new Error('ECONNRESET: Simulated PostgreSQL transient failure querying tenants');
      }
      const rows = readTable('tenants').filter((t) => params.includes(t.id) || params.includes(t.system_uid));
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    // webhook_events
    if (/^SELECT .+ FROM webhook_events/i.test(text)) {
      if (activeFault === 'webhook_claim') {
        throw new Error('ECONNRESET: Simulated PostgreSQL failure claiming webhook_events');
      }
      const idempKey = params[0];
      const rows = readTable('webhook_events').filter((w) => w.idempotency_key === idempKey);
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO webhook_events/i.test(text)) {
      if (activeFault === 'webhook_claim') {
        throw new Error('ECONNRESET: Simulated PostgreSQL failure inserting webhook_events');
      }
      const [id, webhookUid, provider, eventId, eventType, idempotencyKey, status, requestId, attemptVersion, leaseExpiresAt] = params;
      const rows = writeTable('webhook_events');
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
        failure_classification: null,
        retry_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      rows.push(row);
      return [{ id: row.id, attempt_version: row.attempt_version, status: row.status }];
    }

    if (/^UPDATE webhook_events/i.test(text)) {
      const rows = writeTable('webhook_events');

      // Migration 038 backfill queries
      if (text.includes('SET attempt_version = 1') && text.includes('attempt_version IS NULL')) {
        for (const w of rows) {
          if (w.attempt_version === null || w.attempt_version === undefined || Number(w.attempt_version) < 1) {
            w.attempt_version = 1;
          }
        }
        return [];
      }
      if (text.includes('SET retry_count = 0') && text.includes('retry_count IS NULL')) {
        for (const w of rows) {
          if (w.retry_count === null || w.retry_count === undefined) {
            w.retry_count = 0;
          }
        }
        return [];
      }
      if (text.includes('SET lease_expires_at = CURRENT_TIMESTAMP') && text.includes('lease_expires_at IS NULL')) {
        const backfilledAt = new Date(Date.now() - 1000).toISOString();
        for (const w of rows) {
          if (w.status === 'processing' && (w.lease_expires_at === null || w.lease_expires_at === undefined)) {
            w.lease_expires_at = backfilledAt;
          }
        }
        return [];
      }

      // Reclaim UPDATE (retry_pending, expired lease, or legacy NULL lease)
      if (text.includes("SET status = 'processing'") && text.includes('attempt_version = COALESCE(attempt_version, 1) + 1')) {
        const [leaseExpiresAt, reqId, idempotencyKey, prevVersion] = params;
        const target = rows.find((w) => w.idempotency_key === idempotencyKey);
        if (!target) return [];
        const currentVer = Number(target.attempt_version || 1);
        const nowMs = Date.now();
        const leaseExpiredOrNull =
          target.status === 'processing' &&
          (target.lease_expires_at === null ||
            target.lease_expires_at === undefined ||
            Date.parse(target.lease_expires_at) < nowMs);
        if (currentVer === Number(prevVersion) && (target.status === 'retry_pending' || leaseExpiredOrNull)) {
          target.status = 'processing';
          target.attempt_version = currentVer + 1;
          target.lease_expires_at = leaseExpiresAt;
          target.request_id = reqId;
          target.failure_reason = null;
          target.failure_classification = null;
          target.updated_at = new Date().toISOString();
          return [{ id: target.id, attempt_version: target.attempt_version, status: target.status }];
        }
        return [];
      }

      // Permanent rejection UPDATE
      if (text.includes("SET status = 'failed'")) {
        const [failureReason, idempotencyKey, claimedAttempt] = params;
        const target = rows.find((w) => w.idempotency_key === idempotencyKey);
        if (
          target &&
          target.status === 'processing' &&
          (claimedAttempt === undefined || Number(target.attempt_version || 1) === Number(claimedAttempt))
        ) {
          target.status = 'failed';
          target.failure_reason = failureReason;
          target.failure_classification = 'PERMANENT_REJECTED';
          target.lease_expires_at = null;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }

      // Transient failure -> retry_pending UPDATE
      if (text.includes("SET status = 'retry_pending'")) {
        const [failureReason, idempotencyKey, claimedAttempt] = params;
        const target = rows.find((w) => w.idempotency_key === idempotencyKey);
        if (
          target &&
          target.status === 'processing' &&
          (claimedAttempt === undefined || Number(target.attempt_version || 1) === Number(claimedAttempt))
        ) {
          target.status = 'retry_pending';
          target.failure_reason = failureReason;
          target.failure_classification = 'TRANSIENT_FAILED';
          target.lease_expires_at = null;
          target.retry_count = Number(target.retry_count || 0) + 1;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }

      // Completion UPDATE inside transaction
      if (text.includes("SET status = 'completed'")) {
        if (activeFault === 'webhook_complete') {
          throw new Error('ECONNRESET: Simulated PostgreSQL failure marking webhook_events completed');
        }
        const [idempotencyKey, claimedAttempt] = params;
        const target = rows.find((w) => w.idempotency_key === idempotencyKey);
        if (
          target &&
          target.status === 'processing' &&
          (claimedAttempt === undefined || Number(target.attempt_version || 1) === Number(claimedAttempt))
        ) {
          target.status = 'completed';
          target.lease_expires_at = null;
          target.failure_reason = null;
          target.failure_classification = null;
          target.updated_at = new Date().toISOString();
          return [{ id: target.id, status: target.status }];
        }
        return [];
      }
      return [];
    }

    // orders
    if (/^SELECT .+ FROM orders/i.test(text)) {
      const orders = readTable('orders');
      if (text.includes('WHERE id =') && text.includes('AND tenant_id =')) {
        return JSON.parse(JSON.stringify(orders.filter((o) => o.id === params[0] && o.tenant_id === params[1])));
      }
      if (text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(orders.filter((o) => o.id === params[0])));
      }
      return JSON.parse(JSON.stringify(orders));
    }

    if (/^UPDATE orders/i.test(text)) {
      if (activeFault === 'order_update') {
        throw new Error('ECONNRESET: Simulated PostgreSQL failure updating order status');
      }
      const orders = writeTable('orders');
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

    // payments & payment_audit_logs
    if (/^SELECT .+ FROM payments/i.test(text)) {
      const [idMatch, paymentIdMatch, idempMatch, orderIdMatch] = params;
      const rows = readTable('payments').filter(
        (p) =>
          p.id === idMatch ||
          p.payment_id === paymentIdMatch ||
          p.idempotency_key === idempMatch ||
          p.order_id === orderIdMatch
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO payment_audit_logs/i.test(text)) {
      if (activeFault === 'payment_audit') {
        throw new Error('ECONNRESET: Simulated PostgreSQL failure inserting payment_audit_logs');
      }
      const [id, auditUid, paymentId, orderId, tenantId, previousState, newState, providerId, transactionId, requestId, webhookEventId, actor, reason] = params;
      writeTable('payment_audit_logs').push({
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
      if (activeFault === 'payment_update') {
        throw new Error('ECONNRESET: Simulated PostgreSQL failure updating payments');
      }
      const normalizedState = params[0];
      const txnId = params[1];
      const matchKeys = params.slice(2);
      for (const p of writeTable('payments')) {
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
      const rows = readTable('inventory_reservations').filter((r) => r.order_id === orderId);
      return JSON.parse(JSON.stringify(rows));
    }

    if (/WITH committed_items AS/i.test(text)) {
      if (activeFault === 'inventory_commit') {
        throw new Error('ECONNRESET: Simulated PostgreSQL failure committing inventory reservation');
      }
      const orderId = params[0];
      const reservations = writeTable('inventory_reservations');
      const products = writeTable('products');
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
      if (activeFault === 'inventory_release') {
        throw new Error('ECONNRESET: Simulated PostgreSQL failure releasing inventory reservation');
      }
      const orderId = params[0];
      for (const r of writeTable('inventory_reservations')) {
        if (r.order_id === orderId && r.status === 'RESERVED') {
          r.status = 'RELEASED';
          r.updated_at = new Date().toISOString();
        }
      }
      return [];
    }

    // audit_logs
    if (/^INSERT INTO audit_logs/i.test(text)) {
      const [id, username, action, details, entityType, entityId, tenantId] = params;
      writeTable('audit_logs').unshift({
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
            if (activeFault === 'commit') {
              throw new Error('ECONNRESET: Simulated PostgreSQL transient failure on COMMIT');
            }
            if (txPending) {
              for (const [tbl, rows] of Object.entries(txPending)) {
                db[tbl] = rows;
              }
            }
            commitCount++;
            inTx = false;
            txPending = null;
            return { rows: [] };
          }
          if (upper === 'ROLLBACK') {
            rollbackCount++;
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

  return {
    db,
    neonSql,
    pool,
    setFault(f: FaultTarget) {
      activeFault = f;
    },
    getStats() {
      return { commitCount, rollbackCount };
    }
  };
}

async function signPayHerePayload(
  orderId: string,
  amountStr: string,
  paymentId: string,
  statusCode = '2',
  currency = 'LKR',
  extra: Record<string, any> = {}
) {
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
    md5sig,
    ...extra
  };
}

async function signWebxpayPayload(
  orderId: string,
  amountStr: string,
  transactionId: string,
  status = 'PAID',
  currency = 'LKR',
  extra: Record<string, any> = {}
) {
  const secret = process.env.WEBXPAY_SECRET_KEY || 'wxp_sec_test_1122';
  const signature = await hmacSha256(secret, `${orderId}|${amountStr}|${currency}|${status}`);
  return {
    order_id: orderId,
    transaction_id: transactionId,
    amount: amountStr,
    currency,
    status,
    signature,
    ...extra
  };
}

function createOrderSeed(
  onboardingStatus: string,
  tenantId = 'TNT-DEF-001',
  orderId = 'ORD-06F-001',
  total = 1500
): Step06fSeed {
  return {
    tenants: [
      {
        id: tenantId,
        system_uid: tenantId,
        name: `Store ${tenantId}`,
        onboarding_status: onboardingStatus,
        plan_type: 'pro',
        trial_ends_at: new Date(Date.now() + 30 * 86400000).toISOString()
      }
    ],
    products: [
      { id: 'PRD-06F-001', tenant_id: tenantId, name: 'Ceylon Reserve Tea', price: 750, stock: 20, is_active: true }
    ],
    orders: [
      {
        id: orderId,
        tenant_id: tenantId,
        customer_name: 'Buyer One',
        customer_email: 'buyer@06f.lk',
        total,
        status: 'pending',
        payment_status: 'PENDING',
        fulfillment_status: 'pending_acceptance',
        status_history: [],
        items: [{ productId: 'PRD-06F-001', quantity: 2, price: 750 }],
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
        product_id: 'PRD-06F-001',
        quantity: 2,
        status: 'RESERVED',
        expires_at: new Date(Date.now() + 900000).toISOString()
      }
    ],
    shipments: [{ id: `SHP-${orderId}`, order_id: orderId, status: 'PENDING', tenant_id: tenantId }],
    bank_slips: [{ id: `BS-${orderId}`, order_id: orderId, status: 'PENDING', tenant_id: tenantId }],
    entitlements: [{ id: `ENT-${orderId}`, order_id: orderId, status: 'LOCKED', tenant_id: tenantId }]
  };
}

function assertCleanRollbackState(env: ReturnType<typeof createStep06fTransactionalDb>, orderId: string, expectedStock = 20) {
  assert.strictEqual(env.db.payments[0].normalized_status, 'PENDING', 'payment state must remain PENDING after rollback');
  assert.strictEqual(env.db.payment_audit_logs.length, 0, 'payment_audit_logs must remain empty after rollback');
  assert.strictEqual(env.db.orders[0].status, 'pending', 'order status must remain pending after rollback');
  assert.strictEqual(env.db.orders[0].payment_status, 'PENDING', 'order payment_status must remain PENDING after rollback');
  assert.strictEqual(env.db.orders[0].status_history.length, 0, 'order status_history must not advance after rollback');
  assert.strictEqual(env.db.inventory_reservations[0].status, 'RESERVED', 'inventory reservation must remain RESERVED after rollback');
  assert.strictEqual(env.db.products[0].stock, expectedStock, 'product stock must not decrement after rollback');
  assert.strictEqual(env.db.shipments[0].status, 'PENDING', 'shipment must remain untouched');
  assert.strictEqual(env.db.bank_slips[0].status, 'PENDING', 'bank_slip must remain untouched');
  assert.strictEqual(env.db.entitlements[0].status, 'LOCKED', 'entitlement must remain untouched');
  assert.strictEqual(env.db.orders[0].id, orderId);
}

export async function runStep06fWebhookAtomicitySuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  const prevSql = getNeonSql();
  const prevPool = getDbPool();
  const prevUseNeon = isUseNeon();
  const prevCached = getCachedDb();
  const prevNodeEnv = process.env.NODE_ENV;

  try {
    // 1. Payment update / payment audit failure rolls back everything
    await test('STEP 06F-1: Payment update and audit write failures roll back transaction completely & mark retry_pending', async () => {
      const app = createApp();

      for (const fault of ['payment_audit', 'payment_update'] as const) {
        const orderId = `ORD-06F-PAY-${fault.toUpperCase()}`;
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        env.setFault(fault);

        const payload = await signPayHerePayload(orderId, '1500.00', `PH-${fault}-1`);
        clearIdempotencyRecord(`payhere:${payload.payment_id}`);

        const res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        assert.strictEqual(res.status, 503);
        const body: any = await res.json();
        assert.strictEqual(body.success, false);
        assert.strictEqual(body.status, 'TRANSIENT_FAILURE');
        assert.strictEqual(body.retryable, true);
        assertCleanRollbackState(env, orderId);
        assert.strictEqual(env.getStats().rollbackCount, 1);
        assert.strictEqual(env.getStats().commitCount, 0);
        assert.strictEqual(env.db.webhook_events[0].status, 'retry_pending');
        assert.strictEqual(env.db.webhook_events[0].failure_classification, 'TRANSIENT_FAILED');
        assert.strictEqual(env.db.webhook_events[0].retry_count, 1);
      }
    });

    // 2. Order update failure rolls back prior payment & audit mutations
    await test('STEP 06F-2: Order update failure rolls back payment state, payment audit log, and inventory cleanly', async () => {
      const app = createApp();
      const orderId = 'ORD-06F-ORDFAIL';
      const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
      setNeonSql(env.neonSql);
      setDbPool(env.pool);
      setUseNeon(true);
      env.setFault('order_update');

      const payload = await signPayHerePayload(orderId, '1500.00', 'PH-ORDFAIL-1');
      clearIdempotencyRecord(`payhere:${payload.payment_id}`);

      const res = await app.request('/api/webhooks/payhere', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      assert.strictEqual(res.status, 503);
      const body: any = await res.json();
      assert.strictEqual(body.status, 'TRANSIENT_FAILURE');
      assert.strictEqual(body.retryable, true);
      assertCleanRollbackState(env, orderId);
      assert.strictEqual(env.getStats().rollbackCount, 1);
      assert.strictEqual(env.db.webhook_events[0].status, 'retry_pending');
    });

    // 3. Inventory commit failure AND inventory release failure roll back payment & order mutations
    await test('STEP 06F-3: Inventory commit (PAID) and release (FAILED) errors roll back payment and order updates completely', async () => {
      const app = createApp();

      // 3A. PAID inventory commit failure
      {
        const orderId = 'ORD-06F-INVCOMMIT';
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        env.setFault('inventory_commit');

        const payload = await signPayHerePayload(orderId, '1500.00', 'PH-INVCOM-1', '2');
        clearIdempotencyRecord(`payhere:${payload.payment_id}`);

        const res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 503);
        assertCleanRollbackState(env, orderId);
        assert.strictEqual(env.getStats().rollbackCount, 1);
        assert.strictEqual(env.db.webhook_events[0].status, 'retry_pending');
      }

      // 3B. FAILED inventory release failure
      {
        const orderId = 'ORD-06F-INVREL';
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        env.setFault('inventory_release');

        const payload = await signWebxpayPayload(orderId, '1500.00', 'WXP-INVREL-1', 'FAILED');
        clearIdempotencyRecord(`webxpay:${payload.transaction_id}`);

        const res = await app.request('/api/v1/webhooks/webxpay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 503);
        assertCleanRollbackState(env, orderId);
        assert.strictEqual(env.getStats().rollbackCount, 1);
        assert.strictEqual(env.db.webhook_events[0].status, 'retry_pending');
      }
    });

    // 4. Webhook completion failure and COMMIT failure roll back all business state
    await test('STEP 06F-4: Webhook completion failure and PostgreSQL COMMIT failure roll back payment, order, and inventory', async () => {
      const app = createApp();

      for (const fault of ['webhook_complete', 'commit'] as const) {
        const orderId = `ORD-06F-END-${fault.toUpperCase()}`;
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        env.setFault(fault);

        const payload = await signPayHerePayload(orderId, '1500.00', `PH-${fault}-1`, '2');
        clearIdempotencyRecord(`payhere:${payload.payment_id}`);

        const res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 503);
        const body: any = await res.json();
        assert.strictEqual(body.status, 'TRANSIENT_FAILURE');
        assert.strictEqual(body.retryable, true);
        assertCleanRollbackState(env, orderId);
        assert.strictEqual(env.getStats().rollbackCount, 1);
        assert.strictEqual(env.getStats().commitCount, 0);
        assert.strictEqual(env.db.webhook_events[0].status, 'retry_pending');
      }
    });

    // 5. Transient failure retry recovers cleanly without double mutation
    await test('STEP 06F-5: Retry after transient failure recovers cleanly, increments attempt_version, and commits exactly once', async () => {
      const app = createApp();
      const orderId = 'ORD-06F-RETRY-1';
      const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
      setNeonSql(env.neonSql);
      setDbPool(env.pool);
      setUseNeon(true);

      const payload = await signPayHerePayload(orderId, '1500.00', 'PH-RETRY-1', '2');
      clearIdempotencyRecord(`payhere:${payload.payment_id}`);

      // First delivery fails on COMMIT after all business queries ran inside tx
      env.setFault('commit');
      const failRes = await app.request('/api/v1/webhooks/payhere', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      assert.strictEqual(failRes.status, 503);
      assertCleanRollbackState(env, orderId);
      assert.strictEqual(env.db.webhook_events[0].status, 'retry_pending');
      assert.strictEqual(env.db.webhook_events[0].attempt_version, 1);

      // Database recovers -> retry same event
      env.setFault(null);
      const retryRes = await app.request('/api/v1/webhooks/payhere', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      assert.strictEqual(retryRes.status, 200);
      const retryBody: any = await retryRes.json();
      assert.strictEqual(retryBody.success, true);
      assert.strictEqual(retryBody.status, 'PROCESSED');
      assert.strictEqual(retryBody.paymentStatus, 'PAID');

      assert.strictEqual(env.db.payments[0].normalized_status, 'PAID');
      assert.strictEqual(env.db.payment_audit_logs.length, 1);
      assert.strictEqual(env.db.orders[0].status, 'processing');
      assert.strictEqual(env.db.orders[0].payment_status, 'paid');
      assert.strictEqual(env.db.inventory_reservations[0].status, 'COMMITTED');
      assert.strictEqual(env.db.products[0].stock, 18); // 20 - 2 once
      assert.strictEqual(env.db.webhook_events[0].status, 'completed');
      assert.strictEqual(env.db.webhook_events[0].attempt_version, 2);
      assert.strictEqual(env.db.webhook_events[0].failure_classification, null);

      // Replay must be idempotent no-op
      const replayRes = await app.request('/api/v1/webhooks/payhere', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      assert.strictEqual(replayRes.status, 200);
      const replayBody: any = await replayRes.json();
      assert.strictEqual(replayBody.status, 'IDEMPOTENT_SUCCESS');
      assert.strictEqual(env.db.products[0].stock, 18);
      assert.strictEqual(env.db.payment_audit_logs.length, 1);
    });

    // 6. Concurrent deliveries & conflicting terminal state transitions
    await test('STEP 06F-6: Concurrent deliveries execute single transition cleanly & conflicting terminal transitions are blocked', async () => {
      const app = createApp();
      const orderId = 'ORD-06F-CONCUR-1';
      const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
      setNeonSql(env.neonSql);
      setDbPool(env.pool);
      setUseNeon(true);

      const payload = await signPayHerePayload(orderId, '1500.00', 'PH-CONCUR-1', '2');
      clearIdempotencyRecord(`payhere:${payload.payment_id}`);

      const responses = await Promise.all(
        Array.from({ length: 6 }, () =>
          app.request('/api/v1/webhooks/payhere', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          })
        )
      );

      let processedCount = 0;
      for (const r of responses) {
        assert.ok(r.status === 200 || r.status === 409, `Expected 200 or 409, got ${r.status}`);
        const json: any = await r.json();
        if (r.status === 200 && json.status === 'PROCESSED') {
          processedCount++;
        } else {
          assert.ok(
            json.status === 'IN_PROGRESS' || json.status === 'IDEMPOTENT_SUCCESS',
            `Expected IN_PROGRESS or IDEMPOTENT_SUCCESS, got ${json.status}`
          );
        }
      }
      assert.strictEqual(processedCount, 1, 'Strictly one worker may process the webhook event');
      assert.strictEqual(env.db.products[0].stock, 18);
      assert.strictEqual(env.db.payment_audit_logs.length, 1);

      // Distinct conflicting FAILED event for the already-PAID order must be permanently rejected (409 STATE_TRANSITION_BLOCKED)
      const conflictingPayload = await signWebxpayPayload(orderId, '1500.00', 'WXP-CONFLICT-FAIL', 'FAILED');
      clearIdempotencyRecord(`webxpay:${conflictingPayload.transaction_id}`);

      const conflictRes = await app.request('/api/v1/webhooks/webxpay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(conflictingPayload)
      });
      assert.strictEqual(conflictRes.status, 409);
      const conflictJson: any = await conflictRes.json();
      assert.strictEqual(conflictJson.status, 'REJECTED');
      assert.strictEqual(conflictJson.code, 'STATE_TRANSITION_BLOCKED');
      assert.strictEqual(env.db.payments[0].normalized_status, 'PAID');
      assert.strictEqual(env.db.orders[0].status, 'processing');
      assert.strictEqual(env.db.inventory_reservations[0].status, 'COMMITTED');
      assert.strictEqual(env.db.products[0].stock, 18);
    });

    // 7. Interrupted processing recovery & Stale Worker Fencing (AFTER_CLAIM & BEFORE_WEBHOOK_COMPLETE)
    await test('STEP 06F-7: Expired lease recovery & monotonic fencing prevent stale worker from committing after newer reclaim', async () => {
      const app = createApp();

      // 7A. Worker 1 pauses at AFTER_CLAIM -> lease expires -> Worker 2 completes -> Worker 1 resumes & is fenced out
      {
        const orderId = 'ORD-06F-FENCE-A';
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);

        const payload = await signPayHerePayload(orderId, '1500.00', 'PH-FENCE-A', '2');
        const idempKey = `payhere:${payload.payment_id}`;
        clearIdempotencyRecord(idempKey);

        let releaseWorker1!: () => void;
        let worker1PausedResolve!: () => void;
        const worker1Paused = new Promise<void>((res) => { worker1PausedResolve = res; });
        const worker1Gate = new Promise<void>((res) => { releaseWorker1 = res; });

        setWebhookTestHook(async (ctx) => {
          if (ctx.idempotencyKey === idempKey && ctx.attemptVersion === 1 && ctx.stage === 'AFTER_CLAIM') {
            worker1PausedResolve();
            await worker1Gate;
          }
        });

        const worker1Promise = app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        await worker1Paused;
        // Simulate stale lease expiration on crashed/delayed Worker 1
        env.db.webhook_events[0].lease_expires_at = new Date(Date.now() - 60_000).toISOString();

        const worker2Res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(worker2Res.status, 200);
        const w2Json: any = await worker2Res.json();
        assert.strictEqual(w2Json.status, 'PROCESSED');
        assert.strictEqual(env.db.webhook_events[0].attempt_version, 2);
        assert.strictEqual(env.db.webhook_events[0].status, 'completed');
        assert.strictEqual(env.db.products[0].stock, 18);

        releaseWorker1();
        const worker1Res = await worker1Promise;
        clearWebhookTestHook();

        assert.strictEqual(worker1Res.status, 409);
        const w1Json: any = await worker1Res.json();
        assert.strictEqual(w1Json.status, 'STALE_WORKER_FENCED');
        assert.strictEqual(w1Json.code, 'FENCING_TOKEN_SUPERSEDED');
        // Worker 2's completed state remains completely intact
        assert.strictEqual(env.db.webhook_events[0].status, 'completed');
        assert.strictEqual(env.db.webhook_events[0].attempt_version, 2);
        assert.strictEqual(env.db.products[0].stock, 18);
        assert.strictEqual(env.db.payment_audit_logs.length, 1);
      }

      // 7B. Worker 1 executes payments/orders/inventory in its uncommitted tx, pauses BEFORE_WEBHOOK_COMPLETE ->
      //     lease expires -> Worker 2 reclaims & commits -> Worker 1 resumes, hits fencing barrier, & rolls back cleanly
      {
        const orderId = 'ORD-06F-FENCE-B';
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);

        const payload = await signPayHerePayload(orderId, '1500.00', 'PH-FENCE-B', '2');
        const idempKey = `payhere:${payload.payment_id}`;
        clearIdempotencyRecord(idempKey);

        let releaseWorker1!: () => void;
        let worker1PausedResolve!: () => void;
        const worker1Paused = new Promise<void>((res) => { worker1PausedResolve = res; });
        const worker1Gate = new Promise<void>((res) => { releaseWorker1 = res; });

        setWebhookTestHook(async (ctx) => {
          if (ctx.idempotencyKey === idempKey && ctx.attemptVersion === 1 && ctx.stage === 'BEFORE_WEBHOOK_COMPLETE') {
            worker1PausedResolve();
            await worker1Gate;
          }
        });

        const worker1Promise = app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        await worker1Paused;
        // Verify Worker 1 mutations are still uncommitted in durable DB state
        assert.strictEqual(env.db.products[0].stock, 20);
        assert.strictEqual(env.db.payment_audit_logs.length, 0);

        env.db.webhook_events[0].lease_expires_at = new Date(Date.now() - 60_000).toISOString();

        const worker2Res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(worker2Res.status, 200);
        assert.strictEqual(env.db.products[0].stock, 18);

        releaseWorker1();
        const worker1Res = await worker1Promise;
        clearWebhookTestHook();

        assert.strictEqual(worker1Res.status, 409);
        const w1Json: any = await worker1Res.json();
        assert.strictEqual(w1Json.code, 'FENCING_TOKEN_SUPERSEDED');
        assert.strictEqual(env.getStats().rollbackCount, 1);
        assert.strictEqual(env.getStats().commitCount, 1);
        assert.strictEqual(env.db.webhook_events[0].status, 'completed');
        assert.strictEqual(env.db.webhook_events[0].attempt_version, 2);
        assert.strictEqual(env.db.products[0].stock, 18);
        assert.strictEqual(env.db.payment_audit_logs.length, 1);
      }
    });

    // 8. Permanent rejections cause ZERO mutations & persist rejection cleanly
    await test('STEP 06F-8: Permanent rejections (signature, unknown order, amount/currency/tenant mismatch, incomplete store) mutate zero state', async () => {
      const app = createApp();

      // Invalid signature
      {
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', 'ORD-06F-SIG'));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        const badRes = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            merchant_id: '1234567',
            order_id: 'ORD-06F-SIG',
            payment_id: 'PH-BAD-SIG',
            payhere_amount: '1500.00',
            payhere_currency: 'LKR',
            status_code: '2',
            md5sig: '0000INVALID0000'
          })
        });
        assert.strictEqual(badRes.status, 401);
        assertCleanRollbackState(env, 'ORD-06F-SIG');
        assert.strictEqual(env.db.webhook_events.length, 0);
      }

      // Unknown order (404)
      {
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', 'ORD-06F-REAL'));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        const payload = await signPayHerePayload('ORD-DOES-NOT-EXIST', '1500.00', 'PH-NO-ORD');
        clearIdempotencyRecord(`payhere:${payload.payment_id}`);
        const res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 404);
        const json: any = await res.json();
        assert.strictEqual(json.code, 'ORDER_NOT_FOUND');
        assert.strictEqual(env.db.webhook_events[0].status, 'failed');
        assert.strictEqual(env.db.webhook_events[0].failure_classification, 'PERMANENT_REJECTED');
        assertCleanRollbackState(env, 'ORD-06F-REAL');
      }

      // Amount mismatch (400), Currency mismatch (400), Tenant mismatch (403)
      const mismatchCases = [
        {
          name: 'amount',
          orderId: 'ORD-06F-AMT',
          payloadFn: () => signPayHerePayload('ORD-06F-AMT', '999.00', 'PH-AMT-BAD', '2', 'LKR'),
          expectedStatus: 400,
          expectedCode: 'AMOUNT_MISMATCH'
        },
        {
          name: 'currency',
          orderId: 'ORD-06F-CUR',
          payloadFn: () => signPayHerePayload('ORD-06F-CUR', '1500.00', 'PH-CUR-BAD', '2', 'USD'),
          expectedStatus: 400,
          expectedCode: 'CURRENCY_MISMATCH'
        },
        {
          name: 'tenant',
          orderId: 'ORD-06F-TNT',
          payloadFn: () => signPayHerePayload('ORD-06F-TNT', '1500.00', 'PH-TNT-BAD', '2', 'LKR', { tenant_id: 'TNT-OTHER-999' }),
          expectedStatus: 403,
          expectedCode: 'TENANT_MISMATCH'
        }
      ];

      for (const mc of mismatchCases) {
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', mc.orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        const payload = await mc.payloadFn();
        clearIdempotencyRecord(`payhere:${payload.payment_id}`);

        const res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, mc.expectedStatus, `${mc.name} mismatch must return ${mc.expectedStatus}`);
        const json: any = await res.json();
        assert.strictEqual(json.code, mc.expectedCode);
        assertCleanRollbackState(env, mc.orderId);
        assert.strictEqual(env.db.webhook_events[0].status, 'failed');
        assert.strictEqual(env.db.webhook_events[0].failure_classification, 'PERMANENT_REJECTED');

        // Duplicate replay remains deterministic 4xx without re-running mutations
        const replay = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(replay.status, mc.expectedStatus);
        const replayJson: any = await replay.json();
        assert.strictEqual(replayJson.duplicate, true);
        assert.strictEqual(replayJson.code, mc.expectedCode);
      }

      // Incomplete stores (PENDING_SETUP, IN_PROGRESS, FAILED)
      for (const storeState of ['PENDING_SETUP', 'IN_PROGRESS', 'FAILED'] as const) {
        const orderId = `ORD-06F-${storeState}`;
        const env = createStep06fTransactionalDb(createOrderSeed(storeState, 'TNT-INC-06F', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);

        const payload = await signWebxpayPayload(orderId, '1500.00', `WXP-${storeState}`, 'PAID');
        clearIdempotencyRecord(`webxpay:${payload.transaction_id}`);

        const res = await app.request('/api/webhooks/webxpay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 403);
        const json: any = await res.json();
        assert.strictEqual(json.code, 'STORE_SETUP_REQUIRED');
        assertCleanRollbackState(env, orderId);
        assert.strictEqual(env.db.webhook_events[0].status, 'failed');
        assert.strictEqual(env.db.webhook_events[0].failure_classification, 'PERMANENT_REJECTED');
      }
    });

    // 9. /api & /api/v1 alias parity (PAID commit & FAILED release) and production DB outage fail-closed
    await test('STEP 06F-9: /api and /api/v1 webhook parity (commit & release) and fail-closed DB outage handling', async () => {
      const app = createApp();

      // /api PAID commit via WebxPay
      {
        const orderId = 'ORD-06F-ALIAS-PAID';
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);

        const payload = await signWebxpayPayload(orderId, '1500.00', 'WXP-ALIAS-PAID', 'PAID');
        clearIdempotencyRecord(`webxpay:${payload.transaction_id}`);

        const res = await app.request('/api/webhooks/webxpay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 200);
        const json: any = await res.json();
        assert.strictEqual(json.status, 'PROCESSED');
        assert.strictEqual(env.db.inventory_reservations[0].status, 'COMMITTED');
        assert.strictEqual(env.db.products[0].stock, 18);
      }

      // /api/v1 CANCELLED release via PayHere (status_code '-1' = CANCELLED)
      {
        const orderId = 'ORD-06F-ALIAS-CANCEL';
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);

        const payload = await signPayHerePayload(orderId, '1500.00', 'PH-ALIAS-CANCEL', '-1');
        clearIdempotencyRecord(`payhere:${payload.payment_id}`);

        const res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 200);
        const json: any = await res.json();
        assert.strictEqual(json.status, 'PROCESSED');
        assert.strictEqual(json.paymentStatus, 'CANCELLED');
        assert.strictEqual(env.db.orders[0].status, 'cancelled');
        assert.strictEqual(env.db.orders[0].payment_status, 'failed');
        assert.strictEqual(env.db.inventory_reservations[0].status, 'RELEASED');
        assert.strictEqual(env.db.products[0].stock, 20);
        assert.strictEqual(env.db.webhook_events[0].status, 'completed');
      }

      // Transient onboarding lookup failure fails closed cleanly with 503 retry_pending
      {
        const orderId = 'ORD-06F-OUTAGE-ONB';
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        env.setFault('onboarding_lookup');

        const payload = await signPayHerePayload(orderId, '1500.00', 'PH-OUTAGE-ONB', '2');
        clearIdempotencyRecord(`payhere:${payload.payment_id}`);

        const res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 503);
        const json: any = await res.json();
        assert.strictEqual(json.status, 'TRANSIENT_FAILURE');
        assert.strictEqual(json.retryable, true);
        assertCleanRollbackState(env, orderId);
        assert.strictEqual(env.db.webhook_events[0].status, 'retry_pending');
      }

      // Claim outage fails closed with 503 TRANSIENT_FAILURE
      {
        const orderId = 'ORD-06F-OUTAGE-CLAIM';
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        env.setFault('webhook_claim');

        const payload = await signPayHerePayload(orderId, '1500.00', 'PH-OUTAGE-CLAIM', '2');
        clearIdempotencyRecord(`payhere:${payload.payment_id}`);

        const res = await app.request('/api/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 503);
        const json: any = await res.json();
        assert.strictEqual(json.status, 'TRANSIENT_FAILURE');
        assert.strictEqual(json.retryable, true);
      }

      // Production DB unavailable fails closed with 503 DATABASE_UNAVAILABLE
      try {
        process.env.NODE_ENV = 'production';
        setNeonSql(null as any);
        setDbPool(null);
        setUseNeon(false);
        const payload = await signPayHerePayload('ORD-06F-PROD-DOWN', '1500.00', 'PH-PROD-DOWN', '2');
        const res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 503);
        const json: any = await res.json();
        assert.strictEqual(json.error, 'DATABASE_UNAVAILABLE');
      } finally {
        process.env.NODE_ENV = prevNodeEnv;
      }
    });

    // 10. Legacy processing record recovery (NULL lease), old-worker fencing, active-lease protection & completed legacy replay
    await test('STEP 06F-10: Legacy NULL-lease processing records recover cleanly, fence old worker, replay completed events & protect active leases', async () => {
      const app = createApp();

      // 10A. Legacy 'processing' record with NULL lease recovers cleanly and processes once
      {
        const orderId = 'ORD-06F-LEG-REC';
        const paymentId = 'PH-LEG-REC-1';
        const idempKey = `payhere:${paymentId}`;
        const env = createStep06fTransactionalDb({
          ...createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId),
          webhook_events: [
            {
              id: 'WH-LEG-1',
              webhook_uid: 'WH-LEG-1',
              provider: 'payhere',
              event_id: idempKey,
              event_type: 'payment_notification',
              idempotency_key: idempKey,
              status: 'processing',
              attempt_version: null,
              lease_expires_at: null,
              retry_count: null,
              request_id: 'legacy-req-1',
              created_at: new Date(Date.now() - 300_000).toISOString(),
              updated_at: new Date(Date.now() - 300_000).toISOString()
            }
          ]
        });
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        clearIdempotencyRecord(idempKey);

        const payload = await signPayHerePayload(orderId, '1500.00', paymentId, '2');
        const res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 200);
        const body: any = await res.json();
        assert.strictEqual(body.status, 'PROCESSED');
        assert.strictEqual(env.db.webhook_events[0].status, 'completed');
        assert.strictEqual(env.db.webhook_events[0].attempt_version, 2);
        assert.strictEqual(env.db.payments[0].normalized_status, 'PAID');
        assert.strictEqual(env.db.orders[0].status, 'processing');
        assert.strictEqual(env.db.products[0].stock, 18);
      }

      // 10B. Active new-format lease (future non-null lease_expires_at) is NOT treated as stale
      {
        const orderId = 'ORD-06F-ACT-LEASE';
        const paymentId = 'PH-ACT-LEASE-1';
        const idempKey = `payhere:${paymentId}`;
        const futureLease = new Date(Date.now() + 90_000).toISOString();
        const env = createStep06fTransactionalDb({
          ...createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId),
          webhook_events: [
            {
              id: 'WH-ACT-1',
              webhook_uid: 'WH-ACT-1',
              provider: 'payhere',
              event_id: idempKey,
              event_type: 'payment_notification',
              idempotency_key: idempKey,
              status: 'processing',
              attempt_version: 1,
              lease_expires_at: futureLease,
              retry_count: 0,
              request_id: 'active-req-1',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          ]
        });
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        clearIdempotencyRecord(idempKey);

        const payload = await signPayHerePayload(orderId, '1500.00', paymentId, '2');
        const res = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(res.status, 409);
        const body: any = await res.json();
        assert.strictEqual(body.status, 'IN_PROGRESS');
        assert.strictEqual(env.db.webhook_events[0].attempt_version, 1);
        assert.strictEqual(env.db.webhook_events[0].lease_expires_at, futureLease);
        assertCleanRollbackState(env, orderId);
      }

      // 10C. Old worker attempting to finish after recovery of legacy row gets fenced out (409) cleanly
      {
        const orderId = 'ORD-06F-LEG-FENCE';
        const paymentId = 'PH-LEG-FENCE-1';
        const idempKey = `payhere:${paymentId}`;
        const env = createStep06fTransactionalDb(createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId));
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        clearIdempotencyRecord(idempKey);

        const payload = await signPayHerePayload(orderId, '1500.00', paymentId, '2');

        let releaseOldWorker!: () => void;
        let oldWorkerPausedResolve!: () => void;
        const oldWorkerPaused = new Promise<void>((res) => { oldWorkerPausedResolve = res; });
        const oldWorkerGate = new Promise<void>((res) => { releaseOldWorker = res; });

        setWebhookTestHook(async (ctx) => {
          if (ctx.idempotencyKey === idempKey && ctx.attemptVersion === 1 && ctx.stage === 'BEFORE_WEBHOOK_COMPLETE') {
            oldWorkerPausedResolve();
            await oldWorkerGate;
          }
        });

        const oldWorkerPromise = app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        await oldWorkerPaused;
        // Simulate legacy NULL lease (e.g., pre-upgrade in-flight record)
        env.db.webhook_events[0].lease_expires_at = null;

        // Recover via migration 038 + newer worker delivery
        await migration038WebhookFencingAndRecovery.up(env.neonSql);
        assert.ok(env.db.webhook_events[0].lease_expires_at !== null, 'Migration 038 must backfill expired lease timestamp');

        const recoveryRes = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(recoveryRes.status, 200);
        const recBody: any = await recoveryRes.json();
        assert.strictEqual(recBody.status, 'PROCESSED');
        assert.strictEqual(env.db.webhook_events[0].attempt_version, 2);

        releaseOldWorker();
        const oldWorkerRes = await oldWorkerPromise;
        clearWebhookTestHook();

        assert.strictEqual(oldWorkerRes.status, 409);
        const oldJson: any = await oldWorkerRes.json();
        assert.strictEqual(oldJson.code, 'FENCING_TOKEN_SUPERSEDED');
        assert.strictEqual(env.db.webhook_events[0].status, 'completed');
        assert.strictEqual(env.db.webhook_events[0].attempt_version, 2);
        assert.strictEqual(env.db.products[0].stock, 18);
        assert.strictEqual(env.db.payment_audit_logs.length, 1);
      }

      // 10D. Completed legacy event (no lease / null version) replays cleanly as no-op
      {
        const orderId = 'ORD-06F-LEG-DONE';
        const paymentId = 'PH-LEG-DONE-1';
        const idempKey = `payhere:${paymentId}`;
        const seed = createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId);
        seed.orders![0].status = 'processing';
        seed.orders![0].payment_status = 'paid';
        seed.payments![0].normalized_status = 'PAID';
        seed.inventory_reservations![0].status = 'COMMITTED';
        seed.products![0].stock = 18;
        const env = createStep06fTransactionalDb({
          ...seed,
          webhook_events: [
            {
              id: 'WH-LEG-DONE',
              webhook_uid: 'WH-LEG-DONE',
              provider: 'payhere',
              event_id: idempKey,
              event_type: 'payment_notification',
              idempotency_key: idempKey,
              status: 'completed',
              attempt_version: null,
              lease_expires_at: null,
              failure_classification: null,
              retry_count: null,
              created_at: new Date(Date.now() - 86400_000).toISOString(),
              updated_at: new Date(Date.now() - 86400_000).toISOString()
            }
          ]
        });
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        clearIdempotencyRecord(idempKey);

        const payload = await signPayHerePayload(orderId, '1500.00', paymentId, '2');
        const replayRes = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(replayRes.status, 200);
        const replayJson: any = await replayRes.json();
        assert.strictEqual(replayJson.status, 'IDEMPOTENT_SUCCESS');
        assert.strictEqual(env.db.products[0].stock, 18);
        assert.strictEqual(env.db.payment_audit_logs.length, 0);
      }

      // 10E. Recovered legacy NULL-lease event hitting transient failure remains retryable & succeeds on retry
      {
        const orderId = 'ORD-06F-LEG-TRANS';
        const paymentId = 'PH-LEG-TRANS-1';
        const idempKey = `payhere:${paymentId}`;
        const env = createStep06fTransactionalDb({
          ...createOrderSeed('COMPLETED', 'TNT-DEF-001', orderId),
          webhook_events: [
            {
              id: 'WH-LEG-TRANS',
              webhook_uid: 'WH-LEG-TRANS',
              provider: 'payhere',
              event_id: idempKey,
              event_type: 'payment_notification',
              idempotency_key: idempKey,
              status: 'processing',
              attempt_version: 1,
              lease_expires_at: null,
              retry_count: 0,
              request_id: 'legacy-trans-req-1',
              created_at: new Date(Date.now() - 300_000).toISOString(),
              updated_at: new Date(Date.now() - 300_000).toISOString()
            }
          ]
        });
        setNeonSql(env.neonSql);
        setDbPool(env.pool);
        setUseNeon(true);
        clearIdempotencyRecord(idempKey);

        await migration038WebhookFencingAndRecovery.up(env.neonSql);

        const payload = await signPayHerePayload(orderId, '1500.00', paymentId, '2');

        // Reclaimed (v2) then transient DB failure on order_update -> must roll back & stay retryable
        env.setFault('order_update');
        const transRes = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(transRes.status, 503);
        const transJson: any = await transRes.json();
        assert.strictEqual(transJson.status, 'TRANSIENT_FAILURE');
        assert.strictEqual(transJson.retryable, true);
        assertCleanRollbackState(env, orderId);
        assert.strictEqual(env.db.webhook_events[0].status, 'retry_pending');
        assert.strictEqual(env.db.webhook_events[0].attempt_version, 2);
        assert.strictEqual(env.db.webhook_events[0].retry_count, 1);

        // Retry after recovery -> succeeds with attempt_version 3
        env.setFault(null);
        const okRes = await app.request('/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        assert.strictEqual(okRes.status, 200);
        const okJson: any = await okRes.json();
        assert.strictEqual(okJson.status, 'PROCESSED');
        assert.strictEqual(env.db.webhook_events[0].status, 'completed');
        assert.strictEqual(env.db.webhook_events[0].attempt_version, 3);
        assert.strictEqual(env.db.products[0].stock, 18);
      }
    });

    // 11. Migration 038 rerun/idempotency on fresh and existing databases
    await test('STEP 06F-11: Migration 038 backfill is safe and idempotent on fresh, existing, and rerun databases', async () => {
      // Fresh DB (no existing webhook_events rows)
      const freshEnv = createStep06fTransactionalDb({ tenants: [] });
      await migration038WebhookFencingAndRecovery.up(freshEnv.neonSql);
      await migration038WebhookFencingAndRecovery.up(freshEnv.neonSql);
      assert.strictEqual(freshEnv.db.webhook_events.length, 0);

      // Existing DB with mixed legacy & active rows
      const futureLease = new Date(Date.now() + 120_000).toISOString();
      const existingEnv = createStep06fTransactionalDb({
        tenants: [],
        webhook_events: [
          { id: 'WH-MIG-LEG-PROC', idempotency_key: 'k-leg-proc', status: 'processing', attempt_version: null, lease_expires_at: null, retry_count: null },
          { id: 'WH-MIG-ACT-PROC', idempotency_key: 'k-act-proc', status: 'processing', attempt_version: 2, lease_expires_at: futureLease, retry_count: 1 },
          { id: 'WH-MIG-DONE', idempotency_key: 'k-done', status: 'completed', attempt_version: null, lease_expires_at: null, retry_count: null }
        ]
      });

      await migration038WebhookFencingAndRecovery.up(existingEnv.neonSql);
      const legAfterFirst = { ...existingEnv.db.webhook_events[0] };
      const actAfterFirst = { ...existingEnv.db.webhook_events[1] };
      const doneAfterFirst = { ...existingEnv.db.webhook_events[2] };

      assert.strictEqual(legAfterFirst.attempt_version, 1);
      assert.strictEqual(legAfterFirst.retry_count, 0);
      assert.ok(legAfterFirst.lease_expires_at && Date.parse(legAfterFirst.lease_expires_at) < Date.now(), 'Legacy processing row must get expired lease');
      assert.strictEqual(actAfterFirst.lease_expires_at, futureLease, 'Active future lease must not be overwritten');
      assert.strictEqual(actAfterFirst.attempt_version, 2);
      assert.strictEqual(doneAfterFirst.status, 'completed');
      assert.strictEqual(doneAfterFirst.attempt_version, 1);

      // Idempotent second run
      await migration038WebhookFencingAndRecovery.up(existingEnv.neonSql);
      assert.deepStrictEqual(existingEnv.db.webhook_events[0], legAfterFirst);
      assert.deepStrictEqual(existingEnv.db.webhook_events[1], actAfterFirst);
      assert.deepStrictEqual(existingEnv.db.webhook_events[2], doneAfterFirst);
    });
  } finally {
    clearWebhookTestHook();
    setNeonSql(prevSql);
    setDbPool(prevPool);
    setUseNeon(prevUseNeon);
    if (prevCached) {
      setCachedDb(prevCached);
      setMemoryCachedDb(prevCached);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  (async () => {
    let passed = 0;
    let failed = 0;
    const test = async (name: string, fn: () => Promise<void> | void) => {
      try {
        await fn();
        console.log(`PASS: ${name}`);
        passed++;
      } catch (err) {
        console.error(`FAIL: ${name}`, err);
        failed++;
      }
    };
    await runStep06fWebhookAtomicitySuite(test);
    console.log(`Summary: ${passed} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  })();
}
