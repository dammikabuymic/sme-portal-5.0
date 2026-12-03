-- 03_merchant.sql: Multi-Tenant Architecture, Store Configuration, Provider Configs & Staff

CREATE TABLE IF NOT EXISTS tenants (
  id VARCHAR(64) PRIMARY KEY,
  system_uid VARCHAR(100) UNIQUE,
  name VARCHAR(255) NOT NULL,
  plan_type VARCHAR(32) NOT NULL DEFAULT 'free_trial',
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  trial_ends_at TIMESTAMP NOT NULL DEFAULT (CURRENT_TIMESTAMP + INTERVAL '30 days'),
  max_couriers INTEGER NOT NULL DEFAULT 1,
  max_products INTEGER NOT NULL DEFAULT 50,
  allowed_couriers JSONB NOT NULL DEFAULT '["koombiyo"]'::jsonb,
  allowed_payment_methods JSONB NOT NULL DEFAULT '["cod", "bank_transfer"]'::jsonb,
  features JSONB NOT NULL DEFAULT '{
    "onlineIpga": false,
    "whatsappCheckout": false,
    "codSmsOtp": false,
    "serviceBooking": false,
    "bnplWidgets": false,
    "b2bQuotes": false,
    "codRemittance": false,
    "customSmsGateway": false
  }'::jsonb,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tenant_provider_configs (
  id VARCHAR(100) PRIMARY KEY,
  system_uid VARCHAR(100) UNIQUE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001' REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE,
  provider_id VARCHAR(64) NOT NULL,
  category VARCHAR(32) NOT NULL DEFAULT 'payment', -- payment, logistics
  environment VARCHAR(16) NOT NULL DEFAULT 'sandbox', -- sandbox, production
  merchant_id VARCHAR(128),
  secret_reference VARCHAR(256),
  enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT unique_tenant_provider UNIQUE(tenant_id, provider_id, environment)
);

CREATE TABLE IF NOT EXISTS store_config (
  id VARCHAR(100) PRIMARY KEY,
  store_key VARCHAR(100) NOT NULL UNIQUE DEFAULT 'default',
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001' REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE,
  data JSONB NOT NULL,
  light_palette JSONB DEFAULT '{}'::jsonb,
  dark_palette JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS staff (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  role VARCHAR(50) NOT NULL,
  phone VARCHAR(50),
  active BOOLEAN DEFAULT TRUE,
  is_active BOOLEAN DEFAULT TRUE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001' REFERENCES tenants(id) ON DELETE CASCADE ON UPDATE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tenants_system_uid ON tenants(system_uid);
CREATE INDEX IF NOT EXISTS idx_staff_tenant ON staff(tenant_id);
CREATE INDEX IF NOT EXISTS idx_store_config_tenant ON store_config(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_provider ON tenant_provider_configs(tenant_id, provider_id);
CREATE INDEX IF NOT EXISTS idx_tenant_provider_uid ON tenant_provider_configs(system_uid);
