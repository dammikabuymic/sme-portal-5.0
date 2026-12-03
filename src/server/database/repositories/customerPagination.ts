import { isUseNeon, getNeonSql, getCachedDb, readDatabase, executePooledBatch } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { CustomerEntity } from './customerRepository';
import { PaginationOptions, PaginatedResult } from './paginationTypes';
import { mapRowToCustomerEntity } from './customerMapper';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';

export async function listCustomersPaginated(
  tenantId: string = 'default-tenant',
  options: PaginationOptions & { search?: string } = {}
): Promise<PaginatedResult<CustomerEntity>> {
  const limit = options.limit && options.limit > 0 ? Math.min(options.limit, 100) : 50;
  const offset = options.offset && options.offset >= 0 ? options.offset : 0;

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      const searchPattern = options.search ? `%${options.search.toLowerCase()}%` : null;

      const buildCountQuery = (sql: any) => {
        if (searchPattern) {
          return sql`
            SELECT COUNT(*)::int as count FROM customers
            WHERE tenant_id = ${dbTenantId}
              AND (LOWER(name) LIKE ${searchPattern} OR LOWER(email) LIKE ${searchPattern} OR phone LIKE ${searchPattern});
          `;
        }
        return sql`
          SELECT COUNT(*)::int as count FROM customers
          WHERE tenant_id = ${dbTenantId};
        `;
      };

      const buildRowsQuery = (sql: any) => {
        if (options.cursor) {
          const cursorVal = options.cursor;
          if (searchPattern) {
            return sql`
              SELECT * FROM customers
              WHERE tenant_id = ${dbTenantId}
                AND (LOWER(name) LIKE ${searchPattern} OR LOWER(email) LIKE ${searchPattern} OR phone LIKE ${searchPattern})
                AND (created_at < ${cursorVal} OR id < ${cursorVal})
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit};
            `;
          }
          return sql`
            SELECT * FROM customers
            WHERE tenant_id = ${dbTenantId}
              AND (created_at < ${cursorVal} OR id < ${cursorVal})
            ORDER BY created_at DESC, id DESC
            LIMIT ${limit};
          `;
        }

        if (searchPattern) {
          return sql`
            SELECT * FROM customers
            WHERE tenant_id = ${dbTenantId}
              AND (LOWER(name) LIKE ${searchPattern} OR LOWER(email) LIKE ${searchPattern} OR phone LIKE ${searchPattern})
              ORDER BY created_at DESC, id DESC
            LIMIT ${limit} OFFSET ${offset};
          `;
        }
        return sql`
          SELECT * FROM customers
          WHERE tenant_id = ${dbTenantId}
          ORDER BY created_at DESC, id DESC
          LIMIT ${limit} OFFSET ${offset};
        `;
      };

      const [countRows, rows] = await executePooledBatch<any[]>(
        (sql) => [buildCountQuery(sql), buildRowsQuery(sql)],
        neonSql
      );
      const total = countRows && countRows[0] ? Number(countRows[0].count) : 0;

      const items: CustomerEntity[] = rows.map((cust: any) => mapRowToCustomerEntity(cust, tenantId));

      const lastItem = items[items.length - 1];
      return {
        items,
        total,
        limit,
        offset,
        nextCursor: items.length === limit && lastItem ? (lastItem.createdAt || lastItem.id) : null,
        hasMore: items.length === limit && (offset + limit < total)
      };
    } catch (err: any) {
      console.error('[CustomerRepository] Error querying customers with pagination from Neon:', err.message);
      if (isProductionEnvironment()) {
        throw new Error('FAIL_CLOSED: Failed to query customers from PostgreSQL: ' + err.message);
      }
    }
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  const canonicalTenantId = resolveCanonicalTenantId(tenantId);
  let list: CustomerEntity[] = Array.isArray(db.customers) ? [...db.customers] : [];
  list = list.filter((c: any) => resolveCanonicalTenantId(c.tenantId) === canonicalTenantId);

  if (options.search) {
    const q = options.search.toLowerCase();
    list = list.filter((c: any) => 
      (c.name && c.name.toLowerCase().includes(q)) || 
      (c.email && c.email.toLowerCase().includes(q)) || 
      (c.phone && c.phone.includes(q))
    );
  }

  const total = list.length;
  const paginated = list.slice(offset, offset + limit);
  const lastItem = paginated[paginated.length - 1];

  return {
    items: paginated,
    total,
    limit,
    offset,
    nextCursor: paginated.length === limit && lastItem ? (lastItem.createdAt || lastItem.id) : null,
    hasMore: offset + limit < total
  };
}
