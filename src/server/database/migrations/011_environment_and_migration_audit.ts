import { Migration } from '../migrations';
import { ID_PREFIX, extractDomainCode, generateDeterministicSystemId } from '../../../utils/idGenerator';

/**
 * Migration 011: Environment Portability & Database Migration Audit
 * 
 * Establishes persistent infrastructure migration audit logs, migration job tracking,
 * and installation identity metadata in system_configuration.
 */
export const migration011EnvironmentAndMigrationAudit: Migration = {
  version: '011',
  name: 'environment_portability_and_migration_audit',
  up: async (sql: any) => {
    console.log('[Migration 011] Establishing migration audit logs, jobs registry, and environment metadata...');

    // 1. Migration Jobs table
    await sql`
      CREATE TABLE IF NOT EXISTS migration_jobs (
        id VARCHAR(100) PRIMARY KEY,
        status VARCHAR(64) NOT NULL DEFAULT 'QUEUED',
        source_host_masked VARCHAR(255) NOT NULL,
        target_host_masked VARCHAR(255) NOT NULL,
        source_schema_version VARCHAR(32),
        target_schema_version VARCHAR(32),
        preflight_result JSONB DEFAULT '{}'::jsonb,
        snapshot_inventory JSONB DEFAULT '{}'::jsonb,
        validation_result JSONB DEFAULT '{}'::jsonb,
        cutover_result JSONB DEFAULT '{}'::jsonb,
        error_message TEXT,
        created_by VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_migration_jobs_status ON migration_jobs(status);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_migration_jobs_created_at ON migration_jobs(created_at DESC);`;

    // 2. Migration Audit Logs table
    await sql`
      CREATE TABLE IF NOT EXISTS migration_audit_logs (
        id VARCHAR(100) PRIMARY KEY,
        migration_job_id VARCHAR(100) NOT NULL,
        initiator_user_id VARCHAR(100) NOT NULL,
        initiator_email VARCHAR(255) NOT NULL,
        source_env VARCHAR(64) NOT NULL,
        target_env VARCHAR(64) NOT NULL,
        source_host_masked VARCHAR(255) NOT NULL,
        target_host_masked VARCHAR(255) NOT NULL,
        app_version VARCHAR(32) NOT NULL,
        source_schema_version VARCHAR(32) NOT NULL,
        target_schema_version VARCHAR(32) NOT NULL,
        status VARCHAR(64) NOT NULL,
        step VARCHAR(64) NOT NULL,
        preflight_summary JSONB,
        validation_summary JSONB,
        cutover_summary JSONB,
        error_message TEXT,
        duration_ms INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_migration_audit_job ON migration_audit_logs(migration_job_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_migration_audit_created ON migration_audit_logs(created_at DESC);`;

    // 3. Ensure installation identity defaults exist in system_configuration
    let hasSysConfigId = false;
    try {
      const colInfo = await sql`
        SELECT data_type FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'system_configuration' AND column_name = 'id'
        LIMIT 1;
      `;
      const dtype = String(colInfo?.[0]?.data_type || '').toLowerCase();
      hasSysConfigId = dtype === 'character varying' || dtype === 'text';
    } catch {
      hasSysConfigId = false;
    }

    const existingInst = await sql`
      SELECT config_value FROM system_configuration WHERE config_key = 'INSTALLATION_ID';
    `;
    if (!existingInst || existingInst.length === 0) {
      if (hasSysConfigId) {
        const instId = generateDeterministicSystemId(ID_PREFIX.CONFIG, 'INSTALLATION_ID', extractDomainCode('INSTALLATION_ID', 'CFG', 4));
        await sql`
          INSERT INTO system_configuration (id, config_key, config_value, last_updated)
          VALUES (${instId}, 'INSTALLATION_ID', 'inst-ceylon-organics-sme-01', CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO NOTHING;
        `;
      } else {
        await sql`
          INSERT INTO system_configuration (config_key, config_value, last_updated)
          VALUES ('INSTALLATION_ID', 'inst-ceylon-organics-sme-01', CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO NOTHING;
        `;
      }
    }

    const existingSchemaVer = await sql`
      SELECT config_value FROM system_configuration WHERE config_key = 'DATABASE_SCHEMA_VERSION';
    `;
    if (!existingSchemaVer || existingSchemaVer.length === 0) {
      if (hasSysConfigId) {
        const verId = generateDeterministicSystemId(ID_PREFIX.CONFIG, 'DATABASE_SCHEMA_VERSION', extractDomainCode('DATABASE_SCHEMA_VERSION', 'CFG', 4));
        await sql`
          INSERT INTO system_configuration (id, config_key, config_value, last_updated)
          VALUES (${verId}, 'DATABASE_SCHEMA_VERSION', '011', CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO NOTHING;
        `;
      } else {
        await sql`
          INSERT INTO system_configuration (config_key, config_value, last_updated)
          VALUES ('DATABASE_SCHEMA_VERSION', '011', CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO NOTHING;
        `;
      }
    }
  }
};
