-- 05_customer.sql: Customer Profiles, Delivery Addresses & Wishlists

CREATE TABLE IF NOT EXISTS customers (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  surname VARCHAR(100),
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  address TEXT,
  addr_home_no VARCHAR(100),
  addr_street VARCHAR(255),
  addr_line1 VARCHAR(255),
  addr_line2 VARCHAR(255),
  postal_code VARCHAR(50),
  wishlist JSONB,
  risk_score INTEGER,
  is_blacklisted BOOLEAN DEFAULT FALSE,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  subject VARCHAR(255),
  message TEXT NOT NULL,
  status VARCHAR(50) DEFAULT 'unread',
  admin_notes TEXT,
  reply_message TEXT,
  replied_at TIMESTAMP,
  replied_by VARCHAR(255),
  is_email_delivered BOOLEAN DEFAULT FALSE,
  channel VARCHAR(50) DEFAULT 'email',
  external_ref VARCHAR(100),
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_customers_tenant ON customers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_inquiries_tenant ON contact_inquiries(tenant_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON contact_inquiries(status);
