import { Hono } from 'hono';
import { getNeonSql, readDatabase, isUseNeon } from './kernel';
import { isProductionEnvironment, isMaintenanceMode, getMaintenanceReason, evaluateSiteSuspension } from './core/environment';
import { EdgeAuthService } from '../services/authService';
import { getRuntimeSchemaStatus } from './database/initDb';
import { createRequestSecrets } from './core/secrets';
import { syncEnvCredentialOverrides } from './services/iam/iamEnvOverride';

export function registerAppReadinessGuard(
  app: Hono,
  runAppDbInit: (contextEnv?: any) => Promise<void>
): void {
  app.use('*', async (c, next) => {
    // Fast path strictly for liveness: completely independent of database availability
    if (c.req.path === '/api/v1/live') {
      return c.json({ status: 'alive', timestamp: new Date().toISOString() });
    }

    const requestSecrets = (c.get('requestSecrets' as never) as Record<string, string> | undefined) || createRequestSecrets(c.env);

    // Ensure cold Cloudflare isolates initialize database connection (read-only schema verification; HTTP requests never run migrations)
    await runAppDbInit(requestSecrets);

    const runtimeSchema = getRuntimeSchemaStatus();

    if (c.req.path === '/api/v1/ready' || c.req.path === '/api/health' || c.req.path === '/api/v1/health') {
      return await next();
    }

    const isAuthEntryPath =
      c.req.path.startsWith('/api/v1/auth') ||
      c.req.path.startsWith('/api/auth') ||
      c.req.path.startsWith('/api/v1/csrlmp/auth');

    const isAuthLoginPath =
      isAuthEntryPath &&
      (c.req.path.endsWith('/login') || c.req.path.startsWith('/api/v1/csrlmp/auth'));

    if (
      isAuthEntryPath &&
      (!isProductionEnvironment(requestSecrets) || !runtimeSchema.checked || runtimeSchema.compatible)
    ) {
      await syncEnvCredentialOverrides(undefined, requestSecrets, {
        forceCheckDb: isAuthLoginPath,
        skipFactoryDefaultScan: true
      }).catch((err: any) => {
        console.warn('[AppGuards] Env credential sync warning:', err?.message || err);
      });
    }

    // If in production and Neon PostgreSQL is unavailable or schema is un-migrated, fail closed on business API routes
    const isExemptInfraRoute =
      c.req.path.startsWith('/api/health') ||
      c.req.path.startsWith('/api/v1/health') ||
      c.req.path.startsWith('/api/v1/ready') ||
      c.req.path.startsWith('/api/v1/live') ||
      c.req.path.startsWith('/api/installation') ||
      c.req.path.startsWith('/api/v1/installation') ||
      c.req.path.startsWith('/api/db') ||
      c.req.path.startsWith('/api/v1/db');

    if (isProductionEnvironment(requestSecrets) && c.req.path.startsWith('/api/') && !isExemptInfraRoute) {
      if (!isUseNeon() || !getNeonSql()) {
        return c.json({
          error: 'DATABASE_UNAVAILABLE',
          message: 'Authoritative Neon PostgreSQL database connection is unavailable in production.'
        }, 503);
      }

      const postInitSchema = getRuntimeSchemaStatus();
      if (postInitSchema.checked && !postInitSchema.compatible) {
        return c.json({
          error: 'SCHEMA_MIGRATION_REQUIRED',
          message: `Database schema version '${postInitSchema.recordedVersion}' is behind required version '${postInitSchema.requiredVersion}'. Run 'npm run db:migrate' before serving production traffic.`,
          recordedVersion: postInitSchema.recordedVersion,
          requiredVersion: postInitSchema.requiredVersion,
          pendingVersions: postInitSchema.pendingVersions
        }, 503);
      }
    }

    return await next();
  });
}

export function registerAppErrorAndOperationalGuards(app: Hono): void {
  // Production Safe Global Error Handler (Sanitizes stack traces & credentials)
  app.onError((err, c) => {
    console.error('[Application Error]', err.message || err);
    const reqSecrets = (c.get('requestSecrets' as never) as Record<string, any> | undefined) || (c.env as Record<string, any> | undefined);
    const isProd = isProductionEnvironment(reqSecrets);
    return c.json({
      success: false,
      error: isProd ? 'INTERNAL_SERVER_ERROR' : err.message,
      message: isProd ? 'An unexpected server error occurred. Please contact system support.' : err.message
    }, 500);
  });

  // Storefront & Operational Suspension Guard (Guarded installation-level suspension - Requirement J)
  app.use('/api/*', async (c, next) => {
    const path = c.req.path;
    const isExempt =
      path.startsWith('/api/v1/live') ||
      path.startsWith('/api/v1/ready') ||
      path.startsWith('/api/health') ||
      path.startsWith('/api/v1/health') ||
      path.startsWith('/api/v1/auth') ||
      path.startsWith('/api/auth') ||
      path.startsWith('/api/v1/installation') ||
      path.startsWith('/api/installation') ||
      path.startsWith('/api/v1/site/suspension') ||
      path.startsWith('/api/site/suspension') ||
      path.startsWith('/api/v1/config/system') ||
      path.startsWith('/api/config/system');

    if (!isExempt) {
      // Allow authorized Super Admin owner recovery and management operations to bypass suspension
      const authHeader = c.req.header('Authorization');
      let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : undefined;
      if (!token) {
        const cookieHeader = c.req.header('cookie') || '';
        const match = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
        if (match) token = match[1];
      }
      if (token) {
        try {
          const reqSecrets = (c.get('requestSecrets' as never) as Record<string, any> | undefined) || (c.env as Record<string, any> | undefined);
          const user = await EdgeAuthService.verifyToken(token, reqSecrets);
          if (user && user.role === 'SuperAdmin') {
            return await next();
          }
        } catch {}
      }

      let db: any = null;
      try {
        db = readDatabase();
      } catch {
        // In production without Neon connected, business routes fail closed downstream
        return await next();
      }

      const suspensionEval = evaluateSiteSuspension(db?.config?.siteSuspension, db?.config?.storefrontDisabled);
      if (suspensionEval.isSuspended) {
        return c.json({
          success: false,
          error: 'SITE_SUSPENDED',
          message: suspensionEval.notice,
          suspension: {
            mode: suspensionEval.mode,
            title: suspensionEval.title,
            notice: suspensionEval.notice,
            endTime: suspensionEval.endTime,
            timezone: suspensionEval.timezone
          }
        }, 503);
      }
    }
    return await next();
  });

  // System Maintenance Mode Guard (Enforces read-only state during database migration cutovers)
  app.use('/api/*', async (c, next) => {
    if (isMaintenanceMode()) {
      const path = c.req.path;
      const method = c.req.method;
      const isExempt = path.includes('/db') || path.includes('/auth') || path.includes('/health') || path.includes('/live') || path.includes('/ready');
      if (!isExempt && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        return c.json({
          success: false,
          error: 'MAINTENANCE_MODE',
          message: getMaintenanceReason() || 'Scheduled database migration cutover in progress. Write operations are temporarily suspended.'
        }, 503);
      }
    }
    return await next();
  });
}
