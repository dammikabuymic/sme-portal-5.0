/**
 * In-Memory High-Performance Indexing Cache for Products and Categories
 * Provides O(1) lookups and sub-millisecond retrieval under high concurrency.
 */
import {
  CANONICAL_DEFAULT_TENANT_ID,
  CANONICAL_SYSTEM_TENANT_ID,
  isDefaultTenantIdentifier,
  resolveCanonicalTenantId
} from '../../utils/idGenerator';
import { isForeignSampleCategory, isForeignSampleProduct } from './industryAuthority';

export interface CachedCatalogIndex {
  version: number;
  lastBuilt: number;
  productsById: Map<string, any>;
  productsBySku: Map<string, any>;
  productsByCategory: Map<string, any[]>;
  productsByTenant: Map<string, any[]>;
  categoriesById: Map<string, any>;
  categoriesByTenant: Map<string, any[]>;
}

let catalogIndex: CachedCatalogIndex | null = null;
let currentDbRef: any = null;

function isSystemScope(tenantId?: string): boolean {
  return tenantId === 'system' || tenantId === CANONICAL_SYSTEM_TENANT_ID;
}

function sameTenantScope(recordTenant: string | undefined | null, queryTenant: string): boolean {
  if (isDefaultTenantIdentifier(queryTenant)) {
    return isDefaultTenantIdentifier(recordTenant);
  }
  return resolveCanonicalTenantId(recordTenant) === resolveCanonicalTenantId(queryTenant);
}

export function rebuildCatalogIndexes(db: any): CachedCatalogIndex {
  const products = Array.isArray(db?.products) ? db.products : [];
  const categories = Array.isArray(db?.categories) ? db.categories : [];

  const productsById = new Map<string, any>();
  const productsBySku = new Map<string, any>();
  const productsByCategory = new Map<string, any[]>();
  const productsByTenant = new Map<string, any[]>();

  const categoriesById = new Map<string, any>();
  const categoriesByTenant = new Map<string, any[]>();

  // 1. Index Categories
  for (const cat of categories) {
    if (!cat || !cat.id) continue;
    categoriesById.set(cat.id, cat);

    const tenant = resolveCanonicalTenantId(cat.tenantId);
    const tenantList = categoriesByTenant.get(tenant) || [];
    tenantList.push(cat);
    categoriesByTenant.set(tenant, tenantList);
  }

  // 2. Index Products
  for (const prod of products) {
    if (!prod || !prod.id) continue;
    
    // By ID and SKU
    productsById.set(prod.id, prod);
    if (prod.sku) {
      productsBySku.set(prod.sku, prod);
    }

    // By Category
    const catId = prod.categoryId || 'uncategorized';
    const catList = productsByCategory.get(catId) || [];
    catList.push(prod);
    productsByCategory.set(catId, catList);

    // By Tenant
    const tenant = resolveCanonicalTenantId(prod.tenantId);
    const tenantProds = productsByTenant.get(tenant) || [];
    tenantProds.push(prod);
    productsByTenant.set(tenant, tenantProds);
  }

  catalogIndex = {
    version: (catalogIndex?.version || 0) + 1,
    lastBuilt: Date.now(),
    productsById,
    productsBySku,
    productsByCategory,
    productsByTenant,
    categoriesById,
    categoriesByTenant
  };

  currentDbRef = db;
  return catalogIndex;
}

export function invalidateCatalogIndex(): void {
  catalogIndex = null;
  currentDbRef = null;
}

export function getOrBuildCatalogIndex(db: any): CachedCatalogIndex {
  if (catalogIndex && currentDbRef === db) {
    return catalogIndex;
  }
  return rebuildCatalogIndexes(db);
}

/**
 * Fast indexed lookup by product ID or SKU
 */
