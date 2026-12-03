process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';

import assert from 'node:assert';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createApp, resetDbInitializationState } from '../../src/server/app';
import {
  initDatabase,
  evaluateStartupMigrationGate,
  getRuntimeSchemaStatus,
  resetRuntimeSchemaStatus
} from '../../src/server/database/initDb';
import {
  runMigrations,
  MIGRATIONS,
  REQUIRED_SCHEMA_VERSION,
  ADVISORY_LOCK_ID
} from '../../src/server/database/migrations';
import { migration039VendorConfigRevisionsAndCentralLifecycle } from '../../src/server/database/migrations/039_vendor_config_revisions_and_central_lifecycle';
import { recordTransactionalAuditLog } from '../../src/server/database/repositories/auditLogRepository';
import { provisionNewVendorInstallation } from '../../src/server/services/tenantProvisioningService';
import { InitialStoreSetupService } from '../../src/server/services/initialStoreSetupService';
import { DatabaseMigrationService } from '../../src/server/services/databaseMigrationService';
import { EdgeAuthService } from '../../src/services/authService';
import { IAMService } from '../../src/server/services/iamService';
import { onRequest as cfOnRequest } from '../../functions/[[path]]';
import {
  getNeonSql,
  setNeonSql,
  getDbPool,
  setDbPool,
  isUseNeon,
  setUseNeon,
  getCachedDb,
  setCachedDb,
  setMemoryCachedDb
} from '../../src/server/kernel';

interface Step06aDbSeed {
  schema_migrations?: any[];
  tenants?: any[];
  users?: any[];
  store_config?: any[];
  store_config_revisions?: any[];
  system_configuration?: any[];
  tenantColumns?: string[];
  hasTenantsTable?: boolean;
}

/**
 * In-memory PostgreSQL-semantics harness for Step 06A correction verification.
 * Strictly enforces real PostgreSQL audit_logs columns/NOT NULL/FKs, schema_migrations,
 * schema_migrations_lock, Pool session advisory locks, BEGIN/COMMIT/ROLLBACK, and
 * Migration 039 SQL statements (lifecycle backfill + multi-config baseline CTE).
 */
