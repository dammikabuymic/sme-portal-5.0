import type {
  SeedPaymentRecord,
  SeedShipmentRecord,
  SeedSiteTemplateRecord,
  SeedMediaAssetRecord,
  SeedTranslationGlossaryRecord,
  SeedStaticTranslationRecord,
  SeedTranslationMemoryRecord,
  SeedPaymentAuditLogRecord
} from './seedManifestTypes';

// 06_sales_seed.sql -> payments & shipments
export const SEED_PAYMENTS: SeedPaymentRecord[] = [
  {
    id: 'PAY-PHR-2607-1001',
    paymentId: 'PAY-PHR-2607-1001',
    orderId: 'ORD-2607-1001',
    tenantId: 'TNT-DEF-001',
    provider: 'payhere',
    transactionId: 'TXN-PH-99281',
    amount: 2800.0,
    currency: 'LKR',
    normalizedStatus: 'PAID',
    idempotencyKey: 'IDEM-PAY-PH-1001'
  },
  {
    id: 'PAY-COD-2607-1002',
    paymentId: 'PAY-COD-2607-1002',
    orderId: 'ORD-2607-1002',
    tenantId: 'TNT-DEF-001',
    provider: 'cod',
    transactionId: 'COD-PENDING-1002',
    amount: 1880.0,
    currency: 'LKR',
    normalizedStatus: 'PENDING',
    idempotencyKey: 'IDEM-PAY-COD-1002'
  }
];

export const SEED_SHIPMENTS: SeedShipmentRecord[] = [
  {
    id: 'SHP-PRN-2607-1001',
    shipmentId: 'SHP-PRN-2607-1001',
    orderId: 'ORD-2607-1001',
    tenantId: 'TNT-DEF-001',
    provider: 'pronto',
    trackingNumber: 'PRN-882190',
    trackingUrl: 'https://prontolanka.lk/track/PRN-882190',
    status: 'DELIVERED',
    shippingCostLkr: 350.0,
    isCod: false,
    codAmountLkr: 0.0
  },
  {
    id: 'SHP-DMX-2607-1002',
    shipmentId: 'SHP-DMX-2607-1002',
    orderId: 'ORD-2607-1002',
    tenantId: 'TNT-DEF-001',
    provider: 'domex',
    trackingNumber: 'DMX-331092',
    trackingUrl: 'https://domex.lk/tracking/DMX-331092',
    status: 'DISPATCHED',
    shippingCostLkr: 350.0,
    isCod: true,
    codAmountLkr: 1880.0
  }
];

// 08_content_seed.sql -> site_templates
export const SEED_SITE_TEMPLATES: SeedSiteTemplateRecord[] = [
  {
    id: 'TPL-01-EMR',
    template_id: 'emerald',
    template_number: 1,
    template_name: 'High-Density Essentials Grid',
    template_ref: 'REF #01',
    description: 'High-density retail grid with vibrant green emerald theme',
    is_active: true,
    settings: { heroBanner: true, showCategoryGrid: true, showTestimonials: true, productCardStyle: 'elevated' },
    content_config: { industry: 'spices_condiments', version: '2.1.0' }
  },
  {
    id: 'TPL-02-MIN',
    template_id: 'minimalist',
    template_number: 2,
    template_name: 'Minimalist High-End Showcase',
    template_ref: 'REF #02',
    description: 'Monochrome brutalist typography grid with sharp borders',
    is_active: false,
    settings: { heroBanner: true, showCategoryGrid: true },
    content_config: { version: '2.1.0' }
  },
  {
    id: 'TPL-03-SAG',
    template_id: 'sage',
    template_number: 3,
    template_name: 'Social-First Conversational Catalog',
    template_ref: 'REF #03',
    description: 'Soft sage green conversational layout with rounded pills and quick social chat',
    is_active: false,
    settings: { heroBanner: true, showCategoryGrid: true },
    content_config: { version: '2.1.0' }
  },
  {
    id: 'TPL-04-SPC',
    template_id: 'spice',
    template_number: 4,
    template_name: 'The Editorial Storyteller',
    template_ref: 'REF #04',
    description: 'Warm cinnamon and spice editorial magazine showcase',
    is_active: false,
    settings: { heroBanner: true, showCategoryGrid: true },
    content_config: { version: '2.1.0' }
  },
  {
    id: 'TPL-05-GLD',
    template_id: 'gold',
    template_number: 5,
    template_name: 'The Classic Dynamic Boutique',
    template_ref: 'REF #05',
    description: 'Luxurious obsidian black & gold traditional retail experience',
    is_active: false,
    settings: { heroBanner: true, showCategoryGrid: true },
    content_config: { version: '2.1.0' }
  },
  {
    id: 'TPL-06-NRD',
    template_id: 'nordic',
    template_number: 6,
    template_name: 'Nordic Raw Harvest Cabin',
    template_ref: 'REF #06',
    description: 'Raw wood, clean minimalist Scandinavian harvest layout',
    is_active: false,
    settings: { heroBanner: true, showCategoryGrid: true },
    content_config: { version: '2.1.0' }
  },
  {
    id: 'TPL-07-AMB',
    template_id: 'amber',
    template_number: 7,
    template_name: 'Amber Monospace Laboratory',
    template_ref: 'REF #07',
    description: 'Technical lab monospace data layout with rich amber highlights',
    is_active: false,
    settings: { heroBanner: true, showCategoryGrid: true },
    content_config: { version: '2.1.0' }
  },
  {
    id: 'TPL-08-RYL',
    template_id: 'royal',
    template_number: 8,
    template_name: 'Royal Court Saffron Heritage',
    template_ref: 'REF #08',
    description: 'Majestic saffron & royal court luxury heritage portal',
    is_active: false,
    settings: { heroBanner: true, showCategoryGrid: true },
    content_config: { version: '2.1.0' }
  },
  {
    id: 'TPL-09-OCN',
    template_id: 'ocean',
    template_number: 9,
    template_name: 'Ocean Breeze Sea Spa',
    template_ref: 'REF #09',
    description: 'Calming sea spa teal & aquamarine wellness catalog',
    is_active: false,
    settings: { heroBanner: true, showCategoryGrid: true },
    content_config: { version: '2.1.0' }
  },
  {
    id: 'TPL-10-VNT',
    template_id: 'vintage',
    template_number: 10,
    template_name: 'Vintage Apothecary Catalog',
    template_ref: 'REF #10',
    description: 'Classic parchment & apothecary botanical remedies showcase',
    is_active: false,
    settings: { heroBanner: true, showCategoryGrid: true },
    content_config: { version: '2.1.0' }
  }
];

