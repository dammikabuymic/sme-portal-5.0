import dotenv from 'dotenv';
import { neon, Pool } from '@neondatabase/serverless';
import { runMigrations } from '../src/server/database/migrations';
import {
  resolveDirectConnectionString,
  resolvePooledConnectionString
} from '../src/server/database/connectionFactory';
import { seedNeonRelationalTables } from '../src/server/modules/database/seedNeonRelational';
import { INITIAL_DATABASE } from '../src/data';
import { maskDatabaseConnectionString } from '../src/server/core/environment';
import { syncEnvCredentialOverrides } from '../src/server/services/iam/iamEnvOverride';

dotenv.config();

export function isPlaceholderDatabaseUrl(rawUrl: string): boolean {
  const lower = rawUrl.trim().toLowerCase();
  if (!lower) return true;
  if (!lower.startsWith('postgres://') && !lower.startsWith('postgresql://')) return true;
  return (
    lower.includes('ep-example') ||
    lower.includes('user:password@host') ||
    lower.includes('placeholder') ||
    lower.includes('mock@') ||
    lower.includes('rogue.neon.tech')
  );
}

export interface BuildDbBootstrapOptions {
  env?: Record<string, string | undefined>;
  createSqlFn?: (pooledUrl: string) => any;
  createPoolFn?: (directUrl: string) => any;
  runMigrationsFn?: typeof runMigrations;
  seedFn?: typeof seedNeonRelationalTables;
  syncIamFn?: typeof syncEnvCredentialOverrides;
}

export interface BuildDbBootstrapResult {
  executed: boolean;
  skippedReason?: string;
  appliedMigrations?: number;
  currentVersion?: string;
  seeded?: boolean;
  maskedHost?: string;
  iamSyncedSpecs?: string[];
  reconciledFactoryDefaults?: string[];
}

export async function runBuildDatabaseBootstrap(
  options: BuildDbBootstrapOptions = {}
): Promise<BuildDbBootstrapResult> {
  const env = options.env || process.env;

  if (String(env.SKIP_DB_BOOTSTRAP_ON_BUILD || '').trim().toLowerCase() === 'true') {
    return { executed: false, skippedReason: 'SKIP_DB_BOOTSTRAP_ON_BUILD_ENABLED' };
  }

  const rawUrl = String(env.NEON_DATABASE_URL || env.DATABASE_URL || '').trim();
  if (!rawUrl || rawUrl === 'undefined' || rawUrl === 'null') {
    return { executed: false, skippedReason: 'NO_DATABASE_URL_CONFIGURED' };
  }

  if (isPlaceholderDatabaseUrl(rawUrl)) {
    return { executed: false, skippedReason: 'PLACEHOLDER_DATABASE_URL' };
  }

  const maskedHost = maskDatabaseConnectionString(rawUrl);
  const pooledUrl = resolvePooledConnectionString(rawUrl);
  const directUrl = resolveDirectConnectionString(rawUrl);
  const sql = options.createSqlFn ? options.createSqlFn(pooledUrl) : neon(pooledUrl);
  const pool = options.createPoolFn
    ? options.createPoolFn(directUrl)
    : new Pool({
        connectionString: directUrl,
        max: 2,
        idleTimeoutMillis: 10000,
        connectionTimeoutMillis: 10000
      });

  const executeMigrations = options.runMigrationsFn || runMigrations;
  const executeSeed = options.seedFn || seedNeonRelationalTables;
  const executeIamSync = options.syncIamFn || syncEnvCredentialOverrides;

  try {
    console.log(`[Build DB Bootstrap] Verifying schema & baseline data for ${maskedHost}...`);
    const migResult = await executeMigrations(sql, { pool });
    console.log(
      `[Build DB Bootstrap] Schema ready at version '${migResult.currentVersion}' (${migResult.applied} newly applied).`
    );

    const seedRes = await executeSeed(sql, INITIAL_DATABASE, {
      force: false,
      schemaUpToDate: true
    });
    if (seedRes.skipped) {
      console.log(`[Build DB Bootstrap] Baseline seed check: ${seedRes.reason}`);
    } else {
      console.log('[Build DB Bootstrap] Populated initial relational catalog & configuration tables.');
    }

    const iamSyncRes = await executeIamSync(sql, env, { forceCheckDb: true });
    if (iamSyncRes?.syncedSpecs?.length) {
      console.log(`[Build DB Bootstrap] Synchronized environment credentials for: ${iamSyncRes.syncedSpecs.join(', ')}.`);
    }
    if (iamSyncRes?.reconciledFactoryDefaults?.length) {
      console.log(`[Build DB Bootstrap] Enforced mandatory password change on ${iamSyncRes.reconciledFactoryDefaults.length} default account(s).`);
    }

    return {
      executed: true,
      appliedMigrations: migResult.applied,
      currentVersion: migResult.currentVersion,
      seeded: !seedRes.skipped,
      maskedHost,
      iamSyncedSpecs: iamSyncRes?.syncedSpecs || [],
      reconciledFactoryDefaults: iamSyncRes?.reconciledFactoryDefaults || []
    };
  } finally {
    if (pool && typeof pool.end === 'function') {
      await pool.end().catch(() => {});
    }
  }
}

async function main() {
  const strict =
    String(process.env.REQUIRE_DB || '').trim().toLowerCase() === 'true' ||
    String(process.env.STRICT_DB_BOOTSTRAP || '').trim().toLowerCase() === 'true' ||
    (process.env.CF_PAGES === '1' &&
      String(process.env.ALLOW_BUILD_DB_SKIP_ON_ERROR || '').trim().toLowerCase() !== 'true');

  try {
    const res = await runBuildDatabaseBootstrap();
    if (!res.executed) {
      console.log(`[Build DB Bootstrap] Skipped (${res.skippedReason}).`);
    }
    process.exit(0);
  } catch (err: any) {
    const safeMsg = String(err?.message || err).replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, 'postgresql://***@***');
    console.error(`[Build DB Bootstrap] Failed: ${safeMsg}`);
    if (strict) {
      process.exit(1);
    }
    console.warn('[Build DB Bootstrap] Continuing non-strict local build; run `npm run db:bootstrap` once the database is reachable.');
    process.exit(0);
  }
}

const isEntrypoint =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('cloudflare-db-bootstrap.ts');

if (isEntrypoint) {
  main();
}
