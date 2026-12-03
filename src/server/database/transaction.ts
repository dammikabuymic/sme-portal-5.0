import { getDbPool, getNeonSql, isUseNeon } from '../kernel';
import { isCloudflareEdgeRuntime, isProductionEnvironment } from '../core/environment';
import {
  closeRequestScopedPool,
  createRequestScopedPool,
  resolvePoolConnectionString
} from './connectionFactory';

export interface DbTransactionClient {
  query: <T = any>(sqlText: string, params?: any[]) => Promise<{ rows: T[] }>;
  isTransactional: boolean;
}

export interface DatabaseTransactionOptions {
  secrets?: Record<string, any> | null;
  createPoolFn?: (connectionString: string) => any;
  poolOverride?: any;
}

function createTransactionUnavailableError(message: string): Error & { code: string; statusCode: number } {
  return Object.assign(new Error(message), {
    code: 'TRANSACTION_UNAVAILABLE',
    statusCode: 503
  });
}

async function executePoolTransaction<T>(
  pool: any,
  fn: (tx: DbTransactionClient) => Promise<T>,
  closePoolAfter: boolean
): Promise<T> {
  let client: any = null;
  let begun = false;
  let committed = false;
  let rollbackFailed = false;

  try {
    client = await pool.connect();
    await client.query('BEGIN');
    begun = true;

    const txClient: DbTransactionClient = {
      isTransactional: true,
      query: async <R = any>(sqlText: string, params: any[] = []): Promise<{ rows: R[] }> => {
        const res = await client.query(sqlText, params);
        return { rows: (res?.rows || []) as R[] };
      }
    };

    const result = await fn(txClient);
    await client.query('COMMIT');
    committed = true;
    return result;
  } catch (err) {
    if (client && begun && !committed) {
      try {
        await client.query('ROLLBACK');
      } catch {
        rollbackFailed = true;
      }
    }
    throw err;
  } finally {
    if (client && typeof client.release === 'function') {
      try {
        client.release(rollbackFailed);
      } catch {}
    }
    if (closePoolAfter) {
      await closeRequestScopedPool(pool);
    }
  }
}

/**
 * Executes an atomic PostgreSQL transaction via @neondatabase/serverless PoolClient (`BEGIN` / `COMMIT` / `ROLLBACK`).
 * - Cloudflare Workers / Pages Functions: creates and tears down a request-scoped Pool per transaction (never reuses module-global Pools).
 * - Production & Cloudflare Neon execution: fails closed BEFORE performing business writes if transactional Pool is unavailable; never falls back to stateless HTTP queries.
 * - Non-production Node.js local/test mode: permits non-transactional HTTP/in-memory shim when explicitly unpooled.
 */
export async function withDatabaseTransaction<T>(
  fn: (tx: DbTransactionClient) => Promise<T>,
  options?: DatabaseTransactionOptions
): Promise<T> {
  if (options?.poolOverride) {
    return await executePoolTransaction(options.poolOverride, fn, false);
  }

  const secrets = options?.secrets;
  const isProd = isProductionEnvironment(secrets);
  const isEdge = isCloudflareEdgeRuntime(secrets);
  const useNeon = isUseNeon();

  if (isEdge) {
    if (!useNeon && !isProd && !options?.createPoolFn) {
      const noopTx: DbTransactionClient = {
        isTransactional: false,
        query: async () => ({ rows: [] })
      };
      return await fn(noopTx);
    }

    const connStr = resolvePoolConnectionString(undefined, secrets);
    const requestPool = options?.createPoolFn
      ? options.createPoolFn(connStr)
      : createRequestScopedPool(secrets, connStr);

    if (!requestPool || typeof requestPool.connect !== 'function') {
      throw createTransactionUnavailableError(
        'TRANSACTION_UNAVAILABLE: Request-scoped Neon PostgreSQL transaction pool is unavailable in Cloudflare runtime; non-transactional fallback is disabled.'
      );
    }

    return await executePoolTransaction(requestPool, fn, true);
  }

  const pool = useNeon ? getDbPool(undefined, secrets) : null;
  if (pool) {
    return await executePoolTransaction(pool, fn, false);
  }

  if (isProd) {
    throw createTransactionUnavailableError(
      'TRANSACTION_UNAVAILABLE: FAIL_CLOSED: Authoritative Neon PostgreSQL transaction pool is unavailable in production; non-transactional HTTP fallback is prohibited.'
    );
  }

  // Non-production, non-Cloudflare HTTP / in-memory fallback strictly for local dev & unit tests
  const neonSql = useNeon ? getNeonSql() : null;
  if (neonSql && typeof neonSql.query === 'function') {
    const txClient: DbTransactionClient = {
      isTransactional: false,
      query: async <R = any>(sqlText: string, params: any[] = []): Promise<{ rows: R[] }> => {
        const res = await neonSql.query(sqlText, params);
        const rows = Array.isArray(res) ? res : (res?.rows || []);
        return { rows: rows as R[] };
      }
    };
    return await fn(txClient);
  }

  const noopTx: DbTransactionClient = {
    isTransactional: false,
    query: async () => ({ rows: [] })
  };
  return await fn(noopTx);
}
