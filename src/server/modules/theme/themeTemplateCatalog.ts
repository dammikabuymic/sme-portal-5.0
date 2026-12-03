import { isUseNeon, getNeonSql } from '../../kernel';

export const VALID_TEMPLATES_MAP: Record<string, { canonical: string; number: number; name: string; ref: string }> = {
  emerald: { canonical: 'emerald', number: 1, name: 'High-Density Essentials Grid', ref: 'REF #01' },
  minimalist: { canonical: 'minimalist', number: 2, name: 'Minimalist High-End Showcase', ref: 'REF #02' },
  sage: { canonical: 'sage', number: 3, name: 'Social-First Conversational Catalog', ref: 'REF #03' },
  spice: { canonical: 'spice', number: 4, name: 'The Editorial Storyteller', ref: 'REF #04' },
  gold: { canonical: 'gold', number: 5, name: 'The Classic Dynamic Boutique', ref: 'REF #05' },
  nordic: { canonical: 'nordic', number: 6, name: 'Nordic Raw Harvest Cabin', ref: 'REF #06' },
  amber: { canonical: 'amber', number: 7, name: 'Amber Monospace Laboratory', ref: 'REF #07' },
  royal: { canonical: 'royal', number: 8, name: 'Royal Court Saffron Heritage', ref: 'REF #08' },
  ocean: { canonical: 'ocean', number: 9, name: 'Ocean Breeze Sea Spa', ref: 'REF #09' },
  vintage: { canonical: 'vintage', number: 10, name: 'Vintage Apothecary Catalog', ref: 'REF #10' },
  '1': { canonical: 'emerald', number: 1, name: 'High-Density Essentials Grid', ref: 'REF #01' },
  '2': { canonical: 'minimalist', number: 2, name: 'Minimalist High-End Showcase', ref: 'REF #02' },
  '3': { canonical: 'sage', number: 3, name: 'Social-First Conversational Catalog', ref: 'REF #03' },
  '4': { canonical: 'spice', number: 4, name: 'The Editorial Storyteller', ref: 'REF #04' },
  '5': { canonical: 'gold', number: 5, name: 'The Classic Dynamic Boutique', ref: 'REF #05' },
  '6': { canonical: 'nordic', number: 6, name: 'Nordic Raw Harvest Cabin', ref: 'REF #06' },
  '7': { canonical: 'amber', number: 7, name: 'Amber Monospace Laboratory', ref: 'REF #07' },
  '8': { canonical: 'royal', number: 8, name: 'Royal Court Saffron Heritage', ref: 'REF #08' },
  '9': { canonical: 'ocean', number: 9, name: 'Ocean Breeze Sea Spa', ref: 'REF #09' },
  '10': { canonical: 'vintage', number: 10, name: 'Vintage Apothecary Catalog', ref: 'REF #10' },
  grocery: { canonical: 'emerald', number: 1, name: 'High-Density Essentials Grid', ref: 'REF #01' },
  grocery_grid: { canonical: 'emerald', number: 1, name: 'High-Density Essentials Grid', ref: 'REF #01' },
  social: { canonical: 'sage', number: 3, name: 'Social-First Conversational Catalog', ref: 'REF #03' },
  social_chat: { canonical: 'sage', number: 3, name: 'Social-First Conversational Catalog', ref: 'REF #03' },
  editorial: { canonical: 'spice', number: 4, name: 'The Editorial Storyteller', ref: 'REF #04' },
  boutique: { canonical: 'gold', number: 5, name: 'The Classic Dynamic Boutique', ref: 'REF #05' },
  classic: { canonical: 'gold', number: 5, name: 'The Classic Dynamic Boutique', ref: 'REF #05' },
  classic_retail: { canonical: 'gold', number: 5, name: 'The Classic Dynamic Boutique', ref: 'REF #05' },
  saffron: { canonical: 'royal', number: 8, name: 'Royal Court Saffron Heritage', ref: 'REF #08' },
  luxury_saffron: { canonical: 'royal', number: 8, name: 'Royal Court Saffron Heritage', ref: 'REF #08' },
  artisan_workshop: { canonical: 'amber', number: 7, name: 'Amber Monospace Laboratory', ref: 'REF #07' },
  technical_blue: { canonical: 'ocean', number: 9, name: 'Ocean Breeze Sea Spa', ref: 'REF #09' },
  ocean_breeze: { canonical: 'ocean', number: 9, name: 'Ocean Breeze Sea Spa', ref: 'REF #09' },
  vintage_herb: { canonical: 'vintage', number: 10, name: 'Vintage Apothecary Catalog', ref: 'REF #10' }
};

export function normalizeTemplateId(rawId?: string | null, db?: any): string | null {
  if (!rawId || typeof rawId !== 'string') return null;
  const clean = rawId.trim().toLowerCase();
  if (!clean) return null;
  if (VALID_TEMPLATES_MAP[clean]?.canonical) {
    return VALID_TEMPLATES_MAP[clean].canonical;
  }
  const siteTmpls = Array.isArray(db?.siteTemplates) ? db.siteTemplates : [];
  if (siteTmpls.some((t: any) => String(t?.template_id || '').trim().toLowerCase() === clean)) {
    return clean;
  }
  if (db?.config?.templateSettings && Object.prototype.hasOwnProperty.call(db.config.templateSettings, clean)) {
    return clean;
  }
  return null;
}

export async function resolveTemplateFromDbOrNeon(rawId?: string | null, db?: any): Promise<{
  id: string;
  number: number;
  name: string;
  ref: string;
  baseLayout: string;
} | null> {
  if (!rawId || typeof rawId !== 'string') return null;
  const clean = rawId.trim().toLowerCase();
  if (!clean) return null;
  const builtin = VALID_TEMPLATES_MAP[clean];
  if (builtin) {
    return {
      id: builtin.canonical,
      number: builtin.number,
      name: builtin.name,
      ref: builtin.ref,
      baseLayout: builtin.canonical
    };
  }
  const fromLocal = (db?.siteTemplates || []).find((t: any) => String(t?.template_id || '').trim().toLowerCase() === clean);
  if (fromLocal) {
    return {
      id: clean,
      number: Number(fromLocal.template_number || 11),
      name: fromLocal.template_name || clean,
      ref: fromLocal.template_ref || 'CUSTOM',
      baseLayout: fromLocal.base_layout || fromLocal.settings?.baseLayout || 'emerald'
    };
  }
  if (isUseNeon() && getNeonSql()) {
    try {
      const rows = await getNeonSql()`
        SELECT template_id, template_number, template_name, template_ref, base_layout, settings
        FROM site_templates
        WHERE LOWER(template_id) = ${clean}
        LIMIT 1;
      `;
      if (rows && rows.length > 0) {
        const row = rows[0];
        const parsedSettings = typeof row.settings === 'string' ? (() => { try { return JSON.parse(row.settings); } catch { return {}; } })() : (row.settings || {});
        return {
          id: String(row.template_id).trim().toLowerCase(),
          number: Number(row.template_number || 11),
          name: row.template_name || clean,
          ref: row.template_ref || 'CUSTOM',
          baseLayout: row.base_layout || parsedSettings?.baseLayout || 'emerald'
        };
      }
    } catch {}
  }
  if (db?.config?.templateSettings && Object.prototype.hasOwnProperty.call(db.config.templateSettings, clean)) {
    return {
      id: clean,
      number: 11,
      name: clean,
      ref: 'CUSTOM',
      baseLayout: db.config.templateSettings[clean]?.baseLayout || 'emerald'
    };
  }
  return null;
}
