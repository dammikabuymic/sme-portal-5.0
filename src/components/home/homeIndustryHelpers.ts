import { StoreDatabase, Product } from '../../types';
import {
  getIndustryProfile
} from '../../data/industry-profiles/storefrontProfiles';
import {
  getIndustryContentDefaults,
  IndustryContentDefaults
} from '../../data/industry-profiles/industryContentDefaults';
import type { IndustryProfile } from '../../data/industry-profiles/types';
import { detectLangFromRenderLocal, tPublic } from '../../utils/translations';
import { sanitizeImageUrl } from '../../utils/image/imagePlaceholder';
import {
  getIndustryCategoryIcon,
  getCategoryIcon,
  getHeroFeaturedProducts,
  type HeroFeaturedProductResult
} from './homeCategoryAndFeaturedHelpers';

export {
  getIndustryCategoryIcon,
  getCategoryIcon,
  getHeroFeaturedProducts,
  type HeroFeaturedProductResult
};

export interface HomeIndustryContent {
  industryKey: string;
  profile: IndustryProfile;
  defaults: IndustryContentDefaults;
  industryName: string;
  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroBtnPrimary: string;
  heroBtnSecondary: string;
  heroImage: string;
  heroFeaturedBadge: string;
  heroFeaturedProductName: string;
  heroFeaturedProduct: Product | null;
  hasHeroFeaturedProduct: boolean;
  categoriesSectionTag: string;
  categoriesSectionTitle: string;
  categoriesSectionBtn: string;
  latestProductsTag: string;
  latestProductsTitle: string;
  latestProductsSubtitle: string;
  aboutSectionTag: string;
  aboutSectionTitle: string;
  aboutSectionText: string;
  aboutSectionBadge: string;
  aboutSectionBtn: string;
  glossarySectionTag: string;
  glossarySectionTitle: string;
  glossarySectionDesc: string;
  scrollerTitle: string;
  scrollerSubtitle: string;
  featuredProductsTitle: string;
  featuredProductsSubtitle: string;
  newsletterClubName: string;
  newsletterTitle: string;
  newsletterSubtitle: string;
  newsletterWelcome: string;
  newsletterCouponCode: string;
  promoBannerNote: string;
  trustBarPillars: { icon: 'Check' | 'Globe' | 'ShieldCheck' | 'Truck'; label: string }[];
  catalogStatItems: { label: string; value: string }[];
}


