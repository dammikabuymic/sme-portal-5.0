-- 04_catalog.sql: Categories, Products, Industry Profiles & Industry Product Attributes

CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(100) PRIMARY KEY,
  custom_id VARCHAR(100),
  name JSONB NOT NULL,
  description JSONB,
  image TEXT,
  icon VARCHAR(100),
  visual_type VARCHAR(20) DEFAULT 'icon',
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  is_sample_seed BOOLEAN DEFAULT FALSE,
  seed_industry_id VARCHAR(100),
  seed_identifier VARCHAR(150),
  seed_batch_id VARCHAR(100),
  template_version VARCHAR(50) DEFAULT '1.0.0',
  is_customized BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(100) PRIMARY KEY,
  custom_id VARCHAR(100),
  name JSONB NOT NULL,
  description JSONB,
  category_id VARCHAR(100) REFERENCES categories(id) ON DELETE SET NULL ON UPDATE CASCADE,
  price NUMERIC(12,2) NOT NULL,
  discount_price NUMERIC(12,2),
  images JSONB,
  stock INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  rating NUMERIC(3,2) DEFAULT 0,
  reviews JSONB,
  sku VARCHAR(100),
  weight NUMERIC(8,3),
  variants JSONB,
  attributes JSONB,
  notes JSONB,
  additional_info JSONB,
  badges VARCHAR(255),
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  is_sample_seed BOOLEAN DEFAULT FALSE,
  seed_industry_id VARCHAR(100),
  seed_identifier VARCHAR(150),
  seed_batch_id VARCHAR(100),
  template_version VARCHAR(50) DEFAULT '1.0.0',
  is_customized BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS industries (
  id VARCHAR(100) PRIMARY KEY,
  system_uid VARCHAR(100) UNIQUE,
  industry_id VARCHAR(100) NOT NULL UNIQUE,
  name JSONB NOT NULL,
  description JSONB,
  icon_name VARCHAR(100),
  default_unit VARCHAR(50),
  is_active BOOLEAN DEFAULT TRUE,
  hero_badge JSONB,
  hero_slogan JSONB,
  hero_subtext JSONB,
  sample_categories JSONB,
  sample_products JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS industry_product_attributes (
  id VARCHAR(100) PRIMARY KEY,
  attribute_id VARCHAR(100) NOT NULL UNIQUE,
  system_uid VARCHAR(100) UNIQUE,
  industry_uid VARCHAR(100) REFERENCES industries(id) ON DELETE CASCADE ON UPDATE CASCADE,
  industry_id VARCHAR(100) NOT NULL REFERENCES industries(industry_id) ON DELETE CASCADE ON UPDATE CASCADE,
  attribute_key VARCHAR(100) NOT NULL,
  attribute_label JSONB NOT NULL,
  attribute_type VARCHAR(50) NOT NULL,
  options JSONB,
  placeholder VARCHAR(255),
  unit VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS industry_seed_templates (
  id VARCHAR(100) PRIMARY KEY,
  system_uid VARCHAR(100) UNIQUE,
  industry_id VARCHAR(100) NOT NULL UNIQUE REFERENCES industries(industry_id) ON DELETE CASCADE ON UPDATE CASCADE,
  industry_uid VARCHAR(100) REFERENCES industries(id) ON DELETE CASCADE ON UPDATE CASCADE,
  group_id VARCHAR(100) NOT NULL,
  name JSONB NOT NULL,
  description JSONB,
  icon_name VARCHAR(100),
  default_unit VARCHAR(100) DEFAULT 'Unit',
  workflow_type TEXT DEFAULT 'ecommerce',
  pricing_model TEXT DEFAULT 'unit_based',
  inventory_model TEXT DEFAULT 'tracked_stock',
  shipping_workflow TEXT DEFAULT 'standard_courier',
  hero_badge JSONB,
  hero_slogan JSONB,
  hero_subtext JSONB,
  sample_categories JSONB NOT NULL,
  sample_products JSONB NOT NULL,
  sample_coupons JSONB,
  attributes JSONB,
  content_defaults JSONB,
  version VARCHAR(50) NOT NULL DEFAULT '1.0.0',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS industry_seed_batches (
  id VARCHAR(100) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  industry_uid VARCHAR(100) REFERENCES industries(id) ON DELETE SET NULL ON UPDATE CASCADE,
  industry_id VARCHAR(100) NOT NULL,
  template_version VARCHAR(50) NOT NULL DEFAULT '1.0.0',
  executed_by VARCHAR(255) NOT NULL,
  categories_inserted INTEGER DEFAULT 0,
  categories_updated INTEGER DEFAULT 0,
  products_inserted INTEGER DEFAULT 0,
  products_updated INTEGER DEFAULT 0,
  products_deactivated INTEGER DEFAULT 0,
  merchant_products_preserved INTEGER DEFAULT 0,
  records_removed INTEGER DEFAULT 0,
  action VARCHAR(50) DEFAULT 'SWITCH',
  status VARCHAR(50) NOT NULL DEFAULT 'SUCCESS',
  details JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_tenant ON products(tenant_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_categories_tenant ON categories(tenant_id);
CREATE INDEX IF NOT EXISTS idx_industries_uid ON industries(system_uid);
CREATE INDEX IF NOT EXISTS idx_industries_slug ON industries(industry_id);
CREATE INDEX IF NOT EXISTS idx_industry_attr_uid ON industry_product_attributes(system_uid);
CREATE INDEX IF NOT EXISTS idx_industry_attr_ind_uid ON industry_product_attributes(industry_uid);
CREATE INDEX IF NOT EXISTS idx_industry_templates_uid ON industry_seed_templates(system_uid);
CREATE INDEX IF NOT EXISTS idx_industry_templates_ind_uid ON industry_seed_templates(industry_uid);
CREATE INDEX IF NOT EXISTS idx_seed_batches_tenant ON industry_seed_batches(tenant_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_products_tenant_custom_id ON products(tenant_id, custom_id) WHERE custom_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_tenant_custom_id ON categories(tenant_id, custom_id) WHERE custom_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_products_tenant_seed_identifier ON products(tenant_id, seed_identifier) WHERE seed_identifier IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_tenant_seed_identifier ON categories(tenant_id, seed_identifier) WHERE seed_identifier IS NOT NULL;
