import { Migration } from '../migrations';

export const migration022PrmsAndMultilingualCms: Migration = {
  version: '022',
  name: 'prms_and_multilingual_cms_enhancements',
  up: async (sql: any) => {
    // 1. Extend return_requests table with QA v3.2.0 PRMS attributes
    try {
      await sql`
        ALTER TABLE return_requests
        ADD COLUMN IF NOT EXISTS requested_resolution VARCHAR(50) DEFAULT 'Full Refund',
        ADD COLUMN IF NOT EXISTS communication_preference VARCHAR(50) DEFAULT 'Email',
        ADD COLUMN IF NOT EXISTS courier_name VARCHAR(100),
        ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(100),
        ADD COLUMN IF NOT EXISTS shipment_date VARCHAR(50),
        ADD COLUMN IF NOT EXISTS logistics_cost NUMERIC(12,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS logistics_cost_bearer VARCHAR(50) DEFAULT 'merchant',
        ADD COLUMN IF NOT EXISTS handling_fee NUMERIC(12,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS inspection_status VARCHAR(50) DEFAULT 'pending',
        ADD COLUMN IF NOT EXISTS inspection_notes TEXT,
        ADD COLUMN IF NOT EXISTS is_defective BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS defect_details TEXT,
        ADD COLUMN IF NOT EXISTS replacement_order_id VARCHAR(100),
        ADD COLUMN IF NOT EXISTS resolved_without_return BOOLEAN DEFAULT FALSE;
      `;
    } catch (e: any) {
      console.warn('[Migration 022] return_requests alter notice:', e.message);
    }

    // 2. Defective stock logs table - isolates damaged goods from public sellable inventory
    await sql`
      CREATE TABLE IF NOT EXISTS defective_stock_logs (
        id VARCHAR(100) PRIMARY KEY,
        tenant_id VARCHAR(64) DEFAULT 'default-tenant',
        return_id VARCHAR(100),
        order_id VARCHAR(100),
        product_id VARCHAR(100) NOT NULL,
        variant_sku VARCHAR(100),
        product_name VARCHAR(255),
        quantity INTEGER NOT NULL DEFAULT 1,
        defect_details TEXT NOT NULL,
        inspector VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_defective_stock_tenant ON defective_stock_logs(tenant_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_defective_stock_product ON defective_stock_logs(product_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_defective_stock_return ON defective_stock_logs(return_id)`;

    // 3. Extend contact_inquiries table with channel & phone
    try {
      await sql`
        ALTER TABLE contact_inquiries
        ADD COLUMN IF NOT EXISTS channel VARCHAR(50) DEFAULT 'email',
        ADD COLUMN IF NOT EXISTS external_ref VARCHAR(100);
      `;
    } catch (e: any) {
      console.warn('[Migration 022] contact_inquiries alter notice:', e.message);
    }

    // 4. Multilingual CMS localized content table
    await sql`
      CREATE TABLE IF NOT EXISTS cms_localized_content (
        id VARCHAR(100) PRIMARY KEY,
        content_key VARCHAR(100) NOT NULL,
        tenant_id VARCHAR(64) DEFAULT 'default-tenant',
        primary_language VARCHAR(10) NOT NULL DEFAULT 'en',
        source_text TEXT NOT NULL,
        translations JSONB NOT NULL DEFAULT '{}'::jsonb,
        translation_status VARCHAR(50) DEFAULT 'completed',
        translation_origin VARCHAR(50) DEFAULT 'manual',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_cms_localized_tenant_key ON cms_localized_content(tenant_id, content_key)`;
  }
};
