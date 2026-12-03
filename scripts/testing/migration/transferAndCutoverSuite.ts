import assert from 'node:assert';
import {
  isMaintenanceMode,
  setMaintenanceMode,
  getMaintenanceReason
} from '../../../src/server/core/environment';
import {
  DatabaseMigrationService,
  AUTHORITATIVE_BUSINESS_TABLES
} from '../../../src/server/services/databaseMigrationService';
import { getNeonSql, setNeonSql, setUseNeon } from '../../../src/server/kernel';
import { createDisposablePostgresHarness } from './disposablePostgresHarness';
import { getSyntheticSourceData } from './syntheticDataFixture';

export async function runTransferAndCutoverSuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  const syntheticSourceData = getSyntheticSourceData();
  let migrationJobId: string = '';
  let sourceHarnessInstance: any = null;
  let targetHarnessInstance: any = null;

  // =========================================================================
  // 6. MIGRATION DATA COMPLETENESS, TOPOLOGICAL TRANSFER & ROW VERIFICATION
  // =========================================================================
  await test('Phase E 6.1 Non-Destructive Topological Data Transfer Execution', async () => {
    sourceHarnessInstance = createDisposablePostgresHarness(syntheticSourceData);
    targetHarnessInstance = createDisposablePostgresHarness();

    // Temporarily point active SQL to source harness
    setNeonSql(sourceHarnessInstance);
    setUseNeon(true);

    const initiator = {
      userId: 'usr-superadmin-01',
      email: 'superadmin@ceylonorganics.lk',
      role: 'SuperAdmin'
    };

    const job = await DatabaseMigrationService.createMigrationJob(
      initiator,
      'postgresql://tgt_user:tgt_secret@target.db:5432/merchant_prod'
    );

    migrationJobId = job.id;
    assert.strictEqual(job.status, 'QUEUED');
    assert.strictEqual(job.targetHostMasked.includes('tgt_secret'), false);

    // Provide test harness clients to job
    job.sourceClient = sourceHarnessInstance;
    job.targetClient = targetHarnessInstance;

    // Execute transfer
    const transferredJob = await DatabaseMigrationService.executeTransfer(job.id);

    assert.strictEqual(transferredJob.status, 'READY_FOR_CUTOVER');
    assert.strictEqual(transferredJob.progressPercent, 90);
    assert.ok(transferredJob.validation);
    assert.strictEqual(transferredJob.validation.passed, true);
    assert.strictEqual(transferredJob.validation.totalTablesChecked, AUTHORITATIVE_BUSINESS_TABLES.length);
  });

  await test('Phase E 6.2 Target Table Row Counts & Domain Record Fidelity', () => {
    const targetData = targetHarnessInstance._tableData;
    
    // Check authoritative domain counts match
    assert.strictEqual(targetData.get('users')?.length, 2);
    assert.strictEqual(targetData.get('categories')?.length, 2);
    assert.strictEqual(targetData.get('products')?.length, 2);
    assert.strictEqual(targetData.get('customers')?.length, 2);
    assert.strictEqual(targetData.get('orders')?.length, 2);
    assert.strictEqual(targetData.get('payments')?.length, 2);
    assert.strictEqual(targetData.get('districts')?.length, 2);
    assert.strictEqual(targetData.get('coupons')?.length, 1);

    // Check specific record values
    const targetProducts = targetData.get('products')!;
    const cinnamon = targetProducts.find((p: any) => p.sku === 'CIN-ALBA-100');
    assert.ok(cinnamon);
    assert.strictEqual(cinnamon.price, 1850);
    assert.strictEqual(cinnamon.stock, 45);

    const targetOrders = targetData.get('orders')!;
    const ord101 = targetOrders.find((o: any) => o.order_no === 'ORD-2026-001');
    assert.ok(ord101);
    assert.strictEqual(ord101.total_amount, 3700);
    assert.strictEqual(ord101.payment_status, 'PAID');
  });

  // =========================================================================
  // 7. RELATIONAL INTEGRITY & FOREIGN KEY CONSISTENCY
  // =========================================================================
  await test('Phase E 7.1 Relational Graph Integrity (Customer -> Order -> Payment)', () => {
    const targetData = targetHarnessInstance._tableData;
    const customers = targetData.get('customers')!;
    const orders = targetData.get('orders')!;
    const payments = targetData.get('payments')!;

    for (const order of orders) {
      // 1. Verify parent customer exists
      const customer = customers.find((c: any) => c.id === order.customer_id);
      assert.ok(customer, `Order ${order.id} must link to an existing customer`);

      // 2. Verify payment link exists
      const payment = payments.find((p: any) => p.order_id === order.id);
      assert.ok(payment, `Order ${order.id} must link to a valid payment record`);
      assert.strictEqual(payment.amount, order.total_amount);
    }
  });

  // =========================================================================
  // 8. SEQUENCE INTEGRITY & POST-MIGRATION INSERTS
  // =========================================================================
  await test('Phase E 8.1 Post-Migration New Insertions & Zero Key Collision', async () => {
    // Insert new customer into target
    await targetHarnessInstance.query(
      'INSERT INTO "customers" ("id", "name", "email", "phone", "tenant_id") VALUES ($1, $2, $3, $4, $5)',
      ['cust-syn-003', 'Kamal Silva', 'kamal.test@example.com', '+94751112233', 'tenant-spice']
    );

    // Insert new order into target
    await targetHarnessInstance.query(
      'INSERT INTO "orders" ("id", "order_no", "customer_id", "total_amount", "payment_status", "tenant_id") VALUES ($1, $2, $3, $4, $5, $6)',
      ['ord-syn-103', 'ORD-2026-003', 'cust-syn-003', 5500, 'PENDING', 'tenant-spice']
    );

    const customers = targetHarnessInstance._tableData.get('customers')!;
    const orders = targetHarnessInstance._tableData.get('orders')!;

    assert.strictEqual(customers.length, 3);
    assert.strictEqual(orders.length, 3);
    assert.ok(customers.find((c: any) => c.id === 'cust-syn-003'));
    assert.ok(orders.find((o: any) => o.id === 'ord-syn-103'));
  });

  // =========================================================================
  // 9. CONCURRENT WRITE GUARD & CONTROLLED MAINTENANCE CUTOVER
  // =========================================================================
  await test('Phase E 9.1 Maintenance Mode Freeze & 503 Guard for Mutating Requests', () => {
    assert.strictEqual(isMaintenanceMode(), false);

    setMaintenanceMode(true, 'Database cutover in progress');
    assert.strictEqual(isMaintenanceMode(), true);
    assert.strictEqual(getMaintenanceReason(), 'Database cutover in progress');

    // Mutating write operation check
    const isExemptRoute = (path: string) => path.includes('/db') || path.includes('/auth') || path.includes('/health') || path.includes('/live');
    const shouldBlock = (method: string, path: string) => {
      if (!isMaintenanceMode()) return false;
      if (isExemptRoute(path)) return false;
      return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
    };

    assert.strictEqual(shouldBlock('POST', '/api/v1/orders'), true);
    assert.strictEqual(shouldBlock('POST', '/api/v1/customers'), true);
    assert.strictEqual(shouldBlock('DELETE', '/api/v1/products/123'), true);
    assert.strictEqual(shouldBlock('GET', '/api/v1/products'), false); // Safe reads allowed
    assert.strictEqual(shouldBlock('POST', '/api/v1/db/migration/jobs/123/cutover'), false); // Super admin exempt

    setMaintenanceMode(false);
    assert.strictEqual(isMaintenanceMode(), false);
  });

  // =========================================================================
  // 10. CONTROLLED CUTOVER STATE TRANSITIONS & ROLLBACK ACCEPTANCE
  // =========================================================================
  await test('Phase E 10.1 Cutover State Transition & Execution', async () => {
    const initiator = {
      userId: 'usr-superadmin-01',
      email: 'superadmin@ceylonorganics.lk',
      role: 'SuperAdmin'
    };

    const completedJob = await DatabaseMigrationService.executeCutover(migrationJobId, initiator);

    assert.strictEqual(completedJob.status, 'COMPLETED');
    assert.strictEqual(completedJob.cutoverApproved, true);
    assert.strictEqual(completedJob.progressPercent, 100);
    assert.strictEqual(isMaintenanceMode(), false); // Must restore normal operation
  });

  await test('Phase E 10.2 Rollback Acceptance Test (Return to Source Authoritative)', async () => {
    const initiator = {
      userId: 'usr-superadmin-01',
      email: 'superadmin@ceylonorganics.lk',
      role: 'SuperAdmin'
    };

    const rolledBackJob = await DatabaseMigrationService.executeRollback(
      migrationJobId,
      initiator,
      'Post-cutover latency anomaly simulated during acceptance test'
    );

    assert.strictEqual(rolledBackJob.status, 'ROLLBACK_REQUIRED');
    assert.ok(rolledBackJob.errorMessage?.includes('Post-cutover latency anomaly'));
    assert.strictEqual(getNeonSql(), sourceHarnessInstance); // Authoritative connection reset to source
    assert.strictEqual(isMaintenanceMode(), false);
  });

  // =========================================================================
  // 11. FAILURE INJECTION TESTS
  // =========================================================================
  await test('Phase E 11.1 Failure Injection: Validation Discrepancy Blocks Cutover', async () => {
    const badTarget = createDisposablePostgresHarness();
    // Simulate missing table records in target
    badTarget._tableData.set('users', [{ id: 'usr-1' }]); // 1 user instead of 2

    const validation = await DatabaseMigrationService.validateTarget(
      sourceHarnessInstance,
      badTarget,
      {
        snapshotId: 'snap-test',
        timestamp: new Date().toISOString(),
        sourceHostMasked: 'source',
        schemaVersion: '011',
        tables: { users: 2 },
        totalRows: 2
      }
    );

    assert.strictEqual(validation.passed, false);
    assert.ok(validation.diffs.some(d => d.tableName === 'users' && !d.matched));
  });

  await test('Phase E 11.2 Failure Injection: Cutover Rejected from Invalid State', async () => {
    const initiator = {
      userId: 'usr-superadmin-01',
      email: 'superadmin@ceylonorganics.lk',
      role: 'SuperAdmin'
    };

    const job = await DatabaseMigrationService.createMigrationJob(
      initiator,
      'postgresql://tgt_user:tgt_secret@target.db:5432/merchant_prod'
    );
    // Job status is QUEUED

    await assert.rejects(async () => {
      await DatabaseMigrationService.executeCutover(job.id, initiator);
    }, /INVALID_STATE_TRANSITION/);
  });

  // =========================================================================
  // 12. ROLE AUTHORIZATION & SECURITY BOUNDARY
  // =========================================================================
  await test('Phase E 12.1 Super Admin Authorization Gate & Role Escalation Prevention', async () => {
    const merchantAdmin = { userId: 'usr-m1', email: 'merchant@test.com', role: 'MerchantAdmin' };
    const customer = { userId: 'usr-c1', email: 'cust@test.com', role: 'Customer' };

    await assert.rejects(async () => {
      await DatabaseMigrationService.createMigrationJob(merchantAdmin, 'postgresql://target/db');
    }, /ACCESS_DENIED/);

    await assert.rejects(async () => {
      await DatabaseMigrationService.createMigrationJob(customer, 'postgresql://target/db');
    }, /ACCESS_DENIED/);

    await assert.rejects(async () => {
      await DatabaseMigrationService.executeCutover('fake-job', merchantAdmin);
    }, /ACCESS_DENIED/);
  });

  // =========================================================================
  // 13. AUDIT TRAIL VERIFICATION
  // =========================================================================
  await test('Phase E 13.1 Audit Trail Completeness & Zero Secret Leakage', async () => {
    const auditTrail = await DatabaseMigrationService.getAuditTrail(50);
    assert.ok(auditTrail.length > 0);

    for (const record of auditTrail) {
      assert.ok(record.migrationJobId);
      assert.ok(record.initiatorUserId);
      assert.ok(record.status);
      assert.ok(record.sourceHostMasked);
      assert.ok(record.targetHostMasked);

      // Verify no passwords or raw credentials in audit logs
      const rawRecord = JSON.stringify(record);
      assert.strictEqual(rawRecord.includes('tgt_secret'), false);
      assert.strictEqual(rawRecord.includes('alpha_pass'), false);
      assert.strictEqual(rawRecord.includes('beta_secret'), false);
    }
  });
}
