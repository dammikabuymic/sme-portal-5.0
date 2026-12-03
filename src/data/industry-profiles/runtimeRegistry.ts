import { IndustryProfile, IndustryType, MasterIndustryGroup } from './types';
import { MASTER_INDUSTRY_GROUPS } from './masterGroups';

const runtimeTemplateRegistry = new Map<string, any>();

function safeParseMaybeJson(val: any, fallback: any = undefined): any {
  if (val === undefined || val === null) return fallback;
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return fallback !== undefined ? fallback : val;
    }
  }
  return val;
}

export function normalizeRuntimeIndustryRecord(raw: any): any | null {
  if (!raw || typeof raw !== 'object') return null;
  const rawSlug = raw.industry_id || raw.id;
  if (!rawSlug || typeof rawSlug !== 'string') return null;
  const id = rawSlug.trim();
  if (!id) return null;

  const cleanTitle = id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const parsedName = safeParseMaybeJson(raw.name);
  const nameObj =
    typeof parsedName === 'object' && parsedName !== null
      ? parsedName
      : { en: typeof parsedName === 'string' && parsedName ? parsedName : cleanTitle };

  const parsedDesc = safeParseMaybeJson(raw.description);
  const descObj =
    typeof parsedDesc === 'object' && parsedDesc !== null
      ? parsedDesc
      : { en: typeof parsedDesc === 'string' ? parsedDesc : `Curated ${cleanTitle} collection.` };

  return {
    ...raw,
    id,
    industry_id: id,
    group_id: raw.group_id || raw.group || 'RETAIL & OCCASION',
    name: nameObj,
    description: descObj,
    icon_name: raw.icon_name || raw.iconName || 'ShoppingBag',
    default_unit: raw.default_unit || raw.defaultUnit || 'Unit',
    workflow_type: raw.workflow_type || raw.workflowType || 'ecommerce',
    pricing_model: raw.pricing_model || raw.pricingModel || 'Fixed Unit Price',
    inventory_model: raw.inventory_model || raw.inventoryModel || 'Standard Inventory',
    shipping_workflow: raw.shipping_workflow || raw.shippingOrBookingWorkflow || 'Standard Delivery',
    hero_badge: safeParseMaybeJson(raw.hero_badge ?? raw.heroBadge),
    hero_slogan: safeParseMaybeJson(raw.hero_slogan ?? raw.heroSlogan),
    hero_subtext: safeParseMaybeJson(raw.hero_subtext ?? raw.heroSubtext),
    sample_categories: safeParseMaybeJson(raw.sample_categories ?? raw.sampleCategories, []),
    sample_products: safeParseMaybeJson(raw.sample_products ?? raw.sampleProducts, []),
    sample_coupons: safeParseMaybeJson(raw.sample_coupons ?? raw.sampleCoupons, []),
    attributes: safeParseMaybeJson(raw.attributes, []),
    content_defaults: safeParseMaybeJson(raw.content_defaults ?? raw.contentDefaults, null),
    version: raw.version || '1.0.0'
  };
}

export function registerRuntimeIndustryTemplates(templates?: any[] | null): void {
  if (!Array.isArray(templates)) return;
  for (const raw of templates) {
    const normalized = normalizeRuntimeIndustryRecord(raw);
    if (!normalized) continue;
    const existing = runtimeTemplateRegistry.get(normalized.id);
    runtimeTemplateRegistry.set(normalized.id, existing ? { ...existing, ...normalized } : normalized);
  }
}

export function getRuntimeIndustryTemplate(industryId?: string | null): any | null {
  if (!industryId || typeof industryId !== 'string') return null;
  const clean = industryId.trim();
  return runtimeTemplateRegistry.get(clean) || null;
}

export function listRuntimeIndustryTemplates(): any[] {
  return Array.from(runtimeTemplateRegistry.values());
}

export function clearRuntimeIndustryTemplates(): void {
  runtimeTemplateRegistry.clear();
}

