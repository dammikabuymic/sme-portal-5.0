import { getNeonSql, isUseNeon, setCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { refreshCacheFromRelational } from '../../database/relationalSync';
import { parseJsonField } from './industrySeedTypes';
import { isDefaultTenantIdentifier } from '../../../utils/idGenerator';
import { assertStoreOnboardingCompleted } from '../../middleware/tenantGuard';

export async function getReferencedProductIdsInOrders(tenantId: string = 'default-tenant'): Promise<Set<string>> {
  const referenced = new Set<string>();
  try {
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const isDefault = isDefaultTenantIdentifier(tenantId);
      const rows = isDefault
        ? await neonSql`SELECT items FROM orders WHERE (tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL) AND items IS NOT NULL;`
        : await neonSql`SELECT items FROM orders WHERE tenant_id = ${tenantId} AND items IS NOT NULL;`;
      for (const row of rows) {
        const items = parseJsonField(row.items, []);
        if (Array.isArray(items)) {
          for (const it of items) {
            if (it?.id) referenced.add(String(it.id));
            if (it?.productId) referenced.add(String(it.productId));
          }
        }
      }
    } else {
      const db = readDatabase();
      const isDefault = isDefaultTenantIdentifier(tenantId);
      for (const order of (db.orders || [])) {
        const orderTenant = order.tenantId || 'default-tenant';
        const matchTenant = isDefault
          ? isDefaultTenantIdentifier(orderTenant)
          : (orderTenant === tenantId);
        if (matchTenant && Array.isArray(order.items)) {
          for (const it of order.items) {
            if (it?.id) referenced.add(String(it.id));
            if (it?.productId) referenced.add(String(it.productId));
          }
        }
      }
    }
  } catch (err) {
    console.warn('[IndustrySeedService] Could not inspect order references:', err);
  }
  return referenced;
}

export async function purgeTestEphemeralFixtures(): Promise<number> {
  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const purged = await neonSql`
      DELETE FROM products
      WHERE id LIKE 'PROD-CONCUR%'
         OR id LIKE 'PROD-RETRY%'
         OR id LIKE 'PROD-PRICE%'
         OR id LIKE 'PROD-STOCK%'
         OR id LIKE 'PROD-COMMIT%'
         OR id LIKE 'PROD-RELEASE%'
         OR (tenant_id LIKE 'tenant-test-%' AND is_sample_seed = TRUE)
         OR tenant_id IN ('tenant-admin-control-test', 'tenant-preview-trial-test', 'tenant-no-seed-test', 'tenant-switch-aba-test')
      RETURNING id;
    `;
    await refreshCacheFromRelational(true);
    return purged.length;
  } else {
    const currentDb = readDatabase();
    const initialCount = (currentDb.products || []).length;
    currentDb.products = (currentDb.products || []).filter((p: any) => {
      if (p.id?.startsWith('PROD-CONCUR') || p.id?.startsWith('PROD-RETRY') || p.id?.startsWith('PROD-PRICE') || p.id?.startsWith('PROD-STOCK') || p.id?.startsWith('PROD-COMMIT') || p.id?.startsWith('PROD-RELEASE')) return false;
      if (p.tenantId?.startsWith('tenant-test-') || ['tenant-admin-control-test', 'tenant-preview-trial-test', 'tenant-no-seed-test', 'tenant-switch-aba-test'].includes(p.tenantId)) return false;
      return true;
    });
    const purged = initialCount - currentDb.products.length;
    setCachedDb(currentDb);
    await writeDatabase(currentDb);
    return purged;
  }
}

