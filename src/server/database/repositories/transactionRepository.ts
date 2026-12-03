import { isUseNeon, getNeonSql } from '../../kernel';
import { PaginationOptions, PaginatedResult } from './paginationTypes';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';

export interface TransactionEntity {
  id: number | string;
  orderId: string;
  provider: string;
  transactionId?: string;
  amount: number;
  currency: string;
  normalizedStatus: string;
  signatureVerified: boolean;
  idempotencyKey?: string;
  rawStatus?: string;
  paymentId?: string;
  notes?: string;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export class TransactionRepository {
  /**
   * List transactions with server-side pagination, cursor support, and tenant isolation
   */
  static async listTransactions(
    tenantId: string = 'default-tenant',
    options: PaginationOptions & { status?: string; provider?: string } = {}
  ): Promise<PaginatedResult<TransactionEntity>> {
    const limit = options.limit && options.limit > 0 ? Math.min(options.limit, 100) : 50;
    const offset = options.offset && options.offset >= 0 ? options.offset : 0;

    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const statusFilter = options.status && options.status !== 'all' ? options.status : null;
        const providerFilter = options.provider && options.provider !== 'all' ? options.provider : null;

        let countRows: any[];
        if (statusFilter && providerFilter) {
          countRows = await neonSql`
            SELECT COUNT(*)::int as count FROM payments
            WHERE tenant_id = ${dbTenantId}
              AND normalized_status = ${statusFilter}
              AND provider = ${providerFilter};
          `;
        } else if (statusFilter) {
          countRows = await neonSql`
            SELECT COUNT(*)::int as count FROM payments
            WHERE tenant_id = ${dbTenantId} AND normalized_status = ${statusFilter};
          `;
        } else if (providerFilter) {
          countRows = await neonSql`
            SELECT COUNT(*)::int as count FROM payments
            WHERE tenant_id = ${dbTenantId} AND provider = ${providerFilter};
          `;
        } else {
          countRows = await neonSql`
            SELECT COUNT(*)::int as count FROM payments
            WHERE tenant_id = ${dbTenantId};
          `;
        }
        const total = countRows?.[0]?.count || 0;

        let rows: any[];
        if (options.cursor) {
          const cursorVal = options.cursor;
          if (statusFilter) {
            rows = await neonSql`
              SELECT * FROM payments
              WHERE tenant_id = ${dbTenantId}
                AND normalized_status = ${statusFilter}
                AND (created_at < ${cursorVal} OR CAST(id AS TEXT) < ${String(cursorVal)})
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit};
            `;
          } else {
            rows = await neonSql`
              SELECT * FROM payments
              WHERE tenant_id = ${dbTenantId}
                AND (created_at < ${cursorVal} OR CAST(id AS TEXT) < ${String(cursorVal)})
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit};
            `;
          }
        } else {
          if (statusFilter) {
            rows = await neonSql`
              SELECT * FROM payments
              WHERE tenant_id = ${dbTenantId} AND normalized_status = ${statusFilter}
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit} OFFSET ${offset};
            `;
          } else {
            rows = await neonSql`
              SELECT * FROM payments
              WHERE tenant_id = ${dbTenantId}
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit} OFFSET ${offset};
            `;
          }
        }

        const items: TransactionEntity[] = rows.map((p: any) => ({
          id: p.id,
          orderId: p.order_id,
          provider: p.provider,
          transactionId: p.transaction_id || undefined,
          amount: Number(p.amount || 0),
          currency: p.currency || 'LKR',
          normalizedStatus: p.normalized_status || 'CREATED',
          signatureVerified: Boolean(p.signature_verified),
          idempotencyKey: p.idempotency_key || undefined,
          rawStatus: p.raw_status || undefined,
          paymentId: p.payment_id || undefined,
          notes: p.notes || undefined,
          tenantId: p.tenant_id || tenantId,
          createdAt: p.created_at ? new Date(p.created_at).toISOString() : new Date().toISOString(),
          updatedAt: p.updated_at ? new Date(p.updated_at).toISOString() : new Date().toISOString()
        }));

        const lastItem = items[items.length - 1];
        return {
          items,
          total,
          limit,
          offset,
          nextCursor: items.length === limit && lastItem ? lastItem.createdAt : null,
          hasMore: offset + limit < total
        };
      } catch (err: any) {
        console.error('[TransactionRepository] Error querying payments from Neon:', err.message);
        if (process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production') {
          throw new Error('FAIL_CLOSED: Failed to query transactions from PostgreSQL: ' + err.message);
        }
      }
    } else if (process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production') {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    return {
      items: [],
      total: 0,
      limit,
      offset,
      nextCursor: null,
      hasMore: false
    };
  }

  /**
   * Get transaction by ID
   */
  static async getTransactionById(id: string | number, tenantId: string = 'default-tenant'): Promise<TransactionEntity | null> {
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const rows = await neonSql`
          SELECT * FROM payments 
          WHERE (CAST(id AS TEXT) = ${String(id)} OR payment_id = ${String(id)} OR order_id = ${String(id)})
            AND tenant_id = ${dbTenantId}
          LIMIT 1;
        `;
        if (rows && rows.length > 0) {
          const p = rows[0];
          return {
            id: p.id,
            orderId: p.order_id,
            provider: p.provider,
            transactionId: p.transaction_id || undefined,
            amount: Number(p.amount || 0),
            currency: p.currency || 'LKR',
            normalizedStatus: p.normalized_status || 'CREATED',
            signatureVerified: Boolean(p.signature_verified),
            idempotencyKey: p.idempotency_key || undefined,
            rawStatus: p.raw_status || undefined,
            paymentId: p.payment_id || undefined,
            notes: p.notes || undefined,
            tenantId: p.tenant_id || tenantId,
            createdAt: p.created_at ? new Date(p.created_at).toISOString() : new Date().toISOString(),
            updatedAt: p.updated_at ? new Date(p.updated_at).toISOString() : new Date().toISOString()
          };
        }
        return null;
      } catch (err: any) {
        console.error('[TransactionRepository] Error fetching transaction by ID:', err.message);
        if (process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production') {
          throw new Error('FAIL_CLOSED: Failed to get transaction from PostgreSQL: ' + err.message);
        }
      }
    } else if (process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production') {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }
    return null;
  }
}
