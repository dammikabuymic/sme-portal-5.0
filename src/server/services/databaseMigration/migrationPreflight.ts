import { runMigrations, getExecutedMigrations, compareSchemaVersions } from '../../database/migrations';
import { extractDatabaseMetadata, testDatabaseConnection } from '../../database/connectionFactory';
import { 
  PreflightCheckResult, 
  TargetDatabaseState, 
  SourceSnapshot, 
  AUTHORITATIVE_BUSINESS_TABLES 
} from './migrationTypes';
import { generateBackupId } from '../../../utils/idGenerator';

/**
 * 1. PRE-FLIGHT CHECKS
 * Verifies source & target reachability, compatibility, and prepares target schema.
 */
export async function runPreflight(
  sourceSql: any,
  targetSql: any,
  sourceUrl?: string,
  targetUrl?: string,
  options?: { skipTargetSchemaMigrations?: boolean }
): Promise<PreflightCheckResult> {
  console.log('[Migration Service] Executing pre-flight checks...');
  const errors: string[] = [];

  // Check Source connectivity
  const sourceHealth = await testDatabaseConnection(sourceSql);
  if (!sourceHealth.reachable) {
    errors.push(`Source database is unreachable: ${sourceHealth.error || 'Connection failed'}`);
  }

  // Check Target connectivity
  const targetHealth = await testDatabaseConnection(targetSql);
  if (!targetHealth.reachable) {
    errors.push(`Target database is unreachable: ${targetHealth.error || 'Connection failed'}`);
  }

  // Check Target write capability
  let targetWritable = false;
  if (targetHealth.reachable) {
    try {
      await targetSql`CREATE TABLE IF NOT EXISTS _migration_preflight_check (id INT PRIMARY KEY);`;
      await targetSql`DROP TABLE IF EXISTS _migration_preflight_check;`;
      targetWritable = true;
    } catch (err: any) {
      errors.push(`Target database write test failed: ${err.message}`);
    }
  }

  // Inspect Target Database State
  let targetState: TargetDatabaseState = 'EMPTY';
  let targetStateDetails = 'Target database is clean with no application tables.';
  const transactionalCounts: Record<string, number> = { customers: 0, orders: 0, payments: 0, inventory_reservations: 0 };

  if (targetHealth.reachable && targetWritable) {
    try {
      const tableRows = typeof targetSql.query === 'function'
        ? await targetSql.query(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';`)
        : await targetSql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';`;
      const existingTableNames: string[] = (tableRows || []).map((r: any) => (r.table_name || r.TABLE_NAME || '').toLowerCase());

      if (existingTableNames.length === 0) {
        targetState = 'EMPTY';
        targetStateDetails = 'Target database contains no tables (clean installation target).';
      } else {
        let transactionalRows = 0;
        for (const t of ['customers', 'orders', 'payments', 'inventory_reservations']) {
          if (existingTableNames.includes(t)) {
            try {
              const res = typeof targetSql.query === 'function'
                ? await targetSql.query(`SELECT COUNT(*)::int as count FROM "${t}";`)
                : await targetSql`SELECT COUNT(*)::int as count FROM ${targetSql(t)};`;
              const c = Number(res[0]?.count ?? res[0]?.c ?? 0);
              transactionalCounts[t] = c;
              transactionalRows += c;
            } catch {
              transactionalCounts[t] = 0;
            }
          }
        }

        if (transactionalRows > 0) {
          targetState = 'EXISTING_BUSINESS_DATA';
          targetStateDetails = `Target database contains existing live business data (customers: ${transactionalCounts.customers || 0}, orders: ${transactionalCounts.orders || 0}, payments: ${transactionalCounts.payments || 0}). Migration into an active or populated database is strictly blocked to prevent accidental data destruction.`;
          errors.push(targetStateDetails);
        } else {
          let domainRowCount = 0;
          for (const t of ['products', 'users']) {
            if (existingTableNames.includes(t)) {
              try {
                const res = typeof targetSql.query === 'function'
                  ? await targetSql.query(`SELECT COUNT(*)::int as count FROM "${t}";`)
                  : await targetSql`SELECT COUNT(*)::int as count FROM ${targetSql(t)};`;
                domainRowCount += Number(res[0]?.count ?? res[0]?.c ?? 0);
              } catch {}
            }
          }

          if (domainRowCount === 0) {
            targetState = 'SCHEMA_ONLY';
            targetStateDetails = 'Target database has schema tables initialized with zero records.';
          } else {
            targetState = 'SEEDED_TEST_DB';
            targetStateDetails = 'Target database contains initial schema reference seeds only (safe for migration replication).';
          }
        }
      }
    } catch (err: any) {
      targetState = 'EMPTY';
      targetStateDetails = `Target table inspection warning: ${err.message}`;
    }
  }

  // Determine Source schema version
  let sourceSchemaVersion = '000';
  try {
    const sourceMigrations = await getExecutedMigrations(sourceSql, { skipEnsure: true });
    if (sourceMigrations.length > 0) {
      const sortedSource = [...sourceMigrations].sort((a, b) => a.version.localeCompare(b.version));
      sourceSchemaVersion = sortedSource[sortedSource.length - 1].version;
    }
  } catch {
    sourceSchemaVersion = '000';
  }

  let targetSchemaVersion = '000';
  let pendingTargetMigrations: string[] = [];
  if (targetHealth.reachable && targetWritable && targetState !== 'EXISTING_BUSINESS_DATA') {
    if (options?.skipTargetSchemaMigrations) {
      try {
        const targetMigrations = await getExecutedMigrations(targetSql, { skipEnsure: true });
        if (targetMigrations.length > 0) {
          const sortedTarget = [...targetMigrations].sort((a, b) => a.version.localeCompare(b.version));
          targetSchemaVersion = sortedTarget[sortedTarget.length - 1].version;
        }
      } catch {
        targetSchemaVersion = '000';
      }
    } else {
      try {
        console.log('[Migration Service] Preparing Target database schema and running pending migrations...');
        const migResult = await runMigrations(targetSql);
        targetSchemaVersion = migResult.currentVersion;
      } catch (mErr: any) {
        errors.push(`Failed to apply schema migrations to target database: ${mErr.message}`);
      }
    }
  }

  const schemaComp = compareSchemaVersions(targetSchemaVersion, sourceSchemaVersion);
  if (!schemaComp.compatible && targetState !== 'EXISTING_BUSINESS_DATA') {
    errors.push(
      options?.skipTargetSchemaMigrations
        ? `Target schema version (${targetSchemaVersion}) is behind Source schema version (${sourceSchemaVersion}). Run 'npm run db:migrate' against the target database via the approved CLI before initiating transfer.`
        : `Target schema version (${targetSchemaVersion}) is behind Source schema version (${sourceSchemaVersion}).`
    );
  }
  pendingTargetMigrations = schemaComp.pendingVersions;

  const canProceed = errors.length === 0;

  return {
    canProceed,
    sourceHealth,
    targetHealth,
    sourceHostMasked: extractDatabaseMetadata(sourceUrl).maskedUrl,
    targetHostMasked: extractDatabaseMetadata(targetUrl).maskedUrl,
    sourceSchemaVersion,
    targetSchemaVersion,
    schemaCompatible: schemaComp.compatible,
    pendingTargetMigrations,
    tablesCount: AUTHORITATIVE_BUSINESS_TABLES.length,
    targetState,
    targetStateDetails,
    checks: {
      sourceReachable: sourceHealth.reachable,
      targetReachable: targetHealth.reachable,
      targetWritable,
      schemaCompatible: schemaComp.compatible,
      targetStateSafe: targetState !== 'EXISTING_BUSINESS_DATA'
    },
    errors
  };
}

/**
 * 2. PRE-MIGRATION SOURCE INVENTORY SNAPSHOT
 */
export async function captureSourceInventory(sourceSql: any): Promise<SourceSnapshot> {
  console.log('[Migration Service] Capturing Source database inventory snapshot...');
  const tables: Record<string, number> = {};
  let totalRows = 0;

  for (const tableName of AUTHORITATIVE_BUSINESS_TABLES) {
    try {
      const rows = await sourceSql`
        SELECT COUNT(*)::integer as count FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = ${tableName};
      `;
      if (rows[0]?.count > 0) {
        const countRes = typeof sourceSql.query === 'function'
          ? await sourceSql.query(`SELECT COUNT(*)::integer as count FROM "${tableName}";`)
          : await sourceSql`SELECT COUNT(*)::integer as count FROM information_schema.tables;`;
        const count = Number(countRes[0]?.count || 0);
        tables[tableName] = count;
        totalRows += count;
      } else {
        tables[tableName] = 0;
      }
    } catch (err: any) {
      console.warn(`[Snapshot] Warning querying table ${tableName}:`, err.message);
      tables[tableName] = 0;
    }
  }

  let schemaVersion = '011';
  try {
    const executed = await getExecutedMigrations(sourceSql);
    if (executed.length > 0) schemaVersion = executed[executed.length - 1].version;
  } catch {}

  return {
    snapshotId: generateBackupId(),
    timestamp: new Date().toISOString(),
    sourceHostMasked: 'source-db',
    schemaVersion,
    tables,
    totalRows
  };
}
