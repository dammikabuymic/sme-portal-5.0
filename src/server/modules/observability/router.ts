import { Hono } from 'hono';
import { isProductionEnvironment, getInstallationIdentity, isMaintenanceMode } from '../../core/environment';
import { createRequestSecrets } from '../../core/secrets';
import { 
  MIGRATIONS, 
  REQUIRED_SCHEMA_VERSION, 
  compareSchemaVersions, 
  getExecutedMigrations 
} from '../../database/migrations';
import { 
  isUseNeon, 
  getNeonSql, 
  getCachedDb, 
  getMemoryCachedDb 
} from '../../kernel';
import { getPoolMetrics } from '../../database/connectionFactory';

export const getHealthStatus = async (c: any) => {
  c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  c.header('Pragma', 'no-cache');
  const reqEnv = c.get('requestSecrets') || createRequestSecrets(c.env);
  const isProd = isProductionEnvironment(reqEnv);
  const isDbRequired = isProd || Boolean(reqEnv.NEON_DATABASE_URL || reqEnv.DATABASE_URL || reqEnv.REQUIRE_DB === 'true');
  const mem = typeof process !== 'undefined' && process.memoryUsage ? process.memoryUsage() : { rss: 0, heapUsed: 0 };
  const uptime = typeof process !== 'undefined' && process.uptime ? process.uptime() : 0;
  const activeMigrationVersion = MIGRATIONS[MIGRATIONS.length - 1]?.version || '019';
  let recordedMigrationVersion = activeMigrationVersion;
  let migrationsStatus = 'up_to_date';

  let dbConnected = false;
  let dbError: string | undefined;

  if (isUseNeon() && getNeonSql()) {
    try {
      const sql = getNeonSql();
      const ping = await sql`SELECT 1 as ping`;
      dbConnected = Boolean(ping && ping.length > 0);
      if (dbConnected) {
        try {
          const executed = await getExecutedMigrations(sql, { skipEnsure: true });
          if (executed.length > 0) {
            recordedMigrationVersion = executed[executed.length - 1].version;
          } else {
            recordedMigrationVersion = '000';
          }
          const comp = compareSchemaVersions(recordedMigrationVersion, REQUIRED_SCHEMA_VERSION);
          migrationsStatus = comp.compatible ? 'up_to_date' : 'pending_migrations';
        } catch (regErr: any) {
          migrationsStatus = 'registry_check_failed';
          dbError = 'Migration registry verification failed: ' + (regErr.message || regErr);
        }
      }
    } catch (err: any) {
      dbConnected = false;
      migrationsStatus = 'unavailable';
      recordedMigrationVersion = '000';
      dbError = err.message;
    }
  } else if (!isDbRequired) {
    dbConnected = !!(getCachedDb() || getMemoryCachedDb());
    if (!dbConnected) {
      migrationsStatus = 'unavailable';
      recordedMigrationVersion = '000';
    }
  } else {
    dbConnected = false;
    migrationsStatus = 'unavailable';
    recordedMigrationVersion = '000';
    dbError = 'Authoritative database connection is unavailable.';
  }

  const isHealthy = dbConnected && migrationsStatus === 'up_to_date';
  const statusCode = isHealthy ? 200 : 503;

  const identity = getInstallationIdentity(undefined, reqEnv);

  return c.json({
    status: isHealthy ? 'ok' : 'unhealthy',
    version: identity.appVersion,
    installationId: identity.installationId,
    installation_id: identity.installationId,
    environment: identity.environment,
    uptimeSeconds: Math.floor(uptime),
    database: {
      type: isUseNeon() ? 'Neon Serverless PostgreSQL' : (isDbRequired ? 'Unavailable' : 'Local In-Memory Cache'),
      useNeon: isUseNeon(),
      connected: dbConnected,
      error: dbError,
      connectionPool: getPoolMetrics() || { active: dbConnected, mode: 'multiplexed_http_ws' }
    },
    migrations: {
      status: migrationsStatus,
      currentVersion: recordedMigrationVersion,
      recordedVersion: recordedMigrationVersion,
      requiredVersion: REQUIRED_SCHEMA_VERSION
    },
    memory: { rssMb: Math.round(mem.rss / 1024 / 1024), heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024) },
    timestamp: new Date().toISOString()
  }, statusCode);
};

