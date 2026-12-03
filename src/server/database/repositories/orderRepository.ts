import { isUseNeon, getNeonSql, getCachedDb, readDatabase } from '../../kernel';
import { PaginationOptions, PaginatedResult } from './paginationTypes';
import { parseJsonOrValue, mapRowToOrderEntity } from './orderMapper';
import { listOrdersPaginated as queryOrdersPaginated } from './orderPagination';
import {
  isProdEnv,
  filterOrdersList,
  OrderItem,
  OrderStatusHistoryItem,
  OrderEntity
} from './orderQueryHelpers';
import { createOrderRecord } from './orderCreateHelper';
import { syncOrderToCacheRecord, updateOrderStatusRecord, updateOrderRecord } from './orderUpdateHelpers';
import { CANONICAL_SYSTEM_TENANT_ID, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import type { DbTransactionClient } from '../transaction';

export { parseJsonOrValue, mapRowToOrderEntity };
export type { OrderItem, OrderStatusHistoryItem, OrderEntity };

export class OrderRepository {
  /**
   * List orders with server-side tenant isolation
   */
  static async listOrders(
    tenantId: string = 'default-tenant',
    options: { status?: string; search?: string; limit?: number } = {}
  ): Promise<OrderEntity[]> {
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const hasStatus = Boolean(options.status && options.status !== 'all');
        const limitVal = (options.limit && options.limit > 0 && !options.search) ? options.limit : 500;

        let rows: any[];
        if (hasStatus) {
          rows = await neonSql`
            SELECT * FROM orders 
            WHERE tenant_id = ${dbTenantId}
              AND (status = ${options.status} OR fulfillment_status = ${options.status})
            ORDER BY created_at DESC
            LIMIT ${limitVal}
          `;
        } else {
          rows = await neonSql`
            SELECT * FROM orders 
            WHERE tenant_id = ${dbTenantId}
            ORDER BY created_at DESC
            LIMIT ${limitVal}
          `;
        }

        const list = rows.map((ord: any) => mapRowToOrderEntity(ord, tenantId));
        return filterOrdersList(list, options);
      } catch (err: any) {
        console.error('[OrderRepository] Error querying orders from Neon:', err.message);
        if (isProdEnv()) {
          throw new Error('FAIL_CLOSED: Failed to query orders from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProdEnv()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    let list = Array.isArray(db.orders) ? [...db.orders] : [];
    list = list.filter((o: any) => resolveCanonicalTenantId(o.tenantId) === canonicalTenantId);
    return filterOrdersList(list, options);
  }

  /**
   * List orders with server-side pagination, cursor support, and tenant isolation
   */
  static async listOrdersPaginated(
    tenantId: string = 'default-tenant',
    options: PaginationOptions & { status?: string; search?: string } = {}
  ): Promise<PaginatedResult<OrderEntity>> {
    return queryOrdersPaginated(tenantId, options);
  }

  /**
   * Get single order by ID
   */
  static async getOrderById(id: string, tenantId?: string, tx?: DbTransactionClient): Promise<OrderEntity | null> {
    if (isUseNeon() && (tx || getNeonSql())) {
      const neonSql = getNeonSql();
      const dbTenantId = tenantId ? resolveCanonicalTenantId(tenantId) : undefined;
      try {
        let rows: any[];
        if (tx) {
          const lockClause = tx.isTransactional ? ' FOR UPDATE' : '';
          if (dbTenantId && dbTenantId !== CANONICAL_SYSTEM_TENANT_ID) {
            const res = await tx.query(
              `SELECT * FROM orders WHERE id = $1 AND tenant_id = $2 LIMIT 1${lockClause}`,
              [id, dbTenantId]
            );
            rows = res.rows || [];
          } else {
            const res = await tx.query(
              `SELECT * FROM orders WHERE id = $1 LIMIT 1${lockClause}`,
              [id]
            );
            rows = res.rows || [];
          }
        } else {
          rows = (dbTenantId && dbTenantId !== CANONICAL_SYSTEM_TENANT_ID)
            ? await neonSql`SELECT * FROM orders WHERE id = ${id} AND tenant_id = ${dbTenantId} LIMIT 1`
            : await neonSql`SELECT * FROM orders WHERE id = ${id} LIMIT 1`;
        }
        if (rows && rows.length > 0) {
          const ord = rows[0];
          return mapRowToOrderEntity(ord, ord.tenant_id);
        }
        return null;
      } catch (err: any) {
        console.error('[OrderRepository] Error fetching order by ID from Neon:', err.message);
        if (tx || isProdEnv()) {
          throw new Error('FAIL_CLOSED: Failed to get order from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProdEnv()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const canonicalTenantId = tenantId ? resolveCanonicalTenantId(tenantId) : undefined;
    const ord = (db.orders || []).find((o: any) => o.id === id && (!canonicalTenantId || canonicalTenantId === CANONICAL_SYSTEM_TENANT_ID || resolveCanonicalTenantId(o.tenantId) === canonicalTenantId));
    return ord ? { ...ord } : null;
  }

  /**
   * Create order in PostgreSQL
   */
  static async createOrder(
    order: Partial<OrderEntity>,
    tenantId: string = 'default-tenant',
    options?: { tx?: DbTransactionClient }
  ): Promise<OrderEntity> {
    return createOrderRecord(order, tenantId, options);
  }

  static async syncOrderToCache(updated: OrderEntity, tenantId: string = 'default-tenant'): Promise<void> {
    return syncOrderToCacheRecord(updated, tenantId);
  }

  /**
   * Update order status with status history
   */
  static async updateOrderStatus(
    id: string,
    nextStatus: string,
    nextFulfillmentStatus: string,
    tenantId: string = 'default-tenant',
    note: string = '',
    paymentStatus?: string,
    options?: { tx?: DbTransactionClient; skipCacheSync?: boolean }
  ): Promise<OrderEntity> {
    return updateOrderStatusRecord(
      id,
      nextStatus,
      nextFulfillmentStatus,
      (oid, tid, tx) => this.getOrderById(oid, tid, tx),
      tenantId,
      note,
      paymentStatus,
      options
    );
  }

  /**
   * High-performance relational aggregation: calculates metrics inside PostgreSQL
   */
  static async getOrderMetrics(tenantId: string = 'default-tenant'): Promise<{
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    pendingOrdersCount: number;
    deliveredOrdersCount: number;
    cancelledOrdersCount: number;
  }> {
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const rows = await neonSql`
          SELECT 
            COUNT(*)::int as total_orders,
            COALESCE(SUM(total), 0)::numeric as total_revenue,
            COALESCE(AVG(total), 0)::numeric as avg_order_value,
            COUNT(*) FILTER (WHERE status = 'pending' OR fulfillment_status = 'pending_acceptance')::int as pending_orders,
            COUNT(*) FILTER (WHERE status = 'delivered' OR fulfillment_status = 'delivered')::int as delivered_orders,
            COUNT(*) FILTER (WHERE status = 'cancelled')::int as cancelled_orders
          FROM orders
          WHERE tenant_id = ${dbTenantId};
        `;
        if (rows && rows.length > 0) {
          const r = rows[0];
          return {
            totalOrders: Number(r.total_orders || 0),
            totalRevenue: Number(r.total_revenue || 0),
            averageOrderValue: Math.round(Number(r.avg_order_value || 0)),
            pendingOrdersCount: Number(r.pending_orders || 0),
            deliveredOrdersCount: Number(r.delivered_orders || 0),
            cancelledOrdersCount: Number(r.cancelled_orders || 0)
          };
        }
      } catch (err: any) {
        console.error('[OrderRepository] Error calculating metrics in Neon:', err.message);
        if (isProdEnv()) {
          throw new Error('FAIL_CLOSED: Failed to calculate order metrics in PostgreSQL: ' + err.message);
        }
      }
    } else if (isProdEnv()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    const orders = (db.orders || []).filter((o: any) => resolveCanonicalTenantId(o.tenantId) === canonicalTenantId);
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum: number, o: any) => sum + (o.status !== 'cancelled' ? Number(o.total || 0) : 0), 0);
    const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
    const pendingOrdersCount = orders.filter((o: any) => o.status === 'pending' || o.fulfillment_status === 'pending_acceptance').length;
    const deliveredOrdersCount = orders.filter((o: any) => o.status === 'delivered' || o.fulfillment_status === 'delivered').length;
    const cancelledOrdersCount = orders.filter((o: any) => o.status === 'cancelled').length;

    return {
      totalOrders,
      totalRevenue,
      averageOrderValue,
      pendingOrdersCount,
      deliveredOrdersCount,
      cancelledOrdersCount
    };
  }

  /**
   * Update order details (courier, tracking, notes, etc.)
   */
  static async updateOrder(id: string, updates: Partial<OrderEntity>, tenantId: string = 'default-tenant'): Promise<OrderEntity> {
    return updateOrderRecord(id, updates, (oid, tid) => this.getOrderById(oid, tid), tenantId);
  }
}