export function getHomeIndustryContent(
  db: StoreDatabase,
  renderLocal: (val: any) => string
): HomeIndustryContent {
  const lang = detectLangFromRenderLocal(renderLocal);
  const industryKey = db.config?.industry || 'spices_condiments';
  const profile = getIndustryProfile(industryKey);
  const defaults = getIndustryContentDefaults(industryKey);
  const industryName = renderLocal(profile?.name) || tPublic('storefront_fallback', lang);
  const isAgricultural = ['spices_condiments', 'tea_coffee', 'coconut_products', 'agricultural_products', 'organic_natural', 'ayurveda_herbal', 'fruits_vegetables', 'coconut_oil', 'agri_organic'].includes(industryKey);

  const heroFeaturedData = getHeroFeaturedProducts(db, renderLocal);

  const heroBadge =
    renderLocal(db.config?.heroBadge) ||
    renderLocal(profile?.heroBadge) ||
    renderLocal(defaults?.heroBadge) ||
    (lang === 'ta' ? `சான்றளிக்கப்பட்ட ${industryName}` : lang === 'si' ? `සහතික කළ ${industryName}` : `Certified ${industryName} Standards`);

  const heroTitle =
    renderLocal(db.config?.title) ||
    renderLocal(defaults?.title) ||
    renderLocal(profile?.name) ||
    industryName;

  const heroDescription =
    renderLocal(db.config?.description) ||
    renderLocal(defaults?.description) ||
    renderLocal(profile?.description) ||
    renderLocal(profile?.heroSubtext) ||
    (lang === 'ta' ? `${industryName} சிறப்பு தொகுப்பை ஆராயுங்கள்.` : lang === 'si' ? `අපගේ ${industryName} එකතුව ගවේෂණය කරන්න.` : `Discover our curated ${industryName.toLowerCase()} collection.`);

  const heroBtnPrimary =
    renderLocal(db.config?.heroBtnPrimary) ||
    renderLocal(defaults?.heroBtnPrimary) ||
    (lang === 'ta' ? `${industryName} பட்டியலைப் பார்` : lang === 'si' ? `${industryName} නාමාවලිය බලන්න` : `Explore ${industryName} Catalog`);

  const heroBtnSecondary =
    renderLocal(db.config?.heroBtnSecondary) ||
    renderLocal(defaults?.heroBtnSecondary) ||
    (lang === 'ta' ? 'எங்கள் பாரம்பரியம்' : lang === 'si' ? 'අපගේ උරුමය' : 'Our Heritage');

  const heroImage =
    sanitizeImageUrl(db.config?.heroBannerImage) ||
    sanitizeImageUrl(heroFeaturedData.featuredImage) ||
    sanitizeImageUrl(defaults?.heroBannerImage) ||
    '/images/placeholder-product.svg';

  const heroFeaturedBadge = heroFeaturedData.featuredBadge;
  const heroFeaturedProductName = heroFeaturedData.featuredProductName;
  const heroFeaturedProduct = heroFeaturedData.primaryProduct;
  const hasHeroFeaturedProduct = heroFeaturedData.hasFeaturedProducts;

  const categoriesSectionTag = lang === 'ta'
    ? `${industryName} பிரிவுகள்`
    : lang === 'si'
    ? `${industryName} අංශයන්`
    : `${industryName.toUpperCase()} DEPARTMENTS`;

  const categoriesSectionTitle =
    renderLocal(db.config?.categoriesSectionTitle) ||
    (isAgricultural
      ? (lang === 'ta' ? 'வகை வாரியாக தேடுங்கள்' : lang === 'si' ? 'ප්‍රවර්ග අනුව සොයන්න' : 'Explore by Botanical Category')
      : (lang === 'ta' ? `${industryName} தொகுப்புகளைப் பார்` : lang === 'si' ? `${industryName} එකතුවන් ගවේෂණය කරන්න` : `Explore ${industryName} Collections`));

  const categoriesSectionBtn = tPublic('view_all_categories', lang);

  const latestProductsTag =
    renderLocal(db.config?.latestProductsTagline) ||
    (isAgricultural
      ? (lang === 'ta' ? 'புதிய அறுவடை' : lang === 'si' ? 'නැවුම් අස්වැන්න' : 'Freshly Sourced')
      : tPublic('featured_highlight', lang));

  const latestProductsTitle =
    renderLocal(db.config?.latestProductsTitle) ||
    (isAgricultural
      ? (lang === 'ta' ? 'புதிய மற்றும் பிரபலமான அறுவடை' : lang === 'si' ? 'නවතම හා ජනප්‍රිය අස්වැන්න' : 'Latest & Fast-Moving Harvest')
      : (lang === 'ta' ? `புதிய ${industryName}` : lang === 'si' ? `නවතම ${industryName}` : `Latest & Fast-Moving ${industryName}`));

  const latestProductsSubtitle =
    renderLocal(db.config?.latestProductsSubtitle) ||
    (isAgricultural
      ? (lang === 'ta' ? 'எங்கள் புதிய அறுவடை மற்றும் மிகவும் பிரபலமான இயற்கை தயாரிப்புகளை ஆராயுங்கள்.' : lang === 'si' ? 'අපගේ නවතම කාබනික නිෂ්පාදන ගවේෂණය කරන්න.' : 'Discover our freshly harvested botanicals and most popular organic selections.')
      : (lang === 'ta' ? `எங்கள் புதிய மற்றும் பிரபலமான ${industryName} தேர்வுகளைப் பாருங்கள்.` : lang === 'si' ? `අපගේ නවතම සහ ජනප්‍රිය ${industryName} තේරීම් බලන්න.` : `Discover our newest and most popular ${industryName.toLowerCase()} selections.`));

  const aboutSectionTag =
    renderLocal(db.config?.aboutPageTag) ||
    renderLocal(defaults?.aboutPageTag) ||
    (lang === 'ta' ? `${industryName} பாரம்பரியம்` : lang === 'si' ? `${industryName} උරුමය` : `${industryName.toUpperCase()} PROVENANCE & CRAFT`);

  const aboutSectionTitle =
    renderLocal(db.config?.aboutTitle) ||
    renderLocal(defaults?.aboutTitle) ||
    (lang === 'ta' ? `எங்கள் ${industryName} பாரம்பரியம்` : lang === 'si' ? `අපගේ ${industryName} උරුමය` : `Our ${industryName} Heritage`);

  const aboutSectionText =
    renderLocal(db.config?.aboutText) ||
    renderLocal(defaults?.aboutText) ||
    renderLocal(profile?.description) ||
    '';

  const aboutSectionBadge =
    renderLocal(db.config?.aboutSectionBadgeTitle) ||
    renderLocal(defaults?.aboutAward1Title) ||
    (lang === 'ta' ? `${industryName} தர உத்தரவாதம்` : lang === 'si' ? `සහතික කළ ${industryName} තත්ත්ව සහතිකය` : `Certified ${industryName} Quality Guarantee`);

  const aboutSectionBtn =
    renderLocal(db.config?.aboutSectionBtn) ||
    (lang === 'ta' ? 'எங்கள் முழு கதையைப் படியுங்கள்' : lang === 'si' ? 'අපගේ සම්පූර්ණ කතාව කියවන්න' : `Read our complete ${industryName.toLowerCase()} story`);

  const glossarySectionTag =
    renderLocal(db.config?.glossarySectionTag) ||
    (isAgricultural
      ? (lang === 'ta' ? 'தாவரவியல் கையேடு' : lang === 'si' ? 'උද්භිද විද්‍යා කෘතිය' : 'Botanical Almanac')
      : (lang === 'ta' ? `${industryName} விவரக்குறிப்புகள்` : lang === 'si' ? `${industryName} පිරිවිතර` : `${industryName.toUpperCase()} SPECIFICATIONS`));

  const glossarySectionTitle =
    renderLocal(db.config?.glossarySectionTitle) ||
    (isAgricultural
      ? (lang === 'ta' ? 'இலங்கை மூலிகை சொற்களஞ்சியம்' : lang === 'si' ? 'ලංකා ඖෂධීය පාරිභාෂික කෝෂය' : 'Ceylon Herbology Glossary')
      : (lang === 'ta' ? `${industryName} வழிகாட்டி` : lang === 'si' ? `${industryName} මාර්ගෝපදේශය` : `${industryName} Reference Guide`));

  const glossarySectionDesc =
    renderLocal(db.config?.glossarySectionDesc) ||
    (isAgricultural
      ? (lang === 'ta' ? 'உண்மையான இலங்கை இயற்கை உணவுகளின் பாரம்பரிய ஆரோக்கியம் மற்றும் அறுவடைத் தகவல்களை அறிந்து கொள்ளுங்கள்.' : lang === 'si' ? 'සැබෑ ලාංකේය ස්වභාවික නිෂ්පාදනවල සෞඛ්‍ය ගුණ සහ අස්වැන්න පිළිබඳ තොරතුරු දැනගන්න.' : 'Understand the traditional wellness, harvesting facts, and unique science of authentic Sri Lankan superfoods.')
      : (lang === 'ta' ? `${industryName} குறித்த முக்கிய விவரக்குறிப்புகள் மற்றும் வாடிக்கையாளர் தகவல்கள்.` : lang === 'si' ? `${industryName} පිළිබඳ ප්‍රධාන පිරිවිතර සහ පාරිභෝගික තොරතුරු.` : `Key specifications, industry standards, and helpful customer insights for ${industryName.toLowerCase()}.`));

  const scrollerTitle = lang === 'ta' ? `சிறப்பு ${industryName} தேர்வுகள்` : lang === 'si' ? `විශේෂ ${industryName} එකතුව` : `Featured ${industryName} Spotlight`;
  const scrollerSubtitle = lang === 'ta' ? `சிறந்த தரமதிப்பீடு பெற்ற ${industryName} தயாரிப்புகளைக் காணுங்கள்.` : lang === 'si' ? `ඉහළම පාරිභෝගික ඇගයීම් ලද ${industryName} තේරීම් ගවේෂණය කරන්න.` : `Discover top-rated ${industryName.toLowerCase()} selections.`;
  const featuredProductsTitle = scrollerTitle;
  const featuredProductsSubtitle = scrollerSubtitle;

  const newsletterClubName = lang === 'ta' ? `${industryName} VIP கிளப்` : lang === 'si' ? `${industryName} VIP සමාජය` : `${industryName} VIP Club`;
  const newsletterTitle = lang === 'ta' ? `முதல் ஆர்டரில் 10% தள்ளுபடி பெறுங்கள்` : lang === 'si' ? `ඔබේ පළමු ඇණවුමෙන් 10% වට්ටමක් ලබාගන්න` : `Unlock 10% Off Your First ${industryName} Order`;
  const newsletterSubtitle = lang === 'ta' ? 'சிறப்பு சலுகைகள், புதிய தயாரிப்புகள் மற்றும் உறுப்பினர் சலுகைகளைப் பெற பதிவு செய்யுங்கள்.' : lang === 'si' ? 'විශේෂ වට්ටම්, නවතම නිෂ්පාදන සහ සාමාජික ප්‍රතිලාභ ලබාගැනීමට ලියාපදිංචි වන්න.' : `Subscribe to receive private promotions, new ${industryName.toLowerCase()} releases, and member privileges.`;
  const newsletterWelcome = lang === 'ta' ? `${renderLocal(db.config?.title) || industryName} VIP வட்டத்திற்கு நல்வரவு!` : lang === 'si' ? `${renderLocal(db.config?.title) || industryName} VIP කවයට සාදරයෙන් පිළිගනිමු!` : `Welcome to ${renderLocal(db.config?.title) || industryName} VIP Circle!`;
  const newsletterCouponCode = db.coupons?.[0]?.code || 'WELCOME10';

  const promoBannerNote = isAgricultural
    ? (lang === 'ta' ? 'நேரடி தோட்ட அறுவடை • நாடு முழுவதும் விநியோகம்' : lang === 'si' ? 'සෘජු වතු අස්වැන්න • දිවයින පුරා බෙදාහැරීම' : 'Direct Plantation Harvest • Islandwide Delivery')
    : (lang === 'ta' ? 'சரிபார்க்கப்பட்ட தர உத்தரவாதம் • நாடு முழுவதும் விநியோகம்' : lang === 'si' ? 'තහවුරු කළ තත්ත්ව සහතිකය • දිවයින පුරා බෙදාහැරීම' : 'Verified Quality Guarantee • Islandwide Dispatch');

  const trustBarPillars: { icon: 'Check' | 'Globe' | 'ShieldCheck' | 'Truck'; label: string }[] = isAgricultural
    ? [
        { icon: 'Check', label: lang === 'ta' ? '100% சான்றளிக்கப்பட்ட இயற்கை' : lang === 'si' ? '100% සහතික කළ කාබනික' : '100% Certified Organic' },
        { icon: 'Globe', label: lang === 'ta' ? 'நேரடி தோட்டம்' : lang === 'si' ? 'සෘජු වතු අස්වැන්න' : 'Direct Plantation' },
        { icon: 'ShieldCheck', label: lang === 'ta' ? 'பரிசோதிக்கப்பட்ட தரம்' : lang === 'si' ? 'තත්ත්ව පරීක්ෂිතයි' : 'Bio Tested' },
        { icon: 'Truck', label: lang === 'ta' ? 'விரைவு கூரியர்' : lang === 'si' ? 'වේගවත් කුරියර්' : 'Express Courier' }
      ]
    : [
        { icon: 'Check', label: lang === 'ta' ? 'தரம் சரிபார்க்கப்பட்டது' : lang === 'si' ? 'තත්ත්වය තහවුරුයි' : 'Strict Quality Verified' },
        { icon: 'Globe', label: lang === 'ta' ? 'நேரடி மூலம்' : lang === 'si' ? 'සෘජු මූලාශ්‍රය' : 'Direct Origin Sourced' },
        { icon: 'ShieldCheck', label: lang === 'ta' ? 'சான்றளிக்கப்பட்ட உத்தரவாதம்' : lang === 'si' ? 'සහතික කළ වගකීම' : 'Certified Guarantee' },
        { icon: 'Truck', label: lang === 'ta' ? 'நாடு முழுவதும் விநியோகம்' : lang === 'si' ? 'දිවයින පුරා බෙදාහැරීම' : 'Islandwide Dispatch' }
      ];

  const catalogStatItems = isAgricultural
    ? [
        { label: lang === 'ta' ? 'செயலில் உள்ள பட்டியல்' : lang === 'si' ? 'සක්‍රීය නාමාවලිය' : 'Active Catalog', value: `${db.products?.length || 0} ${lang === 'ta' ? 'இலங்கை பொருட்கள்' : lang === 'si' ? 'ලාංකේය නිෂ්පාදන' : 'Ceylon Produce Items'}` },
        { label: lang === 'ta' ? 'மூலத் தரம்' : lang === 'si' ? 'මූලාරම්භක තත්ත්වය' : 'Origin Quality', value: lang === 'ta' ? '100% இயற்கை இலங்கை' : lang === 'si' ? '100% කාබනික ලංකා' : '100% Organic Ceylon' },
        { label: lang === 'ta' ? 'அனுப்பத் தயார்' : lang === 'si' ? 'බෙදාහැරීමේ තොග' : 'Dispatched Stock', value: lang === 'ta' ? 'அனுப்புவதற்குத் தயார்' : lang === 'si' ? 'යැවීමට සූදානම්' : 'Ready for Shipment' }
      ]
    : [
        { label: lang === 'ta' ? 'செயலில் உள்ள பட்டியல்' : lang === 'si' ? 'සක්‍රීය නාමාවලිය' : 'Active Catalog', value: `${db.products?.length || 0} ${lang === 'ta' ? 'சரிபார்க்கப்பட்ட பொருட்கள்' : lang === 'si' ? 'සහතික කළ භාණ්ඩ' : 'Verified Items'}` },
        { label: lang === 'ta' ? 'மூலத் தரம்' : lang === 'si' ? 'මූලාරම්භක තත්ත්වය' : 'Origin Quality', value: lang === 'ta' ? '100% அசல் தரம்' : lang === 'si' ? '100% සැබෑ තත්ත්වය' : '100% Authentic Quality' },
        { label: lang === 'ta' ? 'அனுப்பத் தயார்' : lang === 'si' ? 'බෙදාහැරීමේ තොග' : 'Dispatched Stock', value: lang === 'ta' ? 'உடனடி அனுப்புதலுக்குத் தயார்' : lang === 'si' ? 'වහාම යැවීමට සූදානම්' : 'Ready for Immediate Dispatch' }
      ];

  return {
    industryKey,
    profile,
    defaults,
    industryName,
    heroBadge,
    heroTitle,
    heroDescription,
    heroBtnPrimary,
    heroBtnSecondary,
    heroImage,
    heroFeaturedBadge,
    heroFeaturedProductName,
    heroFeaturedProduct,
    hasHeroFeaturedProduct,
    categoriesSectionTag,
    categoriesSectionTitle,
    categoriesSectionBtn,
    latestProductsTag,
    latestProductsTitle,
    latestProductsSubtitle,
    aboutSectionTag,
    aboutSectionTitle,
    aboutSectionText,
    aboutSectionBadge,
    aboutSectionBtn,
    glossarySectionTag,
    glossarySectionTitle,
    glossarySectionDesc,
    scrollerTitle,
    scrollerSubtitle,
    featuredProductsTitle,
    featuredProductsSubtitle,
    newsletterClubName,
    newsletterTitle,
    newsletterSubtitle,
    newsletterWelcome,
    newsletterCouponCode,
    promoBannerNote,
    trustBarPillars,
    catalogStatItems
  };
}

