import { Migration } from '../migrations';
import { INDUSTRY_PROFILES, getIndustryContentDefaults } from '../../../data/industryProfiles';
import { 
  generateIndustryCategories, 
  generateIndustryProducts, 
  generateIndustryCoupons 
} from '../../../utils/industry/industrySeedHelpers';

export const migration018SeedDuplicatePreventionAndLifecycleControls: Migration = {
  version: '018',
  name: 'seed_duplicate_prevention_and_lifecycle_controls',
  up: async (sql: any) => {
    console.log('[Migration 018] Establishing duplicate prevention constraints and seed lifecycle metadata...');

    const checkTable = async (tableName: string): Promise<boolean> => {
      try {
        const rows = await sql`
          SELECT 1 FROM information_schema.tables 
          WHERE table_schema = 'public' AND table_name = ${tableName}
          LIMIT 1;
        `;
        return rows && rows.length > 0;
      } catch {
        return false;
      }
    };

    // 1. Add seed_identifier & template_version to products
    if (await checkTable('products')) {
      await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS seed_identifier VARCHAR(150);`;
      await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS template_version VARCHAR(50) DEFAULT '1.0.0';`;
      try {
        await sql`
          CREATE UNIQUE INDEX IF NOT EXISTS uq_products_tenant_seed_identifier 
          ON products(tenant_id, seed_identifier) 
          WHERE seed_identifier IS NOT NULL;
        `;
      } catch (e: any) {
        console.warn('[Migration 018] Partial unique index on products note:', e.message);
      }

      // Backfill seed_identifier for existing sample products
      await sql`
        UPDATE products 
        SET seed_identifier = 'seed-' || COALESCE(seed_industry_id, 'spices_condiments') || '-' || id,
            template_version = '1.0.0'
        WHERE is_sample_seed = TRUE AND seed_identifier IS NULL;
      `;
    }

    // 2. Add seed_identifier & template_version to categories
    if (await checkTable('categories')) {
      await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS seed_identifier VARCHAR(150);`;
      await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS template_version VARCHAR(50) DEFAULT '1.0.0';`;
      try {
        await sql`
          CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_tenant_seed_identifier 
          ON categories(tenant_id, seed_identifier) 
          WHERE seed_identifier IS NOT NULL;
        `;
      } catch (e: any) {
        console.warn('[Migration 018] Partial unique index on categories note:', e.message);
      }

      // Backfill seed_identifier for existing sample categories
      await sql`
        UPDATE categories 
        SET seed_identifier = 'seed-' || COALESCE(seed_industry_id, 'spices_condiments') || '-' || id,
            template_version = '1.0.0'
        WHERE is_sample_seed = TRUE AND seed_identifier IS NULL;
      `;
    }

    // 3. Enhance industry_seed_batches audit table
    if (await checkTable('industry_seed_batches')) {
      await sql`ALTER TABLE industry_seed_batches ADD COLUMN IF NOT EXISTS records_removed INTEGER DEFAULT 0;`;
      await sql`ALTER TABLE industry_seed_batches ADD COLUMN IF NOT EXISTS action VARCHAR(50) DEFAULT 'SWITCH';`;
    }

    // 4. Insert any missing canonical seed templates in PostgreSQL without overwriting existing rows
    if (await checkTable('industry_seed_templates')) {
      const existingRows = await sql`SELECT id FROM industry_seed_templates;`;
      const existingIds = new Set((existingRows || []).map((r: any) => String(r.id)));
      console.log('[Migration 018] Checking canonical industry seed templates for missing entries...');
      for (const profile of Object.values(INDUSTRY_PROFILES)) {
        if (!profile || !profile.id || existingIds.has(profile.id)) continue;
        const categories = generateIndustryCategories(profile);
        const products = generateIndustryProducts(profile, categories);
        const coupons = generateIndustryCoupons(profile);
        const defaults = getIndustryContentDefaults(profile.id as any);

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
            ${JSON.stringify(defaults)},
            '1.0.0',
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO NOTHING;
        `;
      }
    }

    console.log('[Migration 018] Seed duplicate prevention constraints and lifecycle metadata established successfully.');
  }
};
