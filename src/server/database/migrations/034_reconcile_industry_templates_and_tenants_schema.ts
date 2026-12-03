import { Migration } from '../migrations';
import { INDUSTRY_PROFILES, getIndustryContentDefaults } from '../../../data/industryProfiles';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';

function parseRowJson(val: any): any {
  if (!val) return null;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return null;
  }
}

export const migration034ReconcileIndustryTemplatesAndTenantsSchema: Migration = {
  version: '034',
  name: 'reconcile_industry_templates_and_tenants_schema',
  up: async (sql: any) => {
    console.log('[Migration 034] Reconciling tenants.status, industry_seed_templates.industry_id, and industry_seed_batches.industry_uid...');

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

    // 1. Ensure tenants.status exists (created by 03_merchant.sql, omitted by early 008 migration)
    if (await tableExists('tenants')) {
      if (!(await columnExists('tenants', 'status'))) {
        try {
          await sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'active';`;
        } catch {}
      }
    }

    // 2. Ensure industry_seed_batches.industry_uid exists (created by 04_catalog.sql, omitted by early 017 migration)
    if (await tableExists('industry_seed_batches')) {
      if (!(await columnExists('industry_seed_batches', 'industry_uid'))) {
        try {
          await sql`ALTER TABLE industry_seed_batches ADD COLUMN IF NOT EXISTS industry_uid VARCHAR(100);`;
        } catch {}
      }
    }

    // 3. Ensure industry_seed_templates.industry_id & industry_uid exist and backfill content_defaults if deferred by 033
    if (await tableExists('industry_seed_templates')) {
      if (!(await columnExists('industry_seed_templates', 'industry_id'))) {
        try {
          await sql`ALTER TABLE industry_seed_templates ADD COLUMN IF NOT EXISTS industry_id VARCHAR(100);`;
        } catch {}
      }
      if (!(await columnExists('industry_seed_templates', 'industry_uid'))) {
        try {
          await sql`ALTER TABLE industry_seed_templates ADD COLUMN IF NOT EXISTS industry_uid VARCHAR(100);`;
        } catch {}
      }

      try {
        await sql`
          UPDATE industry_seed_templates
          SET industry_id = id
          WHERE industry_id IS NULL AND id NOT LIKE 'INDT-%';
        `;
      } catch {}

      try {
        await sql`CREATE INDEX IF NOT EXISTS idx_industry_seed_templates_industry_id ON industry_seed_templates(industry_id);`;
      } catch {}

      try {
        const rows = await sql`SELECT id, industry_id, content_defaults FROM industry_seed_templates;`;
        const rowByIndustry = new Map<string, any>();
        for (const r of rows || []) {
          const slug = String(r.industry_id || r.id || '');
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
            SET industry_id = COALESCE(industry_id, ${profile.id}),
                hero_badge = COALESCE(hero_badge, ${JSON.stringify(profile.heroBadge || defaults.heroBadge)}),
                hero_slogan = COALESCE(hero_slogan, ${JSON.stringify(profile.heroSlogan || defaults.heroSlogan)}),
                hero_subtext = COALESCE(hero_subtext, ${JSON.stringify(profile.heroSubtext || defaults.heroSubtext)}),
                content_defaults = ${JSON.stringify(mergedDefaults)},
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ${row.id};
          `;
        }
      } catch (err: any) {
        console.warn('[Migration 034] industry_seed_templates backfill note:', err?.message);
      }
    }

    console.log('[Migration 034] Completed schema reconciliation for tenants and industry_seed_templates.');
  }
};