// 09_media_seed.sql -> media_assets
export const SEED_MEDIA_ASSETS: SeedMediaAssetRecord[] = [
  {
    id: 'MED-2607-0001',
    publicId: 'ceylon-organics/ceylon_cinnamon_quills',
    url: 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&q=80&w=600',
    secureUrl: 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&q=80&w=600',
    format: 'jpg',
    bytes: 124800,
    width: 600,
    height: 600,
    folder: 'ceylon-organics',
    tenantId: 'TNT-DEF-001'
  },
  {
    id: 'MED-2607-0002',
    publicId: 'ceylon-organics/matale_black_pepper',
    url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600',
    secureUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600',
    format: 'jpg',
    bytes: 98400,
    width: 600,
    height: 600,
    folder: 'ceylon-organics',
    tenantId: 'TNT-DEF-001'
  },
  {
    id: 'MED-2607-0003',
    publicId: 'ceylon-organics/silver_tips_tea',
    url: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600',
    secureUrl: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600',
    format: 'jpg',
    bytes: 153200,
    width: 600,
    height: 600,
    folder: 'ceylon-organics',
    tenantId: 'TNT-DEF-001'
  }
];

// 10_localization_seed.sql -> translation_glossary, static_translations, translation_memory
export const SEED_TRANSLATION_GLOSSARY: SeedTranslationGlossaryRecord[] = [
  { id: 'TGL-SI-001', term_si: 'ලංකා කුරුඳු', term_en: 'Ceylon Cinnamon', term_ta: 'சிலோன் இலவங்கப்பட்டை' },
  { id: 'TGL-SI-002', term_si: 'ගම්මිරිස්', term_en: 'Black Pepper', term_ta: 'கருப்பு மிளகு' },
  { id: 'TGL-SI-003', term_si: 'භාණ්ඩ ලැබුණු පසු මුදල් ගෙවීම', term_en: 'Cash on Delivery', term_ta: 'பொருட்கள் கிடைத்தவுடன் பணம் செலுத்துதல்' }
];

export const SEED_STATIC_TRANSLATIONS: SeedStaticTranslationRecord[] = [
  { id: 'STT-NAV-001', key: 'nav.home', en: 'Home', si: 'මුල් පිටුව', ta: 'முகப்பு' },
  { id: 'STT-CRT-002', key: 'cart.checkout', en: 'Proceed to Checkout', si: 'මිලදී ගැනීම සම්පූර්ණ කරන්න', ta: 'செக் அவுட்டுக்கு தொடரவும்' }
];

export const SEED_TRANSLATION_MEMORY: SeedTranslationMemoryRecord[] = [
  {
    id: 'TLM-SIEN-001',
    language_from: 'si',
    language_to: 'en',
    source_text: 'කුරුඳු',
    translated_text: 'Ceylon Cinnamon',
    confidence: 0.99,
    source: 'seed',
    translation_source: 'seed',
    version: 1
  },
  {
    id: 'TLM-SIEN-002',
    language_from: 'si',
    language_to: 'en',
    source_text: 'තේ',
    translated_text: 'Ceylon Tea',
    confidence: 0.99,
    source: 'seed',
    translation_source: 'seed',
    version: 1
  }
];

// 11_audit_seed.sql -> payment_audit_logs
export const SEED_PAYMENT_AUDIT_LOGS: SeedPaymentAuditLogRecord[] = [
  {
    id: 'PAL-PHR-2607-1001',
    auditUid: 'PAL-PHR-2607-1001',
    paymentId: 'PAY-PHR-2607-1001',
    orderId: 'ORD-2607-1001',
    tenantId: 'TNT-DEF-001',
    previousState: 'CREATED',
    newState: 'PAID',
    providerId: 'payhere',
    transactionId: 'TXN-PH-99281',
    actor: 'SYSTEM',
    reason: 'Initial reference settlement'
  }
];
