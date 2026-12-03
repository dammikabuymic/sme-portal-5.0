import { LocalizedString } from '../../types';
import { getIndustryProfile } from '../../data/industry-profiles/storefrontProfiles';
import { getIndustryContentDefaults } from '../../data/industry-profiles/industryContentDefaults';
import {
  IndustryPolicyItem,
  SECTOR_COPY_BY_INDUSTRY,
  SectorCopyTuple,
  getGroupDefaults
} from './industryFooterSectorCopy';

export type { IndustryPolicyItem };

export interface IndustryFooterSubBand {
  enabled: boolean;
  headline: LocalizedString;
  subtext: LocalizedString;
  buttonText: LocalizedString;
  buttonLink: 'home' | 'shop' | 'about' | 'contact';
}

export interface IndustryTrustBadge {
  id: string;
  title: LocalizedString;
  desc: LocalizedString;
  icon: string;
  enabled: boolean;
}

export interface IndustryFooterDefaults {
  footerSubBand: IndustryFooterSubBand;
  footerPoliciesTitle: LocalizedString;
  footerPolicies: IndustryPolicyItem[];
  footerTrustBadges: IndustryTrustBadge[];
  footerNewsletterTitle: LocalizedString;
  footerNewsletterDesc: LocalizedString;
  footerPrivacyNote: LocalizedString;
  footerContactTitle: LocalizedString;
  footerQuickLinksTitle: LocalizedString;
  footerCategoriesTitle: LocalizedString;
  footerDescription: LocalizedString;
  footerText: LocalizedString;
  testimonialsTag: LocalizedString;
  testimonialsTitle: LocalizedString;
  testimonialsSubtitle: LocalizedString;
  glossarySectionTag: LocalizedString;
  glossarySectionTitle: LocalizedString;
  glossarySectionDesc: LocalizedString;
  contactOfficeTitle: LocalizedString;
  contactMapTitle: LocalizedString;
  heroSlides: any[];
}

function localizedText(val: any, fallback: string): string {
  if (!val) return fallback;
  if (typeof val === 'string') return val.trim() || fallback;
  return (val.en || val.si || val.ta || '').trim() || fallback;
}

