import { 
  AUTHORITATIVE_BUSINESS_TABLES, 
  SourceSnapshot, 
  ValidationReport, 
  TableValidationDiff,
  MigrationJob
} from './migrationTypes';
import { setMaintenanceMode } from '../../core/environment';
import { setNeonSql, setUseNeon } from '../../kernel';
import { refreshCacheFromRelational } from '../../database/relationalSync';
import { resolveAppEnvironment } from '../../core/environment';

/**
 * 5. POST-IMPORT DATA VALIDATION
 * Compares source and target record counts and integrity.
 */
export async function validateTarget(
  sourceSql: any,
  targetSql: any,
  snapshot: SourceSnapshot
): Promise<ValidationReport> {
  console.log('[Migration Service] Performing post-import target database validation...');
  const diffs: TableValidationDiff[] = [];
  let passed = true;
  let tablesMatched = 0;

  for (const tableName of AUTHORITATIVE_BUSINESS_TABLES) {
    const sourceCount = snapshot.tables[tableName] ?? 0;
    let targetCount = 0;

    try {
      const res = typeof targetSql.query === 'function'
        ? await targetSql.query(`SELECT COUNT(*)::integer as count FROM "${tableName}";`)
        : await targetSql`SELECT COUNT(*)::integer as count FROM information_schema.tables;`;
      targetCount = Number(res[0]?.count || 0);
    } catch {
      targetCount = 0;
    }

    const matched = sourceCount === targetCount;
    if (!matched) {
      passed = false;
    } else {
      tablesMatched++;
    }

    diffs.push({
      tableName,
      sourceCount,
      targetCount,
      matched
    });
  }

  // Sample business integrity checks
  let usersPreserved = false;
  let productsPreserved = false;
  let ordersPreserved = false;
  let customersPreserved = false;

  try {
    const uRes = await targetSql`SELECT COUNT(*)::integer as c FROM users;`;
    usersPreserved = Number(uRes[0]?.c || 0) >= (snapshot.tables['users'] || 0);

    const pRes = await targetSql`SELECT COUNT(*)::integer as c FROM products;`;
    productsPreserved = Number(pRes[0]?.c || 0) >= (snapshot.tables['products'] || 0);

    const oRes = await targetSql`SELECT COUNT(*)::integer as c FROM orders;`;
    ordersPreserved = Number(oRes[0]?.c || 0) >= (snapshot.tables['orders'] || 0);

    const cRes = await targetSql`SELECT COUNT(*)::integer as c FROM customers;`;
    customersPreserved = Number(cRes[0]?.c || 0) >= (snapshot.tables['customers'] || 0);
  } catch (e: any) {
    console.warn('[Validation] Sample integrity check warning:', e.message);
  }

  return {
    passed,
    totalTablesChecked: AUTHORITATIVE_BUSINESS_TABLES.length,
    tablesMatched,
    diffs,
    sampleIntegrityChecks: {
      usersPreserved,
      productsPreserved,
      ordersPreserved,
      customersPreserved
    },
    details: passed
      ? `All ${tablesMatched} authoritative business tables perfectly matched between Source and Target.`
      : `Validation discrepancies detected in ${AUTHORITATIVE_BUSINESS_TABLES.length - tablesMatched} table(s).`
  };
}

/**
 * 6. CONTROLLED CUTOVER
 */
export async function executeCutover(
  job: MigrationJob,
  initiator: { userId: string; email: string; role: string },
  logAuditFn: (data: any) => Promise<void>
): Promise<MigrationJob> {
  if (initiator.role !== 'SuperAdmin') {
    throw new Error('ACCESS_DENIED: Only Super Admin can approve cutover.');
  }

  if (job.status !== 'READY_FOR_CUTOVER') {
    throw new Error(`INVALID_STATE_TRANSITION: Cannot cutover from status "${job.status}". Must be "READY_FOR_CUTOVER".`);
  }

  console.log(`[Migration Service] Initiating controlled CUTOVER for job ${job.id}...`);
  const cutoverStart = Date.now();

  setMaintenanceMode(true, 'Database cutover in progress');

  try {
    job.status = 'CUTOVER';
    job.step = 'Performing final synchronization and switching active database client';
    job.progressPercent = 95;
    job.cutoverApproved = true;
    job.updatedAt = new Date().toISOString();

    setNeonSql(job.targetClient);
    setUseNeon(true);

    job.status = 'VERIFYING';
    job.step = 'Verifying application runtime queries against target database';
    job.progressPercent = 98;
    job.updatedAt = new Date().toISOString();

    await refreshCacheFromRelational(true);

    const verifyRes = await job.targetClient`SELECT 1 as verified;`;
    if (!verifyRes || verifyRes.length === 0) {
      throw new Error('Target verification query failed.');
    }

    job.status = 'COMPLETED';
    job.step = 'Cutover completed successfully. Application is operating against Target database.';
    job.progressPercent = 100;
    job.completedAt = new Date().toISOString();
    job.updatedAt = new Date().toISOString();

    setMaintenanceMode(false);

    await logAuditFn({
      migrationJobId: job.id,
      initiatorUserId: initiator.userId,
      initiatorEmail: initiator.email,
      sourceEnv: resolveAppEnvironment(),
      targetEnv: resolveAppEnvironment(),
      sourceHostMasked: job.sourceHostMasked,
      targetHostMasked: job.targetHostMasked,
      appVersion: '1.0.0',
      sourceSchemaVersion: job.sourceSchemaVersion,
      targetSchemaVersion: job.targetSchemaVersion,
      status: 'COMPLETED',
      step: 'CUTOVER_COMPLETED',
      cutoverSummary: {
        cutoverDurationMs: Date.now() - cutoverStart,
        activeTargetHost: job.targetHostMasked
      }
    });

    console.log(`[Migration Service] Cutover COMPLETED for job ${job.id}!`);
    return job;
  } catch (cutoverErr: any) {
    console.error(`[Migration Service] Cutover failed: ${cutoverErr.message}. Initiating rollback.`);
    await executeRollback(job, initiator, logAuditFn, `Cutover verification failed: ${cutoverErr.message}`);
    throw cutoverErr;
  } finally {
    setMaintenanceMode(false);
  }
}

/**
 * 7. SAFE ROLLBACK
 */
export async function executeRollback(
  job: MigrationJob,
  initiator: { userId: string; email: string; role: string },
  logAuditFn: (data: any) => Promise<void>,
  reason: string = 'Super Admin requested rollback'
): Promise<MigrationJob> {
  console.log(`[Migration Service] Executing ROLLBACK for job ${job.id}. Reason: ${reason}`);

  if (job.sourceClient) {
    setNeonSql(job.sourceClient);
    setUseNeon(true);
    await refreshCacheFromRelational(true);
  }

  setMaintenanceMode(false);

  job.status = 'ROLLBACK_REQUIRED';
  job.step = `Rolled back to Source database. Target rejected: ${reason}`;
  job.errorMessage = reason;
  job.updatedAt = new Date().toISOString();

  await logAuditFn({
    migrationJobId: job.id,
    initiatorUserId: initiator.userId,
    initiatorEmail: initiator.email,
    sourceEnv: resolveAppEnvironment(),
    targetEnv: resolveAppEnvironment(),
    sourceHostMasked: job.sourceHostMasked,
    targetHostMasked: job.targetHostMasked,
    appVersion: '1.0.0',
    sourceSchemaVersion: job.sourceSchemaVersion,
    targetSchemaVersion: job.targetSchemaVersion,
    status: 'ROLLBACK_REQUIRED',
    step: 'ROLLBACK_EXECUTED',
    errorMessage: reason
  });

  return job;
}
