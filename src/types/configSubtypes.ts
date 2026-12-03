import { LocalizedString } from './common.types';

export type ViewportKey = 'mobile' | 'tablet' | 'desktop';

export type HomeSectionKey =
  | 'hero'
  | 'trustPillars'
  | 'categories'
  | 'shoppingHub'
  | 'promoBanner'
  | 'latestProducts'
  | 'brandStory'
  | 'glossary'
  | 'testimonials'
  | 'newsletter'
  | 'recentOrdersPopup';

export type ViewportVisibilityMap = Partial<Record<HomeSectionKey, boolean>>;

export type MobileGridCols = 1 | 2;
export type TabletGridCols = 'auto' | 1 | 2 | 3;
export type DesktopGridCols = 'auto' | 1 | 2 | 3 | 4;

export interface ProductGridViewportColumns {
  mobile?: MobileGridCols;
  tablet?: TabletGridCols;
  desktop?: DesktopGridCols;
}

export interface ProductGridColumnsConfig {
  home?: ProductGridViewportColumns;
  shop?: ProductGridViewportColumns;
}

export interface PageSectionsConfig {
  home?: {
    hero?: boolean;
    trustPillars?: boolean;
    categories?: boolean;
    shoppingHub?: boolean;
    promoBanner?: boolean;
    latestProducts?: boolean;
    brandStory?: boolean;
    glossary?: boolean;
    testimonials?: boolean;
    newsletter?: boolean;
    recentOrdersPopup?: boolean;
  };
  homeViewports?: {
    mobile?: ViewportVisibilityMap;
    tablet?: ViewportVisibilityMap;
    desktop?: ViewportVisibilityMap;
  };
  productGridColumns?: ProductGridColumnsConfig;
  shop?: {
    hero?: boolean;
    filters?: boolean;
    products?: boolean;
  };
  about?: {
    header?: boolean;
    story?: boolean;
    values?: boolean;
    image?: boolean;
  };
  contact?: {
    header?: boolean;
    officeInfo?: boolean;
    map?: boolean;
    form?: boolean;
  };
}

export interface ConfigFooterQuickLink {
  id: string;
  title: LocalizedString | string;
  url?: string;
  page?: 'home' | 'shop' | 'about' | 'contact';
  enabled: boolean;
}

export interface ConfigFooterPolicy {
  id: string;
  title: LocalizedString | string;
  text: LocalizedString | string;
  icon?: string;
}

export interface ConfigFooterTrustBadge {
  id: string;
  title: LocalizedString | string;
  desc: LocalizedString | string;
  icon?: string;
  enabled?: boolean;
  imageUrl?: string;
}

export interface ConfigFooterSubBand {
  enabled?: boolean;
  headline?: LocalizedString | string;
  subtext?: LocalizedString | string;
  buttonText?: LocalizedString | string;
  buttonLink?: string;
  icon?: string;
}

export interface ConfigTrustPillar {
  id: string;
  title: LocalizedString | string;
  desc: LocalizedString | string;
  icon?: string;
}

export interface ConfigTestimonial {
  id: string;
  name: string;
  role: string;
  comment?: LocalizedString | string;
  text?: LocalizedString | string;
  rating: number;
  avatar?: string;
  location?: string;
  date?: string;
  product?: string;
}

export interface ConfigFeatureLimits {
  products: number;
  categories: number;
  bankAccounts: number;
  pickupLocations: number;
  deliveryDistricts: number;
  couriers: number;
  adminUsers: number;
  variantsPerProduct?: number;
  banners?: number;
}

export interface ConfigSecuritySettings {
  sessionTimeoutMinutes: number;
  restrictConcurrentSessions?: boolean;
  maxConcurrentSessions?: number;
  enforceIpBinding?: boolean;
  requireMfaForAdmins?: boolean;
  passwordExpiryDays?: number;
  minPasswordLength?: number;
  requireSpecialChars?: boolean;
  maxFailedLoginAttempts?: number;
}

export interface ConfigBankAccount {
  id: string;
  bankName: string;
  branchName?: string;
  accountNo: string;
  holderName: string;
  swiftCode?: string;
  active: boolean;
}

