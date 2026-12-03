import type { IndustryProfile } from '../../data/industry-profiles/types';
import type { IndustryContentDefaults } from '../../data/industry-profiles/industryContentDefaults';

const BUILTIN_KEYS = new Set([
  'emerald', 'minimalist', 'sage', 'spice', 'gold',
  'nordic', 'amber', 'royal', 'ocean', 'vintage'
]);

const ALIAS_KEYS = new Set([
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  'grocery', 'grocery_grid', 'social', 'social_chat',
  'editorial', 'boutique', 'classic', 'classic_retail',
  'saffron', 'luxury_saffron', 'artisan_workshop',
  'technical_blue', 'ocean_breeze', 'vintage_herb'
]);

export function buildIndustryTemplateSettings(
  profile: IndustryProfile,
  defaults: IndustryContentDefaults,
  existingSettings?: Record<string, any> | null,
  siteTemplates?: any[] | null
): any {
  const cleanName = profile.name?.en || 'Enterprise';
  const banner = defaults.heroBannerImage;
  const aboutImg = defaults.aboutImage;

  const shared = {
    title: defaults.title.en,
    description: defaults.description.en,
    heroBannerImage: banner,
    aboutTitle: defaults.aboutTitle.en,
    aboutText: defaults.aboutText.en,
    aboutImage: aboutImg,
    footerDescription: defaults.description.en,
    contactPhone: defaults.contactPhone,
    contactAddress: defaults.contactAddress,
    contactEmail: defaults.contactEmail
  };

  const builtinDefaults: Record<string, any> = {
    emerald: {
      ...shared,
      primaryColor: '#059669',
      secondaryColor: '#047857',
      fontStyle: 'sans',
      promoBannerText: `SPECIAL PRIVILEGE: Claim exclusive seasonal discounts on our certified ${cleanName} collection!`,
      promoBannerEnabled: true,
      promoBannerBg: '#064e3b',
      promoBannerTextColor: '#34d399'
    },
    minimalist: {
      ...shared,
      primaryColor: '#18181b',
      secondaryColor: '#09090b',
      fontStyle: 'sans',
      promoBannerText: `CURATED COLLECTION: Architectural-grade ${cleanName} now available with rapid courier dispatch.`,
      promoBannerEnabled: true,
      promoBannerBg: '#09090b',
      promoBannerTextColor: '#fafafa'
    },
    sage: {
      ...shared,
      primaryColor: '#14533c',
      secondaryColor: '#1e6b4f',
      fontStyle: 'sans',
      promoBannerText: `BOTANICAL RESERVE: Discover our authentic ${cleanName} catalog today.`,
      promoBannerEnabled: true,
      promoBannerBg: '#14533c',
      promoBannerTextColor: '#d1fae5'
    },
    spice: {
      ...shared,
      primaryColor: '#b45309',
      secondaryColor: '#78350f',
      fontStyle: 'serif',
      promoBannerText: `SEASONAL FEATURE: Explore our new season ${cleanName} directly from verified producers.`,
      promoBannerEnabled: true,
      promoBannerBg: '#78350f',
      promoBannerTextColor: '#fde68a'
    },
    gold: {
      ...shared,
      primaryColor: '#b45309',
      secondaryColor: '#78350f',
      fontStyle: 'serif',
      promoBannerText: `SIGNATURE RESERVE: Verified top-tier ${cleanName} with insured delivery guarantees.`,
      promoBannerEnabled: true,
      promoBannerBg: '#1c1917',
      promoBannerTextColor: '#f59e0b'
    },
    nordic: {
      ...shared,
      primaryColor: '#1b4332',
      secondaryColor: '#2d6a4f',
      fontStyle: 'sans',
      promoBannerText: `ESSENTIAL EDITIONS: Simplified and resilient ${cleanName} designed for daily living.`,
      promoBannerEnabled: true,
      promoBannerBg: '#1b4332',
      promoBannerTextColor: '#d8f3dc'
    },
    amber: {
      ...shared,
      primaryColor: '#b45309',
      secondaryColor: '#78350f',
      fontStyle: 'mono',
      promoBannerText: `CRAFT SPECIFICATION: Precision-verified ${cleanName} with full quality assurance.`,
      promoBannerEnabled: true,
      promoBannerBg: '#181612',
      promoBannerTextColor: '#fbbf24'
    },
    royal: {
      ...shared,
      primaryColor: '#b45309',
      secondaryColor: '#4a1c1a',
      fontStyle: 'serif',
      promoBannerText: `ROYAL COURT SELECTION: Supreme Single-Source ${cleanName} exclusively curated for discerning patrons.`,
      promoBannerEnabled: true,
      promoBannerBg: '#2a120d',
      promoBannerTextColor: '#fcd34d'
    },
    ocean: {
      ...shared,
      primaryColor: '#0369a1',
      secondaryColor: '#0f4c81',
      fontStyle: 'sans',
      promoBannerText: `COASTAL RESERVE: Curated ${cleanName} delivered with marine-grade protection islandwide.`,
      promoBannerEnabled: true,
      promoBannerBg: '#082f49',
      promoBannerTextColor: '#7dd3fc'
    },
    vintage: {
      ...shared,
      primaryColor: '#78350f',
      secondaryColor: '#451a03',
      fontStyle: 'serif',
      promoBannerText: `HERITAGE ARCHIVE: Exceptional time-tested ${cleanName} for discerning buyers.`,
      promoBannerEnabled: true,
      promoBannerBg: '#2e1a10',
      promoBannerTextColor: '#fde68a'
    }
  };

  const result: Record<string, any> = {};
  const preserveVisuals = (target: any, prev: any) => {
    if (!prev || typeof prev !== 'object') return target;
    return {
      ...prev,
      ...target,
      ...(prev.primaryColor ? { primaryColor: prev.primaryColor } : {}),
      ...(prev.secondaryColor ? { secondaryColor: prev.secondaryColor } : {}),
      ...(prev.fontStyle ? { fontStyle: prev.fontStyle } : {}),
      ...(prev.lightPalette ? { lightPalette: prev.lightPalette } : {}),
      ...(prev.darkPalette ? { darkPalette: prev.darkPalette } : {}),
      ...(prev.themeMode ? { themeMode: prev.themeMode } : {}),
      ...(prev.footerBg ? { footerBg: prev.footerBg } : {}),
      ...(prev.baseLayout ? { baseLayout: prev.baseLayout } : {})
    };
  };

  for (const [k, def] of Object.entries(builtinDefaults)) {
    result[k] = preserveVisuals(def, existingSettings?.[k]);
  }

  // Preserve & adapt custom/future templates registered in site_templates
  if (Array.isArray(siteTemplates)) {
    for (const tmpl of siteTemplates) {
      const tid = String(tmpl?.template_id || '').trim().toLowerCase();
      if (!tid || BUILTIN_KEYS.has(tid) || ALIAS_KEYS.has(tid)) continue;
      const baseArchetype = String(tmpl?.base_layout || tmpl?.settings?.baseLayout || 'emerald').trim().toLowerCase();
      const baseTemplate = builtinDefaults[baseArchetype] || builtinDefaults.emerald;
      const customBase = {
        ...baseTemplate,
        ...(tmpl?.settings && typeof tmpl.settings === 'object' ? tmpl.settings : {}),
        ...shared,
        promoBannerText: baseTemplate.promoBannerText,
        baseLayout: BUILTIN_KEYS.has(baseArchetype) ? baseArchetype : 'emerald'
      };
      result[tid] = preserveVisuals(customBase, existingSettings?.[tid]);
    }
  }

  // Preserve any custom template keys already present in existingSettings
  if (existingSettings && typeof existingSettings === 'object') {
    for (const [k, prev] of Object.entries(existingSettings)) {
      if (BUILTIN_KEYS.has(k) || ALIAS_KEYS.has(k) || result[k] || !prev || typeof prev !== 'object') continue;
      const baseArchetype = String(prev.baseLayout || 'emerald').trim().toLowerCase();
      const baseTemplate = builtinDefaults[baseArchetype] || builtinDefaults.emerald;
      result[k] = preserveVisuals({ ...baseTemplate, ...shared, promoBannerText: baseTemplate.promoBannerText }, prev);
    }
  }

  return result;
}
