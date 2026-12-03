import type {
  SeedFeatureFlagRecord,
  SeedSystemConfigRecord,
  SeedTenantRecord,
  SeedTenantProviderConfigRecord,
  SeedIndustryAttributeRecord
} from './seedManifestTypes';

// 01_lookup_seed.sql -> feature_flags
export const SEED_FEATURE_FLAGS: SeedFeatureFlagRecord[] = [
  {
    id: 'FFG-CORE-001',
    systemUid: 'FFG-CORE-001',
    featureKey: 'core_storefront',
    name: 'Core Storefront Catalog',
    description: 'Main public catalog, category browsing, and product rendering engine',
    enabled: true,
    category: 'core',
    moduleKey: 'storefront',
    isSystemCore: true,
    rolloutPercentage: 100,
    tenantId: 'TNT-DEF-001',
    updatedBy: 'System Seed'
  },
  {
    id: 'FFG-CORE-002',
    systemUid: 'FFG-CORE-002',
    featureKey: 'product_management',
    name: 'Product Management Engine',
    description: 'Product CRUD, attributes, variants, and categories management',
    enabled: true,
    category: 'core',
    moduleKey: 'products',
    isSystemCore: true,
    rolloutPercentage: 100,
    tenantId: 'TNT-DEF-001',
    updatedBy: 'System Seed'
  },
  {
    id: 'FFG-CORE-003',
    systemUid: 'FFG-CORE-003',
    featureKey: 'order_processing',
    name: 'Orders & Fulfillment Engine',
    description: 'Order placement, status workflow, and customer fulfillment tracking',
    enabled: true,
    category: 'core',
    moduleKey: 'orders',
    isSystemCore: true,
    rolloutPercentage: 100,
    tenantId: 'TNT-DEF-001',
    updatedBy: 'System Seed'
  },
  {
    id: 'FFG-COMM-004',
    systemUid: 'FFG-COMM-004',
    featureKey: 'coupons_promotions',
    name: 'Coupons & Discount Promotions',
    description: 'Promotions management, discount codes, percentage & flat vouchers',
    enabled: true,
    category: 'commerce',
    moduleKey: 'coupons',
    isSystemCore: false,
    rolloutPercentage: 100,
    tenantId: 'TNT-DEF-001',
    updatedBy: 'System Seed'
  }
];

// 02_foundation_seed.sql -> system_configuration
export const SEED_SYSTEM_CONFIGURATION: SeedSystemConfigRecord[] = [
  { id: 'CFG-UI-001', config_key: 'layout_template', config_value: 'emerald' },
  { id: 'CFG-THM-002', config_key: 'active_theme', config_value: 'theme-organic-emerald' },
  { id: 'CFG-IND-003', config_key: 'industry', config_value: 'spices_condiments' },
  { id: 'CFG-CUR-004', config_key: 'store_currency', config_value: 'LKR' },
  { id: 'CFG-LNG-005', config_key: 'default_language', config_value: 'en' },
  { id: 'CFG-LNG-006', config_key: 'supported_languages', config_value: '["en", "si", "ta"]' },
  { id: 'CFG-TAX-007', config_key: 'tax_rate_percentage', config_value: '0' },
  { id: 'CFG-SHP-008', config_key: 'free_shipping_threshold_lkr', config_value: '5000' }
];

