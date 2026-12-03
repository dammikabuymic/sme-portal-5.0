process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';
process.env.PAYHERE_MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID || '1234567';
process.env.PAYHERE_SECRET = process.env.PAYHERE_SECRET || 'sandbox_secret_key_88';

import assert from 'node:assert';
import crypto from 'node:crypto';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import { isCloudflareEdgeRuntime, isProductionEnvironment } from '../../src/server/core/environment';
import { getDbPool as getKernelDbPool, setDbPool, getNeonSql, setNeonSql, setUseNeon, setCachedDb, setMemoryCachedDb } from '../../src/server/kernel';
import { getDbPool as getFactoryDbPool } from '../../src/server/database/connectionFactory';
import { withDatabaseTransaction } from '../../src/server/database/transaction';
import { provisionNewVendorInstallation } from '../../src/server/services/tenantProvisioningService';
import { InitialStoreSetupService } from '../../src/server/services/initialStoreSetupService';
import { executeAtomicAdminBankVerification } from '../../src/server/services/bankSlipService';
import { clearIdempotencyRecord } from '../../src/server/modules/webhooks/router';
import { IAMService } from '../../src/server/services/iamService';
import { md5HashUpper } from '../../src/server/providers/common/signatures';

/**
 * NOTE ON TEST TYPE:
 * All tests in this suite are MOCKED unit and integration tests executing in Node.js with
 * simulated Cloudflare Workers environment bindings (`CF_PAGES='1'`) and stateful transactional
 * Neon Pool / HTTP test doubles. No live Neon PostgreSQL database or live Cloudflare Worker
 * runtime is connected during this suite.
 */

interface MockPoolLifecycleRecord {
  poolId: number;
  connectionString: string;
  connectCalls: number;
  releaseCalls: number;
  lastReleaseArg: any;
  endCalls: number;
  commands: string[];
  queries: string[];
}

