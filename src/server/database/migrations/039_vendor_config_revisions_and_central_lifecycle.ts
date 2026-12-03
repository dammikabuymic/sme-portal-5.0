import { Migration } from '../migrations';

/**
 * Migration 039: Vendor Configuration Revisions, Optimistic Concurrency Versioning & Central Lifecycle Tracking.
 *
 * Design & Fail-Safe Guarantees:
 * - Executes atomically inside a PostgreSQL transaction when run via Pool/PoolClient (cli / transactional runner),
 *   and propagates every DDL/DML failure without silent error swallowing so version `039` is never recorded on failure.
 * - Adds `tenants.lifecycle_status` as NULLABLE first, backfills deterministically from `status`, `onboarding_status`,
 *   and `onboarding_invitation_token` (without ever altering `onboarding_status`, `onboarding_completed_at`, or
 *   overwriting existing valid lifecycle states), then applies NOT NULL + DEFAULT 'PROVISIONED' and CHECK constraints.
 * - Multi-record `store_config` baseline representation:
 *   When a tenant has multiple `store_config` rows (e.g., `TNT-DEF-001` having both `store_key = 'default'` and
 *   `store_key = 'TNT-DEF-001'`, or multiple distinct `store_key` entries per tenant), EVERY row is preserved in
 *   `store_config_revisions` with its original `store_key`, full `new_data` JSONB snapshot, and a unique deterministic ID
 *   (`CFGREV-MIG-<12-char MD5(tenant_id:store_key:config_id:baseline)>`). Because `(tenant_id, revision_version)` is unique,
 *   rows within each tenant are deterministically ordered (primary `store_key = tenant_id`, then `'default'`, then newest
 *   `updated_at`, `store_key`, `id`) and assigned sequential monotonic `revision_version` values starting after any
 *   pre-existing `MAX(revision_version)` for that tenant. Repeat runs exclude any `(tenant_id, store_key)` already present.
 */
