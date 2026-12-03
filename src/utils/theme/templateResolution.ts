import { TEMPLATE_DEFAULT_PALETTES } from './templatePalettes';

export const DEFAULT_TEMPLATE_ID = 'emerald';

export const BUILTIN_TEMPLATE_IDS = new Set([
  'emerald',
  'minimalist',
  'sage',
  'spice',
  'gold',
  'nordic',
  'amber',
  'royal',
  'ocean',
  'vintage'
]);

const runtimeSiteTemplatesMap = new Map<string, { template_id: string; base_layout: string; settings?: any }>();

export function registerRuntimeSiteTemplates(siteTemplates?: any[] | null): void {
  if (!Array.isArray(siteTemplates)) return;
  for (const t of siteTemplates) {
    if (!t || !t.template_id) continue;
    const tid = String(t.template_id).trim().toLowerCase();
    if (!tid) continue;
    const baseRaw = String(t.base_layout || t.settings?.baseLayout || '').trim().toLowerCase();
    const resolvedBase = BUILTIN_TEMPLATE_IDS.has(baseRaw)
      ? baseRaw
      : (BUILTIN_TEMPLATE_IDS.has(tid) ? tid : DEFAULT_TEMPLATE_ID);
    runtimeSiteTemplatesMap.set(tid, {
      template_id: tid,
      base_layout: resolvedBase,
      settings: t.settings
    });
  }
}

export const TEMPLATE_ALIAS_MAP: Record<string, string> = {
  grocery: 'emerald',
  grocery_grid: 'emerald',
  social: 'sage',
  social_chat: 'sage',
  editorial: 'spice',
  boutique: 'gold',
  classic: 'gold',
  classic_retail: 'gold',
  saffron: 'royal',
  luxury_saffron: 'royal',
  artisan_workshop: 'amber',
  technical_blue: 'ocean',
  ocean_breeze: 'ocean',
  vintage_herb: 'vintage',
  '1': 'emerald',
  '2': 'minimalist',
  '3': 'sage',
  '4': 'spice',
  '5': 'gold',
  '6': 'nordic',
  '7': 'amber',
  '8': 'royal',
  '9': 'ocean',
  '10': 'vintage'
};

export function resolveCanonicalTemplateId(rawId?: string | null, siteTemplates?: any[]): string {
  if (!rawId || typeof rawId !== 'string') return DEFAULT_TEMPLATE_ID;
  const clean = rawId.trim().toLowerCase();
  if (!clean) return DEFAULT_TEMPLATE_ID;
  if (TEMPLATE_ALIAS_MAP[clean]) return TEMPLATE_ALIAS_MAP[clean];
  if (TEMPLATE_DEFAULT_PALETTES[clean]) return clean;
  if (Array.isArray(siteTemplates) && siteTemplates.some((t: any) => String(t?.template_id || '').trim().toLowerCase() === clean)) {
    return clean;
  }
  if (runtimeSiteTemplatesMap.has(clean)) {
    return clean;
  }
  return DEFAULT_TEMPLATE_ID;
}

export function resolveTemplateRenderArchetype(rawId?: string | null, siteTemplates?: any[]): string {
  const canonicalId = resolveCanonicalTemplateId(rawId, siteTemplates);
  if (BUILTIN_TEMPLATE_IDS.has(canonicalId)) return canonicalId;
  const fromArg = Array.isArray(siteTemplates)
    ? siteTemplates.find((t: any) => String(t?.template_id || '').trim().toLowerCase() === canonicalId)
    : undefined;
  const baseCandidate = String(
    fromArg?.base_layout ||
    fromArg?.settings?.baseLayout ||
    runtimeSiteTemplatesMap.get(canonicalId)?.base_layout ||
    DEFAULT_TEMPLATE_ID
  ).trim().toLowerCase();
  return BUILTIN_TEMPLATE_IDS.has(baseCandidate) ? baseCandidate : DEFAULT_TEMPLATE_ID;
}
