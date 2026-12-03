-- 06_sales.sql: Orders, Inventory Reservations, Payments & Shipments

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(100) PRIMARY KEY,
  customer_name VARCHAR(255) NOT NULL,
  customer_first_name VARCHAR(100),
  customer_surname VARCHAR(100),
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(50),
  items JSONB NOT NULL,
  total NUMERIC(12,2) NOT NULL,
  status VARCHAR(50) NOT NULL,
  shipping_address TEXT NOT NULL,
  addr_home_no VARCHAR(100),
  addr_street VARCHAR(255),
  addr_line1 VARCHAR(255),
  addr_line2 VARCHAR(255),
  postal_code VARCHAR(50),
  district VARCHAR(100) NOT NULL,
  courier VARCHAR(100),
  tracking_number VARCHAR(100),
  notes TEXT,
  payment_method VARCHAR(50) NOT NULL,
  shipping_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  coupon_code VARCHAR(100),
  payment_status VARCHAR(50) DEFAULT 'pending',
  fulfillment_status VARCHAR(50) DEFAULT 'pending_acceptance',
  last_courier_update TIMESTAMP,
  risk_score INTEGER,
  is_blacklisted BOOLEAN DEFAULT FALSE,
  status_history JSONB,
  bank_slip_url TEXT,
  cod_otp_verified BOOLEAN DEFAULT false,
  user_id VARCHAR(100),
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory_reservations (
  id VARCHAR(100) PRIMARY KEY,
  reservation_id VARCHAR(100) UNIQUE,
  order_id VARCHAR(100) NOT NULL REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  product_id VARCHAR(100) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  status VARCHAR(32) NOT NULL DEFAULT 'RESERVED',
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS payments (
  id VARCHAR(100) PRIMARY KEY,
  payment_id VARCHAR(128) UNIQUE,
  order_id VARCHAR(100) NOT NULL REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  provider VARCHAR(64) NOT NULL,
  transaction_id VARCHAR(128),
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'LKR',
  normalized_status VARCHAR(32) NOT NULL DEFAULT 'CREATED',
  signature_verified BOOLEAN NOT NULL DEFAULT false,
  idempotency_key VARCHAR(128),
  raw_status VARCHAR(64),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS shipments (
  id VARCHAR(100) PRIMARY KEY,
  shipment_id VARCHAR(100) UNIQUE,
  order_id VARCHAR(100) NOT NULL REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  provider VARCHAR(64) NOT NULL,
  tracking_number VARCHAR(128) NOT NULL UNIQUE,
  tracking_url TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  shipping_cost_lkr NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  is_cod BOOLEAN NOT NULL DEFAULT false,
  cod_amount_lkr NUMERIC(12, 2) DEFAULT 0.00,
  label_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS return_requests (
  id VARCHAR(100) PRIMARY KEY,
  order_id VARCHAR(100) NOT NULL REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
  customer_email VARCHAR(255) NOT NULL,
  customer_name VARCHAR(255),
  items JSONB NOT NULL,
  reason TEXT NOT NULL,
  customer_notes TEXT,
  admin_notes TEXT,
  rejection_reason TEXT,
  estimated_refund NUMERIC(12,2) NOT NULL DEFAULT 0,
  confirmed_refund NUMERIC(12,2) DEFAULT 0,
  status VARCHAR(50) NOT NULL DEFAULT 'requested',
  refund_status VARCHAR(50) NOT NULL DEFAULT 'pending',
  is_restocked BOOLEAN DEFAULT FALSE,
  evidence_images JSONB,
  requested_resolution VARCHAR(50) DEFAULT 'Full Refund',
  communication_preference VARCHAR(50) DEFAULT 'Email',
  courier_name VARCHAR(100),
  tracking_number VARCHAR(100),
  shipment_date VARCHAR(50),
  logistics_cost NUMERIC(12,2) DEFAULT 0,
  logistics_cost_bearer VARCHAR(50) DEFAULT 'merchant',
  handling_fee NUMERIC(12,2) DEFAULT 0,
  inspection_status VARCHAR(50) DEFAULT 'pending',
  inspection_notes TEXT,
  is_defective BOOLEAN DEFAULT FALSE,
  defect_details TEXT,
  replacement_order_id VARCHAR(100),
  resolved_without_return BOOLEAN DEFAULT FALSE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS defective_stock_logs (
  id VARCHAR(100) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  return_id VARCHAR(100) REFERENCES return_requests(id) ON DELETE SET NULL ON UPDATE CASCADE,
  order_id VARCHAR(100) REFERENCES orders(id) ON DELETE SET NULL ON UPDATE CASCADE,
  product_id VARCHAR(100) NOT NULL,
  variant_sku VARCHAR(100),
  product_name VARCHAR(255),
  quantity INTEGER NOT NULL DEFAULT 1,
  defect_details TEXT NOT NULL,
  inspector VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_orders_tenant ON orders(tenant_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_inv_res_order ON inventory_reservations(order_id);
CREATE INDEX IF NOT EXISTS idx_inv_res_expires ON inventory_reservations(status, expires_at);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);
CREATE INDEX IF NOT EXISTS idx_shipments_tenant ON shipments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_returns_tenant ON return_requests(tenant_id);
CREATE INDEX IF NOT EXISTS idx_returns_order_id ON return_requests(order_id);
CREATE INDEX IF NOT EXISTS idx_defective_stock_tenant ON defective_stock_logs(tenant_id);
