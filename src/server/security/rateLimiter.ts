import { MiddlewareHandler } from 'hono';
import { getNeonSql, isUseNeon } from '../kernel';
import { isProductionEnvironment } from '../core/environment';
import { generateDeterministicSystemId, ID_PREFIX, resolveCanonicalTenantId } from '../../utils/idGenerator';

/**
 * High-Performance In-Memory Sliding-Window Rate Limiter & Idempotency Store
 * Zero external paid dependencies: 100% free, self-contained, and edge/node compatible.
 */

interface RateBucket {
  tokens: number[];
  lastAccess: number;
}

const memoryRateLimitMap = new Map<string, RateBucket>();
const memoryIdempotencyMap = new Map<string, { status: string; payload?: any; expiresAt: number }>();

let rateLimitTableEnsured = false;

// Periodic garbage collection to maintain minimal memory footprint (< 1MB)
const GC_INTERVAL_MS = 60 * 1000;
let lastGcTime = Date.now();

function runGarbageCollection() {
  const now = Date.now();
  if (now - lastGcTime < GC_INTERVAL_MS) return;
  lastGcTime = now;

  // Clean rate limit map
  for (const [key, bucket] of memoryRateLimitMap.entries()) {
    if (now - bucket.lastAccess > 120 * 1000) {
      memoryRateLimitMap.delete(key);
    }
  }

  // Clean idempotency map
  for (const [key, record] of memoryIdempotencyMap.entries()) {
    if (record.expiresAt <= now) {
      memoryIdempotencyMap.delete(key);
    }
  }
}

/**
 * Evaluates whether a request exceeds sliding window rate limit
 */
export function checkRateLimit(
  identifier: string,
  limit: number = 60,
  windowSeconds: number = 60
): { allowed: boolean; remaining: number; resetSeconds: number } {
  runGarbageCollection();
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const cutoff = now - windowMs;

  let bucket = memoryRateLimitMap.get(identifier);
  if (!bucket) {
    bucket = { tokens: [], lastAccess: now };
    memoryRateLimitMap.set(identifier, bucket);
  }

  bucket.lastAccess = now;
  // Prune tokens outside current window
  bucket.tokens = bucket.tokens.filter(t => t > cutoff);

  if (bucket.tokens.length >= limit) {
    const oldestToken = bucket.tokens[0] || now;
    const resetSeconds = Math.max(1, Math.ceil((oldestToken + windowMs - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      resetSeconds
    };
  }

  bucket.tokens.push(now);
  const remaining = Math.max(0, limit - bucket.tokens.length);
  return {
    allowed: true,
    remaining,
    resetSeconds: windowSeconds
  };
}

/**
 * Evaluates rate limit against distributed relational storage (when available) with in-memory fast tier.
 * Safe failure: If Neon database is temporarily unreachable, gracefully falls back to local in-memory sliding window.
 */
export async function checkDistributedRateLimit(
  key: string,
  limit: number = 60,
  windowSeconds: number = 60
): Promise<{ allowed: boolean; remaining: number; resetSeconds: number }> {
  // Always evaluate local sliding window first as fastest tier
  const memResult = checkRateLimit(key, limit, windowSeconds);
  if (!memResult.allowed) {
    return memResult;
  }

  // If Neon PostgreSQL is active, enforce shared distributed sliding window
  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    try {
      const now = Date.now();
      const windowMs = windowSeconds * 1000;
      const expiresAtIso = new Date(now + windowMs).toISOString();

      // Ensure rate_limit_counters table exists once per runtime lifecycle
      if (!rateLimitTableEnsured) {
        await neonSql`
          CREATE TABLE IF NOT EXISTS rate_limit_counters (
            id VARCHAR(100) PRIMARY KEY,
            key VARCHAR(255) NOT NULL UNIQUE,
            tokens INT NOT NULL DEFAULT 1,
            last_refill TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            expires_at TIMESTAMPTZ NOT NULL
          );
        `;
        rateLimitTableEnsured = true;
      }

      const rateLimitUid = generateDeterministicSystemId(ID_PREFIX.RATE_LIMIT, key);
      const rows = await neonSql`
        INSERT INTO rate_limit_counters (id, key, tokens, expires_at)
        VALUES (${rateLimitUid}, ${key}, 1, ${expiresAtIso})
        ON CONFLICT (key) DO UPDATE SET
          id = COALESCE(rate_limit_counters.id, EXCLUDED.id),
          tokens = CASE
            WHEN rate_limit_counters.expires_at < CURRENT_TIMESTAMP THEN 1
            ELSE rate_limit_counters.tokens + 1
          END,
          expires_at = CASE
            WHEN rate_limit_counters.expires_at < CURRENT_TIMESTAMP THEN ${expiresAtIso}
            ELSE rate_limit_counters.expires_at
          END
        RETURNING tokens, (expires_at > CURRENT_TIMESTAMP) as is_active, EXTRACT(EPOCH FROM (expires_at - CURRENT_TIMESTAMP))::int as remaining_ttl;
      `;

      if (rows && rows.length > 0) {
        const currentTokens = Number(rows[0].tokens);
        const remainingTtl = Math.max(1, Number(rows[0].remaining_ttl || windowSeconds));

        if (currentTokens > limit) {
          return {
            allowed: false,
            remaining: 0,
            resetSeconds: remainingTtl
          };
        }
        return {
          allowed: true,
          remaining: Math.max(0, limit - currentTokens),
          resetSeconds: remainingTtl
        };
      }
    } catch (dbErr: any) {
      console.warn('[RateLimiter] Distributed rate limit check failed, falling back to local memory bucket:', dbErr.message);
      // Graceful local fallback (safe failure)
      return memResult;
    }
  }

  return memResult;
}

/**
 * Clears rate limit counters (memory and Neon DB) for a specific key,
 * used when an account is unlocked or overwritten with authoritative environment secrets.
 */
export async function clearDistributedRateLimit(key: string): Promise<void> {
  if (!key) return;
  memoryRateLimitMap.delete(key);

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    try {
      await neonSql`
        DELETE FROM rate_limit_counters
        WHERE key = ${key};
      `;
    } catch {
      // Ignore if table does not exist yet
    }
  }
}

