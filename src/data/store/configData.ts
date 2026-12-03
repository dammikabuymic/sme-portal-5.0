import { getIndustryContentDefaults } from '../industry-profiles/industryContentDefaults';
import { getIndustryFooterDefaults } from '../../utils/industry/industryFooterDefaults';

const baseDefaults = getIndustryContentDefaults('spices_condiments');
const footerDefaults = getIndustryFooterDefaults('spices_condiments', baseDefaults.title, baseDefaults.trustPillars);

export const initialConfig: any = {
  industry: 'spices_condiments',
  industrySector: 'spices_condiments',
  defaultUnit: '100g Pack',
  workflowType: 'ecommerce',
  title: baseDefaults.title,
  siteName: baseDefaults.title.en,
  tagline: baseDefaults.tagline,
  description: baseDefaults.description,
  logoUrl: '',
  pageSections: {
    home: {
      hero: true,
      trustPillars: true,
      categories: true,
      shoppingHub: true,
      promoBanner: true,
      latestProducts: true,
      brandStory: true,
      glossary: true,
      testimonials: true,
      newsletter: true,
      recentOrdersPopup: true
    },
    homeViewports: {
      mobile: {
        hero: true,
        trustPillars: true,
        categories: true,
        shoppingHub: true,
        promoBanner: true,
        latestProducts: true,
        brandStory: false,
        glossary: false,
        testimonials: true,
        newsletter: true,
        recentOrdersPopup: false
      },
      tablet: {
        hero: true,
        trustPillars: true,
        categories: true,
        shoppingHub: true,
        promoBanner: true,
        latestProducts: true,
        brandStory: true,
        glossary: true,
        testimonials: true,
        newsletter: true,
        recentOrdersPopup: true
      },
      desktop: {
        hero: true,
        trustPillars: true,
        categories: true,
        shoppingHub: true,
        promoBanner: true,
        latestProducts: true,
        brandStory: true,
        glossary: true,
        testimonials: true,
        newsletter: true,
        recentOrdersPopup: true
      }
    },
    productGridColumns: {
      home: { mobile: 1, tablet: 'auto', desktop: 'auto' },
      shop: { mobile: 1, tablet: 'auto', desktop: 'auto' }
    },
    shop: {
      hero: true,
      filters: true,
      products: true
    },
    about: {
      header: true,
      story: true,
      values: true,
      image: true
    },
    contact: {
      header: true,
      officeInfo: true,
      map: true,
      form: true
    }
  },
  heroBadge: baseDefaults.heroBadge,
  heroSlogan: baseDefaults.heroSlogan,
  heroSubtext: baseDefaults.heroSubtext,
  heroBannerImage: baseDefaults.heroBannerImage,
  heroBtnPrimary: baseDefaults.heroBtnPrimary,
  heroBtnSecondary: baseDefaults.heroBtnSecondary,
  heroSlides: footerDefaults.heroSlides,
  homePromoBannerTag: baseDefaults.homePromoBannerTag,
  homePromoBannerTitle: baseDefaults.homePromoBannerTitle,
  homePromoBannerSubtitle: baseDefaults.homePromoBannerSubtitle,
  homePromoBannerBtnText: baseDefaults.homePromoBannerBtnText,
  homePromoBannerImg: baseDefaults.homePromoBannerImg,
  trustPillars: baseDefaults.trustPillars,
  aboutTitle: baseDefaults.aboutTitle,
  aboutPageTag: baseDefaults.aboutPageTag,
  aboutFocusDesc: baseDefaults.aboutFocusDesc,
  aboutText: baseDefaults.aboutText,
  aboutImage: baseDefaults.aboutImage,
  aboutAward1Title: baseDefaults.aboutAward1Title,
  aboutAward1Desc: baseDefaults.aboutAward1Desc,
  aboutAward2Title: baseDefaults.aboutAward2Title,
  aboutAward2Desc: baseDefaults.aboutAward2Desc,
  contactWelcomeTag: baseDefaults.contactWelcomeTag,
  contactGreetingTitle: baseDefaults.contactGreetingTitle,
  contactGreetingDesc: baseDefaults.contactGreetingDesc,
  contactOfficeTitle: footerDefaults.contactOfficeTitle,
  contactMapTitle: footerDefaults.contactMapTitle,
  contactAddress: baseDefaults.contactAddress,
  address: baseDefaults.contactAddress,
  contactPhone: baseDefaults.contactPhone,
  phone: baseDefaults.contactPhone,
  contactEmail: baseDefaults.contactEmail,
  email: baseDefaults.contactEmail,
  contactHours: baseDefaults.contactHours,
  workingHours: baseDefaults.contactHours,
  contentBgImage: '',
  footerSubBand: footerDefaults.footerSubBand,
  footerDescription: footerDefaults.footerDescription,
  footerText: footerDefaults.footerText,
  footerQuickLinksTitle: footerDefaults.footerQuickLinksTitle,
  footerCategoriesTitle: footerDefaults.footerCategoriesTitle,
  footerPoliciesTitle: footerDefaults.footerPoliciesTitle,
  footerPolicies: footerDefaults.footerPolicies,
  footerTrustBadges: footerDefaults.footerTrustBadges,
  footerNewsletterTitle: footerDefaults.footerNewsletterTitle,
  footerNewsletterDesc: footerDefaults.footerNewsletterDesc,
  footerPrivacyNote: footerDefaults.footerPrivacyNote,
  footerContactTitle: footerDefaults.footerContactTitle,
  testimonialsTag: footerDefaults.testimonialsTag,
  testimonialsTitle: footerDefaults.testimonialsTitle,
  testimonialsSubtitle: footerDefaults.testimonialsSubtitle,
  glossarySectionTag: footerDefaults.glossarySectionTag,
  glossarySectionTitle: footerDefaults.glossarySectionTitle,
  glossarySectionDesc: footerDefaults.glossarySectionDesc,
  socialFb: '#',
  socialIg: '#',
  socialYt: '#',
  shopSubmenuEnabled: true,
  uploadedImages: [],
  layoutTemplate: 'emerald',
  templateConfigured: false,
  themeMode: 'light',
  primaryColor: '#047857',
  limitsActive: true,
  tier: 'DEMO_LOCKED',
  licenseKey: '',
  adminViewMode: 'basic',
  adminWorkspacePolicy: {
    packagePlan: 'free_trial',
    maxAllowedViewMode: 'complete',
    lockedBySuperAdmin: false,
    commitmentExtended: false
  },
  shippingFirstKgCharge: 350,
  shippingAdditionalKgCharge: 150,
  bankAccounts: [
    { id: 'bank-1', bankName: 'Commercial Bank PLC', accountNo: '0000000000', holderName: baseDefaults.title.en, active: true }
  ],
  menuManager: [
    { id: 'home', name: { en: 'Home', si: 'මුල් පිටුව', ta: 'முகப்பு' }, enabled: true },
    { id: 'shop', name: { en: 'Shop', si: 'කඩය', ta: 'கடை' }, enabled: true, showCategories: true, selectedCategories: [] },
    { id: 'about', name: { en: 'About Us', si: 'අප ගැන', ta: 'எங்களைப் பற்றி' }, enabled: true },
    { id: 'contact', name: { en: 'Contact', si: 'සම්බන්ධ වන්න', ta: 'தொடர்பு கொள்ள' }, enabled: true }
  ]
};
