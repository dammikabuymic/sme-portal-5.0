import assert from 'node:assert';
import {
  getInstallationIdentity,
  maskDatabaseConnectionString,
  resolveAppEnvironment
} from '../../../src/server/core/environment';
import {
  extractDatabaseMetadata,
  createPostgresClient,
  testDatabaseConnection
} from '../../../src/server/database/connectionFactory';
import {
  DatabaseMigrationService,
  AUTHORITATIVE_BUSINESS_TABLES
} from '../../../src/server/services/databaseMigrationService';
import {
  MIGRATIONS,
  REQUIRED_SCHEMA_VERSION,
  compareSchemaVersions
} from '../../../src/server/database/migrations';
import { INITIAL_DATABASE } from '../../../src/data';
import { createDisposablePostgresHarness } from './disposablePostgresHarness';
import { getSyntheticSourceData } from './syntheticDataFixture';

export async function runPreflightSuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  // =========================================================================
  // 1. VERIFY DATABASE PROVIDER PORTABILITY
  // =========================================================================
  await test('Phase E 1.1 Provider-Agnostic URL Parsing & Credential Masking', () => {
    const urls = [
      'postgresql://neonuser:p%40ssw0rd!@ep-cool-fog-123.neon.tech:5432/neondb?sslmode=require',
      'postgres://postgres:secret123@db.supabase.co:5432/postgres',
      'postgresql://app_user:prod_pass_99@10.0.0.5:5432/ceylon_merchant?sslmode=disable',
      'postgres://rdsadmin:rdsMasterP%40ss@mydb.c9ak4382.us-east-1.rds.amazonaws.com:5432/merchant_db'
    ];

    for (const rawUrl of urls) {
      const meta = extractDatabaseMetadata(rawUrl);
      assert.ok(meta.host);
      assert.ok(meta.database);
      assert.ok(meta.user);
      assert.strictEqual(meta.maskedUrl.includes('p%40ssw0rd!'), false);
      assert.strictEqual(meta.maskedUrl.includes('secret123'), false);
      assert.strictEqual(meta.maskedUrl.includes('prod_pass_99'), false);
      assert.strictEqual(meta.maskedUrl.includes('rdsMasterP%40ss'), false);
      assert.ok(meta.maskedUrl.includes('***'));

      const maskedDirect = maskDatabaseConnectionString(rawUrl);
      assert.strictEqual(maskedDirect.includes('secret123'), false);
      assert.ok(maskedDirect.includes('***'));
    }
  });

  await test('Phase E 1.2 Invalid DB Connection Scheme Rejection', () => {
    assert.throws(() => {
      createPostgresClient('mysql://root:pass@localhost:3306/db');
    }, /Invalid database scheme/);

    assert.throws(() => {
      createPostgresClient('http://localhost:5432/db');
    }, /Invalid database scheme/);
  });

  await test('Phase E 1.3 Unreachable Target Connection Health Check Timeout Handling', async () => {
    const unreachableClient: any = async () => {
      throw new Error('Connection timeout after 5000ms: host unreachable');
    };
    unreachableClient.query = unreachableClient;

    const result = await testDatabaseConnection(unreachableClient);
    assert.strictEqual(result.reachable, false);
    assert.ok(result.latencyMs >= 0);
    assert.ok(result.error?.includes('Connection timeout'));
  });

  await test('Phase E 1.4 CI Database Guard: Missing or Null Required Database Fails Verification', async () => {
    const nullResult = await testDatabaseConnection(null as any);
    assert.strictEqual(nullResult.reachable, false, 'Missing database client must report reachable: false');
    assert.ok(nullResult.error, 'Missing database client must return non-empty error');
  });

  // =========================================================================
  // 2. VERIFY INSTALLATION IDENTITY & MULTI-INSTALLATION ISOLATION
  // =========================================================================
  await test('Phase E 2.1 Multi-Installation Independent Identities & Tenant Scopes', () => {
    const prevDbUrl = process.env.DATABASE_URL;
    const prevInstId = process.env.INSTALLATION_ID;
    const prevTenantId = process.env.TENANT_ID;
    const prevAppEnv = process.env.APP_ENV;

    try {
      // Installation A
      process.env.INSTALLATION_ID = 'inst-merchant-alpha-01';
      process.env.TENANT_ID = 'tenant-alpha';
      process.env.APP_ENV = 'production';
      process.env.DATABASE_URL = 'postgresql://alpha_user:alpha_pass@alpha.db.neon.tech/alphadb';

      const identityA = getInstallationIdentity();
      assert.strictEqual(identityA.installationId, 'inst-merchant-alpha-01');
      assert.strictEqual(identityA.tenantId, 'tenant-alpha');
      assert.strictEqual(identityA.environment, 'production');
      assert.strictEqual(identityA.requiredSchemaVersion, REQUIRED_SCHEMA_VERSION);
      assert.strictEqual(identityA.databaseHostMasked.includes('alpha_pass'), false);

      // Installation B
      process.env.INSTALLATION_ID = 'inst-merchant-beta-02';
      process.env.TENANT_ID = 'tenant-beta';
      process.env.APP_ENV = 'staging';
      process.env.DATABASE_URL = 'postgresql://beta_user:beta_secret@beta.supabase.co:5432/betadb';

      const identityB = getInstallationIdentity();
      assert.strictEqual(identityB.installationId, 'inst-merchant-beta-02');
      assert.strictEqual(identityB.tenantId, 'tenant-beta');
      assert.strictEqual(identityB.environment, 'staging');
      assert.strictEqual(identityB.databaseHostMasked.includes('beta_secret'), false);

      assert.notStrictEqual(identityA.installationId, identityB.installationId);
      assert.notStrictEqual(identityA.tenantId, identityB.tenantId);
      assert.notStrictEqual(identityA.databaseHostMasked, identityB.databaseHostMasked);
    } finally {
      if (prevDbUrl !== undefined) process.env.DATABASE_URL = prevDbUrl;
      else delete process.env.DATABASE_URL;
      if (prevInstId) process.env.INSTALLATION_ID = prevInstId; else delete process.env.INSTALLATION_ID;
      if (prevTenantId) process.env.TENANT_ID = prevTenantId; else delete process.env.TENANT_ID;
      if (prevAppEnv !== undefined) process.env.APP_ENV = prevAppEnv;
      else delete process.env.APP_ENV;
    }
  });

  // =========================================================================
  // 3. THREE-TIER SEED ARCHITECTURE & STRICT PII AUDIT
  // =========================================================================
  await test('Phase E 3.1 Strict Seed Separation & Zero Real Customer PII Verification', () => {
    const rawData = JSON.stringify(INITIAL_DATABASE);
    
    assert.strictEqual(rawData.includes('4111222233334444'), false);
    assert.strictEqual(rawData.includes('live_secret_key'), false);

    assert.ok(INITIAL_DATABASE.systemConfiguration || (INITIAL_DATABASE as any).config);
    assert.ok(MIGRATIONS.length >= 10);
    assert.strictEqual(REQUIRED_SCHEMA_VERSION, '039');
  });

  // =========================================================================
  // 4. REALISTIC SYNTHETIC TEST DATASET & SOURCE DATABASE BASELINE
  // =========================================================================
  const syntheticSourceData = getSyntheticSourceData();

  await test('Phase E 4.1 Synthetic Source Baseline & Domain Inventory', () => {
    assert.strictEqual(syntheticSourceData.users.length, 2);
    assert.strictEqual(syntheticSourceData.products.length, 2);
    assert.strictEqual(syntheticSourceData.orders.length, 2);
    assert.strictEqual(syntheticSourceData.customers.length, 2);
    assert.strictEqual(syntheticSourceData.payments.length, 2);
    assert.strictEqual(AUTHORITATIVE_BUSINESS_TABLES.length >= 25, true);
  });

  // =========================================================================
  // 5. PRE-FLIGHT ACCEPTANCE TESTS
  // =========================================================================
  await test('Phase E 5.1 Pre-Flight Test A — Valid Target (PASS)', async () => {
    const sourceHarness = createDisposablePostgresHarness(syntheticSourceData);
    const targetHarness = createDisposablePostgresHarness();

    const preflight = await DatabaseMigrationService.runPreflight(
      sourceHarness,
      targetHarness,
      'postgresql://src_user:***@source.db/src',
      'postgresql://tgt_user:***@target.db/tgt'
    );

    assert.strictEqual(preflight.canProceed, true);
    assert.strictEqual(preflight.checks.sourceReachable, true);
    assert.strictEqual(preflight.checks.targetReachable, true);
    assert.strictEqual(preflight.checks.targetWritable, true);
    assert.strictEqual(preflight.errors.length, 0);
  });

  await test('Phase E 5.2 Pre-Flight Test B & C — Unreachable Target (FAIL CLOSED)', async () => {
    const sourceHarness = createDisposablePostgresHarness(syntheticSourceData);
    const unreachableTarget: any = async () => {
      throw new Error('Connection refused at port 5432');
    };
    unreachableTarget.query = unreachableTarget;

    const preflight = await DatabaseMigrationService.runPreflight(
      sourceHarness,
      unreachableTarget,
      'postgresql://src_user:***@source.db/src',
      'postgresql://bad_tgt:***@unreachable.host:5432/db'
    );

    assert.strictEqual(preflight.canProceed, false);
    assert.strictEqual(preflight.checks.targetReachable, false);
    assert.ok(preflight.errors.some(e => e.includes('unreachable')));
  });

  await test('Phase E 5.3 Pre-Flight Test D — Read-Only Target (FAIL CLOSED)', async () => {
    const sourceHarness = createDisposablePostgresHarness(syntheticSourceData);
    const readOnlyTarget: any = async (sql: any) => {
      const sqlText = typeof sql === 'string' ? sql : (Array.isArray(sql) ? sql.join(' ') : String(sql));
      if (sqlText.includes('CREATE TABLE') || sqlText.includes('INSERT') || sqlText.includes('_migration_preflight_check')) {
        throw new Error('cannot execute CREATE TABLE in a read-only transaction');
      }
      return [{ connected: 1, db_name: 'readonly_db', pg_version: 'PostgreSQL 16' }];
    };
    readOnlyTarget.query = readOnlyTarget;

    const preflight = await DatabaseMigrationService.runPreflight(
      sourceHarness,
      readOnlyTarget,
      'postgresql://src_user:***@source.db/src',
      'postgresql://ro_user:***@readonly.db/db'
    );

    assert.strictEqual(preflight.canProceed, false);
    assert.strictEqual(preflight.checks.targetWritable, false);
    assert.ok(preflight.errors.some(e => e.includes('write test failed')));
  });

  await test('Phase E 5.4 Pre-Flight Test E — Schema Incompatibility Check', () => {
    const resBehind = compareSchemaVersions('008', '011');
    assert.strictEqual(resBehind.compatible, false);
    assert.ok(resBehind.pendingVersions.includes('009'));
    assert.ok(resBehind.pendingVersions.includes('010'));
    assert.ok(resBehind.pendingVersions.includes('011'));

    const resUpToDate = compareSchemaVersions('011', '011');
    assert.strictEqual(resUpToDate.compatible, true);
    assert.strictEqual(resUpToDate.pendingVersions.length, 0);
  });
}
