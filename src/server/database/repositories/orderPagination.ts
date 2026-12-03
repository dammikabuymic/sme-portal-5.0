import { isUseNeon, getNeonSql, getCachedDb, readDatabase, executePooledBatch } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { PaginationOptions, PaginatedResult } from './paginationTypes';
import type { OrderEntity } from './orderRepository';
import { mapRowToOrderEntity } from './orderMapper';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';

function isProdEnv(): boolean {
  return isProductionEnvironment() || process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production';
}

export async function listOrdersPaginated(
  tenantId: string = 'default-tenant',
  options: PaginationOptions & { status?: string; search?: string } = {}
): Promise<PaginatedResult<OrderEntity>> {
  const limit = options.limit && options.limit > 0 ? Math.min(options.limit, 100) : 50;
  const offset = options.offset && options.offset >= 0 ? options.offset : 0;

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      const hasStatus = Boolean(options.status && options.status !== 'all');
      const searchPattern = options.search ? `%${options.search.toLowerCase()}%` : null;

      const buildCountQuery = (sql: any) => {
        if (hasStatus && searchPattern) {
          return sql`
            SELECT COUNT(*)::int as count FROM orders
            WHERE tenant_id = ${dbTenantId}
              AND (status = ${options.status} OR fulfillment_status = ${options.status})
              AND (LOWER(id) LIKE ${searchPattern} OR LOWER(customer_name) LIKE ${searchPattern} OR LOWER(customer_email) LIKE ${searchPattern} OR customer_phone LIKE ${searchPattern});
          `;
        } else if (hasStatus) {
          return sql`
            SELECT COUNT(*)::int as count FROM orders
            WHERE tenant_id = ${dbTenantId}
              AND (status = ${options.status} OR fulfillment_status = ${options.status});
          `;
        } else if (searchPattern) {
          return sql`
            SELECT COUNT(*)::int as count FROM orders
            WHERE tenant_id = ${dbTenantId}
              AND (LOWER(id) LIKE ${searchPattern} OR LOWER(customer_name) LIKE ${searchPattern} OR LOWER(customer_email) LIKE ${searchPattern} OR customer_phone LIKE ${searchPattern});
          `;
        }
        return sql`
          SELECT COUNT(*)::int as count FROM orders
          WHERE tenant_id = ${dbTenantId};
        `;
      };

      const buildRowsQuery = (sql: any) => {
        if (options.cursor) {
          const cursorVal = options.cursor;
          if (hasStatus && searchPattern) {
            return sql`
              SELECT * FROM orders
              WHERE tenant_id = ${dbTenantId}
                AND (status = ${options.status} OR fulfillment_status = ${options.status})
                AND (LOWER(id) LIKE ${searchPattern} OR LOWER(customer_name) LIKE ${searchPattern} OR LOWER(customer_email) LIKE ${searchPattern} OR customer_phone LIKE ${searchPattern})
                AND (created_at < ${cursorVal} OR id < ${cursorVal})
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit};
            `;
          } else if (hasStatus) {
            return sql`
              SELECT * FROM orders
              WHERE tenant_id = ${dbTenantId}
                AND (status = ${options.status} OR fulfillment_status = ${options.status})
                AND (created_at < ${cursorVal} OR id < ${cursorVal})
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit};
            `;
          } else if (searchPattern) {
            return sql`
              SELECT * FROM orders
              WHERE tenant_id = ${dbTenantId}
                AND (LOWER(id) LIKE ${searchPattern} OR LOWER(customer_name) LIKE ${searchPattern} OR LOWER(customer_email) LIKE ${searchPattern} OR customer_phone LIKE ${searchPattern})
                AND (created_at < ${cursorVal} OR id < ${cursorVal})
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit};
            `;
          }
          return sql`
            SELECT * FROM orders
            WHERE tenant_id = ${dbTenantId}
              AND (created_at < ${cursorVal} OR id < ${cursorVal})
            ORDER BY created_at DESC, id DESC
            LIMIT ${limit};
          `;
        }

        if (hasStatus && searchPattern) {
          return sql`
            SELECT * FROM orders
            WHERE tenant_id = ${dbTenantId}
              AND (status = ${options.status} OR fulfillment_status = ${options.status})
              AND (LOWER(id) LIKE ${searchPattern} OR LOWER(customer_name) LIKE ${searchPattern} OR LOWER(customer_email) LIKE ${searchPattern} OR customer_phone LIKE ${searchPattern})
            ORDER BY created_at DESC, id DESC
            LIMIT ${limit} OFFSET ${offset};
          `;
        } else if (hasStatus) {
          return sql`
            SELECT * FROM orders
            WHERE tenant_id = ${dbTenantId}
              AND (status = ${options.status} OR fulfillment_status = ${options.status})
            ORDER BY created_at DESC, id DESC
            LIMIT ${limit} OFFSET ${offset};
          `;
        } else if (searchPattern) {
          return sql`
            SELECT * FROM orders
            WHERE tenant_id = ${dbTenantId}
              AND (LOWER(id) LIKE ${searchPattern} OR LOWER(customer_name) LIKE ${searchPattern} OR LOWER(customer_email) LIKE ${searchPattern} OR customer_phone LIKE ${searchPattern})
            ORDER BY created_at DESC, id DESC
            LIMIT ${limit} OFFSET ${offset};
          `;
        }
        return sql`
          SELECT * FROM orders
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

      const items: OrderEntity[] = rows.map((ord: any) => mapRowToOrderEntity(ord, tenantId));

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
      console.error('[OrderRepository] Error in listOrdersPaginated from Neon:', err.message);
      if (isProdEnv()) {
        throw new Error('FAIL_CLOSED: Failed to query orders from PostgreSQL: ' + err.message);
      }
    }
  } else if (isProdEnv()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  const canonicalTenantId = resolveCanonicalTenantId(tenantId);
  let list: OrderEntity[] = Array.isArray(db.orders) ? [...db.orders] : [];
  list = list.filter((o: any) => resolveCanonicalTenantId(o.tenantId) === canonicalTenantId);

  if (options.status && options.status !== 'all') {
    list = list.filter(o => o.status === options.status || o.fulfillment_status === options.status);
  }
  if (options.search) {
    const q = options.search.toLowerCase();
    list = list.filter(o =>
      o.id.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q) ||
      o.customerPhone.includes(q)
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