export function synthesizeNeutralProfile(industryId: string): IndustryProfile {
  const cleanId = (industryId || 'custom_store').trim();
  const cleanName = cleanId.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  const defaultGroup: MasterIndustryGroup | undefined = MASTER_INDUSTRY_GROUPS[0];
  return {
    id: cleanId as IndustryType,
    group: (defaultGroup?.id || 'RETAIL & OCCASION') as any,
    groupName: defaultGroup?.name || { en: 'Retail & Specialty Commerce', si: 'වෙළඳ සහ විශේෂිත භාණ්ඩ', ta: 'சில்லறை மற்றும் சிறப்பு வணிகம்' },
    name: { en: cleanName, si: cleanName, ta: cleanName },
    description: {
      en: `Specialized catalog and commerce solutions for ${cleanName.toLowerCase()}.`,
      si: `${cleanName} සඳහා විශේෂිත නිෂ්පාදන සහ සේවා එකතුව.`,
      ta: `${cleanName} துறைக்கான சிறப்பு தயாரிப்புகள் மற்றும் சேவைகள்.`
    },
    iconName: 'ShoppingBag',
    defaultUnit: 'Unit',
    workflowType: 'ecommerce',
    pricingModel: 'Fixed Unit Price',
    inventoryModel: 'Standard Inventory',
    shippingOrBookingWorkflow: 'Standard Delivery',
    attributes: [],
    heroBadge: {
      en: `Verified ${cleanName} Storefront`,
      si: `සහතිකලත් ${cleanName} අලෙවිසැල`,
      ta: `சான்றளிக்கப்பட்ட ${cleanName} அங்காடி`
    },
    heroSlogan: {
      en: `Curated ${cleanName} Collection & Islandwide Service`,
      si: `උසස් තත්ත්වයේ ${cleanName} නිෂ්පාදන එකතුව`,
      ta: `உயர்தர ${cleanName} தயாரிப்புகள் மற்றும் சேவைகள்`
    },
    heroSubtext: {
      en: `Browse authentic ${cleanName.toLowerCase()} products with verified quality standards and reliable delivery.`,
      si: `විශ්වාසනීය තත්ත්වයෙන් යුතු ${cleanName} නිෂ්පාදන ඇණවුම් කරන්න.`,
      ta: `நம்பகமான தரத்துடன் ${cleanName} பொருட்களை பெறுங்கள்.`
    },
    sampleCategories: [
      {
        id: `cat-${cleanId}-1`,
        name: { en: `${cleanName} Essentials`, si: 'ප්‍රධාන එකතුව', ta: 'சிறந்த தயாரிப்புகள்' },
        description: { en: `Featured ${cleanName.toLowerCase()} selection`, si: 'තෝරාගත් භාණ්ඩ', ta: 'தேர்ந்தெடுக்கப்பட்ட பொருட்கள்' },
        image: '/images/placeholder-product.svg'
      }
    ],
    sampleProducts: [],
    sampleCoupons: []
  };
}

export function synthesizeIndustryProfileFromRuntime(runtimeTmpl: any, fallbackBase?: Partial<IndustryProfile>): IndustryProfile {
  const id = String(runtimeTmpl.industry_id || runtimeTmpl.id);
  const neutral = fallbackBase ? ({ ...synthesizeNeutralProfile(id), ...fallbackBase } as IndustryProfile) : synthesizeNeutralProfile(id);
  const groupId = runtimeTmpl.group_id || neutral.group;
  const matchedGroup = MASTER_INDUSTRY_GROUPS.find((g) => g.id === groupId);

  return {
    ...neutral,
    id: id as IndustryType,
    group: groupId as any,
    groupName: matchedGroup?.name || neutral.groupName,
    name: runtimeTmpl.name && typeof runtimeTmpl.name === 'object' ? runtimeTmpl.name : neutral.name,
    description: runtimeTmpl.description && typeof runtimeTmpl.description === 'object' ? runtimeTmpl.description : neutral.description,
    iconName: runtimeTmpl.icon_name || neutral.iconName,
    defaultUnit: runtimeTmpl.default_unit || neutral.defaultUnit,
    workflowType: runtimeTmpl.workflow_type || neutral.workflowType,
    pricingModel: runtimeTmpl.pricing_model || neutral.pricingModel,
    inventoryModel: runtimeTmpl.inventory_model || neutral.inventoryModel,
    shippingOrBookingWorkflow: runtimeTmpl.shipping_workflow || neutral.shippingOrBookingWorkflow,
    attributes: Array.isArray(runtimeTmpl.attributes) && runtimeTmpl.attributes.length > 0 ? runtimeTmpl.attributes : neutral.attributes,
    heroBadge: runtimeTmpl.hero_badge && typeof runtimeTmpl.hero_badge === 'object' ? runtimeTmpl.hero_badge : neutral.heroBadge,
    heroSlogan: runtimeTmpl.hero_slogan && typeof runtimeTmpl.hero_slogan === 'object' ? runtimeTmpl.hero_slogan : neutral.heroSlogan,
    heroSubtext: runtimeTmpl.hero_subtext && typeof runtimeTmpl.hero_subtext === 'object' ? runtimeTmpl.hero_subtext : neutral.heroSubtext,
    sampleCategories:
      Array.isArray(runtimeTmpl.sample_categories) && runtimeTmpl.sample_categories.length > 0
        ? runtimeTmpl.sample_categories
        : neutral.sampleCategories,
    sampleProducts:
      Array.isArray(runtimeTmpl.sample_products) && runtimeTmpl.sample_products.length > 0
        ? runtimeTmpl.sample_products
        : neutral.sampleProducts,
    sampleCoupons:
      Array.isArray(runtimeTmpl.sample_coupons) && runtimeTmpl.sample_coupons.length > 0
        ? runtimeTmpl.sample_coupons
        : neutral.sampleCoupons
  };
}