export function registerObservabilityRoutes(app: Hono<any>): void {
  app.get('/api/health', getHealthStatus);
  app.get('/api/v1/health', getHealthStatus);
  app.get('/api/v1/installation', async (c) => {
    const reqEnv = c.get('requestSecrets') || createRequestSecrets(c.env);
    const identity = getInstallationIdentity(undefined, reqEnv);
    const isProd = isProductionEnvironment(reqEnv);
    const isDbRequired = isProd || Boolean(reqEnv.NEON_DATABASE_URL || reqEnv.DATABASE_URL || reqEnv.REQUIRE_DB === 'true');
    const dbConnected = Boolean(isUseNeon() && getNeonSql());
    let schemaCompatible = !isDbRequired;

    if (dbConnected && getNeonSql()) {
      try {
        const sql = getNeonSql();
        const executed = await getExecutedMigrations(sql, { skipEnsure: true });
        const recorded = executed.length > 0 ? executed[executed.length - 1].version : '000';
        schemaCompatible = compareSchemaVersions(recorded, REQUIRED_SCHEMA_VERSION).compatible;
      } catch {
        schemaCompatible = false;
      }
    }

    const isHealthyAndReady = (!isDbRequired || dbConnected) && schemaCompatible;

    return c.json({
      success: true,
      installation_id: identity.installationId,
      installationId: identity.installationId,
      application_version: identity.appVersion,
      appVersion: identity.appVersion,
      api_version: 'v1',
      apiVersion: 'v1',
      database_status: dbConnected ? 'CONNECTED' : (isDbRequired ? 'UNAVAILABLE' : 'LOCAL_CACHE'),
      application_status: isMaintenanceMode() ? 'MAINTENANCE' : 'ACTIVE',
      configured_industry: identity.configuredIndustry,
      configuredIndustry: identity.configuredIndustry,
      configured_language: identity.configuredLanguage,
      configuredLanguage: identity.configuredLanguage,
      configured_languages: ['en', 'si', 'ta'],
      configuredLanguages: ['en', 'si', 'ta'],
      configured_plan: identity.configuredPlan,
      configuredPlan: identity.configuredPlan,
      environment: identity.environment,
      tenant_id: identity.tenantId,
      health_status: isHealthyAndReady ? 'healthy' : 'unhealthy',
      readiness_status: isHealthyAndReady ? 'ready' : 'not_ready',
      schema_compatible: schemaCompatible,
      timestamp: new Date().toISOString()
    });
  });
  app.get('/api/installation', async (c) => c.redirect('/api/v1/installation'));
  app.get('/api/v1/live', (c) => c.json({ status: 'alive', timestamp: new Date().toISOString() }));
  app.get('/api/v1/ready', async (c) => {
    const reqEnv = c.get('requestSecrets') || createRequestSecrets(c.env);
    const isProd = isProductionEnvironment(reqEnv);
    const isDbRequired = isProd || Boolean(reqEnv.NEON_DATABASE_URL || reqEnv.DATABASE_URL || reqEnv.REQUIRE_DB === 'true');
    const requiredVersion = REQUIRED_SCHEMA_VERSION;

    if (isDbRequired) {
      if (!isUseNeon() || !getNeonSql()) {
        return c.json({
          status: 'not_ready',
          databaseReady: false,
          schemaCompatible: false,
          message: 'Authoritative PostgreSQL connection is unavailable.'
        }, 503);
      }
      try {
        const sql = getNeonSql();
        await sql`SELECT 1 as ping`;
        
        const executed = await getExecutedMigrations(sql, { skipEnsure: true });
        const recordedVersion = executed.length > 0 ? executed[executed.length - 1].version : '000';
        const comparison = compareSchemaVersions(recordedVersion, requiredVersion);

        if (!comparison.compatible) {
          return c.json({
            status: 'not_ready',
            databaseReady: true,
            schemaCompatible: false,
            recordedVersion,
            requiredVersion,
            pendingVersions: comparison.pendingVersions,
            message: `Database migration version mismatch: recorded version ${recordedVersion} is behind required version ${requiredVersion}.`
          }, 503);
        }

        return c.json({
          status: 'ready',
          databaseReady: true,
          schemaCompatible: true,
          migrationVersion: recordedVersion,
          recordedVersion,
          requiredVersion,
          timestamp: new Date().toISOString()
        }, 200);
      } catch (err: any) {
        return c.json({
          status: 'not_ready',
          databaseReady: false,
          schemaCompatible: false,
          message: 'Authoritative PostgreSQL database ping or schema check failed: ' + err.message
        }, 503);
      }
    }

    // Non-production environment without database requirement
    if (isUseNeon() && getNeonSql()) {
      try {
        const sql = getNeonSql();
        await sql`SELECT 1 as ping`;
        const executed = await getExecutedMigrations(sql, { skipEnsure: true });
        const recordedVersion = executed.length > 0 ? executed[executed.length - 1].version : '000';
        const comparison = compareSchemaVersions(recordedVersion, requiredVersion);

        if (!comparison.compatible) {
          return c.json({
            status: 'not_ready',
            databaseReady: true,
            schemaCompatible: false,
            recordedVersion,
            requiredVersion,
            pendingVersions: comparison.pendingVersions,
            message: `Database migration version mismatch: recorded version ${recordedVersion} is behind required version ${requiredVersion}.`
          }, 503);
        }

        return c.json({
          status: 'ready',
          databaseReady: true,
          schemaCompatible: true,
          migrationVersion: recordedVersion,
          recordedVersion,
          requiredVersion,
          timestamp: new Date().toISOString()
        }, 200);
      } catch (err: any) {
        return c.json({
          status: 'not_ready',
          databaseReady: false,
          schemaCompatible: false,
          message: 'PostgreSQL database check failed: ' + err.message
        }, 503);
      }
    }

    const dbInitialized = !!(getCachedDb() || getMemoryCachedDb());
    if (!dbInitialized) {
      return c.json({ status: 'not_ready', message: 'Database state initialization pending' }, 503);
    }
    return c.json({
      status: 'ready',
      databaseReady: true,
      schemaCompatible: true,
      migrationVersion: requiredVersion,
      recordedVersion: requiredVersion,
      requiredVersion,
      timestamp: new Date().toISOString()
    }, 200);
  });
}
