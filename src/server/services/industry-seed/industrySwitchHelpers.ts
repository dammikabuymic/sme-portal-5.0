import { IndustrySeedTemplateRecord } from './industrySeedTypes';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';
import { getIndustryContentDefaults } from '../../../data/industryProfiles';
import {
  ID_PREFIX,
  extractDomainCode,
  generateDeterministicSystemId,
  normalizeCustomId
} from '../../../utils/idGenerator';
import {
  isBaselineSpiceSampleCategory,
  isBaselineSpiceSampleProduct,
  isUntouchedBaselineSeedCategory,
  isUntouchedBaselineSeedProduct
} from '../../../utils/industry/baselineSeedRegistry';

export function applyAdaptedConfigDefaults(
  config: any,
  template: IndustrySeedTemplateRecord,
  contentDefaults: any,
  generatedTestimonials?: any[]
) {
  const industryId = config.industry || template.id;
  const footerDefaults = getIndustryFooterDefaults(
    industryId,
    contentDefaults.title,
    contentDefaults.trustPillars
  );

  config.title = contentDefaults.title;
  config.siteName = typeof contentDefaults.title === 'object' ? contentDefaults.title.en : contentDefaults.title;
  config.tagline = contentDefaults.tagline;
  config.description = contentDefaults.description;
  config.heroBadge = template.hero_badge || contentDefaults.heroBadge;
  config.heroSlogan = template.hero_slogan || contentDefaults.heroSlogan;
  config.heroSubtext = template.hero_subtext || contentDefaults.heroSubtext;
  config.heroBannerImage = contentDefaults.heroBannerImage;
  config.heroBtnPrimary = contentDefaults.heroBtnPrimary;
  config.heroBtnSecondary = contentDefaults.heroBtnSecondary;
  config.homePromoBannerTag = contentDefaults.homePromoBannerTag;
  config.homePromoBannerTitle = contentDefaults.homePromoBannerTitle;
  config.homePromoBannerSubtitle = contentDefaults.homePromoBannerSubtitle;
  config.homePromoBannerBtnText = contentDefaults.homePromoBannerBtnText;
  config.homePromoBannerImg = contentDefaults.homePromoBannerImg;
  config.trustPillars = contentDefaults.trustPillars;
  config.aboutTitle = contentDefaults.aboutTitle;
  config.aboutPageTag = contentDefaults.aboutPageTag;
  config.aboutFocusDesc = template.description || contentDefaults.aboutFocusDesc;
  config.aboutText = contentDefaults.aboutText;
  config.aboutImage = contentDefaults.aboutImage;
  config.aboutImageUrl = contentDefaults.aboutImageUrl || contentDefaults.aboutImage;
  if (contentDefaults.aboutAward1Title) config.aboutAward1Title = contentDefaults.aboutAward1Title;
  if (contentDefaults.aboutAward1Desc) config.aboutAward1Desc = contentDefaults.aboutAward1Desc;
  if (contentDefaults.aboutAward2Title) config.aboutAward2Title = contentDefaults.aboutAward2Title;
  if (contentDefaults.aboutAward2Desc) config.aboutAward2Desc = contentDefaults.aboutAward2Desc;

  config.contactWelcomeTag = contentDefaults.contactWelcomeTag;
  config.contactGreetingTitle = contentDefaults.contactGreetingTitle;
  config.contactGreetingDesc = contentDefaults.contactGreetingDesc;
  config.contactAddress = contentDefaults.contactAddress;
  config.address = contentDefaults.contactAddress;
  config.contactPhone = contentDefaults.contactPhone;
  config.phone = contentDefaults.contactPhone;
  config.contactEmail = contentDefaults.contactEmail;
  config.email = contentDefaults.contactEmail;
  config.contactHours = contentDefaults.contactHours;
  config.workingHours = contentDefaults.contactHours;
  config.contactOfficeTitle = contentDefaults.contactOfficeTitle || footerDefaults.contactOfficeTitle;
  config.contactMapTitle = contentDefaults.contactMapTitle || footerDefaults.contactMapTitle;

  config.footerSubBand = contentDefaults.footerSubBand || footerDefaults.footerSubBand;
  config.footerPoliciesTitle = contentDefaults.footerPoliciesTitle || footerDefaults.footerPoliciesTitle;
  config.footerPolicies = contentDefaults.footerPolicies || footerDefaults.footerPolicies;
  config.footerTrustBadges = contentDefaults.footerTrustBadges || footerDefaults.footerTrustBadges;
  config.footerNewsletterTitle = contentDefaults.footerNewsletterTitle || footerDefaults.footerNewsletterTitle;
  config.footerNewsletterDesc = contentDefaults.footerNewsletterDesc || footerDefaults.footerNewsletterDesc;
  config.footerPrivacyNote = contentDefaults.footerPrivacyNote || footerDefaults.footerPrivacyNote;
  config.footerContactTitle = contentDefaults.footerContactTitle || footerDefaults.footerContactTitle;
  config.footerQuickLinksTitle = contentDefaults.footerQuickLinksTitle || footerDefaults.footerQuickLinksTitle;
  config.footerCategoriesTitle = contentDefaults.footerCategoriesTitle || footerDefaults.footerCategoriesTitle;
  config.footerDescription = contentDefaults.footerDescription || footerDefaults.footerDescription;
  config.footerText = contentDefaults.footerText || footerDefaults.footerText;

  config.testimonialsTag = contentDefaults.testimonialsTag || footerDefaults.testimonialsTag;
  config.testimonialsTitle = contentDefaults.testimonialsTitle || footerDefaults.testimonialsTitle;
  config.testimonialsSubtitle = contentDefaults.testimonialsSubtitle || footerDefaults.testimonialsSubtitle;
  if (Array.isArray(generatedTestimonials) && generatedTestimonials.length > 0) {
    config.testimonials = generatedTestimonials;
  }

  config.glossarySectionTag = contentDefaults.glossarySectionTag || footerDefaults.glossarySectionTag;
  config.glossarySectionTitle = contentDefaults.glossarySectionTitle || footerDefaults.glossarySectionTitle;
  config.glossarySectionDesc = contentDefaults.glossarySectionDesc || footerDefaults.glossarySectionDesc;

  if (industryId !== 'spices_condiments') {
    if (typeof config.socialFb === 'string' && /ceylonorganics/i.test(config.socialFb)) config.socialFb = '';
    if (typeof config.socialIg === 'string' && /ceylonorganics/i.test(config.socialIg)) config.socialIg = '';
    if (typeof config.socialYt === 'string' && /ceylonorganics/i.test(config.socialYt)) config.socialYt = '';
  }

  config.heroSlides = (Array.isArray(contentDefaults.heroSlides) && contentDefaults.heroSlides.length > 0)
    ? contentDefaults.heroSlides
    : footerDefaults.heroSlides;
  const activeTmplKey = String(config.layoutTemplate || 'emerald').trim().toLowerCase();
  const activeTmplPromo = config.templateSettings?.[activeTmplKey]?.promoBannerText;
  config.promoBannerText = activeTmplPromo || (typeof contentDefaults.homePromoBannerTitle === 'object' ? contentDefaults.homePromoBannerTitle?.en : contentDefaults.homePromoBannerTitle);
}

