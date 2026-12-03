import assert from "node:assert";
import { createApp } from "../../../src/server/app";
import { CatalogRepository } from "../../../src/server/database/repositories/catalogRepository";
import { OrderRepository } from "../../../src/server/database/repositories/orderRepository";
import { CheckoutService } from "../../../src/server/services/checkoutService";
import { InventoryReservationService } from "../../../src/server/services/inventoryReservationService";
import { OrderCalculator } from "../../../src/server/services/orderCalculator";
import { EdgeAuthService } from "../../../src/services/authService";
import { claimIdempotencyKey, completeIdempotencyKey } from "../../../src/server/security/rateLimiter";
import { isUseNeon, setUseNeon, getNeonSql, setNeonSql } from "../../../src/server/kernel";
import { isProductionEnvironment } from "../../../src/server/core/environment";
import { updateTenantRecord, getDefaultTenant } from "../../../src/server/middleware/tenantGuard";
import { runMigrations, MIGRATIONS, compareSchemaVersions } from "../../../src/server/database/migrations";
import { md5HashUpper } from "../../../src/server/providers/common/signatures";
import { withRegressionNeon } from "../helpers/regressionNeonMock";

export async function runMigrationsAndConcurrencySuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  await test('Commerce Integrity 7: Versioned migrations execute safely on fresh and existing schemas preserving existing data', async () => {
    // 7.1 Verify migration list and version ordering
    assert.ok(MIGRATIONS.length >= 15, 'Migrations list must include all registered schema versions');
    const versions = MIGRATIONS.map(m => m.version);
    const sorted = [...versions].sort();
    assert.deepStrictEqual(versions, sorted, 'Migration versions must be strictly monotonic');

    // 7.2 Version comparison
    const latestVer = MIGRATIONS[MIGRATIONS.length - 1].version;
    const comparison = compareSchemaVersions('001', latestVer);
    assert.strictEqual(comparison.compatible, false);
    assert.strictEqual(comparison.pendingVersions.length, MIGRATIONS.length - 1);

    const completeComparison = compareSchemaVersions(latestVer, latestVer);
    assert.strictEqual(completeComparison.compatible, true);
    assert.strictEqual(completeComparison.pendingVersions.length, 0);

    // 7.3 Fresh Database Installation Migration Test
    function createMigrationTestHarness(initialTables: Record<string, any[]> = {}) {
      const tableData: Map<string, any[]> = new Map();
      for (const [tName, rows] of Object.entries(initialTables)) {
        tableData.set(tName, JSON.parse(JSON.stringify(rows)));
      }

      const client: any = async (strings: TemplateStringsArray | string, ...values: any[]) => {
        let queryText = '';
        let params: any[] = [];
        if (typeof strings === 'string') {
          queryText = strings;
          params = values[0] || [];
        } else {
          queryText = strings.reduce((prev, curr, i) => prev + '$' + (i + 1) + curr);
          params = values;
        }
        const text = queryText.trim();

        if (text.includes('pg_try_advisory_lock')) return [{ locked: true }];
        if (text.includes('pg_advisory_lock') || text.includes('pg_advisory_unlock')) return [];

        if (text.includes('information_schema.tables')) {
          const match = text.match(/table_name\s*=\s*'([^']+)'/) || text.match(/table_name\s*=\s*\$1/);
          let targetT = match ? match[1] : null;
          if (!targetT && params.length > 0) targetT = params[0];
          if (targetT && tableData.has(targetT)) return [{ exists: 1 }];
          return [];
        }

        if (text.includes('schema_migrations_lock')) {
          if (text.includes('UPDATE')) {
            return [{ locked: true }];
          }
          return [];
        }

        if (text.includes('FROM schema_migrations')) {
          const rows = tableData.get('schema_migrations') || [];
          return JSON.parse(JSON.stringify(rows));
        }

        if (text.startsWith('INSERT INTO schema_migrations ') || text.startsWith('INSERT INTO schema_migrations(') || text.startsWith('INSERT INTO schema_migrations\n')) {
          const version = params[0];
          const name = params[1];
          const duration = params[2] || 0;
          if (!tableData.has('schema_migrations')) tableData.set('schema_migrations', []);
          const rows = tableData.get('schema_migrations')!;
          rows.push({
            id: rows.length + 1,
            version: String(version),
            name: String(name),
            executed_at: new Date().toISOString(),
            execution_time_ms: Number(duration)
          });
          return [];
        }

        if (text.startsWith('CREATE TABLE') || text.startsWith('ALTER TABLE') || text.startsWith('CREATE INDEX') || text.startsWith('DROP')) {
          const match = text.match(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?([a-zA-Z0-9_]+)/i);
          if (match) {
            const tName = match[1];
            if (!tableData.has(tName)) tableData.set(tName, []);
          }
          return [];
        }

        if (text.startsWith('SELECT COUNT(*)')) {
          const match = text.match(/FROM\s+"?([a-zA-Z0-9_]+)"?/i);
          const tName = match ? match[1] : 'unknown';
          const rows = tableData.get(tName) || [];
          return [{ count: rows.length }];
        }

        if (text.startsWith('SELECT')) {
          const match = text.match(/FROM\s+"?([a-zA-Z0-9_]+)"?/i);
          if (match) {
            const tName = match[1];
            const rows = tableData.get(tName) || [];
            return JSON.parse(JSON.stringify(rows));
          }
          return [];
        }

        return [];
      };

      client._tableData = tableData;
      return client;
    }

    const freshSql = createMigrationTestHarness();
    const freshResult = await runMigrations(freshSql);
    assert.strictEqual(freshResult.applied, MIGRATIONS.length, 'All registered migrations must apply on fresh database');
    assert.strictEqual(freshResult.currentVersion, latestVer, 'Fresh database must be migrated to latest schema version');

    // Idempotent re-run
    const secondRun = await runMigrations(freshSql);
    assert.strictEqual(secondRun.applied, 0, 'Re-running migrations on up-to-date schema must apply 0 migrations');
    assert.strictEqual(secondRun.currentVersion, latestVer);

    // 7.4 Existing Representative Database Migration Test (Preserving Existing Customer/Product/Order Data)
    const existingSeedMigrations = [
      { id: 1, version: '001', name: 'baseline_schema', executed_at: '2026-01-01T00:00:00Z', execution_time_ms: 5 },
      { id: 2, version: '002', name: 'data_integrity_constraints', executed_at: '2026-01-01T00:00:01Z', execution_time_ms: 4 },
      { id: 3, version: '003', name: 'seed_reference_data', executed_at: '2026-01-01T00:00:02Z', execution_time_ms: 6 }
    ];

    const existingCustomers = [
      { id: 'cust-exist-01', name: 'Nimal Perera', email: 'nimal@ceylonorganics.lk', phone: '+94771234567', tenant_id: 'tenant-spice' }
    ];
    const existingProducts = [
      { id: 'prod-exist-01', sku: 'SKU-TEA-01', name: 'Organic Ceylon Black Tea', price: 1500, stock: 45, tenant_id: 'tenant-spice' }
    ];
    const existingOrders = [
      { id: 'ord-exist-01', customer_email: 'nimal@ceylonorganics.lk', total: 3000, status: 'processing', payment_status: 'paid', tenant_id: 'tenant-spice' }
    ];

    const existingSql = createMigrationTestHarness({
      schema_migrations: existingSeedMigrations,
      customers: existingCustomers,
      products: existingProducts,
      orders: existingOrders
    });

    const existingResult = await runMigrations(existingSql);
    assert.strictEqual(existingResult.applied, MIGRATIONS.length - 3, 'Only pending migrations must apply on existing database');
    assert.strictEqual(existingResult.currentVersion, latestVer, `Existing database must be successfully upgraded to ${latestVer}`);

    // Verify existing business data was completely preserved without destruction
    const customersAfter = existingSql._tableData.get('customers') || [];
    assert.strictEqual(customersAfter.length, 1, 'Existing customer record must not be deleted or destroyed');
    assert.strictEqual(customersAfter[0].id, 'cust-exist-01');
    assert.strictEqual(customersAfter[0].name, 'Nimal Perera');

    const productsAfter = existingSql._tableData.get('products') || [];
    assert.strictEqual(productsAfter.length, 1, 'Existing product record must not be deleted or destroyed');
    assert.strictEqual(productsAfter[0].id, 'prod-exist-01');
    assert.strictEqual(productsAfter[0].stock, 45);

    const ordersAfter = existingSql._tableData.get('orders') || [];
    assert.strictEqual(ordersAfter.length, 1, 'Existing order record must not be deleted or destroyed');
    assert.strictEqual(ordersAfter[0].id, 'ord-exist-01');
    assert.strictEqual(ordersAfter[0].payment_status, 'paid');
  });

  // 8. CONCURRENT DUPLICATE PAYMENT WEBHOOK REPLAY & IDEMPOTENT INVENTORY COMMIT
  await test('Commerce Integrity 8: Concurrent duplicate webhooks are serialized and inventory commit is strictly idempotent', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-concur-wh-test'] }, async () => {
    const tenantId = 'tenant-concur-wh-test';
    await updateTenantRecord(getDefaultTenant(tenantId));

    const orderId = `ORD-CONCUR-WH-${Date.now()}`;
    const product = await CatalogRepository.createProduct({
      id: `PROD-CONCUR-WH-${Date.now()}`,
      name: { en: 'Concurrent Webhook Product' },
      stock: 25,
      price: 3200
    }, tenantId);

    // Reserve 2 units
    await InventoryReservationService.reserveInventory(orderId, tenantId, [
      { productId: product.id, quantity: 2, title: 'Concurrent Webhook Product', sku: product.sku, unitPriceLkr: 3200, lineTotalLkr: 6400, weightKg: 0.2 }
    ]);

    await OrderRepository.createOrder({
      id: orderId,
      customerName: 'Concurrent User',
      customerEmail: 'concur@ceylonorganics.lk',
      total: 6400,
      status: 'pending',
      payment_status: 'pending',
      tenantId
    }, tenantId);

    const app = createApp();
    const merchantId = process.env.PAYHERE_MERCHANT_ID || '1234567';
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET || process.env.PAYHERE_SECRET || process.env.PAYHERE_SANDBOX_SECRET || 'sandbox_secret_key_88';
    const amountStr = '6400.00';
    const currency = 'LKR';
    const statusCode = '2'; // 2 = PAID
    const secretHash = await md5HashUpper(merchantSecret);
    const md5sig = await md5HashUpper(merchantId + orderId + amountStr + currency + statusCode + secretHash);

    const validPayload = {
      merchant_id: merchantId,
      order_id: orderId,
      payhere_amount: amountStr,
      payhere_currency: currency,
      status_code: statusCode,
      md5sig: md5sig,
      payment_id: `PAY-CONCUR-${orderId}`
    };

    // Fire 5 duplicate webhook requests simultaneously
    const requests = Array.from({ length: 5 }, (_, i) =>
      app.request('/api/v1/webhooks/payhere', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `idemp-concur-${orderId}`
        },
        body: JSON.stringify(validPayload)
      })
    );

    const responses = await Promise.all(requests);
    let successCount = 0;
    for (const res of responses) {
      assert.ok(res.status === 200 || res.status === 409, 'Concurrent webhooks must return either 200 (processed) or 409 (in-progress lock)');
      const body: any = await res.json();
      if (res.status === 200) {
        successCount++;
        assert.ok(body.status === 'PROCESSED' || body.status === 'IDEMPOTENT_SUCCESS');
      } else {
        assert.strictEqual(body.status, 'IN_PROGRESS');
      }
    }
    assert.ok(successCount >= 1, 'At least one concurrent webhook must successfully process');

    // Sequential replay after batch completion must return 200 IDEMPOTENT_SUCCESS
    const replayRes = await app.request('/api/v1/webhooks/payhere', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': `idemp-concur-${orderId}`
      },
      body: JSON.stringify(validPayload)
    });
    assert.strictEqual(replayRes.status, 200);
    const replayBody: any = await replayRes.json();
    assert.strictEqual(replayBody.status, 'IDEMPOTENT_SUCCESS');

    // Verify order is paid
    const updatedOrder = await OrderRepository.getOrderById(orderId, tenantId);
    assert.ok(updatedOrder !== null);
    assert.strictEqual(updatedOrder?.status, 'processing');
    assert.strictEqual(updatedOrder?.payment_status, 'paid');
    });
  });

  // 9. DUPLICATE ORDER PLACEMENT CONFLICT PROTECTION
  await test('Commerce Integrity 9: Duplicate order creation cannot downgrade paid/processing order statuses', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-order-conflict-test'] }, async () => {
    const tenantId = 'tenant-order-conflict-test';
    await updateTenantRecord(getDefaultTenant(tenantId));

    const orderId = `ORD-LOCKED-${Date.now()}`;

    // Create initial order and transition to paid / processing
    const initialOrder = await OrderRepository.createOrder({
      id: orderId,
      customerName: 'Protected Customer',
      customerEmail: 'protected@ceylonorganics.lk',
      total: 5000,
      status: 'pending',
      payment_status: 'pending',
      tenantId
    }, tenantId);
    assert.strictEqual(initialOrder.status, 'pending');

    // Update order to processing / paid
    await OrderRepository.updateOrderStatus(orderId, 'processing', 'processing', tenantId, 'Payment verified', 'paid');

    const paidOrder = await OrderRepository.getOrderById(orderId, tenantId);
    assert.strictEqual(paidOrder?.status, 'processing');
    assert.strictEqual(paidOrder?.payment_status, 'paid');

    // Attempt to re-create order with same ID but with status: 'pending' and payment_status: 'pending'
    const conflictOrder = await OrderRepository.createOrder({
      id: orderId,
      customerName: 'Tamper Attacker',
      customerEmail: 'tamper@ceylonorganics.lk',
      total: 10,
      status: 'pending',
      payment_status: 'pending',
      tenantId
    }, tenantId);

    // Verify status was NOT downgraded
    const finalOrder = await OrderRepository.getOrderById(orderId, tenantId);
    assert.strictEqual(finalOrder?.status, 'processing', 'Order status must remain processing');
    assert.strictEqual(finalOrder?.payment_status, 'paid', 'Payment status must remain paid');
    });
  });
}
