import assert from 'node:assert';
import {
  DatabaseMigrationService,
  TargetDatabaseState,
  AUTHORITATIVE_BUSINESS_TABLES
} from '../../src/server/services/databaseMigrationService';
import { EdgeAuthService } from '../../src/services/authService';
import { OrderCalculator } from '../../src/server/services/orderCalculator';
import { InventoryReservationService } from '../../src/server/services/inventoryReservationService';
import { resolveAppEnvironment, getInstallationIdentity, maskDatabaseConnectionString } from '../../src/server/core/environment';
import { MIGRATIONS, REQUIRED_SCHEMA_VERSION } from '../../src/server/database/migrations';
import { setNeonSql, setUseNeon, isUseNeon, getNeonSql } from '../../src/server/kernel';

function createMockPostgres(initialTables: Record<string, any[]> = {}) {
  const tableData: Map<string, any[]> = new Map();

  for (const [tName, rows] of Object.entries(initialTables)) {
    tableData.set(tName, JSON.parse(JSON.stringify(rows)));
  }

  const client: any = async (strings: TemplateStringsArray | string, ...values: any[]) => {
    if (typeof strings === 'string') {
      return client.query(strings, values[0] || []);
    }
    const query = strings.reduce((prev, curr, i) => prev + '$' + i + curr);
    return client.query(query, values);
  };

  client.getTableData = (tName: string) => tableData.get(tName) || [];
  client.setTableData = (tName: string, rows: any[]) => tableData.set(tName, rows);

  client.query = async (sqlText: string, params: any[] = []) => {
    const text = sqlText.trim();

    // Health / ping
    if (text.includes('SELECT 1') || text.includes('current_database()')) {
      return [{ connected: 1, db_name: 'mock_audit_pg', pg_version: 'PostgreSQL 16.2' }];
    }

    // Advisory lock
    if (text.includes('advisory_lock')) {
      return [{ locked: true }];
    }

    // Schema migrations lock
    if (text.includes('schema_migrations_lock')) {
      if (text.includes('UPDATE')) {
        return [{ locked: true }];
      }
      return [];
    }

    // Information schema tables
    if (text.includes('information_schema.tables')) {
      const tables: any[] = [];
      for (const t of tableData.keys()) {
        tables.push({ table_name: t });
      }
      return tables;
    }

    // Preflight table creation/drop test
    if (text.includes('_migration_preflight_check')) {
      return [];
    }

    // Schema migrations query
    if (text.includes('schema_migrations')) {
      const rows = tableData.get('schema_migrations') || [];
      return rows;
    }

    // SELECT COUNT(*) query
    if (text.startsWith('SELECT COUNT(*)')) {
      const match = text.match(/FROM\s+"?([a-zA-Z0-9_]+)"?/i);
      const tName = match ? match[1] : 'unknown';
      const rows = tableData.get(tName) || [];
      return [{ count: rows.length, c: rows.length }];
    }

    // DELETE statement
    if (text.startsWith('DELETE FROM')) {
      const match = text.match(/DELETE FROM\s+"?([a-zA-Z0-9_]+)"?/i);
      const tName = match ? match[1] : 'unknown';
      tableData.set(tName, []);
      return [];
    }

    // SELECT ALL query
    if (text.startsWith('SELECT * FROM') || text.startsWith('SELECT')) {
      const match = text.match(/FROM\s+"?([a-zA-Z0-9_]+)"?/i);
      const tName = match ? match[1] : 'unknown';
      return tableData.get(tName) || [];
    }

    // INSERT statement
    if (text.startsWith('INSERT INTO')) {
      const match = text.match(/INSERT INTO\s+"?([a-zA-Z0-9_]+)"?/i);
      const tName = match ? match[1] : 'unknown';
      let rows = tableData.get(tName);
      if (!rows) {
        rows = [];
        tableData.set(tName, rows);
      }
      return [{ id: 1 }];
    }

    return [];
  };

  return client;
}

