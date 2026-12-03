import { getNeonSql, isUseNeon, setCachedDb, readDatabase, writeDatabase, invalidateAppCache } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { refreshCacheFromRelational } from '../../database/relationalSync';
import { rebuildCatalogIndexes } from '../../core/catalogIndexCache';
import { invalidateCategoryCache } from '../../core/categoryCache';
import { invalidateAuthoritativeIndustryCache } from '../../core/industryAuthority';
import { getIndustryProfile, getIndustryContentDefaults, registerRuntimeIndustryTemplates } from '../../../data/industryProfiles';
import { buildIndustryTemplateSettings } from '../../../utils/industrySync';
import { stripTemplateSettingsAliases, reconcileIndustryConfigDefaults } from '../../../utils/industry/industryFooterDefaults';
import { generateIndustryGlossary, generateIndustryTestimonials } from '../../../utils/industry/industrySeedHelpers';
import { IndustrySwitchOptions, IndustrySwitchResult } from './industrySeedTypes';
import { getIndustryTemplate, validateSampleBatch } from './industryTemplateQueries';
import {
  applyAdaptedConfigDefaults,
  buildSampleCatalogEntities,
  syncSwitchMemoryState
} from './industrySwitchHelpers';
import {
  getIndustryServiceMode,
  isNonShippingIndustry
} from '../../../utils/industry/storefrontModeHelper';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  generateSeedBatchId,
  isDefaultTenantIdentifier
} from '../../../utils/idGenerator';
import { assertStoreOnboardingCompleted } from '../../middleware/tenantGuard';
import {
  ensureTenantRowForIndustrySwitch,
  preserveMerchantProductsInPostgres,
  pruneOldIndustrySeedsInPostgres
} from './industrySwitchCleanupPostgres';
import {
  ensureIndustryAndBatchPostgres,
  upsertIndustrySeedCatalogAndConfigPostgres
} from './industrySwitchSeedPostgres';

const switchLocks = new Map<string, Promise<any>>();

export async function executeIndustrySwitch(options: IndustrySwitchOptions): Promise<IndustrySwitchResult> {
  const key = options.tenantId || 'default-tenant';
  const prevLock = switchLocks.get(key) || Promise.resolve();
  let releaseLock: () => void = () => {};
  const currentLock = new Promise<void>((resolve) => {
    releaseLock = resolve;
  });
  switchLocks.set(key, prevLock.then(() => currentLock).catch(() => currentLock));

  await prevLock.catch(() => {});
  try {
    return await doExecuteSwitch(options);
  } finally {
    releaseLock();
    if (switchLocks.get(key) === currentLock) {
      switchLocks.delete(key);
    }
  }
}

