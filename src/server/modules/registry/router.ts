import { Hono } from 'hono';
import { 
  getFeatureFlagsFromDb, 
  updateFeatureFlagInDb, 
  DEFAULT_FEATURE_FLAGS, 
  FeatureFlag 
} from './featureFlags';
import { readDatabase, writeDatabase, getNeonSql, isUseNeon } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { generateAuditLogId, generateDeterministicSystemId, ID_PREFIX } from '../../../utils/idGenerator';

export function createRegistryRouter(): Hono {
  const router = new Hono();

  // All Admin Feature Registry routes require SuperAdmin role
  router.use('/admin/features', EdgeAuthService.middleware('SuperAdmin'));
  router.use('/admin/features/*', EdgeAuthService.middleware('SuperAdmin'));

  // GET /api/admin/features: Retrieve all feature flags & controlled module registry
  router.get('/admin/features', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    c.header('Pragma', 'no-cache');

    try {
      const db = readDatabase();
      const cachedFlags = db.config?.featureFlags || null;
      const useNeon = isUseNeon();
      const neonSql = getNeonSql();
      const flags = await getFeatureFlagsFromDb(useNeon ? neonSql : null, cachedFlags);

      // Keep db.config.featureFlags in sync
      if (!db.config) db.config = {};
      db.config.featureFlags = flags;
      
      return c.json({
        success: true,
        count: flags.length,
        flags,
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      return c.json({ success: false, error: 'Failed to retrieve module registry', details: err.message }, 500);
    }
  });

  // PUT /api/admin/features/:featureKey: Toggle feature flag state
  router.put('/admin/features/:featureKey', async (c) => {
    try {
      const featureKey = c.req.param('featureKey');
      const body = await c.req.json().catch(() => ({}));
      const { enabled, updatedBy } = body;

      if (typeof enabled !== 'boolean') {
        return c.json({ success: false, error: 'Missing or invalid boolean field: enabled' }, 400);
      }

      const user = updatedBy || 'SuperAdmin';
      const db = readDatabase();
      const useNeon = isUseNeon();
      const neonSql = getNeonSql();

      let result;
      if (useNeon && neonSql) {
        result = await updateFeatureFlagInDb(neonSql, featureKey, enabled, user);
      } else {
        // Fallback in-memory update
        if (!db.config) db.config = {};
        if (!db.config.featureFlags) db.config.featureFlags = JSON.parse(JSON.stringify(DEFAULT_FEATURE_FLAGS));

        const targetIndex = db.config.featureFlags.findIndex((f: FeatureFlag) => f.feature_key === featureKey);
        if (targetIndex === -1) {
          return c.json({ success: false, error: `Feature key '${featureKey}' not found` }, 404);
        }

        const targetFlag = db.config.featureFlags[targetIndex];
        if (targetFlag.is_system_core && !enabled) {
          return c.json({
            success: false,
            error: `Action Blocked: '${targetFlag.name}' is a System Core Module required for storefront operation and cannot be disabled.`
          }, 400);
        }

        targetFlag.enabled = enabled;
        targetFlag.updated_at = new Date().toISOString();
        targetFlag.updated_by = user;

        result = {
          success: true,
          flag: targetFlag,
          message: `Feature '${targetFlag.name}' successfully set to ${enabled ? 'ENABLED' : 'DISABLED'}.`
        };
      }

      if (!result.success) {
        return c.json(result, 400);
      }

      // Sync updated flags list into cachedDb
      const updatedFlags = await getFeatureFlagsFromDb(useNeon ? neonSql : null, db.config?.featureFlags);
      if (!db.config) db.config = {};
      db.config.featureFlags = updatedFlags;

      // Add audit entry in memory db
      if (!db.auditLogs) db.auditLogs = [];
      db.auditLogs.unshift({
        id: generateAuditLogId(),
        user: user,
        action: 'FEATURE_FLAG_TOGGLED',
        details: `Toggled feature flag '${result.flag?.name}' (${featureKey}) to ${enabled ? 'ENABLED' : 'DISABLED'}`,
        timestamp: new Date().toISOString()
      });

      await writeDatabase(db);

      return c.json({
        success: true,
        message: result.message,
        flag: result.flag,
        allFlags: updatedFlags
      });
    } catch (err: any) {
      return c.json({ success: false, error: 'Failed to update feature flag', details: err.message }, 500);
    }
  });

  // POST /api/admin/features/reset: Reset feature flags to baseline defaults
  router.post('/admin/features/reset', async (c) => {
    try {
      const db = readDatabase();
      const useNeon = isUseNeon();
      const neonSql = getNeonSql();

      if (useNeon && neonSql) {
        for (const f of DEFAULT_FEATURE_FLAGS) {
          const flagUid = generateDeterministicSystemId(ID_PREFIX.FEATURE_FLAG, f.feature_key);
          await neonSql`
            INSERT INTO feature_flags (id, system_uid, feature_key, name, description, enabled, category, module_key, is_system_core, updated_at, updated_by)
            VALUES (${flagUid}, ${flagUid}, ${f.feature_key}, ${f.name}, ${f.description}, ${f.enabled}, ${f.category}, ${f.module_key}, ${f.is_system_core}, CURRENT_TIMESTAMP, 'System Reset')
            ON CONFLICT (feature_key) DO UPDATE SET
              id = COALESCE(feature_flags.id, EXCLUDED.id),
              system_uid = COALESCE(feature_flags.system_uid, EXCLUDED.system_uid),
              enabled = EXCLUDED.enabled,
              updated_at = CURRENT_TIMESTAMP,
              updated_by = 'System Reset';
          `;
        }
      }

      if (!db.config) db.config = {};
      db.config.featureFlags = JSON.parse(JSON.stringify(DEFAULT_FEATURE_FLAGS));
      await writeDatabase(db);

      return c.json({
        success: true,
        message: 'Module Registry feature flags successfully reset to default production baseline.',
        flags: DEFAULT_FEATURE_FLAGS
      });
    } catch (err: any) {
      return c.json({ success: false, error: 'Failed to reset feature flags', details: err.message }, 500);
    }
  });

  return router;
}
