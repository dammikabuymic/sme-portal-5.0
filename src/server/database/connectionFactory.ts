import { neon, Pool, neonConfig } from '@neondatabase/serverless';
import { maskDatabaseConnectionString, isCloudflareEdgeRuntime } from '../core/environment';

export interface DatabaseConnectionMetadata {
  host: string;
  port: string;
  database: string;
  user: string;
  maskedUrl: string;
  provider: 'NEON' | 'POSTGRESQL' | 'LOCAL';
}

export interface ConnectionHealthResult {
  reachable: boolean;
  latencyMs: number;
  serverVersion?: string;
  databaseName?: string;
  poolMetrics?: {
    totalCount: number;
    idleCount: number;
    waitingCount: number;
  };
  error?: string;
}

// Global persistent pool instance
let sharedPool: Pool | null = null;
let sharedPoolUrl: string | null = null;

// Enable connection reuse, keepalive, HTTP fetch pooling, and pipelining on Neon serverless transport
try {
  neonConfig.pipelineConnect = 'password';
  neonConfig.coalesceWrites = true;
  neonConfig.fetchConnectionCache = true;
  neonConfig.poolQueryViaFetch = true;
} catch (e) {}

/**
 * Normalizes and converts a database connection string to a high-capacity
 * pooled PgBouncer endpoint if connecting to Neon Serverless PostgreSQL.
 *
 * For Neon databases (ending with .neon.tech), it ensures:
 * 1. The pooled endpoint (-pooler) is used, allowing up to 10,000 connections
 *    without exhausting the Postgres backend process limit on the Free tier.
 * 2. sslmode=require is applied if not already present.
 *
 * For localhost, SQLite, or non-Neon standard Postgres, returns the URL intact.
 */
export function resolvePooledConnectionString(rawUrl?: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();

    // Check if host is on neon.tech and needs pooler subdomain
    if (host.includes('neon.tech') && !host.includes('-pooler')) {
      const parts = parsed.hostname.split('.');
      if (parts[0] && !parts[0].endsWith('-pooler')) {
        parts[0] = `${parts[0]}-pooler`;
        parsed.hostname = parts.join('.');
      }
    }

    if (host.includes('neon.tech') && !parsed.searchParams.has('sslmode')) {
      parsed.searchParams.set('sslmode', 'require');
    }

    return parsed.toString();
  } catch {
    return trimmed;
  }
}

/**
 * Strips -pooler from a Neon connection string for direct engine access
 * (used when direct unpooled connections are explicitly required, e.g., advisory locks).
 */
export function resolveDirectConnectionString(rawUrl?: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();

    if (host.includes('neon.tech') && host.includes('-pooler')) {
      const parts = parsed.hostname.split('.');
      if (parts[0] && parts[0].endsWith('-pooler')) {
        parts[0] = parts[0].replace(/-pooler$/, '');
        parsed.hostname = parts.join('.');
      }
    }

    return parsed.toString();
  } catch {
    return trimmed;
  }
}

/**
 * Resolves a pooled PostgreSQL connection string from explicit override, request secrets, or process.env.
 */
export function resolvePoolConnectionString(
  connectionString?: string,
  secrets?: Record<string, any> | null
): string {
  const edge = secrets && typeof secrets === 'object' ? secrets : undefined;
  const rawUrl =
    connectionString ||
    edge?.NEON_DATABASE_URL ||
    edge?.DATABASE_URL ||
    (typeof process !== 'undefined' ? (process.env?.NEON_DATABASE_URL || process.env?.DATABASE_URL) : undefined);

  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return '';
  if (!trimmed.startsWith('postgres://') && !trimmed.startsWith('postgresql://')) return '';
  return resolvePooledConnectionString(trimmed);
}

/**
 * Creates a fresh, non-cached, request-scoped Neon Pool (`max: 1`) intended for single-request
 * ACID transactions inside Cloudflare Workers / Pages Functions.
 * Callers MUST close this pool via `closeRequestScopedPool(pool)` inside `finally`.
 */
