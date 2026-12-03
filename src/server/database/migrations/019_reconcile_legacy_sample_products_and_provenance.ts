import { Migration } from '../migrations';
import { INDUSTRY_PROFILES, getIndustryContentDefaults } from '../../../data/industryProfiles';
import { 
  generateIndustryCategories, 
  generateIndustryProducts, 
  generateIndustryCoupons 
} from '../../../utils/industry/industrySeedHelpers';

export const LEGACY_SAMPLE_PRODUCT_IDS = [
  'prod-blacktea',
  'prod-cinnamon-oil',
  'prod-curry-powder',
  'prod-ginger-tea',
  'prod-greentea',
  'prod-vanilla-beans',
  'prod-white-tea',
  'prod-wild-honey',
  'prod-cinnamon',
  'prod-cardamom',
  'prod-cloves',
  'prod-peppercorn',
  'prod-turmeric',
  'prod-moringa',
  'prod-ashwagandha'
];

export const LEGACY_SAMPLE_PRODUCT_SKUS = [
  'OM-TE-BLK-04',
  'OEM-TE-BLK-04',
  'OM-OL-CIN-11',
  'OM-OL-CIM-11',
  'OM-SP-CUR-13',
  'OM-TE-GNG-16',
  'OM-TE-GRN-09',
  'OM-SP-VAN-14',
  'OM-TE-WHT-12',
  'OM-HO-HON-10',
  'OM-SP-CIN-01',
  'OM-SP-CRD-02',
  'OM-SP-CLV-03',
  'OM-SP-PEP-06',
  'OM-SP-TUR-08',
  'OM-WE-MOR-05',
  'OM-WE-ASH-15'
];

export const LEGACY_SAMPLE_PRODUCT_NAMES = [
  'pure loan black tea op',
  'pure ceylon black tea op',
  'ceylon cinnamon bark essential oil',
  'traditional rosted ceylon curry powder',
  'traditional roasted ceylon curry powder',
  'spiced organic ginger infusion tea',
  'organic ceylon green tea',
  'organic ceylon bourbon vanilla pods',
  'silver needle ceylon white tea',
  'pure white knuckles bee honey',
  'pure wild knuckles bee honey'
];

export const migration019ReconcileLegacySampleProducts: Migration = {
  version: '019',
  name: 'reconcile_legacy_sample_products_and_provenance',
  up: async (sql: any) => {
    console.log('[Migration 019] Reconciling legacy sample products, provenance, and canonical seed templates...');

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

    // 1. Reconcile existing database rows that have explicit sample provenance
    if (await checkTable('products')) {
      console.log('[Migration 019] Reconciling sample seed data with explicit provenance...');
      // Safe provenance update: Only target records that already carry confirmed sample provenance,
      // and NEVER touch customized or merchant-created products or products with ambiguous provenance.
      await sql`
        UPDATE products 
        SET is_sample_seed = TRUE,
            is_customized = FALSE,
            seed_industry_id = COALESCE(seed_industry_id, 'spices_condiments'),
            seed_identifier = COALESCE(seed_identifier, 'seed-spices_condiments-' || id),
            template_version = '1.1.0',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ANY(${LEGACY_SAMPLE_PRODUCT_IDS})
          AND is_customized = FALSE
          AND is_sample_seed = TRUE
          AND (seed_identifier IS NOT NULL OR seed_industry_id IS NOT NULL);
      `;
      // Note: Migration 019 preserves all ambiguous records and real merchant products.
      // Destructive removals are strictly handled via auditable, authorized administrative endpoints.
    }

    // 3. Synchronize canonical industry_seed_templates only for missing rows or pre-1.1.0 versions
    if (await checkTable('industry_seed_templates')) {
      const existingRows = await sql`SELECT id, version FROM industry_seed_templates;`;
      const existingVersionMap = new Map<string, string>(
        (existingRows || []).map((r: any) => [String(r.id), String(r.version || '')])
      );
      console.log('[Migration 019] Checking canonical industry seed templates for v1.1.0 alignment...');
      for (const profile of Object.values(INDUSTRY_PROFILES)) {
        if (!profile || !profile.id) continue;
        const currentVer = existingVersionMap.get(profile.id);
        if (currentVer === '1.1.0') continue;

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
            ${JSON.stringify(defaults || {})},
            '1.1.0',
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO UPDATE SET
            group_id = EXCLUDED.group_id,
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            icon_name = EXCLUDED.icon_name,
            default_unit = EXCLUDED.default_unit,
            workflow_type = EXCLUDED.workflow_type,
            pricing_model = EXCLUDED.pricing_model,
            inventory_model = EXCLUDED.inventory_model,
            shipping_workflow = EXCLUDED.shipping_workflow,
            hero_badge = EXCLUDED.hero_badge,
            hero_slogan = EXCLUDED.hero_slogan,
            hero_subtext = EXCLUDED.hero_subtext,
            sample_categories = EXCLUDED.sample_categories,
            sample_products = EXCLUDED.sample_products,
            sample_coupons = EXCLUDED.sample_coupons,
            attributes = EXCLUDED.attributes,
            content_defaults = EXCLUDED.content_defaults,
            version = '1.1.0',
            updated_at = CURRENT_TIMESTAMP
          WHERE industry_seed_templates.version IS DISTINCT FROM '1.1.0';
        `;
      }
    }

    console.log('[Migration 019] Reconciled legacy sample products and canonical seed templates successfully.');
  }
};
