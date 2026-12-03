if (typeof process === 'undefined') {
  (globalThis as any).process = {
    env: {},
    release: { name: 'cloudflare' },
    cwd: () => '.'
  };
}

import { Hono } from 'hono';
import {
  initDatabase,
  InitDatabaseOptions,
  resetRuntimeSchemaStatus,
  getRuntimeSchemaStatus,
  getLastDbInitError,
  setLastDbInitError,
  sanitizeDbErrorMessage
} from './database/initDb';
import { clearLastRelationalSyncError } from './database/relationalSync';
import { isUseNeon, getCachedDb } from './kernel';
import { createMediaRouter } from './modules/media/router';
import { createTranslationRouter } from './modules/translation/router';
import { createConfigRouter } from './modules/config/router';
import { createCsrlmpRouter } from './modules/csrlmp/router';
import { createAuthRouter } from './modules/auth/router';
import { createDatabaseRouter } from './modules/database/router';
import { createCouponsRouter } from './modules/coupons/router';
import { createRegistryRouter } from './modules/registry/router';
import { createWebhookRouter } from './modules/webhooks/router';
import { createCommerceRouter } from './modules/commerce/router';
import { createCustomersRouter } from './modules/customers/router';
import { createOrdersRouter } from './modules/orders/router';
import { createCentralRouter } from './modules/central/router';
import { createThemeRouter } from './modules/theme/router';
import { createIndustryRouter } from './modules/industry/router';
import { createAuditRouter } from './modules/audit/router';
import { createStaffRouter } from './modules/staff/router';
import { createTransactionsRouter } from './modules/transactions/router';
import { createOnboardingRouter } from './modules/onboarding/router';
import { createSupportRouter } from './modules/support/router';
import { createCommunicationsRouter } from './modules/communications/router';
import { initializeDotenv } from './core/secrets';
import { registerObservabilityRoutes } from './modules/observability/router';
import { registerAppSecurityMiddleware } from './appSecurityMiddleware';
import { registerAppReadinessGuard, registerAppErrorAndOperationalGuards } from './appGuardsMiddleware';

let dbInitPromise: Promise<void> | null = null;
let dbInitSucceeded = false;

export { getLastDbInitError };

export function resetDbInitializationState(): void {
  dbInitPromise = null;
  dbInitSucceeded = false;
  setLastDbInitError(null);
  clearLastRelationalSyncError();
  resetRuntimeSchemaStatus();
}

export function ensureDbInitialized(contextEnv?: any, initOptions?: InitDatabaseOptions): Promise<void> {
  const schemaStatus = getRuntimeSchemaStatus();
  const neonReady = !isUseNeon() || Boolean(getCachedDb());
  if (dbInitSucceeded && (!schemaStatus.checked || schemaStatus.compatible) && neonReady) {
    return Promise.resolve();
  }
  if (!dbInitPromise) {
    dbInitSucceeded = false;
    dbInitPromise = (async () => {
      try {
        await initializeDotenv();
        await initDatabase(contextEnv, initOptions);
        const postSchema = getRuntimeSchemaStatus();
        const postNeonReady = !isUseNeon() || Boolean(getCachedDb());
        if ((!postSchema.checked || postSchema.compatible) && postNeonReady) {
          dbInitSucceeded = true;
          setLastDbInitError(null);
        } else {
          dbInitSucceeded = false;
          dbInitPromise = null;
        }
      } catch (err: any) {
        dbInitSucceeded = false;
        dbInitPromise = null; // Allow subsequent readiness probes to recover if DB comes online
        const sanitizedErr = sanitizeDbErrorMessage(err?.message || err);
        setLastDbInitError(sanitizedErr);
        console.error('[Ceylon Organics] Background database initialization failed:', sanitizedErr);
      }
    })();
  }
  return dbInitPromise;
}

export interface CreateAppOptions {
  initDb?: (contextEnv?: any) => Promise<void>;
}

export function createApp(options?: CreateAppOptions): Hono {
  const app = new Hono();
  let instanceDbInitPromise: Promise<void> | null = null;
  let instanceDbInitSucceeded = false;
  const runAppDbInit = async (contextEnv?: any): Promise<void> => {
    if (!options?.initDb) {
      return ensureDbInitialized(contextEnv, { invocationSource: 'http_request' });
    }
    if (instanceDbInitSucceeded) return;
    if (!instanceDbInitPromise) {
      instanceDbInitPromise = (async () => {
        try {
          await options.initDb!(contextEnv);
          instanceDbInitSucceeded = true;
        } catch (err: any) {
          instanceDbInitSucceeded = false;
          instanceDbInitPromise = null;
          console.error('[Ceylon Organics] Instance database initialization failed:', err?.message || err);
        }
      })();
    }
    return instanceDbInitPromise;
  };

  registerAppSecurityMiddleware(app);
  registerAppReadinessGuard(app, runAppDbInit);

  // Mount Health, Installation, Liveness, and Readiness Observability Endpoints
  registerObservabilityRoutes(app);

  registerAppErrorAndOperationalGuards(app);

  // Mount Modular Sub-Routers (dual /api/v1 and /api prefixes for consistent URL resolution)
  app.route('/api/v1/auth', createAuthRouter());
  app.route('/api/auth', createAuthRouter());
  app.route('/api/v1', createAuthRouter());
  app.route('/api', createAuthRouter());
  app.route('/api/v1', createMediaRouter());
  app.route('/api', createMediaRouter());
  app.route('/api/v1', createTranslationRouter());
  app.route('/api', createTranslationRouter());
  app.route('/api', createConfigRouter());
  app.route('/api', createCsrlmpRouter());
  app.route('/api', createDatabaseRouter());
  app.route('/api/v1', createDatabaseRouter());
  app.route('/api/v1', createCouponsRouter());
  app.route('/api', createCouponsRouter());
  app.route('/api/v1', createRegistryRouter());
  app.route('/api', createRegistryRouter());
  app.route('/api/v1/webhooks', createWebhookRouter());
  app.route('/api/webhooks', createWebhookRouter());
  app.route('/api/v1', createCommerceRouter());
  app.route('/api', createCommerceRouter());
  app.route('/api/v1', createCustomersRouter());
  app.route('/api', createCustomersRouter());
  app.route('/api/v1', createOrdersRouter());
  app.route('/api', createOrdersRouter());
  app.route('/api/v1', createConfigRouter());
  app.route('/api/v1', createCentralRouter());
  app.route('/api', createCentralRouter());
  app.route('/api/v1', createThemeRouter());
  app.route('/api', createThemeRouter());
  app.route('/api/v1', createIndustryRouter());
  app.route('/api', createIndustryRouter());
  app.route('/api/v1', createAuditRouter());
  app.route('/api', createAuditRouter());
  app.route('/api/v1', createStaffRouter());
  app.route('/api', createStaffRouter());
  app.route('/api/v1', createTransactionsRouter());
  app.route('/api', createTransactionsRouter());
  app.route('/api/v1', createOnboardingRouter());
  app.route('/api', createOnboardingRouter());
  app.route('/api/v1', createSupportRouter());
  app.route('/api', createSupportRouter());
  app.route('/api/v1', createCommunicationsRouter());
  app.route('/api', createCommunicationsRouter());

  return app;
}

export const app = createApp();
export default app;