function createStep06aMockDatabase(
  seed: Step06aDbSeed = {},
  controls: {
    failOnAuditInsert?: boolean;
    failOnMigration039Step?: 'constraint' | 'baseline_cte' | null;
    failTimesBeforeSuccess?: number;
  } = {}
) {
  let hasTenantsTable = seed.hasTenantsTable !== false;
  const tenantColumns = new Set<string>(
    seed.tenantColumns || [
      'id', 'system_uid', 'name', 'plan_type', 'status',
      'onboarding_status', 'onboarding_completed_at', 'setup_template_version',
      'onboarding_invitation_token', 'onboarding_invitation_expires_at'
    ]
  );

  const db: Record<string, any[]> = {
    schema_migrations: JSON.parse(JSON.stringify(seed.schema_migrations || [])),
    schema_migrations_lock: [{ id: 1, locked: false, locked_by: null, locked_at: null, expires_at: null }],
    tenants: JSON.parse(JSON.stringify(seed.tenants || [])),
    users: JSON.parse(JSON.stringify(seed.users || [])),
    user_password_history: [],
    store_config: JSON.parse(JSON.stringify(seed.store_config || [])),
    store_config_revisions: JSON.parse(JSON.stringify(seed.store_config_revisions || [])),
    store_database: [],
    system_configuration: JSON.parse(JSON.stringify(seed.system_configuration || [])),
    tenant_onboarding_drafts: [],
    store_initial_setup_runs: [],
    store_initial_setup_attempts: [],
    audit_logs: [],
    products: [],
    categories: [],
    industry_seed_templates: [
      {
        id: 'spices_condiments',
        industry_id: 'spices_condiments',
        name: { en: 'Spices & Condiments' },
        version: '2.4.0',
        content_defaults: { heroTitle: { en: 'Finest Spices' }, heroSubtitle: { en: 'Estate Grown' }, themeMode: 'light' }
      }
    ]
  };

  let failAuditFlag = Boolean(controls.failOnAuditInsert);
  let migration039FailureMode = controls.failOnMigration039Step || null;
  let remainingTransientFailures = controls.failTimesBeforeSuccess || 0;
  let storeConfigRevisionsExists = Boolean(seed.store_config_revisions);
  const executedSqlHistory: string[] = [];
  let heldAdvisoryLockId: number | null = null;
  let txDepth = 0;

  const VALID_AUDIT_COLS = new Set([
    'id', 'user_id', 'username', 'action', 'details',
    'entity_type', 'entity_id', 'user_email', 'user_role', 'ip_address',
    'tenant_id', 'created_at', 'timestamp'
  ]);

  function resolveCanonicalTenantForMigration(rawTenantId: any): string {
    const trimmed = rawTenantId === null || rawTenantId === undefined ? '' : String(rawTenantId).trim();
    if (!trimmed || trimmed === 'default' || trimmed === 'default-tenant') {
      return 'TNT-DEF-001';
    }
    return trimmed;
  }

  function md5Upper12(input: string): string {
    return crypto.createHash('md5').update(input).digest('hex').slice(0, 12).toUpperCase();
  }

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
    txPending: {
      tables: Record<string, any[]>;
      tenantCols: Set<string>;
      revExists: boolean;
    } | null
  ): Promise<any[]> {
    const text = sqlText.replace(/\s+/g, ' ').trim();
    executedSqlHistory.push(text);

    const table = (name: string) => {
      if (txPending) {
        if (!txPending.tables[name]) {
          txPending.tables[name] = JSON.parse(JSON.stringify(db[name] || []));
        }
        return txPending.tables[name];
      }
      return db[name] || [];
    };

    const currentTenantCols = () => txPending ? txPending.tenantCols : tenantColumns;
    const isRevTablePresent = () => txPending ? txPending.revExists : storeConfigRevisionsExists;

    if (/^(SAVEPOINT|RELEASE SAVEPOINT|ROLLBACK TO SAVEPOINT)/i.test(text)) {
      return [];
    }

    if (/^SELECT 1(?:\s+as\s+ping)?\s*;?\s*$/i.test(text)) {
      return [{ ping: 1 }];
    }

    // information_schema queries used by Migration 039 & migrations.ts
    if (/FROM information_schema\.tables/i.test(text)) {
      const tbl = String(params[0] || '');
      if (tbl === 'tenants') return hasTenantsTable ? [{ '?column?': 1 }] : [];
      if (tbl === 'store_config') return [{ '?column?': 1 }];
      if (tbl === 'store_config_revisions') return isRevTablePresent() ? [{ '?column?': 1 }] : [];
      return [];
    }

    if (/FROM information_schema\.columns/i.test(text)) {
      if (text.includes("table_name = 'schema_migrations'")) {
        return [{ data_type: 'integer' }];
      }
      const tbl = String(params[0] || '');
      const col = String(params[1] || '');
      if (tbl === 'tenants') {
        return currentTenantCols().has(col) ? [{ '?column?': 1 }] : [];
      }
      return [];
    }

    // Migration registry & locks
    if (/CREATE TABLE IF NOT EXISTS schema_migrations\b/i.test(text)) return [];
    if (/CREATE TABLE IF NOT EXISTS schema_migrations_lock\b/i.test(text)) return [];
    if (/INSERT INTO schema_migrations_lock\b/i.test(text)) return [];
    if (/CREATE TABLE IF NOT EXISTS store_database\b/i.test(text) || /ALTER TABLE store_database\b/i.test(text) || /UPDATE store_database\b/i.test(text) || /DELETE FROM store_database\b/i.test(text) || /unq_store_database_store_key/i.test(text)) return [];
    if (/CREATE TABLE IF NOT EXISTS store_config\b/i.test(text) || /ALTER TABLE store_config\b/i.test(text) || /ALTER TABLE site_templates\b/i.test(text) || /DELETE FROM store_config\b/i.test(text) || /unq_store_config_store_key/i.test(text)) return [];

    if (/^SELECT .+ FROM schema_migrations\b/i.test(text)) {
      return JSON.parse(JSON.stringify(table('schema_migrations').sort((a, b) => a.version.localeCompare(b.version))));
    }

    if (/^INSERT INTO schema_migrations\b/i.test(text)) {
      const [version, name, executionTimeMs] = params;
      const rows = table('schema_migrations');
      if (!rows.some((r) => r.version === version)) {
        rows.push({
          id: rows.length + 1,
          version,
          name,
          executed_at: new Date().toISOString(),
          execution_time_ms: Number(executionTimeMs || 1)
        });
      }
      return [];
    }

    if (/^UPDATE schema_migrations_lock\b/i.test(text)) {
      const lockRow = table('schema_migrations_lock')[0];
      if (text.includes('SET locked = TRUE')) {
        const [lockHolderId, expiresAtIso] = params;
        const expired = lockRow.expires_at && new Date(lockRow.expires_at).getTime() < Date.now();
        if (!lockRow.locked || expired) {
          lockRow.locked = true;
          lockRow.locked_by = lockHolderId;
          lockRow.locked_at = new Date().toISOString();
          lockRow.expires_at = expiresAtIso;
          return [{ locked: true }];
        }
        return [];
      }
      if (text.includes('SET locked = FALSE')) {
        const [lockHolderId] = params;
        if (lockRow.locked_by === lockHolderId) {
          lockRow.locked = false;
          lockRow.locked_by = null;
          lockRow.expires_at = null;
        }
        return [];
      }
    }

    // Migration 039 DDL + backfill simulation
    if (/ALTER TABLE tenants ADD COLUMN IF NOT EXISTS (\w+)/i.test(text)) {
      const m = text.match(/ALTER TABLE tenants ADD COLUMN IF NOT EXISTS (\w+)/i);
      if (m) {
        currentTenantCols().add(m[1].toLowerCase());
        if (m[1].toLowerCase() === 'config_version') {
          for (const t of table('tenants')) {
            if (t.config_version === undefined) t.config_version = 1;
          }
        }
      }
      return [];
    }

    if (/ALTER TABLE tenants ALTER COLUMN/i.test(text)) {
      return [];
    }

    if (/ALTER TABLE tenants DROP CONSTRAINT/i.test(text)) {
      return [];
    }

    if (/ALTER TABLE tenants ADD CONSTRAINT/i.test(text)) {
      if (remainingTransientFailures > 0) {
        remainingTransientFailures--;
        throw new Error('42501: Simulated transient DDL failure during constraint creation in Migration 039');
      }
      if (migration039FailureMode === 'constraint') {
        throw new Error('23514: Simulated check constraint failure in Migration 039');
      }
      return [];
    }

    if (/CREATE TABLE IF NOT EXISTS store_config_revisions\b/i.test(text)) {
      if (txPending) txPending.revExists = true;
      else storeConfigRevisionsExists = true;
      return [];
    }

    if (/CREATE INDEX IF NOT EXISTS idx_store_config_revisions_/i.test(text)) {
      return [];
    }

    // Migration 039 orphan check query
    if (/FROM store_config sc LEFT JOIN tenants t/i.test(text)) {
      const tenantsList = table('tenants');
      const orphans = table('store_config').filter((sc) => {
        const canonical = resolveCanonicalTenantForMigration(sc.tenant_id);
        return !tenantsList.some((t) => t.id === canonical || t.system_uid === String(sc.tenant_id || '').trim());
      });
      return JSON.parse(JSON.stringify(orphans.slice(0, 5)));
    }

    // Migration 039 multi-row baseline backfill CTE
    if (/WITH existing_max AS/i.test(text) && /INSERT INTO store_config_revisions/i.test(text)) {
      if (remainingTransientFailures > 0) {
        remainingTransientFailures--;
        throw new Error('40001: Simulated transient SQL failure during Migration 039 baseline CTE');
      }
      if (migration039FailureMode === 'baseline_cte') {
        throw new Error('23505: Simulated failure inside Migration 039 baseline revision insert');
      }

      const tenantsList = table('tenants');
      const revisions = table('store_config_revisions');
      const maxVerByTenant = new Map<string, number>();
      for (const r of revisions) {
        maxVerByTenant.set(r.tenant_id, Math.max(maxVerByTenant.get(r.tenant_id) || 0, Number(r.revision_version || 0)));
      }

      const normalized: Array<{ config: any; tenant: any; resolvedTenantId: string; revId: string }> = [];
      for (const sc of table('store_config')) {
        const canonical = resolveCanonicalTenantForMigration(sc.tenant_id);
        const tenant = tenantsList.find(
          (t) => t.id === canonical || t.system_uid === String(sc.tenant_id || '').trim()
        );
        if (!tenant) {
          throw new Error(`23503: fk violation: no tenant matches store_config '${sc.id}'`);
        }
        const revId = `CFGREV-MIG-${md5Upper12(`${tenant.id}:${sc.store_key}:${sc.id}:baseline`)}`;
        const alreadyRecorded = revisions.some(
          (r) => r.tenant_id === tenant.id && (r.store_key === sc.store_key || r.id === revId)
        );
        if (!alreadyRecorded) {
          normalized.push({ config: sc, tenant, resolvedTenantId: tenant.id, revId });
        }
      }

      // Partition by resolvedTenantId & deterministic sort order matching SQL CTE
      const grouped = new Map<string, typeof normalized>();
      for (const item of normalized) {
        const arr = grouped.get(item.resolvedTenantId) || [];
        arr.push(item);
        grouped.set(item.resolvedTenantId, arr);
      }

      for (const [tid, items] of grouped.entries()) {
        items.sort((a, b) => {
          const priority = (storeKey: string) =>
            storeKey === tid ? 0 : storeKey === 'default' ? 1 : 2;
          const pDiff = priority(a.config.store_key) - priority(b.config.store_key);
          if (pDiff !== 0) return pDiff;
          const aTime = a.config.updated_at ? new Date(a.config.updated_at).getTime() : 0;
          const bTime = b.config.updated_at ? new Date(b.config.updated_at).getTime() : 0;
          if (aTime !== bTime) return bTime - aTime;
          if (a.config.store_key !== b.config.store_key) {
            return String(a.config.store_key).localeCompare(String(b.config.store_key));
          }
          return String(a.config.id).localeCompare(String(b.config.id));
        });

        const priorMax = maxVerByTenant.get(tid) || 0;
        items.forEach((item, idx) => {
          const nextVer = priorMax + idx + 1;
          // Enforce PK and UNIQUE (tenant_id, revision_version) strictly
          if (revisions.some((r) => r.id === item.revId)) {
            throw new Error(`23505: duplicate key value violates unique constraint "store_config_revisions_pkey" (id=${item.revId})`);
          }
          if (revisions.some((r) => r.tenant_id === tid && Number(r.revision_version) === nextVer)) {
            throw new Error(`23505: duplicate key value violates unique constraint "uq_store_config_revisions_tenant_ver" (${tid}, ${nextVer})`);
          }
          revisions.push({
            id: item.revId,
            tenant_id: tid,
            store_key: item.config.store_key,
            revision_version: nextVer,
            previous_data: {},
            new_data: JSON.parse(JSON.stringify(item.config.data)),
            changed_fields: ['initial_baseline', `store_key:${item.config.store_key}`],
            actor_id: 'MIGRATION_039',
            actor_email: null,
            actor_role: 'System',
            operation_mode: 'SYSTEM_UPDATE',
            change_reason:
              idx === 0 && priorMax === 0
                ? `Baseline configuration snapshot preserved by Migration 039 (store_key=${item.config.store_key})`
                : `Additional baseline store_config snapshot preserved by Migration 039 (store_key=${item.config.store_key})`,
            onboarding_status_snapshot: String(item.tenant.onboarding_status || '').trim() || 'PROVISIONED',
            confirmed_overwrite: false,
            created_at: new Date().toISOString()
          });
        });
      }
      return [];
    }

    // Tenants SELECT / INSERT / UPDATE / DELETE
    if (/^SELECT .+ FROM tenants\b/i.test(text)) {
      const rows = table('tenants');
      if (text.includes('WHERE t.id != $1') || text.includes('WHERE id != $1')) {
        return JSON.parse(JSON.stringify(rows.filter((t) => t.id !== params[0])));
      }
      return JSON.parse(JSON.stringify(rows.filter((t) => params.includes(t.id) || params.includes(t.system_uid)).slice(0, 1)));
    }

    if (/^INSERT INTO tenants\b/i.test(text)) {
      const tenants = table('tenants');
      if (params[0] === 'TNT-SYS-001' || text.includes("'Platform Operations Host'")) {
        if (!tenants.some((t) => t.id === 'TNT-SYS-001')) {
          tenants.push({
            id: 'TNT-SYS-001',
            system_uid: 'TNT-SYS-001',
            name: 'Platform Operations Host',
            plan_type: 'custom',
            status: 'active',
            lifecycle_status: 'ACTIVE',
            onboarding_status: 'COMPLETED',
            config_version: 1
          });
        }
        return [];
      }
      const [systemUid, id, name, planType, trialEndsAt, maxCouriers, maxProducts, allowedCouriers, allowedPaymentMethods, features] = params;
      if (tenants.some((t) => t.id === id)) return [];
      const row = {
        id,
        system_uid: systemUid,
        name,
        plan_type: planType,
        status: 'active',
        lifecycle_status: 'PROVISIONED',
        trial_ends_at: trialEndsAt,
        max_couriers: maxCouriers,
        max_products: maxProducts,
        allowed_couriers: typeof allowedCouriers === 'string' ? JSON.parse(allowedCouriers) : allowedCouriers,
        allowed_payment_methods: typeof allowedPaymentMethods === 'string' ? JSON.parse(allowedPaymentMethods) : allowedPaymentMethods,
        features: typeof features === 'string' ? JSON.parse(features) : features,
        onboarding_status: 'PENDING_SETUP',
        onboarding_completed_at: null,
        setup_template_version: null,
        config_version: 1
      };
      tenants.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    if (/^UPDATE tenants\b/i.test(text)) {
      const tenants = table('tenants');

      // Migration 039 lifecycle_status backfill
      if (text.includes('SET lifecycle_status = CASE') && text.includes('WHERE lifecycle_status IS NULL OR TRIM')) {
        for (const t of tenants) {
          const cur = t.lifecycle_status ? String(t.lifecycle_status).trim() : '';
          if (!cur) {
            const st = String(t.status || 'active').toLowerCase();
            const onb = String(t.onboarding_status || '').toUpperCase();
            const inv = t.onboarding_invitation_token ? String(t.onboarding_invitation_token).trim() : '';
            if (st === 'archived' || st === 'deleted') t.lifecycle_status = 'ARCHIVED';
            else if (st === 'suspended' || st === 'inactive' || st === 'disabled') t.lifecycle_status = 'SUSPENDED';
            else if (onb === 'COMPLETED') t.lifecycle_status = 'ACTIVE';
            else if (onb === 'IN_PROGRESS' || inv !== '') t.lifecycle_status = 'ONBOARDING';
            else t.lifecycle_status = 'PROVISIONED';
          }
        }
        return [];
      }

      if (text.includes('SET config_version = 1 WHERE config_version IS NULL')) {
        for (const t of tenants) {
          if (t.config_version === null || t.config_version === undefined || Number(t.config_version) < 1) {
            t.config_version = 1;
          }
        }
        return [];
      }

      if (text.includes('SET domain = COALESCE($2')) {
        const [id, domain, lifecycle, provisionedBy, invToken, invExp] = params;
        const target = tenants.find((t) => t.id === id);
        if (target) {
          if (domain) target.domain = domain;
          if (lifecycle) target.lifecycle_status = lifecycle;
          if (provisionedBy) target.provisioned_by = provisionedBy;
          if (invToken) target.onboarding_invitation_token = invToken;
          if (invExp) target.onboarding_invitation_expires_at = invExp;
        }
        return [];
      }
      if (text.includes('SET onboarding_invitation_token = $2')) {
        const [id, invToken, invExp, lifecycle] = params;
        const target = tenants.find((t) => t.id === id);
        if (target) {
          target.onboarding_invitation_token = invToken;
          target.onboarding_invitation_expires_at = invExp;
          target.lifecycle_status = lifecycle;
        }
        return [];
      }
      if (text.includes('SET lifecycle_status = $2, plan_type = $3')) {
        const [id, lifecycle, planType, maxC, maxP, allowedC, allowedPay, features, nextVer] = params;
        const target = tenants.find((t) => t.id === id);
        if (target) {
          target.lifecycle_status = lifecycle;
          target.plan_type = planType;
          target.max_couriers = maxC;
          target.max_products = maxP;
          target.allowed_couriers = typeof allowedC === 'string' ? JSON.parse(allowedC) : allowedC;
          target.allowed_payment_methods = typeof allowedPay === 'string' ? JSON.parse(allowedPay) : allowedPay;
          target.features = typeof features === 'string' ? JSON.parse(features) : features;
          target.config_version = Number(nextVer);
        }
        return [];
      }
      if (text.includes('SET lifecycle_status = $2, config_version = $3')) {
        const [id, lifecycle, nextVer] = params;
        const target = tenants.find((t) => t.id === id);
        if (target) {
          target.lifecycle_status = lifecycle;
          target.config_version = Number(nextVer);
        }
        return [];
      }
      if (text.includes('SET config_version = $2')) {
        const [id, nextVer] = params;
        const target = tenants.find((t) => t.id === id);
        if (target) target.config_version = Number(nextVer);
        return [];
      }
      return [];
    }

    if (/^DELETE FROM tenants WHERE id = \$1/i.test(text)) {
      db.tenants = db.tenants.filter((t) => t.id !== params[0]);
      return [];
    }

    // Users
    if (/^SELECT is_active FROM users\b/i.test(text)) {
      const u = table('users').find((r) => r.id === params[0]);
      return u ? [{ is_active: u.is_active !== false }] : [];
    }

    if (/^SELECT .+ FROM users\b/i.test(text)) {
      const key = String(params[0] || '').toLowerCase().trim();
      const rows = table('users').filter((u) => String(u.email || '').toLowerCase().trim() === key || u.id === params[0]);
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO users\b/i.test(text)) {
      const [id, tenantId, email, name, passwordHash, mustChangePassword, expiresAt] = params;
      const users = table('users');
      const normEmail = String(email).toLowerCase().trim();
      if (users.some((u) => String(u.email).toLowerCase().trim() === normEmail)) return [];
      const row = {
        id,
        tenant_id: tenantId,
        email: normEmail,
        name,
        role: 'MerchantAdmin',
        password_hash: passwordHash,
        must_change_password: Boolean(mustChangePassword),
        password_expires_at: expiresAt instanceof Date ? expiresAt.toISOString() : expiresAt,
        is_active: true
      };
      users.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    if (/^DELETE FROM users WHERE id = \$1/i.test(text)) {
      db.users = db.users.filter((u) => u.id !== params[0]);
      return [];
    }

    if (/^INSERT INTO user_password_history\b/i.test(text)) {
      return [];
    }

    // store_config & store_config_revisions
    if (/^SELECT COALESCE\(MAX\(revision_version\), 0\) AS max_ver FROM store_config_revisions\b/i.test(text)) {
      const matching = table('store_config_revisions').filter((r) => r.tenant_id === params[0]);
      const maxVer = matching.reduce((max, r) => Math.max(max, Number(r.revision_version || 0)), 0);
      return [{ max_ver: maxVer }];
    }

    if (/^INSERT INTO store_config_revisions\b/i.test(text)) {
      const revisions = table('store_config_revisions');
      const row = {
        id: params[0],
        tenant_id: params[1],
        store_key: params[2],
        revision_version: Number(params[3]),
        previous_data: typeof params[4] === 'string' ? JSON.parse(params[4]) : params[4],
        new_data: typeof params[5] === 'string' ? JSON.parse(params[5]) : params[5],
        changed_fields: typeof params[6] === 'string' ? JSON.parse(params[6]) : params[6],
        actor_id: params[7],
        actor_email: params[8],
        actor_role: 'SuperAdmin',
        operation_mode: 'SUPERADMIN_MAINTENANCE',
        change_reason: params[9],
        onboarding_status_snapshot: params[10],
        confirmed_overwrite: true,
        created_at: new Date().toISOString()
      };
      revisions.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    if (/^SELECT .+ FROM store_config\b/i.test(text)) {
      const configs = table('store_config');
      if (text.includes("WHERE store_key = $1 OR (tenant_id = $2 AND store_key != 'default')")) {
        const [storeKey, tenantId] = params;
        const rows = configs
          .filter((c) => c.store_key === storeKey || (c.tenant_id === tenantId && c.store_key !== 'default'))
          .sort((a, b) => (a.store_key === storeKey ? 0 : 1) - (b.store_key === storeKey ? 0 : 1));
        return JSON.parse(JSON.stringify(rows.slice(0, 1)));
      }
      if (params.length > 0) {
        return JSON.parse(JSON.stringify(configs.filter((c) => params.includes(c.store_key) || params.includes(c.tenant_id) || params.includes(c.id))));
      }
      return JSON.parse(JSON.stringify(configs));
    }

    if (/^INSERT INTO store_config\b/i.test(text)) {
      const [id, storeKey, tenantId, dataJson] = params;
      const configs = table('store_config');
      const parsed = typeof dataJson === 'string' ? JSON.parse(dataJson) : dataJson;
      const existing = configs.find((c) => c.store_key === storeKey);
      if (existing) {
        existing.tenant_id = tenantId;
        existing.data = parsed;
      } else {
        configs.push({ id, store_key: storeKey, tenant_id: tenantId, data: parsed, updated_at: new Date().toISOString() });
      }
      return [];
    }

    if (/^SELECT .+ FROM industry_seed_templates\b/i.test(text)) {
      return JSON.parse(JSON.stringify(table('industry_seed_templates')));
    }

    // Strictly validate real audit_logs PostgreSQL schema constraints
    if (/^INSERT INTO audit_logs\b/i.test(text)) {
      if (failAuditFlag) {
        throw new Error('SIMULATED_AUDIT_INSERT_FAILURE: Forced PostgreSQL audit write error');
      }
      const colMatch = text.match(/INSERT INTO audit_logs\s*\(([^)]+)\)/i);
      const valuesMatch = text.match(/VALUES\s*\(([\s\S]*?)\)\s*;?\s*$/i);
      const cols = colMatch ? colMatch[1].split(',').map((c) => c.trim().toLowerCase()) : [];
      for (const col of cols) {
        if (!VALID_AUDIT_COLS.has(col)) {
          throw new Error(`42703: column "${col}" of relation "audit_logs" does not exist`);
        }
      }
      const valsRaw = valuesMatch ? valuesMatch[1].split(',').map((v) => v.trim()) : [];
      const resolveVal = (colName: string) => {
        const idx = cols.indexOf(colName);
        if (idx < 0 || valsRaw[idx] === undefined) return undefined;
        const tok = valsRaw[idx];
        const pMatch = tok.match(/^\$(\d+)/);
        if (pMatch) return params[Number(pMatch[1]) - 1];
        const strMatch = tok.match(/^'([^']*)'$/);
        if (strMatch) return strMatch[1];
        if (/^NULL$/i.test(tok)) return null;
        if (/^CURRENT_TIMESTAMP$/i.test(tok) || /^NOW\(\)$/i.test(tok)) return new Date().toISOString();
        return tok;
      };

      const username = resolveVal('username');
      if (username === undefined || username === null || String(username).trim() === '') {
        throw new Error('23502: null value in column "username" of relation "audit_logs" violates not-null constraint');
      }
      const userId = resolveVal('user_id') ?? null;
      if (userId !== null && !table('users').some((u) => u.id === userId)) {
        throw new Error('23503: insert or update on table "audit_logs" violates foreign key constraint "fk_audit_logs_user"');
      }
      const tenantIdVal = resolveVal('tenant_id');
      if (tenantIdVal && tenantIdVal !== 'TNT-SYS-001' && !table('tenants').some((t) => t.id === tenantIdVal)) {
        throw new Error('23503: insert or update on table "audit_logs" violates foreign key constraint "fk_audit_logs_tenant"');
      }

      const row = {
        id: resolveVal('id'),
        user_id: userId,
        username: String(username),
        action: resolveVal('action'),
        details: resolveVal('details') ?? null,
        entity_type: resolveVal('entity_type') ?? null,
        entity_id: resolveVal('entity_id') ?? null,
        user_email: resolveVal('user_email') ?? null,
        user_role: resolveVal('user_role') ?? null,
        ip_address: resolveVal('ip_address') ?? null,
        tenant_id: tenantIdVal ?? null,
        created_at: new Date().toISOString(),
        timestamp: new Date().toISOString()
      };
      table('audit_logs').unshift(row);
      return [JSON.parse(JSON.stringify(row))];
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
      let txPending: {
        tables: Record<string, any[]>;
        tenantCols: Set<string>;
        revExists: boolean;
      } | null = null;
      let clientHeldLock = false;

      return {
        query: async (sqlText: string, params: any[] = []) => {
          const trimmed = sqlText.trim();
          const upper = trimmed.toUpperCase();
          if (upper.startsWith('SELECT PG_TRY_ADVISORY_LOCK')) {
            executedSqlHistory.push(trimmed);
            const lockId = Number(params[0]);
            if (heldAdvisoryLockId === null || heldAdvisoryLockId === lockId) {
              heldAdvisoryLockId = lockId;
              clientHeldLock = true;
              return { rows: [{ locked: true }] };
            }
            return { rows: [{ locked: false }] };
          }
          if (upper.startsWith('SELECT PG_ADVISORY_UNLOCK')) {
            executedSqlHistory.push(trimmed);
            if (clientHeldLock && heldAdvisoryLockId === Number(params[0])) {
              heldAdvisoryLockId = null;
              clientHeldLock = false;
            }
            return { rows: [{ pg_advisory_unlock: true }] };
          }
          if (upper === 'BEGIN') {
            inTx = true;
            txDepth++;
            txPending = {
              tables: {},
              tenantCols: new Set(tenantColumns),
              revExists: storeConfigRevisionsExists
            };
            return { rows: [] };
          }
          if (upper === 'COMMIT') {
            if (txPending) {
              for (const [tbl, rows] of Object.entries(txPending.tables)) {
                db[tbl] = rows;
              }
              tenantColumns.clear();
              for (const c of txPending.tenantCols) tenantColumns.add(c);
              storeConfigRevisionsExists = txPending.revExists;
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
          const rows = await executeSql(trimmed, params, inTx ? txPending : null);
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
    executedSqlHistory,
    getHeldAdvisoryLockId: () => heldAdvisoryLockId,
    getTxCount: () => txDepth,
    setFailOnAudit: (v: boolean) => { failAuditFlag = v; },
    setHasTenantsTable: (v: boolean) => { hasTenantsTable = v; },
    setMigration039Failure: (v: 'constraint' | 'baseline_cte' | null) => { migration039FailureMode = v; },
    setTransientFailures: (n: number) => { remainingTransientFailures = n; }
  };
}

export async function runStep06aCorrectionSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  const prevSql = getNeonSql();
  const prevPool = getDbPool();
  const prevUseNeon = isUseNeon();
  const prevCached = getCachedDb();
  const prevNodeEnv = process.env.NODE_ENV;
  const prevAppEnv = process.env.APP_ENV;
  const prevCfPages = process.env.CF_PAGES;
  const prevAllowMig = process.env.ALLOW_STARTUP_MIGRATIONS;
  const prevNeonUrl = process.env.NEON_DATABASE_URL;
  const prevDbUrl = process.env.DATABASE_URL;

  try {
    // 1. Audit-log inserts match real PostgreSQL schema contract (zero target_type/target_id, NOT NULL username)
    await test('STEP 06A-1: Audit log writes across provisioning, central lifecycle, maintenance & migration service match real audit_logs schema', async () => {
      const saHash = await IAMService.hashPassword('SuperAdmin!2026');
      const harness = createStep06aMockDatabase({
        tenants: [
          {
            id: 'TNT-MAINT-1',
            system_uid: 'TNT-MAINT-1',
            name: 'Existing Vendor',
            plan_type: 'pro',
            status: 'active',
            lifecycle_status: 'ACTIVE',
            onboarding_status: 'COMPLETED',
            config_version: 1
          }
        ],
        users: [
          { id: 'USR-SA-06A', tenant_id: 'TNT-SYS-001', email: 'sa@omnistore.lk', name: 'Super Admin', role: 'SuperAdmin', password_hash: saHash, is_active: true }
        ],
        store_config: [
          {
            id: 'STRCF-M1',
            store_key: 'TNT-MAINT-1',
            tenant_id: 'TNT-MAINT-1',
            data: {
              title: { en: 'Existing Vendor' },
              storeName: 'Existing Vendor',
              businessName: 'Existing Vendor Holdings',
              contactEmail: 'hello@vendor.lk',
              supportEmail: 'support@vendor.lk',
              industry: 'spices_condiments',
              paymentMethod: 'cod',
              onboardingStatus: 'COMPLETED'
            }
          }
        ]
      });

      setNeonSql(harness.neonSql);
      setDbPool(harness.pool);
      setUseNeon(true);
      setCachedDb(null);
      setMemoryCachedDb(null);

      // 1A. Provisioning via SuperAdmin actor
      const provRes = await provisionNewVendorInstallation({
        tenantId: 'TNT-NEW-06A',
        storeName: 'New Spice Co',
        domain: 'newspice.lk',
        planType: 'basic',
        issueInvitation: true,
        actorId: 'USR-SA-06A',
        actorEmail: 'sa@omnistore.lk',
        actorRole: 'SuperAdmin',
        merchantAdmin: {
          email: 'owner@newspice.lk',
          name: 'Owner',
          initialPassword: 'StrongTempPass!2026'
        }
      });
      assert.strictEqual(provRes.success, true);

      const provAudit = harness.db.audit_logs.find((a) => a.action === 'NEW_VENDOR_PROVISIONED');
      assert.ok(provAudit);
      assert.strictEqual(provAudit.user_id, 'USR-SA-06A');
      assert.strictEqual(provAudit.username, 'Super Admin');
      assert.strictEqual(provAudit.user_email, 'sa@omnistore.lk');
      assert.strictEqual(provAudit.user_role, 'SuperAdmin');
      assert.strictEqual(provAudit.entity_type, 'tenant');
      assert.strictEqual(provAudit.entity_id, 'TNT-NEW-06A');
      assert.strictEqual(provAudit.tenant_id, 'TNT-NEW-06A');

      // 1B. Central router: invitation & lifecycle update
      const app = createApp();
      const saToken = await EdgeAuthService.generateToken({
        id: 'USR-SA-06A',
        email: 'sa@omnistore.lk',
        role: 'SuperAdmin',
        tenantId: 'TNT-SYS-001'
      });

      const invRes = await app.request('/api/v1/central/vendors/TNT-NEW-06A/invitation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
        body: JSON.stringify({ ttlDays: 7 })
      });
      assert.strictEqual(invRes.status, 200);
      const invAudit = harness.db.audit_logs.find((a) => a.action === 'VENDOR_ONBOARDING_INVITATION_ISSUED');
      assert.ok(invAudit);
      assert.strictEqual(invAudit.user_id, 'USR-SA-06A');
      assert.strictEqual(invAudit.entity_type, 'tenant');
      assert.strictEqual(invAudit.entity_id, 'TNT-NEW-06A');

      const lcRes = await app.request('/api/v1/central/vendors/TNT-MAINT-1/lifecycle', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
        body: JSON.stringify({ lifecycleStatus: 'SUSPENDED', planType: 'enterprise' })
      });
      assert.strictEqual(lcRes.status, 200);
      const lcAudit = harness.db.audit_logs.find((a) => a.action === 'CENTRAL_VENDOR_LIFECYCLE_UPDATED');
      assert.ok(lcAudit);
      assert.strictEqual(lcAudit.user_id, 'USR-SA-06A');
      assert.strictEqual(lcAudit.entity_type, 'tenant');
      assert.strictEqual(lcAudit.entity_id, 'TNT-MAINT-1');

      // 1C. SuperAdmin maintenance overwrite
      const maintRes = await InitialStoreSetupService.executeSuperAdminMaintenance({
        tenantId: 'TNT-MAINT-1',
        draftData: {
          businessProfile: {
            businessName: 'Existing Vendor Holdings Updated',
            displayName: 'Existing Vendor',
            contactEmail: 'hello@vendor.lk',
            contactPhone: '+94112223344',
            address: '10 Galle Rd',
            city: 'Colombo',
            country: 'Sri Lanka'
          },
          industrySelection: { industryId: 'spices_condiments' },
          storeSettings: { storeName: 'Existing Vendor Live', defaultCurrency: 'LKR', defaultLanguage: 'en', supportEmail: 'support@vendor.lk' },
          catalogReview: { confirmedReview: true },
          paymentSetup: { paymentMethod: 'cod', paymentConfig: { acceptCod: true } }
        },
        actorId: 'USR-SA-06A',
        actorEmail: 'sa@omnistore.lk',
        actorRole: 'SuperAdmin',
        confirmOverwrite: true,
        reason: 'Verified maintenance hotline and business update',
        expectedConfigVersion: 2
      });
      assert.strictEqual(maintRes.revisionVersion, 3);
      const maintAudit = harness.db.audit_logs.find((a) => a.action === 'SUPERADMIN_VENDOR_CONFIG_OVERWRITE');
      assert.ok(maintAudit);
      assert.strictEqual(maintAudit.user_id, 'USR-SA-06A');
      assert.strictEqual(maintAudit.entity_type, 'tenant_configuration');
      assert.strictEqual(maintAudit.entity_id, 'TNT-MAINT-1');

      // 1D. DatabaseMigrationService.logAudit uses valid schema columns too
      await DatabaseMigrationService.logAudit({
        migrationJobId: 'MIG-JOB-001',
        initiatorUserId: 'USR-SA-06A',
        initiatorEmail: 'sa@omnistore.lk',
        step: 'MIGRATION_STATUS_CHECK'
      });
      const migAudit = harness.db.audit_logs.find((a) => a.action === 'MIGRATION_STATUS_CHECK');
      assert.ok(migAudit);
      assert.strictEqual(migAudit.entity_type, 'database_migration');
      assert.strictEqual(migAudit.username, 'sa@omnistore.lk');
      assert.strictEqual(migAudit.tenant_id, 'TNT-SYS-001');

      // Confirm ZERO SQL statements anywhere used target_type or target_id
      const badAuditSql = harness.executedSqlHistory.filter((s) => /INSERT INTO audit_logs/i.test(s) && /\btarget_(type|id)\b/i.test(s));
      assert.strictEqual(badAuditSql.length, 0, 'No INSERT INTO audit_logs may reference non-existent target_type/target_id');
    });

    // 2. Valid & invalid actor/user FK references
    await test('STEP 06A-2: Valid actors resolve against users table; system actors use user_id=NULL; invalid actors fail closed', async () => {
      const harness = createStep06aMockDatabase({
        tenants: [{ id: 'TNT-FK-01', system_uid: 'TNT-FK-01', name: 'FK Tenant', status: 'active', onboarding_status: 'PENDING_SETUP' }],
        users: [{ id: 'USR-REAL-01', tenant_id: 'TNT-SYS-001', email: 'real@omnistore.lk', name: 'Real Operator', role: 'SuperAdmin', is_active: true }]
      });

      // 2A. Recognized system automation actors map cleanly to user_id = NULL + username NOT NULL
      const sysRecorded = await recordTransactionalAuditLog(harness.neonSql.query, {
        actorId: 'CLI_PROVISION',
        action: 'SYSTEM_TEST',
        entityType: 'tenant',
        entityId: 'TNT-FK-01',
        tenantId: 'TNT-FK-01',
        details: 'CLI execution'
      });
      assert.strictEqual(sysRecorded.userId, null);
      assert.strictEqual(sysRecorded.username, 'CLI_PROVISION');
      assert.strictEqual(sysRecorded.userRole, 'System');

      // 2B. Email-only lookup resolves valid users.id FK
      const emailRecorded = await recordTransactionalAuditLog(harness.neonSql.query, {
        actorId: 'SuperAdmin',
        actorEmail: 'real@omnistore.lk',
        actorRole: 'SuperAdmin',
        action: 'EMAIL_LOOKUP_TEST',
        entityType: 'tenant',
        entityId: 'TNT-FK-01',
        tenantId: 'TNT-FK-01'
      });
      assert.strictEqual(emailRecorded.userId, 'USR-REAL-01');
      assert.strictEqual(emailRecorded.username, 'Real Operator');

      // 2C. Forged/nonexistent actor fails closed BEFORE insert and never fabricates user_id
      const countBefore = harness.db.audit_logs.length;
      await assert.rejects(
        () =>
          recordTransactionalAuditLog(harness.neonSql.query, {
            actorId: 'USR-FAKE-9999',
            action: 'SHOULD_FAIL',
            entityType: 'tenant',
            entityId: 'TNT-FK-01',
            tenantId: 'TNT-FK-01'
          }),
        (err: any) => err?.code === 'INVALID_AUDIT_ACTOR' || String(err?.message).includes('INVALID_AUDIT_ACTOR')
      );
      assert.strictEqual(harness.db.audit_logs.length, countBefore);
    });

    // 3. Atomic rollback on failed audit write during provisioning (pooled TX & stateless HTTP compensating cleanup) and SuperAdmin maintenance
    await test('STEP 06A-3: Failed audit write rolls back vendor provisioning (pooled & HTTP) and SuperAdmin maintenance completely', async () => {
      const saHash = await IAMService.hashPassword('SuperAdmin!2026');
      const harness = createStep06aMockDatabase({
        tenants: [
          {
            id: 'TNT-RB-01',
            system_uid: 'TNT-RB-01',
            name: 'Rollback Vendor',
            plan_type: 'pro',
            status: 'active',
            lifecycle_status: 'ACTIVE',
            onboarding_status: 'COMPLETED',
            config_version: 1
          }
        ],
        users: [
          { id: 'USR-SA-RB', tenant_id: 'TNT-SYS-001', email: 'sarb@omnistore.lk', name: 'SA Rollback', role: 'SuperAdmin', password_hash: saHash, is_active: true }
        ],
        store_config: [
          {
            id: 'STRCF-RB1',
            store_key: 'TNT-RB-01',
            tenant_id: 'TNT-RB-01',
            data: { storeName: 'Original Name', businessName: 'Orig Biz', contactEmail: 'a@b.lk', supportEmail: 's@b.lk', industry: 'spices_condiments', paymentMethod: 'cod', onboardingStatus: 'COMPLETED' }
          }
        ]
      });

      setNeonSql(harness.neonSql);
      setDbPool(harness.pool);
      setUseNeon(true);
      setCachedDb(null);
      setMemoryCachedDb(null);

      // 3A. Pooled provisioning fails closed and rolls back when audit_logs insert fails (no orphan tenant or admin user)
      harness.setFailOnAudit(true);
      const poolFailRes = await provisionNewVendorInstallation(
        {
          tenantId: 'TNT-PARTIAL-POOL',
          storeName: 'Partial Pool Store',
          actorId: 'USR-SA-RB',
          merchantAdmin: { email: 'pool@fail.lk', initialPassword: 'StrongTempPass!2026' }
        },
        harness.neonSql,
        harness.pool
      );
      assert.strictEqual(poolFailRes.success, false);
      assert.ok(/SIMULATED_AUDIT_INSERT_FAILURE/.test(String(poolFailRes.error || '')));
      assert.strictEqual(harness.db.tenants.some((t) => t.id === 'TNT-PARTIAL-POOL'), false);
      assert.strictEqual(harness.db.users.some((u) => u.email === 'pool@fail.lk'), false);

      // 3B. Stateless HTTP provisioning (pool = null) triggers compensating cleanup when audit_logs insert fails
      setDbPool(null as any);
      const httpFailRes = await provisionNewVendorInstallation(
        {
          tenantId: 'TNT-PARTIAL-HTTP',
          storeName: 'Partial Http Store',
          actorId: 'USR-SA-RB',
          merchantAdmin: { email: 'http@fail.lk', initialPassword: 'StrongTempPass!2026' }
        },
        harness.neonSql,
        null
      );
      assert.strictEqual(httpFailRes.success, false);
      assert.ok(/SIMULATED_AUDIT_INSERT_FAILURE/.test(String(httpFailRes.error || '')));
      assert.strictEqual(harness.db.tenants.some((t) => t.id === 'TNT-PARTIAL-HTTP'), false, 'Compensating cleanup must remove orphaned tenant in HTTP mode');
      assert.strictEqual(harness.db.users.some((u) => u.email === 'http@fail.lk'), false, 'Compensating cleanup must remove orphaned user in HTTP mode');

      // 3C. SuperAdmin maintenance atomic rollback on audit failure
      setDbPool(harness.pool);
      await assert.rejects(
        () =>
          InitialStoreSetupService.executeSuperAdminMaintenance({
            tenantId: 'TNT-RB-01',
            draftData: {
              businessProfile: { businessName: 'Mutated', displayName: 'Mutated', contactEmail: 'a@b.lk', contactPhone: '0771112222', address: 'X', city: 'Colombo', country: 'LK' },
              industrySelection: { industryId: 'spices_condiments' },
              storeSettings: { storeName: 'MUTATED_SHOULD_ROLLBACK', defaultCurrency: 'LKR', defaultLanguage: 'en', supportEmail: 's@b.lk' },
              catalogReview: { confirmedReview: true },
              paymentSetup: { paymentMethod: 'cod', paymentConfig: { acceptCod: true } }
            },
            actorId: 'USR-SA-RB',
            actorEmail: 'sarb@omnistore.lk',
            actorRole: 'SuperAdmin',
            confirmOverwrite: true,
            reason: 'Rollback test reason',
            expectedConfigVersion: 1
          }),
        /SIMULATED_AUDIT_INSERT_FAILURE/
      );
      harness.setFailOnAudit(false);
      assert.strictEqual(harness.db.store_config[0].data.storeName, 'Original Name');
      assert.strictEqual(harness.db.tenants[0].config_version, 1);
      assert.strictEqual(harness.db.store_config_revisions.length, 0);

      // 3D. Unknown actorId on provisioning also rolls back / fails closed
      const badActorRes = await provisionNewVendorInstallation(
        {
          tenantId: 'TNT-BAD-ACTOR',
          storeName: 'Bad Actor Store',
          actorId: 'USR-GHOST-404',
          merchantAdmin: { email: 'ghost@fail.lk', initialPassword: 'StrongTempPass!2026' }
        },
        harness.neonSql,
        harness.pool
      );
      assert.strictEqual(badActorRes.success, false);
      assert.ok(/INVALID_AUDIT_ACTOR/.test(String(badActorRes.error || '')));
      assert.strictEqual(harness.db.tenants.some((t) => t.id === 'TNT-BAD-ACTOR'), false);
    });

    // 4 & 5. Migration 039 fail-safe execution (no '039' recorded on failure) & safe retry after failure
    await test('STEP 06A-4 & 06A-5: Migration 039 propagates failures, never records 039 on error, releases locks, and safely retries', async () => {
      const pre039Applied = MIGRATIONS.filter((m) => m.version !== '039').map((m, i) => ({
        id: i + 1,
        version: m.version,
        name: m.name,
        executed_at: new Date().toISOString(),
        execution_time_ms: 2
      }));

      // 4A. Missing 'tenants' table fails loudly and does NOT record '039'
      const missingTenantsHarness = createStep06aMockDatabase({
        hasTenantsTable: false,
        schema_migrations: pre039Applied
      });
      await assert.rejects(
        () => runMigrations(missingTenantsHarness.neonSql, { pool: missingTenantsHarness.pool }),
        /MIGRATION_039_PRECONDITION_FAILED/
      );
      assert.strictEqual(
        missingTenantsHarness.db.schema_migrations.some((m) => m.version === '039'),
        false,
        'Failed 039 MUST NEVER be recorded in schema_migrations'
      );
      assert.strictEqual(missingTenantsHarness.db.schema_migrations_lock[0].locked, false, 'Table lock must be released after failure');
      assert.strictEqual(missingTenantsHarness.getHeldAdvisoryLockId(), null, 'Session advisory lock must be released after failure');

      // 4B. Mid-migration DDL/DML failure inside pooled transaction rolls back 039 & propagates, then retry succeeds cleanly
      const retryHarness = createStep06aMockDatabase(
        {
          schema_migrations: pre039Applied,
          tenants: [
            { id: 'TNT-DEF-001', system_uid: 'TNT-DEF-001', name: 'Primary Store', status: 'active', onboarding_status: 'COMPLETED' }
          ],
          store_config: [
            { id: 'CFG-1', store_key: 'default', tenant_id: 'TNT-DEF-001', data: { storeName: 'Primary Store' } }
          ]
        },
        { failTimesBeforeSuccess: 1 }
      );

      await assert.rejects(
        () => runMigrations(retryHarness.neonSql, { pool: retryHarness.pool }),
        /Simulated transient/
      );
      assert.strictEqual(retryHarness.db.schema_migrations.some((m) => m.version === '039'), false);
      assert.strictEqual(retryHarness.db.store_config_revisions.length, 0, 'Pooled ROLLBACK must leave 0 baseline rows after failed 039');
      assert.strictEqual(retryHarness.db.schema_migrations_lock[0].locked, false);
      assert.strictEqual(retryHarness.getHeldAdvisoryLockId(), null);

      // Safe retry succeeds
      const retryResult = await runMigrations(retryHarness.neonSql, { pool: retryHarness.pool });
      assert.strictEqual(retryResult.applied, 1);
      assert.strictEqual(retryResult.currentVersion, '039');
      assert.strictEqual(retryHarness.db.schema_migrations.filter((m) => m.version === '039').length, 1);
      assert.strictEqual(retryHarness.db.store_config_revisions.length, 1);
      assert.strictEqual(retryHarness.db.tenants[0].lifecycle_status, 'ACTIVE');
      assert.ok(retryHarness.getTxCount() >= 1, 'Transactional Pool mode must use BEGIN/COMMIT');
      assert.ok(
        retryHarness.executedSqlHistory.some((s) => /pg_try_advisory_lock/i.test(s)),
        'Pool mode must use session pg_try_advisory_lock'
      );

      // 4C. Orphan store_config row fails loudly instead of silently skipping
      const orphanHarness = createStep06aMockDatabase({
        schema_migrations: pre039Applied,
        tenants: [{ id: 'TNT-DEF-001', system_uid: 'TNT-DEF-001', name: 'Primary', status: 'active', onboarding_status: 'COMPLETED' }],
        store_config: [{ id: 'CFG-ORPHAN', store_key: 'TNT-GHOST-999', tenant_id: 'TNT-GHOST-999', data: { storeName: 'Orphan' } }]
      });
      await assert.rejects(
        () => runMigrations(orphanHarness.neonSql, { pool: orphanHarness.pool }),
        /MIGRATION_039_ORPHAN_STORE_CONFIG/
      );
      assert.strictEqual(orphanHarness.db.schema_migrations.some((m) => m.version === '039'), false);
    });

    // 6 & 7 & 8. Multiple store_config rows per tenant, baseline idempotency, and lifecycle backfill preservation
    await test('STEP 06A-6, 06A-7, 06A-8: Multi-config baseline revisions preserve every row uniquely & idempotently, and backfill preserves lifecycle/onboarding states', async () => {
      const pre039Applied = MIGRATIONS.filter((m) => m.version !== '039').map((m, i) => ({
        id: i + 1,
        version: m.version,
        name: m.name,
        executed_at: new Date().toISOString(),
        execution_time_ms: 2
      }));

      const completedAt = '2026-01-10T08:30:00.000Z';
      const multiHarness = createStep06aMockDatabase({
        schema_migrations: pre039Applied,
        tenants: [
          {
            id: 'TNT-DEF-001',
            system_uid: 'TNT-DEF-001',
            name: 'Default Dual Config',
            status: 'active',
            onboarding_status: 'COMPLETED',
            onboarding_completed_at: completedAt,
            setup_template_version: '2.1.0'
          },
          {
            id: 'TNT-MULTI-1',
            system_uid: 'TNT-MULTI-1',
            name: 'Three Config Store',
            status: 'active',
            onboarding_status: 'IN_PROGRESS'
          },
          {
            id: 'TNT-PRIOR',
            system_uid: 'TNT-PRIOR',
            name: 'Prior Rev Store',
            status: 'active',
            onboarding_status: 'COMPLETED',
            onboarding_completed_at: completedAt
          },
          {
            id: 'TNT-INV-ONLY',
            system_uid: 'TNT-INV-ONLY',
            name: 'Invited Pending Store',
            status: 'active',
            onboarding_status: 'PENDING_SETUP',
            onboarding_invitation_token: 'hashed-invite-tok'
          },
          {
            id: 'TNT-PROV-ONLY',
            system_uid: 'TNT-PROV-ONLY',
            name: 'Provisioned No Invite Store',
            status: 'active',
            onboarding_status: 'PENDING_SETUP',
            onboarding_invitation_token: null
          },
          {
            id: 'TNT-SUSP-COMP',
            system_uid: 'TNT-SUSP-COMP',
            name: 'Suspended Completed Store',
            status: 'suspended',
            onboarding_status: 'COMPLETED',
            onboarding_completed_at: completedAt
          },
          {
            id: 'TNT-ARCHIVED',
            system_uid: 'TNT-ARCHIVED',
            name: 'Archived Store',
            status: 'archived',
            onboarding_status: 'PENDING_SETUP'
          },
          {
            id: 'TNT-PRESERVED',
            system_uid: 'TNT-PRESERVED',
            name: 'Pre-Populated Lifecycle',
            status: 'active',
            lifecycle_status: 'SUSPENDED',
            onboarding_status: 'COMPLETED',
            onboarding_completed_at: completedAt
          }
        ],
        store_config: [
          // Default tenant with BOTH 'default' and 'TNT-DEF-001' rows (plus legacy 'default-tenant' alias)
          { id: 'STR-DEF-A', store_key: 'default', tenant_id: 'default-tenant', data: { storeName: 'Default Key Store', currency: 'LKR' }, updated_at: '2026-01-01T00:00:00Z' },
          { id: 'STR-DEF-B', store_key: 'TNT-DEF-001', tenant_id: 'TNT-DEF-001', data: { storeName: 'Canonical Key Store', currency: 'LKR' }, updated_at: '2026-01-02T00:00:00Z' },
          // Multi-config tenant with 3 distinct store_config records
          { id: 'STR-M1', store_key: 'TNT-MULTI-1', tenant_id: 'TNT-MULTI-1', data: { storeName: 'Main Store' }, updated_at: '2026-01-05T00:00:00Z' },
          { id: 'STR-M2', store_key: 'TNT-MULTI-1:colombo', tenant_id: 'TNT-MULTI-1', data: { storeName: 'Colombo Outlet' }, updated_at: '2026-01-04T00:00:00Z' },
          { id: 'STR-M3', store_key: 'TNT-MULTI-1:kandy', tenant_id: 'TNT-MULTI-1', data: { storeName: 'Kandy Outlet' }, updated_at: '2026-01-03T00:00:00Z' },
          // Tenant with an already-existing revision_version=1 on primary config + an unrecorded secondary config
          { id: 'STR-PR-1', store_key: 'TNT-PRIOR', tenant_id: 'TNT-PRIOR', data: { storeName: 'Prior Primary' }, updated_at: '2026-01-06T00:00:00Z' },
          { id: 'STR-PR-2', store_key: 'TNT-PRIOR:kiosk', tenant_id: 'TNT-PRIOR', data: { storeName: 'Prior Kiosk' }, updated_at: '2026-01-05T00:00:00Z' }
        ],
        store_config_revisions: [
          {
            id: 'CFGREV-INITIAL-PRIOR-1',
            tenant_id: 'TNT-PRIOR',
            store_key: 'TNT-PRIOR',
            revision_version: 1,
            previous_data: {},
            new_data: { storeName: 'Prior Primary' },
            changed_fields: ['initial_setup'],
            actor_id: 'USR-PRIOR',
            actor_role: 'MerchantAdmin',
            operation_mode: 'INITIAL_SETUP',
            change_reason: 'Existing pre-039 revision'
          }
        ]
      });

      const firstRun = await runMigrations(multiHarness.neonSql, { pool: multiHarness.pool });
      assert.strictEqual(firstRun.applied, 1);
      assert.strictEqual(firstRun.currentVersion, '039');

      // Check all 7 store_config records are preserved without PK or (tenant_id, revision_version) collisions
      const revs = multiHarness.db.store_config_revisions;
      assert.strictEqual(revs.length, 7, '1 pre-existing + 6 newly seeded baselines = 7 total revisions');
      assert.strictEqual(new Set(revs.map((r) => r.id)).size, 7, 'Every revision must have a strictly unique primary-key id');

      const defRevs = revs.filter((r) => r.tenant_id === 'TNT-DEF-001').sort((a, b) => a.revision_version - b.revision_version);
      assert.strictEqual(defRevs.length, 2);
      assert.deepStrictEqual(defRevs.map((r) => r.revision_version), [1, 2]);
      assert.deepStrictEqual(defRevs.map((r) => r.store_key), ['TNT-DEF-001', 'default']);

      const mRevs = revs.filter((r) => r.tenant_id === 'TNT-MULTI-1').sort((a, b) => a.revision_version - b.revision_version);
      assert.strictEqual(mRevs.length, 3);
      assert.deepStrictEqual(mRevs.map((r) => r.revision_version), [1, 2, 3]);
      assert.strictEqual(mRevs.find((r) => r.store_key === 'TNT-MULTI-1:kandy')?.new_data?.storeName, 'Kandy Outlet');

      const priorRevs = revs.filter((r) => r.tenant_id === 'TNT-PRIOR').sort((a, b) => a.revision_version - b.revision_version);
      assert.strictEqual(priorRevs.length, 2);
      assert.strictEqual(priorRevs[0].id, 'CFGREV-INITIAL-PRIOR-1', 'Pre-existing revision_version=1 must remain intact');
      assert.strictEqual(priorRevs[1].revision_version, 2, 'Secondary config must receive next monotonic revision_version=2');
      assert.strictEqual(priorRevs[1].store_key, 'TNT-PRIOR:kiosk');

      // Lifecycle backfill assertions
      const byId = (id: string) => multiHarness.db.tenants.find((t) => t.id === id);
      assert.strictEqual(byId('TNT-DEF-001').lifecycle_status, 'ACTIVE');
      assert.strictEqual(byId('TNT-DEF-001').onboarding_status, 'COMPLETED');
      assert.strictEqual(byId('TNT-DEF-001').onboarding_completed_at, completedAt);
      assert.strictEqual(byId('TNT-MULTI-1').lifecycle_status, 'ONBOARDING');
      assert.strictEqual(byId('TNT-MULTI-1').onboarding_status, 'IN_PROGRESS');
      assert.strictEqual(byId('TNT-INV-ONLY').lifecycle_status, 'ONBOARDING');
      assert.strictEqual(byId('TNT-INV-ONLY').onboarding_status, 'PENDING_SETUP');
      assert.strictEqual(byId('TNT-PROV-ONLY').lifecycle_status, 'PROVISIONED');
      assert.strictEqual(byId('TNT-PROV-ONLY').onboarding_status, 'PENDING_SETUP');
      assert.strictEqual(byId('TNT-SUSP-COMP').lifecycle_status, 'SUSPENDED');
      assert.strictEqual(byId('TNT-SUSP-COMP').onboarding_status, 'COMPLETED');
      assert.strictEqual(byId('TNT-ARCHIVED').lifecycle_status, 'ARCHIVED');
      assert.strictEqual(byId('TNT-PRESERVED').lifecycle_status, 'SUSPENDED', 'Existing valid lifecycle_status must NOT be overwritten');

      // Re-running migration 039.up() directly (idempotency check) produces 0 duplicates
      const snapshotBeforeRepeat = JSON.stringify(multiHarness.db.store_config_revisions);
      await migration039VendorConfigRevisionsAndCentralLifecycle.up(multiHarness.neonSql);
      assert.strictEqual(multiHarness.db.store_config_revisions.length, 7, 'Repeat execution must create 0 duplicate revisions');
      assert.strictEqual(JSON.stringify(multiHarness.db.store_config_revisions), snapshotBeforeRepeat);
    });

    // 9. Explicit startup migration gate across initDb, app.ts HTTP, Cloudflare worker & CLI
    await test('STEP 06A-9: Startup, HTTP requests, and Cloudflare worker cold start never auto-migrate; explicit startup gate & readiness 503 work cleanly', async () => {
      // 9A. Pure gate evaluation matrix
      assert.deepStrictEqual(evaluateStartupMigrationGate({}, { invocationSource: 'startup' }), {
        allowed: false,
        reason: 'STARTUP_MIGRATIONS_DISABLED_BY_DEFAULT'
      });
      assert.deepStrictEqual(
        evaluateStartupMigrationGate({ ALLOW_STARTUP_MIGRATIONS: 'true' }, { invocationSource: 'http_request' }),
        { allowed: false, reason: 'HTTP_REQUEST_AUTO_MIGRATION_DISABLED' }
      );
      assert.deepStrictEqual(
        evaluateStartupMigrationGate({ CF_PAGES: '1', ALLOW_STARTUP_MIGRATIONS: 'true' }, { invocationSource: 'startup' }),
        { allowed: false, reason: 'EDGE_WORKER_AUTO_MIGRATION_DISABLED' }
      );
      assert.deepStrictEqual(
        evaluateStartupMigrationGate({ ALLOW_STARTUP_MIGRATIONS: 'true' }, { invocationSource: 'startup' }),
        { allowed: true, reason: 'EXPLICIT_ALLOW_STARTUP_MIGRATIONS_ENABLED' }
      );

      // 9B. HTTP cold start on outdated schema ('038' < '039') MUST NOT call runMigrations and returns 503 on readiness & business routes
      resetDbInitializationState();
      resetRuntimeSchemaStatus();
      delete process.env.CF_PAGES;
      delete process.env.ALLOW_STARTUP_MIGRATIONS;
      process.env.APP_ENV = 'production';
      process.env.NEON_DATABASE_URL = 'postgresql://user:pass@ep-gate.neon.tech/neondb';

      const pre039Harness = createStep06aMockDatabase({
        schema_migrations: MIGRATIONS.filter((m) => m.version !== '039').map((m, i) => ({
          id: i + 1,
          version: m.version,
          name: m.name,
          executed_at: new Date().toISOString()
        }))
      });

      let runMigrationsInvoked = 0;
      setNeonSql(pre039Harness.neonSql);
      setDbPool(null as any);
      setUseNeon(true);

      // Direct initDatabase with invocationSource: 'http_request' and ALLOW_STARTUP_MIGRATIONS='true' still stays disabled
      await initDatabase(
        {
          APP_ENV: 'production',
          NEON_DATABASE_URL: 'postgresql://user:pass@ep-gate.neon.tech/neondb',
          ALLOW_STARTUP_MIGRATIONS: 'true'
        },
        {
          invocationSource: 'http_request',
          createNeonSqlFn: () => pre039Harness.neonSql,
          runMigrationsFn: async () => {
            runMigrationsInvoked++;
            return { applied: 1, currentVersion: REQUIRED_SCHEMA_VERSION };
          }
        }
      );
      assert.strictEqual(runMigrationsInvoked, 0, 'HTTP request init must NEVER run migrations even when ALLOW_STARTUP_MIGRATIONS=true');
      const httpSchemaStatus = getRuntimeSchemaStatus();
      assert.strictEqual(httpSchemaStatus.checked, true);
      assert.strictEqual(httpSchemaStatus.compatible, false);
      assert.strictEqual(httpSchemaStatus.recordedVersion, '038');

      // Edge worker (CF_PAGES='1') startup must NEVER run migrations even if ALLOW_STARTUP_MIGRATIONS='true'
      await initDatabase(
        {
          APP_ENV: 'production',
          CF_PAGES: '1',
          ALLOW_STARTUP_MIGRATIONS: 'true',
          NEON_DATABASE_URL: 'postgresql://user:pass@ep-gate.neon.tech/neondb'
        },
        {
          invocationSource: 'startup',
          createNeonSqlFn: () => pre039Harness.neonSql,
          runMigrationsFn: async () => {
            runMigrationsInvoked++;
            return { applied: 1, currentVersion: REQUIRED_SCHEMA_VERSION };
          }
        }
      );
      assert.strictEqual(runMigrationsInvoked, 0, 'Edge worker (CF_PAGES=1) startup must NEVER run migrations');

      // Re-inject mock sql + outdated runtime status for app readiness & fail-closed route verification
      setNeonSql(pre039Harness.neonSql);
      setUseNeon(true);
      const app = createApp({
        initDb: async () => {
          setNeonSql(pre039Harness.neonSql);
          setUseNeon(true);
        }
      });

      const appReadyRes = await app.request('/api/v1/ready', { method: 'GET' }, { APP_ENV: 'production', NEON_DATABASE_URL: 'postgresql://u:p@ep.neon.tech/db' });
      assert.strictEqual(appReadyRes.status, 503);
      const readyBody: any = await appReadyRes.json();
      assert.strictEqual(readyBody.status, 'not_ready');
      assert.strictEqual(readyBody.schemaCompatible, false);
      assert.strictEqual(readyBody.recordedVersion, '038');
      assert.strictEqual(readyBody.requiredVersion, '039');
      assert.ok(readyBody.pendingVersions.includes('039'));

      // Business API routes fail closed with 503 SCHEMA_MIGRATION_REQUIRED when schema is incompatible in production
      const blockedBizRes = await app.request('/api/v1/products', { method: 'GET' }, { APP_ENV: 'production', NEON_DATABASE_URL: 'postgresql://u:p@ep.neon.tech/db' });
      assert.strictEqual(blockedBizRes.status, 503);
      const blockedJson: any = await blockedBizRes.json();
      assert.strictEqual(blockedJson.error, 'SCHEMA_MIGRATION_REQUIRED');

      // Cloudflare Pages Function wrapper invokes app with CF_PAGES='1' and never executes migrations
      resetDbInitializationState();
      const cfStaticRes = await cfOnRequest({
        request: new Request('https://example.pages.dev/index.html'),
        env: { APP_ENV: 'production', ALLOW_STARTUP_MIGRATIONS: 'true' },
        next: () => new Response('static-ok')
      });
      assert.strictEqual(cfStaticRes.status, 200);
      assert.strictEqual(runMigrationsInvoked, 0);

      // Explicit non-edge startup WITH ALLOW_STARTUP_MIGRATIONS='true' DOES invoke runMigrationsFn once
      delete process.env.CF_PAGES;
      await initDatabase(
        {
          APP_ENV: 'staging',
          ALLOW_STARTUP_MIGRATIONS: 'true',
          NEON_DATABASE_URL: 'postgresql://user:pass@ep-gate.neon.tech/neondb'
        },
        {
          invocationSource: 'startup',
          createNeonSqlFn: () => pre039Harness.neonSql,
          runMigrationsFn: async () => {
            runMigrationsInvoked++;
            return { applied: 1, currentVersion: REQUIRED_SCHEMA_VERSION };
          }
        }
      );
      assert.strictEqual(runMigrationsInvoked, 1, 'Explicit startup gate ALLOW_STARTUP_MIGRATIONS=true on non-edge Node startup invokes migrations');
      const okStatus = getRuntimeSchemaStatus();
      assert.strictEqual(okStatus.compatible, true);
      assert.strictEqual(okStatus.recordedVersion, REQUIRED_SCHEMA_VERSION);
    });

    // 10. Source-level invariants: no silent error swallowing in 039/tenantProvisioning, no target_type/target_id in server code
    await test('STEP 06A-10: Source verification confirms zero target_type/target_id writes and no silent catches in 039 / provisioning', () => {
      const filesToVerify = [
        'src/server/services/initialStoreSetupService.ts',
        'src/server/services/tenantProvisioningService.ts',
        'src/server/modules/central/router.ts',
        'src/server/services/databaseMigrationService.ts',
        'src/server/database/migrations/039_vendor_config_revisions_and_central_lifecycle.ts'
      ];
      for (const rel of filesToVerify) {
        const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf-8');
        assert.strictEqual(
          /\btarget_(type|id)\b/.test(content),
          false,
          `${rel} must not contain nonexistent target_type or target_id column references`
        );
      }
      const m039 = fs.readFileSync(
        path.resolve(process.cwd(), 'src/server/database/migrations/039_vendor_config_revisions_and_central_lifecycle.ts'),
        'utf-8'
      );
      assert.strictEqual(/\bcatch\s*(\([^)]*\))?\s*\{/.test(m039), false, 'Migration 039 must not contain try/catch blocks that swallow failures');
      assert.ok(m039.includes('transactional: true'), 'Migration 039 must declare transactional: true');
    });

    // 11. STEP 06B-CORRECTION: Legacy HTTP migration endpoint lockdown & read-only registry verification
    await test('STEP 06B-CORRECTION: POST /db/migrations/run returns HTTP 410, GET /db/migrations stays read-only, and no HTTP route invokes runMigrations', async () => {
      const harness = createStep06aMockDatabase({
        schema_migrations: MIGRATIONS.map((m, i) => ({
          id: i + 1,
          version: m.version,
          name: m.name,
          executed_at: new Date().toISOString()
        }))
      });

      let ddlWriteCount = 0;
      const guardedSql: any = async (strings: TemplateStringsArray, ...values: any[]) => {
        const text = strings.join(' ').trim().toUpperCase();
        if (
          text.startsWith('CREATE ') ||
          text.startsWith('ALTER ') ||
          text.startsWith('DROP ') ||
          text.startsWith('INSERT ') ||
          text.startsWith('UPDATE ') ||
          text.startsWith('DELETE ')
        ) {
          ddlWriteCount++;
        }
        return harness.neonSql(strings, ...values);
      };
      guardedSql.query = harness.neonSql.query;

      setNeonSql(guardedSql);
      setUseNeon(true);

      const app = createApp({
        initDb: async () => {
          setNeonSql(guardedSql);
          setUseNeon(true);
        }
      });

      const superAdminToken = await EdgeAuthService.generateToken({
        id: 'usr-super-test-06b',
        email: 'superadmin@test.local',
        role: 'SuperAdmin',
        tenantId: 'TNT-DEF-001'
      });

      // 11A. Unauthenticated POST /api/v1/db/migrations/run fails closed (401)
      const unauthRes = await app.request('/api/v1/db/migrations/run', { method: 'POST' });
      assert.strictEqual(unauthRes.status, 401);

      // 11B. Authenticated SuperAdmin POST /api/v1/db/migrations/run & /api/db/migrations/run return HTTP 410 Gone
      for (const routePath of ['/api/v1/db/migrations/run', '/api/db/migrations/run']) {
        const disabledRes = await app.request(routePath, {
          method: 'POST',
          headers: { Authorization: `Bearer ${superAdminToken}` }
        });
        assert.strictEqual(disabledRes.status, 410, `${routePath} must return HTTP 410`);
        const body: any = await disabledRes.json();
        assert.strictEqual(body.success, false);
        assert.strictEqual(body.code, 'HTTP_MIGRATION_DISABLED');
        assert.ok(String(body.error).includes('npm run db:migrate'), 'Error message must direct operators to npm run db:migrate');
      }

      // 11C. Read-only GET /api/v1/db/migrations executes zero DDL/DML and preserves visibility
      const statusRes = await app.request('/api/v1/db/migrations', {
        method: 'GET',
        headers: { Authorization: `Bearer ${superAdminToken}` }
      });
      assert.strictEqual(statusRes.status, 200);
      const statusBody: any = await statusRes.json();
      assert.strictEqual(statusBody.success, true);
      assert.strictEqual(statusBody.readOnly, true);
      assert.strictEqual(statusBody.httpExecutionDisabled, true);
      assert.strictEqual(statusBody.currentVersion, REQUIRED_SCHEMA_VERSION);
      assert.strictEqual(statusBody.pendingCount, 0);
      assert.strictEqual(ddlWriteCount, 0, 'GET /db/migrations and disabled POST /db/migrations/run must execute ZERO DDL/DML');

      // 11D. HTTP preflight option skipTargetSchemaMigrations never calls runMigrations on unmigrated target
      const unmigratedTarget = createStep06aMockDatabase({ schema_migrations: [] });
      let targetMigrationsInserted = 0;
      const guardedTargetSql: any = async (strings: TemplateStringsArray, ...values: any[]) => {
        const text = strings.join(' ').trim().toUpperCase();
        if (text.includes('SCHEMA_MIGRATIONS') && (text.startsWith('CREATE ') || text.startsWith('INSERT '))) {
          targetMigrationsInserted++;
        }
        return unmigratedTarget.neonSql(strings, ...values);
      };
      guardedTargetSql.query = unmigratedTarget.neonSql.query;

      const preflight = await DatabaseMigrationService.runPreflight(
        harness.neonSql,
        guardedTargetSql,
        undefined,
        undefined,
        { skipTargetSchemaMigrations: true }
      );
      assert.strictEqual(targetMigrationsInserted, 0, 'HTTP preflight must NEVER run schema migrations on target DB');
      assert.strictEqual(preflight.canProceed, false);
      assert.ok(preflight.errors.some((e) => e.includes('npm run db:migrate')));

      // 11E. Source verification: no HTTP module imports runMigrations, and SuperAdmin UI has no HTTP run action
      const migRoutesSrc = fs.readFileSync(
        path.resolve(process.cwd(), 'src/server/modules/database/databaseMigrationRoutes.ts'),
        'utf-8'
      );
      assert.strictEqual(/\brunMigrations\b/.test(migRoutesSrc), false, 'databaseMigrationRoutes.ts must not reference runMigrations');

      const dbMgmtUi = fs.readFileSync(
        path.resolve(process.cwd(), 'src/components/admin/super/DatabaseManagement.tsx'),
        'utf-8'
      );
      assert.strictEqual(dbMgmtUi.includes('/db/migrations/run'), false, 'DatabaseManagement.tsx must not call /db/migrations/run');

      const dbMigTabUi = fs.readFileSync(
        path.resolve(process.cwd(), 'src/components/admin/super/database/DatabaseMigrationsTab.tsx'),
        'utf-8'
      );
      assert.strictEqual(dbMigTabUi.includes('Execute Pending Migrations'), false, 'DatabaseMigrationsTab.tsx must not render an HTTP migration button');
      assert.ok(dbMigTabUi.includes('npm run db:migrate'), 'DatabaseMigrationsTab.tsx must guide operators to npm run db:migrate');
    });
  } finally {
    resetDbInitializationState();
    resetRuntimeSchemaStatus();
    setNeonSql(prevSql);
    setDbPool(prevPool);
    setUseNeon(prevUseNeon);
    setCachedDb(prevCached);
    setMemoryCachedDb(prevCached);
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    if (prevAppEnv === undefined) delete process.env.APP_ENV;
    else process.env.APP_ENV = prevAppEnv;
    if (prevCfPages === undefined) delete process.env.CF_PAGES;
    else process.env.CF_PAGES = prevCfPages;
    if (prevAllowMig === undefined) delete process.env.ALLOW_STARTUP_MIGRATIONS;
    else process.env.ALLOW_STARTUP_MIGRATIONS = prevAllowMig;
    if (prevNeonUrl === undefined) delete process.env.NEON_DATABASE_URL;
    else process.env.NEON_DATABASE_URL = prevNeonUrl;
    if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDbUrl;
  }
}

if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith('step06aCorrectionSuite.ts')
) {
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
    await runStep06aCorrectionSuite(test);
    console.log(`\nSummary: ${passed} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  })();
}
