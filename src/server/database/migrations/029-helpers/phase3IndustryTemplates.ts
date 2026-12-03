import { INDUSTRY_PROFILES, getIndustryContentDefaults } from '../../../../data/industryProfiles';
import {
  generateIndustryCategories,
  generateIndustryProducts,
  generateIndustryCoupons
} from '../../../../utils/industry/industrySeedHelpers';
import { getIndustryFooterDefaults } from '../../../../utils/industry/industryFooterDefaults';
import {
  ID_PREFIX,
  extractDomainCode,
  generateDeterministicSystemId,
  isValidStandardSystemId
} from '../../../../utils/idGenerator';
import type { Migration029Utils } from './shared';

export async function runPhase3IndustrySeedTemplates(sql: any, utils: Migration029Utils): Promise<void> {
  const { tableExists, columnExists, safeExec } = utils;

  // 3. Re-migrate industry_seed_templates to version '1.3.0' with logical IDs
  if (!(await tableExists('industry_seed_templates'))) return;

  await safeExec(async () => {
    const hasIndustryIdCol = await columnExists('industry_seed_templates', 'industry_id');
    const hasIndustryUidCol = await columnExists('industry_seed_templates', 'industry_uid');

    const industryUidBySlug = new Map<string, string>();
    if (hasIndustryUidCol && (await tableExists('industries'))) {
      const indRows = await sql`SELECT id, industry_id FROM industries;`;
      for (const ir of indRows || []) {
        if (ir?.industry_id && ir?.id) {
          industryUidBySlug.set(String(ir.industry_id), String(ir.id));
        }
      }
    }

    const existingTmpls = hasIndustryIdCol
      ? await sql`SELECT id, industry_id, version, system_uid FROM industry_seed_templates;`
      : await sql`SELECT id, version, system_uid FROM industry_seed_templates;`;
    const tmplMap = new Map<string, { version: string; system_uid?: string; id?: string }>(
      (existingTmpls || []).map((r: any) => [
        String(hasIndustryIdCol ? (r.industry_id || r.id) : r.id),
        { version: String(r.version || '1.0.0'), system_uid: r.system_uid, id: r.id }
      ])
    );

    for (const profile of Object.values(INDUSTRY_PROFILES)) {
      if (!profile || !profile.id) continue;
      const indCode = extractDomainCode(profile.id, 'IND', 4);
      const templateUid = generateDeterministicSystemId(ID_PREFIX.INDUSTRY_TEMPLATE, profile.id, indCode);
      const current = tmplMap.get(profile.id);
      if (current?.version === '1.3.0') {
        if (!current.system_uid || !isValidStandardSystemId(String(current.system_uid), ID_PREFIX.INDUSTRY_TEMPLATE)) {
          if (hasIndustryIdCol) {
            await sql`
              UPDATE industry_seed_templates
              SET system_uid = ${templateUid}
              WHERE industry_id = ${profile.id};
            `;
          } else {
            await sql`
              UPDATE industry_seed_templates
              SET system_uid = ${templateUid}
              WHERE id = ${profile.id};
            `;
          }
        }
        continue;
      }

      const categories = generateIndustryCategories(profile);
      const products = generateIndustryProducts(profile, categories);
      const coupons = generateIndustryCoupons(profile);
      const defaults = getIndustryContentDefaults(profile.id as any);
      const footerDefaults = getIndustryFooterDefaults(profile.id, defaults.title, defaults.trustPillars);
      const mergedDefaults = { ...defaults, ...footerDefaults };

      if (hasIndustryIdCol) {
        const canonicalIndMap: Record<string, string> = {
          spices_condiments: 'IND-SPIC-001',
          tea_coffee: 'IND-TEAC-002'
        };
        const indUid = industryUidBySlug.get(profile.id)
          || canonicalIndMap[profile.id]
          || generateDeterministicSystemId(ID_PREFIX.INDUSTRY, profile.id, indCode);
        if (hasIndustryUidCol) {
          await sql`
            INSERT INTO industry_seed_templates (
              system_uid, id, industry_id, industry_uid, group_id, name, description, icon_name, default_unit,
              workflow_type, pricing_model, inventory_model, shipping_workflow,
              hero_badge, hero_slogan, hero_subtext, sample_categories,
              sample_products, sample_coupons, attributes, content_defaults,
              version, updated_at
            ) VALUES (
              ${templateUid},
              ${templateUid},
              ${profile.id},
              ${indUid},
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
              '1.3.0',
              CURRENT_TIMESTAMP
            )
            ON CONFLICT (industry_id) DO UPDATE SET
              system_uid = EXCLUDED.system_uid,
              industry_uid = COALESCE(industry_seed_templates.industry_uid, EXCLUDED.industry_uid),
              sample_categories = EXCLUDED.sample_categories,
              sample_products = EXCLUDED.sample_products,
              sample_coupons = EXCLUDED.sample_coupons,
              version = '1.3.0',
              updated_at = CURRENT_TIMESTAMP;
          `;
        } else {
          await sql`
            INSERT INTO industry_seed_templates (
              system_uid, id, industry_id, group_id, name, description, icon_name, default_unit,
              workflow_type, pricing_model, inventory_model, shipping_workflow,
              hero_badge, hero_slogan, hero_subtext, sample_categories,
              sample_products, sample_coupons, attributes, content_defaults,
              version, updated_at
            ) VALUES (
              ${templateUid},
              ${templateUid},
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
              '1.3.0',
              CURRENT_TIMESTAMP
            )
            ON CONFLICT (industry_id) DO UPDATE SET
              system_uid = EXCLUDED.system_uid,
              sample_categories = EXCLUDED.sample_categories,
              sample_products = EXCLUDED.sample_products,
              sample_coupons = EXCLUDED.sample_coupons,
              version = '1.3.0',
              updated_at = CURRENT_TIMESTAMP;
          `;
        }
      } else {
        await sql`
          INSERT INTO industry_seed_templates (
            system_uid, id, group_id, name, description, icon_name, default_unit,
            workflow_type, pricing_model, inventory_model, shipping_workflow,
            hero_badge, hero_slogan, hero_subtext, sample_categories,
            sample_products, sample_coupons, attributes, content_defaults,
            version, updated_at
          ) VALUES (
            ${templateUid},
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
            '1.3.0',
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO UPDATE SET
            system_uid = EXCLUDED.system_uid,
            sample_categories = EXCLUDED.sample_categories,
            sample_products = EXCLUDED.sample_products,
            sample_coupons = EXCLUDED.sample_coupons,
            version = '1.3.0',
            updated_at = CURRENT_TIMESTAMP;
        `;
      }
    }
  }, 'remigrate industry_seed_templates to 1.3.0');
}
