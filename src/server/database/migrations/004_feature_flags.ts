import { Migration } from '../migrations';
import { ID_PREFIX, extractDomainCode, generateDeterministicSystemId } from '../../../utils/idGenerator';

export const migration004FeatureFlags: Migration = {
  version: '004',
  name: 'feature_flags_and_module_registry',
  up: async (sql: any) => {
    console.log('[Migration 004] Creating feature_flags table for Controlled Module Registry...');
    
    // 1. Create feature_flags table in PostgreSQL
    await sql`
      CREATE TABLE IF NOT EXISTS feature_flags (
        id SERIAL PRIMARY KEY,
        feature_key VARCHAR(64) NOT NULL UNIQUE,
        name VARCHAR(128) NOT NULL,
        description TEXT,
        enabled BOOLEAN NOT NULL DEFAULT true,
        category VARCHAR(64) NOT NULL DEFAULT 'general',
        module_key VARCHAR(64),
        is_system_core BOOLEAN NOT NULL DEFAULT false,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_by VARCHAR(128) DEFAULT 'System'
      );
    `;

    let usesStringId = false;
    try {
      const colInfo = await sql`
        SELECT data_type FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'feature_flags' AND column_name = 'id'
        LIMIT 1;
      `;
      const dtype = String(colInfo?.[0]?.data_type || '').toLowerCase();
      usesStringId = dtype === 'character varying' || dtype === 'text';
    } catch {
      usesStringId = false;
    }

    // 2. Insert initial module registry feature flag definitions
    const features = [
      // System Core Modules (Protected: is_system_core = true)
      { key: 'core_storefront', name: 'Core Storefront Catalog', desc: 'Main public catalog, category browsing, and product rendering engine', enabled: true, cat: 'core', mod: 'storefront', core: true },
      { key: 'product_management', name: 'Product Management Engine', desc: 'Product CRUD, attributes, variants, and categories management', enabled: true, cat: 'core', mod: 'products', core: true },
      { key: 'inventory_management', name: 'Inventory & Stock Control', desc: 'Real-time stock tracking, damaged stock logging, and reorder levels', enabled: true, cat: 'core', mod: 'inventory', core: true },
      { key: 'order_processing', name: 'Orders & Fulfillment Engine', desc: 'Order placement, status workflow, and customer fulfillment tracking', enabled: true, cat: 'core', mod: 'orders', core: true },
      { key: 'customer_management', name: 'Customer Directory & CRM', desc: 'Customer registration, profiles, risk scoring, and wishlists', enabled: true, cat: 'core', mod: 'customers', core: true },

      // Optional Commerce Modules (Enabled by default for existing platform functionality)
      { key: 'coupons_promotions', name: 'Coupons & Discount Promotions', desc: 'Promotions management, discount codes, percentage & flat vouchers', enabled: true, cat: 'commerce', mod: 'coupons', core: false },
      { key: 'referral_system', name: 'Referral & Promoters Engine', desc: 'Referral link tracking, promoter commissions, and tracking analytics', enabled: true, cat: 'commerce', mod: 'referrals', core: false },
      { key: 'translation_cts', name: 'Central Translation Service (CTS)', desc: 'Multi-language Sinhala/Tamil translation, glossary, and memory sync', enabled: true, cat: 'content', mod: 'translation', core: false },
      { key: 'site_templates', name: 'Site Template Layout Engine', desc: '10 preset SME layout templates, theme customization, and design control', enabled: true, cat: 'content', mod: 'templates', core: false },
      { key: 'cloudinary_media', name: 'Cloudinary Media Library', desc: 'Image uploads, CDN asset storage, and unused asset purging', enabled: true, cat: 'content', mod: 'media', core: false },
      { key: 'logistics_delivery', name: 'Logistics & Courier Dispatch', desc: 'District shipping rates, courier tracking URLs, and batch CSV dispatch sheets', enabled: true, cat: 'logistics', mod: 'logistics', core: false },
      { key: 'reports_analytics', name: 'Reports & Audit CSV Export', desc: 'Revenue analytics, system audit trails, and downloadable CSV logs', enabled: true, cat: 'analytics', mod: 'reports', core: false },

      // Advanced & Future Integrations (Disabled by default for progressive rollout)
      { key: 'ai_content_gen', name: 'Gemini AI Content Generator', desc: 'AI-assisted catalog descriptors, product tags, and auto-summaries', enabled: false, cat: 'ai_tools', mod: 'ai', core: false },
      { key: 'future_payment_gateway', name: 'External Payment Gateway Connector', desc: 'PayHere / Stripe direct online card processing connector', enabled: false, cat: 'integrations', mod: 'payments', core: false },
      { key: 'future_central_sync', name: 'Central Management Server Sync', desc: 'Remote central server configuration and license connector', enabled: false, cat: 'integrations', mod: 'central_sync', core: false }
    ];

    console.log('[Migration 004] Populating baseline feature flags into PostgreSQL...');
    for (const f of features) {
      if (usesStringId) {
        const flagUid = generateDeterministicSystemId(ID_PREFIX.FEATURE_FLAG, f.key, extractDomainCode(f.cat, 'FLAG', 4));
        await sql`
          INSERT INTO feature_flags (id, system_uid, feature_key, name, description, enabled, category, module_key, is_system_core, updated_at, updated_by)
          VALUES (${flagUid}, ${flagUid}, ${f.key}, ${f.name}, ${f.desc}, ${f.enabled}, ${f.cat}, ${f.mod}, ${f.core}, CURRENT_TIMESTAMP, 'System Migration 004')
          ON CONFLICT (feature_key) DO NOTHING;
        `;
      } else {
        await sql`
          INSERT INTO feature_flags (feature_key, name, description, enabled, category, module_key, is_system_core, updated_at, updated_by)
          VALUES (${f.key}, ${f.name}, ${f.desc}, ${f.enabled}, ${f.cat}, ${f.mod}, ${f.core}, CURRENT_TIMESTAMP, 'System Migration 004')
          ON CONFLICT (feature_key) DO NOTHING;
        `;
      }
    }

    console.log('[Migration 004] Feature flags table successfully initialized.');
  }
};
