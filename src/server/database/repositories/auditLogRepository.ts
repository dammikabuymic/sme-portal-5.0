import { isUseNeon, getNeonSql, getCachedDb, readDatabase, executePooledBatch } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { PaginationOptions, PaginatedResult } from './paginationTypes';
import { generateAuditLogId, resolveCanonicalTenantId } from '../../../utils/idGenerator';

export {
  SYSTEM_AUDIT_ACTORS,
  type AuditQueryExecutor,
  type TransactionalAuditLogInput,
  type RecordedTransactionalAuditLog,
  recordTransactionalAuditLog
} from './transactionalAuditLogger';

export interface AuditLogEntity {
  id: string;
  userId?: string;
  username: string;
  action: string;
  details?: string;
  entityType?: string;
  entityId?: string;
  userEmail?: string;
  userRole?: string;
  ipAddress?: string;
  tenantId: string;
  createdAt: string;
  timestamp: string;
}

export class AuditLogRepository {
  /**
   * List audit logs with server-side pagination, cursor, and tenant isolation
   */
  static async listAuditLogs(
    tenantId: string = 'default-tenant',
    options: PaginationOptions & { action?: string; search?: string } = {}
  ): Promise<PaginatedResult<AuditLogEntity>> {
    const limit = options.limit && options.limit > 0 ? Math.min(options.limit, 200) : 50;
    const offset = options.offset && options.offset >= 0 ? options.offset : 0;

    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const actionFilter = options.action && options.action !== 'all' ? options.action : null;
        const searchPattern = options.search ? `%${options.search.toLowerCase()}%` : null;

        const buildCountQuery = (sql: any) => {
          if (actionFilter && searchPattern) {
            return sql`
              SELECT COUNT(*)::int as count FROM audit_logs
              WHERE tenant_id = ${dbTenantId}
                AND action = ${actionFilter}
                AND (LOWER(action) LIKE ${searchPattern} OR LOWER(details) LIKE ${searchPattern} OR LOWER(COALESCE(username, user_email, '')) LIKE ${searchPattern});
            `;
          } else if (actionFilter) {
            return sql`
              SELECT COUNT(*)::int as count FROM audit_logs
              WHERE tenant_id = ${dbTenantId} AND action = ${actionFilter};
            `;
          } else if (searchPattern) {
            return sql`
              SELECT COUNT(*)::int as count FROM audit_logs
              WHERE tenant_id = ${dbTenantId}
                AND (LOWER(action) LIKE ${searchPattern} OR LOWER(details) LIKE ${searchPattern} OR LOWER(COALESCE(username, user_email, '')) LIKE ${searchPattern});
            `;
          }
          return sql`
            SELECT COUNT(*)::int as count FROM audit_logs
            WHERE tenant_id = ${dbTenantId};
          `;
        };

        const buildRowsQuery = (sql: any) => {
          if (options.cursor) {
            const cursorVal = options.cursor;
            if (actionFilter) {
              return sql`
                SELECT * FROM audit_logs
                WHERE tenant_id = ${dbTenantId}
                  AND action = ${actionFilter}
                  AND (created_at < ${cursorVal} OR id < ${cursorVal})
                ORDER BY created_at DESC, id DESC
                LIMIT ${limit};
              `;
            }
            return sql`
              SELECT * FROM audit_logs
              WHERE tenant_id = ${dbTenantId}
                AND (created_at < ${cursorVal} OR id < ${cursorVal})
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit};
            `;
          }
          if (actionFilter) {
            return sql`
              SELECT * FROM audit_logs
              WHERE tenant_id = ${dbTenantId} AND action = ${actionFilter}
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit} OFFSET ${offset};
            `;
          }
          return sql`
            SELECT * FROM audit_logs
            WHERE tenant_id = ${dbTenantId}
            ORDER BY created_at DESC, id DESC
            LIMIT ${limit} OFFSET ${offset};
          `;
        };

        const [countRows, rows] = await executePooledBatch<any[]>(
          (sql) => [buildCountQuery(sql), buildRowsQuery(sql)],
          neonSql
        );
        const total = countRows?.[0]?.count || 0;

        const items: AuditLogEntity[] = rows.map((r: any) => ({
          id: r.id,
          userId: r.user_id || undefined,
          username: r.username || r.user_email || 'System',
          action: r.action,
          details: r.details || '',
          entityType: r.entity_type || undefined,
          entityId: r.entity_id || undefined,
          userEmail: r.user_email || r.username,
          userRole: r.user_role || undefined,
          ipAddress: r.ip_address || undefined,
          tenantId: r.tenant_id || tenantId,
          createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
          timestamp: r.timestamp ? new Date(r.timestamp).toISOString() : new Date().toISOString()
        }));

        const lastItem = items[items.length - 1];
        const nextCursor = items.length === limit && lastItem ? lastItem.createdAt : null;

        return {
          items,
          total,
          limit,
          offset,
          nextCursor,
          hasMore: items.length === limit && (offset + limit < total)
        };
      } catch (err: any) {
        console.error('[AuditLogRepository] PostgreSQL query error:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to query audit logs from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const all = Array.isArray(db.auditLogs) ? db.auditLogs : [];
    let filtered: AuditLogEntity[] = all.map((l: any): AuditLogEntity => ({
      id: l.id || generateAuditLogId(),
      username: l.user || l.username || 'System',
      action: l.action || 'OPERATION',
      details: l.details || '',
      tenantId,
      createdAt: l.timestamp || new Date().toISOString(),
      timestamp: l.timestamp || new Date().toISOString()
    }));

    if (options.action && options.action !== 'all') {
      filtered = filtered.filter((l: AuditLogEntity) => l.action.toLowerCase().includes(options.action!.toLowerCase()));
    }
    if (options.search) {
      const q = options.search.toLowerCase();
      filtered = filtered.filter((l: AuditLogEntity) => l.action.toLowerCase().includes(q) || (l.details && l.details.toLowerCase().includes(q)));
    }

    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);
    const lastItem = paginated[paginated.length - 1];

    return {
      items: paginated,
      total,
      limit,
      offset,
      nextCursor: paginated.length === limit && lastItem ? lastItem.createdAt : null,
      hasMore: offset + limit < total
    };
  }

