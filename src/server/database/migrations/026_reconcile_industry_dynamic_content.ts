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

export const migration026ReconcileIndustryDynamicContent: Migration = {
  version: '026',
  name: 'reconcile_industry_dynamic_content',
  up: async (sql: any) => {
    console.log('[Migration 026] Reconciling industry templates, active industry defaults, and compacting stored configs...');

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

    // 1. Backfill merged footer + content defaults on existing industry_seed_templates rows only if missing footer keys
    if (await tableExists('industry_seed_templates')) {
      try {
        const tmplRows = await sql`SELECT id, content_defaults FROM industry_seed_templates;`;
        const tmplMap = new Map<string, any>(
          (tmplRows || []).map((r: any) => [String(r.id), parseRowJson(r.content_defaults)])
        );

        for (const profile of Object.values(INDUSTRY_PROFILES)) {
          if (!profile || !profile.id || !tmplMap.has(profile.id)) continue;
          const existingDefaults = tmplMap.get(profile.id);
          if (existingDefaults && existingDefaults.footerDescription && existingDefaults.footerBrandTagline) {
            continue;
          }
          const defaults = getIndustryContentDefaults(profile.id as any);
          const footerDefaults = getIndustryFooterDefaults(profile.id, defaults.title, defaults.trustPillars);
          const mergedDefaults = { ...defaults, ...footerDefaults };
          await sql`
            UPDATE industry_seed_templates
            SET content_defaults = ${JSON.stringify(mergedDefaults)},
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ${profile.id};
          `;
        }
      } catch (err: any) {
        console.warn('[Migration 026] industry_seed_templates update skipped/deferred:', err.message);
      }
    }

    // 2. Determine authoritative active industry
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

    if (!activeIndustry && (await tableExists('industries'))) {
      try {
        const indRows = await sql`SELECT industry_id FROM industries WHERE is_active = TRUE LIMIT 1;`;
        if (indRows?.[0]?.industry_id) {
          activeIndustry = String(indRows[0].industry_id);
        }
      } catch {}
    }

    // 3. Reconcile & compact store_config rows
    if (await tableExists('store_config')) {
      try {
        const cfgRows = await sql`SELECT id, data FROM store_config;`;
        for (const row of cfgRows || []) {
          const parsed = parseRowJson(row.data);
          if (!parsed || typeof parsed !== 'object') continue;
          const resolvedIndustry = activeIndustry || parsed.industry || parsed.industrySector || 'spices_condiments';
          if (!activeIndustry) activeIndustry = resolvedIndustry;
          parsed.industry = resolvedIndustry;
          parsed.industrySector = resolvedIndustry;
          const normalized = normalizeConfigLocalization(parsed);
          const reconciled = stripTemplateSettingsAliases(reconcileIndustryConfigDefaults(normalized));
          await sql`
            UPDATE store_config
            SET data = ${JSON.stringify(reconciled)}, updated_at = CURRENT_TIMESTAMP
            WHERE id = ${row.id};
          `;
        }
      } catch (err: any) {
        console.warn('[Migration 026] store_config reconciliation skipped/deferred:', err.message);
      }
    }

    // 4. Reconcile & compact store_database snapshot rows
    if (await tableExists('store_database')) {
      try {
        const dbRows = await sql`SELECT id, data FROM store_database;`;
        for (const row of dbRows || []) {
          const parsed = parseRowJson(row.data);
          if (!parsed || typeof parsed !== 'object' || !parsed.config) continue;
          const resolvedIndustry = activeIndustry || parsed.config.industry || parsed.config.industrySector || 'spices_condiments';
          if (!activeIndustry) activeIndustry = resolvedIndustry;
          parsed.config.industry = resolvedIndustry;
          parsed.config.industrySector = resolvedIndustry;
          const normalized = normalizeConfigLocalization(parsed.config);
          parsed.config = stripTemplateSettingsAliases(reconcileIndustryConfigDefaults(normalized));
          await sql`
            UPDATE store_database
            SET data = ${JSON.stringify(parsed)}, updated_at = CURRENT_TIMESTAMP
            WHERE id = ${row.id};
          `;
        }
      } catch (err: any) {
        console.warn('[Migration 026] store_database compaction skipped/deferred:', err.message);
      }
    }

    // 5. Ensure at least one industry row is active in industries lookup
    const finalIndustry = activeIndustry || 'spices_condiments';
    if (await tableExists('industries')) {
      try {
        await sql`
          UPDATE industries
          SET is_active = (industry_id = ${finalIndustry}),
              updated_at = CURRENT_TIMESTAMP;
        `;
      } catch {}
    }

    console.log(`[Migration 026] Completed dynamic industry content reconciliation for '${finalIndustry}'.`);
  }
};
