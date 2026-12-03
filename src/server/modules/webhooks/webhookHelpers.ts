import { logSanitizedEvent, isUseNeon } from '../../kernel';
import { AuditLogRepository } from '../../database/repositories/auditLogRepository';

export const WEBHOOK_LEASE_TTL_MS = 120_000;

export type WebhookTestStage =
  | 'AFTER_CLAIM'
  | 'BEFORE_PAYMENT_UPDATE'
  | 'BEFORE_ORDER_UPDATE'
  | 'BEFORE_INVENTORY_MUTATION'
  | 'BEFORE_WEBHOOK_COMPLETE';

export interface WebhookTestContext {
  stage: WebhookTestStage;
  idempotencyKey: string;
  attemptVersion: number;
  orderId: string;
  providerId: string;
}

type WebhookTestHook = (ctx: WebhookTestContext) => Promise<void> | void;
let activeWebhookTestHook: WebhookTestHook | null = null;

export function setWebhookTestHook(hook: WebhookTestHook | null): void {
  if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test') {
    activeWebhookTestHook = hook;
  }
}

export function clearWebhookTestHook(): void {
  activeWebhookTestHook = null;
}

export async function triggerWebhookTestHook(
  stage: WebhookTestStage,
  ctx: Omit<WebhookTestContext, 'stage'>
): Promise<void> {
  if (typeof process === 'undefined' || process.env?.NODE_ENV !== 'test' || !activeWebhookTestHook) {
    return;
  }
  await activeWebhookTestHook({ stage, ...ctx });
}

export class PermanentWebhookRejectionError extends Error {
  code: string;
  httpStatus: 400 | 403 | 404 | 409;
  detail: string;
  tenantId?: string;
  orderId?: string;

  constructor(
    code: string,
    httpStatus: 400 | 403 | 404 | 409,
    message: string,
    detail?: string,
    extra?: { tenantId?: string; orderId?: string }
  ) {
    super(message);
    this.name = 'PermanentWebhookRejectionError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.detail = detail || `${code}: ${message}`;
    this.tenantId = extra?.tenantId;
    this.orderId = extra?.orderId;
  }
}

export class StaleWebhookWorkerError extends Error {
  code = 'FENCING_TOKEN_SUPERSEDED';
  httpStatus = 409 as const;

  constructor(message: string) {
    super(message);
    this.name = 'StaleWebhookWorkerError';
  }
}

export class TransientWebhookError extends Error {
  code: string;
  httpStatus: 500 | 503;

