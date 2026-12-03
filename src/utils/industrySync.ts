import { StoreDatabase, Product, Category, Coupon } from '../types';
import { getIndustryProfile, registerRuntimeIndustryTemplates } from '../data/industryProfiles';
import { getIndustryContentDefaults } from '../data/industry-profiles/industryContentDefaults';
import type { IndustryType } from '../data/industry-profiles/types';
import { buildIndustryTemplateSettings } from './industry/industryTemplateSettings';
import { getIndustryFooterDefaults, reconcileIndustryConfigDefaults, stripTemplateSettingsAliases } from './industry/industryFooterDefaults';
import { 
  generateIndustryCategories, 
  generateIndustryProducts, 
  generateIndustryCoupons, 
  generateIndustryTestimonials, 
  generateIndustryGlossary 
} from './industry/industrySeedHelpers';
import {
  BASELINE_SPICE_CATEGORY_IDS,
  BASELINE_SPICE_PRODUCT_IDS,
  isBaselineSpiceSampleCategory,
  isBaselineSpiceSampleProduct,
  isUntouchedBaselineSeedCategory,
  isUntouchedBaselineSeedProduct
} from './industry/baselineSeedRegistry';
import {
  getIndustryServiceMode,
  isNonShippingIndustry
} from './industry/storefrontModeHelper';

export const LEGACY_SAMPLE_CATEGORY_IDS: string[] = [...BASELINE_SPICE_CATEGORY_IDS];

export const LEGACY_SAMPLE_PRODUCT_IDS: string[] = [...BASELINE_SPICE_PRODUCT_IDS];

// Re-export for full backwards compatibility
export { buildIndustryTemplateSettings };
export { 
  generateIndustryCategories, 
  generateIndustryProducts, 
  generateIndustryCoupons, 
  generateIndustryTestimonials, 
  generateIndustryGlossary 
};

export interface SyncIndustryOptions {
  forceRegenerate?: boolean;
  adaptContent?: boolean;
}

/**
 * Synchronizes the StoreDatabase instance to guarantee that:
 * 1. db.config contains all tailored images and text for the active industry (Home, Shop, About, Contact).
 * 2. db.categories strictly match the active industry.
 * 3. db.products strictly match the active industry (purging old seed data that belongs to other industries).
 * 4. db.coupons strictly match the active industry.
 * 5. db.config.templateSettings are synchronized for all layout archetypes.
 */