export function createRequestScopedPool(
  secrets?: Record<string, any> | null,
  connectionString?: string
): Pool | null {
  const url = resolvePoolConnectionString(connectionString, secrets);
  if (!url) return null;

  try {
    const reqPool = new Pool({
      connectionString: url,
      max: 1,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 5000,
      allowExitOnIdle: true
    });
    reqPool.on('error', (err: any) => {
      console.warn('[Neon Request Pool] Background client warning:', err?.message || err);
    });
    return reqPool;
  } catch (err: any) {
    console.error('[Neon Request Pool] Failed to initialize request-scoped pool:', err?.message || err);
    return null;
  }
}

/**
 * Safely closes a request-scoped Pool and drains any WebSocket connection before request completion.
 */
export async function closeRequestScopedPool(pool: Pool | null | undefined): Promise<void> {
  if (!pool || typeof (pool as any).end !== 'function') return;
  try {
    await (pool as any).end();
  } catch (err: any) {
    console.warn('[Neon Request Pool] Cleanup warning:', err?.message || err);
  }
}

/**
 * Retrieves or creates a shared connection pool in Node.js runtimes.
 * In Cloudflare Workers / Pages Functions, module-global WebSocket Pool reuse across requests
 * is forbidden by isolate I/O lifetime rules, so this returns null and callers must use
 * `createRequestScopedPool` inside `withDatabaseTransaction` or HTTP `neonSql`.
 */
export function getDbPool(
  connectionString?: string,
  secrets?: Record<string, any> | null
): Pool | null {
  if (isCloudflareEdgeRuntime(secrets)) {
    return null;
  }

  const url = resolvePoolConnectionString(connectionString, secrets);
  if (!url) return null;

  if (sharedPool && sharedPoolUrl === url) {
    return sharedPool;
  }

  try {
    // Calibrated configuration optimal for Node.js & Neon Free tiers:
    // - max: 10 connections (prevents saturating Neon free tier compute)
    // - idleTimeoutMillis: 10000 (10s idle release allows Neon free tier compute to scale-to-zero when quiet)
    // - connectionTimeoutMillis: 5000 (fast fail on connection stall)
    // - allowExitOnIdle: true (prevents open sockets from blocking process termination)
    sharedPool = new Pool({
      connectionString: url,
      max: 10,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
      allowExitOnIdle: true
    });

    sharedPoolUrl = url;

    sharedPool.on('error', (err: any) => {
      console.warn('[Neon Connection Pool] Idle client background warning:', err?.message || err);
    });

    return sharedPool;
  } catch (err: any) {
    console.error('[Neon Connection Pool] Failed to initialize connection pool:', err.message);
    return null;
  }
}

/**
 * Returns real-time connection pool saturation metrics (Node.js shared pool only)
 */
export function getPoolMetrics(): { totalCount: number; idleCount: number; waitingCount: number } | null {
  if (isCloudflareEdgeRuntime() || !sharedPool) return null;
  return {
    totalCount: (sharedPool as any).totalCount ?? 0,
    idleCount: (sharedPool as any).idleCount ?? 0,
    waitingCount: (sharedPool as any).waitingCount ?? 0
  };
}

/**
 * Gracefully terminates the Node.js shared connection pool
 */
export async function closeDbPool(): Promise<void> {
  if (sharedPool) {
    try {
      await sharedPool.end();
    } catch (e) {}
    sharedPool = null;
    sharedPoolUrl = null;
  }
}

/**
 * Extracts connection details without leaking passwords
 */
