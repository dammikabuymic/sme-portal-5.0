import { Migration } from '../migrations';
import { INDUSTRY_PROFILES, getIndustryContentDefaults } from '../../../data/industryProfiles';
import {
  getIndustryFooterDefaults,
  reconcileIndustryConfigDefaults,
  stripTemplateSettingsAliases
} from '../../../utils/industry/industryFooterDefaults';
import { normalizeConfigLocalization } from '../../../utils/configLocalizationNormalizer';

function parseRowJson(val: any): any {
  if (!val) return null;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return null;
  }
}

const BUILTIN_TEMPLATE_IDS = new Set([
  'emerald', 'minimalist', 'sage', 'spice', 'gold',
  'nordic', 'amber', 'royal', 'ocean', 'vintage'
]);

export const migration033IndustryContentSyncAndExtensibility: Migration = {
  version: '033',
  name: 'industry_content_sync_and_extensibility',
  up: async (sql: any) => {
    console.log('[Migration 033] Adding site_templates.base_layout and reconciling industry content/image defaults...');

    const tableExists = async (tableName: string): Promise<boolean> => {
      try {
        const rows = await sql`
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = ${tableName}
          LIMIT 1;
        `;
        return Array.isArray(rows) && rows.length > 0;
      } catch {
        return false;
      }
    };

    // 1. Add base_layout column to site_templates so future custom templates declare their render archetype
    if (await tableExists('site_templates')) {
      try {
        await sql`ALTER TABLE site_templates ADD COLUMN IF NOT EXISTS base_layout VARCHAR(100) DEFAULT 'emerald';`;
      } catch {}
      try {
        const rows = await sql`SELECT id, template_id, base_layout, settings FROM site_templates;`;
        for (const row of rows || []) {
          const tid = String(row.template_id || '').trim().toLowerCase();
          const settingsObj = parseRowJson(row.settings) || {};
          const resolvedBase = row.base_layout || (BUILTIN_TEMPLATE_IDS.has(tid) ? tid : settingsObj?.baseLayout || 'emerald');
          if (!row.base_layout) {
            try {
              await sql`
                UPDATE site_templates
                SET base_layout = ${resolvedBase}, updated_at = CURRENT_TIMESTAMP
                WHERE id = ${row.id};
              `;
            } catch {}
          }
        }
      } catch {}
    }

    // 2. Refresh industry_seed_templates content_defaults (including aboutImageUrl, heroBannerImage, homePromoBannerImg, heroSlides)
    if (await tableExists('industry_seed_templates')) {
      try {
        const colRows = await sql`
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'industry_seed_templates' AND column_name = 'industry_id'
          LIMIT 1;
        `;
        const hasIndustryIdCol = Array.isArray(colRows) && colRows.length > 0;
        const tmplRows = hasIndustryIdCol
          ? await sql`SELECT id, industry_id, content_defaults FROM industry_seed_templates;`
          : await sql`SELECT id, content_defaults FROM industry_seed_templates;`;
        const rowByIndustry = new Map<string, any>();
        for (const r of tmplRows || []) {
          const slug = String((hasIndustryIdCol ? r.industry_id : null) || r.id || '');
          if (slug) rowByIndustry.set(slug, r);
        }

        for (const profile of Object.values(INDUSTRY_PROFILES)) {
          if (!profile || !profile.id) continue;
          const row = rowByIndustry.get(profile.id);
          if (!row) continue;

          const existingDefaults = parseRowJson(row.content_defaults) || {};
          const defaults = getIndustryContentDefaults(profile.id as any);
          const footerDefaults = getIndustryFooterDefaults(profile.id, defaults.title, defaults.trustPillars);

          const mergedDefaults = {
            ...defaults,
            ...footerDefaults,
            ...existingDefaults,
            heroBannerImage: existingDefaults.heroBannerImage || defaults.heroBannerImage,
            homePromoBannerImg: existingDefaults.homePromoBannerImg || defaults.homePromoBannerImg,
            aboutImage: existingDefaults.aboutImage || defaults.aboutImage,
            aboutImageUrl: existingDefaults.aboutImageUrl || existingDefaults.aboutImage || defaults.aboutImage,
            heroSlides:
              Array.isArray(existingDefaults.heroSlides) && existingDefaults.heroSlides.length > 0
                ? existingDefaults.heroSlides
                : footerDefaults.heroSlides
          };

          await sql`
            UPDATE industry_seed_templates
            SET hero_badge = COALESCE(hero_badge, ${JSON.stringify(profile.heroBadge || defaults.heroBadge)}),
                hero_slogan = COALESCE(hero_slogan, ${JSON.stringify(profile.heroSlogan || defaults.heroSlogan)}),
                hero_subtext = COALESCE(hero_subtext, ${JSON.stringify(profile.heroSubtext || defaults.heroSubtext)}),
                content_defaults = ${JSON.stringify(mergedDefaults)},
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ${row.id};
          `;
        }
      } catch (err: any) {
        console.warn('[Migration 033] industry_seed_templates content sync deferred:', err?.message);
      }
    }

    // 3. Reconcile aboutImageUrl and industry defaults in store_config and store_database
    let activeIndustry = '';
    if (await tableExists('system_configuration')) {
      try {
        const sysRows = await sql`
          SELECT config_key, config_value
          FROM system_configuration
          WHERE config_key IN ('industry', 'industry_sector');
        `;
        const indRow = (sysRows || []).find((r: any) => r.config_key === 'industry' && r.config_value)
          || (sysRows || []).find((r: any) => r.config_key === 'industry_sector' && r.config_value);
        if (indRow?.config_value) {
          activeIndustry = String(indRow.config_value);
        }
      } catch {}
    }

    if (await tableExists('store_config')) {
      try {
        const cfgRows = await sql`SELECT id, data FROM store_config;`;
        for (const row of cfgRows || []) {
          const parsed = parseRowJson(row.data);
          if (!parsed || typeof parsed !== 'object') continue;
          const resolvedInd = activeIndustry || parsed.industry || parsed.industrySector || 'spices_condiments';
          const defaults = getIndustryContentDefaults(resolvedInd as any);
          parsed.industry = resolvedInd;
          parsed.industrySector = resolvedInd;
          if (!parsed.aboutImage) parsed.aboutImage = defaults.aboutImage;
          if (!parsed.aboutImageUrl || (resolvedInd !== 'spices_condiments' && String(parsed.aboutImageUrl).includes('1596040033229'))) {
            parsed.aboutImageUrl = parsed.aboutImage;
          }
          if (!parsed.heroBannerImage || (resolvedInd !== 'spices_condiments' && String(parsed.heroBannerImage).includes('1596040033229'))) {
            parsed.heroBannerImage = defaults.heroBannerImage;
          }
          if (!parsed.homePromoBannerImg || (resolvedInd !== 'spices_condiments' && String(parsed.homePromoBannerImg).includes('1509358271058'))) {
            parsed.homePromoBannerImg = defaults.homePromoBannerImg;
          }
          const normalized = normalizeConfigLocalization(parsed);
          const reconciled = stripTemplateSettingsAliases(reconcileIndustryConfigDefaults(normalized));
          await sql`
            UPDATE store_config
            SET data = ${JSON.stringify(reconciled)}, updated_at = CURRENT_TIMESTAMP
            WHERE id = ${row.id};
          `;
        }
      } catch (err: any) {
        console.warn('[Migration 033] store_config sync deferred:', err?.message);
      }
    }

    if (await tableExists('store_database')) {
      try {
        const dbRows = await sql`SELECT id, data FROM store_database;`;
        for (const row of dbRows || []) {
          const parsed = parseRowJson(row.data);
          if (!parsed || typeof parsed !== 'object' || !parsed.config) continue;
          const resolvedInd = activeIndustry || parsed.config.industry || parsed.config.industrySector || 'spices_condiments';
          const defaults = getIndustryContentDefaults(resolvedInd as any);
          parsed.config.industry = resolvedInd;
          parsed.config.industrySector = resolvedInd;
          if (!parsed.config.aboutImage) parsed.config.aboutImage = defaults.aboutImage;
          if (!parsed.config.aboutImageUrl || (resolvedInd !== 'spices_condiments' && String(parsed.config.aboutImageUrl).includes('1596040033229'))) {
            parsed.config.aboutImageUrl = parsed.config.aboutImage;
          }
          if (!parsed.config.heroBannerImage || (resolvedInd !== 'spices_condiments' && String(parsed.config.heroBannerImage).includes('1596040033229'))) {
            parsed.config.heroBannerImage = defaults.heroBannerImage;
          }
          if (!parsed.config.homePromoBannerImg || (resolvedInd !== 'spices_condiments' && String(parsed.config.homePromoBannerImg).includes('1509358271058'))) {
            parsed.config.homePromoBannerImg = defaults.homePromoBannerImg;
          }
          const normalized = normalizeConfigLocalization(parsed.config);
          parsed.config = stripTemplateSettingsAliases(reconcileIndustryConfigDefaults(normalized));
          await sql`
            UPDATE store_database
            SET data = ${JSON.stringify(parsed)}, updated_at = CURRENT_TIMESTAMP
            WHERE id = ${row.id};
          `;
        }
      } catch (err: any) {
        console.warn('[Migration 033] store_database sync deferred:', err?.message);
      }
    }

    console.log('[Migration 033] Completed industry content sync and extensibility migration.');
  }
};
