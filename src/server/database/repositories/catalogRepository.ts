import { isUseNeon, getNeonSql, getCachedDb, readDatabase, getAppCache, setAppCache } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { queryProductsFast, lookupProductFast } from '../../core/catalogIndexCache';
import { isForeignSampleProduct, resolveAuthoritativeIndustry } from '../../core/industryAuthority';
import { ProductEntity, CategoryEntity } from './catalogTypes';
import { CategoryRepository } from './categoryRepository';
import { PaginationOptions, PaginatedResult } from './paginationTypes';
import { parseJsonOrValue, mapRowToProductEntity } from './productMapper';
import { listProductsPaginated as queryProductsPaginated } from './productPagination';
import { createProductRecord, updateProductRecord, deleteProductRecord } from './catalogMutationHelpers';
import { CANONICAL_SYSTEM_TENANT_ID, resolveCanonicalTenantId } from '../../../utils/idGenerator';

export * from './catalogTypes';
export * from './categoryRepository';
export { parseJsonOrValue, mapRowToProductEntity };

export class CatalogRepository {
  /**
   * Helper to normalize localized strings or objects
   */
  private static parseJsonOrValue(val: any): any {
    return parseJsonOrValue(val);
  }

  /**
   * List products with server-side tenant isolation and index-accelerated query
   */
  static async listProducts(
    tenantId: string = 'default-tenant',
    options?: { categoryId?: string; inStockOnly?: boolean; search?: string; limit?: number }
  ): Promise<ProductEntity[]> {
    if (options && (options.categoryId || options.search || options.inStockOnly !== undefined || options.limit !== undefined)) {
      const searchRes = await this.searchProducts({
        tenantId,
        query: options.search,
        categoryId: options.categoryId,
        inStockOnly: options.inStockOnly,
        limit: options.limit
      });
      return searchRes.products;
    }

    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    const isTest = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
    const cacheKey = `catalog_prods:${canonicalTenantId}`;

    if (!isTest) {
      const memoryCached = getAppCache<ProductEntity[]>(cacheKey);
      if (memoryCached) return memoryCached;
    }

    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const rows = (dbTenantId && dbTenantId !== CANONICAL_SYSTEM_TENANT_ID)
          ? await neonSql`
              SELECT * FROM products 
              WHERE tenant_id = ${dbTenantId}
              ORDER BY id ASC
            `
          : await neonSql`
              SELECT * FROM products 
              ORDER BY id ASC
            `;
        const mapped = rows.map((p: any) => mapRowToProductEntity(p, p.tenant_id || tenantId));
        const activeInd = await resolveAuthoritativeIndustry(neonSql);
        const filtered = mapped.filter((p: any) => !isForeignSampleProduct(p, activeInd, tenantId));
        if (!isTest && filtered) {
          setAppCache(cacheKey, filtered, 20000);
        }
        return filtered;
      } catch (err: any) {
        console.error('[CatalogRepository] Error querying products from Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to query products from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const fallbackList = queryProductsFast(db, tenantId, options);
    if (!isTest && fallbackList) {
      setAppCache(cacheKey, fallbackList, 20000);
    }
    return fallbackList;
  }

  /**
   * Search / filter products with low-latency caching
   */
  static async searchProducts(options: {
    tenantId?: string;
    query?: string;
    categoryId?: string;
    minPrice?: number;
    maxPrice?: number;
    featuredOnly?: boolean;
    inStockOnly?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ products: ProductEntity[]; total: number }> {
    const tenantId = options.tenantId || 'default-tenant';
    const isProd = isProductionEnvironment();

    if (isUseNeon() && getNeonSql()) {
      const res = await this.listProductsPaginated(tenantId, {
        categoryId: options.categoryId,
        inStockOnly: options.inStockOnly,
        isFeatured: options.featuredOnly,
        search: options.query,
        limit: options.limit,
        offset: options.offset
      });
      return { products: res.items, total: res.total };
    }

    if (isProd) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const all = queryProductsFast(db, tenantId, {
      categoryId: options.categoryId,
      inStockOnly: options.inStockOnly,
      search: options.query
    });

    let filtered = all;
    if (options.featuredOnly) {
      filtered = filtered.filter(p => Boolean(p.isFeatured));
    }
    if (options.minPrice !== undefined) {
      filtered = filtered.filter(p => p.price >= (options.minPrice || 0));
    }
    if (options.maxPrice !== undefined) {
      filtered = filtered.filter(p => p.price <= (options.maxPrice || Infinity));
    }

    const total = filtered.length;
    const offset = options.offset || 0;
    const limit = options.limit || 50;
    const paginated = filtered.slice(offset, offset + limit);

    return { products: paginated, total };
  }

  /**
   * List products with server-side pagination, cursor support, and tenant isolation
   */
  static async listProductsPaginated(
    tenantId: string = "default-tenant",
    options: PaginationOptions & { categoryId?: string; inStockOnly?: boolean; isFeatured?: boolean; search?: string } = {}
  ): Promise<PaginatedResult<ProductEntity>> {
    return queryProductsPaginated(tenantId, options);
  }

  /**
   * Get single product by ID
   */
  static async getProductById(id: string, tenantId: string = 'default-tenant'): Promise<ProductEntity | null> {
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const rows = (dbTenantId && dbTenantId !== CANONICAL_SYSTEM_TENANT_ID)
          ? await neonSql`
              SELECT * FROM products 
              WHERE id = ${id} AND tenant_id = ${dbTenantId}
              LIMIT 1
            `
          : await neonSql`
              SELECT * FROM products 
              WHERE id = ${id}
              LIMIT 1
            `;
        if (rows.length > 0) {
          const entity = mapRowToProductEntity(rows[0], rows[0].tenant_id || tenantId);
          const activeInd = await resolveAuthoritativeIndustry(neonSql);
          if (isForeignSampleProduct(entity, activeInd, tenantId)) {
            return null;
          }
          return entity;
        }
        return null;
      } catch (err: any) {
        console.error('[CatalogRepository] Error getting product by ID from Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to get product from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const prod = lookupProductFast(id, db, tenantId);
    return prod ? { ...prod } : null;
  }

  /**
   * Create a new product in PostgreSQL
   */
  static async createProduct(product: Partial<ProductEntity>, tenantId: string = 'default-tenant'): Promise<ProductEntity> {
    return createProductRecord(product, tenantId);
  }

  /**
   * Update an existing product in PostgreSQL
   */
  static async updateProduct(id: string, updates: Partial<ProductEntity>, tenantId: string = 'default-tenant'): Promise<ProductEntity> {
    return updateProductRecord(id, updates, (pid, tid) => this.getProductById(pid, tid), tenantId);
  }

  /**
   * Delete product from PostgreSQL
   */
  static async deleteProduct(id: string, tenantId: string = 'default-tenant'): Promise<boolean> {
    return deleteProductRecord(id, tenantId);
  }

  /**
   * List categories with server-side tenant isolation and lightweight application cache
   */
  static listCategories(tenantId: string = 'default-tenant'): Promise<CategoryEntity[]> {
    return CategoryRepository.listCategories(tenantId);
  }

  /**
   * Create or update category in PostgreSQL
   */
  static saveCategory(category: Partial<CategoryEntity>, tenantId: string = 'default-tenant'): Promise<CategoryEntity> {
    return CategoryRepository.saveCategory(category, tenantId);
  }

  /**
   * Delete category from PostgreSQL
   */
  static deleteCategory(id: string, tenantId: string = 'default-tenant'): Promise<boolean> {
    return CategoryRepository.deleteCategory(id, tenantId);
  }
}
