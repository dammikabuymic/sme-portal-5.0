import { Migration } from '../migrations';

export const migration001Baseline: Migration = {
  version: '001',
  name: 'baseline_schema_creation',
  up: async (sql: any) => {
    // 1. store_database
    await sql`
      CREATE TABLE IF NOT EXISTS store_database (
        id VARCHAR(100) PRIMARY KEY,
        store_key VARCHAR(100) NOT NULL UNIQUE DEFAULT 'default',
        data JSONB NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    try {
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS unq_store_database_store_key ON store_database(store_key);`;
    } catch {}

    // 2. coupons
    await sql`
      CREATE TABLE IF NOT EXISTS coupons (
        id VARCHAR(100) PRIMARY KEY,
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
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 3. referral_promoters
    await sql`
      CREATE TABLE IF NOT EXISTS referral_promoters (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        mobile_no VARCHAR(50),
        referral_code VARCHAR(100) NOT NULL UNIQUE,
        commission_rate NUMERIC(6,2) DEFAULT 0,
        total_earnings NUMERIC(14,2) DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 4. referral_tracking
    await sql`
      CREATE TABLE IF NOT EXISTS referral_tracking (
        id VARCHAR(100) PRIMARY KEY,
        promoter_id VARCHAR(100) NOT NULL,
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
    `;

    // 5. categories
    await sql`
      CREATE TABLE IF NOT EXISTS categories (
        id VARCHAR(100) PRIMARY KEY,
        name JSONB NOT NULL,
        description JSONB,
        image TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 6. products
    await sql`
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(100) PRIMARY KEY,
        name JSONB NOT NULL,
        description JSONB,
        category_id VARCHAR(100),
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
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 7. orders
    await sql`
      CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(100) PRIMARY KEY,
        customer_name VARCHAR(255) NOT NULL,
        customer_first_name VARCHAR(100),
        customer_surname VARCHAR(100),
        customer_email VARCHAR(255) NOT NULL,
        customer_phone VARCHAR(100) NOT NULL,
        items JSONB NOT NULL,
        total NUMERIC(12,2) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        shipping_address TEXT NOT NULL,
        addr_home_no VARCHAR(100),
        addr_street VARCHAR(255),
        addr_line1 VARCHAR(255),
        addr_line2 VARCHAR(255),
        postal_code VARCHAR(50),
        district VARCHAR(100) NOT NULL,
        courier VARCHAR(255),
        tracking_number VARCHAR(100),
        notes TEXT,
        payment_method VARCHAR(50) NOT NULL,
        shipping_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
        coupon_code VARCHAR(100),
        payment_status VARCHAR(50) DEFAULT 'pending',
        fulfillment_status VARCHAR(50) DEFAULT 'pending_acceptance',
        last_courier_update TEXT,
        risk_score NUMERIC(6,2),
        is_blacklisted BOOLEAN DEFAULT FALSE,
        status_history JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 8. customers
    await sql`
      CREATE TABLE IF NOT EXISTS customers (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        surname VARCHAR(100),
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(100),
        address TEXT,
        addr_home_no VARCHAR(100),
        addr_street VARCHAR(255),
        addr_line1 VARCHAR(255),
        addr_line2 VARCHAR(255),
        postal_code VARCHAR(50),
        wishlist JSONB,
        risk_score NUMERIC(6,2),
        is_blacklisted BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 9. staff
    await sql`
      CREATE TABLE IF NOT EXISTS staff (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 10. districts
    await sql`
      CREATE TABLE IF NOT EXISTS districts (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        delivery_fee NUMERIC(12,2) NOT NULL,
        delivery_time VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 11. couriers
    await sql`
      CREATE TABLE IF NOT EXISTS couriers (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        tracking_url TEXT,
        base_rate NUMERIC(12,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 12. pickup_locations
    await sql`
      CREATE TABLE IF NOT EXISTS pickup_locations (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        address TEXT NOT NULL,
        phone VARCHAR(100) NOT NULL,
        hours VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 13. audit_logs
    await sql`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(100) PRIMARY KEY,
        username VARCHAR(255) NOT NULL,
        action TEXT NOT NULL,
        details TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 14. glossary
    await sql`
      CREATE TABLE IF NOT EXISTS glossary (
        id VARCHAR(100) PRIMARY KEY,
        term VARCHAR(255) NOT NULL,
        definition JSONB NOT NULL,
        category VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 15. translation_glossary
    await sql`
      CREATE TABLE IF NOT EXISTS translation_glossary (
        term_si TEXT PRIMARY KEY,
        term_en TEXT NOT NULL,
        term_ta TEXT
      );
    `;

    // 16. translation_cache
    await sql`
      CREATE TABLE IF NOT EXISTS translation_cache (
        sinhala_text TEXT PRIMARY KEY,
        english_text TEXT NOT NULL,
        tamil_text TEXT,
        context TEXT,
        confidence NUMERIC(5,2),
        requires_review BOOLEAN DEFAULT FALSE,
        low_confidence_reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 17. static_translations
    await sql`
      CREATE TABLE IF NOT EXISTS static_translations (
        key VARCHAR(255) PRIMARY KEY,
        en TEXT NOT NULL,
        si TEXT NOT NULL,
        ta TEXT
      );
    `;

    // 18. translation_memory
    await sql`
      CREATE TABLE IF NOT EXISTS translation_memory (
        id VARCHAR(100) PRIMARY KEY,
        language_from VARCHAR(10) NOT NULL,
        language_to VARCHAR(10) NOT NULL,
        source_text TEXT NOT NULL,
        translated_text TEXT NOT NULL,
        translation_source VARCHAR(50) NOT NULL,
        version INTEGER DEFAULT 1,
        confidence NUMERIC(5,2),
        last_sync TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 19. store_config
    await sql`
      CREATE TABLE IF NOT EXISTS store_config (
        id VARCHAR(100) PRIMARY KEY,
        store_key VARCHAR(100) UNIQUE DEFAULT 'default',
        tenant_id VARCHAR(64) DEFAULT 'TNT-DEF-001',
        data JSONB NOT NULL,
        light_palette JSONB DEFAULT '{}'::jsonb,
        dark_palette JSONB DEFAULT '{}'::jsonb,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 20. system_configuration
    await sql`
      CREATE TABLE IF NOT EXISTS system_configuration (
        config_key VARCHAR(100) PRIMARY KEY,
        config_value VARCHAR(255) NOT NULL,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 21. site_templates
    await sql`
      CREATE TABLE IF NOT EXISTS site_templates (
        template_id VARCHAR(100) PRIMARY KEY,
        template_number INTEGER DEFAULT 1,
        template_name VARCHAR(255) NOT NULL,
        template_ref VARCHAR(50) NOT NULL,
        description TEXT,
        is_active BOOLEAN NOT NULL DEFAULT FALSE,
        is_user_selected BOOLEAN NOT NULL DEFAULT FALSE,
        settings JSONB NOT NULL DEFAULT '{}'::jsonb,
        content_config JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Column alteration if site_templates exists without template_number or is_user_selected
    await sql`
      ALTER TABLE site_templates ADD COLUMN IF NOT EXISTS template_number INTEGER DEFAULT 1;
    `;
    await sql`
      ALTER TABLE site_templates ADD COLUMN IF NOT EXISTS is_user_selected BOOLEAN DEFAULT FALSE;
    `;

    // 22. industries
    await sql`
      CREATE TABLE IF NOT EXISTS industries (
        industry_id VARCHAR(100) PRIMARY KEY,
        name JSONB NOT NULL,
        description JSONB NOT NULL,
        icon_name VARCHAR(100) DEFAULT 'Building2',
        default_unit VARCHAR(50) DEFAULT 'pcs',
        is_active BOOLEAN NOT NULL DEFAULT FALSE,
        hero_badge JSONB,
        hero_slogan JSONB,
        hero_subtext JSONB,
        sample_categories JSONB DEFAULT '[]'::jsonb,
        sample_products JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 23. industry_product_attributes
    await sql`
      CREATE TABLE IF NOT EXISTS industry_product_attributes (
        attribute_id VARCHAR(100) PRIMARY KEY,
        industry_id VARCHAR(100) NOT NULL REFERENCES industries(industry_id) ON DELETE CASCADE,
        attribute_key VARCHAR(100) NOT NULL,
        attribute_label JSONB NOT NULL,
        attribute_type VARCHAR(50) NOT NULL DEFAULT 'text',
        options JSONB DEFAULT '[]'::jsonb,
        placeholder VARCHAR(255),
        unit VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
  }
};