export const migration039VendorConfigRevisionsAndCentralLifecycle: Migration = {
  version: '039',
  name: 'vendor_config_revisions_and_central_lifecycle',
  transactional: true,
  up: async (sql: any) => {
    console.log('[Migration 039] Adding vendor configuration revision history, optimistic concurrency versioning, and central lifecycle tracking...');

    const tableExists = async (tableName: string): Promise<boolean> => {
      const rows = await sql`
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = ${tableName}
        LIMIT 1;
      `;
      return Array.isArray(rows) && rows.length > 0;
    };

    const columnExists = async (tableName: string, columnName: string): Promise<boolean> => {
      const rows = await sql`
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = ${tableName} AND column_name = ${columnName}
        LIMIT 1;
      `;
      return Array.isArray(rows) && rows.length > 0;
    };

    // 1. Validate required parent table exists
    if (!(await tableExists('tenants'))) {
      throw new Error("MIGRATION_039_PRECONDITION_FAILED: Required table 'tenants' does not exist.");
    }

    // 2. Extend tenants table safely without falsifying lifecycle_status via an immediate DEFAULT 'ACTIVE'
    const optionalCols: Array<{ col: string; ddl: () => Promise<any> }> = [
      {
        col: 'domain',
        ddl: () => sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS domain VARCHAR(255);`
      },
      {
        col: 'provisioned_by',
        ddl: () => sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS provisioned_by VARCHAR(100);`
      },
      {
        col: 'onboarding_invitation_token',
        ddl: () => sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS onboarding_invitation_token VARCHAR(128);`
      },
      {
        col: 'onboarding_invitation_expires_at',
        ddl: () => sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS onboarding_invitation_expires_at TIMESTAMPTZ;`
      }
    ];

    for (const item of optionalCols) {
      if (!(await columnExists('tenants', item.col))) {
        await item.ddl();
      }
    }

    // Add lifecycle_status NULLABLE first so existing rows are explicitly evaluated during backfill
    if (!(await columnExists('tenants', 'lifecycle_status'))) {
      await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS lifecycle_status VARCHAR(32);`;
    }

    // Add config_version NULLABLE/defaulted safely
    if (!(await columnExists('tenants', 'config_version'))) {
      await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS config_version BIGINT DEFAULT 1;`;
    }

    // Backfill lifecycle_status deterministically using authoritative status/onboarding fields.
    // Preserves any valid existing lifecycle_status (including ACTIVE, SUSPENDED, ARCHIVED, ONBOARDING, PROVISIONED)
    // and never modifies onboarding_status or onboarding_completed_at.
    await sql`
      UPDATE tenants
      SET lifecycle_status = CASE
            WHEN LOWER(COALESCE(status, 'active')) IN ('archived', 'deleted') THEN 'ARCHIVED'
            WHEN LOWER(COALESCE(status, 'active')) IN ('suspended', 'inactive', 'disabled') THEN 'SUSPENDED'
            WHEN UPPER(COALESCE(onboarding_status, '')) = 'COMPLETED' THEN 'ACTIVE'
            WHEN UPPER(COALESCE(onboarding_status, '')) = 'IN_PROGRESS'
                 OR (onboarding_invitation_token IS NOT NULL AND TRIM(onboarding_invitation_token) != '') THEN 'ONBOARDING'
            ELSE 'PROVISIONED'
          END
      WHERE lifecycle_status IS NULL OR TRIM(lifecycle_status) = '';
    `;

    await sql`ALTER TABLE tenants ALTER COLUMN lifecycle_status SET DEFAULT 'PROVISIONED';`;
    await sql`ALTER TABLE tenants ALTER COLUMN lifecycle_status SET NOT NULL;`;

    // Backfill config_version independently without touching lifecycle_status
    await sql`
      UPDATE tenants
      SET config_version = 1
      WHERE config_version IS NULL OR config_version < 1;
    `;
    await sql`ALTER TABLE tenants ALTER COLUMN config_version SET DEFAULT 1;`;
    await sql`ALTER TABLE tenants ALTER COLUMN config_version SET NOT NULL;`;

    await sql`
      ALTER TABLE tenants
      DROP CONSTRAINT IF EXISTS chk_tenants_lifecycle_status;
    `;
    await sql`
      ALTER TABLE tenants
      ADD CONSTRAINT chk_tenants_lifecycle_status
      CHECK (lifecycle_status IN ('PROVISIONED', 'ONBOARDING', 'ACTIVE', 'SUSPENDED', 'ARCHIVED'));
    `;

    await sql`
      ALTER TABLE tenants
      DROP CONSTRAINT IF EXISTS chk_tenants_config_version_positive;
    `;
    await sql`
      ALTER TABLE tenants
      ADD CONSTRAINT chk_tenants_config_version_positive
      CHECK (config_version >= 1);
    `;

    // 3. Create store_config_revisions table to preserve every vendor configuration revision & audit trail
    await sql`
      CREATE TABLE IF NOT EXISTS store_config_revisions (
        id VARCHAR(100) PRIMARY KEY,
        tenant_id VARCHAR(64) NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
        store_key VARCHAR(100) NOT NULL,
        revision_version BIGINT NOT NULL,
        previous_data JSONB NOT NULL DEFAULT '{}'::jsonb,
        new_data JSONB NOT NULL DEFAULT '{}'::jsonb,
        changed_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
        actor_id VARCHAR(100) NOT NULL,
        actor_email VARCHAR(255),
        actor_role VARCHAR(32) NOT NULL,
        operation_mode VARCHAR(32) NOT NULL,
        change_reason TEXT NOT NULL,
        onboarding_status_snapshot VARCHAR(32) NOT NULL,
        confirmed_overwrite BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_config_revision_version_positive CHECK (revision_version >= 1),
        CONSTRAINT chk_config_revision_op_mode CHECK (operation_mode IN ('INITIAL_SETUP', 'SUPERADMIN_MAINTENANCE', 'MERCHANT_UPDATE', 'SYSTEM_UPDATE')),
        CONSTRAINT uq_store_config_revisions_tenant_ver UNIQUE (tenant_id, revision_version)
      );
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_store_config_revisions_tenant_ver
      ON store_config_revisions(tenant_id, revision_version DESC);
    `;
    await sql`
      CREATE INDEX IF NOT EXISTS idx_store_config_revisions_tenant_created
      ON store_config_revisions(tenant_id, created_at DESC);
    `;

    // 4. Preserve baseline configuration snapshots for all existing store_config rows without collisions or skips
    if (await tableExists('store_config')) {
      const orphanRows = await sql`
        SELECT sc.id, sc.store_key, sc.tenant_id
        FROM store_config sc
        LEFT JOIN tenants t ON (
          t.id = CASE
            WHEN sc.tenant_id IS NULL OR TRIM(sc.tenant_id) IN ('', 'default', 'default-tenant')
              THEN 'TNT-DEF-001'
            ELSE TRIM(sc.tenant_id)
          END
          OR t.system_uid = TRIM(COALESCE(sc.tenant_id, ''))
        )
        WHERE t.id IS NULL
        LIMIT 5;
      `;

      if (Array.isArray(orphanRows) && orphanRows.length > 0) {
        const sample = orphanRows[0];
        throw new Error(
          `MIGRATION_039_ORPHAN_STORE_CONFIG: store_config row '${sample.id}' (store_key='${sample.store_key}', tenant_id='${sample.tenant_id}') has no matching tenant in tenants table.`
        );
      }

      await sql`
        WITH existing_max AS (
          SELECT tenant_id, COALESCE(MAX(revision_version), 0) AS max_ver
          FROM store_config_revisions
          GROUP BY tenant_id
        ),
        normalized_configs AS (
          SELECT
            sc.id AS config_id,
            t.id AS resolved_tenant_id,
            sc.store_key,
            sc.data,
            sc.updated_at,
            t.onboarding_status
          FROM store_config sc
          INNER JOIN tenants t ON (
            t.id = CASE
              WHEN sc.tenant_id IS NULL OR TRIM(sc.tenant_id) IN ('', 'default', 'default-tenant')
                THEN 'TNT-DEF-001'
              ELSE TRIM(sc.tenant_id)
            END
            OR t.system_uid = TRIM(COALESCE(sc.tenant_id, ''))
          )
        ),
        missing_configs AS (
          SELECT
            nc.config_id,
            nc.resolved_tenant_id,
            nc.store_key,
            nc.data,
            nc.updated_at,
            nc.onboarding_status,
            'CFGREV-MIG-' || UPPER(SUBSTRING(MD5(nc.resolved_tenant_id || ':' || nc.store_key || ':' || nc.config_id || ':baseline') FROM 1 FOR 12)) AS rev_id
          FROM normalized_configs nc
          WHERE NOT EXISTS (
            SELECT 1
            FROM store_config_revisions r
            WHERE r.tenant_id = nc.resolved_tenant_id
              AND (
                r.store_key = nc.store_key
                OR r.id = 'CFGREV-MIG-' || UPPER(SUBSTRING(MD5(nc.resolved_tenant_id || ':' || nc.store_key || ':' || nc.config_id || ':baseline') FROM 1 FOR 12))
              )
          )
        ),
        ranked_configs AS (
          SELECT
            mc.*,
            COALESCE(em.max_ver, 0) + ROW_NUMBER() OVER (
              PARTITION BY mc.resolved_tenant_id
              ORDER BY
                CASE
                  WHEN mc.store_key = mc.resolved_tenant_id THEN 0
                  WHEN mc.store_key = 'default' THEN 1
                  ELSE 2
                END ASC,
                mc.updated_at DESC NULLS LAST,
                mc.store_key ASC,
                mc.config_id ASC
            ) AS next_revision_version,
            ROW_NUMBER() OVER (
              PARTITION BY mc.resolved_tenant_id
              ORDER BY
                CASE
                  WHEN mc.store_key = mc.resolved_tenant_id THEN 0
                  WHEN mc.store_key = 'default' THEN 1
                  ELSE 2
                END ASC,
                mc.updated_at DESC NULLS LAST,
                mc.store_key ASC,
                mc.config_id ASC
            ) AS rank_within_tenant,
            COALESCE(em.max_ver, 0) AS prior_max_ver
          FROM missing_configs mc
          LEFT JOIN existing_max em ON em.tenant_id = mc.resolved_tenant_id
        )
        INSERT INTO store_config_revisions (
          id, tenant_id, store_key, revision_version,
          previous_data, new_data, changed_fields,
          actor_id, actor_email, actor_role, operation_mode,
          change_reason, onboarding_status_snapshot, confirmed_overwrite
        )
        SELECT
          rc.rev_id,
          rc.resolved_tenant_id,
          rc.store_key,
          rc.next_revision_version,
          '{}'::jsonb,
          rc.data,
          jsonb_build_array('initial_baseline', 'store_key:' || rc.store_key),
          'MIGRATION_039',
          NULL,
          'System',
          'SYSTEM_UPDATE',
          CASE
            WHEN rc.rank_within_tenant = 1 AND rc.prior_max_ver = 0
              THEN 'Baseline configuration snapshot preserved by Migration 039 (store_key=' || rc.store_key || ')'
            ELSE 'Additional baseline store_config snapshot preserved by Migration 039 (store_key=' || rc.store_key || ')'
          END,
          COALESCE(NULLIF(TRIM(rc.onboarding_status), ''), 'PROVISIONED'),
          FALSE
        FROM ranked_configs rc;
      `;
    }

    console.log('[Migration 039] Completed vendor config revisions and central lifecycle migration.');
  }
};
