-- 01_lookup.sql: Lookup, Reference and Platform Feature Flags

CREATE TABLE IF NOT EXISTS districts (
  id VARCHAR(100) PRIMARY KEY,
  name JSONB NOT NULL,
  province VARCHAR(100) NOT NULL,
  delivery_available BOOLEAN DEFAULT TRUE,
  delivery_fee NUMERIC(12,2) NOT NULL DEFAULT 350,
  delivery_charge NUMERIC(12,2) DEFAULT 350,
  delivery_time VARCHAR(100) DEFAULT '2-3 Days',
  estimated_days VARCHAR(100) DEFAULT '2-3 Days',
  is_active BOOLEAN DEFAULT TRUE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS couriers (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  tracking_url TEXT,
  tracking_url_template TEXT,
  base_rate NUMERIC(12,2) NOT NULL DEFAULT 350,
  is_active BOOLEAN DEFAULT TRUE,
  rates JSONB,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pickup_locations (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL DEFAULT 'Colombo',
  phone VARCHAR(50),
  hours VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS feature_flags (
  id VARCHAR(100) PRIMARY KEY,
  system_uid VARCHAR(100) UNIQUE,
  feature_key VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(128) NOT NULL,
  description TEXT,
  enabled BOOLEAN NOT NULL DEFAULT true,
  category VARCHAR(64) NOT NULL DEFAULT 'general',
  module_key VARCHAR(64),
  is_system_core BOOLEAN NOT NULL DEFAULT false,
  rollout_percentage INTEGER NOT NULL DEFAULT 100,
  tenant_id VARCHAR(64) DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_by VARCHAR(128) DEFAULT 'System'
);

CREATE INDEX IF NOT EXISTS idx_districts_tenant ON districts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_couriers_tenant ON couriers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_feature_flags_tenant ON feature_flags(tenant_id);
CREATE INDEX IF NOT EXISTS idx_feature_flags_uid ON feature_flags(system_uid);
