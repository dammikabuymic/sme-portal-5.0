import { Hono } from 'hono';
import {
  adaptHandler,
  readDatabase,
  writeDatabase,
  isUseNeon,
  getNeonSql,
  setCachedDb,
  setMemoryCachedDb
} from '../../kernel';
import { ensureTemplateSettings } from '../../../utils/templateHelper';
import { seedNeonRelationalTables } from './seedNeonRelational';
import { EdgeAuthService } from '../../../services/authService';
import {
  getExecutedMigrations,
  MIGRATIONS,
  REQUIRED_SCHEMA_VERSION,
  compareSchemaVersions
} from '../../database/migrations';
import { DatabaseMigrationService } from '../../services/databaseMigrationService';
import { getInstallationIdentity, maskDatabaseConnectionString } from '../../core/environment';
import { testDatabaseConnection, createPostgresClient } from '../../database/connectionFactory';
import { IndustrySeedService } from '../../services/industrySeedService';
import { tenantContextMiddleware, requireOnboardingCompleted, TenantContext } from '../../middleware/tenantGuard';
import { provisionNewVendorInstallation } from '../../services/tenantProvisioningService';

export function registerDatabaseDiagnosticsRoutes(router: Hono<any>): void {
  router.get('/db/integrity', EdgeAuthService.middleware('MerchantAdmin'), async (c) => {
    try {
      const db = readDatabase();
      const neonSql = getNeonSql();
      const useNeon = Boolean(isUseNeon() && neonSql);

      const prods = (db.products || []).filter((p: any) => !p.tenantId?.startsWith('test-') && !p.tenantId?.startsWith('tenant-'));
      const cats = db.categories || [];
      const ords = db.orders || [];
      const custs = db.customers || [];
      const staffList = db.staff || [];

      const seenSkus = new Set<string>();
      let duplicateProducts = 0;
      let garbageProducts = 0;
      for (const p of prods) {
        if (!p.id || !p.name || (!p.price && p.price !== 0)) garbageProducts++;
        if (p.sku) {
          if (seenSkus.has(p.sku)) duplicateProducts++;
          else seenSkus.add(p.sku);
        }
      }

      const seenEmails = new Set<string>();
      let duplicateCustomers = 0;
      let garbageCustomers = 0;
      for (const cust of custs) {
        if (!cust.id || !cust.email) garbageCustomers++;
        if (cust.email) {
          const normEmail = cust.email.toLowerCase().trim();
          if (seenEmails.has(normEmail)) duplicateCustomers++;
          else seenEmails.add(normEmail);
        }
      }

      const isHealthy = duplicateProducts === 0 && duplicateCustomers === 0 && garbageProducts === 0 && garbageCustomers === 0;

      return c.json({
        status: isHealthy ? 'HEALTHY' : 'ACTION_REQUIRED',
        useNeon,
        stats: {
          products: prods.length,
          categories: cats.length,
          orders: ords.length,
          customers: custs.length,
          staff: staffList.length
        },
        integrityChecks: {
          duplicateCustomers,
          duplicateProducts,
          garbageCustomers,
          garbageProducts
        }
      });
    } catch (err: any) {
      return c.json({ error: 'FAILED_TO_CHECK_INTEGRITY', message: err.message }, 500);
    }
  });

  router.post('/db/integrity/sweep', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    try {
      const tenant = (c as any).get('tenant') as TenantContext | undefined;
      const caller = (c as any).get('jwtPayload') || (c as any).get('user');
      const isSuperAdmin = caller?.role === 'SuperAdmin';
      const tenantId = tenant?.id || caller?.tenantId || 'default-tenant';
      const result = await IndustrySeedService.sweepDuplicateOrOrphanedData(tenantId, { authorizedBySuperAdmin: isSuperAdmin });
      const freshDb = readDatabase();
      return c.json({
        success: true,
        message: result.message,
        data: freshDb
      });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FAILED_TO_SWEEP_INTEGRITY';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  router.post('/db/integrity/seed', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    try {
      const tenant = (c as any).get('tenant') as TenantContext | undefined;
      const caller = (c as any).get('jwtPayload') || (c as any).get('user');
      const isSuperAdmin = caller?.role === 'SuperAdmin';
      const tenantId = tenant?.id || caller?.tenantId || 'default-tenant';
      const db = readDatabase();
      const activeIndustry = db.config?.industry || 'spices_condiments';
      const result = await IndustrySeedService.restoreSampleData(tenantId, activeIndustry, { authorizedBySuperAdmin: isSuperAdmin });
      const freshDb = readDatabase();
      return c.json({
        success: true,
        message: result.message || `Test sample catalog generated for industry '${activeIndustry}'. Live commercial data preserved.`,
        data: freshDb
      });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FAILED_TO_SEED_INTEGRITY';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }
  });

  router.post('/db/seed', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const isProd = process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production';
      if (isProd && !process.env.ALLOW_DISPOSABLE_SEED_IN_PROD) {
        return res.status(403).json({
          error: 'DESTRUCTIVE_SEED_BLOCKED',
          message: 'Destructive table truncation via POST /api/db/seed is strictly prohibited in production to protect business records. Use industry-switching APIs instead.'
        });
      }

      const neonSql = getNeonSql();
      const currentDb = readDatabase();

      const seedRelational = isUseNeon() && neonSql ? true : false;
      let relationalResult = null;

      if (seedRelational) {
        relationalResult = await seedNeonRelationalTables(neonSql, currentDb, { force: false });
      }

      const seedTemplateConfig = ensureTemplateSettings(currentDb);
      await writeDatabase(seedTemplateConfig);
      setCachedDb(seedTemplateConfig);
      setMemoryCachedDb(seedTemplateConfig);

      return res.json({
        success: true,
        message: seedRelational
          ? (relationalResult?.skipped
              ? 'Relational tables already populated; repetitive seed skipped.'
              : 'Neon PostgreSQL relational tables & local cache seeded successfully.')
          : 'Local database seeded with baseline templates.',
        relationalResult
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }));

  router.get('/db/schema/status', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const neonSql = getNeonSql();
      const identity = getInstallationIdentity(REQUIRED_SCHEMA_VERSION);
      let dbHealth = 'OFFLINE';
      let latencyMs = 0;
      let executedMigrationsCount = 0;
      let currentDbVersion = '000';

      if (isUseNeon() && neonSql) {
        const start = Date.now();
        const health = await testDatabaseConnection(neonSql);
        latencyMs = Date.now() - start;
        dbHealth = health.reachable ? 'HEALTHY' : 'DEGRADED';

        try {
          const executed = await getExecutedMigrations(neonSql, { skipEnsure: true });
          executedMigrationsCount = executed.length;
          if (executed.length > 0) {
            currentDbVersion = executed[executed.length - 1].version;
          }
        } catch {
          currentDbVersion = '000';
        }
      } else {
        dbHealth = 'IN_MEMORY';
        executedMigrationsCount = MIGRATIONS.length;
        currentDbVersion = REQUIRED_SCHEMA_VERSION;
      }

      const activeJobsList = DatabaseMigrationService.listJobs();
      const latestJob = activeJobsList.length > 0 ? {
        id: activeJobsList[0].id,
        status: activeJobsList[0].status,
        step: activeJobsList[0].step,
        progressPercent: activeJobsList[0].progressPercent,
        startedAt: activeJobsList[0].startedAt,
        updatedAt: activeJobsList[0].updatedAt
      } : null;

      return res.json({
        success: true,
        installationId: identity.installationId,
        tenantId: identity.tenantId,
        environment: identity.environment,
        appVersion: identity.appVersion,
        requiredSchemaVersion: identity.requiredSchemaVersion,
        currentSchemaVersion: currentDbVersion,
        databaseStatus: dbHealth,
        latencyMs,
        providerType: identity.providerType,
        databaseHostMasked: identity.databaseHostMasked,
        maintenanceMode: identity.maintenanceMode,
        maintenanceReason: identity.maintenanceReason,
        executedMigrationsCount,
        latestMigrationJob: latestJob,
        health: identity.maintenanceMode ? 'MAINTENANCE' : (dbHealth === 'HEALTHY' ? 'OK' : 'DEGRADED'),
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to retrieve database status: ' + err.message });
    }
  }));

  router.get('/db/environment', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const neonSql = getNeonSql();
      let currentDbVersion = '000';
      if (isUseNeon() && neonSql) {
        try {
          const executed = await getExecutedMigrations(neonSql, { skipEnsure: true });
          if (executed.length > 0) currentDbVersion = executed[executed.length - 1].version;
        } catch {}
      } else {
        currentDbVersion = REQUIRED_SCHEMA_VERSION;
      }

      const identity = getInstallationIdentity(currentDbVersion);
      return res.json({
        success: true,
        identity: {
          ...identity,
          currentSchemaVersion: currentDbVersion,
          migrationsTotal: MIGRATIONS.length
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to retrieve environment details: ' + err.message });
    }
  }));

  router.post('/db/provision-vendor', EdgeAuthService.middleware('SuperAdmin'), async (c) => {
    try {
      const caller = (c as any).get('user');
      const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
      const body = await c.req.json().catch(() => ({}));
      const result = await provisionNewVendorInstallation({
        tenantId: body.tenantId,
        storeName: body.storeName || body.name,
        planType: body.planType,
        merchantAdmin: body.merchantAdmin,
        actorId: caller?.id ? String(caller.id) : undefined,
        actorEmail: caller?.email ? String(caller.email) : undefined,
        actorRole: caller?.role ? String(caller.role) : undefined,
        secrets: reqSecrets
      });

      if (!result.success) {
        const status =
          result.code === 'DATABASE_UNAVAILABLE' || result.code === 'TRANSACTION_UNAVAILABLE'
            ? 503
            : result.code === 'TENANT_ALREADY_EXISTS' || result.code === 'ADMIN_EMAIL_ALREADY_EXISTS'
              ? 409
              : 400;
        return c.json(result, status as any);
      }

      return c.json(result, 201);
    } catch (err: any) {
      const status = err?.code === 'TRANSACTION_UNAVAILABLE' || err?.code === 'DATABASE_UNAVAILABLE' ? 503 : 500;
      return c.json({ success: false, code: err?.code, error: 'Vendor provisioning failed: ' + err.message }, status as any);
    }
  });

  // Read-only probe for verifying a newly configured Neon/PostgreSQL URL (schema version & seed presence)
  router.post('/db/inspect-target', EdgeAuthService.middleware('SuperAdmin'), async (c) => {
    try {
      const body = await c.req.json().catch(() => ({}));
      const rawUrl = String(body?.databaseUrl || body?.neonDatabaseUrl || '').trim();
      if (!rawUrl || (!rawUrl.startsWith('postgres://') && !rawUrl.startsWith('postgresql://'))) {
        return c.json({
          success: false,
          code: 'INVALID_DATABASE_URL',
          error: 'Database URL must start with postgres:// or postgresql://'
        }, 400);
      }

      const hostMasked = maskDatabaseConnectionString(rawUrl);
      const targetSql = createPostgresClient(rawUrl);
      const health = await testDatabaseConnection(targetSql);

      if (!health.reachable) {
        return c.json({
          success: true,
          reachable: false,
          hostMasked,
          latencyMs: health.latencyMs,
          error: (health.error || 'Database unreachable').replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, 'postgresql://***@***'),
          currentSchemaVersion: '000',
          requiredSchemaVersion: REQUIRED_SCHEMA_VERSION,
          schemaCompatible: false,
          pendingVersionsCount: MIGRATIONS.length,
          seeded: false,
          needsBootstrap: true
        });
      }

      let currentSchemaVersion = '000';
      try {
        const executed = await getExecutedMigrations(targetSql, { skipEnsure: true });
        if (executed.length > 0) {
          const sorted = [...executed].sort((a, b) => a.version.localeCompare(b.version));
          currentSchemaVersion = sorted[sorted.length - 1].version;
        }
      } catch {
        currentSchemaVersion = '000';
      }

      const comparison = compareSchemaVersions(currentSchemaVersion, REQUIRED_SCHEMA_VERSION);
      const safeCount = async (tableName: string): Promise<number> => {
        try {
          if (tableName === 'products') {
            const rows = await targetSql`SELECT COUNT(*)::int AS c FROM products`;
            return Number(rows?.[0]?.c || 0);
          }
          if (tableName === 'categories') {
            const rows = await targetSql`SELECT COUNT(*)::int AS c FROM categories`;
            return Number(rows?.[0]?.c || 0);
          }
          if (tableName === 'site_templates') {
            const rows = await targetSql`SELECT COUNT(*)::int AS c FROM site_templates`;
            return Number(rows?.[0]?.c || 0);
          }
          if (tableName === 'industries') {
            const rows = await targetSql`SELECT COUNT(*)::int AS c FROM industries`;
            return Number(rows?.[0]?.c || 0);
          }
          return 0;
        } catch {
          return 0;
        }
      };

      const [products, categories, siteTemplates, industries] = await Promise.all([
        safeCount('products'),
        safeCount('categories'),
        safeCount('site_templates'),
        safeCount('industries')
      ]);

      const seeded = products > 0 && categories > 0 && siteTemplates > 0 && industries > 0;
      const needsBootstrap = !comparison.compatible || !seeded;

      return c.json({
        success: true,
        reachable: true,
        hostMasked,
        latencyMs: health.latencyMs,
        databaseName: health.databaseName,
        currentSchemaVersion,
        requiredSchemaVersion: REQUIRED_SCHEMA_VERSION,
        schemaCompatible: comparison.compatible,
        pendingVersionsCount: comparison.pendingVersions.length,
        pendingVersions: comparison.pendingVersions,
        seeded,
        tableCounts: { products, categories, siteTemplates, industries },
        needsBootstrap
      });
    } catch (err: any) {
      return c.json({
        success: false,
        error: String(err?.message || 'Failed to inspect target database').replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, 'postgresql://***@***')
      }, 500);
    }
  });
}
