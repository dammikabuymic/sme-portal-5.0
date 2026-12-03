-- 09_media.sql: Media Assets, CDN References & Upload Tracking

CREATE TABLE IF NOT EXISTS media_assets (
  id VARCHAR(100) PRIMARY KEY,
  public_id VARCHAR(255) NOT NULL,
  url TEXT NOT NULL,
  secure_url TEXT NOT NULL,
  format VARCHAR(20),
  bytes INTEGER,
  width INTEGER,
  height INTEGER,
  folder VARCHAR(100) DEFAULT 'ceylon-organics',
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_media_tenant ON media_assets(tenant_id);
