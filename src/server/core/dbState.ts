import { neon, Pool, neonConfig } from '@neondatabase/serverless';
import { isCloudflareEdgeRuntime } from '../core/environment';
import { 
  getDbPool as getFactoryPool, 
  resolvePooledConnectionString, 
  resolveDirectConnectionString,
  executePooledQuery,
  executePooledBatch
} from '../database/connectionFactory';

// Enable connection reuse, keepalive & pipelining on Neon serverless transport
try {
  neonConfig.pipelineConnect = 'password';
  neonConfig.coalesceWrites = true;
  neonConfig.fetchConnectionCache = true;
} catch (e) {}

// Shared database state references
let cachedDb: any = null;
let useNeon = false;
let neonSql: any = null;
let dbPool: Pool | null = null;
let memoryCachedDb: any = null;

export function getCachedDb() {
  return cachedDb;
}

export function setCachedDb(val: any) {
  cachedDb = val;
}

export function isUseNeon() {
  return useNeon;
}

export function setUseNeon(val: boolean) {
  useNeon = val;
}

export function getDbPool(connectionString?: string, secrets?: Record<string, any> | null): Pool | null {
  if (isCloudflareEdgeRuntime(secrets)) {
    return null;
  }
  if (!dbPool) {
    dbPool = getFactoryPool(connectionString, secrets);
  }
  return dbPool;
}

export function setDbPool(pool: Pool | null) {
  dbPool = pool;
}

export function getNeonSql() {
  const dbUrl = typeof process !== 'undefined' ? (process.env?.NEON_DATABASE_URL || process.env?.DATABASE_URL) : undefined;
  const isValidUrl = dbUrl && (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://'));
  if (!neonSql && isValidUrl && process.env.NODE_ENV !== 'test') {
    try {
      const pooledUrl = resolvePooledConnectionString(dbUrl);
      neonSql = neon(pooledUrl, { fetchOptions: { priority: 'high' } });
    } catch (err: any) {
      console.warn('[DBState] Lazy initialization of Neon client error:', err.message);
    }
  }
  return neonSql;
}

export function setNeonSql(val: any) {
  neonSql = val;
}

export function getMemoryCachedDb() {
  return memoryCachedDb;
}

export function setMemoryCachedDb(val: any) {
  memoryCachedDb = val;
}

export { 
  resolvePooledConnectionString, 
  resolveDirectConnectionString, 
  executePooledQuery, 
  executePooledBatch 
};