export function getIndustryFooterDefaults(
  industryId?: string,
  storeTitle?: any,
  trustPillars?: any[]
): IndustryFooterDefaults {
  const profile = getIndustryProfile(industryId);
  const contentDefaults = getIndustryContentDefaults(profile.id);
  const cleanName = profile.name?.en || 'Enterprise';
  const siName = profile.name?.si || cleanName;
  const taName = profile.name?.ta || cleanName;

  const base = getGroupDefaults(profile.group, cleanName, siName, taName);
  const ov = SECTOR_COPY_BY_INDUSTRY[profile.id] || {};
  const copy: SectorCopyTuple = { ...base, ...ov } as SectorCopyTuple;

  const brandEn = localizedText(storeTitle, localizedText(contentDefaults.title, cleanName));
  const brandSi = localizedText(typeof storeTitle === 'object' ? storeTitle?.si : '', contentDefaults.title?.si || brandEn);
  const brandTa = localizedText(typeof storeTitle === 'object' ? storeTitle?.ta : '', contentDefaults.title?.ta || brandEn);

  const pillars = Array.isArray(trustPillars) && trustPillars.length > 0 ? trustPillars : contentDefaults.trustPillars;
  const footerTrustBadges: IndustryTrustBadge[] = pillars.slice(0, 4).map((p: any, idx: number) => ({
    id: p.id || `tb-${idx + 1}`,
    title: typeof p.title === 'object' ? p.title : { en: String(p.title || ''), si: '', ta: '' },
    desc: typeof p.desc === 'object' ? p.desc : { en: String(p.desc || ''), si: '', ta: '' },
    icon: p.icon || 'Award',
    enabled: p.enabled !== false
  }));

  const year = new Date().getFullYear();

  return {
    footerSubBand: {
      enabled: true,
      headline: copy.subBandHeadline,
      subtext: copy.subBandSubtext,
      buttonText: copy.subBandCta,
      buttonLink: 'shop'
    },
    footerPoliciesTitle: {
      en: 'Store Policies & Guarantee',
      si: 'වෙළඳසැල් ප්‍රතිපත්ති සහ සහතිකය',
      ta: 'கடை கொள்கைகள் மற்றும் உத்தரவாதம்'
    },
    footerPolicies: copy.policies,
    footerTrustBadges,
    footerNewsletterTitle: copy.newsletterTitle,
    footerNewsletterDesc: copy.newsletterDesc,
    footerPrivacyNote: {
      en: 'Zero spam. Unsubscribe anytime with one click.',
      si: 'ස්පෑම් පණිවිඩ නොමැත. ඕනෑම මොහොතක ඉවත් විය හැක.',
      ta: 'ஸ்பேம் இல்லை. எந்த நேரத்திலும் விலகலாம்.'
    },
    footerContactTitle: copy.contactHubTitle,
    footerQuickLinksTitle: { en: 'Quick Navigation', si: 'ක්ෂණික මෙනුව', ta: 'விரைவு வழிசெலுத்தல்' },
    footerCategoriesTitle: { en: 'Product Categories', si: 'භාණ්ඩ කාණ්ඩ', ta: 'தயாரிப்பு பிரிவுகள்' },
    footerDescription: contentDefaults.description,
    footerText: {
      en: `© ${year} ${brandEn}. All Rights Reserved.`,
      si: `© ${year} ${brandSi}. සියලු හිමිකම් ඇවිරිණි.`,
      ta: `© ${year} ${brandTa}. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.`
    },
    testimonialsTag: { en: 'Verified Customer Reviews', si: 'තහවුරු කළ පාරිභෝගික අදහස්', ta: 'சரிபார்க்கப்பட்ட வாடிக்கையாளர் மதிப்புரைகள்' },
    testimonialsTitle: {
      en: 'Trusted by Customers Nationwide',
      si: 'දිවයින පුරා පාරිභෝගික විශ්වාසය',
      ta: 'நாடு தழுவிய வாடிக்கையாளர் நம்பிக்கை'
    },
    testimonialsSubtitle: {
      en: `Real verified feedback and satisfaction reviews across our ${cleanName.toLowerCase()} catalog.`,
      si: 'අපගේ නිෂ්පාදන සහ සේවාවන් පිළිබඳ සැබෑ පාරිභෝගික ඇගයීම්.',
      ta: 'எங்கள் தயாரிப்புகள் மற்றும் சேவைகள் குறித்த உண்மையான வாடிக்கையாளர் கருத்துக்கள்.'
    },
    glossarySectionTag: {
      en: `${cleanName.toUpperCase()} KNOWLEDGE`,
      si: 'විශේෂ දැනුම',
      ta: 'சிறப்பு தகவல்'
    },
    glossarySectionTitle: copy.glossaryTitle,
    glossarySectionDesc: copy.glossaryDesc,
    contactOfficeTitle: copy.contactHubTitle,
    contactMapTitle: {
      en: contentDefaults.contactAddress,
      si: contentDefaults.contactAddress,
      ta: contentDefaults.contactAddress
    },
    heroSlides: [
      {
        id: 'slide-1',
        title: copy.slide1Title,
        subtitle: copy.slide1Sub,
        bgImage: contentDefaults.heroBannerImage,
        ctaText: copy.slide1Cta,
        ctaLink: '#catalog',
        order: 0,
        enabled: true
      },
      {
        id: 'slide-2',
        title: copy.slide2Title,
        subtitle: copy.slide2Sub,
        bgImage: contentDefaults.homePromoBannerImg || contentDefaults.heroBannerImage,
        ctaText: copy.slide2Cta,
        ctaLink: '#about',
        order: 1,
        enabled: true
      }
    ]
  };
}

const CANONICAL_TEMPLATE_KEYS = new Set([
  'emerald', 'minimalist', 'sage', 'spice', 'gold', 'nordic', 'amber', 'royal', 'ocean', 'vintage'
]);

const ALIAS_TO_CANONICAL: Record<string, string> = {
  grocery: 'emerald',
  social: 'sage',
  editorial: 'spice',
  boutique: 'gold',
  saffron: 'royal',
  luxury_saffron: 'royal',
  artisan_workshop: 'amber',
  technical_blue: 'ocean',
  ocean_breeze: 'ocean',
  vintage_herb: 'vintage'
};

export function stripTemplateSettingsAliases(config: any): any {
  if (!config || typeof config !== 'object' || !config.templateSettings || typeof config.templateSettings !== 'object') {
    return config;
  }
  const activeKey = config.layoutTemplate ? (ALIAS_TO_CANONICAL[config.layoutTemplate] || config.layoutTemplate) : 'emerald';
  const compact: Record<string, any> = {};
  for (const [k, v] of Object.entries(config.templateSettings)) {
    const isLegacyAlias = Object.prototype.hasOwnProperty.call(ALIAS_TO_CANONICAL, k);
    if (!isLegacyAlias || k === activeKey) {
      compact[k] = v;
    }
  }
  return { ...config, templateSettings: compact };
}

