export type OnboardingStepId = 'business_profile' | 'industry_selection' | 'store_settings' | 'catalog_review' | 'payment_setup';

export interface BusinessProfileData {
  businessName: string;
  displayName: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  city: string;
  country: string;
}

export interface IndustrySelectionData {
  industryId: string;
}

export interface StoreSettingsData {
  storeName: string;
  defaultCurrency: string;
  defaultLanguage: string;
  supportEmail: string;
}

export interface CatalogReviewData {
  confirmedReview: boolean;
}

export interface PaymentSetupData {
  paymentMethod: string;
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
}

export interface OnboardingDraft {
  businessProfile?: BusinessProfileData;
  industrySelection?: IndustrySelectionData;
  storeSettings?: StoreSettingsData;
  catalogReview?: CatalogReviewData;
  paymentSetup?: PaymentSetupData;
  [key: string]: any;
}

export interface IndustryTemplate {
  id: string;
  groupId: string;
  name: { [lang: string]: string } | string;
  description: { [lang: string]: string } | string;
  iconName: string;
  workflowType: string;
  pricingModel: string;
  inventoryModel: string;
  shippingWorkflow: string;
  heroBadge?: any;
  heroSlogan?: any;
  heroSubtext?: any;
  version: string;
}
