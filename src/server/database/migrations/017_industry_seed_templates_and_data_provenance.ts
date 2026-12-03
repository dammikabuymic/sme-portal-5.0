import { Migration } from '../migrations';
import { INDUSTRY_PROFILES, getIndustryContentDefaults } from '../../../data/industryProfiles';
import { 
  generateIndustryCategories, 
  generateIndustryProducts, 
  generateIndustryCoupons 
} from '../../../utils/industry/industrySeedHelpers';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';

export const migration017IndustrySeedTemplatesAndDataProvenance: Migration = {
  version: '017',
  name: 'industry_seed_templates_and_data_provenance',
  up: async (sql: any) => {
    console.log('[Migration 017] Establishing database-backed industry seed templates and data provenance...');

    // Helper to check table existence
    const checkTable = async (tableName: string): Promise<boolean> => {
      const rows = await sql`
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = ${tableName}
        LIMIT 1;
      `;
      return rows && rows.length > 0;
    };

    // 1. Create industry_seed_templates table
    await sql`
      CREATE TABLE IF NOT EXISTS industry_seed_templates (
        id VARCHAR(100) PRIMARY KEY,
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
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_industry_seed_templates_group ON industry_seed_templates(group_id);`;

    try {
      await sql`ALTER TABLE industry_seed_templates ALTER COLUMN default_unit TYPE VARCHAR(100);`;
      await sql`ALTER TABLE industry_seed_templates ALTER COLUMN workflow_type TYPE TEXT;`;
      await sql`ALTER TABLE industry_seed_templates ALTER COLUMN pricing_model TYPE TEXT;`;
      await sql`ALTER TABLE industry_seed_templates ALTER COLUMN inventory_model TYPE TEXT;`;
      await sql`ALTER TABLE industry_seed_templates ALTER COLUMN shipping_workflow TYPE TEXT;`;
    } catch (e) {
      // In-memory harness or unneeded
    }

    // 2. Populate industry_seed_templates only for missing profile IDs (non-repetitive check-before-seed)
    const existingTmplRows = await sql`SELECT id FROM industry_seed_templates;`;
    const existingTmplIds = new Set((existingTmplRows || []).map((r: any) => String(r.id)));
    console.log('[Migration 017] Checking canonical industry seed templates in PostgreSQL...');
    for (const profile of Object.values(INDUSTRY_PROFILES)) {
      if (!profile || !profile.id || existingTmplIds.has(profile.id)) continue;
      const categories = generateIndustryCategories(profile);
      const products = generateIndustryProducts(profile, categories);
      const coupons = generateIndustryCoupons(profile);
      const defaults = getIndustryContentDefaults(profile.id as any);
      const footerDefaults = getIndustryFooterDefaults(profile.id, defaults.title, defaults.trustPillars);
      const mergedDefaults = { ...defaults, ...footerDefaults };

      await sql`
        INSERT INTO industry_seed_templates (
          id, group_id, name, description, icon_name, default_unit, 
          workflow_type, pricing_model, inventory_model, shipping_workflow,
          hero_badge, hero_slogan, hero_subtext, sample_categories, 
          sample_products, sample_coupons, attributes, content_defaults,
          version, updated_at
        ) VALUES (
          ${profile.id},
          ${profile.group || 'general'},
          ${JSON.stringify(profile.name)},
          ${JSON.stringify(profile.description || {})},
          ${profile.iconName || 'ShoppingBag'},
          ${profile.defaultUnit || 'Unit'},
          ${profile.workflowType || 'ecommerce'},
          ${profile.pricingModel || 'unit_based'},
          ${profile.inventoryModel || 'tracked_stock'},
          ${profile.shippingOrBookingWorkflow || 'standard_courier'},
          ${JSON.stringify(profile.heroBadge || {})},
          ${JSON.stringify(profile.heroSlogan || {})},
          ${JSON.stringify(profile.heroSubtext || {})},
          ${JSON.stringify(categories)},
          ${JSON.stringify(products)},
          ${JSON.stringify(coupons)},
          ${JSON.stringify(profile.attributes || [])},
          ${JSON.stringify(mergedDefaults)},
          '1.0.0',
          CURRENT_TIMESTAMP
        )
        ON CONFLICT (id) DO NOTHING;
      `;
    }

    // 3. Create industry_seed_batches audit table
    await sql`
      CREATE TABLE IF NOT EXISTS industry_seed_batches (
        id VARCHAR(100) PRIMARY KEY,
        tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant',
        industry_id VARCHAR(100) NOT NULL,
        template_version VARCHAR(50) NOT NULL DEFAULT '1.0.0',
        executed_by VARCHAR(255) NOT NULL,
        categories_inserted INTEGER DEFAULT 0,
        categories_updated INTEGER DEFAULT 0,
        products_inserted INTEGER DEFAULT 0,
        products_updated INTEGER DEFAULT 0,
        products_deactivated INTEGER DEFAULT 0,
        merchant_products_preserved INTEGER DEFAULT 0,
        status VARCHAR(50) NOT NULL DEFAULT 'SUCCESS',
        details JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_seed_batches_tenant ON industry_seed_batches(tenant_id, created_at DESC);`;

    // 4. Add data provenance metadata columns to products table
    if (await checkTable('products')) {
      await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_sample_seed BOOLEAN DEFAULT FALSE;`;
      await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS seed_industry_id VARCHAR(100);`;
      await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS seed_batch_id VARCHAR(100);`;
      await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS is_customized BOOLEAN DEFAULT FALSE;`;
      await sql`CREATE INDEX IF NOT EXISTS idx_products_sample_seed ON products(tenant_id, is_sample_seed, seed_industry_id);`;

      // Backfill baseline sample products so they have explicit seed provenance
      const baselineSpiceIds = [
        'prod-cinnamon', 'prod-cardamom', 'prod-blackpepper', 'prod-cloves',
        'prod-turmeric', 'prod-moringa', 'prod-ashwagandha', 'prod-nutmeg', 'prod-race-test'
      ];
      for (const bId of baselineSpiceIds) {
        await sql`
          UPDATE products 
          SET is_sample_seed = TRUE, 
              seed_industry_id = 'spices_condiments', 
              seed_batch_id = 'batch-baseline-initial'
          WHERE id = ${bId} AND seed_industry_id IS NULL;
        `;
      }
    }

    // 5. Add data provenance metadata columns to categories table
    if (await checkTable('categories')) {
      await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS is_sample_seed BOOLEAN DEFAULT FALSE;`;
      await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS seed_industry_id VARCHAR(100);`;
      await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS seed_batch_id VARCHAR(100);`;
      await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS is_customized BOOLEAN DEFAULT FALSE;`;
      await sql`CREATE INDEX IF NOT EXISTS idx_categories_sample_seed ON categories(tenant_id, is_sample_seed, seed_industry_id);`;

      // Backfill baseline sample categories
      const baselineCatIds = ['cat-spices', 'cat-herbs', 'cat-coconut', 'cat-tea'];
      for (const cId of baselineCatIds) {
        await sql`
          UPDATE categories 
          SET is_sample_seed = TRUE, 
              seed_industry_id = 'spices_condiments', 
              seed_batch_id = 'batch-baseline-initial'
          WHERE id = ${cId} AND seed_industry_id IS NULL;
        `;
      }
    }

    console.log('[Migration 017] Database-backed industry seed templates and data provenance established successfully.');
  }
};
