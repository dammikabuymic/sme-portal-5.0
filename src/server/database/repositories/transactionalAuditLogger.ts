import { generateAuditLogId, resolveCanonicalTenantId } from '../../../utils/idGenerator';

export const SYSTEM_AUDIT_ACTORS: ReadonlySet<string> = new Set([
  'SYSTEM',
  'CLI_PROVISION',
  'INIT_BOOTSTRAP',
  'MIGRATION_039',
  'SEED_BOOTSTRAP'
]);

export interface AuditQueryExecutor {
  query: (sqlText: string, params?: any[]) => Promise<{ rows?: any[] } | any[]>;
}

export interface TransactionalAuditLogInput {
  id?: string;
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  tenantId: string;
  details?: string | Record<string, any> | null;
  ipAddress?: string | null;
}

export interface RecordedTransactionalAuditLog {
  id: string;
  userId: string | null;
  username: string;
  action: string;
  entityType: string;
  entityId: string;
  userEmail: string | null;
  userRole: string | null;
  tenantId: string;
}

async function runAuditSqlQuery(executor: any, sqlText: string, params: any[] = []): Promise<any[]> {
  if (!executor) {
    throw new Error('AUDIT_EXECUTOR_UNAVAILABLE: Database executor is required to record audit logs.');
  }
  if (typeof executor.query === 'function') {
    const res = await executor.query(sqlText, params);
    if (Array.isArray(res)) return res;
    if (res && Array.isArray(res.rows)) return res.rows;
    return [];
  }
  throw new Error('AUDIT_EXECUTOR_UNSUPPORTED: Database executor must implement parameterized .query(sql, params).');
}

/**
 * Records an authoritative audit log entry within an active transaction or query executor.
 * Enforces the real PostgreSQL `audit_logs` schema contract:
 * - `username` is always populated (`NOT NULL`).
 * - `entity_type` / `entity_id` are used instead of non-existent `target_type` / `target_id`.
 * - `user_id` is either `NULL` for recognized system automation actors or a verified `users(id)` FK reference.
 * - Explicit non-system actor references that do not exist in `users` fail closed with `INVALID_AUDIT_ACTOR`.
 * - SQL errors are never suppressed so callers' surrounding transactions roll back atomically.
 */
export async function recordTransactionalAuditLog(
  executor: AuditQueryExecutor | ((text: string, params?: any[]) => Promise<any[]>),
  input: TransactionalAuditLogInput
): Promise<RecordedTransactionalAuditLog> {
  const execAdapter: AuditQueryExecutor = typeof executor === 'function'
    ? { query: (sqlText, params = []) => executor(sqlText, params) }
    : executor;

  const tenantId = resolveCanonicalTenantId(input.tenantId || '');
  if (!tenantId) {
    throw Object.assign(new Error('INVALID_AUDIT_TENANT: A canonical tenant_id is required for audit logging.'), {
      code: 'INVALID_AUDIT_TENANT'
    });
  }

  const rawActorId = input.actorId !== undefined && input.actorId !== null ? String(input.actorId).trim() : '';
  const rawActorEmail = input.actorEmail !== undefined && input.actorEmail !== null ? String(input.actorEmail).trim().toLowerCase() : '';
  const rawActorRole = input.actorRole !== undefined && input.actorRole !== null ? String(input.actorRole).trim() : '';

  const upperActorId = rawActorId.toUpperCase();
  const isRecognizedSystemActor = Boolean(
    (!rawActorId && !rawActorEmail) ||
    (SYSTEM_AUDIT_ACTORS.has(upperActorId) && !rawActorEmail)
  );

  let resolvedUserId: string | null = null;
  let resolvedUsername: string;
  let resolvedEmail: string | null = rawActorEmail || null;
  let resolvedRole: string | null = rawActorRole || null;

  if (isRecognizedSystemActor) {
    resolvedUserId = null;
    resolvedUsername = upperActorId && SYSTEM_AUDIT_ACTORS.has(upperActorId) ? upperActorId : 'SYSTEM';
    resolvedEmail = null;
    resolvedRole = resolvedRole || 'System';
  } else {
    const isGenericRoleLabel = rawActorId === 'SuperAdmin' || rawActorId === 'MerchantAdmin';
    let matchedUser: any = null;

    if (rawActorId && !isGenericRoleLabel && !rawActorId.includes('@')) {
      const byIdRows = await runAuditSqlQuery(
        execAdapter,
        `SELECT id, email, name, role, tenant_id FROM users WHERE id = $1 LIMIT 1;`,
        [rawActorId]
      );
      if (byIdRows.length > 0) {
        matchedUser = byIdRows[0];
      }
    }

    if (!matchedUser) {
      const lookupEmail = rawActorEmail || (rawActorId.includes('@') ? rawActorId.toLowerCase() : '');
      if (lookupEmail) {
        const byEmailRows = await runAuditSqlQuery(
          execAdapter,
          `SELECT id, email, name, role, tenant_id FROM users WHERE LOWER(TRIM(email)) = $1 LIMIT 1;`,
          [lookupEmail]
        );
        if (byEmailRows.length > 0) {
          matchedUser = byEmailRows[0];
        }
      }
    }

    if (!matchedUser) {
      const refLabel = rawActorId || rawActorEmail;
      throw Object.assign(
        new Error(`INVALID_AUDIT_ACTOR: Actor reference '${refLabel}' does not exist in users and cannot satisfy fk_audit_logs_user.`),
        { code: 'INVALID_AUDIT_ACTOR' }
      );
    }

    resolvedUserId = String(matchedUser.id);
    resolvedEmail = matchedUser.email ? String(matchedUser.email) : (rawActorEmail || null);
    resolvedUsername = String(matchedUser.name || resolvedEmail || resolvedUserId).slice(0, 255);
    resolvedRole = String(rawActorRole || matchedUser.role || 'User').slice(0, 50);
  }

  const auditId = input.id || generateAuditLogId();
  const detailsText =
    input.details === undefined || input.details === null
      ? null
      : typeof input.details === 'string'
        ? input.details
        : JSON.stringify(input.details);

  await runAuditSqlQuery(
    execAdapter,
    `INSERT INTO audit_logs (
       id, user_id, username, action, details,
       entity_type, entity_id, user_email, user_role, ip_address,
       tenant_id, created_at, timestamp
     ) VALUES (
       $1, $2, $3, $4, $5,
       $6, $7, $8, $9, $10,
       $11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
     );`,
    [
      auditId,
      resolvedUserId,
      resolvedUsername,
      input.action,
      detailsText,
      input.entityType,
      input.entityId,
      resolvedEmail,
      resolvedRole,
      input.ipAddress || null,
      tenantId
    ]
  );

  return {
    id: auditId,
    userId: resolvedUserId,
    username: resolvedUsername,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    userEmail: resolvedEmail,
    userRole: resolvedRole,
    tenantId
  };
}
