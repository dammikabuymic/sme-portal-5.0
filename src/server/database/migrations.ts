import { generateMigrationJobId, generateMigrationRecordId } from '../../utils/idGenerator';
import {
  MIGRATIONS,
  REQUIRED_SCHEMA_VERSION,
  compareSchemaVersions,
  type Migration,
  type RunMigrationsOptions
} from './migrationRegistry';
import {
  ADVISORY_LOCK_ID,
  acquireMigrationLock,
  createPoolClientSql,
  ensureMigrationTable,
  getExecutedMigrations,
  isMissingRelationError,
  releaseMigrationLock
} from './migrationSchemaHelpers';

export * from './migrationRegistry';
export * from './migrationSchemaHelpers';

/**
 * Executes pending migrations using explicit version tracking, distributed table-lease locking,
 * and (when a Pool is provided) stateful PostgreSQL session advisory locks + atomic per-migration
 * BEGIN/COMMIT/ROLLBACK transactions for transactional migrations.
 */
export async function runMigrations(
  sql: any,
  options: RunMigrationsOptions = {}
): Promise<{ applied: number; currentVersion: string }> {
  console.log('[Database Migration] Starting versioned schema migration check...');

  try {
    const initialRecords = await getExecutedMigrations(sql, { skipEnsure: true });
    const initialVersions = new Set(initialRecords.map(r => r.version));
    const allApplied = MIGRATIONS.every(m => initialVersions.has(m.version));
    if (allApplied && initialRecords.length > 0) {
      const sorted = [...initialRecords].sort((a, b) => a.version.localeCompare(b.version));
      const latestVer = sorted[sorted.length - 1].version || REQUIRED_SCHEMA_VERSION;
      console.log(`[Database Migration] Schema migration up to date. Current Version: ${latestVer}. (0 newly applied)`);
      return { applied: 0, currentVersion: latestVer };
    }
  } catch (fastErr: any) {
    if (!isMissingRelationError(fastErr)) {
      throw fastErr;
    }
  }

  await ensureMigrationTable(sql);

  const lockHolderId = generateMigrationJobId();
  const pool = options.pool || null;
  let tableLockAcquired = false;
  let advisoryLockClient: any = null;
  let advisoryLockAcquired = false;

  const maxRetries = 15;
  const retryIntervalMs = 500;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    tableLockAcquired = await acquireMigrationLock(sql, lockHolderId, 120);
    if (tableLockAcquired) {
      break;
    }
    console.log(`[Database Migration] Another instance holds the migration lock. Waiting (attempt ${attempt}/${maxRetries})...`);
    await new Promise(res => setTimeout(res, retryIntervalMs));
  }

  if (!tableLockAcquired) {
    try {
      const executedRecords = await getExecutedMigrations(sql, { skipEnsure: true });
      const sorted = [...executedRecords].sort((a, b) => a.version.localeCompare(b.version));
      const currentVer = sorted.length > 0 ? sorted[sorted.length - 1].version : '000';
      const comp = compareSchemaVersions(currentVer, REQUIRED_SCHEMA_VERSION);
      if (comp.compatible) {
        console.log(`[Database Migration] Migrations completed concurrently by another instance. Current version: ${currentVer}`);
        return { applied: 0, currentVersion: currentVer };
      }
    } catch {}
    throw new Error(`[Database Migration] Could not acquire migration lock after ${maxRetries} attempts. Concurrent migration in progress or lock unreleased.`);
  }

  if (pool && typeof pool.connect === 'function') {
    try {
      advisoryLockClient = await pool.connect();
      const lockRes = await advisoryLockClient.query(
        'SELECT pg_try_advisory_lock($1) AS locked;',
        [ADVISORY_LOCK_ID]
      );
      advisoryLockAcquired = lockRes?.rows?.[0]?.locked === true;
      if (!advisoryLockAcquired) {
        throw new Error(`[Database Migration] Could not acquire PostgreSQL session advisory lock (${ADVISORY_LOCK_ID}).`);
      }
    } catch (advErr: any) {
      if (advisoryLockClient) {
        try { advisoryLockClient.release(); } catch {}
        advisoryLockClient = null;
      }
      if (tableLockAcquired) {
        await releaseMigrationLock(sql, lockHolderId);
      }
      throw advErr;
    }
  } else {
    console.log('[Database Migration] No Pool client supplied; using schema_migrations_lock lease without stateless HTTP advisory locks.');
  }

  let appliedCount = 0;
  let latestVersion = '000';

  try {
    const executedRecords = await getExecutedMigrations(sql, { skipEnsure: true });
    const executedVersions = new Set(executedRecords.map(r => r.version));

    if (executedRecords.length > 0) {
      const sorted = [...executedRecords].sort((a, b) => a.version.localeCompare(b.version));
      latestVersion = sorted[sorted.length - 1].version;
    }

    let schemaMigrationsUsesStringId = false;
    try {
      const colInfo = await sql`
        SELECT data_type FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'schema_migrations' AND column_name = 'id'
        LIMIT 1;
      `;
      const dtype = String(colInfo?.[0]?.data_type || '').toLowerCase();
      schemaMigrationsUsesStringId = dtype === 'character varying' || dtype === 'text';
    } catch {
      schemaMigrationsUsesStringId = false;
    }

    const recordAppliedMigration = async (execSql: any, migration: Migration, durationMs: number) => {
      if (schemaMigrationsUsesStringId) {
        const migrationRecordId = generateMigrationRecordId(migration.version);
        await execSql`
          INSERT INTO schema_migrations (id, version, name, executed_at, execution_time_ms)
          VALUES (${migrationRecordId}, ${migration.version}, ${migration.name}, CURRENT_TIMESTAMP, ${durationMs})
          ON CONFLICT (version) DO NOTHING;
        `;
      } else {
        await execSql`
          INSERT INTO schema_migrations (version, name, executed_at, execution_time_ms)
          VALUES (${migration.version}, ${migration.name}, CURRENT_TIMESTAMP, ${durationMs});
        `;
      }
    };

    for (const migration of MIGRATIONS) {
      if (!executedVersions.has(migration.version)) {
        const startTime = Date.now();
        const useTransactionalClient = Boolean(migration.transactional && pool && typeof pool.connect === 'function');
        const modeLabel = useTransactionalClient ? 'pooled_transaction' : 'direct_idempotent';
        console.log(`[Database Migration] Executing migration ${migration.version}: ${migration.name} (${modeLabel})...`);

        if (useTransactionalClient) {
          const txClient = await pool.connect();
          try {
            await txClient.query('BEGIN');
            const txSql = createPoolClientSql(txClient);
            await migration.up(txSql);
            const duration = Date.now() - startTime;
            await recordAppliedMigration(txSql, migration, duration);
            await txClient.query('COMMIT');

            console.log(`[Database Migration] Successfully applied ${migration.version} (${migration.name}) atomically in ${duration}ms`);
            appliedCount++;
            latestVersion = migration.version;
          } catch (migErr: any) {
            await txClient.query('ROLLBACK').catch((rbErr: any) => {
              console.error(`[Database Migration] ROLLBACK warning for ${migration.version}:`, rbErr?.message || rbErr);
            });
            console.error(`[Database Migration FAILED] Migration ${migration.version} (${migration.name}) rolled back (${modeLabel}):`, migErr.message);
            throw new Error(`Database Migration Failed at version ${migration.version} (${migration.name}) [${modeLabel}, rolled back]: ${migErr.message}`);
          } finally {
            try { txClient.release(); } catch {}
          }
        } else {
          try {
            await migration.up(sql);
            const duration = Date.now() - startTime;
            await recordAppliedMigration(sql, migration, duration);

            console.log(`[Database Migration] Successfully applied ${migration.version} (${migration.name}) in ${duration}ms`);
            appliedCount++;
            latestVersion = migration.version;
          } catch (migErr: any) {
            console.error(`[Database Migration FAILED] Migration ${migration.version} (${migration.name}) failed (${modeLabel}):`, migErr.message);
            throw new Error(`Database Migration Failed at version ${migration.version} (${migration.name}) [${modeLabel}]: ${migErr.message}`);
          }
        }
      } else {
        console.log(`[Database Migration] ${migration.version} (${migration.name}) already applied. Skipping.`);
      }
    }

    const fallbackLatest = MIGRATIONS[MIGRATIONS.length - 1]?.version || REQUIRED_SCHEMA_VERSION;
    const finalVersion = (latestVersion && latestVersion !== '000') ? latestVersion : fallbackLatest;

    console.log(`[Database Migration] Schema migration up to date. Current Version: ${finalVersion}. (${appliedCount} newly applied)`);
    return { applied: appliedCount, currentVersion: finalVersion };
  } finally {
    if (tableLockAcquired) {
      await releaseMigrationLock(sql, lockHolderId);
    }
    if (advisoryLockClient) {
      if (advisoryLockAcquired) {
        await advisoryLockClient.query('SELECT pg_advisory_unlock($1);', [ADVISORY_LOCK_ID]).catch((e: any) => {
          console.warn('[Database Migration] Advisory unlock error:', e.message);
        });
      }
      try { advisoryLockClient.release(); } catch {}
    }
  }
}