export function lookupProductFast(idOrSku: string, db: any, tenantId?: string): any | null {
  if (!idOrSku) return null;
  const index = getOrBuildCatalogIndex(db);
  const prod = index.productsById.get(idOrSku) || index.productsBySku.get(idOrSku) || null;
  if (!prod) return null;
  if (tenantId && !isSystemScope(tenantId) && !sameTenantScope(prod.tenantId, tenantId)) {
    return null;
  }
  const activeInd = db?.config?.industry || db?.config?.industrySector || 'spices_condiments';
  if (isForeignSampleProduct(prod, activeInd, tenantId)) {
    return null;
  }
  return prod;
}

/**
 * Fast filtered product listing using in-memory category and tenant indexes
 */
export function queryProductsFast(
  db: any,
  tenantId: string = 'default-tenant',
  options: { categoryId?: string; inStockOnly?: boolean; search?: string; limit?: number } = {}
): any[] {
  const index = getOrBuildCatalogIndex(db);
  const canonicalTenant = resolveCanonicalTenantId(tenantId);
  
  let candidates: any[];

  // 1. If categoryId is specified, start with pre-indexed category bucket (O(1) retrieval)
  if (options.categoryId && options.categoryId !== 'all') {
    candidates = index.productsByCategory.get(options.categoryId) || [];
  } else {
    // Candidate pool is strictly tenant-scoped (fixed operator precedence)
    const tenantProds = index.productsByTenant.get(canonicalTenant);
    if (tenantProds) {
      candidates = tenantProds;
    } else if (Array.isArray(db?.products)) {
      candidates = db.products.filter((p: any) => sameTenantScope(p.tenantId, tenantId));
    } else {
      candidates = [];
    }
  }

  // 2. Tenant filtering
  let result = candidates.filter((p: any) => sameTenantScope(p.tenantId, tenantId));

  const activeInd = db?.config?.industry || db?.config?.industrySector || 'spices_condiments';
  result = result.filter((p: any) => !isForeignSampleProduct(p, activeInd, tenantId));

  // 3. Category filter fallback (if started from tenant pool)
  if (options.categoryId && options.categoryId !== 'all' && candidates !== index.productsByCategory.get(options.categoryId)) {
    result = result.filter((p: any) => p.categoryId === options.categoryId);
  }

  // 4. In stock filter
  if (options.inStockOnly) {
    result = result.filter((p: any) => (p.stock || 0) > 0);
  }

  // 5. Search filter
  if (options.search) {
    const s = options.search.toLowerCase();
    result = result.filter((p: any) => {
      const nameStr = typeof p.name === 'string' ? p.name : Object.values(p.name || {}).join(' ');
      return nameStr.toLowerCase().includes(s) || (p.sku && p.sku.toLowerCase().includes(s));
    });
  }

  // 6. Limit
  if (options.limit && options.limit > 0) {
    result = result.slice(0, options.limit);
  }

  return result;
}

/**
 * Fast indexed lookup of categories by tenant (strictly isolated)
 */
export function queryCategoriesFast(db: any, tenantId: string = 'default-tenant'): any[] {
  const index = getOrBuildCatalogIndex(db);
  const canonicalTenant = resolveCanonicalTenantId(tenantId);
  const activeInd = db?.config?.industry || db?.config?.industrySector || 'spices_condiments';
  const byTenant = index.categoriesByTenant.get(canonicalTenant);
  if (byTenant && byTenant.length > 0) {
    return byTenant.filter((c: any) => !isForeignSampleCategory(c, activeInd, tenantId));
  }
  if (isDefaultTenantIdentifier(tenantId) || isSystemScope(tenantId)) {
    const defaultList = index.categoriesByTenant.get(CANONICAL_DEFAULT_TENANT_ID);
    if (defaultList && defaultList.length > 0) {
      return defaultList.filter((c: any) => !isForeignSampleCategory(c, activeInd, tenantId));
    }
    return Array.isArray(db?.categories)
      ? db.categories.filter((c: any) => isDefaultTenantIdentifier(c.tenantId) && !isForeignSampleCategory(c, activeInd, tenantId))
      : [];
  }
  return [];
}
