import {
  generateDeterministicSystemId,
  ID_PREFIX
} from '../../../utils/idGenerator';
import { tableColumnExists } from './industrySwitchCleanupPostgres';
import { finalizeIndustrySeedConfigAndBatchPostgres } from './industrySwitchSeedConfigHelpers';

export async function ensureIndustryAndBatchPostgres(params: {
  neonSql: any;
  industryId: string;
  dbTenantId: string;
  batchId: string;
  template: any;
  adminUser: string;
  shouldSeedSampleData: boolean;
  shouldAdaptContent: boolean;
}): Promise<{ industryUid: string; hasBatchIndustryUid: boolean }> {
  const { neonSql, industryId, dbTenantId, batchId, template, adminUser, shouldSeedSampleData, shouldAdaptContent } = params;

  let industryUid =
    industryId === 'spices_condiments'
      ? 'IND-SPIC-001'
      : industryId === 'tea_coffee'
        ? 'IND-TEAC-002'
        : generateDeterministicSystemId(ID_PREFIX.INDUSTRY, industryId, industryId);

  try {
    const indRows = await neonSql`
      SELECT COALESCE(system_uid, id) AS uid FROM industries
      WHERE industry_id = ${industryId} OR id = ${industryId}
      LIMIT 1;
    `;
    if (indRows && indRows.length > 0 && indRows[0].uid) {
      industryUid = indRows[0].uid;
    } else {
      await neonSql`
        INSERT INTO industries (
          id, system_uid, industry_id, name, description, icon_name, default_unit, is_active,
          hero_badge, hero_slogan, hero_subtext, sample_categories, sample_products
        ) VALUES (
          ${industryUid},
          ${industryUid},
          ${industryId},
          ${JSON.stringify(template.name || { en: industryId })},
          ${JSON.stringify(template.description || {})},
          ${template.icon_name || 'ShoppingBag'},
          ${template.default_unit || 'Unit'},
          TRUE,
          ${JSON.stringify(template.hero_badge || {})},
          ${JSON.stringify(template.hero_slogan || {})},
          ${JSON.stringify(template.hero_subtext || {})},
          ${JSON.stringify(template.sample_categories || [])},
          ${JSON.stringify(template.sample_products || [])}
        )
        ON CONFLICT (id) DO NOTHING;
      `;
    }
  } catch {}

  const hasBatchIndustryUid = await tableColumnExists(neonSql, 'industry_seed_batches', 'industry_uid');
  try {
    if (hasBatchIndustryUid) {
      await neonSql`
        INSERT INTO industry_seed_batches (
          id, tenant_id, industry_uid, industry_id, template_version, executed_by, status, details, created_at
        ) VALUES (
          ${batchId},
          ${dbTenantId},
          ${industryUid},
          ${industryId},
          ${template.version || '1.0.0'},
          ${adminUser},
          'IN_PROGRESS',
          ${JSON.stringify({ shouldSeedSampleData, shouldAdaptContent })},
          CURRENT_TIMESTAMP
        )
        ON CONFLICT (id) DO NOTHING;
      `;
    } else {
      await neonSql`
        INSERT INTO industry_seed_batches (
          id, tenant_id, industry_id, template_version, executed_by, status, details, created_at
        ) VALUES (
          ${batchId},
          ${dbTenantId},
          ${industryId},
          ${template.version || '1.0.0'},
          ${adminUser},
          'IN_PROGRESS',
          ${JSON.stringify({ shouldSeedSampleData, shouldAdaptContent })},
          CURRENT_TIMESTAMP
        )
        ON CONFLICT (id) DO NOTHING;
      `;
    }
  } catch {}

  return { industryUid, hasBatchIndustryUid };
}