  /**
   * Records a security / administrative audit log entry
   */
  static async createAuditLog(entry: {
    id?: string;
    userId?: string;
    username: string;
    action: string;
    details?: string;
    entityType?: string;
    entityId?: string;
    userEmail?: string;
    userRole?: string;
    ipAddress?: string;
    tenantId?: string;
  }): Promise<AuditLogEntity> {
    const id = entry.id || generateAuditLogId();
    const tenantId = entry.tenantId || 'default-tenant';
    const username = entry.username || entry.userEmail || 'System';
    const action = entry.action;
    const details = entry.details || '';
    const now = new Date().toISOString();

    const entity: AuditLogEntity = {
      id,
      userId: entry.userId,
      username,
      action,
      details,
      entityType: entry.entityType,
      entityId: entry.entityId,
      userEmail: entry.userEmail || username,
      userRole: entry.userRole,
      ipAddress: entry.ipAddress,
      tenantId,
      createdAt: now,
      timestamp: now
    };

    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        await neonSql`
          INSERT INTO audit_logs (
            id, user_id, username, action, details, entity_type, entity_id, 
            user_email, user_role, ip_address, tenant_id, created_at, timestamp
          ) VALUES (
            ${id}, ${entry.userId || null}, ${username}, ${action}, ${details}, 
            ${entry.entityType || null}, ${entry.entityId || null},
            ${entry.userEmail || username}, ${entry.userRole || null}, ${entry.ipAddress || null},
            ${dbTenantId}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
          );
        `;
        return entity;
      } catch (err: any) {
        console.error('[AuditLogRepository] Error creating audit log in Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to write audit log to PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative PostgreSQL database connection required for audit logging in production.');
    }

    return entity;
  }
}