  constructor(code: string, httpStatus: 500 | 503, message: string) {
    super(message);
    this.name = 'TransientWebhookError';
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export const IDEMPOTENCY_STORE = new Map<
  string,
  { status: 'processing' | 'completed' | 'failed' | 'retry_pending'; result?: any; createdAt: number }
>();
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function evictExpiredIdempotencyKeys() {
  const now = Date.now();
  if (IDEMPOTENCY_STORE.size > 200) {
    for (const [key, value] of IDEMPOTENCY_STORE.entries()) {
      if (now - value.createdAt > IDEMPOTENCY_TTL_MS) {
        IDEMPOTENCY_STORE.delete(key);
      }
    }
  }
}

export function getIdempotencyRecord(key: string) {
  evictExpiredIdempotencyKeys();
  const entry = IDEMPOTENCY_STORE.get(key);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > IDEMPOTENCY_TTL_MS) {
    IDEMPOTENCY_STORE.delete(key);
    return null;
  }
  return entry;
}

export function setIdempotencyRecord(
  key: string,
  status: 'processing' | 'completed' | 'failed' | 'retry_pending',
  result?: any
) {
  evictExpiredIdempotencyKeys();
  if (IDEMPOTENCY_STORE.size > 500) {
    const firstKey = IDEMPOTENCY_STORE.keys().next().value;
    if (firstKey) IDEMPOTENCY_STORE.delete(firstKey);
  }
  IDEMPOTENCY_STORE.set(key, { status, result, createdAt: Date.now() });
}

export function clearIdempotencyRecord(key: string) {
  IDEMPOTENCY_STORE.delete(key);
}

export function resolveDeterministicWebhookKey(providerId: string, headerKey: string, payload: any): string {
  if (headerKey && headerKey.trim()) {
    return headerKey.trim();
  }
  if (payload?.event_id) {
    return String(payload.event_id).trim();
  }
  if (payload?.payment_id) {
    return `${providerId}:${String(payload.payment_id).trim()}`;
  }
  if (payload?.transaction_id || payload?.txn_id || payload?.paymentId || payload?.koko_txn_id) {
    const txn = payload.transaction_id || payload.txn_id || payload.paymentId || payload.koko_txn_id;
    return `${providerId}:${String(txn).trim()}`;
  }
  if (payload?.md5sig) {
    return `${providerId}:${String(payload.md5sig).trim()}`;
  }
  const orderId = payload?.order_id || payload?.orderId || payload?.merchantRef;
  const status = payload?.status_code || payload?.statusCode || payload?.status || '';
  const amount = payload?.payhere_amount || payload?.amount || '';
  if (orderId) {
    return `evt:${providerId}:${orderId}:${status}:${amount}`;
  }
  try {
    const keys = Object.keys(payload || {}).sort();
    let str = providerId;
    for (const k of keys) {
      str += `|${k}:${payload[k]}`;
    }
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return `evt:${providerId}:hash:${Math.abs(hash)}`;
  } catch {
    return `evt:${providerId}:canonical`;
  }
}

export function resolveRejectionMetadata(failureReason?: string | null, storedResult?: any): {
  statusCode: 400 | 403 | 404 | 409;
  code: string;
  message: string;
} {
  if (storedResult && typeof storedResult.statusCode === 'number' && storedResult.code) {
    return {
      statusCode: storedResult.statusCode,
      code: storedResult.code,
      message: storedResult.message || storedResult.reason || 'Webhook event was previously rejected.'
    };
  }
  const raw = String(failureReason || '');
  const colonIdx = raw.indexOf(':');
  const code = colonIdx > 0 ? raw.slice(0, colonIdx).trim() : 'WEBHOOK_REJECTED';
  const detail = colonIdx > 0 ? raw.slice(colonIdx + 1).trim() : (raw || 'Webhook event was previously rejected.');

  if (code === 'ORDER_NOT_FOUND') {
    return { statusCode: 404, code, message: detail };
  }
  if (code === 'STORE_SETUP_REQUIRED' || code === 'INVALID_TENANT' || code === 'TENANT_MISMATCH') {
    return { statusCode: 403, code, message: detail };
  }
  if (code === 'STATE_TRANSITION_BLOCKED') {
    return { statusCode: 409, code, message: detail };
  }
  return { statusCode: 400, code, message: detail };
}

export async function recordWebhookRejection(params: {
  sql: any;
  isProd: boolean;
  providerId: string;
  eventType: string;
  effectiveIdempotencyKey: string;
  claimedAttemptVersion: number;
  reqId: string;
  orderId: string;
  tenantId?: string;
  code: string;
  message: string;
  detail: string;
  httpStatus: 400 | 403 | 404 | 409;
}) {
  const {
    sql,
    isProd,
    providerId,
    eventType,
    effectiveIdempotencyKey,
    claimedAttemptVersion,
    reqId,
    orderId,
    tenantId,
    code,
    message,
    detail,
    httpStatus
  } = params;

  setIdempotencyRecord(effectiveIdempotencyKey, 'failed', {
    code,
    reason: detail,
    message,
    statusCode: httpStatus,
    orderId,
    tenantId
  });

  if (isUseNeon() && sql) {
    try {
      await sql`
        UPDATE webhook_events
        SET status = 'failed',
            failure_reason = ${detail},
            failure_classification = 'PERMANENT_REJECTED',
            lease_expires_at = NULL,
            updated_at = CURRENT_TIMESTAMP
        WHERE idempotency_key = ${effectiveIdempotencyKey}
          AND COALESCE(attempt_version, 1) = ${claimedAttemptVersion}
          AND status = 'processing';
      `;
    } catch (dbErr: any) {
      if (isProd) {
        console.error('[Webhooks] Failed to persist webhook_events rejection in PostgreSQL:', dbErr.message);
      }
    }
  }

  try {
    await AuditLogRepository.createAuditLog({
      username: `webhook:${providerId}`,
      action: 'WEBHOOK_REJECTED',
      details: detail,
      entityType: 'order',
      entityId: orderId,
      tenantId: tenantId || 'TNT-DEF-001'
    });
  } catch {}

  logSanitizedEvent('warn', 'webhook_rejected', detail, {
    provider: providerId,
    eventType,
    idempotencyKey: effectiveIdempotencyKey,
    orderId,
    tenantId,
    code,
    reqId
  });
}

export async function recordTransientWebhookFailure(params: {
  sql: any;
  isProd: boolean;
  providerId: string;
  eventType: string;
  effectiveIdempotencyKey: string;
  claimedAttemptVersion: number;
  reqId: string;
  orderId: string;
  code: string;
  detail: string;
}) {
  const {
    sql,
    isProd,
    providerId,
    eventType,
    effectiveIdempotencyKey,
    claimedAttemptVersion,
    reqId,
    orderId,
    code,
    detail
  } = params;

  setIdempotencyRecord(effectiveIdempotencyKey, 'retry_pending', {
    code,
    reason: detail,
    orderId
  });

  if (isUseNeon() && sql) {
    try {
      await sql`
        UPDATE webhook_events
        SET status = 'retry_pending',
            failure_reason = ${detail},
            failure_classification = 'TRANSIENT_FAILED',
            lease_expires_at = NULL,
            retry_count = COALESCE(retry_count, 0) + 1,
            updated_at = CURRENT_TIMESTAMP
        WHERE idempotency_key = ${effectiveIdempotencyKey}
          AND COALESCE(attempt_version, 1) = ${claimedAttemptVersion}
          AND status = 'processing';
      `;
    } catch (dbErr: any) {
      if (isProd) {
        console.error('[Webhooks] Failed to persist transient webhook failure in PostgreSQL:', dbErr.message);
      }
    }
  }

  logSanitizedEvent('warn', 'webhook_transient_failure', detail, {
    provider: providerId,
    eventType,
    idempotencyKey: effectiveIdempotencyKey,
    orderId,
    code,
    reqId
  });
}
