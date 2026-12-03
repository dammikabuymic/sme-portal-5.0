import { Hono } from 'hono';
import { adaptHandler, isUseNeon, getNeonSql } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { getExecutedMigrations, MIGRATIONS, REQUIRED_SCHEMA_VERSION } from '../../database/migrations';
import { DatabaseMigrationService } from '../../services/databaseMigrationService';
import { createPostgresClient } from '../../database/connectionFactory';

export function registerDatabaseMigrationRoutes(router: Hono): void {
  /**
   * Super Admin: View Schema Migration Registry (Strictly Read-Only)
   */
  router.get('/db/migrations', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (_req, res) => {
    try {
      const neonSql = getNeonSql();
      const allMigrations = MIGRATIONS.map(m => ({ version: m.version, name: m.name }));
      
      if (!isUseNeon() || !neonSql) {
        return res.json({
          success: true,
          readOnly: true,
          httpExecutionDisabled: true,
          mode: 'IN_MEMORY_LOCAL',
          currentVersion: REQUIRED_SCHEMA_VERSION,
          totalMigrations: allMigrations.length,
          executedCount: allMigrations.length,
          pendingCount: 0,
          migrations: allMigrations.map(m => ({ ...m, status: 'APPLIED', executedAt: new Date().toISOString() }))
        });
      }

      const executed = await getExecutedMigrations(neonSql, { skipEnsure: true }).catch((err: any) => {
        const code = String(err?.code || '');
        const msg = String(err?.message || '').toLowerCase();
        if (code === '42P01' || msg.includes('does not exist') || msg.includes('no such table')) {
          return [];
        }
        throw err;
      });
      const sortedExecuted = [...executed].sort((a, b) => a.version.localeCompare(b.version));
      const executedMap = new Map(sortedExecuted.map(e => [e.version, e]));
      
      const statusList = allMigrations.map(m => {
        const rec = executedMap.get(m.version);
        return {
          version: m.version,
          name: m.name,
          status: rec ? 'APPLIED' : 'PENDING',
          executedAt: rec ? rec.executed_at : null,
          executionTimeMs: rec ? rec.execution_time_ms : null
        };
      });

      const currentVersion = sortedExecuted.length > 0 ? sortedExecuted[sortedExecuted.length - 1].version : '000';
      const pendingCount = statusList.filter(s => s.status === 'PENDING').length;

      return res.json({
        success: true,
        readOnly: true,
        httpExecutionDisabled: true,
        mode: 'NEON_POSTGRESQL',
        currentVersion,
        totalMigrations: allMigrations.length,
        executedCount: sortedExecuted.length,
        pendingCount,
        migrations: statusList
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to fetch migrations: ' + err.message });
    }
  }));

  /**
   * Super Admin: Legacy HTTP Migration Execution Endpoint (Permanently Disabled)
   * Schema migrations must be executed via the approved direct-connection CLI (`npm run db:migrate`).
   */
  router.post('/db/migrations/run', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (_req, res) => {
    return res.status(410).json({
      success: false,
      code: 'HTTP_MIGRATION_DISABLED',
      error: 'HTTP schema migration execution is disabled for security and transactional integrity. Execute migrations via the approved direct-connection CLI: npm run db:status -- --require-db followed by npm run db:migrate.',
      message: 'HTTP schema migration execution is disabled. Use `npm run db:migrate` via the approved operator CLI procedure.',
      cliProcedure: {
        status: 'npm run db:status -- --require-db',
        migrate: 'npm run db:migrate'
      }
    });
  }));

  /**
   * Super Admin: Run Pre-Flight Checks for Target Database (Read-Only Schema Verification)
   */
  router.post('/db/migration/preflight', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const sourceSql = getNeonSql();
      if (!sourceSql || !isUseNeon()) {
        return res.status(400).json({
          success: false,
          error: 'SOURCE_NOT_CONFIGURED: Active PostgreSQL source connection is required.'
        });
      }

      const { targetDatabaseUrl } = req.body || {};
      const targetUrl = targetDatabaseUrl || process.env.TARGET_DATABASE_URL;
      if (!targetUrl) {
        return res.status(400).json({
          success: false,
          error: 'TARGET_URL_REQUIRED: Please provide a valid target PostgreSQL connection string.'
        });
      }

      const targetSql = createPostgresClient(targetUrl);
      const preflight = await DatabaseMigrationService.runPreflight(
        sourceSql,
        targetSql,
        process.env.DATABASE_URL || process.env.NEON_DATABASE_URL,
        targetUrl,
        { skipTargetSchemaMigrations: true }
      );

      return res.json({
        success: true,
        preflight
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Preflight check failed: ' + err.message });
    }
  }));

  /**
   * Super Admin: Start Non-Destructive Migration Job
   */
  router.post('/db/migration/start', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const user = (req as any).user;
      const { targetDatabaseUrl } = req.body || {};
      const targetUrl = targetDatabaseUrl || process.env.TARGET_DATABASE_URL;
      if (!targetUrl) {
        return res.status(400).json({
          success: false,
          error: 'TARGET_URL_REQUIRED: Target connection string is required to start migration.'
        });
      }

      const job = await DatabaseMigrationService.createMigrationJob(
        { userId: user?.id || null, email: user?.email || '', role: user?.role || 'SuperAdmin' },
        targetUrl,
        undefined,
        { skipTargetSchemaMigrations: true }
      );

      DatabaseMigrationService.executeTransfer(job.id).catch(err => {
        console.error('[Migration Transfer Exception]', err);
      });

      return res.json({
        success: true,
        message: 'Database migration job initiated successfully.',
        job: {
          id: job.id,
          status: job.status,
          step: job.step,
          progressPercent: job.progressPercent,
          sourceHostMasked: job.sourceHostMasked,
          targetHostMasked: job.targetHostMasked,
          startedAt: job.startedAt
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to initiate migration: ' + err.message });
    }
  }));

  /**
   * Super Admin: Query Migration Job Status
   */
  router.get('/db/migration/jobs/:id', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const jobId = req.params?.id;
      const job = DatabaseMigrationService.getJob(jobId);
      if (!job) {
        return res.status(404).json({ success: false, error: 'Migration job not found.' });
      }

      return res.json({
        success: true,
        job: {
          id: job.id,
          status: job.status,
          step: job.step,
          progressPercent: job.progressPercent,
          sourceHostMasked: job.sourceHostMasked,
          targetHostMasked: job.targetHostMasked,
          sourceSchemaVersion: job.sourceSchemaVersion,
          targetSchemaVersion: job.targetSchemaVersion,
          preflight: job.preflight,
          snapshot: job.snapshot ? {
            snapshotId: job.snapshot.snapshotId,
            totalRows: job.snapshot.totalRows,
            tables: job.snapshot.tables
          } : undefined,
          validation: job.validation,
          startedAt: job.startedAt,
          updatedAt: job.updatedAt,
          completedAt: job.completedAt,
          errorMessage: job.errorMessage,
          cutoverApproved: job.cutoverApproved
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to retrieve job status: ' + err.message });
    }
  }));

  /**
   * Super Admin: Approve and Execute Controlled Cutover
   */
  router.post('/db/migration/jobs/:id/cutover', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const user = (req as any).user;
      const jobId = req.params?.id;

      const completedJob = await DatabaseMigrationService.executeCutover(jobId, {
        userId: user?.id || null,
        email: user?.email || '',
        role: user?.role || 'SuperAdmin'
      });

      return res.json({
        success: true,
        message: 'Controlled cutover completed successfully! Target database is now active.',
        job: {
          id: completedJob.id,
          status: completedJob.status,
          step: completedJob.step,
          progressPercent: completedJob.progressPercent,
          targetHostMasked: completedJob.targetHostMasked,
          completedAt: completedJob.completedAt
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Cutover execution failed: ' + err.message });
    }
  }));

  /**
   * Super Admin: Rollback Migration
   */
  router.post('/db/migration/jobs/:id/rollback', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const user = (req as any).user;
      const jobId = req.params?.id;
      const { reason } = req.body || {};

      const rolledBackJob = await DatabaseMigrationService.executeRollback(jobId, {
        userId: user?.id || null,
        email: user?.email || '',
        role: user?.role || 'SuperAdmin'
      }, reason || 'Super Admin initiated rollback');

      return res.json({
        success: true,
        message: 'Rollback completed. Source database remains authoritative.',
        job: {
          id: rolledBackJob.id,
          status: rolledBackJob.status,
          step: rolledBackJob.step,
          errorMessage: rolledBackJob.errorMessage
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Rollback failed: ' + err.message });
    }
  }));

  /**
   * Super Admin: Cancel In-Flight Migration
   */
  router.post('/db/migration/jobs/:id/cancel', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const user = (req as any).user;
      const jobId = req.params?.id;

      const cancelledJob = await DatabaseMigrationService.cancelMigration(jobId, {
        userId: user?.id || null,
        email: user?.email || '',
        role: user?.role || 'SuperAdmin'
      });

      return res.json({
        success: true,
        message: 'Migration job cancelled successfully.',
        job: {
          id: cancelledJob.id,
          status: cancelledJob.status,
          step: cancelledJob.step
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Cancellation failed: ' + err.message });
    }
  }));

  /**
   * Super Admin: Migration Audit History
   */
  router.get('/db/migration/history', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (_req, res) => {
    try {
      const history = DatabaseMigrationService.getAuditTrail();
      return res.json({
        success: true,
        count: history.length,
        history
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to retrieve migration audit logs: ' + err.message });
    }
  }));
}