const getEn = (v: any): string => (typeof v === 'string' ? v : (v?.en || '')).trim();

export function reconcileIndustryConfigDefaults(config: any): any {
  if (!config || typeof config !== 'object') return config;

  const profile = getIndustryProfile(config.industry || config.industrySector || 'spices_condiments');
  const isSpices = profile.id === 'spices_condiments';
  const contentDefaults = getIndustryContentDefaults(profile.id);
  const footerDefaults = getIndustryFooterDefaults(profile.id, config.title || contentDefaults.title, config.trustPillars || contentDefaults.trustPillars);

  const subHeadline = getEn(config.footerSubBand?.headline);
  const subText = getEn(config.footerSubBand?.subtext);
  const subCta = getEn(config.footerSubBand?.buttonText);
  if (
    !config.footerSubBand ||
    !subHeadline ||
    (!isSpices && (/Agro-Forestry|Organic Spice|Forest Garden/i.test(subHeadline) || /Sri Lankan growers|forest garden spices/i.test(subText))) ||
    (!isSpices && subCta === 'Explore Harvest')
  ) {
    config.footerSubBand = footerDefaults.footerSubBand;
  }

  const policiesJson = JSON.stringify(config.footerPolicies || []);
  if (
    !Array.isArray(config.footerPolicies) ||
    config.footerPolicies.length === 0 ||
    /We guarantee premium quality for all our products/i.test(policiesJson) ||
    (!isSpices && /agro-forest|forest gardens|spices, herbs, and teas|bio standards/i.test(policiesJson))
  ) {
    config.footerPolicies = footerDefaults.footerPolicies;
  }
  if (!config.footerPoliciesTitle || !getEn(config.footerPoliciesTitle)) {
    config.footerPoliciesTitle = footerDefaults.footerPoliciesTitle;
  }

  const badgesJson = JSON.stringify(config.footerTrustBadges || []);
  if (
    !Array.isArray(config.footerTrustBadges) ||
    config.footerTrustBadges.length === 0 ||
    /High-quality products guaranteed/i.test(badgesJson) ||
    (!isSpices && /Matale|bio-forest|Agro-Forest|Coumarin/i.test(badgesJson))
  ) {
    config.footerTrustBadges = footerDefaults.footerTrustBadges;
  }

  const nlTitle = getEn(config.footerNewsletterTitle);
  const nlDesc = getEn(config.footerNewsletterDesc);
  if (
    !nlTitle ||
    /^(Newsletter)$/i.test(nlTitle) ||
    /latest updates and special offers directly to your inbox/i.test(nlDesc) ||
    (!isSpices && (/^(Harvest Newsletter|Sourcing Newsletter)$/i.test(nlTitle) || /spice harvest|crop harvest|quarterly spice/i.test(nlDesc)))
  ) {
    config.footerNewsletterTitle = footerDefaults.footerNewsletterTitle;
    config.footerNewsletterDesc = footerDefaults.footerNewsletterDesc;
  }
  if (!config.footerPrivacyNote || !getEn(config.footerPrivacyNote)) {
    config.footerPrivacyNote = footerDefaults.footerPrivacyNote;
  }

  const fContact = getEn(config.footerContactTitle);
  if (!fContact || /^(Contact Information)$/i.test(fContact) || (!isSpices && /^(Estate Processing Center|Matale Sourcing Office)$/i.test(fContact))) {
    config.footerContactTitle = footerDefaults.footerContactTitle;
  }
  if (!config.footerQuickLinksTitle || !getEn(config.footerQuickLinksTitle)) {
    config.footerQuickLinksTitle = footerDefaults.footerQuickLinksTitle;
  }
  if (!config.footerCategoriesTitle || !getEn(config.footerCategoriesTitle)) {
    config.footerCategoriesTitle = footerDefaults.footerCategoriesTitle;
  }

  const fDesc = getEn(config.footerDescription);
  if (!fDesc || /customizable e-commerce solution/i.test(fDesc) || (!isSpices && /spices, herbs, and teas|agro-forest|Matale/i.test(fDesc))) {
    config.footerDescription = footerDefaults.footerDescription;
  }

  const fText = getEn(config.footerText);
  if (!fText || /Your Brand/i.test(fText) || (!isSpices && /Ceylon Organics/i.test(fText))) {
    config.footerText = footerDefaults.footerText;
  }

  if (typeof config.contactAddress === 'string' && (config.contactAddress === '[Your Address]' || (!isSpices && /Aluvihare Road, Matale/i.test(config.contactAddress)))) {
    config.contactAddress = contentDefaults.contactAddress;
    config.address = contentDefaults.contactAddress;
  }
  if (typeof config.contactPhone === 'string' && (config.contactPhone === '[Your Phone]' || (!isSpices && config.contactPhone === '+94 66 222 4110'))) {
    config.contactPhone = contentDefaults.contactPhone;
    config.phone = contentDefaults.contactPhone;
  }
  if (typeof config.contactEmail === 'string' && (/yourstore\.com/i.test(config.contactEmail) || (!isSpices && /ceylonorganics/i.test(config.contactEmail)))) {
    config.contactEmail = contentDefaults.contactEmail;
    config.email = contentDefaults.contactEmail;
  }

  if (!isSpices) {
    if (typeof config.socialFb === 'string' && /ceylonorganics/i.test(config.socialFb)) config.socialFb = '';
    if (typeof config.socialIg === 'string' && /ceylonorganics/i.test(config.socialIg)) config.socialIg = '';
    if (typeof config.socialYt === 'string' && /ceylonorganics/i.test(config.socialYt)) config.socialYt = '';

    if (!getEn(config.tagline) || /agro-forest|Ceylon Organics|Alba grade/i.test(getEn(config.tagline))) {
      config.tagline = contentDefaults.tagline;
    }
    if (!getEn(config.aboutAward1Title) || /Geographical Indication|USDA & EU Organic/i.test(getEn(config.aboutAward1Title))) {
      config.aboutAward1Title = contentDefaults.aboutAward1Title;
      config.aboutAward1Desc = contentDefaults.aboutAward1Desc;
    }
    if (!getEn(config.aboutAward2Title) || /USDA & EU Organic/i.test(getEn(config.aboutAward2Title))) {
      config.aboutAward2Title = contentDefaults.aboutAward2Title;
      config.aboutAward2Desc = contentDefaults.aboutAward2Desc;
    }
    if (!getEn(config.contactOfficeTitle) || /Estate Processing Center|Matale Sourcing/i.test(getEn(config.contactOfficeTitle))) {
      config.contactOfficeTitle = footerDefaults.contactOfficeTitle;
    }
    if (!getEn(config.contactWelcomeTag) || /SPICE TRADING DESK/i.test(getEn(config.contactWelcomeTag))) {
      config.contactWelcomeTag = contentDefaults.contactWelcomeTag;
      config.contactGreetingTitle = contentDefaults.contactGreetingTitle;
      config.contactGreetingDesc = contentDefaults.contactGreetingDesc;
    }
    if (!getEn(config.aboutTitle) || /Spice Heritage|Organic Polyculture/i.test(getEn(config.aboutTitle))) {
      config.aboutTitle = contentDefaults.aboutTitle;
      config.aboutPageTag = contentDefaults.aboutPageTag;
      config.aboutFocusDesc = contentDefaults.aboutFocusDesc;
      config.aboutText = contentDefaults.aboutText;
    }
  }

  const slidesJson = JSON.stringify(config.heroSlides || []);
  if (
    !Array.isArray(config.heroSlides) ||
    config.heroSlides.length === 0 ||
    (!isSpices && /agro-forest|forest garden|spice|Explore Harvest/i.test(slidesJson))
  ) {
    config.heroSlides = footerDefaults.heroSlides;
  }

  if (!getEn(config.glossarySectionTitle) || (!isSpices && /Herbology|Botanical|Spice/i.test(getEn(config.glossarySectionTitle)))) {
    config.glossarySectionTag = footerDefaults.glossarySectionTag;
    config.glossarySectionTitle = footerDefaults.glossarySectionTitle;
    config.glossarySectionDesc = footerDefaults.glossarySectionDesc;
  }

  if (!getEn(config.testimonialsTitle) || (!isSpices && /Ayubowan|Forest Garden|Spice/i.test(getEn(config.testimonialsTitle)))) {
    config.testimonialsTag = footerDefaults.testimonialsTag;
    config.testimonialsTitle = footerDefaults.testimonialsTitle;
    config.testimonialsSubtitle = footerDefaults.testimonialsSubtitle;
  }

  if (!isSpices && Array.isArray(config.testimonials) && config.testimonials.some((item: any) => /cinnamon quills|black pepper|bee honey/i.test(`${item?.text || ''} ${item?.comment || ''} ${item?.product || ''}`))) {
    config.testimonials = [];
  }

  return config;
}
