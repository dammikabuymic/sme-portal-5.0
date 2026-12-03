import { INITIAL_DATABASE } from '../../data';
import { getIndustryProfile } from '../../data/industryProfiles';
import {
  generateIndustryCategories,
  generateIndustryProducts,
  generateIndustryCoupons,
  generateIndustryGlossary
} from '../../utils/industry/industrySeedHelpers';
import { CANONICAL_DEFAULT_TENANT_ID } from '../../utils/idGenerator';
import { isProductionEnvironment } from '../core/environment';
import { isUseNeon } from '../kernel';
import {
  SEED_FEATURE_FLAGS,
  SEED_MEDIA_ASSETS,
  SEED_PAYMENTS,
  SEED_PAYMENT_AUDIT_LOGS,
  SEED_SHIPMENTS,
  SEED_SITE_TEMPLATES,
  SEED_STATIC_TRANSLATIONS,
  SEED_SYSTEM_CONFIGURATION,
  SEED_TENANTS,
  SEED_TENANT_PROVIDER_CONFIGS,
  SEED_TRANSLATION_GLOSSARY,
  SEED_TRANSLATION_MEMORY
} from './seedManifest';

export function fillMissingSeedArrays(cachedDb: any): boolean {
  // Never populate sample/fallback data when running in production or with PostgreSQL active
  if (!cachedDb || isProductionEnvironment() || isUseNeon()) {
    return false;
  }

  // Non-production / non-Neon initialization of reference lookup dictionaries
  const referenceKeys = [
    'districts', 'couriers', 'pickupLocations', 'staff', 'auditLogs',
    'translationQueue', 'translationSyncState', 'ctsRepository', 'ctsSubmissions'
  ];
  let dbWasUpdated = false;

  referenceKeys.forEach(key => {
    const fallbackValue = (INITIAL_DATABASE as any)[key];
    const isArrayEmpty = Array.isArray(cachedDb[key]) && cachedDb[key].length === 0;
    const fallbackHasItems = Array.isArray(fallbackValue) && fallbackValue.length > 0;

    if (!cachedDb[key] || (isArrayEmpty && fallbackHasItems)) {
      cachedDb[key] = JSON.parse(JSON.stringify(fallbackValue || (key === 'translationSyncState' ? { lastSync: null, version: 0 } : [])));
      dbWasUpdated = true;
    }
  });

  if (!Array.isArray(cachedDb.tenants) || cachedDb.tenants.length === 0) {
    cachedDb.tenants = JSON.parse(JSON.stringify(SEED_TENANTS));
    dbWasUpdated = true;
  }
  if (!Array.isArray(cachedDb.systemConfiguration) || cachedDb.systemConfiguration.length === 0) {
    cachedDb.systemConfiguration = JSON.parse(JSON.stringify(SEED_SYSTEM_CONFIGURATION));
    dbWasUpdated = true;
  }
  if (!Array.isArray(cachedDb.featureFlags) || cachedDb.featureFlags.length === 0) {
    cachedDb.featureFlags = JSON.parse(JSON.stringify(SEED_FEATURE_FLAGS));
    dbWasUpdated = true;
  }
  if (!Array.isArray(cachedDb.tenantProviderConfigs) || cachedDb.tenantProviderConfigs.length === 0) {
    cachedDb.tenantProviderConfigs = JSON.parse(JSON.stringify(SEED_TENANT_PROVIDER_CONFIGS));
    dbWasUpdated = true;
  }
  if (!Array.isArray(cachedDb.siteTemplates) || cachedDb.siteTemplates.length === 0) {
    cachedDb.siteTemplates = JSON.parse(JSON.stringify(SEED_SITE_TEMPLATES));
    dbWasUpdated = true;
  }
  if (!Array.isArray(cachedDb.mediaAssets) || cachedDb.mediaAssets.length === 0) {
    cachedDb.mediaAssets = JSON.parse(JSON.stringify(SEED_MEDIA_ASSETS));
    dbWasUpdated = true;
  }
  if (!Array.isArray(cachedDb.translationGlossary) || cachedDb.translationGlossary.length === 0) {
    cachedDb.translationGlossary = JSON.parse(JSON.stringify(SEED_TRANSLATION_GLOSSARY));
    dbWasUpdated = true;
  }
  if (!Array.isArray(cachedDb.staticTranslations) || cachedDb.staticTranslations.length === 0) {
    cachedDb.staticTranslations = JSON.parse(JSON.stringify(SEED_STATIC_TRANSLATIONS));
    dbWasUpdated = true;
  }
  if (!Array.isArray(cachedDb.translationMemory) || cachedDb.translationMemory.length === 0) {
    cachedDb.translationMemory = JSON.parse(JSON.stringify(SEED_TRANSLATION_MEMORY));
    dbWasUpdated = true;
  }

  if (!cachedDb.ctsRepository || cachedDb.ctsRepository.length === 0) {
    cachedDb.ctsRepository = [
      { id: 'CTS-SIEN-001', source_text: 'කුරුඳු', translated_text: 'Ceylon Cinnamon', language_from: 'si', language_to: 'en', version: 1, confidence: 0.99, approved: true },
      { id: 'CTS-SIEN-002', source_text: 'තේ', translated_text: 'Ceylon Tea', language_from: 'si', language_to: 'en', version: 1, confidence: 0.99, approved: true },
      { id: 'CTS-SIEN-003', source_text: 'පොල්', translated_text: 'Organic Coconut', language_from: 'si', language_to: 'en', version: 1, confidence: 0.99, approved: true },
      { id: 'CTS-SITA-004', source_text: 'කුරුඳු', translated_text: 'இலவங்கப்பட்டை', language_from: 'si', language_to: 'ta', version: 1, confidence: 0.99, approved: true },
      { id: 'CTS-SITA-005', source_text: 'තේ', translated_text: 'தேநீர்', language_from: 'si', language_to: 'ta', version: 1, confidence: 0.99, approved: true }
    ];
    dbWasUpdated = true;
  }

  // Hydrate storefront sample catalog & promotional seed entities in local non-DB mode unless explicitly removed
  if (!cachedDb._sampleDataRemoved) {
    const activeIndustry = cachedDb.config?.industry || cachedDb.config?.industrySector || 'spices_condiments';
    const profile = getIndustryProfile(activeIndustry);

    if (!Array.isArray(cachedDb.categories) || cachedDb.categories.length === 0) {
      cachedDb.categories = generateIndustryCategories(profile);
      dbWasUpdated = true;
    }

    if (!Array.isArray(cachedDb.products) || cachedDb.products.length === 0) {
      cachedDb.products = generateIndustryProducts(profile, cachedDb.categories);
      dbWasUpdated = true;
    }

    if (!Array.isArray(cachedDb.glossary) || cachedDb.glossary.length === 0) {
      cachedDb.glossary = generateIndustryGlossary(profile);
      dbWasUpdated = true;
    }

    if (!Array.isArray(cachedDb.customers) || cachedDb.customers.length === 0) {
      if (Array.isArray(INITIAL_DATABASE.customers) && INITIAL_DATABASE.customers.length > 0) {
        cachedDb.customers = JSON.parse(JSON.stringify(INITIAL_DATABASE.customers));
        dbWasUpdated = true;
      }
    }

    if (!Array.isArray(cachedDb.orders) || cachedDb.orders.length === 0) {
      if (Array.isArray(INITIAL_DATABASE.orders) && INITIAL_DATABASE.orders.length > 0) {
        cachedDb.orders = JSON.parse(JSON.stringify(INITIAL_DATABASE.orders));
        dbWasUpdated = true;
      }
    }

    if (!Array.isArray(cachedDb.payments) || cachedDb.payments.length === 0) {
      cachedDb.payments = JSON.parse(JSON.stringify(SEED_PAYMENTS));
      dbWasUpdated = true;
    }

    if (!Array.isArray(cachedDb.shipments) || cachedDb.shipments.length === 0) {
      cachedDb.shipments = JSON.parse(JSON.stringify(SEED_SHIPMENTS));
      dbWasUpdated = true;
    }

    if (!Array.isArray(cachedDb.paymentAuditLogs) || cachedDb.paymentAuditLogs.length === 0) {
      cachedDb.paymentAuditLogs = JSON.parse(JSON.stringify(SEED_PAYMENT_AUDIT_LOGS));
      dbWasUpdated = true;
    }

    if (!Array.isArray(cachedDb.coupons) || cachedDb.coupons.length === 0) {
      const seedCoupons = Array.isArray(INITIAL_DATABASE.coupons) && INITIAL_DATABASE.coupons.length > 0
        ? JSON.parse(JSON.stringify(INITIAL_DATABASE.coupons))
        : generateIndustryCoupons(profile);
      cachedDb.coupons = seedCoupons.map((cp: any) => ({
        ...cp,
        tenantId: cp.tenantId || CANONICAL_DEFAULT_TENANT_ID
      }));
      dbWasUpdated = true;
    }

    if (!Array.isArray(cachedDb.announcements) || cachedDb.announcements.length === 0) {
      if (Array.isArray(INITIAL_DATABASE.announcements) && INITIAL_DATABASE.announcements.length > 0) {
        cachedDb.announcements = JSON.parse(JSON.stringify(INITIAL_DATABASE.announcements)).map((ann: any) => ({
          ...ann,
          tenantId: ann.tenantId || CANONICAL_DEFAULT_TENANT_ID
        }));
        dbWasUpdated = true;
      }
    }

    if (!Array.isArray(cachedDb.referralPromoters) || cachedDb.referralPromoters.length === 0) {
      if (Array.isArray(INITIAL_DATABASE.referralPromoters) && INITIAL_DATABASE.referralPromoters.length > 0) {
        cachedDb.referralPromoters = JSON.parse(JSON.stringify(INITIAL_DATABASE.referralPromoters)).map((prm: any) => ({
          ...prm,
          tenantId: prm.tenantId || CANONICAL_DEFAULT_TENANT_ID
        }));
        dbWasUpdated = true;
      }
    }

    if (!Array.isArray(cachedDb.referralTracking) || cachedDb.referralTracking.length === 0) {
      if (Array.isArray(INITIAL_DATABASE.referralTracking) && INITIAL_DATABASE.referralTracking.length > 0) {
        cachedDb.referralTracking = JSON.parse(JSON.stringify(INITIAL_DATABASE.referralTracking));
        dbWasUpdated = true;
      }
    }
  }

  return dbWasUpdated;
}
