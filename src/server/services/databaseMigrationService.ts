/**
 * Authoritative PostgreSQL Database Migration Engine (Facade)
 * Coordinates non-destructive, transaction-safe database migrations across PostgreSQL-compatible providers.
 * Modularized submodules:
 * - ./databaseMigration/migrationTypes: Data interfaces, statuses, authoritative table lists
 * - ./databaseMigration/migrationPreflight: Reachability checks, schema comparison, inventory snapshot
 * - ./databaseMigration/migrationDataCopy: Topological batch copy
 * - ./databaseMigration/migrationValidation: Post-import validation, controlled cutover, safe rollback
 */

export * from './databaseMigration/migrationTypes';

import { 
  MigrationJob, 
  MigrationJobStatus, 
  PreflightCheckResult, 
  SourceSnapshot, 
  ValidationReport,
  AUTHORITATIVE_BUSINESS_TABLES
} from './databaseMigration/migrationTypes';
import { runPreflight, captureSourceInventory } from './databaseMigration/migrationPreflight';
import { copyTableRecordsTopologically } from './databaseMigration/migrationDataCopy';
import { validateTarget, executeCutover, executeRollback } from './databaseMigration/migrationValidation';
import { maskDatabaseConnectionString, resolveAppEnvironment } from '../core/environment';
import { createPostgresClient } from '../database/connectionFactory';
import { getNeonSql } from '../kernel';
import { generateMigrationJobId, generateAuditLogId } from '../../utils/idGenerator';

// In-memory active migration jobs store
const activeJobs = new Map<string, MigrationJob>();
const migrationAuditTrail: any[] = [];

export class DatabaseMigrationService {
  static runPreflight(
    sourceSql: any,
    targetSql: any,
    sourceUrl?: string,
    targetUrl?: string,
    options?: { skipTargetSchemaMigrations?: boolean }
  ): Promise<PreflightCheckResult> {
    return runPreflight(sourceSql, targetSql, sourceUrl, targetUrl, options);
  }

  static captureSourceInventory(sourceSql: any): Promise<SourceSnapshot> {
    return captureSourceInventory(sourceSql);
  }

  static validateTarget(
    sourceSql: any,
    targetSql: any,
    snapshot: SourceSnapshot
  ): Promise<ValidationReport> {
    return validateTarget(sourceSql, targetSql, snapshot);
  }

  static async createMigrationJob(
    initiator: { userId: string | null; email: string; role: string },
    targetUrlRaw: string,
    sourceSqlOverride?: any,
    options?: { skipTargetSchemaMigrations?: boolean }
  ): Promise<MigrationJob> {
    if (initiator.role !== 'SuperAdmin') {
      throw new Error('ACCESS_DENIED: Only Super Admin can initiate database migrations.');
    }

    const sourceSql = sourceSqlOverride || getNeonSql();
    if (!sourceSql) {
      throw new Error('SOURCE_DATABASE_UNAVAILABLE: Authoritative source database is not configured.');
    }

    const targetSql = createPostgresClient(targetUrlRaw);
    const jobId = generateMigrationJobId();

    const job: MigrationJob = {
      id: jobId,
      status: 'QUEUED',
      step: 'Initialized',
      progressPercent: 0,
      sourceHostMasked: maskDatabaseConnectionString(process.env.DATABASE_URL || process.env.NEON_DATABASE_URL),
      targetHostMasked: maskDatabaseConnectionString(targetUrlRaw),
      sourceSchemaVersion: '014',
      targetSchemaVersion: '014',
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      initiator,
      sourceClient: sourceSql,
      targetClient: targetSql,
      targetUrlMasked: maskDatabaseConnectionString(targetUrlRaw),
      targetUrlRaw,
      cutoverApproved: false,
      skipTargetSchemaMigrations: Boolean(options?.skipTargetSchemaMigrations)
    };

    activeJobs.set(jobId, job);

    await this.logAudit({
      migrationJobId: jobId,
      initiatorUserId: initiator.userId,
      initiatorEmail: initiator.email,
      sourceEnv: resolveAppEnvironment(),
      targetEnv: resolveAppEnvironment(),
      sourceHostMasked: job.sourceHostMasked,
      targetHostMasked: job.targetHostMasked,
      appVersion: '1.0.0',
      sourceSchemaVersion: '014',
      targetSchemaVersion: '014',
      status: 'QUEUED',
      step: 'JOB_CREATED'
    });

    return job;
  }