export async function previewSampleCleanup(tenantId: string = 'default-tenant'): Promise<{
  tenantId: string;
  sampleProductsCount: number;
  sampleCategoriesCount: number;
  merchantProductsPreserved: number;
  merchantCategoriesPreserved: number;
  ordersPreserved: number;
  customersPreserved: number;
  sampleProducts: { id: string; name: string; sku: string; seedIndustryId?: string }[];
  sampleCategories: { id: string; name: string; seedIndustryId?: string }[];
  ambiguousPreserved: { id: string; reason: string }[];
}> {
  const isDefault = isDefaultTenantIdentifier(tenantId);
  const referencedInOrders = await getReferencedProductIdsInOrders(tenantId);

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const allProds = isDefault
      ? await neonSql`SELECT id, name, sku, is_sample_seed, is_customized, seed_industry_id, seed_identifier FROM products WHERE tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL;`
      : await neonSql`SELECT id, name, sku, is_sample_seed, is_customized, seed_industry_id, seed_identifier FROM products WHERE tenant_id = ${tenantId};`;

    const allCats = isDefault
      ? await neonSql`SELECT id, name, is_sample_seed, is_customized, seed_industry_id, seed_identifier FROM categories WHERE tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL;`
      : await neonSql`SELECT id, name, is_sample_seed, is_customized, seed_industry_id, seed_identifier FROM categories WHERE tenant_id = ${tenantId};`;

    const ordersCountRes = isDefault
      ? await neonSql`SELECT COUNT(*)::int as count FROM orders WHERE tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL;`
      : await neonSql`SELECT COUNT(*)::int as count FROM orders WHERE tenant_id = ${tenantId};`;

    const custsCountRes = isDefault
      ? await neonSql`SELECT COUNT(*)::int as count FROM customers WHERE tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL;`
      : await neonSql`SELECT COUNT(*)::int as count FROM customers WHERE tenant_id = ${tenantId};`;

    const ordersPreserved = ordersCountRes[0]?.count || 0;
    const customersPreserved = custsCountRes[0]?.count || 0;

    const sampleProducts: any[] = [];
    const ambiguousPreserved: any[] = [];
    let merchantProductsPreserved = 0;

    for (const p of allProds) {
      const hasProvenance = Boolean(p.seed_industry_id || p.seed_identifier);
      if (referencedInOrders.has(p.id)) {
        ambiguousPreserved.push({ id: p.id, reason: 'Referenced in live order history (strictly preserved)' });
        merchantProductsPreserved++;
      } else if (p.is_sample_seed && p.is_customized === false && hasProvenance) {
        sampleProducts.push({
          id: p.id,
          name: typeof p.name === 'string' ? p.name : (p.name?.en || ''),
          sku: p.sku,
          seedIndustryId: p.seed_industry_id
        });
      } else if (p.is_sample_seed && !hasProvenance && !p.is_customized) {
        ambiguousPreserved.push({ id: p.id, reason: 'Sample flag set but missing explicit provenance' });
      } else {
        merchantProductsPreserved++;
      }
    }

    const referencedCatIds = new Set(allProds.map((p: any) => p.category_id).filter(Boolean));
    const sampleCategories: any[] = [];
    let merchantCategoriesPreserved = 0;

    for (const c of allCats) {
      const hasProvenance = Boolean(c.seed_industry_id || c.seed_identifier);
      if (c.is_sample_seed && c.is_customized === false && hasProvenance && !referencedCatIds.has(c.id)) {
        sampleCategories.push({
          id: c.id,
          name: typeof c.name === 'string' ? c.name : (c.name?.en || ''),
          seedIndustryId: c.seed_industry_id
        });
      } else if (c.is_sample_seed && !hasProvenance && !c.is_customized) {
        ambiguousPreserved.push({ id: c.id, reason: 'Category sample flag set but missing explicit provenance' });
      } else {
        merchantCategoriesPreserved++;
      }
    }

    return {
      tenantId,
      sampleProductsCount: sampleProducts.length,
      sampleCategoriesCount: sampleCategories.length,
      merchantProductsPreserved,
      merchantCategoriesPreserved,
      ordersPreserved,
      customersPreserved,
      sampleProducts,
      sampleCategories,
      ambiguousPreserved
    };
  } else {
    const db = readDatabase();
    const allProds = (db.products || []).filter((p: any) => isDefault ? isDefaultTenantIdentifier(p.tenantId) : p.tenantId === tenantId);
    const allCats = (db.categories || []).filter((c: any) => isDefault ? isDefaultTenantIdentifier(c.tenantId) : c.tenantId === tenantId);

    const referencedCatIds = new Set(allProds.map((p: any) => p.categoryId).filter(Boolean));
    const sampleProducts = allProds
      .filter((p: any) => p.isSampleSeed && !p.isCustomized && (p.seedIndustryId || p.seedIdentifier) && !referencedInOrders.has(p.id))
      .map((p: any) => ({
        id: p.id,
        name: typeof p.name === 'string' ? p.name : (p.name?.en || ''),
        sku: p.sku,
        seedIndustryId: p.seedIndustryId
      }));

    const sampleCategories = allCats
      .filter((c: any) => c.isSampleSeed && !c.isCustomized && (c.seedIndustryId || c.seedIdentifier) && !referencedCatIds.has(c.id))
      .map((c: any) => ({
        id: c.id,
        name: typeof c.name === 'string' ? c.name : (c.name?.en || ''),
        seedIndustryId: c.seedIndustryId
      }));

    const ambiguousPreserved: any[] = [];
    for (const p of allProds) {
      if (referencedInOrders.has(p.id) && p.isSampleSeed) {
        ambiguousPreserved.push({ id: p.id, reason: 'Referenced in live order history (strictly preserved)' });
      }
    }

    return {
      tenantId,
      sampleProductsCount: sampleProducts.length,
      sampleCategoriesCount: sampleCategories.length,
      merchantProductsPreserved: allProds.length - sampleProducts.length,
      merchantCategoriesPreserved: allCats.length - sampleCategories.length,
      ordersPreserved: (db.orders || []).length,
      customersPreserved: (db.customers || []).length,
      sampleProducts,
      sampleCategories,
      ambiguousPreserved
    };
  }
}