function createStatefulMockDatabase(seed: {
  tenants?: any[];
  users?: any[];
  store_config?: any[];
  orders?: any[];
  payments?: any[];
  bank_slips?: any[];
  inventory_reservations?: any[];
  webhook_events?: any[];
  industry_seed_templates?: any[];
} = {}) {
  const db: Record<string, any[]> = {
    tenants: JSON.parse(JSON.stringify(seed.tenants || [])),
    users: JSON.parse(JSON.stringify(seed.users || [])),
    user_password_history: [],
    store_config: JSON.parse(JSON.stringify(seed.store_config || [])),
    store_config_revisions: [],
    system_configuration: [],
    orders: JSON.parse(JSON.stringify(seed.orders || [])),
    payments: JSON.parse(JSON.stringify(seed.payments || [])),
    bank_slips: JSON.parse(JSON.stringify(seed.bank_slips || [])),
    payment_audit_events: [],
    payment_audit_logs: [],
    inventory_reservations: JSON.parse(JSON.stringify(seed.inventory_reservations || [])),
    products: [{ id: 'PRD-ISOL-01', stock: 10 }],
    webhook_events: JSON.parse(JSON.stringify(seed.webhook_events || [])),
    audit_logs: [],
    industry_seed_templates: JSON.parse(
      JSON.stringify(
        seed.industry_seed_templates || [
          {
            id: 'spices_condiments',
            industry_id: 'spices_condiments',
            version: '2.4.0',
            content_defaults: { heroTitle: { en: 'Spices' }, themeMode: 'light' }
          }
        ]
      )
    )
  };

  let failAt: 'connect' | 'begin' | 'commit' | 'user_insert' | 'audit_insert' | null = null;
  let seqCounter = 100;
  let nextPoolId = 1;
  const poolRecords: MockPoolLifecycleRecord[] = [];
  const httpQueries: string[] = [];

  async function runSql(sqlText: string, params: any[], pending: Record<string, any[]> | null): Promise<any[]> {
    const text = sqlText.replace(/\s+/g, ' ').trim();
    const readTable = (name: string) => (pending && pending[name] ? pending[name] : db[name] || []);
    const writeTable = (name: string) => {
      if (pending) {
        if (!pending[name]) pending[name] = JSON.parse(JSON.stringify(db[name] || []));
        return pending[name];
      }
      return db[name] || [];
    };

    if (/^SAVEPOINT\b/i.test(text) || /^RELEASE SAVEPOINT\b/i.test(text) || /^ROLLBACK TO SAVEPOINT\b/i.test(text)) {
      return [];
    }

    if (/^SELECT .+ FROM tenants/i.test(text)) {
      return JSON.parse(
        JSON.stringify(
          readTable('tenants')
            .filter((t) => params.includes(t.id) || params.includes(t.system_uid))
            .slice(0, 1)
        )
      );
    }

    if (/^INSERT INTO tenants/i.test(text)) {
      const tenants = writeTable('tenants');
      if (text.includes('Platform Operations Host') || params[0] === 'TNT-SYS-001') {
        if (tenants.some((t) => t.id === params[1])) return [];
        const sysRow = {
          system_uid: params[0],
          id: params[1],
          name: 'Platform Operations Host',
          plan_type: 'enterprise',
          status: 'active',
          lifecycle_status: 'ACTIVE',
          onboarding_status: 'COMPLETED',
          config_version: 1
        };
        tenants.push(sysRow);
        return [JSON.parse(JSON.stringify(sysRow))];
      }

      const [
        systemUid,
        id,
        name,
        planType,
        trialEndsAt,
        maxCouriers,
        maxProducts,
        allowedCouriers,
        allowedPayments,
        features,
        onboardingStatus,
        lifecycleStatus,
        domain,
        invToken,
        invExpires,
        provisionedBy
      ] = params;

      if (tenants.some((t) => t.id === id)) return [];
      const row = {
        system_uid: systemUid,
        id,
        name,
        plan_type: planType,
        status: 'active',
        trial_ends_at: trialEndsAt,
        max_couriers: maxCouriers,
        max_products: maxProducts,
        allowed_couriers: typeof allowedCouriers === 'string' ? JSON.parse(allowedCouriers) : allowedCouriers,
        allowed_payment_methods: typeof allowedPayments === 'string' ? JSON.parse(allowedPayments) : allowedPayments,
        features: typeof features === 'string' ? JSON.parse(features) : features,
        onboarding_status: onboardingStatus || 'PENDING_SETUP',
        lifecycle_status: lifecycleStatus || 'PROVISIONED',
        domain: domain || null,
        onboarding_invitation_token: invToken || null,
        onboarding_invitation_expires_at: invExpires || null,
        provisioned_by: provisionedBy || null,
        config_version: 1
      };
      tenants.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    if (/^UPDATE tenants/i.test(text)) {
      const tenants = writeTable('tenants');
      const target = tenants.find((t) => t.id === params[0] || t.system_uid === params[0]);
      if (!target) return [];
      if (text.includes('SET domain = COALESCE')) {
        target.domain = params[1] ?? target.domain;
        target.lifecycle_status = params[2];
        target.provisioned_by = params[3];
        target.onboarding_invitation_token = params[4] ?? target.onboarding_invitation_token;
        target.onboarding_invitation_expires_at = params[5] ?? target.onboarding_invitation_expires_at;
      } else if (text.includes('onboarding_invitation_token')) {
        target.onboarding_invitation_token = params[1];
        target.onboarding_invitation_expires_at = params[2];
        target.lifecycle_status = params[3];
      } else if (text.includes('SET lifecycle_status') && text.includes('plan_type =')) {
        target.lifecycle_status = params[1];
        target.plan_type = params[2];
        target.max_couriers = params[3];
        target.max_products = params[4];
        target.config_version = params[8];
      } else if (text.includes('SET lifecycle_status')) {
        target.lifecycle_status = params[1];
        target.config_version = params[2];
      } else if (text.includes('config_version = $2')) {
        target.config_version = params[1];
      }
      return [JSON.parse(JSON.stringify(target))];
    }

    if (/^SELECT .+ FROM users/i.test(text)) {
      const key = String(params[0] || '').toLowerCase().trim();
      return JSON.parse(
        JSON.stringify(
          readTable('users')
            .filter((u) => String(u.email || '').toLowerCase().trim() === key || u.id === params[0])
            .slice(0, 1)
        )
      );
    }

    if (/^INSERT INTO users/i.test(text)) {
      if (failAt === 'user_insert') {
        throw new Error('SIMULATED_USER_INSERT_FAILURE');
      }
      const [id, tenantId, email, name, passwordHash, mustChangePassword, expiresAt] = params;
      const users = writeTable('users');
      const normEmail = String(email || '').toLowerCase().trim();
      if (users.some((u) => String(u.email || '').toLowerCase().trim() === normEmail)) {
        return [];
      }
      const row = {
        id,
        tenant_id: tenantId,
        email: normEmail,
        name,
        role: 'MerchantAdmin',
        password_hash: passwordHash,
        must_change_password: Boolean(mustChangePassword),
        password_expires_at: expiresAt,
        is_active: true
      };
      users.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    if (/^INSERT INTO audit_logs/i.test(text)) {
      if (failAt === 'audit_insert') {
        throw new Error('SIMULATED_AUDIT_INSERT_FAILURE');
      }
      const [id, userId, username, action, details, entityType, entityId, userEmail, userRole, _ipAddr, tenantId] = params;
      let parsedDetails: any = details;
      if (typeof details === 'string') {
        try {
          parsedDetails = JSON.parse(details);
        } catch {
          parsedDetails = details;
        }
      }
      const row = {
        id,
        user_id: userId,
        username,
        user_email: userEmail,
        user_role: userRole,
        tenant_id: tenantId,
        action,
        entity_type: entityType,
        entity_id: entityId,
        details: parsedDetails
      };
      writeTable('audit_logs').push(row);
      return [{ id }];
    }

    if (/^SELECT .+ FROM industry_seed_templates/i.test(text)) {
      const k = params[0];
      return JSON.parse(JSON.stringify(readTable('industry_seed_templates').filter((t) => t.industry_id === k || t.id === k).slice(0, 1)));
    }

    if (/^SELECT .+ FROM store_config/i.test(text)) {
      return JSON.parse(
        JSON.stringify(
          readTable('store_config')
            .filter((s) => params.includes(s.store_key) || params.includes(s.tenant_id))
            .slice(0, 1)
        )
      );
    }

    if (/^SELECT COALESCE\(MAX\(revision_version\)/i.test(text)) {
      const revs = readTable('store_config_revisions').filter((r) => r.tenant_id === params[0]);
      const maxVer = revs.reduce((m, r) => Math.max(m, Number(r.revision_version || 0)), 0);
      return [{ max_ver: maxVer }];
    }

    if (/^INSERT INTO store_config_revisions/i.test(text)) {
      const row = {
        id: params[0],
        tenant_id: params[1],
        store_key: params[2],
        revision_version: params[3],
        previous_data: JSON.parse(params[4]),
        new_data: JSON.parse(params[5])
      };
      writeTable('store_config_revisions').push(row);
      return [{ id: row.id }];
    }

    if (/^INSERT INTO store_config/i.test(text)) {
      const [id, storeKey, tenantId, dataJson] = params;
      const rows = writeTable('store_config');
      const idx = rows.findIndex((r) => r.store_key === storeKey || r.tenant_id === tenantId);
      const row = { id, store_key: storeKey, tenant_id: tenantId, data: JSON.parse(dataJson) };
      if (idx >= 0) rows[idx] = { ...rows[idx], ...row };
      else rows.push(row);
      return [row];
    }

    if (/^INSERT INTO system_configuration/i.test(text)) {
      const rows = writeTable('system_configuration');
      const idx = rows.findIndex((r) => r.config_key === 'theme_mode' || r.id === params[0]);
      const row = { id: params[0], config_key: params[1] || 'theme_mode', config_value: params[2] || params[1] };
      if (idx >= 0) rows[idx] = row;
      else rows.push(row);
      return [row];
    }

    if (/^SELECT .+ FROM webhook_events/i.test(text)) {
      return JSON.parse(
        JSON.stringify(readTable('webhook_events').filter((w) => w.idempotency_key === params[0]).slice(0, 1))
      );
    }

    if (/^INSERT INTO webhook_events/i.test(text)) {
      const rows = writeTable('webhook_events');
      const idempKey = params[5];
      if (rows.some((w) => w.idempotency_key === idempKey)) return [];
      const row = {
        id: params[0],
        webhook_uid: params[1],
        provider: params[2],
        event_id: params[3],
        event_type: params[4],
        idempotency_key: idempKey,
        status: params[6],
        request_id: params[7],
        attempt_version: params[8],
        lease_expires_at: params[9],
        retry_count: 0
      };
      rows.push(row);
      return [{ id: row.id, attempt_version: row.attempt_version, status: row.status }];
    }

    if (/^UPDATE webhook_events/i.test(text)) {
      const rows = writeTable('webhook_events');
      const isRetryPending = text.includes("status = 'retry_pending'");
      const isFailed = text.includes("status = 'failed'");
      const key = isRetryPending || isFailed ? params[1] : params[0];
      const target = rows.find((w) => w.idempotency_key === key);
      if (!target) return [];
      if (isRetryPending) {
        target.status = 'retry_pending';
        target.failure_reason = params[0];
        target.failure_classification = 'TRANSIENT_FAILED';
        target.retry_count = Number(target.retry_count || 0) + 1;
      } else if (isFailed) {
        target.status = 'failed';
        target.failure_reason = params[0];
      } else if (text.includes("status = 'completed'")) {
        target.status = 'completed';
      }
      return [{ id: target.id, status: target.status, attempt_version: target.attempt_version }];
    }

    if (/^SELECT .+ FROM orders/i.test(text)) {
      return JSON.parse(
        JSON.stringify(
          readTable('orders')
            .filter((o) => o.id === params[0] || o.custom_id === params[0] || o.order_number === params[0])
            .slice(0, 1)
        )
      );
    }

    if (/^SELECT .+ FROM bank_slips/i.test(text)) {
      return JSON.parse(JSON.stringify(readTable('bank_slips').filter((s) => s.order_id === params[0])));
    }

    if (/^SELECT .+ FROM payments/i.test(text)) {
      return JSON.parse(JSON.stringify(readTable('payments').filter((p) => p.order_id === params[0])));
    }

    if (/^DELETE FROM/i.test(text)) {
      return [];
    }

    if (/SELECT nextval/i.test(text) || /SET CONSTRAINTS/i.test(text)) {
      seqCounter += 1;
      return [{ nextval: seqCounter }];
    }

    return [];
  }

  function parseTaggedOrQuery(stringsOrText: TemplateStringsArray | string, values: any[]) {
    if (typeof stringsOrText === 'string') {
      return { text: stringsOrText, params: Array.isArray(values[0]) ? values[0] : values };
    }
    const text = stringsOrText.reduce((prev, curr, i) => prev + '$' + i + curr);
    return { text, params: values };
  }

  const neonSql: any = async (strings: TemplateStringsArray | string, ...values: any[]) => {
    const { text, params } = parseTaggedOrQuery(strings, values);
    httpQueries.push(text.replace(/\s+/g, ' ').trim());
    return await runSql(text, params, null);
  };
  neonSql.query = async (sqlText: string, params: any[] = []) => {
    httpQueries.push(sqlText.replace(/\s+/g, ' ').trim());
    return await runSql(sqlText, params, null);
  };

  function createPoolInstance(connectionString: string = 'postgres://mock/db') {
    const record: MockPoolLifecycleRecord = {
      poolId: nextPoolId++,
      connectionString,
      connectCalls: 0,
      releaseCalls: 0,
      lastReleaseArg: undefined,
      endCalls: 0,
      commands: [],
      queries: []
    };
    poolRecords.push(record);

    return {
      poolId: record.poolId,
      async connect() {
        record.connectCalls += 1;
        if (failAt === 'connect') {
          throw new Error('SIMULATED_POOL_CONNECT_FAILURE');
        }
        let pending: Record<string, any[]> | null = null;
        return {
          async query(sqlText: string, params: any[] = []) {
            const cleaned = sqlText.replace(/\s+/g, ' ').trim();
            record.queries.push(cleaned);
            const upper = cleaned.toUpperCase();
            if (upper === 'BEGIN') {
              record.commands.push('BEGIN');
              if (failAt === 'begin') {
                throw new Error('SIMULATED_BEGIN_FAILURE');
              }
              pending = {};
              return { rows: [] };
            }
            if (upper === 'COMMIT') {
              record.commands.push('COMMIT');
              if (failAt === 'commit') {
                throw new Error('SIMULATED_COMMIT_FAILURE');
              }
              if (pending) {
                for (const [k, v] of Object.entries(pending)) {
                  db[k] = v;
                }
              }
              pending = null;
              return { rows: [] };
            }
            if (upper === 'ROLLBACK') {
              record.commands.push('ROLLBACK');
              pending = null;
              return { rows: [] };
            }
            const rows = await runSql(sqlText, params, pending);
            return { rows };
          },
          release(errArg?: any) {
            record.releaseCalls += 1;
            record.lastReleaseArg = errArg;
          }
        };
      },
      async end() {
        record.endCalls += 1;
      }
    };
  }

  return {
    db,
    neonSql,
    httpQueries,
    poolRecords,
    createPoolInstance,
    setFailAt(target: typeof failAt) {
      failAt = target;
    }
  };
}

export async function runStep06cCloudflareTransactionSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
): Promise<void> {
  const prevNeonSql = getNeonSql();
  const prevDbPool = getKernelDbPool();
  const prevCfPages = process.env.CF_PAGES;
  const prevAppEnv = process.env.APP_ENV;
  const prevNodeEnv = process.env.NODE_ENV;
  const prevNeonUrl = process.env.NEON_DATABASE_URL;
  const prevDbUrl = process.env.DATABASE_URL;

  const restoreRuntimeGlobals = () => {
    setNeonSql(prevNeonSql);
    setDbPool(prevDbPool);
    setUseNeon(Boolean(prevNeonSql));
    setCachedDb(null);
    setMemoryCachedDb(null);
    if (prevCfPages === undefined) delete process.env.CF_PAGES;
    else process.env.CF_PAGES = prevCfPages;
    if (prevAppEnv === undefined) delete process.env.APP_ENV;
    else process.env.APP_ENV = prevAppEnv;
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    if (prevNeonUrl === undefined) delete process.env.NEON_DATABASE_URL;
    else process.env.NEON_DATABASE_URL = prevNeonUrl;
    if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDbUrl;
  };

  try {
    // 1. No global Pool reuse in Cloudflare
    await test('STEP 06C-1 (Mocked): Cloudflare runtime rejects module-global Pool reuse and creates/drains distinct request-scoped Pools', async () => {
      try {
        const harness = createStatefulMockDatabase();
        const poisonGlobalPool: any = {
          connectCalls: 0,
          async connect() {
            this.connectCalls += 1;
            throw new Error('GLOBAL_POOL_MUST_NOT_BE_CALLED_IN_CLOUDFLARE');
          }
        };

        setUseNeon(true);
        setNeonSql(harness.neonSql);
        setDbPool(poisonGlobalPool);

        // With CF_PAGES binding in secrets (even without process.env.CF_PAGES)
        assert.strictEqual(isCloudflareEdgeRuntime({ CF_PAGES: '1' }), true);
        assert.strictEqual(getFactoryDbPool(undefined, { CF_PAGES: '1' }), null);

        // With process.env.CF_PAGES='1', kernel & factory getDbPool MUST return null even though poisonGlobalPool was set
        process.env.CF_PAGES = '1';
        assert.strictEqual(getKernelDbPool(), null);
        assert.strictEqual(getFactoryDbPool(), null);

        const cfSecrets = {
          CF_PAGES: '1',
          NEON_DATABASE_URL: 'postgres://user:pass@ep-mock-01.us-east-2.aws.neon.tech/neondb'
        };

        const txFlags: boolean[] = [];
        await withDatabaseTransaction(
          async (tx) => {
            txFlags.push(tx.isTransactional);
            await tx.query(`SELECT 1 FROM tenants WHERE id = $1`, ['NONE']);
          },
          { secrets: cfSecrets, createPoolFn: harness.createPoolInstance }
        );
        await withDatabaseTransaction(
          async (tx) => {
            txFlags.push(tx.isTransactional);
            await tx.query(`SELECT 1 FROM tenants WHERE id = $1`, ['NONE']);
          },
          { secrets: cfSecrets, createPoolFn: harness.createPoolInstance }
        );

        assert.deepStrictEqual(txFlags, [true, true]);
        assert.strictEqual(poisonGlobalPool.connectCalls, 0, 'Module-global Pool must never be accessed in Cloudflare runtime');
        assert.strictEqual(harness.poolRecords.length, 2, 'Two sequential requests must create two separate request-scoped Pools');
        assert.notStrictEqual(harness.poolRecords[0].poolId, harness.poolRecords[1].poolId);
        assert.strictEqual(harness.poolRecords[0].endCalls, 1);
        assert.strictEqual(harness.poolRecords[1].endCalls, 1);
        assert.strictEqual(harness.poolRecords[0].releaseCalls, 1);
        assert.strictEqual(harness.poolRecords[1].releaseCalls, 1);
      } finally {
        restoreRuntimeGlobals();
      }
    });

    // 2. Transaction init failure stops before business writes
    await test('STEP 06C-2 (Mocked): Transaction initialization failure fails closed BEFORE executing business writes', async () => {
      try {
        const harness = createStatefulMockDatabase();
        setUseNeon(true);
        setNeonSql(harness.neonSql);
        setDbPool(null as any);
        delete process.env.NEON_DATABASE_URL;
        delete process.env.DATABASE_URL;

        // 2A. Production Node with pool=null & neonSql set -> stops before callback
        process.env.APP_ENV = 'production';
        let fnCalledNode = false;
        await assert.rejects(
          () =>
            withDatabaseTransaction(async (tx) => {
              fnCalledNode = true;
              await tx.query(`INSERT INTO tenants (id) VALUES ($1)`, ['TNT-SHOULD-NOT-RUN']);
            }),
          (err: any) => err?.code === 'TRANSACTION_UNAVAILABLE' && err?.statusCode === 503
        );
        assert.strictEqual(fnCalledNode, false);
        assert.strictEqual(harness.httpQueries.length, 0);

        // 2B. Cloudflare request-scoped connect() failure -> stops before callback and still cleans up Pool
        delete process.env.APP_ENV;
        process.env.CF_PAGES = '1';
        harness.setFailAt('connect');
        let fnCalledCfConnect = false;
        await assert.rejects(
          () =>
            withDatabaseTransaction(
              async () => {
                fnCalledCfConnect = true;
              },
              {
                secrets: { CF_PAGES: '1', NEON_DATABASE_URL: 'postgres://u:p@ep-x.neon.tech/db' },
                createPoolFn: harness.createPoolInstance
              }
            ),
          /SIMULATED_POOL_CONNECT_FAILURE/
        );
        assert.strictEqual(fnCalledCfConnect, false);
        assert.strictEqual(harness.poolRecords[0].endCalls, 1);

        // 2C. Cloudflare missing pool -> fails closed with 503 TRANSACTION_UNAVAILABLE before callback
        harness.setFailAt(null);
        let fnCalledCfNull = false;
        await assert.rejects(
          () =>
            withDatabaseTransaction(
              async () => {
                fnCalledCfNull = true;
              },
              { secrets: { CF_PAGES: '1' }, createPoolFn: () => null }
            ),
          (err: any) => err?.code === 'TRANSACTION_UNAVAILABLE' && err?.statusCode === 503
        );
        assert.strictEqual(fnCalledCfNull, false);
      } finally {
        restoreRuntimeGlobals();
      }
    });

    // 3. No production or Cloudflare non-transactional HTTP fallback
    await test('STEP 06C-3 (Mocked): Production & Cloudflare eliminate stateless HTTP fallbacks across provisioning, Central routes, bank slips, and webhooks', async () => {
      try {
        const saHash = await IAMService.hashPassword('SuperAdmin!2026');
        const harness = createStatefulMockDatabase({
          tenants: [
            {
              id: 'TNT-PROD-A',
              system_uid: 'TNT-PROD-A',
              name: 'Prod Store A',
              plan_type: 'pro',
              status: 'active',
              lifecycle_status: 'ACTIVE',
              onboarding_status: 'COMPLETED',
              config_version: 1
            }
          ],
          users: [
            {
              id: 'USR-SA-06C',
              tenant_id: 'TNT-SYS-001',
              email: 'sa06c@omnistore.lk',
              name: 'SuperAdmin 06C',
              role: 'SuperAdmin',
              password_hash: saHash,
              is_active: true
            }
          ],
          orders: [
            {
              id: 'ORD-06C-FAIL',
              tenant_id: 'TNT-PROD-A',
              total: 2500,
              currency: 'LKR',
              payment_status: 'PENDING',
              status: 'pending'
            }
          ]
        });

        setUseNeon(true);
        setNeonSql(harness.neonSql);
        setDbPool(null as any);
        delete process.env.NEON_DATABASE_URL;
        delete process.env.DATABASE_URL;

        // 3A. Node production fail-closed provisioning (even with neonSql present)
        process.env.APP_ENV = 'production';
        assert.strictEqual(isProductionEnvironment(), true);
        const prodProvRes = await provisionNewVendorInstallation(
          {
            tenantId: 'TNT-FAILCLOSED-PROD',
            storeName: 'Should Fail Closed',
            actorId: 'USR-SA-06C',
            merchantAdmin: { email: 'fcprod@vendor.lk', initialPassword: 'StrongTempPass!2026' }
          },
          harness.neonSql,
          null
        );
        assert.strictEqual(prodProvRes.success, false);
        assert.strictEqual(prodProvRes.code, 'TRANSACTION_UNAVAILABLE');
        assert.strictEqual(harness.db.tenants.some((t) => t.id === 'TNT-FAILCLOSED-PROD'), false);
        assert.strictEqual(
          harness.httpQueries.some((q) => /INSERT INTO|DELETE FROM/i.test(q)),
          false,
          'Zero HTTP inserts or compensating deletes allowed in production'
        );

        // 3B. Cloudflare runtime fail-closed across Central routes, BankSlip, & Webhooks
        delete process.env.APP_ENV;
        process.env.CF_PAGES = '1';
        const app = createApp();
        const saToken = await EdgeAuthService.generateToken({
          id: 'USR-SA-06C',
          email: 'sa06c@omnistore.lk',
          name: 'SuperAdmin 06C',
          role: 'SuperAdmin',
          tenantId: 'TNT-SYS-001'
        }, { JWT_SECRET: process.env.JWT_SECRET });

        const provResp = await app.request(
          'http://localhost/api/v1/central/vendors/provision',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
            body: JSON.stringify({
              tenantId: 'TNT-CF-FAIL',
              storeName: 'CF Fail Closed',
              merchantAdmin: { email: 'cffail@vendor.lk', initialPassword: 'StrongTempPass!2026' }
            })
          },
          { CF_PAGES: '1' } as any
        );
        assert.strictEqual(provResp.status, 503);
        const provBody: any = await provResp.json();
        assert.strictEqual(provBody.code, 'TRANSACTION_UNAVAILABLE');
        assert.strictEqual(harness.db.tenants.some((t) => t.id === 'TNT-CF-FAIL'), false);

        const invResp = await app.request(
          'http://localhost/api/v1/central/vendors/TNT-PROD-A/invitation',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
            body: JSON.stringify({ ttlDays: 7 })
          },
          { CF_PAGES: '1' } as any
        );
        assert.strictEqual(invResp.status, 503);
        const invBody: any = await invResp.json();
        assert.strictEqual(invBody.code, 'TRANSACTION_UNAVAILABLE');

        const lifeResp = await app.request(
          'http://localhost/api/v1/central/vendors/TNT-PROD-A/lifecycle',
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
            body: JSON.stringify({ lifecycleStatus: 'SUSPENDED' })
          },
          { CF_PAGES: '1' } as any
        );
        assert.strictEqual(lifeResp.status, 503);
        const lifeBody: any = await lifeResp.json();
        assert.strictEqual(lifeBody.code, 'TRANSACTION_UNAVAILABLE');
        assert.strictEqual(harness.db.tenants[0].lifecycle_status, 'ACTIVE');

        // Bank slip verification must fail closed 503 in Cloudflare without Pool
        await assert.rejects(
          () =>
            executeAtomicAdminBankVerification(
              { id: 'USR-MA-A', email: 'ma@a.lk', role: 'MerchantAdmin', tenantId: 'TNT-PROD-A' },
              { orderId: 'ORD-06C-FAIL', approvedAmountLkr: 2500 },
              { secrets: { CF_PAGES: '1' }, createPoolFn: () => null }
            ),
          (err: any) => err?.code === 'TRANSACTION_UNAVAILABLE' && err?.statusCode === 503
        );

        // Webhook with valid PayHere signature must fail closed 503 retryable and leave business tables untouched
        const whEventId = 'EVT-06C-WH-503';
        clearIdempotencyRecord(whEventId);
        const merchantId = process.env.PAYHERE_MERCHANT_ID!;
        const orderId = 'ORD-06C-FAIL';
        const amount = '2500.00';
        const currency = 'LKR';
        const statusCode = '2';
        const secretHash = await md5HashUpper(process.env.PAYHERE_SECRET!);
        const md5sig = await md5HashUpper(`${merchantId}${orderId}${amount}${currency}${statusCode}${secretHash}`);

        const whResp = await app.request(
          'http://localhost/api/v1/webhooks/payhere',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Idempotency-Key': whEventId },
            body: JSON.stringify({
              merchant_id: merchantId,
              order_id: orderId,
              payment_id: 'PAY-06C-503',
              payhere_amount: amount,
              payhere_currency: currency,
              status_code: statusCode,
              md5sig
            })
          },
          { CF_PAGES: '1' } as any
        );
        assert.strictEqual(whResp.status, 503);
        const whBody: any = await whResp.json();
        assert.strictEqual(whBody.code, 'TRANSACTION_UNAVAILABLE');
        assert.strictEqual(whBody.retryable, true);
        assert.strictEqual(harness.db.orders[0].payment_status, 'PENDING');
        assert.strictEqual(harness.db.payments.length, 0);
        const whRow = harness.db.webhook_events.find((w) => w.idempotency_key === whEventId);
        assert.strictEqual(whRow?.status, 'retry_pending');
      } finally {
        restoreRuntimeGlobals();
      }
    });

    // 4, 5, 6. Commit, Rollback (on query error & commit error), and Pool cleanup
    await test('STEP 06C-4, 06C-5, 06C-6 (Mocked): Cloudflare request-scoped Pool commits, rolls back on query/commit failure, propagates errors, and cleans up connections', async () => {
      try {
        const harness = createStatefulMockDatabase();
        setUseNeon(true);
        setNeonSql(harness.neonSql);
        const cfSecrets = { CF_PAGES: '1', NEON_DATABASE_URL: 'postgres://u:p@ep-cf.neon.tech/db' };

        // 4. Commit path
        const committed = await withDatabaseTransaction(
          async (tx) => {
            assert.strictEqual(tx.isTransactional, true);
            await tx.query(
              `INSERT INTO tenants (system_uid, id, name, plan_type, trial_ends_at, max_couriers, max_products, allowed_couriers, allowed_payment_methods, features, onboarding_status, lifecycle_status)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
              ['TNT-COMMIT-01', 'TNT-COMMIT-01', 'Commit Co', 'pro', null, 3, 100, '[]', '[]', '{}', 'PENDING_SETUP', 'PROVISIONED']
            );
            return 'COMMITTED';
          },
          { secrets: cfSecrets, createPoolFn: harness.createPoolInstance }
        );
        assert.strictEqual(committed, 'COMMITTED');
        assert.deepStrictEqual(harness.poolRecords[0].commands, ['BEGIN', 'COMMIT']);
        assert.strictEqual(harness.poolRecords[0].releaseCalls, 1);
        assert.strictEqual(harness.poolRecords[0].lastReleaseArg, false);
        assert.strictEqual(harness.poolRecords[0].endCalls, 1);
        assert.strictEqual(harness.db.tenants.length, 1);

        // 5A. Mid-transaction query failure rolls back & cleans up
        await assert.rejects(
          () =>
            withDatabaseTransaction(
              async (tx) => {
                await tx.query(
                  `INSERT INTO tenants (system_uid, id, name, plan_type, trial_ends_at, max_couriers, max_products, allowed_couriers, allowed_payment_methods, features, onboarding_status, lifecycle_status)
                   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
                  ['TNT-ROLLBACK-Q', 'TNT-ROLLBACK-Q', 'Rollback Q', 'pro', null, 3, 100, '[]', '[]', '{}', 'PENDING_SETUP', 'PROVISIONED']
                );
                throw new Error('MID_TX_BUSINESS_FAILURE');
              },
              { secrets: cfSecrets, createPoolFn: harness.createPoolInstance }
            ),
          /MID_TX_BUSINESS_FAILURE/
        );
        assert.deepStrictEqual(harness.poolRecords[1].commands, ['BEGIN', 'ROLLBACK']);
        assert.strictEqual(harness.poolRecords[1].releaseCalls, 1);
        assert.strictEqual(harness.poolRecords[1].endCalls, 1);
        assert.strictEqual(harness.db.tenants.some((t) => t.id === 'TNT-ROLLBACK-Q'), false);

        // 5B. COMMIT failure executes ROLLBACK, cleans up Pool, and propagates error
        harness.setFailAt('commit');
        await assert.rejects(
          () =>
            withDatabaseTransaction(
              async (tx) => {
                await tx.query(
                  `INSERT INTO tenants (system_uid, id, name, plan_type, trial_ends_at, max_couriers, max_products, allowed_couriers, allowed_payment_methods, features, onboarding_status, lifecycle_status)
                   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
                  ['TNT-ROLLBACK-CMT', 'TNT-ROLLBACK-CMT', 'Rollback Commit', 'pro', null, 3, 100, '[]', '[]', '{}', 'PENDING_SETUP', 'PROVISIONED']
                );
              },
              { secrets: cfSecrets, createPoolFn: harness.createPoolInstance }
            ),
          /SIMULATED_COMMIT_FAILURE/
        );
        assert.deepStrictEqual(harness.poolRecords[2].commands, ['BEGIN', 'COMMIT', 'ROLLBACK']);
        assert.strictEqual(harness.poolRecords[2].releaseCalls, 1);
        assert.strictEqual(harness.poolRecords[2].endCalls, 1);
        assert.strictEqual(harness.db.tenants.some((t) => t.id === 'TNT-ROLLBACK-CMT'), false);

        // 6. BEGIN failure also releases client & ends Pool cleanly
        harness.setFailAt('begin');
        await assert.rejects(
          () => withDatabaseTransaction(async () => 'NEVER', { secrets: cfSecrets, createPoolFn: harness.createPoolInstance }),
          /SIMULATED_BEGIN_FAILURE/
        );
        assert.strictEqual(harness.poolRecords[3].releaseCalls, 1);
        assert.strictEqual(harness.poolRecords[3].endCalls, 1);
      } finally {
        restoreRuntimeGlobals();
      }
    });

    // 7. Vendor provisioning atomicity in Cloudflare
    await test('STEP 06C-7 (Mocked): Vendor provisioning is atomic via real request-scoped transactions in Cloudflare (no partial tenant, user, or audit row)', async () => {
      try {
        const saHash = await IAMService.hashPassword('SuperAdmin!2026');
        const harness = createStatefulMockDatabase({
          users: [
            {
              id: 'USR-SA-PROV',
              tenant_id: 'TNT-SYS-001',
              email: 'saprov@omnistore.lk',
              name: 'SA Prov',
              role: 'SuperAdmin',
              password_hash: saHash,
              is_active: true
            }
          ]
        });

        setUseNeon(true);
        setNeonSql(harness.neonSql);
        setDbPool(null as any);
        const cfSecrets = { CF_PAGES: '1', NEON_DATABASE_URL: 'postgres://u:p@ep-cf.neon.tech/db' };

        // 7A. Failure on MerchantAdmin insert rolls back tenant without compensating DELETEs
        harness.setFailAt('user_insert');
        const userFail = await provisionNewVendorInstallation({
          tenantId: 'TNT-ATOM-USERFAIL',
          storeName: 'User Fail Store',
          actorId: 'USR-SA-PROV',
          merchantAdmin: { email: 'userfail@vendor.lk', initialPassword: 'StrongTempPass!2026' },
          secrets: cfSecrets,
          createPoolFn: harness.createPoolInstance
        });
        assert.strictEqual(userFail.success, false);
        assert.ok(/SIMULATED_USER_INSERT_FAILURE/.test(String(userFail.error || '')));
        assert.strictEqual(harness.db.tenants.some((t) => t.id === 'TNT-ATOM-USERFAIL'), false);
        assert.strictEqual(harness.db.audit_logs.length, 0);
        assert.deepStrictEqual(harness.poolRecords[0].commands, ['BEGIN', 'ROLLBACK']);
        assert.strictEqual(harness.poolRecords[0].endCalls, 1);
        assert.strictEqual(
          harness.poolRecords[0].queries.some((q) => /^DELETE FROM/i.test(q)),
          false,
          'Cloudflare provisioning must rely on PostgreSQL ROLLBACK, not compensating DELETE statements'
        );

        // 7B. Failure on audit_logs insert rolls back tenant AND MerchantAdmin user
        harness.setFailAt('audit_insert');
        const auditFail = await provisionNewVendorInstallation({
          tenantId: 'TNT-ATOM-AUDFAIL',
          storeName: 'Audit Fail Store',
          actorId: 'USR-SA-PROV',
          merchantAdmin: { email: 'auditfail@vendor.lk', initialPassword: 'StrongTempPass!2026' },
          secrets: cfSecrets,
          createPoolFn: harness.createPoolInstance
        });
        assert.strictEqual(auditFail.success, false);
        assert.ok(/SIMULATED_AUDIT_INSERT_FAILURE/.test(String(auditFail.error || '')));
        assert.strictEqual(harness.db.tenants.some((t) => t.id === 'TNT-ATOM-AUDFAIL'), false);
        assert.strictEqual(harness.db.users.some((u) => u.email === 'auditfail@vendor.lk'), false);
        assert.deepStrictEqual(harness.poolRecords[1].commands, ['BEGIN', 'ROLLBACK']);
        assert.strictEqual(harness.poolRecords[1].endCalls, 1);

        // 7C. Full atomic provisioning commit
        harness.setFailAt(null);
        const okRes = await provisionNewVendorInstallation({
          tenantId: 'TNT-ATOM-OK',
          storeName: 'Atomic Success Store',
          planType: 'growth',
          actorId: 'USR-SA-PROV',
          merchantAdmin: { email: 'ok@vendor.lk', initialPassword: 'StrongTempPass!2026' },
          secrets: cfSecrets,
          createPoolFn: harness.createPoolInstance
        });
        assert.strictEqual(okRes.success, true, `Expected provisioning success, got error: ${okRes.error}`);
        assert.strictEqual(okRes.tenantId, 'TNT-ATOM-OK');
        assert.strictEqual(okRes.onboardingStatus, 'PENDING_SETUP');
        assert.strictEqual(okRes.lifecycleStatus, 'PROVISIONED');
        assert.strictEqual(harness.db.tenants.some((t) => t.id === 'TNT-ATOM-OK'), true);
        assert.strictEqual(harness.db.users.some((u) => u.email === 'ok@vendor.lk'), true);
        assert.strictEqual(harness.db.audit_logs.some((a) => a.tenant_id === 'TNT-ATOM-OK' && a.action === 'NEW_VENDOR_PROVISIONED'), true);
        assert.deepStrictEqual(harness.poolRecords[2].commands, ['BEGIN', 'COMMIT']);
        assert.strictEqual(harness.poolRecords[2].endCalls, 1);
      } finally {
        restoreRuntimeGlobals();
      }
    });

    // 8. Tenant isolation in transactional operations
    await test('STEP 06C-8 (Mocked): Tenant A mutations & cross-tenant rejection never affect Tenant B', async () => {
      try {
        const saHash = await IAMService.hashPassword('SuperAdmin!2026');
        const harness = createStatefulMockDatabase({
          tenants: [
            {
              id: 'TNT-ISOL-A',
              system_uid: 'TNT-ISOL-A',
              name: 'Tenant A',
              plan_type: 'starter',
              status: 'active',
              lifecycle_status: 'ACTIVE',
              onboarding_status: 'COMPLETED',
              config_version: 1
            },
            {
              id: 'TNT-ISOL-B',
              system_uid: 'TNT-ISOL-B',
              name: 'Tenant B',
              plan_type: 'pro',
              status: 'active',
              lifecycle_status: 'ACTIVE',
              onboarding_status: 'COMPLETED',
              config_version: 3
            }
          ],
          users: [
            {
              id: 'USR-SA-ISOL',
              tenant_id: 'TNT-SYS-001',
              email: 'saisol@omnistore.lk',
              name: 'SA Isol',
              role: 'SuperAdmin',
              password_hash: saHash,
              is_active: true
            }
          ],
          store_config: [
            {
              id: 'CFG-A',
              store_key: 'TNT-ISOL-A',
              tenant_id: 'TNT-ISOL-A',
              data: { storeName: 'Store A Before', supportEmail: 'a@test.lk' }
            },
            {
              id: 'CFG-B',
              store_key: 'TNT-ISOL-B',
              tenant_id: 'TNT-ISOL-B',
              data: { storeName: 'Store B Untouched', supportEmail: 'b@test.lk' }
            }
          ],
          orders: [
            {
              id: 'ORD-ISOL-A',
              tenant_id: 'TNT-ISOL-A',
              total: 3000,
              currency: 'LKR',
              payment_status: 'PENDING',
              status: 'pending'
            },
            {
              id: 'ORD-ISOL-B',
              tenant_id: 'TNT-ISOL-B',
              total: 4500,
              currency: 'LKR',
              payment_status: 'PENDING',
              status: 'pending'
            }
          ],
          bank_slips: [
            {
              id: 'SLP-ISOL-B',
              order_id: 'ORD-ISOL-B',
              tenant_id: 'TNT-ISOL-B',
              reference_no: 'REF-ISOL-B1',
              amount_lkr: 4500,
              slip_url: 'https://res.cloudinary.com/demo/image/upload/v1/slip_b.png',
              status: 'SUBMITTED',
              is_statement_matched: true
            }
          ]
        });

        setUseNeon(true);
        setNeonSql(harness.neonSql);
        setDbPool(null as any);
        const cfSecrets = { CF_PAGES: '1', NEON_DATABASE_URL: 'postgres://u:p@ep-cf.neon.tech/db' };

        const tenantBBefore = JSON.stringify(harness.db.tenants.find((t) => t.id === 'TNT-ISOL-B'));
        const storeBBefore = JSON.stringify(harness.db.store_config.find((c) => c.tenant_id === 'TNT-ISOL-B'));
        const orderBBefore = JSON.stringify(harness.db.orders.find((o) => o.id === 'ORD-ISOL-B'));

        // 8A. SuperAdmin maintenance targeting Tenant A under Cloudflare request-scoped Pool preserves Tenant B completely
        const maintRes = await InitialStoreSetupService.executeSuperAdminMaintenance({
          tenantId: 'TNT-ISOL-A',
          draftData: {
            businessProfile: { businessName: 'Store A After', displayName: 'Store A After', contactEmail: 'a@test.lk', contactPhone: '0771234567', address: 'Colombo', city: 'Colombo', country: 'LK' },
            industrySelection: { industryId: 'spices_condiments' },
            storeSettings: { storeName: 'Store A After', defaultCurrency: 'LKR', defaultLanguage: 'en', supportEmail: 'a@test.lk' },
            paymentSetup: { paymentMethod: 'cod', paymentConfig: { acceptCod: true } }
          },
          actorId: 'USR-SA-ISOL',
          actorEmail: 'saisol@omnistore.lk',
          actorRole: 'SuperAdmin',
          confirmOverwrite: true,
          reason: 'Updating Tenant A store name only',
          expectedConfigVersion: 1,
          secrets: cfSecrets,
          createPoolFn: harness.createPoolInstance
        });
        assert.strictEqual(maintRes.tenantId, 'TNT-ISOL-A');
        assert.strictEqual(maintRes.configVersion, 2);
        assert.strictEqual(JSON.stringify(harness.db.tenants.find((t) => t.id === 'TNT-ISOL-B')), tenantBBefore);
        assert.strictEqual(JSON.stringify(harness.db.store_config.find((c) => c.tenant_id === 'TNT-ISOL-B')), storeBBefore);

        // 8B. MerchantAdmin of Tenant A attempts cross-tenant bank verification on Order belonging to Tenant B -> 403 + ROLLBACK
        await assert.rejects(
          () =>
            executeAtomicAdminBankVerification(
              { id: 'USR-MA-A', email: 'admin@a.lk', role: 'MerchantAdmin', tenantId: 'TNT-ISOL-A' },
              { orderId: 'ORD-ISOL-B', approvedAmountLkr: 4500 },
              { secrets: cfSecrets, createPoolFn: harness.createPoolInstance }
            ),
          (err: any) => err?.code === 'CROSS_TENANT_FORBIDDEN' && err?.statusCode === 403
        );
        assert.strictEqual(JSON.stringify(harness.db.orders.find((o) => o.id === 'ORD-ISOL-B')), orderBBefore);
        assert.strictEqual(harness.db.payments.length, 0);
        const lastBankPool = harness.poolRecords[harness.poolRecords.length - 1];
        assert.deepStrictEqual(lastBankPool.commands, ['BEGIN', 'ROLLBACK']);
        assert.strictEqual(lastBankPool.endCalls, 1);

        // 8C. Webhook for ORD-ISOL-A carrying mismatched tenantId='TNT-ISOL-B' rejects 403 TENANT_MISMATCH
        // Even in Node test mode with a shared harness pool representing DB connectivity:
        const whPool = harness.createPoolInstance('postgres://u:p@ep-cf.neon.tech/db');
        setDbPool(whPool);
        const app = createApp();
        const whKey = 'EVT-06C-TENANT-MISMATCH';
        clearIdempotencyRecord(whKey);
        const merchantId = process.env.PAYHERE_MERCHANT_ID!;
        const amount = '3000.00';
        const currency = 'LKR';
        const statusCode = '2';
        const secretHash = await md5HashUpper(process.env.PAYHERE_SECRET!);
        const md5sig = await md5HashUpper(`${merchantId}ORD-ISOL-A${amount}${currency}${statusCode}${secretHash}`);

        const whResp = await app.request('http://localhost/api/v1/webhooks/payhere', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': whKey },
          body: JSON.stringify({
            merchant_id: merchantId,
            order_id: 'ORD-ISOL-A',
            tenantId: 'TNT-ISOL-B',
            payment_id: 'PAY-ISOL-MISMATCH',
            payhere_amount: amount,
            payhere_currency: currency,
            status_code: statusCode,
            md5sig
          })
        });
        assert.strictEqual(whResp.status, 403);
        const whBody: any = await whResp.json();
        assert.strictEqual(whBody.code, 'TENANT_MISMATCH');
        assert.strictEqual(harness.db.orders.find((o) => o.id === 'ORD-ISOL-A')?.payment_status, 'PENDING');
        assert.strictEqual(JSON.stringify(harness.db.orders.find((o) => o.id === 'ORD-ISOL-B')), orderBBefore);
      } finally {
        restoreRuntimeGlobals();
      }
    });
  } finally {
    restoreRuntimeGlobals();
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('step06cCloudflareTransactionSuite.ts')) {
  (async () => {
    let passed = 0;
    let failed = 0;
    await runStep06cCloudflareTransactionSuite(async (name, fn) => {
      try {
        await fn();
        passed += 1;
        console.log(`PASS: ${name}`);
      } catch (err: any) {
        failed += 1;
        console.error(`FAIL: ${name}\n`, err?.stack || err);
      }
    });
    console.log(`\nSTEP 06C Cloudflare Transaction Suite Summary (Mocked Tests): ${passed} passed, ${failed} failed.`);
    if (failed > 0) process.exit(1);
  })();
}