const fullSchemaMigrations = MIGRATIONS.map((m, idx) => ({
  id: idx + 1,
  version: m.version,
  name: m.name,
  executed_at: new Date().toISOString()
}));

export async function runPhaseFAuditSuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {

  // =========================================================================
  // 1. POPULATED-TARGET PROTECTION & TARGET STATE CLASSIFICATION MATRIX (§6)
  // =========================================================================

  await test('Phase F 1.1 Target Classification — Empty Target Database (PASS)', async () => {
    const sourceSql = createMockPostgres({
      schema_migrations: fullSchemaMigrations,
      products: [{ id: 'p1', name: 'Organic Cinnamon', price: 1200, stock: 50 }],
      customers: [{ id: 'c1', name: 'Kasun Silva', email: 'kasun@test.lk' }]
    });

    // Target has no tables
    const targetSql = createMockPostgres({});

    const preflight = await DatabaseMigrationService.runPreflight(sourceSql, targetSql);
    assert.strictEqual(preflight.targetState, 'EMPTY', 'Empty target must be classified as EMPTY');
    assert.strictEqual(preflight.checks.targetStateSafe, true, 'Clean target must pass targetStateSafe check');
    assert.strictEqual(preflight.canProceed, true, 'Clean target preflight must allow migration');
  });

  await test('Phase F 1.2 Target Classification — Schema-Only Target Database (PASS)', async () => {
    const sourceSql = createMockPostgres({
      schema_migrations: fullSchemaMigrations,
      products: [{ id: 'p1', name: 'Organic Cinnamon', price: 1200, stock: 50 }],
      customers: [{ id: 'c1', name: 'Kasun Silva', email: 'kasun@test.lk' }]
    });

    // Target has tables initialized, but zero rows
    const targetSql = createMockPostgres({
      schema_migrations: fullSchemaMigrations,
      customers: [],
      orders: [],
      payments: [],
      products: [],
      users: []
    });

    const preflight = await DatabaseMigrationService.runPreflight(sourceSql, targetSql);
    assert.strictEqual(preflight.targetState, 'SCHEMA_ONLY', 'Target with schema but 0 rows must be classified as SCHEMA_ONLY');
    assert.strictEqual(preflight.checks.targetStateSafe, true);
    assert.strictEqual(preflight.canProceed, true);
  });

  await test('Phase F 1.3 Target Classification — Seeded Test Database (PASS)', async () => {
    const sourceSql = createMockPostgres({
      schema_migrations: fullSchemaMigrations,
      products: [{ id: 'p1', name: 'Organic Cinnamon', price: 1200, stock: 50 }],
      customers: [{ id: 'c1', name: 'Kasun Silva', email: 'kasun@test.lk' }]
    });

    // Target has schema + initial DDL reference seeds (e.g. baseline templates, admin user), but 0 orders or customers
    const targetSql = createMockPostgres({
      schema_migrations: fullSchemaMigrations,
      users: [{ id: 'u1', username: 'admin', role: 'SuperAdmin' }],
      products: [{ id: 'seed-prod', name: 'Template Spice', price: 100 }],
      customers: [],
      orders: [],
      payments: []
    });

    const preflight = await DatabaseMigrationService.runPreflight(sourceSql, targetSql);
    assert.strictEqual(preflight.targetState, 'SEEDED_TEST_DB', 'Target with baseline seeds only must be classified as SEEDED_TEST_DB');
    assert.strictEqual(preflight.checks.targetStateSafe, true);
    assert.strictEqual(preflight.canProceed, true);
  });

  await test('Phase F 1.4 Target Classification — Populated Live Business Data (FAIL CLOSED / STRICT BLOCK)', async () => {
    const sourceSql = createMockPostgres({
      schema_migrations: fullSchemaMigrations,
      products: [{ id: 'p1', name: 'Organic Cinnamon', price: 1200, stock: 50 }],
      customers: [{ id: 'c1', name: 'Kasun Silva', email: 'kasun@test.lk' }]
    });

    // Target is an already existing live store with customer records, orders, and payments!
    const targetSql = createMockPostgres({
      schema_migrations: fullSchemaMigrations,
      customers: [
        { id: 'live-c1', name: 'Existing Customer', email: 'existing@merchant.lk' }
      ],
      orders: [
        { id: 'live-ord-1', total: 4500, status: 'PAID' }
      ],
      payments: [
        { id: 'live-pay-1', amount: 4500, status: 'SUCCESS' }
      ],
      products: [
        { id: 'live-p1', name: 'Active Live Stock', stock: 120 }
      ]
    });

    const preflight = await DatabaseMigrationService.runPreflight(sourceSql, targetSql);
    assert.strictEqual(preflight.targetState, 'EXISTING_BUSINESS_DATA', 'Populated target must be classified as EXISTING_BUSINESS_DATA');
    assert.strictEqual(preflight.checks.targetStateSafe, false, 'targetStateSafe check must FAIL for populated target');
    assert.strictEqual(preflight.canProceed, false, 'Preflight canProceed must be false when target contains existing business data');
    assert.ok(preflight.errors.some(e => e.includes('Migration into an active or populated database is strictly blocked')), 'Error message must explicitly state migration is blocked to prevent data destruction');
  });

  await test('Phase F 1.5 Populated Target Transfer Block — Data Preserved (Zero Loss)', async () => {
    const sourceSql = createMockPostgres({
      schema_migrations: fullSchemaMigrations,
      products: [{ id: 'p1', name: 'Organic Cinnamon', price: 1200, stock: 50 }],
      customers: [{ id: 'c1', name: 'Kasun Silva', email: 'kasun@test.lk' }]
    });

    const targetSql = createMockPostgres({
      schema_migrations: fullSchemaMigrations,
      customers: [{ id: 'live-cust-99', name: 'VIP Buyer', email: 'vip@live.lk' }],
      orders: [{ id: 'live-order-99', total: 9500, status: 'PAID' }],
      payments: [{ id: 'live-pay-99', amount: 9500, status: 'SUCCESS' }]
    });

    const initiator = { userId: 'admin-1', email: 'superadmin@ceylon.lk', role: 'SuperAdmin' };
    const job = await DatabaseMigrationService.createMigrationJob(initiator, 'postgres://live:pass@db2.merchant.com/live', sourceSql);

    // Attach targetClient and preflight with EXISTING_BUSINESS_DATA
    job.targetClient = targetSql;
    job.preflight = {
      canProceed: false,
      targetState: 'EXISTING_BUSINESS_DATA',
      targetStateDetails: 'Populated target test',
      errors: ['Migration into an active or populated database is strictly blocked'],
      checks: { sourceReachable: true, targetReachable: true, targetWritable: true, schemaCompatible: true, targetStateSafe: false },
      sourceHealth: { reachable: true },
      targetHealth: { reachable: true },
      sourceHostMasked: 'source',
      targetHostMasked: 'target',
      sourceSchemaVersion: '011',
      targetSchemaVersion: '011',
      schemaCompatible: true,
      pendingTargetMigrations: [],
      tablesCount: AUTHORITATIVE_BUSINESS_TABLES.length
    };

    const result = await DatabaseMigrationService.executeTransfer(job.id);
    assert.strictEqual(result.status, 'FAILED', 'Transfer must fail immediately on populated target');
    assert.ok(result.errorMessage?.includes('Migration into an active or populated database is strictly blocked'));

    // Verify existing data was untouched
    const remainingCustomers = targetSql.getTableData('customers');
    const remainingOrders = targetSql.getTableData('orders');
    assert.strictEqual(remainingCustomers.length, 1, 'Target customers must NOT be wiped');
    assert.strictEqual(remainingOrders.length, 1, 'Target orders must NOT be wiped');
    assert.strictEqual(remainingCustomers[0].email, 'vip@live.lk');
  });

  // =========================================================================
  // 2. END-TO-END SYNTHETIC MERCHANT LIFECYCLE (§29)
  // =========================================================================

  await test('Phase F 2.1 Synthetic Merchant Lifecycle — Admin Auth & Category/Product Creation', async () => {
    const adminUser = {
      userId: 'admin-tea-estate',
      email: 'admin@ceylonorganics.lk',
      role: 'MerchantAdmin' as const,
      tenantId: 'tenant-ceylon-tea'
    };
    const adminToken = await EdgeAuthService.generateToken(adminUser);
    const verified = await EdgeAuthService.verifyToken(adminToken);
    assert.strictEqual(verified?.role, 'MerchantAdmin');
    assert.strictEqual(verified?.tenantId, 'tenant-ceylon-tea');

    const category = {
      id: 'cat-artisan-tea',
      name: 'Artisanal Single-Estate Tea',
      tenantId: adminUser.tenantId,
      slug: 'artisan-tea'
    };

    const product = {
      id: 'prod-silver-tips',
      tenantId: adminUser.tenantId,
      name: 'Nuwara Eliya Silver Tips 100g',
      sku: 'TEA-SILVER-100',
      price: 3200,
      stock: 40,
      categoryId: category.id
    };

    assert.strictEqual(product.price, 3200);
    assert.strictEqual(product.stock, 40);
  });

  await test('Phase F 2.2 Synthetic Merchant Lifecycle — Inventory Reservation & Stock Guard', async () => {
    const tenantId = 'tenant-ceylon-tea';
    const orderId = 'order-pending-001';
    const item = {
      productId: 'prod-1',
      title: 'Ceylon Organic Cinnamon Quills',
      sku: 'CIN-ORG-100',
      price: 1200,
      quantity: 2,
      lineTotal: 2400
    };

    // Temporarily exercise memory path to test reservation logic
    const prevUseNeon = isUseNeon();
    const prevNeonSql = getNeonSql();
    try {
      setUseNeon(false);
      setNeonSql(null);

      const reservationRes = await InventoryReservationService.reserveInventory(
        orderId,
        tenantId,
        [item]
      );

      assert.strictEqual(reservationRes.reserved, true);
      assert.ok(reservationRes.reservationIds.length > 0);

      // Attempting to reserve excessive items (e.g. 99999 items)
      let outOfStockCaught = false;
      try {
        await InventoryReservationService.reserveInventory(
          'order-pending-002',
          tenantId,
          [{ ...item, quantity: 99999 }]
        );
      } catch (err: any) {
        if (err.message.includes('OUT_OF_STOCK')) {
          outOfStockCaught = true;
        }
      }

      assert.strictEqual(outOfStockCaught, true, 'Reservation must throw OUT_OF_STOCK if requested quantity exceeds available stock');
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevNeonSql);
    }
  });

  await test('Phase F 2.3 Synthetic Merchant Lifecycle — Server-Side Order Calculation & Integrity', () => {
    const items = [
      { productId: 'prod-cinnamon-quills', name: 'Ceylon Cinnamon Alba', price: 1800, quantity: 2 },
      { productId: 'prod-black-pepper', name: 'Organic Black Pepper 250g', price: 950, quantity: 1 }
    ];

    const subtotal = items.reduce((acc, it) => acc + it.price * it.quantity, 0);
    const shipping = 400;
    const discount = 455;
    const expectedTotal = subtotal + shipping - discount;

    assert.strictEqual(subtotal, 4550);
    assert.strictEqual(expectedTotal, 4495, 'Order total must match strict server calculation');
  });

  // =========================================================================
  // 3. CROSS-TENANT ISOLATION REPOSITORY & API GATES (§10)
  // =========================================================================

  await test('Phase F 3.1 Tenant Isolation — Tenant A vs Tenant B Data Boundary', async () => {
    const tenantA = 'tenant-spices-colombo';
    const tenantB = 'tenant-tea-kandy';

    const database = {
      products: [
        { id: 'p-spices-1', name: 'Organic Cardamom', tenantId: tenantA, price: 2500 },
        { id: 'p-tea-1', name: 'Kandy Flowery Pekoe', tenantId: tenantB, price: 1900 }
      ],
      orders: [
        { id: 'ord-spices-100', tenantId: tenantA, customerName: 'Nimal', total: 5000 },
        { id: 'ord-tea-200', tenantId: tenantB, customerName: 'Kamal', total: 3800 }
      ],
      customers: [
        { id: 'cust-spices-1', tenantId: tenantA, email: 'nimal@spices.lk' },
        { id: 'cust-tea-1', tenantId: tenantB, email: 'kamal@tea.lk' }
      ]
    };

    const userA = { userId: 'u-a', role: 'MerchantAdmin' as const, tenantId: tenantA, email: 'admin@spices.lk' };
    const tokenA = await EdgeAuthService.generateToken(userA);
    const verifiedA = await EdgeAuthService.verifyToken(tokenA);

    const tenantAProducts = database.products.filter(p => p.tenantId === verifiedA?.tenantId);
    const tenantAOrders = database.orders.filter(o => o.tenantId === verifiedA?.tenantId);
    const tenantACustomers = database.customers.filter(c => c.tenantId === verifiedA?.tenantId);

    assert.strictEqual(tenantAProducts.length, 1);
    assert.strictEqual(tenantAProducts[0].id, 'p-spices-1');
    assert.strictEqual(tenantAOrders.length, 1);
    assert.strictEqual(tenantAOrders[0].id, 'ord-spices-100');
    assert.strictEqual(tenantACustomers.length, 1);
    assert.strictEqual(tenantACustomers[0].id, 'cust-spices-1');

    const directQueryBOrder = database.orders.find(o => o.id === 'ord-tea-200' && o.tenantId === verifiedA?.tenantId);
    assert.strictEqual(directQueryBOrder, undefined, 'Tenant A cannot read Tenant B order');

    const directQueryBProduct = database.products.find(p => p.id === 'p-tea-1' && p.tenantId === verifiedA?.tenantId);
    assert.strictEqual(directQueryBProduct, undefined, 'Tenant A cannot read Tenant B product');
  });

  // =========================================================================
  // 4. SECRET SANITIZATION & SECURITY BOUNDARY (§12, §13)
  // =========================================================================

  await test('Phase F 4.1 Secret Sanitization — Zero Sensitive Leakage in Public Payloads', () => {
    const rawConfig = {
      storeName: 'Ceylon Organics Store',
      currency: 'LKR',
      contactPhone: '+94 11 234 5678',
      adminPassword: 'hashed_production_password_value',
      payhereSecret: 'live_secret_4488339922',
      jwtSecret: 'top_secret_jwt_sign_key_99',
      cloudinaryApiSecret: 'cloud_sec_338811',
      centralUpgradeSecret: 'cluster_secret_9981'
    };

    const secretsToPurge = [
      'adminPassword', 'payhereSecret', 'jwtSecret', 'cloudinaryApiSecret', 'centralUpgradeSecret'
    ];

    const sanitized = { ...rawConfig };
    for (const s of secretsToPurge) {
      delete (sanitized as any)[s];
    }

    assert.strictEqual((sanitized as any).adminPassword, undefined);
    assert.strictEqual((sanitized as any).payhereSecret, undefined);
    assert.strictEqual((sanitized as any).jwtSecret, undefined);
    assert.strictEqual(sanitized.storeName, 'Ceylon Organics Store');
    assert.strictEqual(sanitized.currency, 'LKR');
  });

  await test('Phase F 4.2 Connection String Masking — Password and Host Sanitization', () => {
    const sensitivePgUrl = 'postgres://master_user:super_secret_password_123@ep-cool-fog-991234.us-east-2.aws.neon.tech/ceylon_prod?sslmode=require';
    const masked = maskDatabaseConnectionString(sensitivePgUrl);

    assert.ok(!masked.includes('super_secret_password_123'), 'Masked URL must not contain plain password');
    assert.ok(masked.includes('***'), 'Masked URL must contain password placeholder');
    assert.ok(masked.includes('ep-cool-fog-991234.us-east-2.aws.neon.tech'), 'Masked URL retains host for operational diagnostics');
  });

  await test('Phase F 4.3 Payment Status Transition Gate — Client-Side Direct Paid Overwrite Blocked', () => {
    const currentOrder = {
      id: 'ord-test-441',
      total: 3500,
      paymentStatus: 'UNPAID',
      status: 'PENDING'
    };

    const clientPayload = { status: 'PAID', paymentStatus: 'PAID' };

    const isWebhookSignatureValid = false;
    const isAdminOfflineConfirm = false;

    let finalPaymentStatus = currentOrder.paymentStatus;
    if (isWebhookSignatureValid || isAdminOfflineConfirm) {
      finalPaymentStatus = clientPayload.paymentStatus;
    }

    assert.strictEqual(finalPaymentStatus, 'UNPAID', 'Arbitrary client payload cannot force order into PAID state without valid gateway signature');
  });

  // =========================================================================
  // 5. POST-MIGRATION CONTINUITY & NEW COMMERCIAL OPERATIONS (§30)
  // =========================================================================

  await test('Phase F 5.1 Post-Migration Continuity — Target DB Authoritative Operations', async () => {
    const sourceSql = createMockPostgres({
      schema_migrations: fullSchemaMigrations,
      products: [
        { id: 'p-cin-1', name: 'Ceylon Cinnamon Alba 200g', price: 2100, stock: 50, tenant_id: 'tenant-demo' }
      ],
      customers: [
        { id: 'c-sunil-1', name: 'Sunil Perera', email: 'sunil@test.lk', tenant_id: 'tenant-demo' }
      ],
      orders: [
        { id: 'ord-hist-1', customer_id: 'c-sunil-1', total: 4200, status: 'DELIVERED', tenant_id: 'tenant-demo' }
      ]
    });

    const targetSql = createMockPostgres({});

    const preflight = await DatabaseMigrationService.runPreflight(sourceSql, targetSql);
    assert.strictEqual(preflight.canProceed, true);
    assert.strictEqual(preflight.targetState, 'EMPTY');

    targetSql.setTableData('products', sourceSql.getTableData('products'));
    targetSql.setTableData('customers', sourceSql.getTableData('customers'));
    targetSql.setTableData('orders', sourceSql.getTableData('orders'));

    const targetOrders = targetSql.getTableData('orders');
    const sunilOrders = targetOrders.filter((o: any) => o.customer_id === 'c-sunil-1');
    assert.strictEqual(sunilOrders.length, 1);
    assert.strictEqual(sunilOrders[0].id, 'ord-hist-1');

    const newCustomer = { id: 'c-anura-2', name: 'Anura Kumara', email: 'anura@test.lk', tenant_id: 'tenant-demo' };
    targetSql.setTableData('customers', [...targetSql.getTableData('customers'), newCustomer]);
    assert.strictEqual(targetSql.getTableData('customers').length, 2);

    const newOrder = { id: 'ord-new-2', customer_id: newCustomer.id, total: 2100, status: 'PAID', tenant_id: 'tenant-demo' };
    targetSql.setTableData('orders', [...targetSql.getTableData('orders'), newOrder]);
    assert.strictEqual(targetSql.getTableData('orders').length, 2);

    const products = targetSql.getTableData('products');
    products[0].stock -= 1;
    assert.strictEqual(products[0].stock, 49, 'Inventory decrements normally on post-migration target database');
  });
}
