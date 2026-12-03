-- 02_foundation.sql: Core IAM, Schema Migrations, and System Configuration

CREATE TABLE IF NOT EXISTS schema_migrations (
  id VARCHAR(100) PRIMARY KEY,
  version VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  checksum VARCHAR(64),
  execution_time_ms INTEGER
);

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(100) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  must_change_password BOOLEAN DEFAULT FALSE,
  password_changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  password_expires_at TIMESTAMP,
  failed_login_attempts INTEGER DEFAULT 0,
  locked_until TIMESTAMP,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_history (
  id VARCHAR(100) PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS system_configuration (
  id VARCHAR(100) PRIMARY KEY,
  config_key VARCHAR(100) NOT NULL UNIQUE,
  config_value TEXT NOT NULL,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS store_database (
  id VARCHAR(100) PRIMARY KEY,
  store_key VARCHAR(100) NOT NULL UNIQUE DEFAULT 'default',
  data JSONB NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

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

CREATE TABLE IF NOT EXISTS migration_audit_logs (
  id VARCHAR(100) PRIMARY KEY,
  migration_job_id VARCHAR(100) NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE ON UPDATE CASCADE,
  initiator_user_id VARCHAR(100),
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

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_tenant_role ON users(tenant_id, role);
CREATE INDEX IF NOT EXISTS idx_password_history_user ON password_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_configuration_key ON system_configuration(config_key);
CREATE INDEX IF NOT EXISTS idx_migration_jobs_status ON migration_jobs(status);
CREATE INDEX IF NOT EXISTS idx_migration_audit_job ON migration_audit_logs(migration_job_id);