export async function removeSampleData(
  tenantId: string = 'default-tenant',
  options: { authorizedBySuperAdmin?: boolean } = {}
): Promise<{
  success: boolean;
  productsRemoved: number;
  categoriesRemoved: number;
  message: string;
}> {
  if (!options.authorizedBySuperAdmin) {
    await assertStoreOnboardingCompleted(tenantId, 'removing sample catalog data');
  }

  let productsRemoved = 0;
  let categoriesRemoved = 0;
  const referencedInOrders = await getReferencedProductIdsInOrders(tenantId);

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const isDefault = isDefaultTenantIdentifier(tenantId);
    const referencedArr = Array.from(referencedInOrders);

    const delProds = isDefault
      ? (referencedArr.length > 0
          ? await neonSql`
              DELETE FROM products
              WHERE (tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL)
                AND is_sample_seed = TRUE
                AND is_customized = FALSE
                AND (seed_industry_id IS NOT NULL OR seed_identifier IS NOT NULL OR seed_batch_id IS NOT NULL)
                AND NOT (id = ANY(${referencedArr}))
              RETURNING id;
            `
          : await neonSql`
              DELETE FROM products
              WHERE (tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL)
                AND is_sample_seed = TRUE
                AND is_customized = FALSE
                AND (seed_industry_id IS NOT NULL OR seed_identifier IS NOT NULL OR seed_batch_id IS NOT NULL)
              RETURNING id;
            `)
      : (referencedArr.length > 0
          ? await neonSql`
              DELETE FROM products
              WHERE tenant_id = ${tenantId}
                AND is_sample_seed = TRUE
                AND is_customized = FALSE
                AND (seed_industry_id IS NOT NULL OR seed_identifier IS NOT NULL OR seed_batch_id IS NOT NULL)
                AND NOT (id = ANY(${referencedArr}))
              RETURNING id;
            `
          : await neonSql`
              DELETE FROM products
              WHERE tenant_id = ${tenantId}
                AND is_sample_seed = TRUE
                AND is_customized = FALSE
                AND (seed_industry_id IS NOT NULL OR seed_identifier IS NOT NULL OR seed_batch_id IS NOT NULL)
              RETURNING id;
            `);

    productsRemoved = delProds.length;

    const delCats = isDefault
      ? await neonSql`
          DELETE FROM categories
          WHERE (tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL)
            AND is_sample_seed = TRUE
            AND is_customized = FALSE
            AND (seed_industry_id IS NOT NULL OR seed_identifier IS NOT NULL)
            AND id NOT IN (SELECT DISTINCT category_id FROM products WHERE category_id IS NOT NULL)
          RETURNING id;
        `
      : await neonSql`
          DELETE FROM categories
          WHERE tenant_id = ${tenantId}
            AND is_sample_seed = TRUE
            AND is_customized = FALSE
            AND (seed_industry_id IS NOT NULL OR seed_identifier IS NOT NULL)
            AND id NOT IN (SELECT DISTINCT category_id FROM products WHERE category_id IS NOT NULL)
          RETURNING id;
        `;
    categoriesRemoved = delCats.length;

    await refreshCacheFromRelational(true);
  } else {
    const db = readDatabase();
    const prevProdCount = (db.products || []).length;
    db.products = (db.products || []).filter((p: any) => {
      if (p.isSampleSeed && !p.isCustomized && (p.seedIndustryId || p.seedIdentifier)) {
        if (referencedInOrders.has(p.id)) return true;
        return false;
      }
      return true;
    });
    productsRemoved = prevProdCount - db.products.length;

    const isSampleCat = (c: any) =>
      !c.isCustomized && !c.is_customized &&
      (c.isSampleSeed === true || c.is_sample_seed === true) && Boolean(c.seedIndustryId || c.seedIdentifier);
    const prevCatCount = (db.categories || []).length;
    const remainingCatIds = new Set((db.products || []).map((p: any) => p.categoryId).filter(Boolean));
    db.categories = (db.categories || []).filter((c: any) => !isSampleCat(c) || remainingCatIds.has(c.id));
    categoriesRemoved = prevCatCount - db.categories.length;
    (db as any)._sampleDataRemoved = true;

    setCachedDb(db);
    await writeDatabase(db);
  }

  return {
    success: true,
    productsRemoved,
    categoriesRemoved,
    message: `Successfully removed ${productsRemoved} sample seed products and ${categoriesRemoved} unreferenced sample categories. Live merchant catalog, orders, and customer accounts preserved.`
  };
}
