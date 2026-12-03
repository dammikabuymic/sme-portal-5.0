-- 11_audit.sql: Security Audit Logs, Payment Audit Logs & Webhook Replay Events

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(100) PRIMARY KEY,
  user_id VARCHAR(100),
  username VARCHAR(255),
  action VARCHAR(100) NOT NULL,
  details TEXT,
  user_email VARCHAR(255),
  user_role VARCHAR(50),
  entity_type VARCHAR(100),
  entity_id VARCHAR(100),
  ip_address VARCHAR(50),
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS payment_audit_logs (
  id VARCHAR(100) PRIMARY KEY,
  audit_uid VARCHAR(100) UNIQUE,
  payment_id VARCHAR(128) NOT NULL,
  order_id VARCHAR(100) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  previous_state VARCHAR(32) NOT NULL,
  new_state VARCHAR(32) NOT NULL,
  provider_id VARCHAR(64) NOT NULL,
  transaction_id VARCHAR(128),
  request_id VARCHAR(128),
  webhook_event_id VARCHAR(128),
  actor VARCHAR(64) NOT NULL DEFAULT 'SYSTEM',
  reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id VARCHAR(100) PRIMARY KEY,
  webhook_uid VARCHAR(100) UNIQUE,
  provider VARCHAR(64) NOT NULL,
  event_id VARCHAR(128) NOT NULL,
  event_type VARCHAR(64) NOT NULL DEFAULT 'unknown',
  idempotency_key VARCHAR(128) NOT NULL UNIQUE,
  payload_hash VARCHAR(64),
  status VARCHAR(32) NOT NULL DEFAULT 'processing',
  attempt_version BIGINT NOT NULL DEFAULT 1,
  lease_expires_at TIMESTAMPTZ,
  failure_classification VARCHAR(32),
  retry_count INTEGER NOT NULL DEFAULT 0,
  failure_reason TEXT,
  request_id VARCHAR(128),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT unique_provider_event UNIQUE(provider, event_id)
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  id VARCHAR(100) PRIMARY KEY,
  key VARCHAR(255) NOT NULL UNIQUE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  status VARCHAR(32) NOT NULL DEFAULT 'processing',
  response_status INTEGER,
  response_payload JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limit_counters (
  id VARCHAR(100) PRIMARY KEY,
  key VARCHAR(255) NOT NULL UNIQUE,
  tokens INTEGER NOT NULL,
  last_refill TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant ON audit_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_payment_audit_order ON payment_audit_logs(order_id);
CREATE INDEX IF NOT EXISTS idx_webhook_key ON webhook_events(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_webhook_events_status_lease ON webhook_events(status, lease_expires_at);
CREATE INDEX IF NOT EXISTS idx_idempotency_expires ON idempotency_keys(expires_at);
CREATE INDEX IF NOT EXISTS idx_rate_limit_expires ON rate_limit_counters(expires_at);
