import { LocalizedString, UploadedImage } from './common.types';
import { VariantCategoryConfig } from './product.types';
import {
  PageSectionsConfig,
  ConfigFooterQuickLink,
  ConfigFooterPolicy,
  ConfigFooterTrustBadge,
  ConfigFooterSubBand,
  ConfigTrustPillar,
  ConfigTestimonial,
  ConfigFeatureLimits,
  ConfigSecuritySettings,
  ConfigBankAccount,
  ConfigTemplateSettingEntry,
  ConfigMenuManagerItem,
  ConfigHeroSlide,
  ConfigHeroSliderHistoryEntry,
  ConfigNewsletterSubscriber,
  ConfigNewsletterCampaign,
  ConfigSocialProfiles,
  ConfigSeoSettings,
  ConfigReturnPolicy,
  ConfigSiteSuspension,
  ConfigPromotionalBadge,
  ConfigPreloaderConfig,
  AdminViewMode,
  AdminWorkspacePolicy
} from './configSubtypes';

export * from './configSubtypes';

export interface Config {
  title: LocalizedString | string;
  description: LocalizedString | string;
  pageSections?: PageSectionsConfig;
  activeThemeLayout?: string;
  storyTitle?: LocalizedString | string;
  footerText?: LocalizedString | string;
  tagline?: LocalizedString | string;
  heroHeadline?: LocalizedString | string;
  heroSubtext?: LocalizedString | string;
  shopBannerUrl?: string;
  glossary?: any[];
  dictionary?: Record<string, any>;
  industry?: string;
  industrySector?: string;
  defaultUnit?: string;
  workflowType?: string;
  logoUrl?: string;
  enableInvoiceGen?: boolean;
  enablePackingList?: boolean;
  enableDeliveryNote?: boolean;
  enableInvoiceAtCart?: boolean;
  enableShippingLogistics?: boolean;
  showProductPrices?: boolean;
  serviceFulfillmentMode?: 'facility' | 'onsite' | 'experience' | 'retail';
  heroBannerImage?: string;
  contentBgImage?: string;
  aboutImageUrl?: string;
  featuredProductIds?: string[];
  heroFeaturedProductId?: string;
  heroFeaturedProductIds?: string[];
  footerDescription?: LocalizedString | string;
  footerQuickLinksTitle?: LocalizedString | string;
  footerQuickLinks?: ConfigFooterQuickLink[];
  footerCategoriesTitle?: LocalizedString | string;
  footerPoliciesTitle?: LocalizedString | string;
  footerPolicies?: ConfigFooterPolicy[];
  footerTrustBadges?: ConfigFooterTrustBadge[];
  footerSubBand?: ConfigFooterSubBand;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  ogImage?: string;
  newsletterTag?: LocalizedString | string;
  newsletterWelcome?: LocalizedString | string;
  footerNewsletterTitle?: LocalizedString | string;
  footerNewsletterDesc?: LocalizedString | string;
  footerPrivacyNote?: LocalizedString | string;
  footerContactTitle?: LocalizedString | string;
  shopSubmenuEnabled?: boolean;
  socialTwitter?: string;
  socialWhatsapp?: string;
  uploadedImages?: UploadedImage[];
  mediaFolders?: string[];
  upgradeRequested?: boolean;
  layoutTemplate?: string;
  templateConfigured?: boolean;
  primaryColor: string;
  secondaryColor?: string;
  themeMode?: 'light' | 'dark';
  adminThemeColor?: 'emerald' | 'indigo' | 'slate' | 'amber' | 'rose' | 'ocean';
  fontStyle?: 'serif' | 'sans' | 'mono' | 'display';
  promoBannerText?: string;
  promoBannerEnabled?: boolean;
  promoBannerBg?: string;
  promoBannerTextColor?: string;
  socialFb?: string;
  socialIg?: string;
  socialYt?: string;
  aboutTitle?: LocalizedString | string;
  aboutText?: LocalizedString | string;
  aboutImage?: string;
  contactWelcomeTag?: LocalizedString | string;
  contactGreetingTitle?: LocalizedString | string;
  contactGreetingDesc?: LocalizedString | string;
  contactPhone?: string;
  contactAddress?: string;
  contactEmail?: string;
  contactOfficeTitle?: LocalizedString | string;
  pricingModel?: string;
  inventoryModel?: string;
  shippingWorkflow?: string;
  heroSlogan?: LocalizedString | string;
  address?: string;
  phone?: string;
  email?: string;
  contactHours?: string;
  workingHours?: string;
  contactHoursDesc?: LocalizedString | string;
  contactMapTitle?: LocalizedString | string;
  contactMapCoords?: LocalizedString | string;
  heroBadge?: LocalizedString | string;
  heroBtnPrimary?: LocalizedString | string;
  heroBtnSecondary?: LocalizedString | string;
  heroStat1Val?: LocalizedString | string;
  heroStat1Lbl?: LocalizedString | string;
  heroStat2Val?: LocalizedString | string;
  heroStat2Lbl?: LocalizedString | string;
  heroStat3Val?: LocalizedString | string;
  heroStat3Lbl?: LocalizedString | string;
  categoriesSectionTag?: LocalizedString | string;
  categoriesSectionTitle?: LocalizedString | string;
  categoriesSectionDesc?: LocalizedString | string;
  aboutSectionTag?: LocalizedString | string;
  aboutSectionBtn?: LocalizedString | string;
  aboutSectionBadgeTitle?: LocalizedString | string;
  aboutSectionBadgeDesc?: LocalizedString | string;
  productsSectionTag?: LocalizedString | string;
  productsSectionTitle?: LocalizedString | string;
  productsSectionBtn?: LocalizedString | string;
  productCardPriceLbl?: LocalizedString | string;
  productCardBtn?: LocalizedString | string;
  glossarySectionTag?: LocalizedString | string;
  glossarySectionTitle?: LocalizedString | string;
  glossarySectionDesc?: LocalizedString | string;
  trustPillars?: ConfigTrustPillar[];
  testimonials?: ConfigTestimonial[];
  testimonialsEnabled?: boolean;
  testimonialsTag?: LocalizedString | string;
  testimonialsTitle?: LocalizedString | string;
  testimonialsSubtitle?: LocalizedString | string;
  newsletterTitle?: LocalizedString | string;
  newsletterSubtitle?: LocalizedString | string;
  newsletterDiscountBadge?: LocalizedString | string;
  homePromoBannerCouponCode?: string;
  homePromoBannerEnabled?: boolean;
  homePromoBannerImg?: string;
  homePromoBannerTag?: LocalizedString | string;
  homePromoBannerTitle?: LocalizedString | string;
  homePromoBannerSubtitle?: LocalizedString | string;
  homePromoBannerBtnText?: LocalizedString | string;
  latestProductsEnabled?: boolean;
  featuredProductsEnabled?: boolean;
  featuredProductSortOrder?: 'manual' | 'latest' | 'sales';
  latestProductsTagline?: LocalizedString | string;
  latestProductsTitle?: LocalizedString | string;
  latestProductsSubtitle?: LocalizedString | string;
  aboutPageTag?: LocalizedString | string;
  aboutFocusDesc?: LocalizedString | string;
  aboutAward1Title?: LocalizedString | string;
  aboutAward1Desc?: LocalizedString | string;
  aboutAward2Title?: LocalizedString | string;
  aboutAward2Desc?: LocalizedString | string;
  aboutPractice1Title?: LocalizedString | string;
  aboutPractice1Desc?: LocalizedString | string;
  aboutPractice2Title?: LocalizedString | string;
  aboutPractice2Desc?: LocalizedString | string;
  aboutPractice3Title?: LocalizedString | string;
  aboutPractice3Desc?: LocalizedString | string;
  adminDefaultLanguage?: 'en' | 'si' | 'ta';
  translationEngine?: 'gemini' | 'static';
  enableAdminCamera?: boolean;
  enableWhatsAppInquiries?: boolean;
  enableRecentOrdersPopup?: boolean;
  recentOrdersPopupSource?: 'random' | 'actual';
  defaultCourier?: string;
  deliveryTimeframe?: string;
  limitsActive?: boolean;
  licenseKey?: string;
  tier?: 'FREE' | 'STANDARD' | 'ENTERPRISE_UNLIMITED' | 'T1' | 'T2' | 'T3' | 'DEMO_LOCKED' | 'CUSTOM';
  enableAiDescriptions?: boolean;
  enableAutoTranslation?: boolean;
  enableRiskProfiling?: boolean;
  enableWhatsappSlip?: boolean;
  enableBulkCourier?: boolean;
  enableAuditCsv?: boolean;
  featureLimits?: ConfigFeatureLimits;
  hostingDomain?: string;
  hostingProvider?: 'cloudflare' | 'vercel' | 'netlify' | 'custom';
  hostingSSL?: boolean;
  hostingCacheTTL?: number;
  hostingBuildDir?: string;
  hostingTargetBranch?: string;
  cfAccountId?: string;
  cfApiToken?: string;
  cfProjectName?: string;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
  storefrontDisabled?: boolean;
  storefrontDisabledTitle?: string;
  storefrontDisabledNotice?: string;
  featureFlags?: any[];
  centralConfig?: any;
  merchantNotices?: any[];
  maxSingleOrderLimit?: number;
  restrictToRegisteredDistrictsOnly?: boolean;
  enableCod?: boolean;
  shippingFirstKgCharge?: number;
  shippingAdditionalKgCharge?: number;
  securitySettings?: ConfigSecuritySettings;
  customTranslationDictionary?: {
    [key: string]: {
      en: string;
      si: string;
      ta: string;
    };
  };
  bankAccounts?: ConfigBankAccount[];
  variantCategories?: VariantCategoryConfig[];
  templateSettings?: {
    [templateId: string]: ConfigTemplateSettingEntry;
  };
  menuManager?: ConfigMenuManagerItem[];
  maxDesktopContentWidth?: 'full' | '1280px' | '1440px' | '1600px' | '1920px' | string;
  heroSliderEnabled?: boolean;
  heroSlides?: ConfigHeroSlide[];
  heroSliderUpgradeRequested?: boolean;
  heroSliderEntitlementStatus?: 'pending' | 'active' | 'expired' | 'none';
  heroSliderTrialStartedAt?: string;
  heroSliderTrialEndsAt?: string;
  heroSliderApprovedBy?: string;
  heroSliderApprovedAt?: string;
  heroSliderHistory?: ConfigHeroSliderHistoryEntry[];
  newsletterSubscribers?: ConfigNewsletterSubscriber[];
  newsletterCampaigns?: ConfigNewsletterCampaign[];
  socialProfiles?: ConfigSocialProfiles;
  seoSettings?: ConfigSeoSettings;
  returnPolicy?: ConfigReturnPolicy;
  siteSuspension?: ConfigSiteSuspension;
  promotionalBadge?: ConfigPromotionalBadge;
  homePromoBannerBtnLink?: string;
  homePromoBannerDiscountPct?: number;
  homePromoBannerBg?: string;
  homePromoBannerTextColor?: string;
  onboardingStatus?: 'PENDING_SETUP' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | string;
  storefrontSetupRequired?: boolean;
  storeName?: string;
  businessName?: string;
  tenantId?: string;
  preloaderConfig?: ConfigPreloaderConfig;
  adminViewMode?: AdminViewMode;
  adminWorkspacePolicy?: AdminWorkspacePolicy;
}