export interface ConfigTemplateSettingEntry {
  primaryColor: string;
  secondaryColor: string;
  fontStyle: 'serif' | 'sans' | 'mono' | 'display';
  themeMode?: 'light' | 'dark';
  title: string;
  description: string;
  heroBannerImage: string;
  aboutTitle: string;
  aboutText: string;
  aboutImage: string;
  footerDescription: string;
  contactPhone: string;
  contactAddress: string;
  contactEmail: string;
  promoBannerText: string;
  promoBannerEnabled: boolean;
  promoBannerBg: string;
  promoBannerTextColor: string;
}

export interface ConfigMenuManagerItem {
  id: string;
  name: LocalizedString;
  enabled: boolean;
  showCategories?: boolean;
  selectedCategories?: string[];
}

export interface ConfigHeroSlide {
  id: string;
  title?: LocalizedString | string;
  subtitle?: LocalizedString | string;
  bgImage?: string;
  ctaText?: LocalizedString | string;
  ctaLink?: string;
  order: number;
  enabled: boolean;
}

export interface ConfigHeroSliderHistoryEntry {
  event: string;
  timestamp: string;
  user?: string;
  details?: string;
}

export interface ConfigNewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
  status: 'active' | 'unsubscribed' | 'suppressed';
  consentGiven: boolean;
  source?: string;
}

export interface ConfigNewsletterCampaign {
  id: string;
  subject: string;
  content: string;
  group?: 'all' | 'customers' | 'subscribers';
  sentAt?: string;
  status: 'draft' | 'sending' | 'sent' | 'failed';
  error?: string;
  recipientCount?: number;
}

export interface ConfigSocialProfiles {
  facebook?: { url: string; connected?: boolean };
  instagram?: { url: string; connected?: boolean };
  twitter?: { url: string; connected?: boolean };
  whatsapp?: { url: string; connected?: boolean };
  youtube?: { url: string; connected?: boolean };
}

export interface ConfigSeoSettings {
  metaTitle?: LocalizedString | string;
  metaDescription?: LocalizedString | string;
  ogTitle?: LocalizedString | string;
  ogDescription?: LocalizedString | string;
  ogImage?: string;
  keywords?: string[];
  canonicalUrl?: string;
}

export interface ConfigReturnPolicy {
  enabled: boolean;
  windowDays: number;
  restockingFeePercentage: number;
  allowDefective: boolean;
  allowChangeOfMind: boolean;
  requireProofImages: boolean;
  policyNotes?: string;
}

export interface ConfigSiteSuspension {
  disabled: boolean;
  mode: 'temporary' | 'permanent' | 'none';
  startTime?: string;
  endTime?: string;
  timezone?: string;
  title?: string;
  notice?: string;
  updatedBy?: string;
  updatedAt?: string;
  confirmedPermanent?: boolean;
}

export interface ConfigPromotionalBadge {
  enabled: boolean;
  productId?: string;
  label?: LocalizedString | string;
  badgeType?: 'spotlight' | 'featured' | 'bestseller';
}

export type PreloaderVisualStyle = 'editorial-split' | 'cinematic-backdrop' | 'minimal-spotlight';
export type PreloaderTransitionStyle = 'slide-fade' | 'crossfade' | 'ken-burns';

export interface ConfigPreloaderMessage {
  id: string;
  kicker?: LocalizedString | string;
  headline: LocalizedString | string;
  subtext: LocalizedString | string;
  ctaLabel?: LocalizedString | string;
  imageUrl?: string;
  targetCategoryId?: string;
  enabled: boolean;
  order: number;
}

export interface ConfigPreloaderConfig {
  enabled: boolean;
  showBrandLogo: boolean;
  showPortfolioChips: boolean;
  showSlideIndicators?: boolean;
  allowSkip: boolean;
  visualStyle?: PreloaderVisualStyle;
  transitionStyle?: PreloaderTransitionStyle;
  rotationIntervalMs: number;
  minHoldMs: number;
  messages: ConfigPreloaderMessage[];
  updatedAt?: string;
}

export type AdminViewMode = 'basic' | 'moderate' | 'complete';

export interface AdminWorkspacePolicy {
  packagePlan?: 'free_trial' | 'basic' | 'pro' | 'custom';
  maxAllowedViewMode?: AdminViewMode;
  lockedBySuperAdmin?: boolean;
  lockedMode?: AdminViewMode;
  commitmentExtended?: boolean;
  trialEndsAt?: string;
  updatedBy?: string;
  updatedAt?: string;
  note?: string;
}

