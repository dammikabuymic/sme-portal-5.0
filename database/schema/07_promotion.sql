-- 07_promotion.sql: Coupons, Referral Promoters & Referral Commission Tracking

CREATE TABLE IF NOT EXISTS coupons (
  id VARCHAR(100) PRIMARY KEY,
  custom_id VARCHAR(100),
  code VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(255),
  description TEXT,
  discount_type VARCHAR(50) NOT NULL,
  discount_value NUMERIC(12,2) NOT NULL,
  minimum_order_amount NUMERIC(12,2) DEFAULT 0,
  usage_limit INTEGER,
  usage_count INTEGER DEFAULT 0,
  start_date TIMESTAMP,
  end_date TIMESTAMP,
  is_active BOOLEAN DEFAULT TRUE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS referral_promoters (
  id VARCHAR(100) PRIMARY KEY,
  custom_id VARCHAR(100),
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  mobile_no VARCHAR(50),
  referral_code VARCHAR(100) NOT NULL UNIQUE,
  commission_rate NUMERIC(6,2) DEFAULT 0,
  total_earnings NUMERIC(14,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS promotion_events (
  id VARCHAR(100) PRIMARY KEY,
  custom_id VARCHAR(100),
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  title JSONB NOT NULL,
  subtitle JSONB,
  message JSONB,
  badge JSONB,
  banner_image TEXT,
  coupon_code VARCHAR(100),
  promoter_id VARCHAR(100) REFERENCES referral_promoters(id) ON DELETE SET NULL ON UPDATE CASCADE,
  start_date TIMESTAMP,
  end_date TIMESTAMP,
  is_active BOOLEAN DEFAULT TRUE,
  target_page VARCHAR(50) DEFAULT 'all',
  bg_gradient VARCHAR(255),
  text_color VARCHAR(50),
  link_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS referral_tracking (
  id VARCHAR(100) PRIMARY KEY,
  promoter_id VARCHAR(100) NOT NULL REFERENCES referral_promoters(id) ON DELETE CASCADE ON UPDATE CASCADE,
  customer_id VARCHAR(100),
  customer_name VARCHAR(255),
  order_id VARCHAR(100),
  order_no VARCHAR(100),
  order_total NUMERIC(12,2),
  coupon_code VARCHAR(100),
  commission_amount NUMERIC(12,2) DEFAULT 0,
  status VARCHAR(50) DEFAULT 'PENDING',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_coupons_tenant ON coupons(tenant_id);
CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
CREATE INDEX IF NOT EXISTS idx_referral_promoters_code ON referral_promoters(referral_code);
CREATE INDEX IF NOT EXISTS idx_referral_tracking_order ON referral_tracking(order_id);
CREATE INDEX IF NOT EXISTS idx_promotion_events_tenant ON promotion_events(tenant_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_coupons_tenant_custom_id ON coupons(tenant_id, custom_id) WHERE custom_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_referral_promoters_tenant_custom_id ON referral_promoters(tenant_id, custom_id) WHERE custom_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_promotion_events_tenant_custom_id ON promotion_events(tenant_id, custom_id) WHERE custom_id IS NOT NULL;
