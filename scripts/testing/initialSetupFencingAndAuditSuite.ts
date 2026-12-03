process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';

import assert from 'node:assert';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import {
  InitialStoreSetupService,
  setSetupTestHook,
  sanitizeSetupError
} from '../../src/server/services/initialStoreSetupService';
import { CheckoutService } from '../../src/server/services/checkoutService';
import { updateTenantRecord, getDefaultTenant } from '../../src/server/middleware/tenantGuard';
import {
  getNeonSql,
  setNeonSql,
  isUseNeon,
  setUseNeon,
  getDbPool,
  setDbPool
} from '../../src/server/kernel';
import {
  MIGRATIONS,
  REQUIRED_SCHEMA_VERSION
} from '../../src/server/database/migrations';
import { migration037SetupFencingAndAttemptHistory } from '../../src/server/database/migrations/037_setup_fencing_and_attempt_history';

/**
 * Transactional PostgreSQL + Neon Pool simulator supporting:
 * - BEGIN / COMMIT / ROLLBACK isolation
 * - Row-level async mutex locks (FOR UPDATE and ON CONFLICT DO UPDATE serialization)
 * - Monotonic attempt_version fencing and lease expiry checks
 * - Unique constraint enforcement on (tenant_id, idempotency_key) and (tenant_id, idempotency_key, attempt_version)
 */