export function extractDatabaseMetadata(url?: string): DatabaseConnectionMetadata {
  if (!url) {
    return {
      host: 'localhost',
      port: '5432',
      database: 'local_memory',
      user: 'anonymous',
      maskedUrl: 'none',
      provider: 'LOCAL'
    };
  }

  try {
    const parsed = new URL(url);
    const isNeon = parsed.hostname.includes('neon.tech');
    return {
      host: parsed.hostname,
      port: parsed.port || '5432',
      database: parsed.pathname.replace(/^\//, '') || 'postgres',
      user: parsed.username || 'postgres',
      maskedUrl: maskDatabaseConnectionString(url),
      provider: isNeon ? 'NEON' : 'POSTGRESQL'
    };
  } catch {
    return {
      host: 'unknown-host',
      port: '5432',
      database: 'unknown-db',
      user: 'unknown-user',
      maskedUrl: maskDatabaseConnectionString(url),
      provider: 'POSTGRESQL'
    };
  }
}

/**
 * Creates an abstract PostgreSQL tagged template query client
 */
export function createPostgresClient(connectionString: string): any {
  if (!connectionString) {
    throw new Error('Connection string is required to instantiate PostgreSQL client.');
  }

  // Validate scheme
  if (!connectionString.startsWith('postgres://') && !connectionString.startsWith('postgresql://')) {
    throw new Error('Invalid database scheme. Must start with postgres:// or postgresql://');
  }

  // @neondatabase/serverless works with standard PostgreSQL over pooled HTTP/WebSocket connection
  const pooledUrl = resolvePooledConnectionString(connectionString);
  return neon(pooledUrl, { fetchOptions: { priority: 'high' } });
}

/**
 * Executes a lightweight pre-flight ping query
 */
export async function testDatabaseConnection(sql: any): Promise<ConnectionHealthResult> {
  const start = Date.now();
  try {
    const result = await sql`SELECT 1 as connected, current_database() as db_name, version() as pg_version;`;
    const latencyMs = Date.now() - start;

    if (result && result.length > 0) {
      return {
        reachable: true,
        latencyMs,
        serverVersion: result[0].pg_version,
        databaseName: result[0].db_name,
        poolMetrics: getPoolMetrics() || undefined
      };
    }
    return {
      reachable: true,
      latencyMs,
      poolMetrics: getPoolMetrics() || undefined
    };
  } catch (err: any) {
    return {
      reachable: false,
      latencyMs: Date.now() - start,
      error: err.message
    };
  }
}

/**
 * Retrieves installed PostgreSQL extensions
 */
export async function getInstalledExtensions(sql: any): Promise<string[]> {
  try {
    const rows = await sql`SELECT extname FROM pg_extension;`;
    return rows.map((r: any) => String(r.extname));
  } catch {
    return [];
  }
}

/**
 * Executes a parameterized SQL query using the active connection pool (with HTTP fetch fallback).
 * Automatically checks out / uses pooled transport without leaking sockets.
 */
export async function executePooledQuery<R = any>(
  queryText: string,
  params: any[] = [],
  neonSqlFallback?: any
): Promise<R[]> {
  if (!isCloudflareEdgeRuntime()) {
    const pool = getDbPool();
    if (pool) {
      // When neonConfig.poolQueryViaFetch is enabled, pool.query() uses low-latency HTTP fetch
      // without opening a persistent WebSocket socket for single queries.
      const res = await pool.query(queryText, params);
      return (res?.rows || []) as R[];
    }
  }
  if (neonSqlFallback && typeof neonSqlFallback.query === 'function') {
    const res = await neonSqlFallback.query(queryText, params);
    return (Array.isArray(res) ? res : (res?.rows || [])) as R[];
  }
  return [];
}

/**
 * Executes a batch of read/write queries efficiently within a single HTTP subrequest round-trip.
 * Uses neonSql.transaction((txn) => buildQueries(txn)) on Neon Serverless (1 Cloudflare subrequest
 * instead of N), and falls back cleanly to Promise.all on mocks or non-batch transports.
 */
export async function executePooledBatch<R = any>(
  buildQueries: (sqlClient: any) => Promise<any>[],
  neonSqlClient?: any
): Promise<R[]> {
  if (!neonSqlClient) {
    return [];
  }
  if (typeof neonSqlClient.transaction === 'function') {
    try {
      return (await neonSqlClient.transaction((txn: any) => buildQueries(txn))) as R[];
    } catch {
      // Fallback to parallel execution if mock or non-transactional query fails inside batch
    }
  }
  return (await Promise.all(buildQueries(neonSqlClient))) as R[];
}