export async function upsertIndustrySeedCatalogAndConfigPostgres(params: {
  neonSql: any;
  db: any;
  tenantId: string;
  dbTenantId: string;
  industryId: string;
  industryUid: string;
  hasBatchIndustryUid: boolean;
  batchId: string;
  template: any;
  adminUser: string;
  shouldSeedSampleData: boolean;
  shouldAdaptContent: boolean;
  generatedCategories: any[];
  generatedProducts: any[];
  generatedGlossary: any[];
  productsDeactivated: number;
  merchantProductsPreserved: number;
}): Promise<{ categoriesInserted: number; productsInserted: number }> {
  const {
    neonSql, db, tenantId, dbTenantId, industryId, industryUid, hasBatchIndustryUid,
    batchId, template, adminUser, shouldSeedSampleData, shouldAdaptContent,
    generatedCategories, generatedProducts, generatedGlossary,
    productsDeactivated, merchantProductsPreserved
  } = params;

  let categoriesInserted = 0;
  const categoriesUpdated = 0;
  let productsInserted = 0;
  const productsUpdated = 0;

  if (shouldSeedSampleData && generatedCategories.length > 0) {
    for (const cat of generatedCategories) {
      try {
        await neonSql`
          INSERT INTO categories (
            id, custom_id, name, description, image, icon, visual_type, tenant_id,
            is_sample_seed, seed_industry_id, seed_identifier, seed_batch_id, is_customized, updated_at
          ) VALUES (
            ${cat.id},
            ${cat.customId || null},
            ${JSON.stringify(cat.name)},
            ${JSON.stringify(cat.description)},
            ${cat.image},
            ${cat.icon || null},
            ${cat.visualType || 'icon'},
            ${dbTenantId},
            TRUE,
            ${industryId},
            ${cat.seedIdentifier || null},
            ${batchId},
            FALSE,
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            image = EXCLUDED.image,
            icon = COALESCE(EXCLUDED.icon, categories.icon),
            visual_type = COALESCE(EXCLUDED.visual_type, categories.visual_type),
            is_sample_seed = TRUE,
            seed_industry_id = EXCLUDED.seed_industry_id,
            seed_identifier = COALESCE(categories.seed_identifier, EXCLUDED.seed_identifier),
            seed_batch_id = EXCLUDED.seed_batch_id,
            updated_at = CURRENT_TIMESTAMP
          WHERE categories.is_customized = FALSE;
        `;
      } catch {
        await neonSql`
          INSERT INTO categories (
            id, custom_id, name, description, image, tenant_id,
            is_sample_seed, seed_industry_id, seed_identifier, seed_batch_id, is_customized, updated_at
          ) VALUES (
            ${cat.id},
            ${cat.customId || null},
            ${JSON.stringify(cat.name)},
            ${JSON.stringify(cat.description)},
            ${cat.image},
            ${dbTenantId},
            TRUE,
            ${industryId},
            ${cat.seedIdentifier || null},
            ${batchId},
            FALSE,
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            image = EXCLUDED.image,
            is_sample_seed = TRUE,
            seed_industry_id = EXCLUDED.seed_industry_id,
            seed_identifier = COALESCE(categories.seed_identifier, EXCLUDED.seed_identifier),
            seed_batch_id = EXCLUDED.seed_batch_id,
            updated_at = CURRENT_TIMESTAMP
          WHERE categories.is_customized = FALSE;
        `;
      }
      categoriesInserted++;
    }
  }

  if (shouldSeedSampleData && generatedProducts.length > 0) {
    for (const prod of generatedProducts) {
      await neonSql`
        INSERT INTO products (
          id, custom_id, sku, name, description, category_id, price, discount_price,
          images, stock, is_featured, rating, reviews, variants, attributes,
          notes, additional_info, badges, weight, tenant_id,
          is_sample_seed, seed_industry_id, seed_identifier, seed_batch_id, is_customized, updated_at
        ) VALUES (
          ${prod.id},
          ${prod.customId || null},
          ${prod.sku},
          ${JSON.stringify(prod.name)},
          ${JSON.stringify(prod.description)},
          ${prod.categoryId},
          ${prod.price},
          ${prod.discountPrice || null},
          ${JSON.stringify(prod.images)},
          ${prod.stock},
          ${prod.isFeatured},
          ${prod.rating},
          ${JSON.stringify(prod.reviews)},
          ${JSON.stringify(prod.variants)},
          ${JSON.stringify(prod.attributes)},
          ${JSON.stringify(prod.notes)},
          ${JSON.stringify(prod.additionalInfo)},
          ${prod.badges},
          ${prod.weight},
          ${dbTenantId},
          TRUE,
          ${industryId},
          ${prod.seedIdentifier || null},
          ${batchId},
          FALSE,
          CURRENT_TIMESTAMP
        )
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          description = EXCLUDED.description,
          category_id = EXCLUDED.category_id,
          price = EXCLUDED.price,
          discount_price = EXCLUDED.discount_price,
          images = EXCLUDED.images,
          stock = EXCLUDED.stock,
          variants = EXCLUDED.variants,
          is_sample_seed = TRUE,
          seed_industry_id = EXCLUDED.seed_industry_id,
          seed_identifier = COALESCE(products.seed_identifier, EXCLUDED.seed_identifier),
          seed_batch_id = EXCLUDED.seed_batch_id,
          updated_at = CURRENT_TIMESTAMP
        WHERE products.is_customized = FALSE;
      `;
      productsInserted++;
    }
  }

  await finalizeIndustrySeedConfigAndBatchPostgres({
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
    generatedGlossary,
    categoriesInserted,
    categoriesUpdated,
    productsInserted,
    productsUpdated,
    productsDeactivated,
    merchantProductsPreserved
  });

  return { categoriesInserted, productsInserted };
}