  static async executeTransfer(jobId: string): Promise<MigrationJob> {
    const job = activeJobs.get(jobId);
    if (!job) throw new Error(`Migration job ${jobId} not found.`);

    const { sourceClient: sourceSql, targetClient: targetSql } = job;
    const startTime = Date.now();

    try {
      // Step A: Precheck
      job.status = 'PRECHECK';
      job.step = 'Running pre-flight verification';
      job.progressPercent = 5;
      job.updatedAt = new Date().toISOString();

      const preflight = job.preflight || (await runPreflight(sourceSql, targetSql, undefined, undefined, {
        skipTargetSchemaMigrations: job.skipTargetSchemaMigrations
      }));
      job.preflight = preflight;
      job.sourceSchemaVersion = preflight.sourceSchemaVersion;
      job.targetSchemaVersion = preflight.targetSchemaVersion;

      if (!preflight.canProceed) {
        job.status = 'FAILED';
        job.errorMessage = `Pre-flight checks failed: ${preflight.errors.join('; ')}`;
        job.updatedAt = new Date().toISOString();
        await this.logAudit({
          migrationJobId: job.id,
          initiatorUserId: job.initiator.userId,
          initiatorEmail: job.initiator.email,
          sourceEnv: resolveAppEnvironment(),
          targetEnv: resolveAppEnvironment(),
          sourceHostMasked: job.sourceHostMasked,
          targetHostMasked: job.targetHostMasked,
          appVersion: '1.0.0',
          sourceSchemaVersion: job.sourceSchemaVersion,
          targetSchemaVersion: job.targetSchemaVersion,
          status: 'FAILED',
          step: 'PRECHECK_FAILED',
          errorMessage: job.errorMessage
        });
        return job;
      }

      // Step B: Source Inventory Snapshot
      job.status = 'BACKUP';
      job.step = 'Capturing pre-migration source snapshot';
      job.progressPercent = 15;
      job.updatedAt = new Date().toISOString();

      const snapshot = await captureSourceInventory(sourceSql);
      job.snapshot = snapshot;

      // Step C: Copying tables topologically
      job.status = 'COPYING';
      job.step = 'Transferring table records';
      job.progressPercent = 25;
      job.updatedAt = new Date().toISOString();

      if (job.preflight?.targetState === 'EXISTING_BUSINESS_DATA') {
        throw new Error('MIGRATION_ABORTED: Target database contains existing live business data. Clearing populated target is strictly forbidden.');
      }

      await copyTableRecordsTopologically(sourceSql, targetSql, (tableName, index, total) => {
        job.step = `Transferring ${tableName} (${index}/${total})`;
        job.progressPercent = 25 + Math.round((index / total) * 50);
        job.updatedAt = new Date().toISOString();
      });

      // Step D: Validation after import
      job.status = 'VALIDATING';
      job.step = 'Validating Target database records against Source';
      job.progressPercent = 80;
      job.updatedAt = new Date().toISOString();

      const validation = await validateTarget(sourceSql, targetSql, snapshot);
      job.validation = validation;

      if (!validation.passed) {
        job.status = 'ROLLBACK_REQUIRED';
        job.errorMessage = `Target validation failed: ${validation.details}`;
        job.updatedAt = new Date().toISOString();
        await this.logAudit({
          migrationJobId: job.id,
          initiatorUserId: job.initiator.userId,
          initiatorEmail: job.initiator.email,
          sourceEnv: resolveAppEnvironment(),
          targetEnv: resolveAppEnvironment(),
          sourceHostMasked: job.sourceHostMasked,
          targetHostMasked: job.targetHostMasked,
          appVersion: '1.0.0',
          sourceSchemaVersion: job.sourceSchemaVersion,
          targetSchemaVersion: job.targetSchemaVersion,
          status: 'ROLLBACK_REQUIRED',
          step: 'VALIDATION_FAILED',
          validationSummary: validation,
          errorMessage: job.errorMessage
        });
        return job;
      }

      job.status = 'READY_FOR_CUTOVER';
      job.step = 'Data copied and verified. Awaiting Super Admin cutover approval.';
      job.progressPercent = 90;
      job.updatedAt = new Date().toISOString();

      await this.logAudit({
        migrationJobId: job.id,
        initiatorUserId: job.initiator.userId,
        initiatorEmail: job.initiator.email,
        sourceEnv: resolveAppEnvironment(),
        targetEnv: resolveAppEnvironment(),
        sourceHostMasked: job.sourceHostMasked,
        targetHostMasked: job.targetHostMasked,
        appVersion: '1.0.0',
        sourceSchemaVersion: job.sourceSchemaVersion,
        targetSchemaVersion: job.targetSchemaVersion,
        status: 'READY_FOR_CUTOVER',
        step: 'READY_FOR_CUTOVER',
        validationSummary: validation,
        durationMs: Date.now() - startTime
      });

      return job;
    } catch (fatalErr: any) {
      job.status = 'FAILED';
      job.errorMessage = fatalErr.message;
      job.updatedAt = new Date().toISOString();
      return job;
    }
  }

