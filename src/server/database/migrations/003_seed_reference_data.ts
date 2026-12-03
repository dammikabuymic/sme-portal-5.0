import { Migration } from '../migrations';
import { INDUSTRY_PROFILES } from '../../../data/industryProfiles';
import { INITIAL_DATABASE } from '../../../data';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  ID_PREFIX,
  extractDomainCode,
  generateDeterministicSystemId,
  generateStoreConfigId
} from '../../../utils/idGenerator';
import { CANONICAL_INDUSTRY_UID_MAP } from '../seedManifest';

export const migration003ReferenceData: Migration = {
  version: '003',
  name: 'seed_reference_data',
  up: async (sql: any) => {
    const columnExists = async (tableName: string, columnName: string): Promise<boolean> => {
      try {
        const rows = await sql`
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = ${tableName} AND column_name = ${columnName}
          LIMIT 1;
        `;
        return Array.isArray(rows) && rows.length > 0;
      } catch {
        return false;
      }
    };

    // 1. Seed site_templates reference data
    console.log('[Migration 003] Verifying site_templates reference data...');
    const tmplCountResult = await sql`SELECT COUNT(*)::integer as count FROM site_templates`;
    if ((tmplCountResult[0]?.count || 0) === 0) {
      console.log('[Migration 003] Seeding site_templates...');
      const hasTemplateIdPk = await columnExists('site_templates', 'id');
      const templateList = [
        { num: 1, uid: 'TPL-01-EMR', id: 'emerald', name: 'High-Density Essentials Grid', ref: 'REF #01', desc: 'High-density retail grid with vibrant green emerald theme' },
        { num: 2, uid: 'TPL-02-MIN', id: 'minimalist', name: 'Minimalist High-End Showcase', ref: 'REF #02', desc: 'Monochrome brutalist typography grid with sharp borders' },
        { num: 3, uid: 'TPL-03-SAG', id: 'sage', name: 'Social-First Conversational Catalog', ref: 'REF #03', desc: 'Soft sage green conversational layout with rounded pills and quick social chat' },
        { num: 4, uid: 'TPL-04-SPC', id: 'spice', name: 'The Editorial Storyteller', ref: 'REF #04', desc: 'Warm cinnamon and spice editorial magazine showcase' },
        { num: 5, uid: 'TPL-05-GLD', id: 'gold', name: 'The Classic Dynamic Boutique', ref: 'REF #05', desc: 'Luxurious obsidian black & gold traditional retail experience' },
        { num: 6, uid: 'TPL-06-NRD', id: 'nordic', name: 'Nordic Raw Harvest Cabin', ref: 'REF #06', desc: 'Raw wood, clean minimalist Scandinavian harvest layout' },
        { num: 7, uid: 'TPL-07-AMB', id: 'amber', name: 'Amber Monospace Laboratory', ref: 'REF #07', desc: 'Technical lab monospace data layout with rich amber highlights' },
        { num: 8, uid: 'TPL-08-RYL', id: 'royal', name: 'Royal Court Saffron Heritage', ref: 'REF #08', desc: 'Majestic saffron & royal court luxury heritage portal' },
        { num: 9, uid: 'TPL-09-OCN', id: 'ocean', name: 'Ocean Breeze Sea Spa', ref: 'REF #09', desc: 'Calming sea spa teal & aquamarine wellness catalog' },
        { num: 10, uid: 'TPL-10-VNT', id: 'vintage', name: 'Vintage Apothecary Catalog', ref: 'REF #10', desc: 'Classic parchment & apothecary botanical remedies showcase' }
      ];

      for (const tmpl of templateList) {
        const isActive = tmpl.id === 'emerald';
        if (hasTemplateIdPk) {
          await sql`
            INSERT INTO site_templates (id, template_id, template_number, template_name, template_ref, description, is_active, settings, content_config, updated_at)
            VALUES (
              ${tmpl.uid},
              ${tmpl.id},
              ${tmpl.num},
              ${tmpl.name},
              ${tmpl.ref},
              ${tmpl.desc},
              ${isActive},
              '{}'::jsonb,
              '{}'::jsonb,
              CURRENT_TIMESTAMP
            )
            ON CONFLICT (template_id) DO NOTHING;
          `;
        } else {
          await sql`
            INSERT INTO site_templates (template_id, template_number, template_name, template_ref, description, is_active, settings, content_config, updated_at)
            VALUES (
              ${tmpl.id},
              ${tmpl.num},
              ${tmpl.name},
              ${tmpl.ref},
              ${tmpl.desc},
              ${isActive},
              '{}'::jsonb,
              '{}'::jsonb,
              CURRENT_TIMESTAMP
            )
            ON CONFLICT (template_id) DO NOTHING;
          `;
        }
      }
    }

    // 2. Seed industries & industry_product_attributes reference data
    console.log('[Migration 003] Verifying industries reference data...');
    const indCountResult = await sql`SELECT COUNT(*)::integer as count FROM industries`;
    if ((indCountResult[0]?.count || 0) === 0) {
      console.log('[Migration 003] Seeding industries & attributes...');
      const hasIndustryIdPk = await columnExists('industries', 'id');
      const hasIndustrySysUid = await columnExists('industries', 'system_uid');
      const hasAttrIdPk = await columnExists('industry_product_attributes', 'id');
      const hasAttrIndUid = await columnExists('industry_product_attributes', 'industry_uid');

      for (const profile of Object.values(INDUSTRY_PROFILES)) {
        const isActive = profile.id === 'spices_condiments';
        const indUid = CANONICAL_INDUSTRY_UID_MAP[profile.id] || generateDeterministicSystemId(ID_PREFIX.INDUSTRY, profile.id, extractDomainCode(profile.id, 'IND', 4));

        if (hasIndustryIdPk && hasIndustrySysUid) {
          await sql`
            INSERT INTO industries (id, system_uid, industry_id, name, description, icon_name, default_unit, is_active, hero_badge, hero_slogan, hero_subtext, sample_categories, sample_products, updated_at)
            VALUES (
              ${indUid},
              ${indUid},
              ${profile.id},
              ${JSON.stringify(profile.name)},
              ${JSON.stringify(profile.description)},
              ${profile.iconName},
              ${profile.defaultUnit},
              ${isActive},
              ${JSON.stringify(profile.heroBadge)},
              ${JSON.stringify(profile.heroSlogan)},
              ${JSON.stringify(profile.heroSubtext)},
              ${JSON.stringify(profile.sampleCategories)},
              ${JSON.stringify(profile.sampleProducts)},
              CURRENT_TIMESTAMP
            )
            ON CONFLICT (industry_id) DO NOTHING;
          `;
        } else {
          await sql`
            INSERT INTO industries (industry_id, name, description, icon_name, default_unit, is_active, hero_badge, hero_slogan, hero_subtext, sample_categories, sample_products, updated_at)
            VALUES (
              ${profile.id},
              ${JSON.stringify(profile.name)},
              ${JSON.stringify(profile.description)},
              ${profile.iconName},
              ${profile.defaultUnit},
              ${isActive},
              ${JSON.stringify(profile.heroBadge)},
              ${JSON.stringify(profile.heroSlogan)},
              ${JSON.stringify(profile.heroSubtext)},
              ${JSON.stringify(profile.sampleCategories)},
              ${JSON.stringify(profile.sampleProducts)},
              CURRENT_TIMESTAMP
            )
            ON CONFLICT (industry_id) DO NOTHING;
          `;
        }

        for (const attr of profile.attributes) {
          const attrKeyLegacy = `${profile.id}_attr_${attr.key}`;
          const attrUid = generateDeterministicSystemId(ID_PREFIX.ATTRIBUTE, attrKeyLegacy, extractDomainCode(profile.id, 'ATR', 4));
          if (hasAttrIdPk && hasAttrIndUid) {
            await sql`
              INSERT INTO industry_product_attributes (id, system_uid, attribute_id, industry_uid, industry_id, attribute_key, attribute_label, attribute_type, options, placeholder, unit)
              VALUES (
                ${attrUid},
                ${attrUid},
                ${attrUid},
                ${indUid},
                ${profile.id},
                ${attr.key},
                ${JSON.stringify(attr.label)},
                ${attr.type},
                ${JSON.stringify(attr.options || [])},
                ${attr.placeholder || null},
                ${attr.unit || null}
              )
              ON CONFLICT (attribute_id) DO NOTHING;
            `;
          } else {
            await sql`
              INSERT INTO industry_product_attributes (attribute_id, industry_id, attribute_key, attribute_label, attribute_type, options, placeholder, unit)
              VALUES (
                ${attrKeyLegacy},
                ${profile.id},
                ${attr.key},
                ${JSON.stringify(attr.label)},
                ${attr.type},
                ${JSON.stringify(attr.options || [])},
                ${attr.placeholder || null},
                ${attr.unit || null}
              )
              ON CONFLICT (attribute_id) DO NOTHING;
            `;
          }
        }
      }
    }

    // 3. Seed initial store_config with footer and navigation seed data
    console.log('[Migration 003] Seeding store_config with footer and navigation defaults...');
    const hasStoreKey = await columnExists('store_config', 'store_key');
    if (hasStoreKey) {
      await sql`
        INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
        VALUES (${generateStoreConfigId('default')}, 'default', ${CANONICAL_DEFAULT_TENANT_ID}, ${JSON.stringify(INITIAL_DATABASE.config)}, CURRENT_TIMESTAMP)
        ON CONFLICT (store_key) DO NOTHING;
      `;
    } else {
      await sql`
        INSERT INTO store_config (id, data, updated_at)
        VALUES ('default', ${JSON.stringify(INITIAL_DATABASE.config)}, CURRENT_TIMESTAMP)
        ON CONFLICT (id) DO NOTHING;
      `;
    }
  }
};
