import { Hono } from 'hono';
import {
  adaptHandler,
  readDatabase,
  writeDatabase,
  setCachedDb,
  setMemoryCachedDb
} from '../../kernel';
import { ensureTemplateSettings } from '../../../utils/templateHelper';
import { EdgeAuthService } from '../../../services/authService';
import { registerDatabaseBackupRoutes } from './databaseBackupRoutes';
import { registerDatabaseMigrationRoutes } from './databaseMigrationRoutes';
import { registerDatabaseRestructureRoutes } from './databaseRestructureRoute';
import { handleGetDatabase } from './databaseReadHelper';
import { registerDatabaseDiagnosticsRoutes } from './databaseDiagnosticsRoutes';

export function createDatabaseRouter() {
  const router = new Hono();

  // Database API endpoints
  router.get('/db', handleGetDatabase);

  router.post('/db', async (c) => {
    return c.json({
      error: 'DATABASE_REPLACEMENT_DISABLED',
      message: 'Direct replacement of StoreDatabase via POST /api/db is permanently disabled for production security and tenant isolation.'
    }, 405);
  });

  router.post('/cache/clear', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      setCachedDb(null);
      setMemoryCachedDb(null);
      let db = readDatabase();
      db = ensureTemplateSettings(db);
      setCachedDb(db);
      setMemoryCachedDb(db);
      await writeDatabase(db);

      res.json({
        success: true,
        message: 'Template cache successfully cleared and database state refreshed live!',
        clearedAt: new Date().toISOString()
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }));

  // Mount modular sub-routers
  registerDatabaseDiagnosticsRoutes(router);
  registerDatabaseBackupRoutes(router);
  registerDatabaseMigrationRoutes(router);
  registerDatabaseRestructureRoutes(router);

  return router;
}