export function syncIndustryData(
  db: StoreDatabase,
  targetIndustryId?: string,
  options: SyncIndustryOptions = {}
): StoreDatabase {
  if (!db) return db;

  registerRuntimeIndustryTemplates((db as any).industryTemplates);

  const activeIndustryId = (targetIndustryId || db.config?.industry || 'spices_condiments') as IndustryType;
  const profile = getIndustryProfile(activeIndustryId);
  const defaults = getIndustryContentDefaults(activeIndustryId);
  const cleanName = profile.name?.en || activeIndustryId.replace(/_/g, ' ');

  if (!db.config) {
    db.config = {} as any;
  }

  // Detect whether sample data needs regeneration
  const industryCatPrefix = `cat-${profile.id}-`;
  const isMatchingIndustryCategory = (c: Category) => {
    if (!c.id) return false;
    const catSeedInd = c.seedIndustryId || (c as any).seed_industry_id;
    if (catSeedInd === profile.id) return true;
    if (c.id.startsWith(industryCatPrefix)) return true;
    if (profile.sampleCategories?.some(sc => sc.id === c.id || (typeof sc.name === 'object' && sc.name?.en === (c.name as any)?.en))) {
      return true;
    }
    if (profile.id === 'spices_condiments') {
      return ['cat-spices', 'cat-herbs', 'cat-coconut', 'cat-tea', 'CAT-SPIC-001', 'CAT-TEAS-002', 'CAT-COCO-003'].includes(c.id);
    }
    return false;
  };

  const isMerchantProduct = (p: Product) => {
    if (isUntouchedBaselineSeedProduct(p) && profile.id !== 'spices_condiments') return false;
    if (isBaselineSpiceSampleProduct(p) && profile.id !== 'spices_condiments') return false;
    // 1. Customized products are always merchant owned
    if (p.isCustomized === true || (p as any).is_customized === true) return true;
    // 2. Only records that have confirmed sample seed flag AND explicit seed provenance are sample records
    const isSampleFlag = p.isSampleSeed === true || (p as any).is_sample_seed === true;
    const hasProvenance = Boolean((p as any).seedIndustryId || (p as any).seed_industry_id || (p as any).seedIdentifier || (p as any).seed_identifier || (p as any).seedBatchId || (p as any).seed_batch_id);
    if (isSampleFlag && hasProvenance) return false;
    // 3. Untouched baseline sample records are never merchant-owned
    if (LEGACY_SAMPLE_PRODUCT_IDS.includes(p.id)) return false;
    // 4. All other products are preserved as merchant records
    return true;
  };

  const isMerchantCategory = (c: Category) => {
    if (profile.id !== 'spices_condiments' && (isUntouchedBaselineSeedCategory(c) || isBaselineSpiceSampleCategory(c))) {
      return false;
    }
    if (c.isCustomized === true || (c as any).is_customized === true) return true;
    const isSampleFlag = c.isSampleSeed === true || (c as any).is_sample_seed === true;
    const hasProvenance = Boolean((c as any).seedIndustryId || (c as any).seed_industry_id || (c as any).seedIdentifier || (c as any).seed_identifier);
    if (isSampleFlag && hasProvenance) return false;
    if (LEGACY_SAMPLE_CATEGORY_IDS.includes(c.id)) return false;
    return true;
  };

  const merchantCategories = (db.categories || []).filter(isMerchantCategory);
  const merchantProducts = (db.products || []).filter(isMerchantProduct);

  const hasForeignCategories = (db.categories || []).some(c => !isMerchantCategory(c) && !isMatchingIndustryCategory(c));
  const hasNoMatchingCategories = !(db.categories || []).some(isMatchingIndustryCategory);

  const isMatchingIndustryProduct = (p: Product, validCats: Set<string>) => {
    if ((isUntouchedBaselineSeedProduct(p) || isBaselineSpiceSampleProduct(p)) && profile.id !== 'spices_condiments') return false;
    if (isMerchantProduct(p)) return true;
    const seedInd = (p as any).seedIndustryId || (p as any).seed_industry_id;
    if (seedInd && seedInd !== profile.id) {
      return false;
    }
    if (seedInd === profile.id) return true;
    if (p.id && p.id.startsWith(`prod-${profile.id}-`)) return true;
    if (p.categoryId && p.categoryId.startsWith(industryCatPrefix)) return true;
    if (p.categoryId && validCats.has(p.categoryId)) return true;
    if (profile.id === 'spices_condiments' && (p.categoryId === 'cat-spices' || p.categoryId === 'cat-herbs' || p.categoryId === 'CAT-SPIC-001' || p.categoryId === 'CAT-TEAS-002' || p.categoryId === 'CAT-COCO-003')) {
      return true;
    }
    return false;
  };

  const hasOldSpiceSeed = (db.products || []).some(
    p => (!isMerchantProduct(p) || isUntouchedBaselineSeedProduct(p)) && (((p as any).seedIndustryId === 'spices_condiments') || isBaselineSpiceSampleProduct(p) || LEGACY_SAMPLE_PRODUCT_IDS.includes(p.id)) && profile.id !== 'spices_condiments'
  );

  const hasForeignProducts = (db.products || []).some(p => {
    if (isMerchantProduct(p)) return false;
    const seedInd = (p as any).seedIndustryId || (p as any).seed_industry_id;
    if (seedInd && seedInd !== profile.id) return true;
    if (p.id && p.id.startsWith('prod-') && !p.id.startsWith(`prod-${profile.id}-`)) {
      return true;
    }
    return false;
  });

  const hasMatchingProducts = (db.products || []).some(p => 
    (p.id && p.id.startsWith(`prod-${profile.id}-`)) ||
    ((p as any).seedIndustryId === profile.id)
  );
  const isIndustryChanged = (targetIndustryId !== undefined && targetIndustryId !== db.config?.industry) || (db.config?.industry !== profile.id);

  const shouldRegenerate = 
    options.forceRegenerate ||
    isIndustryChanged ||
    hasOldSpiceSeed ||
    hasForeignCategories ||
    hasForeignProducts ||
    hasNoMatchingCategories ||
    !hasMatchingProducts;

  let categories: Category[];
  let products: Product[];
  let coupons: Coupon[];
  let glossary: any[];

  if (shouldRegenerate) {
    categories = generateIndustryCategories(profile);
    products = generateIndustryProducts(profile, categories);
    coupons = generateIndustryCoupons(profile);
    glossary = generateIndustryGlossary(profile);
  } else {
    categories = (db.categories || []).filter(c => isMatchingIndustryCategory(c) || isMerchantCategory(c));
    if (categories.length === 0) {
      categories = generateIndustryCategories(profile);
    }
    const validCatIds = new Set(categories.map(c => c.id));
    products = (db.products || []).filter(p => isMatchingIndustryProduct(p, validCatIds) || isMerchantProduct(p));
    if (products.length === 0) {
      products = generateIndustryProducts(profile, categories);
    }
    coupons = (db.coupons || []).filter(c => c.id && c.id.startsWith(`coup-${profile.id}-`));
    if (coupons.length === 0) {
      coupons = generateIndustryCoupons(profile);
    }
    glossary = (db.glossary && db.glossary.length > 0 && !hasOldSpiceSeed) ? db.glossary : generateIndustryGlossary(profile);
  }

  // Always merge and preserve merchant categories & products
  for (const mc of merchantCategories) {
    if (!categories.some(c => c.id === mc.id)) {
      categories.push(mc);
    }
  }
  for (const mp of merchantProducts) {
    if (!products.some(p => p.id === mp.id)) {
      products.push(mp);
    }
  }

  const testimonials = generateIndustryTestimonials(profile, products);
  const templateSettings = buildIndustryTemplateSettings(profile, defaults, db.config?.templateSettings, db.siteTemplates);
  const footerDefaults = getIndustryFooterDefaults(profile.id, defaults.title, defaults.trustPillars);

  const getEnText = (val: any) => typeof val === 'object' && val !== null ? (val.en || '') : (typeof val === 'string' ? val : '');
  const hasOldContentSeed = profile.id !== 'spices_condiments' && (
    getEnText(db.config?.title) === 'Ceylon Organics Spice Estate' ||
    getEnText(db.config?.title) === 'Ceylon Organics' ||
    getEnText(db.config?.heroBadge).includes('Ceylon Spices') ||
    getEnText(db.config?.aboutTitle).includes('Spice Heritage') ||
    getEnText(db.config?.footerNewsletterTitle) === 'Harvest Newsletter' ||
    getEnText(db.config?.footerSubBand?.headline).includes('Agro-Forestry')
  );

  const shouldAdapt = options.adaptContent !== false || isIndustryChanged || hasOldContentSeed || !db.config.title;
  const validProdIds = new Set(products.map(p => p.id));
  const preservedFeaturedId = db.config?.heroFeaturedProductId && validProdIds.has(db.config.heroFeaturedProductId)
    ? db.config.heroFeaturedProductId
    : undefined;
  const preservedFeaturedIds = Array.isArray(db.config?.heroFeaturedProductIds)
    ? db.config.heroFeaturedProductIds.filter((id: string) => validProdIds.has(id))
    : undefined;
  const activeTmplKey = (db.config?.layoutTemplate || 'emerald').toLowerCase();
  const nextHeroSlides = (defaults as any).heroSlides && Array.isArray((defaults as any).heroSlides) && (defaults as any).heroSlides.length > 0
    ? (defaults as any).heroSlides
    : footerDefaults.heroSlides;

  const updatedConfig = reconcileIndustryConfigDefaults({
    ...db.config,
    industry: profile.id,
    industrySector: profile.id,
    defaultUnit: profile.defaultUnit,
    workflowType: profile.workflowType || 'ecommerce',
    pricingModel: profile.pricingModel,
    inventoryModel: profile.inventoryModel,
    shippingWorkflow: profile.shippingOrBookingWorkflow,
    enableShippingLogistics: isIndustryChanged
      ? !isNonShippingIndustry(profile.id)
      : (typeof db.config?.enableShippingLogistics === 'boolean' ? db.config.enableShippingLogistics : !isNonShippingIndustry(profile.id)),
    serviceFulfillmentMode: getIndustryServiceMode(profile.id),
    showProductPrices: typeof db.config?.showProductPrices === 'boolean' ? db.config.showProductPrices : true,
    templateSettings,
    ...(shouldAdapt ? {
      title: defaults.title,
      siteName: defaults.title.en,
      tagline: defaults.tagline,
      description: defaults.description,
      heroBadge: profile.heroBadge || defaults.heroBadge,
      heroSlogan: profile.heroSlogan || defaults.heroSlogan,
      heroSubtext: profile.heroSubtext || defaults.heroSubtext,
      heroBannerImage: defaults.heroBannerImage,
      heroBtnPrimary: defaults.heroBtnPrimary,
      heroBtnSecondary: defaults.heroBtnSecondary,
      heroFeaturedProductId: preservedFeaturedId,
      heroFeaturedProductIds: preservedFeaturedIds,
      promoBannerText: templateSettings[activeTmplKey]?.promoBannerText || defaults.homePromoBannerTitle?.en,
      homePromoBannerTag: defaults.homePromoBannerTag,
      homePromoBannerTitle: defaults.homePromoBannerTitle,
      homePromoBannerSubtitle: defaults.homePromoBannerSubtitle,
      homePromoBannerBtnText: defaults.homePromoBannerBtnText,
      homePromoBannerImg: defaults.homePromoBannerImg,
      trustPillars: defaults.trustPillars,
      testimonials,
      testimonialsTag: footerDefaults.testimonialsTag,
      testimonialsTitle: footerDefaults.testimonialsTitle,
      testimonialsSubtitle: footerDefaults.testimonialsSubtitle,
      aboutTitle: defaults.aboutTitle,
      aboutPageTag: defaults.aboutPageTag,
      aboutFocusDesc: profile.description || defaults.aboutFocusDesc,
      aboutText: defaults.aboutText,
      aboutImage: defaults.aboutImage,
      aboutImageUrl: defaults.aboutImageUrl || defaults.aboutImage,
      aboutAward1Title: defaults.aboutAward1Title,
      aboutAward1Desc: defaults.aboutAward1Desc,
      aboutAward2Title: defaults.aboutAward2Title,
      aboutAward2Desc: defaults.aboutAward2Desc,
      contactWelcomeTag: defaults.contactWelcomeTag,
      contactGreetingTitle: defaults.contactGreetingTitle,
      contactGreetingDesc: defaults.contactGreetingDesc,
      contactAddress: defaults.contactAddress,
      address: defaults.contactAddress,
      contactPhone: defaults.contactPhone,
      phone: defaults.contactPhone,
      contactEmail: defaults.contactEmail,
      email: defaults.contactEmail,
      contactHours: defaults.contactHours,
      workingHours: defaults.contactHours,
      contactOfficeTitle: footerDefaults.contactOfficeTitle,
      contactMapTitle: footerDefaults.contactMapTitle,
      footerSubBand: footerDefaults.footerSubBand,
      footerPoliciesTitle: footerDefaults.footerPoliciesTitle,
      footerPolicies: footerDefaults.footerPolicies,
      footerTrustBadges: footerDefaults.footerTrustBadges,
      footerNewsletterTitle: footerDefaults.footerNewsletterTitle,
      footerNewsletterDesc: footerDefaults.footerNewsletterDesc,
      footerPrivacyNote: footerDefaults.footerPrivacyNote,
      footerContactTitle: footerDefaults.footerContactTitle,
      footerQuickLinksTitle: footerDefaults.footerQuickLinksTitle,
      footerCategoriesTitle: footerDefaults.footerCategoriesTitle,
      footerDescription: footerDefaults.footerDescription,
      footerText: footerDefaults.footerText,
      heroSlides: (isIndustryChanged || hasOldContentSeed || !Array.isArray(db.config?.heroSlides) || db.config.heroSlides.length === 0 || db.config.heroSlides.every((s: any) => s.id === 'slide-1' || s.id === 'slide-2'))
        ? nextHeroSlides
        : db.config.heroSlides,
      glossarySectionTag: footerDefaults.glossarySectionTag,
      glossarySectionTitle: footerDefaults.glossarySectionTitle,
      glossarySectionDesc: footerDefaults.glossarySectionDesc
    } : {})
  });

  return {
    ...db,
    config: stripTemplateSettingsAliases(updatedConfig),
    categories,
    products,
    coupons,
    glossary
  };
}
