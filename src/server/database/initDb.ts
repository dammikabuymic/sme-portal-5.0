import { neon } from '@neondatabase/serverless';
import { INITIAL_DATABASE } from '../../data';
import {
  runMigrations,
  getExecutedMigrations,
  compareSchemaVersions,
  REQUIRED_SCHEMA_VERSION
} from './migrations';
import {
  getCachedDb,
  setCachedDb,
  isUseNeon,
  setUseNeon,
  setNeonSql,
  getDbPool,
  readDatabaseFile,
  writeDatabaseFile,
  validateAndCleanDatabase,
  resolvePooledConnectionString
} from '../kernel';
import { refreshCacheFromRelational, getLastRelationalSyncError } from './relationalSync';
import { fillMissingSeedArrays } from './seedInitializer';
import { isProductionEnvironment, isCloudflareEdgeRuntime } from '../core/environment';
import { createRequestSecrets } from '../core/secrets';
import { syncEnvCredentialOverrides } from '../services/iam/iamEnvOverride';

export { refreshCacheFromRelational };

export type InitInvocationSource = 'startup' | 'http_request' | 'cli' | 'test';

export interface InitDatabaseOptions {
  invocationSource?: InitInvocationSource;
  /** Allows test injection of migration/runner hooks without mutating global module imports */
  runMigrationsFn?: typeof runMigrations;
  /** Allows test injection of a custom SQL client factory without real network calls */
  createNeonSqlFn?: (pooledUrl: string) => any;
}

export interface StartupMigrationGateResult {
  allowed: boolean;
  reason: string;
}

let runtimeSchemaStatus: {
  checked: boolean;
  compatible: boolean;
  recordedVersion: string;
  requiredVersion: string;
  pendingVersions: string[];
} = {
  checked: false,
  compatible: true,
  recordedVersion: REQUIRED_SCHEMA_VERSION,
  requiredVersion: REQUIRED_SCHEMA_VERSION,
  pendingVersions: []
};

export function getRuntimeSchemaStatus() {
  return { ...runtimeSchemaStatus };
}

let lastDbInitError: string | null = null;

export function sanitizeDbErrorMessage(raw: unknown): string {
  const str = String(raw || '').trim();
  if (!str) return 'Database initialization failed';
  return str.replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, 'postgresql://***@***');
}

export function getLastDbInitError(): string | null {
  return lastDbInitError;
}

export function setLastDbInitError(err: string | null): void {
  lastDbInitError = err ? sanitizeDbErrorMessage(err) : null;
}

export function resetRuntimeSchemaStatus(): void {
  runtimeSchemaStatus = {
    checked: false,
    compatible: true,
    recordedVersion: REQUIRED_SCHEMA_VERSION,
    requiredVersion: REQUIRED_SCHEMA_VERSION,
    pendingVersions: []
  };
}

/**
 * Explicit Startup Migration Gate:
 * - Default application runtime behaviour is migration-disabled (`ALLOW_STARTUP_MIGRATIONS` != 'true').
 * - Cloudflare Pages / Edge workers and HTTP request paths MUST NEVER trigger schema migrations.
 * - Schema migrations run via the approved CLI (`npm run db:migrate`) or when explicitly gated on non-edge startup.
 */
export function evaluateStartupMigrationGate(
  secrets: Record<string, string | undefined>,
  options: InitDatabaseOptions = {}
): StartupMigrationGateResult {
  const invocationSource: InitInvocationSource = options.invocationSource || 'http_request';
  const isEdgeWorker = Boolean(
    secrets.CF_PAGES === '1' ||
    (typeof process !== 'undefined' && (process.env?.CF_PAGES === '1' || process.release?.name === 'cloudflare')) ||
    typeof (globalThis as any).EdgeRuntime !== 'undefined'
  );

  if (isEdgeWorker) {
    return {
      allowed: false,
      reason: 'EDGE_WORKER_AUTO_MIGRATION_DISABLED'
    };
  }

  if (invocationSource === 'http_request') {
    return {
      allowed: false,
      reason: 'HTTP_REQUEST_AUTO_MIGRATION_DISABLED'
    };
  }

  if (String(secrets.ALLOW_STARTUP_MIGRATIONS || '').trim().toLowerCase() !== 'true') {
    return {
      allowed: false,
      reason: 'STARTUP_MIGRATIONS_DISABLED_BY_DEFAULT'
    };
  }

  return {
    allowed: true,
    reason: 'EXPLICIT_ALLOW_STARTUP_MIGRATIONS_ENABLED'
  };
}

function isMissingSchemaTableError(err: any): boolean {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return code === '42P01' || msg.includes('does not exist') || msg.includes('no such table');
}