function createTransactionalSetupDb(seed?: {
  tenants?: any[];
  drafts?: any[];
  templates?: any[];
  store_config?: any[];
  setup_runs?: any[];
  setup_attempts?: any[];
}) {
  const db = {
    tenants: JSON.parse(JSON.stringify(seed?.tenants || [])),
    tenant_onboarding_drafts: JSON.parse(JSON.stringify(seed?.drafts || [])),
    industry_seed_templates: JSON.parse(JSON.stringify(seed?.templates || [])),
    store_config: JSON.parse(JSON.stringify(seed?.store_config || [])),
    store_initial_setup_runs: JSON.parse(JSON.stringify(seed?.setup_runs || [])),
    store_initial_setup_attempts: JSON.parse(JSON.stringify(seed?.setup_attempts || []))
  };

  // Row-level mutex locks keyed by resource identifier
  const locks = new Map<string, Promise<void>>();
  const lockResolvers = new Map<string, () => void>();

  async function acquireRowLock(lockKey: string, heldByClient: Set<string>) {
    if (heldByClient.has(lockKey)) return;
    while (locks.has(lockKey)) {
      await locks.get(lockKey);
    }
    let release!: () => void;
    const p = new Promise<void>((res) => {
      release = res;
    });
    locks.set(lockKey, p);
    lockResolvers.set(lockKey, release);
    heldByClient.add(lockKey);
  }

  function releaseClientLocks(heldByClient: Set<string>) {
    for (const key of heldByClient) {
      const resolver = lockResolvers.get(key);
      locks.delete(key);
      lockResolvers.delete(key);
      if (resolver) resolver();
    }
    heldByClient.clear();
  }

  function parseParams(strings: TemplateStringsArray | string, values: any[]) {
    if (typeof strings === 'string') {
      return { text: strings, params: Array.isArray(values[0]) ? values[0] : values };
    }
    const text = strings.reduce((prev, curr, i) => prev + '$' + i + curr);
    return { text, params: values };
  }

  async function executeOnState(
    sqlText: string,
    params: any[],
    txCtx: {
      inTx: boolean;
      heldLocks: Set<string>;
      pendingConfig?: any[];
      pendingTenants?: any[];
      pendingRuns?: any[];
      pendingAttempts?: any[];
    } | null
  ): Promise<any[]> {
    const text = sqlText.replace(/\s+/g, ' ').trim();
    const isTx = Boolean(txCtx?.inTx);
    const getStore = <K extends keyof typeof db>(name: K): any[] => {
      if (!isTx || !txCtx) return db[name];
      if (name === 'store_config') return (txCtx.pendingConfig ??= JSON.parse(JSON.stringify(db.store_config)));
      if (name === 'tenants') return (txCtx.pendingTenants ??= JSON.parse(JSON.stringify(db.tenants)));
      if (name === 'store_initial_setup_runs') return (txCtx.pendingRuns ??= JSON.parse(JSON.stringify(db.store_initial_setup_runs)));
      if (name === 'store_initial_setup_attempts') return (txCtx.pendingAttempts ??= JSON.parse(JSON.stringify(db.store_initial_setup_attempts)));
      return db[name];
    };

    // SELECT from tenants
    if (/^SELECT .+ FROM tenants/i.test(text)) {
      const key = params[0];
      if (/FOR UPDATE/i.test(text) && txCtx) {
        await acquireRowLock(`tenants:${key}`, txCtx.heldLocks);
        // Refresh committed view for Read Committed FOR UPDATE
        if (txCtx.inTx) {
          txCtx.pendingTenants = JSON.parse(JSON.stringify(db.tenants));
        }
      }
      const rows = getStore('tenants').filter((t) => t.id === key || t.system_uid === key);
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    // SELECT from users (EdgeAuthService.middleware)
    if (/^SELECT is_active FROM users/i.test(text)) {
      return [{ is_active: true }];
    }

    // SELECT from tenant_onboarding_drafts
    if (/^SELECT .+ FROM tenant_onboarding_drafts/i.test(text)) {
      const rows = getStore('tenant_onboarding_drafts').filter(
        (d) => d.tenant_id === params[0] || d.tenant_id === params[1]
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    // SELECT from industry_seed_templates
    if (/^SELECT .+ FROM industry_seed_templates/i.test(text)) {
      const id = params[0];
      const rows = getStore('industry_seed_templates').filter((t) => t.industry_id === id || t.id === id);
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    // SELECT from store_config
    if (/^SELECT .+ FROM store_config/i.test(text)) {
      const rows = getStore('store_config').filter((c) => params.includes(c.store_key) || params.includes(c.id));
      return JSON.parse(JSON.stringify(rows));
    }

    // SELECT from site_templates / system_configuration
    if (/FROM (site_templates|system_configuration)/i.test(text)) {
      return [];
    }

    // SELECT from store_initial_setup_runs
    if (/^SELECT .+ FROM store_initial_setup_runs/i.test(text)) {
      const tenantId = params[0];
      const idempKey = params[1];
      if (/FOR UPDATE/i.test(text) && txCtx) {
        await acquireRowLock(`setup_run:${tenantId}:${idempKey}`, txCtx.heldLocks);
        // Read Committed: refresh latest committed state of store_initial_setup_runs after acquiring lock
        txCtx.pendingRuns = JSON.parse(JSON.stringify(db.store_initial_setup_runs));
      }
      const rows = getStore('store_initial_setup_runs').filter(
        (r) =>
          r.tenant_id === tenantId &&
          r.idempotency_key === idempKey &&
          (!text.includes("status = 'SUCCESS'") || r.status === 'SUCCESS')
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    // INSERT INTO store_initial_setup_runs ... ON CONFLICT ... DO UPDATE ... WHERE ... RETURNING
    if (/^INSERT INTO store_initial_setup_runs/i.test(text)) {
      const [id, tenantId, idempKey, industryId, templateVersion, userId] = params;
      if (txCtx) {
        await acquireRowLock(`setup_run:${tenantId}:${idempKey}`, txCtx.heldLocks);
        txCtx.pendingRuns = JSON.parse(JSON.stringify(db.store_initial_setup_runs));
      }
      const runs = getStore('store_initial_setup_runs');
      const existing = runs.find((r) => r.tenant_id === tenantId && r.idempotency_key === idempKey);
      const now = new Date();
      const leaseExpires = new Date(now.getTime() + 10 * 60 * 1000).toISOString();

      if (!existing) {
        const newRow = {
          id,
          tenant_id: tenantId,
          idempotency_key: idempKey,
          industry_id: industryId,
          template_version: templateVersion,
          status: 'RUNNING',
          user_id: userId,
          attempt_version: 1,
          started_at: now.toISOString(),
          lease_expires_at: leaseExpires,
          completed_at: null,
          failed_at: null,
          error_code: null,
          error_message: null
        };
        runs.push(newRow);
        if (!isTx) db.store_initial_setup_runs = runs;
        return [JSON.parse(JSON.stringify(newRow))];
      }

      const startedMs = existing.started_at ? new Date(existing.started_at).getTime() : 0;
      const leaseMs = existing.lease_expires_at ? new Date(existing.lease_expires_at).getTime() : null;
      const isStaleRunning =
        existing.status === 'RUNNING' &&
        (now.getTime() - startedMs > 10 * 60 * 1000 || (leaseMs !== null && leaseMs < now.getTime()));
      const canClaim = existing.status === 'FAILED' || existing.status === 'PENDING' || isStaleRunning;

      if (!canClaim) {
        return [];
      }

      existing.industry_id = industryId;
      existing.template_version = templateVersion;
      existing.status = 'RUNNING';
      existing.user_id = userId;
      existing.attempt_version = Number(existing.attempt_version || 1) + 1;
      existing.started_at = now.toISOString();
      existing.lease_expires_at = leaseExpires;
      existing.failed_at = null;
      existing.error_code = null;
      existing.error_message = null;

      if (!isTx) db.store_initial_setup_runs = runs;
      return [JSON.parse(JSON.stringify(existing))];
    }

    // INSERT INTO store_initial_setup_attempts
    if (/^INSERT INTO store_initial_setup_attempts/i.test(text)) {
      const [id, setupRunId, tenantId, idempKey, attemptVersion, userId, industryId, templateVersion] = params;
      const attempts = getStore('store_initial_setup_attempts');
      const dup = attempts.find(
        (a) => a.tenant_id === tenantId && a.idempotency_key === idempKey && Number(a.attempt_version) === Number(attemptVersion)
      );
      if (dup) {
        if (text.includes('DO NOTHING')) return [];
        throw new Error('duplicate key value violates unique constraint "unq_setup_attempt_tenant_key_version"');
      }
      const newAttempt = {
        id,
        setup_run_id: setupRunId,
        tenant_id: tenantId,
        idempotency_key: idempKey,
        attempt_version: Number(attemptVersion),
        user_id: userId,
        industry_id: industryId,
        template_version: templateVersion,
        status: 'RUNNING',
        started_at: new Date().toISOString(),
        completed_at: null,
        failed_at: null,
        error_code: null,
        error_message: null
      };
      attempts.push(newAttempt);
      return [JSON.parse(JSON.stringify(newAttempt))];
    }

    // INSERT INTO store_config
    if (/^INSERT INTO store_config\b/i.test(text)) {
      const [id, storeKey, tenantId, dataJson] = params;
      const configs = getStore('store_config');
      const parsedData = typeof dataJson === 'string' ? JSON.parse(dataJson) : dataJson;
      const existing = configs.find((c) => c.store_key === storeKey);
      if (existing) {
        existing.tenant_id = tenantId;
        existing.data = parsedData;
        existing.updated_at = new Date().toISOString();
      } else {
        configs.push({
          id,
          store_key: storeKey,
          tenant_id: tenantId,
          data: parsedData,
          updated_at: new Date().toISOString()
        });
      }
      return [];
    }

    // UPDATE store_initial_setup_runs
    if (/^UPDATE store_initial_setup_runs/i.test(text)) {
      const runs = getStore('store_initial_setup_runs');
      const [tenantId, idempKey, attemptVersion] = params;
      if (txCtx) {
        await acquireRowLock(`setup_run:${tenantId}:${idempKey}`, txCtx.heldLocks);
      }

      const target = runs.find(
        (r) =>
          r.tenant_id === tenantId &&
          r.idempotency_key === idempKey &&
          Number(r.attempt_version) === Number(attemptVersion) &&
          r.status === 'RUNNING' &&
          (!text.includes("status != 'SUCCESS'") || r.status !== 'SUCCESS')
      );

      if (!target) return [];

      if (text.includes("SET status = 'SUCCESS'")) {
        target.status = 'SUCCESS';
        target.completed_at = new Date().toISOString();
        target.lease_expires_at = null;
        target.error_code = null;
        target.error_message = null;
      } else if (text.includes("SET status = 'FAILED'")) {
        target.status = 'FAILED';
        target.failed_at = new Date().toISOString();
        target.lease_expires_at = null;
        target.error_code = params[3];
        target.error_message = params[4];
      }
      return [JSON.parse(JSON.stringify(target))];
    }

    // UPDATE store_initial_setup_attempts
    if (/^UPDATE store_initial_setup_attempts/i.test(text)) {
      const attempts = getStore('store_initial_setup_attempts');
      const [tenantId, idempKey, attemptVersion] = params;
      const target = attempts.find(
        (a) =>
          a.tenant_id === tenantId &&
          a.idempotency_key === idempKey &&
          Number(a.attempt_version) === Number(attemptVersion) &&
          a.status === 'RUNNING' &&
          (!text.includes("status != 'SUCCESS'") || a.status !== 'SUCCESS')
      );
      if (!target) return [];

      if (text.includes("SET status = 'SUCCESS'")) {
        target.status = 'SUCCESS';
        target.completed_at = new Date().toISOString();
        target.error_code = null;
        target.error_message = null;
      } else if (text.includes("SET status = 'FAILED'")) {
        target.status = 'FAILED';
        target.failed_at = new Date().toISOString();
        target.error_code = params[3];
        target.error_message = params[4];
      }
      return [JSON.parse(JSON.stringify(target))];
    }

    // UPDATE tenants
    if (/^UPDATE tenants/i.test(text)) {
      const tenants = getStore('tenants');
      const [tenantId, templateVersion] = params;
      const target = tenants.find((t) => t.id === tenantId || t.system_uid === tenantId);
      if (target) {
        target.onboarding_status = 'COMPLETED';
        target.onboarding_completed_at = new Date().toISOString();
        target.setup_template_version = templateVersion;
      }
      return [];
    }

    return [];
  }

  // Tagged-template Neon SQL client (non-tx HTTP queries)
  const neonSql: any = async (strings: TemplateStringsArray | string, ...values: any[]) => {
    const { text, params } = parseParams(strings, values);
    return executeOnState(text, params, null);
  };
  neonSql.query = async (sqlText: string, params: any[] = []) => executeOnState(sqlText, params, null);

  // Pool simulator for withDatabaseTransaction
  const pool: any = {
    connect: async () => {
      const txCtx: {
        inTx: boolean;
        heldLocks: Set<string>;
        pendingConfig?: any[];
        pendingTenants?: any[];
        pendingRuns?: any[];
        pendingAttempts?: any[];
      } = {
        inTx: false,
        heldLocks: new Set()
      };

      return {
        query: async (sqlText: string, params: any[] = []) => {
          const upper = sqlText.trim().toUpperCase();
          if (upper === 'BEGIN') {
            txCtx.inTx = true;
            return { rows: [] };
          }
          if (upper === 'COMMIT') {
            if (txCtx.pendingConfig) db.store_config = txCtx.pendingConfig;
            if (txCtx.pendingTenants) db.tenants = txCtx.pendingTenants;
            if (txCtx.pendingRuns) db.store_initial_setup_runs = txCtx.pendingRuns;
            if (txCtx.pendingAttempts) db.store_initial_setup_attempts = txCtx.pendingAttempts;
            txCtx.inTx = false;
            releaseClientLocks(txCtx.heldLocks);
            return { rows: [] };
          }
          if (upper === 'ROLLBACK') {
            txCtx.pendingConfig = undefined;
            txCtx.pendingTenants = undefined;
            txCtx.pendingRuns = undefined;
            txCtx.pendingAttempts = undefined;
            txCtx.inTx = false;
            releaseClientLocks(txCtx.heldLocks);
            return { rows: [] };
          }
          const rows = await executeOnState(sqlText, params, txCtx);
          return { rows };
        },
        release: () => {
          releaseClientLocks(txCtx.heldLocks);
        }
      };
    }
  };

  return { db, neonSql, pool };
}

function createFixtureSeed(overrides?: { tenantStatus?: string; storeConfig?: any[] }) {
  const tenantId = 'TNT-TEST-001';
  return {
    tenants: [
      {
        id: tenantId,
        system_uid: tenantId,
        name: 'Test Organic Store',
        onboarding_status: overrides?.tenantStatus || 'PENDING_SETUP',
        onboarding_completed_at: overrides?.tenantStatus === 'COMPLETED' ? new Date().toISOString() : null,
        setup_template_version: overrides?.tenantStatus === 'COMPLETED' ? '1.0.0' : null,
        plan_type: 'free_trial',
        trial_ends_at: new Date(Date.now() + 86400000 * 30).toISOString()
      }
    ],
    drafts: [
      {
        tenant_id: tenantId,
        current_step: 'payment_setup',
        draft_data: {
          businessProfile: {
            businessName: 'Lanka Spice Co',
            displayName: 'Lanka Spice',
            contactEmail: 'owner@lankaspice.lk',
            contactPhone: '+94771234567',
            address: '12 Kandy Rd',
            city: 'Kandy',
            country: 'Sri Lanka'
          },
          industrySelection: {
            industryId: 'spices_condiments'
          },
          storeSettings: {
            storeName: 'Lanka Spice Market',
            defaultCurrency: 'LKR',
            defaultLanguage: 'en'
          },
          paymentSetup: {
            paymentMethod: 'bank_transfer',
            bankName: 'Commercial Bank',
            accountHolder: 'Lanka Spice Co'
          }
        }
      }
    ],
    templates: [
      {
        id: 'IST-SPIC-001',
        industry_id: 'spices_condiments',
        version: '2.1.0',
        workflow_type: 'retail',
        pricing_model: 'fixed',
        content_defaults: {
          heroTitle: { en: 'Authentic Ceylon Spices' },
          themeMode: 'light'
        }
      }
    ],
    store_config: overrides?.storeConfig || [
      {
        id: 'STR-CFG-TEST01',
        store_key: tenantId,
        tenant_id: tenantId,
        data: {
          customPreservedKey: 'must_stay_intact',
          layoutTemplate: 'standard'
        }
      }
    ]
  };
}

export async function runInitialSetupFencingAndAuditSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  const prevSql = getNeonSql();
  const prevUseNeon = isUseNeon();
  const prevPool = getDbPool();

  try {
    await test('STEP 05D.0: Migration 037 is registered in MIGRATIONS and REQUIRED_SCHEMA_VERSION is 039', async () => {
      assert.strictEqual(REQUIRED_SCHEMA_VERSION, '039');
      const mig037 = MIGRATIONS.find((m) => m.version === '037');
      assert.ok(mig037, 'Migration 037 must be registered in MIGRATIONS');
      assert.strictEqual(mig037.name, 'setup_fencing_and_attempt_history');
      const last = MIGRATIONS[MIGRATIONS.length - 1];
      assert.strictEqual(last.version, '039');

      const executedSql: string[] = [];
      const mockMigSql: any = async (strings: TemplateStringsArray, ...vals: any[]) => {
        executedSql.push(strings.join('?'));
        return [];
      };
      await migration037SetupFencingAndAttemptHistory.up(mockMigSql);
      const joined = executedSql.join('\n');
      assert.ok(joined.includes('attempt_version BIGINT'));
      assert.ok(joined.includes('CREATE TABLE IF NOT EXISTS store_initial_setup_attempts'));
      assert.ok(joined.includes('unq_setup_attempt_tenant_key_version'));
    });

    await test('STEP 05D.1 & 6: First setup claim receives fencing token v1 and completes atomically', async () => {
      const { db, neonSql, pool } = createTransactionalSetupDb(createFixtureSeed());
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);

      const res = await InitialStoreSetupService.executeSetup({
        tenantId: 'TNT-TEST-001',
        userId: 'USR-ADM-01',
        idempotencyKey: 'key-first-001'
      });

      assert.strictEqual(res.success, true);
      assert.strictEqual(res.attemptVersion, 1);
      assert.strictEqual(res.status, 'COMPLETED');
      assert.strictEqual(db.tenants[0].onboarding_status, 'COMPLETED');
      assert.strictEqual(db.tenants[0].setup_template_version, '2.1.0');
      assert.strictEqual(db.store_initial_setup_runs[0].status, 'SUCCESS');
      assert.strictEqual(db.store_initial_setup_runs[0].attempt_version, 1);
      assert.strictEqual(db.store_initial_setup_attempts.length, 1);
      assert.strictEqual(db.store_initial_setup_attempts[0].status, 'SUCCESS');
      assert.strictEqual(db.store_initial_setup_attempts[0].attempt_version, 1);
      assert.strictEqual(db.store_config[0].data.customPreservedKey, 'must_stay_intact');
      assert.strictEqual(db.store_config[0].data.storeName, 'Lanka Spice Market');
    });

    await test('STEP 05D.2, 3 & 4: Stale worker paused after config write is fenced out after lease reclaim, rolls back config, and cannot overwrite newer attempt', async () => {
      const { db, neonSql, pool } = createTransactionalSetupDb(createFixtureSeed());
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);

      let workerAPausedResolve!: () => void;
      const workerAPaused = new Promise<void>((res) => (workerAPausedResolve = res));
      let resumeWorkerAResolve!: () => void;
      const resumeWorkerA = new Promise<void>((res) => (resumeWorkerAResolve = res));

      setSetupTestHook(async (point, ctx) => {
        if (point === 'AFTER_CONFIG_WRITE' && ctx.attemptVersion === 1) {
          workerAPausedResolve();
          await resumeWorkerA;
        }
      });

      // Start Worker A (v1)
      const workerAPromise = InitialStoreSetupService.executeSetup({
        tenantId: 'TNT-TEST-001',
        userId: 'USR-WORKER-A',
        idempotencyKey: 'key-stale-fence'
      });

      // Wait until Worker A has written store_config inside its uncommitted transaction
      await workerAPaused;

      // Simulate lease expiry of Worker A's claim (> 10 minutes)
      db.store_initial_setup_runs[0].started_at = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      db.store_initial_setup_runs[0].lease_expires_at = new Date(Date.now() - 5 * 60 * 1000).toISOString();

      // Clear hook for Worker B so Worker B claims v2 and completes cleanly
      setSetupTestHook(null);

      // Worker B reclaims the stale run and obtains newer fencing token v2
      const workerBResult = await InitialStoreSetupService.executeSetup({
        tenantId: 'TNT-TEST-001',
        userId: 'USR-WORKER-B',
        idempotencyKey: 'key-stale-fence'
      });
      assert.strictEqual(workerBResult.success, true);
      assert.strictEqual(workerBResult.attemptVersion, 2);
      assert.strictEqual(db.store_initial_setup_runs[0].status, 'SUCCESS');
      assert.strictEqual(db.store_initial_setup_runs[0].attempt_version, 2);

      // Resume stale Worker A
      resumeWorkerAResolve();

      await assert.rejects(workerAPromise, /FENCING_TOKEN_SUPERSEDED/);

      // Verify Worker A did NOT overwrite store_initial_setup_runs v2 SUCCESS with FAILED or SUCCESS
      assert.strictEqual(db.store_initial_setup_runs[0].status, 'SUCCESS');
      assert.strictEqual(db.store_initial_setup_runs[0].attempt_version, 2);
      assert.strictEqual(db.tenants[0].onboarding_status, 'COMPLETED');

      // Verify attempt history preserves BOTH v1 (FAILED / FENCING_TOKEN_SUPERSEDED) and v2 (SUCCESS)
      assert.strictEqual(db.store_initial_setup_attempts.length, 2);
      const a1 = db.store_initial_setup_attempts.find((a) => a.attempt_version === 1);
      const a2 = db.store_initial_setup_attempts.find((a) => a.attempt_version === 2);
      assert.strictEqual(a1.status, 'FAILED');
      assert.strictEqual(a1.error_code, 'FENCING_TOKEN_SUPERSEDED');
      assert.strictEqual(a1.user_id, 'USR-WORKER-A');
      assert.strictEqual(a2.status, 'SUCCESS');
      assert.strictEqual(a2.user_id, 'USR-WORKER-B');
    });

    await test('STEP 05D.3b: Stale worker fenced out while Worker B is still RUNNING leaves v2 RUNNING intact and rolls back v1 config writes', async () => {
      const seed = createFixtureSeed();
      const { db, neonSql, pool } = createTransactionalSetupDb(seed);
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);

      let workerAPausedResolve!: () => void;
      const workerAPaused = new Promise<void>((res) => (workerAPausedResolve = res));
      let resumeWorkerAResolve!: () => void;
      const resumeWorkerA = new Promise<void>((res) => (resumeWorkerAResolve = res));

      let workerBClaimedResolve!: () => void;
      const workerBClaimed = new Promise<void>((res) => (workerBClaimedResolve = res));
      let resumeWorkerBResolve!: () => void;
      const resumeWorkerB = new Promise<void>((res) => (resumeWorkerBResolve = res));

      setSetupTestHook(async (point, ctx) => {
        if (point === 'AFTER_CONFIG_WRITE' && ctx.attemptVersion === 1) {
          workerAPausedResolve();
          await resumeWorkerA;
        }
        if (point === 'AFTER_CLAIM' && ctx.attemptVersion === 2) {
          workerBClaimedResolve();
          await resumeWorkerB;
        }
      });

      const workerAPromise = InitialStoreSetupService.executeSetup({
        tenantId: 'TNT-TEST-001',
        userId: 'USR-A',
        idempotencyKey: 'key-stale-while-running'
      });
      await workerAPaused;

      // Expire lease and start Worker B
      db.store_initial_setup_runs[0].started_at = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const workerBPromise = InitialStoreSetupService.executeSetup({
        tenantId: 'TNT-TEST-001',
        userId: 'USR-B',
        idempotencyKey: 'key-stale-while-running'
      });
      await workerBClaimed;

      // Now Worker B holds v2 (RUNNING). Resume Worker A (v1) -> must fail & roll back!
      resumeWorkerAResolve();
      await assert.rejects(workerAPromise, /FENCING_TOKEN_SUPERSEDED/);

      // store_config must STILL be original (Worker A's write rolled back), and run must STILL be v2 RUNNING!
      assert.strictEqual(db.store_config[0].data.storeName, undefined);
      assert.strictEqual(db.store_initial_setup_runs[0].attempt_version, 2);
      assert.strictEqual(db.store_initial_setup_runs[0].status, 'RUNNING');

      // Now let Worker B finish
      resumeWorkerBResolve();
      const bRes = await workerBPromise;
      assert.strictEqual(bRes.attemptVersion, 2);
      assert.strictEqual(db.store_initial_setup_runs[0].status, 'SUCCESS');
      assert.strictEqual(db.store_config[0].data.storeName, 'Lanka Spice Market');
      setSetupTestHook(null);
    });

    await test('STEP 05D.5: Concurrent stale-run claims cannot both obtain the same current token', async () => {
      const seed = createFixtureSeed();
      const staleTime = new Date(Date.now() - 20 * 60 * 1000).toISOString();
      const { db, neonSql, pool } = createTransactionalSetupDb({
        ...seed,
        setup_runs: [
          {
            id: 'SETUP-RUN-STALE1',
            tenant_id: 'TNT-TEST-001',
            idempotency_key: 'key-concurrent-stale',
            industry_id: 'spices_condiments',
            template_version: '2.1.0',
            status: 'RUNNING',
            user_id: 'USR-CRASHED',
            attempt_version: 1,
            started_at: staleTime,
            lease_expires_at: staleTime
          }
        ],
        setup_attempts: [
          {
            id: 'SETAT-V1-STALE1',
            setup_run_id: 'SETUP-RUN-STALE1',
            tenant_id: 'TNT-TEST-001',
            idempotency_key: 'key-concurrent-stale',
            attempt_version: 1,
            user_id: 'USR-CRASHED',
            industry_id: 'spices_condiments',
            template_version: '2.1.0',
            status: 'RUNNING',
            started_at: staleTime
          }
        ]
      });
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      setSetupTestHook(null);

      const [r1, r2] = await Promise.allSettled([
        InitialStoreSetupService.executeSetup({
          tenantId: 'TNT-TEST-001',
          userId: 'USR-RACER-1',
          idempotencyKey: 'key-concurrent-stale'
        }),
        InitialStoreSetupService.executeSetup({
          tenantId: 'TNT-TEST-001',
          userId: 'USR-RACER-2',
          idempotencyKey: 'key-concurrent-stale'
        })
      ]);

      const fulfilled = [r1, r2].filter((r) => r.status === 'fulfilled') as PromiseFulfilledResult<any>[];
      const rejected = [r1, r2].filter((r) => r.status === 'rejected') as PromiseRejectedResult[];

      assert.strictEqual(fulfilled.length, 1, 'Exactly one racer must claim and complete the stale run');
      assert.strictEqual(rejected.length, 1, 'The second racer must be rejected');
      assert.strictEqual(fulfilled[0].value.attemptVersion, 2);
      assert.ok(
        /TRANSACTION_IN_PROGRESS|ONBOARDING_ALREADY_COMPLETED/.test(rejected[0].reason?.message || ''),
        `Unexpected rejection reason: ${rejected[0].reason?.message}`
      );
      assert.strictEqual(db.store_initial_setup_attempts.filter((a) => a.attempt_version === 2).length, 1);
    });

    await test('STEP 05D.7, 8, 9 & 12: Failure rollback, autonomous failure audit, multiple failures preserved, and immutable success history', async () => {
      const { db, neonSql, pool } = createTransactionalSetupDb(createFixtureSeed());
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);

      // Attempt 1: Fail after store_config write with sensitive details in error to verify sanitization + rollback
      setSetupTestHook(async (point) => {
        if (point === 'AFTER_CONFIG_WRITE') {
          throw new Error('DB_WRITE_CRASH postgres://admin:supersecret@db.neon.tech/prod password=abc');
        }
      });

      await assert.rejects(
        InitialStoreSetupService.executeSetup({
          tenantId: 'TNT-TEST-001',
          userId: 'USR-FAIL-1',
          idempotencyKey: 'key-multi-attempt'
        }),
        /DB_WRITE_CRASH/
      );

      // Verify store_config & tenants rolled back completely!
      assert.strictEqual(db.store_config[0].data.storeName, undefined);
      assert.strictEqual(db.tenants[0].onboarding_status, 'PENDING_SETUP');
      // Verify failure audit survived rollback and sanitized secrets
      assert.strictEqual(db.store_initial_setup_runs[0].status, 'FAILED');
      assert.strictEqual(db.store_initial_setup_runs[0].attempt_version, 1);
      assert.ok(!db.store_initial_setup_runs[0].error_message.includes('supersecret'));
      assert.ok(!db.store_initial_setup_runs[0].error_message.includes('password=abc'));

      // Attempt 2: Fail again with a different error; audit persists v2=FAILED
      setSetupTestHook(async (point) => {
        if (point === 'AFTER_CONFIG_WRITE') {
          throw new Error('ORIGINAL_SETUP_ERR_2');
        }
      });

      await assert.rejects(
        InitialStoreSetupService.executeSetup({
          tenantId: 'TNT-TEST-001',
          userId: 'USR-FAIL-2',
          idempotencyKey: 'key-multi-attempt'
        }),
        /ORIGINAL_SETUP_ERR_2/
      );

      // Attempt 3: Retry succeeds cleanly
      setSetupTestHook(null);
      const ok = await InitialStoreSetupService.executeSetup({
        tenantId: 'TNT-TEST-001',
        userId: 'USR-OK-3',
        idempotencyKey: 'key-multi-attempt'
      });
      assert.strictEqual(ok.success, true);
      assert.strictEqual(ok.attemptVersion, 3);
      assert.strictEqual(db.store_initial_setup_runs[0].status, 'SUCCESS');

      // Verify ALL 3 attempts exist individually in store_initial_setup_attempts!
      assert.strictEqual(db.store_initial_setup_attempts.length, 3);
      const v1 = db.store_initial_setup_attempts.find((a) => a.attempt_version === 1);
      const v2 = db.store_initial_setup_attempts.find((a) => a.attempt_version === 2);
      const v3 = db.store_initial_setup_attempts.find((a) => a.attempt_version === 3);
      assert.strictEqual(v1.status, 'FAILED');
      assert.strictEqual(v1.user_id, 'USR-FAIL-1');
      assert.strictEqual(v2.status, 'FAILED');
      assert.strictEqual(v2.error_message, 'ORIGINAL_SETUP_ERR_2');
      assert.strictEqual(v2.user_id, 'USR-FAIL-2');
      assert.strictEqual(v3.status, 'SUCCESS');
      assert.strictEqual(v3.user_id, 'USR-OK-3');

      // Duplicate same-key retry after SUCCESS does not re-execute setup or mutate v3 SUCCESS
      const dupRes = await InitialStoreSetupService.executeSetup({
        tenantId: 'TNT-TEST-001',
        userId: 'USR-DUP',
        idempotencyKey: 'key-multi-attempt'
      });
      assert.strictEqual(dupRes.success, true);
      assert.strictEqual(dupRes.attemptVersion, 3);
      assert.strictEqual(db.store_initial_setup_attempts.length, 3);
      assert.strictEqual(db.store_initial_setup_attempts[2].status, 'SUCCESS');

      // Different-key execution after completion is rejected
      await assert.rejects(
        InitialStoreSetupService.executeSetup({
          tenantId: 'TNT-TEST-001',
          userId: 'USR-DIFF',
          idempotencyKey: 'key-different-after-complete'
        }),
        /ONBOARDING_ALREADY_COMPLETED/
      );

      // Verify failure to record audit event does NOT mask original setup error
      const auditFailEnv = createTransactionalSetupDb(createFixtureSeed());
      setNeonSql(auditFailEnv.neonSql);
      setDbPool(auditFailEnv.pool);
      setSetupTestHook(async (point) => {
        if (point === 'AFTER_CONFIG_WRITE') {
          throw new Error('ORIGINAL_SETUP_ERR_PRESERVED');
        }
        if (point === 'BEFORE_FAILURE_AUDIT_COMMIT') {
          throw new Error('AUDIT_DB_DOWN');
        }
      });
      await assert.rejects(
        InitialStoreSetupService.executeSetup({
          tenantId: 'TNT-TEST-001',
          userId: 'USR-AUDIT-ERR',
          idempotencyKey: 'key-audit-fail'
        }),
        /ORIGINAL_SETUP_ERR_PRESERVED/
      );
      setSetupTestHook(null);
    });

    await test('STEP 05D.13: Tenant header spoofing rejection, incomplete tenant checkout guard, and completed tenant checkout compatibility', async () => {
      const { neonSql, pool } = createTransactionalSetupDb(createFixtureSeed({ tenantStatus: 'PENDING_SETUP' }));
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);

      const app = createApp();
      const merchantToken = await EdgeAuthService.generateToken({
        id: 'USR-ADM-TEST',
        email: 'merchant@lankaspice.lk',
        role: 'MerchantAdmin',
        tenantId: 'TNT-TEST-001'
      });

      // Spoofing x-tenant-id header must be rejected with 403 CROSS_TENANT_FORBIDDEN
      const spoofRes = await app.request('/api/v1/onboarding/setup', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${merchantToken}`,
          'x-tenant-id': 'TNT-OTHER-999',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ idempotencyKey: 'spoof-key-1' })
      });
      assert.strictEqual(spoofRes.status, 403);
      const spoofJson: any = await spoofRes.json();
      assert.strictEqual(spoofJson.code, 'CROSS_TENANT_FORBIDDEN');

      // Incomplete tenant cannot complete checkout (STORE_SETUP_REQUIRED)
      const incompleteTenant = getDefaultTenant('TNT-TEST-001');
      await updateTenantRecord(incompleteTenant);
      const incompleteCheckout = await CheckoutService.processCheckout(
        {
          items: [{ productId: 'PRD-1', quantity: 1 }],
          providerId: 'payhere',
          customerName: 'Guest Buyer',
          customerEmail: 'guest@example.com',
          customerPhone: '0771234567',
          destinationDistrict: 'Colombo',
          shippingAddress: '1 Main St',
          tenantId: 'TNT-TEST-001'
        },
        'https://example.com'
      );
      assert.strictEqual(incompleteCheckout.success, false);
      assert.ok(incompleteCheckout.error?.includes('STORE_SETUP_REQUIRED'));

      // Completed tenant is NOT blocked by STORE_SETUP_REQUIRED
      const completedSetup = createTransactionalSetupDb(createFixtureSeed({ tenantStatus: 'COMPLETED' }));
      setNeonSql(completedSetup.neonSql);
      setDbPool(completedSetup.pool);

      const completedCheckoutAttempt = await CheckoutService.processCheckout(
        {
          items: [{ productId: 'PRD-NONEXISTENT', quantity: 1 }],
          providerId: 'payhere',
          customerName: 'Guest Buyer',
          customerEmail: 'guest@example.com',
          customerPhone: '0771234567',
          destinationDistrict: 'Colombo',
          shippingAddress: '1 Main St',
          tenantId: 'TNT-TEST-001'
        },
        'https://example.com'
      ).catch((err) => ({ success: false, error: err.message }));
      assert.ok(
        !String((completedCheckoutAttempt as any)?.error || '').includes('STORE_SETUP_REQUIRED'),
        'Completed tenant must not be blocked by STORE_SETUP_REQUIRED'
      );

      // Error sanitizer strips raw SQL and DB URIs
      const sanitizedSql = sanitizeSetupError(new Error('SELECT * FROM users WHERE password=secret_val'));
      assert.ok(!sanitizedSql.errorMessage.includes('SELECT * FROM'));
      assert.ok(!sanitizedSql.errorMessage.includes('secret_val'));
    });
  } finally {
    setSetupTestHook(null);
    setNeonSql(prevSql);
    setDbPool(prevPool);
    setUseNeon(prevUseNeon);
  }
}

// Allow direct standalone execution via tsx
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('initialSetupFencingAndAuditSuite.ts')) {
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
    await runInitialSetupFencingAndAuditSuite(test);
    console.log(`\nSummary: ${passed} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  })();
}