// 03_merchant_seed.sql -> tenants
export const SEED_TENANTS: SeedTenantRecord[] = [
  {
    id: 'TNT-SYS-001',
    systemUid: 'TNT-SYS-001',
    name: 'Ceylon Organics Platform Host',
    planType: 'enterprise',
    status: 'active',
    trialEndsAt: '2099-12-31T23:59:59Z',
    maxCouriers: 10,
    maxProducts: 10000,
    allowedCouriers: ['koombiyo', 'domex', 'pronto', 'slpost'],
    allowedPaymentMethods: ['payhere', 'webxpay', 'koko', 'cod', 'bank_transfer'],
    features: {
      onlineIpga: true,
      whatsappCheckout: true,
      codSmsOtp: true,
      serviceBooking: true,
      bnplWidgets: true,
      b2bQuotes: true,
      codRemittance: true,
      customSmsGateway: true
    }
  },
  {
    id: 'TNT-DEF-001',
    systemUid: 'TNT-DEF-001',
    name: 'Ceylon Organics (Pvt) Ltd',
    planType: 'pro',
    status: 'active',
    trialEndsAt: '2027-12-31T23:59:59Z',
    maxCouriers: 5,
    maxProducts: 2000,
    allowedCouriers: ['koombiyo', 'domex', 'pronto'],
    allowedPaymentMethods: ['payhere', 'koko', 'cod', 'bank_transfer'],
    features: {
      onlineIpga: true,
      whatsappCheckout: true,
      codSmsOtp: true,
      serviceBooking: false,
      bnplWidgets: true,
      b2bQuotes: false,
      codRemittance: true,
      customSmsGateway: false
    }
  }
];

// 03_merchant_seed.sql -> tenant_provider_configs
export const SEED_TENANT_PROVIDER_CONFIGS: SeedTenantProviderConfigRecord[] = [
  {
    id: 'TPC-PAY-PHR-01',
    systemUid: 'TPC-PAY-PHR-01',
    tenantId: 'TNT-DEF-001',
    providerId: 'payhere',
    category: 'payment',
    environment: 'sandbox',
    merchantId: '1211111',
    secretReference: 'PAYHERE_SECRET_DEFAULT',
    enabled: true
  },
  {
    id: 'TPC-PAY-KOK-02',
    systemUid: 'TPC-PAY-KOK-02',
    tenantId: 'TNT-DEF-001',
    providerId: 'koko',
    category: 'payment',
    environment: 'sandbox',
    merchantId: 'KOKO-TEST-MERCHANT-01',
    secretReference: 'KOKO_API_KEY_DEFAULT',
    enabled: true
  },
  {
    id: 'TPC-LOG-KMB-03',
    systemUid: 'TPC-LOG-KMB-03',
    tenantId: 'TNT-DEF-001',
    providerId: 'koombiyo',
    category: 'logistics',
    environment: 'sandbox',
    merchantId: 'KOOMBIYO-SME-009',
    secretReference: 'KOOMBIYO_API_KEY_DEFAULT',
    enabled: true
  },
  {
    id: 'TPC-LOG-DMX-04',
    systemUid: 'TPC-LOG-DMX-04',
    tenantId: 'TNT-DEF-001',
    providerId: 'domex',
    category: 'logistics',
    environment: 'sandbox',
    merchantId: 'DOMEX-LK-883',
    secretReference: 'DOMEX_API_KEY_DEFAULT',
    enabled: true
  }
];

// 04_catalog_seed.sql -> industry_product_attributes
export const SEED_INDUSTRY_ATTRIBUTES: SeedIndustryAttributeRecord[] = [
  {
    id: 'ATR-SPIC-001',
    attributeId: 'ATR-SPIC-001',
    systemUid: 'ATR-SPIC-001',
    industryUid: 'IND-SPIC-001',
    industryId: 'spices_condiments',
    attributeKey: 'origin',
    attributeLabel: { en: 'Origin Region', si: 'නිෂ්පාදන ප්‍රදේශය', ta: 'உற்பத்தி பகுதி' },
    attributeType: 'text',
    options: [],
    placeholder: null,
    unit: null
  },
  {
    id: 'ATR-SPIC-002',
    attributeId: 'ATR-SPIC-002',
    systemUid: 'ATR-SPIC-002',
    industryUid: 'IND-SPIC-001',
    industryId: 'spices_condiments',
    attributeKey: 'grade',
    attributeLabel: { en: 'Harvest Grade', si: 'තත්ත්ව ශ්‍රේණිය', ta: 'தர நிலை' },
    attributeType: 'select',
    options: ['Alba', 'C5 Special', 'C4', 'Organic Grade A'],
    placeholder: null,
    unit: null
  }
];
