import { ensureStoreDatabaseSchema } from '../../database/migrations';
import { stripTemplateSettingsAliases } from '../../../utils/industry/industryFooterDefaults';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  generateAuditLogId,
  generateDeterministicSystemId,
  generateStoreConfigId,
  generateStoreDbId,
  ID_PREFIX,
  normalizeCustomId
} from '../../../utils/idGenerator';

export async function finalizeIndustrySeedConfigAndBatchPostgres(params: {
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
  generatedGlossary: any[];
  categoriesInserted: number;
  categoriesUpdated: number;
  productsInserted: number;
  productsUpdated: number;
  productsDeactivated: number;
  merchantProductsPreserved: number;
}): Promise<void> {
  const {
    neonSql, db, tenantId, dbTenantId, industryId, industryUid, hasBatchIndustryUid,
    batchId, template, adminUser, shouldSeedSampleData, shouldAdaptContent,
    generatedGlossary, categoriesInserted, categoriesUpdated, productsInserted,
    productsUpdated, productsDeactivated, merchantProductsPreserved
  } = params;

  await neonSql`
    UPDATE industries
    SET is_active = (industry_id = ${industryId}),
        updated_at = CURRENT_TIMESTAMP;
  `;

  await neonSql`
    INSERT INTO system_configuration (id, config_key, config_value, last_updated)
    VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'industry')}, 'industry', ${industryId}, CURRENT_TIMESTAMP)
    ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
  `;

  await neonSql`
    INSERT INTO system_configuration (id, config_key, config_value, last_updated)
    VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'industry_sector')}, 'industry_sector', ${industryId}, CURRENT_TIMESTAMP)
    ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
  `;

  await neonSql`
    INSERT INTO system_configuration (id, config_key, config_value, last_updated)
    VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'default_unit')}, 'default_unit', ${template.default_unit || 'Unit'}, CURRENT_TIMESTAMP)
    ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
  `;

  await neonSql`
    INSERT INTO system_configuration (id, config_key, config_value, last_updated)
    VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'workflow_type')}, 'workflow_type', ${template.workflow_type || 'ecommerce'}, CURRENT_TIMESTAMP)
    ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
  `;

  const compactConfig = stripTemplateSettingsAliases(db.config);
  await neonSql`
    INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
    VALUES (${generateStoreConfigId('default')}, 'default', ${CANONICAL_DEFAULT_TENANT_ID}, ${JSON.stringify(compactConfig)}, CURRENT_TIMESTAMP)
    ON CONFLICT (store_key) DO UPDATE SET id = COALESCE(store_config.id, EXCLUDED.id), data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP;
  `;
  if (tenantId && tenantId !== 'default') {
    await neonSql`
      INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
      VALUES (${generateStoreConfigId(tenantId)}, ${tenantId}, ${dbTenantId}, ${JSON.stringify(compactConfig)}, CURRENT_TIMESTAMP)
      ON CONFLICT (store_key) DO UPDATE SET id = COALESCE(store_config.id, EXCLUDED.id), tenant_id = EXCLUDED.tenant_id, data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP;
    `;
  }

  if (shouldAdaptContent && generatedGlossary.length > 0) {
    try {
      await neonSql`DELETE FROM glossary WHERE id LIKE 'gloss-%' OR category IN ('Standards', 'Logistics', 'Customer Care');`;
      for (const g of generatedGlossary) {
        await neonSql`
          INSERT INTO glossary (id, term, definition, category)
          VALUES (${g.id}, ${g.term}, ${JSON.stringify(g.definition)}, ${g.category || 'Standards'})
          ON CONFLICT (id) DO UPDATE SET
            term = EXCLUDED.term,
            definition = EXCLUDED.definition,
            category = EXCLUDED.category;
        `;
      }
    } catch {}
  }

  if (shouldSeedSampleData && Array.isArray(template.sample_coupons) && template.sample_coupons.length > 0) {
    try {
      for (let cidx = 0; cidx < template.sample_coupons.length; cidx++) {
        const cp = template.sample_coupons[cidx];
        const coupId = generateDeterministicSystemId(ID_PREFIX.COUPON, `${tenantId}:${industryId}:coupon:${cidx + 1}`);
        const customCouponId = normalizeCustomId(cp.code) || null;
        await neonSql`
          INSERT INTO coupons (id, custom_id, code, name, description, discount_type, discount_value, minimum_order_amount, is_active, tenant_id)
          VALUES (
            ${coupId},
            ${customCouponId},
            ${cp.code},
            ${cp.code},
            ${cp.description || ''},
            ${cp.discountType || 'percentage'},
            ${Number(cp.discountValue || 10)},
            ${Number(cp.minOrderValue || 1500)},
            TRUE,
            ${dbTenantId}
          )
          ON CONFLICT (id) DO UPDATE SET
            code = EXCLUDED.code,
            description = EXCLUDED.description,
            discount_value = EXCLUDED.discount_value,
            is_active = TRUE;
        `;
      }
    } catch {}
  }

  const compactDb = { ...db, config: compactConfig };
  try {
    await neonSql`
      INSERT INTO store_database (id, store_key, data, updated_at)
      VALUES (${generateStoreDbId()}, 'default', ${JSON.stringify(compactDb)}, CURRENT_TIMESTAMP)
      ON CONFLICT (store_key) DO UPDATE SET id = COALESCE(store_database.id, EXCLUDED.id), data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP;
    `;
  } catch (sdbErr: any) {
    if (sdbErr.message && (sdbErr.message.includes('store_key') || sdbErr.message.includes('store_database'))) {
      await ensureStoreDatabaseSchema(neonSql);
      try {
        await neonSql`
          INSERT INTO store_database (id, store_key, data, updated_at)
          VALUES (${generateStoreDbId()}, 'default', ${JSON.stringify(compactDb)}, CURRENT_TIMESTAMP)
          ON CONFLICT (store_key) DO UPDATE SET id = COALESCE(store_database.id, EXCLUDED.id), data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP;
        `;
      } catch {
        try {
          await neonSql`
            INSERT INTO store_database (id, data, updated_at)
            VALUES ('SDB-MAIN-001', ${JSON.stringify(compactDb)}, CURRENT_TIMESTAMP)
            ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP;
          `;
        } catch {}
      }
    }
  }

  if (hasBatchIndustryUid) {
    await neonSql`
      INSERT INTO industry_seed_batches (
        id, tenant_id, industry_uid, industry_id, template_version, executed_by,
        categories_inserted, categories_updated, products_inserted,
        products_updated, products_deactivated, merchant_products_preserved,
        status, details, created_at
      ) VALUES (
        ${batchId},
        ${dbTenantId},
        ${industryUid},
        ${industryId},
        ${template.version || '1.0.0'},
        ${adminUser},
        ${categoriesInserted},
        ${categoriesUpdated},
        ${productsInserted},
        ${productsUpdated},
        ${productsDeactivated},
        ${merchantProductsPreserved},
        'SUCCESS',
        ${JSON.stringify({ shouldSeedSampleData, shouldAdaptContent })},
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (id) DO UPDATE SET
        categories_inserted = EXCLUDED.categories_inserted,
        categories_updated = EXCLUDED.categories_updated,
        products_inserted = EXCLUDED.products_inserted,
        products_updated = EXCLUDED.products_updated,
        products_deactivated = EXCLUDED.products_deactivated,
        merchant_products_preserved = EXCLUDED.merchant_products_preserved,
        status = 'SUCCESS',
        details = EXCLUDED.details;
    `;
  } else {
    await neonSql`
      INSERT INTO industry_seed_batches (
        id, tenant_id, industry_id, template_version, executed_by,
        categories_inserted, categories_updated, products_inserted,
        products_updated, products_deactivated, merchant_products_preserved,
        status, details, created_at
      ) VALUES (
        ${batchId},
        ${dbTenantId},
        ${industryId},
        ${template.version || '1.0.0'},
        ${adminUser},
        ${categoriesInserted},
        ${categoriesUpdated},
        ${productsInserted},
        ${productsUpdated},
        ${productsDeactivated},
        ${merchantProductsPreserved},
        'SUCCESS',
        ${JSON.stringify({ shouldSeedSampleData, shouldAdaptContent })},
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (id) DO UPDATE SET
        categories_inserted = EXCLUDED.categories_inserted,
        categories_updated = EXCLUDED.categories_updated,
        products_inserted = EXCLUDED.products_inserted,
        products_updated = EXCLUDED.products_updated,
        products_deactivated = EXCLUDED.products_deactivated,
        merchant_products_preserved = EXCLUDED.merchant_products_preserved,
        status = 'SUCCESS',
        details = EXCLUDED.details;
  `;
  }

  await neonSql`
    INSERT INTO audit_logs (
      id, user_email, username, action, details, tenant_id, created_at
    ) VALUES (
      ${generateAuditLogId()},
      ${adminUser},
      ${adminUser},
      'INDUSTRY_SECTOR_SWITCH',
      ${`Switched active industry to '${template.name?.en || industryId}' [${template.group_id}]. Seeded ${productsInserted} sample products, preserved ${merchantProductsPreserved} merchant products.`},
      ${dbTenantId},
      CURRENT_TIMESTAMP
    );
  `;
}
