export const ALL_SQL_SEEDED_TABLES = [
  'tenants',
  'system_configuration',
  'feature_flags',
  'tenant_provider_configs',
  'staff',
  'districts',
  'couriers',
  'pickup_locations',
  'categories',
  'industries',
  'industry_product_attributes',
  'products',
  'customers',
  'orders',
  'payments',
  'shipments',
  'coupons',
  'referral_promoters',
  'promotion_events',
  'referral_tracking',
  'site_templates',
  'media_assets',
  'glossary',
  'translation_glossary',
  'static_translations',
  'translation_memory',
  'audit_logs',
  'payment_audit_logs'
] as const;

export const CANONICAL_INDUSTRY_UID_MAP: Record<string, string> = {
  spices_condiments: 'IND-SPIC-001',
  tea_coffee: 'IND-TEAC-002'
};

export interface SeedFeatureFlagRecord {
  id: string;
  systemUid: string;
  featureKey: string;
  name: string;
  description: string;
  enabled: boolean;
  category: string;
  moduleKey: string;
  isSystemCore: boolean;
  rolloutPercentage: number;
  tenantId: string;
  updatedBy: string;
}

export interface SeedSystemConfigRecord {
  id: string;
  config_key: string;
  config_value: string;
}

export interface SeedTenantRecord {
  id: string;
  systemUid: string;
  name: string;
  planType: 'free_trial' | 'basic' | 'pro' | 'custom' | 'enterprise';
  status: string;
  trialEndsAt: string;
  maxCouriers: number;
  maxProducts: number;
  allowedCouriers: string[];
  allowedPaymentMethods: string[];
  features: Record<string, boolean>;
}

export interface SeedTenantProviderConfigRecord {
  id: string;
  systemUid: string;
  tenantId: string;
  providerId: string;
  category: 'payment' | 'logistics';
  environment: 'sandbox' | 'production';
  merchantId: string;
  secretReference: string;
  enabled: boolean;
}

export interface SeedIndustryAttributeRecord {
  id: string;
  attributeId: string;
  systemUid: string;
  industryUid: string;
  industryId: string;
  attributeKey: string;
  attributeLabel: Record<string, string>;
  attributeType: string;
  options: string[];
  placeholder?: string | null;
  unit?: string | null;
}

export interface SeedPaymentRecord {
  id: string;
  paymentId: string;
  orderId: string;
  tenantId: string;
  provider: string;
  transactionId: string;
  amount: number;
  currency: string;
  normalizedStatus: string;
  idempotencyKey: string;
}

export interface SeedShipmentRecord {
  id: string;
  shipmentId: string;
  orderId: string;
  tenantId: string;
  provider: string;
  trackingNumber: string;
  trackingUrl: string;
  status: string;
  shippingCostLkr: number;
  isCod: boolean;
  codAmountLkr: number;
}

export interface SeedSiteTemplateRecord {
  id: string;
  template_id: string;
  template_number: number;
  template_name: string;
  template_ref: string;
  description: string;
  is_active: boolean;
  settings: Record<string, any>;
  content_config: Record<string, any>;
}

export interface SeedMediaAssetRecord {
  id: string;
  publicId: string;
  url: string;
  secureUrl: string;
  format: string;
  bytes: number;
  width: number;
  height: number;
  folder: string;
  tenantId: string;
}

export interface SeedTranslationGlossaryRecord {
  id: string;
  term_si: string;
  term_en: string;
  term_ta: string;
}

export interface SeedStaticTranslationRecord {
  id: string;
  key: string;
  en: string;
  si: string;
  ta: string;
}

export interface SeedTranslationMemoryRecord {
  id: string;
  language_from: string;
  language_to: string;
  source_text: string;
  translated_text: string;
  confidence: number;
  source: string;
  translation_source: string;
  version: number;
}

export interface SeedPaymentAuditLogRecord {
  id: string;
  auditUid: string;
  paymentId: string;
  orderId: string;
  tenantId: string;
  previousState: string;
  newState: string;
  providerId: string;
  transactionId: string;
  actor: string;
  reason: string;
}