export function buildSampleCatalogEntities(params: {
  template: IndustrySeedTemplateRecord;
  industryId: string;
  tenantId: string;
  batchId: string;
  isDefaultTenant: boolean;
  tenantSlug: string;
  tenantSkuPrefix: string;
}) {
  const { template, industryId, tenantId, batchId, isDefaultTenant, tenantSlug, tenantSkuPrefix } = params;

  const scopeKey = isDefaultTenant ? 'default-tenant' : tenantId;
  const indCode = extractDomainCode(industryId, 'IND', 4);
  const industryFallbackImg = template.content_defaults?.heroBannerImage || getIndustryContentDefaults(industryId).heroBannerImage || '/images/placeholder-product.svg';
  const rawCategories = Array.isArray(template.sample_categories) ? template.sample_categories : [];
  const generatedCategories = rawCategories.map((c: any, idx: number) => ({
    id: generateDeterministicSystemId(ID_PREFIX.CATEGORY, `${scopeKey}:${industryId}:cat:${idx + 1}`, `${indCode}${String(idx + 1).padStart(2, '0')}`),
    customId: normalizeCustomId(c.customId || c.id || `CAT-${industryId}-${idx + 1}`),
    originalId: c.id,
    seedIdentifier: c.seedIdentifier || `seed-${industryId}-cat-${idx + 1}`,
    name: typeof c.name === 'string' ? { en: c.name } : c.name,
    description: typeof c.description === 'string' ? { en: c.description } : (c.description || { en: '' }),
    image: c.image || industryFallbackImg,
    icon: c.icon || undefined,
    visualType: c.visualType || c.visual_type || 'icon',
    tenantId,
    isSampleSeed: true,
    seedIndustryId: industryId,
    seedBatchId: batchId,
    isCustomized: false
  }));

  const rawProducts = Array.isArray(template.sample_products) ? template.sample_products : [];
  const generatedProducts = rawProducts.map((p: any, idx: number) => {
    let catId: string | undefined;
    if (typeof p.categoryIdx === 'number' && generatedCategories[p.categoryIdx]) {
      catId = generatedCategories[p.categoryIdx].id;
    } else if (p.categoryId) {
      const found = generatedCategories.find(
        (c: any) => c.id === p.categoryId || (c as any).originalId === p.categoryId || (c as any).seedIdentifier === p.categoryId
      );
      if (found) {
        catId = found.id;
      } else if (generatedCategories.some((c: any) => c.id === p.categoryId)) {
        catId = p.categoryId;
      }
    }
    if (!catId) {
      const fallbackIdx = generatedCategories.length > 0 ? (idx % generatedCategories.length) : 0;
      catId = generatedCategories[fallbackIdx]?.id || generateDeterministicSystemId(ID_PREFIX.CATEGORY, `${scopeKey}:${industryId}:cat:1`, `${indCode}01`);
    }

    const generatedVariants = Array.isArray(p.variants) && p.variants.length > 0
      ? p.variants.map((v: any, vi: number) => ({
          id: generateDeterministicSystemId(ID_PREFIX.VARIANT, `${scopeKey}:${industryId}:prod:${idx + 1}:var:${vi + 1}`, `${indCode}${idx + 1}V${vi + 1}`),
          sku: `${tenantSkuPrefix}${v.sku || `SKU-${industryId.toUpperCase().slice(0, 4)}-${idx + 1}-V${vi + 1}`}`,
          name: v.name || 'Standard',
          price: Number(v.price || p.price || 0),
          originalPrice: Math.round(Number(v.price || p.price || 0) * 1.15),
          stock: Number(v.stock ?? 35),
          status: 'active' as const,
          ...(v.specifications ? { specifications: v.specifications } : {}),
          ...(v.attributes ? { attributes: v.attributes } : {})
        }))
      : [];

    const sku = `${tenantSkuPrefix}${p.sku || `SKU-${industryId.toUpperCase().slice(0, 4)}-00${idx + 1}`}`;
    return {
      id: generateDeterministicSystemId(ID_PREFIX.PRODUCT, `${scopeKey}:${industryId}:prod:${idx + 1}`, `${indCode}${String(idx + 1).padStart(2, '0')}`),
      customId: normalizeCustomId(p.customId || sku),
      seedIdentifier: p.seedIdentifier || `seed-${industryId}-prod-${idx + 1}`,
      sku,
      name: typeof p.name === 'string' ? { en: p.name } : p.name,
      description: typeof p.description === 'string' ? { en: p.description } : (p.description || { en: '' }),
      categoryId: catId,
      price: Number(p.price || 0),
      discountPrice: p.discountPrice ? Number(p.discountPrice) : undefined,
      images: Array.isArray(p.images) && p.images.length > 0
        ? p.images
        : [p.image || industryFallbackImg],
      stock: Number(p.stock ?? 35),
      isFeatured: true,
      rating: 5,
      reviews: [],
      variants: generatedVariants,
      isVariableProduct: generatedVariants.length > 0,
      attributes: p.attributes || {},
      notes: p.notes || {},
      additionalInfo: p.additionalInfo || {},
      badges: p.badges || 'Featured',
      weight: p.weight || 1,
      tenantId,
      isSampleSeed: true,
      seedIndustryId: industryId,
      seedBatchId: batchId,
      isCustomized: false
    };
  });

  return { generatedCategories, generatedProducts };
}