  static executeCutover(
    jobId: string,
    initiator: { userId: string; email: string; role: string }
  ): Promise<MigrationJob> {
    if (!initiator || initiator.role !== 'SuperAdmin') {
      throw new Error('ACCESS_DENIED: Only SuperAdmin can execute database cutover.');
    }
    const job = activeJobs.get(jobId);
    if (!job) throw new Error(`Migration job ${jobId} not found.`);
    return executeCutover(job, initiator, d => this.logAudit(d));
  }

  static executeRollback(
    jobId: string,
    initiator: { userId: string; email: string; role: string },
    reason?: string
  ): Promise<MigrationJob> {
    if (!initiator || initiator.role !== 'SuperAdmin') {
      throw new Error('ACCESS_DENIED: Only SuperAdmin can execute database rollback.');
    }
    const job = activeJobs.get(jobId);
    if (!job) throw new Error(`Migration job ${jobId} not found.`);
    return executeRollback(job, initiator, d => this.logAudit(d), reason);
  }

  static getJobStatus(jobId: string): MigrationJob | undefined {
    return activeJobs.get(jobId);
  }

  static getJob(jobId: string): MigrationJob | undefined {
    return activeJobs.get(jobId);
  }

  static listJobs(): MigrationJob[] {
    return Array.from(activeJobs.values()).sort(
      (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
  }

  static cancelJob(jobId: string): boolean {
    const job = activeJobs.get(jobId);
    if (!job) return false;
    job.status = 'CANCELLED';
    job.step = 'Migration cancelled by Super Admin';
    job.updatedAt = new Date().toISOString();
    return true;
  }

  static async cancelMigration(jobId: string, initiator?: any): Promise<MigrationJob> {
    const job = activeJobs.get(jobId);
    if (!job) throw new Error(`Migration job ${jobId} not found.`);
    job.status = 'CANCELLED';
    job.step = 'Migration cancelled by Super Admin';
    job.updatedAt = new Date().toISOString();
    const resolvedUserId = initiator?.userId && initiator.userId !== 'system' ? initiator.userId : null;
    await this.logAudit({
      migrationJobId: jobId,
      initiatorUserId: resolvedUserId,
      initiatorEmail: initiator?.email || '',
      status: 'CANCELLED',
      step: 'CANCELLED'
    });
    return job;
  }

  static async logAudit(entry: any): Promise<void> {
    const record = {
      id: generateAuditLogId(),
      timestamp: new Date().toISOString(),
      ...entry
    };
    migrationAuditTrail.unshift(record);
    if (migrationAuditTrail.length > 100) migrationAuditTrail.pop();

    const sql = getNeonSql();
    if (sql) {
      const resolvedUserId =
        entry.initiatorUserId && entry.initiatorUserId !== 'system' ? entry.initiatorUserId : null;
      const username = entry.initiatorEmail || (resolvedUserId ? String(resolvedUserId) : 'System');
      try {
        await sql`
          INSERT INTO audit_logs (
            id, user_id, username, action, entity_type, entity_id,
            user_email, user_role, details, tenant_id, created_at, timestamp
          ) VALUES (
            ${record.id},
            ${resolvedUserId},
            ${username},
            ${entry.step || 'MIGRATION'},
            'database_migration',
            ${entry.migrationJobId || 'none'},
            ${entry.initiatorEmail || null},
            ${resolvedUserId ? 'SuperAdmin' : 'System'},
            ${JSON.stringify(entry)},
            'TNT-SYS-001',
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
          );
        `;
      } catch (err: any) {
        console.warn('[Migration Audit] Failed to record in PostgreSQL:', err.message);
      }
    }
  }

  static getAuditTrail(): any[] {
    return [...migrationAuditTrail];
  }
}
