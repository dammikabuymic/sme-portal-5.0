import { LocalizedString } from './common.types';

export interface TranslationGlossaryItem {
  term_si: string;
  term_en: string;
  term_ta?: string;
}

export interface TranslationCacheItem {
  sinhala_text: string;
  english_text: string;
  tamil_text?: string;
  context?: string;
  confidence?: number;
  requires_review?: boolean;
  low_confidence_reason?: string;
  created_at?: string;
}

export interface StaticTranslationItem {
  key: string;
  en: string;
  si: string;
  ta?: string;
}

export interface SiteTemplate {
  template_id: string;
  template_number: number;
  template_name: string;
  template_ref: string;
  base_layout?: string;
  description?: string;
  is_active: boolean;
  is_user_selected?: boolean;
  settings: any;
  content_config?: any;
  updated_at?: string;
}

export interface IndustryDbProfile {
  industry_id: string;
  group_id?: string;
  name: LocalizedString | string;
  description: LocalizedString | string;
  icon_name?: string;
  default_unit?: string;
  is_active: boolean;
  hero_badge?: LocalizedString | string;
  hero_slogan?: LocalizedString | string;
  hero_subtext?: LocalizedString | string;
  sample_categories?: any[];
  sample_products?: any[];
  sample_coupons?: any[];
  content_defaults?: any;
  updated_at?: string;
}

export interface IndustryProductAttribute {
  attribute_id: string;
  industry_id: string;
  attribute_key: string;
  attribute_label: LocalizedString | string;
  attribute_type: string;
  options?: string[];
  placeholder?: string;
  unit?: string;
}

export interface MerchantProfile {
  id: string;
  businessName: string;
  tenantSlug: string;
  customDomain?: string;
  ownerEmail: string;
  contactPhone?: string;
  currency: string;
  countryCode: string;
  taxRegistrationNo?: string;
  taxRatePercent?: number;
  region: string;
  tier: 'FREE' | 'STANDARD' | 'ENTERPRISE_UNLIMITED' | 'CUSTOM';
  status: 'active' | 'suspended' | 'onboarding';
  createdAt: string;
}

export interface WarehouseLocation {
  id: string;
  name: string;
  code: string;
  city: string;
  district: string;
  address: string;
  contactPerson?: string;
  phone?: string;
  isPrimary: boolean;
  isActive: boolean;
}

export interface InventoryStockLedger {
  id: string;
  productId: string;
  productName: string;
  variantSku?: string;
  warehouseId: string;
  warehouseName: string;
  stockOnHand: number;
  stockReserved: number;
  reorderPoint: number;
  lastRestockedAt: string;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  customerName: string;
  paymentGateway: 'cod' | 'card' | 'bank_transfer' | 'stripe' | 'payhere' | 'koko';
  transactionRef: string;
  amount: number;
  currency: string;
  feeDeducted: number;
  netAmount: number;
  status: 'COMPLETED' | 'PENDING' | 'REFUNDED' | 'FAILED';
  createdAt: string;
}

export interface MerchantPayoutLedger {
  id: string;
  merchantId: string;
  payoutRef: string;
  periodStart: string;
  periodEnd: string;
  grossRevenue: number;
  commissionDeducted: number;
  gatewayFees: number;
  netPayout: number;
  status: 'SETTLED' | 'PROCESSING' | 'PENDING';
  settledAt?: string;
}

export interface WebhookEndpoint {
  id: string;
  name: string;
  targetUrl: string;
  secretToken: string;
  subscribedEvents: ('order.created' | 'order.status_updated' | 'inventory.low_stock' | 'payout.settled')[];
  isActive: boolean;
  lastTriggeredAt?: string;
  failureCount: number;
}