export function syncSwitchMemoryState(params: {
  db: any;
  industryId: string;
  shouldSeedSampleData: boolean;
  generatedCategories: any[];
  generatedProducts: any[];
  sampleCoupons?: any[];
}): number | null {
  const { db, industryId, shouldSeedSampleData, generatedCategories, generatedProducts, sampleCoupons } = params;

  const isForeignBaselineProduct = (p: any) =>
    industryId !== 'spices_condiments' &&
    (isUntouchedBaselineSeedProduct(p) || isBaselineSpiceSampleProduct(p));

  const isForeignBaselineCategory = (c: any) =>
    industryId !== 'spices_condiments' &&
    (isUntouchedBaselineSeedCategory(c) || isBaselineSpiceSampleCategory(c));

  if (shouldSeedSampleData) {
    const isSampleProduct = (p: any) => {
      if (isForeignBaselineProduct(p)) return true;
      if (p.isCustomized === true || p.is_customized === true) return false;
      const isSampleFlag = p.isSampleSeed === true || p.is_sample_seed === true;
      const hasProvenance = Boolean(p.seedIndustryId || p.seed_industry_id || p.seedIdentifier || p.seed_identifier || p.seedBatchId || p.seed_batch_id);
      return isSampleFlag && hasProvenance;
    };

    const isSampleCategory = (c: any) => {
      if (isForeignBaselineCategory(c)) return true;
      if (c.isCustomized === true || c.is_customized === true) return false;
      const isSampleFlag = c.isSampleSeed === true || c.is_sample_seed === true;
      const hasProvenance = Boolean(c.seedIndustryId || c.seed_industry_id || c.seedIdentifier || c.seed_identifier);
      return isSampleFlag && hasProvenance;
    };

    const existingMerchantProducts = (db.products || []).filter((p: any) => !isSampleProduct(p));
    const existingMerchantCategories = (db.categories || []).filter((c: any) => !isSampleCategory(c));
    db.categories = [...generatedCategories, ...existingMerchantCategories];
    db.products = [...generatedProducts, ...existingMerchantProducts];
    if (sampleCoupons && sampleCoupons.length > 0) {
      db.coupons = sampleCoupons.map((cp: any, cidx: number) => ({
        id: generateDeterministicSystemId(ID_PREFIX.COUPON, `${industryId}:coupon:${cidx + 1}`, `${extractDomainCode(industryId, 'IND', 4)}${String(cidx + 1).padStart(2, '0')}`),
        customId: normalizeCustomId(cp.code),
        code: cp.code,
        discountType: cp.discountType,
        discountValue: cp.discountValue,
        minimumOrderAmount: cp.minOrderValue || 1500,
        isActive: true,
        description: cp.description
      }));
    }
    return existingMerchantProducts.length;
  }

  const isSampleProduct = (p: any) =>
    isForeignBaselineProduct(p) ||
    ((p.isSampleSeed === true || p.is_sample_seed === true) &&
    !p.isCustomized &&
    !p.is_customized);
  const isPreviousSampleProduct = (p: any) =>
    isSampleProduct(p) && (p.seedIndustryId !== industryId || isForeignBaselineProduct(p));
  db.products = (db.products || []).filter((p: any) => !isPreviousSampleProduct(p));

  const usedCatIds = new Set((db.products || []).map((p: any) => p.categoryId).filter(Boolean));
  const isSampleCategory = (c: any) =>
    isForeignBaselineCategory(c) ||
    ((c.isSampleSeed === true || c.is_sample_seed === true) &&
    !c.isCustomized &&
    !c.is_customized);
  const isPreviousSampleCategory = (c: any) =>
    isSampleCategory(c) && (c.seedIndustryId !== industryId || isForeignBaselineCategory(c)) && !usedCatIds.has(c.id);
  db.categories = (db.categories || []).filter((c: any) => !isPreviousSampleCategory(c));
  return null;
}