/**
 * Hono Middleware for sliding window rate limiting
 */
export function rateLimit(options: {
  limit?: number;
  windowSeconds?: number;
  keyPrefix?: string;
  keyGenerator?: (c: any) => string;
} = {}): MiddlewareHandler {
  const limit = options.limit ?? 60;
  const windowSeconds = options.windowSeconds ?? 60;
  const prefix = options.keyPrefix ?? 'rl';

  return async (c, next) => {
    let key: string;
    if (options.keyGenerator) {
      key = options.keyGenerator(c);
    } else {
      const clientIp = 
        c.req.header('cf-connecting-ip') ||
        c.req.header('x-real-ip') ||
        c.req.header('x-forwarded-for')?.split(',')[0].trim() ||
        'anonymous';
      key = `${prefix}:${clientIp}`;
    }

    const result = await checkDistributedRateLimit(key, limit, windowSeconds);

    c.header('X-RateLimit-Limit', limit.toString());
    c.header('X-RateLimit-Remaining', result.remaining.toString());
    c.header('X-RateLimit-Reset', result.resetSeconds.toString());

    if (!result.allowed) {
      c.header('Retry-After', result.resetSeconds.toString());
      return c.json({
        success: false,
        error: 'RATE_LIMIT_EXCEEDED',
        message: `Too many requests. Please wait ${result.resetSeconds} second(s) before retrying.`,
        retryAfter: result.resetSeconds
      }, 429);
    }

    return await next();
  };
}

/**
 * Idempotency registry for atomic transactions (e.g. checkouts, webhooks)
 */
export async function claimIdempotencyKey(
  key: string,
  tenantId: string = 'default-tenant',
  ttlSeconds: number = 300
): Promise<{ isDuplicate: boolean; status?: string; responsePayload?: any }> {
  const now = Date.now();
  const expiresAtMs = now + ttlSeconds * 1000;

  // 1. Check in-memory fast registry
  const memRecord = memoryIdempotencyMap.get(key);
  if (memRecord && memRecord.expiresAt > now) {
    return {
      isDuplicate: true,
      status: memRecord.status,
      responsePayload: memRecord.payload
    };
  }

  // 2. Check relational Neon database if active
  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    try {
      const expiresAtIso = new Date(expiresAtMs).toISOString();
      const idempotencyUid = generateDeterministicSystemId(ID_PREFIX.IDEMPOTENCY, key);
      const canonicalTenantId = resolveCanonicalTenantId(tenantId);
      // Try to atomically insert or detect conflict
      const rows = await neonSql`
        INSERT INTO idempotency_keys (id, key, tenant_id, status, expires_at)
        VALUES (${idempotencyUid}, ${key}, ${canonicalTenantId}, 'PROCESSING', ${expiresAtIso})
        ON CONFLICT (key) DO UPDATE SET
          id = COALESCE(idempotency_keys.id, EXCLUDED.id),
          status = CASE 
            WHEN idempotency_keys.expires_at < CURRENT_TIMESTAMP THEN 'PROCESSING' 
            ELSE idempotency_keys.status 
          END,
          expires_at = CASE
            WHEN idempotency_keys.expires_at < CURRENT_TIMESTAMP THEN ${expiresAtIso}
            ELSE idempotency_keys.expires_at
          END
        RETURNING key, status, response_payload, (expires_at > CURRENT_TIMESTAMP) as is_active, (xmax = 0) as is_inserted;
      `;

      if (rows && rows.length > 0) {
        const row = rows[0];
        // If row already existed and is not expired, it is a duplicate!
        if (!row.is_inserted && row.is_active) {
          return {
            isDuplicate: true,
            status: row.status,
            responsePayload: row.response_payload
          };
        }
      }
    } catch (dbErr: any) {
      if (isProductionEnvironment()) {
        throw new Error('FAIL_CLOSED: Authoritative idempotency key reservation failed in production: ' + (dbErr?.message || dbErr));
      }
      // Safe fallback to in-memory store for development
    }
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative database is unavailable for idempotency key reservation in production.');
  }

  // Record in memory store
  memoryIdempotencyMap.set(key, {
    status: 'PROCESSING',
    expiresAt: expiresAtMs
  });

  return { isDuplicate: false };
}

/**
 * Finalizes idempotency key with completed response payload
 */
export async function completeIdempotencyKey(
  key: string,
  responsePayload: any,
  ttlSeconds: number = 3600
): Promise<void> {
  const now = Date.now();
  const expiresAtMs = now + ttlSeconds * 1000;

  memoryIdempotencyMap.set(key, {
    status: 'COMPLETED',
    payload: responsePayload,
    expiresAt: expiresAtMs
  });

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    try {
      const expiresAtIso = new Date(expiresAtMs).toISOString();
      await neonSql`
        UPDATE idempotency_keys
        SET status = 'COMPLETED',
            response_payload = ${JSON.stringify(responsePayload)},
            expires_at = ${expiresAtIso}
        WHERE key = ${key};
      `;
    } catch (e: any) {
      if (isProductionEnvironment()) {
        console.error('[Idempotency] Failed to mark key as completed in PostgreSQL:', e.message);
      }
    }
  }
}