export async function initDatabase(contextEnv?: any, options: InitDatabaseOptions = {}) {
  lastDbInitError = null;
  const secrets = createRequestSecrets(contextEnv);
  const isProd = isProductionEnvironment(secrets);
  const rawNeonUrl = secrets.NEON_DATABASE_URL || secrets.DATABASE_URL;
  const neonUrl = rawNeonUrl && rawNeonUrl !== 'undefined' && rawNeonUrl !== 'null'
    ? rawNeonUrl.trim()
    : '';

  if (neonUrl) {
    try {
      console.log('[OmniStore] Connecting to Neon PostgreSQL Database...');
      const pooledNeonUrl = resolvePooledConnectionString(neonUrl);
      const neonSql = options.createNeonSqlFn
        ? options.createNeonSqlFn(pooledNeonUrl)
        : neon(pooledNeonUrl, { fetchOptions: { priority: 'high' } });
      setNeonSql(neonSql);

      const gate = evaluateStartupMigrationGate(secrets, options);
      let schemaCompatible = false;

      if (gate.allowed) {
        const executeMigrations = options.runMigrationsFn || runMigrations;
        console.log(`[OmniStore] Explicit migration gate enabled (${gate.reason}). Executing versioned migrations...`);
        const migrationResult = await executeMigrations(neonSql, { pool: getDbPool() });
        console.log(`[OmniStore] Versioned database migration completed. Applied: ${migrationResult.applied}, Current Version: ${migrationResult.currentVersion}`);
        schemaCompatible = true;
        runtimeSchemaStatus = {
          checked: true,
          compatible: true,
          recordedVersion: migrationResult.currentVersion,
          requiredVersion: REQUIRED_SCHEMA_VERSION,
          pendingVersions: []
        };

        const isNewVendorBootstrap =
          secrets.NEW_VENDOR_INSTALLATION === 'true' ||
          secrets.INITIAL_ONBOARDING_STATUS === 'PENDING_SETUP';
        if (isNewVendorBootstrap) {
          const { provisionNewVendorInstallation } = await import('../services/tenantProvisioningService');
          await provisionNewVendorInstallation(
            {
              tenantId: secrets.MERCHANT_TENANT_ID || secrets.TENANT_ID,
              planType: secrets.STORE_PLAN || secrets.TENANT_PLAN || secrets.WEB_SETUP_TIER,
              actorId: 'INIT_BOOTSTRAP',
              allowExistingIdempotent: true
            },
            neonSql
          );
        } else {
          const { seedNeonRelationalTables } = await import('../modules/database/seedNeonRelational');
          await seedNeonRelationalTables(neonSql, INITIAL_DATABASE, {
            force: false,
            schemaUpToDate: migrationResult.applied === 0
          });
        }
      } else {
        // Read-only schema compatibility check: never executes DDL or schema migrations automatically
        let recordedVersion = '000';
        try {
          const executed = await getExecutedMigrations(neonSql, { skipEnsure: true });
          if (executed.length > 0) {
            const sorted = [...executed].sort((a, b) => a.version.localeCompare(b.version));
            recordedVersion = sorted[sorted.length - 1].version;
          }
        } catch (regErr: any) {
          if (!isMissingSchemaTableError(regErr)) {
            throw regErr;
          }
          recordedVersion = '000';
        }

        const comparison = compareSchemaVersions(recordedVersion, REQUIRED_SCHEMA_VERSION);
        schemaCompatible = comparison.compatible;
        runtimeSchemaStatus = {
          checked: true,
          compatible: comparison.compatible,
          recordedVersion,
          requiredVersion: REQUIRED_SCHEMA_VERSION,
          pendingVersions: comparison.pendingVersions
        };

        if (!comparison.compatible) {
          console.warn(
            `[OmniStore] Automatic migrations disabled (${gate.reason}). Database schema version '${recordedVersion}' is behind required '${REQUIRED_SCHEMA_VERSION}' (pending: ${comparison.pendingVersions.join(', ')}). Run 'npm run db:migrate' to apply schema updates.`
          );
        } else {
          console.log(`[OmniStore] Database schema verified read-only at version '${recordedVersion}' (${gate.reason}).`);
        }
      }

      setUseNeon(true);

      const isEdgeOrHttp = isCloudflareEdgeRuntime(secrets) || options.invocationSource === 'http_request';
      if (schemaCompatible) {
        // Avoid running heavy PBKDF2 default-password table scans on Cloudflare/HTTP cold starts;
        // still synchronize configured env overrides cleanly against DB users.
        await syncEnvCredentialOverrides(neonSql, secrets, {
          forceCheckDb: true,
          skipFactoryDefaultScan: isEdgeOrHttp
        });
        const synced = await refreshCacheFromRelational(true);
        if (!synced) {
          const syncErr = getLastRelationalSyncError();
          lastDbInitError = syncErr
            ? sanitizeDbErrorMessage(syncErr)
            : 'Authoritative PostgreSQL cache hydration failed.';
        }
      } else {
        if (!isProd && options.invocationSource === 'startup') {
          await syncEnvCredentialOverrides(neonSql, secrets, {
            forceCheckDb: true,
            skipFactoryDefaultScan: isEdgeOrHttp
          }).catch(() => {});
        }
        lastDbInitError = `Database schema version '${runtimeSchemaStatus.recordedVersion}' is behind required version '${runtimeSchemaStatus.requiredVersion}'.`;
      }
      return;
    } catch (err: any) {
      const sanitizedErr = sanitizeDbErrorMessage(err?.message || err);
      lastDbInitError = sanitizedErr;
      setUseNeon(false);
      setNeonSql(null);
      resetRuntimeSchemaStatus();
      console.error('[OmniStore] Database Initialization error:', sanitizedErr);
      if (isProd) {
        throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database initialization failed in production: ' + sanitizedErr);
      }
      throw err;
    }
  } else if (isProd) {
    lastDbInitError = 'NEON_DATABASE_URL or DATABASE_URL environment variable is required in production.';
    setUseNeon(false);
    setNeonSql(null);
    resetRuntimeSchemaStatus();
    throw new Error('FAIL_CLOSED: NEON_DATABASE_URL or DATABASE_URL environment variable is required in production.');
  }

  // Strictly isolated non-Neon path (test runner or local non-DB mode only)
  let cachedDb = getCachedDb();
  try {
    const localData = await readDatabaseFile();
    if (localData) {
      cachedDb = localData;
      setCachedDb(cachedDb);
    }
  } catch (err) {
    console.error('[OmniStore] Local db.json initial read failed:', err);
  }

  if (!cachedDb) {
    cachedDb = JSON.parse(JSON.stringify(INITIAL_DATABASE));
    setCachedDb(cachedDb);
  }

  if (!Array.isArray(cachedDb.products)) {
    cachedDb.products = [];
  }
  if (!Array.isArray(cachedDb.categories)) {
    cachedDb.categories = [];
  }

  const dbWasUpdated = fillMissingSeedArrays(cachedDb);
  if (dbWasUpdated) {
    try {
      await writeDatabaseFile(cachedDb);
    } catch {}
  }

  cachedDb = validateAndCleanDatabase(cachedDb);
  setCachedDb(cachedDb);

  if (!isProd && !isUseNeon() && process.env.NODE_ENV !== 'test') {
    const { memoryUsers, seedTestUser } = await import('../services/iam/iamMemoryStore');
    const hasRole = (r: string) => Array.from(memoryUsers.values()).some((u) => u.role === r);
    if (!hasRole('SuperAdmin') && !secrets.SUPERADMIN_EMAIL && !secrets.SUPER_ADMIN_EMAIL) {
      await seedTestUser({
        id: 'USR-SYS-0001',
        email: 'superadmin@ceylonorganics.com',
        name: 'Platform Super Admin',
        role: 'SuperAdmin',
        password: secrets.SUPERADMIN_PASSWORD || secrets.SUPER_ADMIN_PASSWORD || secrets.SUPERADMIN_INITIAL_PASSWORD || 'SuperAdmin@2026!',
        mustChangePassword: true,
        tenantId: 'TNT-SYS-001'
      });
    }
    if (!hasRole('MerchantAdmin') && !secrets.MERCHANT_ADMIN_EMAIL && !secrets.ADMIN_EMAIL) {
      await seedTestUser({
        id: 'USR-ADM-0002',
        email: 'admin@ceylonorganics.com',
        name: 'Store Administrator',
        role: 'MerchantAdmin',
        password: secrets.MERCHANT_ADMIN_PASSWORD || secrets.ADMIN_PASSWORD || secrets.MERCHANT_ADMIN_INITIAL_PASSWORD || 'Admin@2026!',
        mustChangePassword: true,
        tenantId: 'TNT-DEF-001'
      });
    }
    if (!hasRole('Staff') && !secrets.STAFF_EMAIL && !secrets.MERCHANT_STAFF_EMAIL) {
      await seedTestUser({
        id: 'USR-STF-0003',
        email: 'staff@ceylonorganics.com',
        name: 'Store Staff Member',
        role: 'Staff',
        password: secrets.STAFF_PASSWORD || secrets.MERCHANT_STAFF_PASSWORD || secrets.STAFF_INITIAL_PASSWORD || 'Staff@2026!',
        mustChangePassword: true,
        tenantId: 'TNT-DEF-001'
      });
    }
    if (!hasRole('Customer') && !secrets.CUSTOMER_EMAIL && !secrets.TEST_CUSTOMER_EMAIL && !secrets.FIRST_CUSTOMER_EMAIL) {
      await seedTestUser({
        id: 'USR-CST-0004',
        email: 'anura@example.com',
        name: 'Anura Wijesinghe',
        role: 'Customer',
        password: secrets.CUSTOMER_PASSWORD || secrets.TEST_CUSTOMER_PASSWORD || secrets.FIRST_CUSTOMER_PASSWORD || secrets.CUSTOMER_INITIAL_PASSWORD || 'Customer@2026!',
        mustChangePassword: true,
        tenantId: 'TNT-DEF-001'
      });
    }
  }

  const isEdgeOrHttp = isCloudflareEdgeRuntime(secrets) || options.invocationSource === 'http_request';
  await syncEnvCredentialOverrides(null, secrets, {
    forceCheckDb: true,
    skipFactoryDefaultScan: isEdgeOrHttp
  });
}
