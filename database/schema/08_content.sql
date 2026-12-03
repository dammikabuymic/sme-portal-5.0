-- 08_content.sql: Site Templates, CMS & Content Layout Configurations

CREATE TABLE IF NOT EXISTS site_templates (
  id VARCHAR(100) PRIMARY KEY,
  template_id VARCHAR(100) NOT NULL UNIQUE,
  template_number INTEGER NOT NULL UNIQUE,
  template_name VARCHAR(255) NOT NULL,
  template_ref VARCHAR(50) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT FALSE,
  settings JSONB DEFAULT '{}'::jsonb,
  content_config JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cms_localized_content (
  id VARCHAR(100) PRIMARY KEY,
  content_key VARCHAR(100) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
  primary_language VARCHAR(10) NOT NULL DEFAULT 'en',
  source_text TEXT NOT NULL,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  translation_status VARCHAR(50) DEFAULT 'completed',
  translation_origin VARCHAR(50) DEFAULT 'manual',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_cms_localized_tenant_key UNIQUE (tenant_id, content_key)
);

CREATE INDEX IF NOT EXISTS idx_site_templates_active ON site_templates(is_active);
CREATE INDEX IF NOT EXISTS idx_site_templates_slug ON site_templates(template_id);
CREATE INDEX IF NOT EXISTS idx_cms_localized_tenant_key ON cms_localized_content(tenant_id, content_key);
