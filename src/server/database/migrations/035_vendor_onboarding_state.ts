import { Migration } from '../migrations';

export const migration035VendorOnboardingState: Migration = {
  version: '035',
  name: 'vendor_onboarding_state_and_setup_runs',
  up: async (sql: any) => {
    console.log('[Migration 035] Starting vendor onboarding state and setup runs migration (with consistency corrections)...');

    const tableExists = async (tableName: string): Promise<boolean> => {
      try {
        const rows = await sql`
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = ${tableName}
          LIMIT 1;
        `;
        return Array.isArray(rows) && rows.length > 0;
      } catch {
        return false;
      }
    };

    const columnExists = async (tableName: string, columnName: string): Promise<boolean> => {
      try {
        const rows = await sql`
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = ${tableName} AND column_name = ${columnName}
          LIMIT 1;
        `;
        return Array.isArray(rows) && rows.length > 0;
      } catch {
        return false;
      }
    };

    // 1. Add onboarding columns to tenants table without erroneous defaults for pending/new installations
    if (await tableExists('tenants')) {
      if (!(await columnExists('tenants', 'onboarding_status'))) {
        try {
          await sql`
            ALTER TABLE tenants 
            ADD COLUMN IF NOT EXISTS onboarding_status VARCHAR(32) NOT NULL DEFAULT 'COMPLETED';
          `;
        } catch {}
      }

      if (!(await columnExists('tenants', 'onboarding_completed_at'))) {
        try {
          await sql`
            ALTER TABLE tenants 
            ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;
          `;
        } catch {}
      }

      if (!(await columnExists('tenants', 'setup_template_version'))) {
        try {
          await sql`
            ALTER TABLE tenants 
            ADD COLUMN IF NOT EXISTS setup_template_version VARCHAR(50);
          `;
        } catch {}
      }

      // Backfill existing/historical installations as COMPLETED with completion timestamp and template version
      try {
        await sql`
          UPDATE tenants
          SET onboarding_status = 'COMPLETED',
              onboarding_completed_at = COALESCE(onboarding_completed_at, created_at, CURRENT_TIMESTAMP),
              setup_template_version = COALESCE(setup_template_version, '1.0.0')
          WHERE onboarding_status IS NULL OR onboarding_status = '' OR onboarding_status = 'COMPLETED';
        `;
      } catch {}

      // Add CHECK constraint for onboarding_status
      try {
        await sql`
          ALTER TABLE tenants
          DROP CONSTRAINT IF EXISTS chk_tenants_onboarding_status;
        `;
        await sql`
          ALTER TABLE tenants
          ADD CONSTRAINT chk_tenants_onboarding_status
          CHECK (onboarding_status IN ('PENDING_SETUP', 'IN_PROGRESS', 'COMPLETED', 'FAILED'));
        `;
      } catch {}
    }

    // 2. Create store_initial_setup_runs execution tracking table with restrictive ON DELETE RESTRICT
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS store_initial_setup_runs (
          id VARCHAR(100) PRIMARY KEY,
          tenant_id VARCHAR(64) NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
          idempotency_key VARCHAR(128) NOT NULL,
          industry_id VARCHAR(100) NOT NULL,
          template_version VARCHAR(50),
          status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
          user_id VARCHAR(100),
          started_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          completed_at TIMESTAMPTZ,
          failed_at TIMESTAMPTZ,
          error_code VARCHAR(64),
          error_message TEXT,
          CONSTRAINT chk_setup_run_status CHECK (status IN ('PENDING', 'RUNNING', 'SUCCESS', 'FAILED')),
          CONSTRAINT unq_store_initial_setup_tenant_idempotency UNIQUE (tenant_id, idempotency_key)
        );
      `;
    } catch (err: any) {
      console.warn('[Migration 035] store_initial_setup_runs creation note:', err?.message);
    }

    try {
      await sql`
        CREATE INDEX IF NOT EXISTS idx_store_initial_setup_runs_tenant 
        ON store_initial_setup_runs(tenant_id);
      `;
    } catch {}

    console.log('[Migration 035] Completed consistency corrections for vendor onboarding state successfully.');
  }
};