async function doExecuteSwitch(options: IndustrySwitchOptions): Promise<IndustrySwitchResult> {
  const {
    tenantId = 'default-tenant',
    industryId,
    shouldSeedSampleData = true,
    shouldAdaptContent = true,
    adminUser = 'Admin Authority',
    authorizedBySuperAdmin = false
  } = options;

  if (!authorizedBySuperAdmin) {
    await assertStoreOnboardingCompleted(tenantId, 'switching industry and seeding sample data');
  }

  const isProd = isProductionEnvironment();
  const template = await getIndustryTemplate(industryId);
  if (!template) {
    throw new Error(`TEMPLATE_NOT_FOUND: Industry seed template '${industryId}' not found in database.`);
  }

  const batchId = generateSeedBatchId();
  registerRuntimeIndustryTemplates([template]);
  const profile = getIndustryProfile(industryId);
  const contentDefaults = template.content_defaults || getIndustryContentDefaults(industryId as any);

  const db = readDatabase();
  if (!db.config) db.config = {} as any;
  if (shouldSeedSampleData) {
    delete (db as any)._sampleDataRemoved;
  }

  const templateSettings = buildIndustryTemplateSettings(profile, contentDefaults, db.config.templateSettings, db.siteTemplates);
  db.config.industry = industryId;
  db.config.industrySector = industryId;
  db.config.defaultUnit = template.default_unit || 'Unit';
  db.config.workflowType = template.workflow_type || 'ecommerce';
  db.config.enableShippingLogistics = !isNonShippingIndustry(industryId);
  db.config.serviceFulfillmentMode = getIndustryServiceMode(industryId);
  if (typeof db.config.showProductPrices !== 'boolean') {
    db.config.showProductPrices = true;
  }
  db.config.templateSettings = templateSettings;

  let categoriesInserted = 0;
  const categoriesUpdated = 0;
  let productsInserted = 0;
  const productsUpdated = 0;
  let productsDeactivated = 0;
  let merchantProductsPreserved = 0;

  const isDefaultTenant = isDefaultTenantIdentifier(tenantId);
  const dbTenantId = isDefaultTenant ? CANONICAL_DEFAULT_TENANT_ID : tenantId;
  const cleanTenant = tenantId ? tenantId.replace(/^tenant-?/i, '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() : '';
  const tenantSlug = isDefaultTenant ? '' : `${tenantId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16)}-`;
  const tenantSkuPrefix = isDefaultTenant ? '' : `${(cleanTenant.slice(0, 8) || 'TNT')}-`;

  const { generatedCategories, generatedProducts } = buildSampleCatalogEntities({
    template,
    industryId,
    tenantId,
    batchId,
    isDefaultTenant,
    tenantSlug,
    tenantSkuPrefix
  });

  const generatedGlossary = generateIndustryGlossary(profile);
  const generatedTestimonials = generateIndustryTestimonials(profile, generatedProducts as any);

  if (shouldAdaptContent && contentDefaults) {
    const validSampleIds = new Set(generatedProducts.map((p: any) => p.id));
    if (db.config.heroFeaturedProductId && !validSampleIds.has(db.config.heroFeaturedProductId)) {
      db.config.heroFeaturedProductId = undefined;
    }
    if (Array.isArray(db.config.heroFeaturedProductIds)) {
      db.config.heroFeaturedProductIds = db.config.heroFeaturedProductIds.filter((id: string) => validSampleIds.has(id));
    }
    applyAdaptedConfigDefaults(db.config, template, contentDefaults, generatedTestimonials);
    db.glossary = generatedGlossary;
  }

  db.config = stripTemplateSettingsAliases(reconcileIndustryConfigDefaults(db.config));

  if (shouldSeedSampleData && generatedProducts.length > 0) {
    const validation = validateSampleBatch(industryId, generatedProducts);
    if (!validation.isValid) {
      throw new Error(`SAMPLE_BATCH_INVALID: ${validation.errors.join('; ')}`);
    }
  }

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    try {
      await ensureTenantRowForIndustrySwitch(neonSql, dbTenantId, isDefaultTenant);
      await preserveMerchantProductsInPostgres(neonSql, tenantId, dbTenantId, isDefaultTenant);
      const pruned = await pruneOldIndustrySeedsInPostgres(neonSql, industryId, dbTenantId, isDefaultTenant);
      merchantProductsPreserved = pruned.merchantProductsPreserved;
      productsDeactivated = pruned.productsDeactivated;

      const { industryUid, hasBatchIndustryUid } = await ensureIndustryAndBatchPostgres({
        neonSql,
        industryId,
        dbTenantId,
        batchId,
        template,
        adminUser,
        shouldSeedSampleData,
        shouldAdaptContent
      });

      const counts = await upsertIndustrySeedCatalogAndConfigPostgres({
        neonSql,
        db,
        tenantId,
        dbTenantId,
        industryId,
        industryUid,
        hasBatchIndustryUid,
        batchId,
        template,
        adminUser,
        shouldSeedSampleData,
        shouldAdaptContent,
        generatedCategories,
        generatedProducts,
        generatedGlossary,
        productsDeactivated,
        merchantProductsPreserved
      });
      categoriesInserted = counts.categoriesInserted;
      productsInserted = counts.productsInserted;
    } catch (sqlErr: any) {
      console.error('[IndustrySeedService] PostgreSQL transaction execution failed:', sqlErr.message);
      throw new Error(`FAIL_CLOSED: Industry switch transaction failed in PostgreSQL: ${sqlErr.message}`);
    }
  } else if (isProd) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  if (shouldSeedSampleData && (!isUseNeon() || !getNeonSql())) {
    categoriesInserted = generatedCategories.length;
    productsInserted = generatedProducts.length;
  }

  const syncedPreserved = syncSwitchMemoryState({
    db,
    industryId,
    shouldSeedSampleData,
    generatedCategories,
    generatedProducts,
    sampleCoupons: template.sample_coupons
  });
  if (syncedPreserved !== null) {
    merchantProductsPreserved = syncedPreserved;
  }

  setCachedDb(db);
  await writeDatabase(db);

  if (isUseNeon() && getNeonSql()) {
    await refreshCacheFromRelational(true);
  }
  try {
    rebuildCatalogIndexes(db);
    invalidateCategoryCache(tenantId);
    invalidateAuthoritativeIndustryCache();
    invalidateAppCache('catalog_prods:');
    invalidateAppCache('store_config:');
  } catch {}

  return {
    success: true,
    message: `Operating industry successfully updated to '${profile.name?.en || industryId}' and sample catalog seeded in PostgreSQL.`,
    activeIndustryId: industryId,
    seedBatchId: batchId,
    counts: {
      categoriesInserted,
      categoriesUpdated,
      productsInserted,
      productsUpdated,
      productsDeactivated,
      merchantProductsPreserved
    },
    activeIndustryProfile: profile,
    config: db.config
  };
}
