import { isUseNeon, getNeonSql, getCachedDb, readDatabase, executePooledBatch } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { queryProductsFast } from '../../core/catalogIndexCache';
import { isForeignSampleProduct, resolveAuthoritativeIndustry } from '../../core/industryAuthority';
import { ProductEntity } from './catalogTypes';
import { PaginationOptions, PaginatedResult } from './paginationTypes';
import { mapRowToProductEntity } from './productMapper';
import { buildProductCountQuery } from './productPaginationCount';
import { buildProductCursorRowsQuery } from './productPaginationCursor';
import { buildProductOffsetRowsQuery } from './productPaginationOffset';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';

export async function listProductsPaginated(
  tenantId: string = 'default-tenant',
  options: PaginationOptions & { categoryId?: string; inStockOnly?: boolean; isFeatured?: boolean; search?: string } = {}
): Promise<PaginatedResult<ProductEntity>> {
  const limit = options.limit && options.limit > 0 ? Math.min(options.limit, 100) : 50;
  const offset = options.offset && options.offset >= 0 ? options.offset : 0;

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      const activeInd = await resolveAuthoritativeIndustry(neonSql);
      const isSpiceIndustry = activeInd === 'spices_condiments';
      const hasCategory = Boolean(options.categoryId && options.categoryId !== 'all');
      const inStockOnly = Boolean(options.inStockOnly);
      const searchPattern = options.search ? `%${options.search.toLowerCase()}%` : null;

      const [countRows, rows] = await executePooledBatch<any[]>(
        (sql) => {
          const baseParams = {
            sql,
            dbTenantId,
            activeInd,
            isSpiceIndustry,
            hasCategory,
            categoryId: options.categoryId,
            inStockOnly,
            searchPattern
          };
          const countQuery = buildProductCountQuery(baseParams);
          const rowsQuery = options.cursor
            ? buildProductCursorRowsQuery({ ...baseParams, cursorVal: options.cursor, limit })
            : buildProductOffsetRowsQuery({ ...baseParams, limit, offset });
          return [countQuery, rowsQuery];
        },
        neonSql
      );
      const total = countRows && countRows[0] ? Number(countRows[0].count) : 0;

      const items: ProductEntity[] = rows
        .map((p: any) => mapRowToProductEntity(p, tenantId))
        .filter((p: any) => !isForeignSampleProduct(p, activeInd, tenantId));

      const lastItem = items[items.length - 1];
      return {
        items,
        total: Math.max(total, items.length),
        limit,
        offset,
        nextCursor: items.length === limit && lastItem ? lastItem.id : null,
        hasMore: items.length === limit && (offset + limit < total)
      };
    } catch (err: any) {
      console.error('[CatalogRepository] Error in listProductsPaginated from Neon:', err.message);
      throw new Error('FAIL_CLOSED: Failed to query products from PostgreSQL: ' + err.message);
    }
  } else if (isProductionEnvironment() || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable.');
  }

  const db = getCachedDb() || readDatabase();
  const all = queryProductsFast(db, tenantId, {
    categoryId: options.categoryId,
    inStockOnly: options.inStockOnly,
    search: options.search
  });

  const total = all.length;
  const paginated = all.slice(offset, offset + limit);
  const lastItem = paginated[paginated.length - 1];

  return {
    items: paginated,
    total,
    limit,
    offset,
    nextCursor: paginated.length === limit && lastItem ? lastItem.id : null,
    hasMore: offset + limit < total
  };
}
