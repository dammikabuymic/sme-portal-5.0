import { readDatabase } from '../../kernel';
import { LEGACY_SAMPLE_CATEGORY_IDS, LEGACY_SAMPLE_PRODUCT_IDS } from '../../../utils/industrySync';
import { isUntouchedBaselineSeedProduct } from '../../../utils/industry/baselineSeedRegistry';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  generateDeterministicSystemId,
  ID_PREFIX,
  isDefaultTenantIdentifier
} from '../../../utils/idGenerator';

export async function tableColumnExists(neonSql: any, tableName: string, columnName: string): Promise<boolean> {
  try {
    const rows = await neonSql`
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = ${tableName}
        AND column_name = ${columnName}
      LIMIT 1;
    `;
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}

export async function ensureTenantRowForIndustrySwitch(neonSql: any, dbTenantId: string, isDefaultTenant: boolean): Promise<void> {
  const tenantUid = dbTenantId === CANONICAL_DEFAULT_TENANT_ID
    ? CANONICAL_DEFAULT_TENANT_ID
    : generateDeterministicSystemId(ID_PREFIX.TENANT, dbTenantId);
  const tenantName = isDefaultTenant ? 'Ceylon Organics Store' : `Tenant (${dbTenantId})`;
  const trialEndsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const [hasTenantStatus, hasTenantSystemUid, hasTenantTrialEndsAt] = await Promise.all([
    tableColumnExists(neonSql, 'tenants', 'status'),
    tableColumnExists(neonSql, 'tenants', 'system_uid'),
    tableColumnExists(neonSql, 'tenants', 'trial_ends_at')
  ]);

  if (hasTenantSystemUid && hasTenantStatus && hasTenantTrialEndsAt) {
    await neonSql`
      INSERT INTO tenants (system_uid, id, name, plan_type, status, trial_ends_at)
      VALUES (${tenantUid}, ${dbTenantId}, ${tenantName}, 'free_trial', 'active', ${trialEndsAt})
      ON CONFLICT (id) DO NOTHING;
    `;
  } else if (hasTenantSystemUid && hasTenantTrialEndsAt) {
    await neonSql`
      INSERT INTO tenants (system_uid, id, name, plan_type, trial_ends_at)
      VALUES (${tenantUid}, ${dbTenantId}, ${tenantName}, 'free_trial', ${trialEndsAt})
      ON CONFLICT (id) DO NOTHING;
    `;
  } else if (hasTenantStatus && hasTenantTrialEndsAt) {
    await neonSql`
      INSERT INTO tenants (id, name, plan_type, status, trial_ends_at)
      VALUES (${dbTenantId}, ${tenantName}, 'free_trial', 'active', ${trialEndsAt})
      ON CONFLICT (id) DO NOTHING;
    `;
  } else if (hasTenantTrialEndsAt) {
    await neonSql`
      INSERT INTO tenants (id, name, plan_type, trial_ends_at)
      VALUES (${dbTenantId}, ${tenantName}, 'free_trial', ${trialEndsAt})
      ON CONFLICT (id) DO NOTHING;
    `;
  } else {
    await neonSql`
      INSERT INTO tenants (id, name, plan_type)
      VALUES (${dbTenantId}, ${tenantName}, 'free_trial')
      ON CONFLICT (id) DO NOTHING;
    `;
  }
}

export async function preserveMerchantProductsInPostgres(
  neonSql: any,
  tenantId: string,
  dbTenantId: string,
  isDefaultTenant: boolean
): Promise<void> {
  const isTestFixture = (id: string) =>
    id?.startsWith('PROD-CONCUR') || id?.startsWith('PROD-RETRY') ||
    id?.startsWith('PROD-PRICE') || id?.startsWith('PROD-STOCK') ||
    id?.startsWith('PROD-COMMIT') || id?.startsWith('PROD-RELEASE');

  const inMemoryMerchantProds = (readDatabase().products || []).filter(
    (p: any) => (isDefaultTenant ? isDefaultTenantIdentifier(p.tenantId) : p.tenantId === tenantId) &&
      !isUntouchedBaselineSeedProduct(p) &&
      (p.isCustomized === true || p.is_customized === true || p.isSampleSeed === false || p.is_sample_seed === false) &&
      !isTestFixture(p.id)
  );

  for (const mp of inMemoryMerchantProds) {
    await neonSql`
      INSERT INTO products (
        id, sku, name, description, category_id, price, discount_price,
        images, stock, is_featured, rating, reviews, variants, attributes,
        notes, additional_info, badges, weight, tenant_id,
        is_sample_seed, seed_industry_id, is_customized, updated_at
      ) VALUES (
        ${mp.id},
        ${mp.sku || `SKU-CUST-${mp.id}`},
        ${JSON.stringify(typeof mp.name === 'string' ? { en: mp.name } : (mp.name || { en: 'Product' }))},
        ${JSON.stringify(typeof mp.description === 'string' ? { en: mp.description } : (mp.description || {}))},
        ${mp.categoryId || 'CAT-SPIC-001'},
        ${Number(mp.price || 0)},
        ${mp.discountPrice ? Number(mp.discountPrice) : null},
        ${JSON.stringify(mp.images || [])},
        ${Number(mp.stock ?? 10)},
        ${Boolean(mp.isFeatured)},
        ${Number(mp.rating ?? 5)},
        ${JSON.stringify(mp.reviews || [])},
        ${JSON.stringify(mp.variants || [])},
        ${JSON.stringify(mp.attributes || {})},
        ${JSON.stringify(mp.notes || {})},
        ${JSON.stringify(mp.additionalInfo || {})},
        ${mp.badges || null},
        ${Number(mp.weight || 1)},
        ${dbTenantId},
        FALSE,
        NULL,
        TRUE,
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (id) DO UPDATE SET
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        is_customized = TRUE,
        updated_at = CURRENT_TIMESTAMP;
    `;
  }
}

export async function pruneOldIndustrySeedsInPostgres(
  neonSql: any,
  industryId: string,
  dbTenantId: string,
  isDefaultTenant: boolean
): Promise<{ merchantProductsPreserved: number; productsDeactivated: number }> {
  const existingRows = isDefaultTenant
    ? await neonSql`
        SELECT id, is_sample_seed, seed_industry_id, is_customized
        FROM products
        WHERE tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL;
      `
    : await neonSql`
        SELECT id, is_sample_seed, seed_industry_id, is_customized
        FROM products
        WHERE tenant_id = ${dbTenantId};
      `;
  const merchantProductsPreserved = existingRows.filter((r: any) => !r.is_sample_seed || r.is_customized).length;

  const delResult = isDefaultTenant
    ? await neonSql`
        DELETE FROM products
        WHERE (tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL)
          AND (
            (
              is_customized = FALSE
              AND is_sample_seed = TRUE
              AND (
                (seed_industry_id IS NOT NULL AND seed_industry_id != ${industryId})
                OR (id = ANY(${LEGACY_SAMPLE_PRODUCT_IDS}) AND (seed_identifier IS NOT NULL OR seed_industry_id IS NOT NULL) AND ${industryId} != 'spices_condiments')
              )
            )
            OR (
              ${industryId} != 'spices_condiments'
              AND (
                id IN ('prod-cinnamon', 'PRD-SPIC-0001')
                OR sku = 'OM-SP-CIN-01'
                OR custom_id = 'OM-SP-CIN-01'
                OR name->>'en' IN (
                  'Organic Ceylon Cinnamon',
                  'Organic Ceylon Alba Cinnamon (True Cinnamon)',
                  'Organic Ceylon Whole Black Pepper 100g',
                  'Handpicked Ceylon Silver Tips White Tea 50g',
                  'Extra Virgin Cold-Pressed Coconut Oil 500ml'
                )
                OR seed_identifier IN (
                  'prod-cinnamon',
                  'seed-baseline-prod-cinnamon',
                  'seed-baseline-prod-pepper',
                  'seed-baseline-prod-white-tea',
                  'seed-baseline-prod-coconut-oil'
                )
                OR (
                  (
                    id IN ('PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
                    OR sku IN ('CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
                  )
                  AND (
                    COALESCE(is_customized, FALSE) = FALSE
                    OR COALESCE(is_sample_seed, FALSE) = TRUE
                    OR COALESCE(name->>'en', '') IN (
                      '',
                      'Organic Ceylon Alba Cinnamon (True Cinnamon)',
                      'Organic Ceylon Whole Black Pepper 100g',
                      'Handpicked Ceylon Silver Tips White Tea 50g',
                      'Extra Virgin Cold-Pressed Coconut Oil 500ml'
                    )
                  )
                )
                OR (
                  category_id IN ('cat-spices', 'CAT-SPIC-001', 'cat-herbs', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
                  AND (COALESCE(is_customized, FALSE) = FALSE OR COALESCE(is_sample_seed, FALSE) = TRUE)
                )
              )
            )
          )
        RETURNING id;
      `
    : await neonSql`
        DELETE FROM products
        WHERE tenant_id = ${dbTenantId}
          AND (
            (
              is_customized = FALSE
              AND is_sample_seed = TRUE
              AND (
                (seed_industry_id IS NOT NULL AND seed_industry_id != ${industryId})
                OR (id = ANY(${LEGACY_SAMPLE_PRODUCT_IDS}) AND (seed_identifier IS NOT NULL OR seed_industry_id IS NOT NULL) AND ${industryId} != 'spices_condiments')
              )
            )
            OR (
              ${industryId} != 'spices_condiments'
              AND (
                id IN ('prod-cinnamon', 'PRD-SPIC-0001')
                OR sku = 'OM-SP-CIN-01'
                OR custom_id = 'OM-SP-CIN-01'
                OR name->>'en' IN (
                  'Organic Ceylon Cinnamon',
                  'Organic Ceylon Alba Cinnamon (True Cinnamon)',
                  'Organic Ceylon Whole Black Pepper 100g',
                  'Handpicked Ceylon Silver Tips White Tea 50g',
                  'Extra Virgin Cold-Pressed Coconut Oil 500ml'
                )
                OR seed_identifier IN (
                  'prod-cinnamon',
                  'seed-baseline-prod-cinnamon',
                  'seed-baseline-prod-pepper',
                  'seed-baseline-prod-white-tea',
                  'seed-baseline-prod-coconut-oil'
                )
                OR (
                  (
                    id IN ('PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
                    OR sku IN ('CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
                  )
                  AND (
                    COALESCE(is_customized, FALSE) = FALSE
                    OR COALESCE(is_sample_seed, FALSE) = TRUE
                    OR COALESCE(name->>'en', '') IN (
                      '',
                      'Organic Ceylon Alba Cinnamon (True Cinnamon)',
                      'Organic Ceylon Whole Black Pepper 100g',
                      'Handpicked Ceylon Silver Tips White Tea 50g',
                      'Extra Virgin Cold-Pressed Coconut Oil 500ml'
                    )
                  )
                )
                OR (
                  category_id IN ('cat-spices', 'CAT-SPIC-001', 'cat-herbs', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
                  AND (COALESCE(is_customized, FALSE) = FALSE OR COALESCE(is_sample_seed, FALSE) = TRUE)
                )
              )
            )
          )
        RETURNING id;
      `;
  const productsDeactivated = delResult.length ?? 0;

  if (isDefaultTenant) {
    await neonSql`
      DELETE FROM categories
      WHERE (tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL)
        AND (
          (
            is_customized = FALSE
            AND is_sample_seed = TRUE
            AND (
              (seed_industry_id IS NOT NULL AND seed_industry_id != ${industryId})
              OR (id = ANY(${LEGACY_SAMPLE_CATEGORY_IDS}) AND (seed_identifier IS NOT NULL OR seed_industry_id IS NOT NULL) AND ${industryId} != 'spices_condiments')
            )
          )
          OR (
            ${industryId} != 'spices_condiments'
            AND (
              id IN ('cat-spices', 'CAT-SPIC-001', 'cat-herbs', 'cat-tea', 'cat-teas', 'cat-coconut')
              OR seed_identifier IN ('cat-spices', 'cat-herbs', 'seed-baseline-cat-spices', 'seed-baseline-cat-tea', 'seed-baseline-cat-coconut')
              OR (
                id IN ('CAT-TEAS-002', 'CAT-COCO-003')
                AND (
                  COALESCE(is_customized, FALSE) = FALSE
                  OR COALESCE(is_sample_seed, FALSE) = TRUE
                  OR COALESCE(name->>'en', '') IN ('', 'Ceylon Spices', 'Artisanal Ceylon Tea', 'Organic Coconut Products')
                )
              )
            )
          )
        )
        AND id NOT IN (SELECT DISTINCT category_id FROM products WHERE category_id IS NOT NULL);
    `;
  } else {
    await neonSql`
      DELETE FROM categories
      WHERE tenant_id = ${dbTenantId}
        AND (
          (
            is_customized = FALSE
            AND is_sample_seed = TRUE
            AND (
              (seed_industry_id IS NOT NULL AND seed_industry_id != ${industryId})
              OR (id = ANY(${LEGACY_SAMPLE_CATEGORY_IDS}) AND (seed_identifier IS NOT NULL OR seed_industry_id IS NOT NULL) AND ${industryId} != 'spices_condiments')
            )
          )
          OR (
            ${industryId} != 'spices_condiments'
            AND (
              id IN ('cat-spices', 'CAT-SPIC-001', 'cat-herbs', 'cat-tea', 'cat-teas', 'cat-coconut')
              OR seed_identifier IN ('cat-spices', 'cat-herbs', 'seed-baseline-cat-spices', 'seed-baseline-cat-tea', 'seed-baseline-cat-coconut')
              OR (
                id IN ('CAT-TEAS-002', 'CAT-COCO-003')
                AND (
                  COALESCE(is_customized, FALSE) = FALSE
                  OR COALESCE(is_sample_seed, FALSE) = TRUE
                  OR COALESCE(name->>'en', '') IN ('', 'Ceylon Spices', 'Artisanal Ceylon Tea', 'Organic Coconut Products')
                )
              )
            )
          )
        )
        AND id NOT IN (SELECT DISTINCT category_id FROM products WHERE category_id IS NOT NULL);
    `;
  }

  return { merchantProductsPreserved, productsDeactivated };
}
