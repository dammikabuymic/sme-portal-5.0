import { Migration } from '../migrations';

export const migration037SetupFencingAndAttemptHistory: Migration = {
  version: '037',
  name: 'setup_fencing_and_attempt_history',
  up: async (sql: any) => {
    console.log('[Migration 037] Adding database-backed fencing tokens and persistent setup attempt history...');

    // 1. Add fencing token (attempt_version) and lease_expires_at to store_initial_setup_runs
    try {
      await sql`
        ALTER TABLE store_initial_setup_runs
        ADD COLUMN IF NOT EXISTS attempt_version BIGINT NOT NULL DEFAULT 1;
      `;
    } catch (err: any) {
      console.warn('[Migration 037] attempt_version column note:', err?.message);
    }

    try {
      await sql`
        ALTER TABLE store_initial_setup_runs
        ADD COLUMN IF NOT EXISTS lease_expires_at TIMESTAMPTZ;
      `;
    } catch (err: any) {
      console.warn('[Migration 037] lease_expires_at column note:', err?.message);
    }

    try {
      await sql`
        UPDATE store_initial_setup_runs
        SET attempt_version = 1
        WHERE attempt_version IS NULL OR attempt_version < 1;
      `;
    } catch {}

    try {
      await sql`
        ALTER TABLE store_initial_setup_runs
        DROP CONSTRAINT IF EXISTS chk_setup_run_attempt_version;
      `;
      await sql`
        ALTER TABLE store_initial_setup_runs
        ADD CONSTRAINT chk_setup_run_attempt_version
        CHECK (attempt_version >= 1);
      `;
    } catch {}

    // 2. Create store_initial_setup_attempts table to preserve full per-attempt history across retries
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS store_initial_setup_attempts (
          id VARCHAR(100) PRIMARY KEY,
          setup_run_id VARCHAR(100) NOT NULL REFERENCES store_initial_setup_runs(id) ON DELETE RESTRICT,
          tenant_id VARCHAR(64) NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
          idempotency_key VARCHAR(128) NOT NULL,
          attempt_version BIGINT NOT NULL,
          user_id VARCHAR(100),
          industry_id VARCHAR(100) NOT NULL,
          template_version VARCHAR(50),
          status VARCHAR(32) NOT NULL DEFAULT 'RUNNING',
          started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
          completed_at TIMESTAMPTZ,
          failed_at TIMESTAMPTZ,
          error_code VARCHAR(64),
          error_message TEXT,
          CONSTRAINT chk_setup_attempt_status CHECK (status IN ('PENDING', 'RUNNING', 'SUCCESS', 'FAILED')),
          CONSTRAINT chk_setup_attempt_version_positive CHECK (attempt_version >= 1),
          CONSTRAINT unq_setup_attempt_tenant_key_version UNIQUE (tenant_id, idempotency_key, attempt_version)
        );
      `;
    } catch (err: any) {
      console.warn('[Migration 037] store_initial_setup_attempts creation note:', err?.message);
    }

    try {
      await sql`
        CREATE INDEX IF NOT EXISTS idx_setup_attempts_tenant_key_version
        ON store_initial_setup_attempts(tenant_id, idempotency_key, attempt_version DESC);
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_setup_attempts_run_id
        ON store_initial_setup_attempts(setup_run_id);
      `;
    } catch {}

    // 3. Preserve any existing setup run history in store_initial_setup_attempts without modifying store_initial_setup_runs
    try {
      await sql`
        INSERT INTO store_initial_setup_attempts (
          id,
          setup_run_id,
          tenant_id,
          idempotency_key,
          attempt_version,
          user_id,
          industry_id,
          template_version,
          status,
          started_at,
          completed_at,
          failed_at,
          error_code,
          error_message
        )
        SELECT
          'SETAT-MIG-' || UPPER(SUBSTRING(MD5(r.id || ':' || COALESCE(r.attempt_version, 1)::text) FROM 1 FOR 8)),
          r.id,
          r.tenant_id,
          r.idempotency_key,
          COALESCE(r.attempt_version, 1),
          r.user_id,
          r.industry_id,
          r.template_version,
          r.status,
          COALESCE(r.started_at, CURRENT_TIMESTAMP),
          r.completed_at,
          r.failed_at,
          r.error_code,
          r.error_message
        FROM store_initial_setup_runs r
        ON CONFLICT (tenant_id, idempotency_key, attempt_version) DO NOTHING;
      `;
    } catch (err: any) {
      console.warn('[Migration 037] Existing run backfill note:', err?.message);
    }

    console.log('[Migration 037] Completed setup fencing and persistent attempt history migration successfully.');
  }
};
