import { Hono } from 'hono';
import {
  readDatabase,
  writeDatabase,
  setCachedDb,
  setMemoryCachedDb,
  validateAndCleanDatabase
} from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { ensureTemplateSettings, DEFAULT_TEMPLATE_ID } from '../../../utils/templateHelper';
import { normalizeConfigLocalization } from '../../../utils/configLocalizationNormalizer';
import { stripTemplateSettingsAliases } from '../../../utils/industry/industryFooterDefaults';
import { IndustrySeedService } from '../../services/industrySeedService';
import { generateAuditLogId, resolveCanonicalTenantId } from '../../../utils/idGenerator';

export function registerDatabaseRestructureRoutes(router: Hono): void {
  /**
   * Super Admin: Deep Schema Normalization, Orphan Cleanup & Integrity Repair
   * Invoked by SuperAdmin Database Management -> Restructure & Repair tab (/api/v1/db/restructure).
   */
  router.post('/db/restructure', EdgeAuthService.middleware('SuperAdmin'), async (c) => {
    try {
      const caller = (c as any).get('jwtPayload') || (c as any).get('user');
      const tenantId = resolveCanonicalTenantId(caller?.tenantId || 'default-tenant');
      const repairs: string[] = [];

      // 1. Validate and normalize cached/in-memory store database structure
      const rawDb = readDatabase();
      let repairedDb = validateAndCleanDatabase(rawDb);
      repairs.push('Validated core StoreDatabase collections and normalized malformed entity records.');

      // 2. Repair missing template & localization configuration settings
      repairedDb = ensureTemplateSettings(repairedDb);
      if (repairedDb.config) {
        repairedDb.config = stripTemplateSettingsAliases(normalizeConfigLocalization(repairedDb.config));
        if (!repairedDb.config.layoutTemplate) {
          repairedDb.config.layoutTemplate = DEFAULT_TEMPLATE_ID;
        }
      }
      repairs.push('Repaired theme template configuration aliases and trilingual localization schemas.');

      // 3. Run duplicate/orphan sweep across active tenant scope
      try {
        const sweepResult = await IndustrySeedService.sweepDuplicateOrOrphanedData(tenantId, {
          authorizedBySuperAdmin: true
        });
        if (sweepResult?.message) {
          repairs.push(sweepResult.message);
        }
      } catch (sweepErr: any) {
        repairs.push(`Integrity sweep skipped: ${sweepErr?.message || 'database fallback active'}`);
      }

      // 4. Reload clean database snapshot and ensure audit entry
      const freshDb = ensureTemplateSettings(validateAndCleanDatabase(readDatabase()));
      if (!Array.isArray(freshDb.auditLogs)) freshDb.auditLogs = [];
      freshDb.auditLogs.unshift({
        id: generateAuditLogId('RST'),
        user: caller?.email || 'SuperAdmin',
        action: 'DATABASE_RESTRUCTURE_REPAIR',
        details: repairs.join(' | '),
        timestamp: new Date().toISOString()
      } as any);

      setCachedDb(freshDb);
      setMemoryCachedDb(freshDb);
      await writeDatabase(freshDb);

      return c.json({
        success: true,
        message: 'Database restructuring and integrity repair completed.',
        repairs,
        db: freshDb,
        completedAt: new Date().toISOString()
      }, 200);
    } catch (err: any) {
      return c.json({
        success: false,
        error: err?.message || 'Database restructuring failed'
      }, err?.statusCode || err?.status || 500);
    }
  });
}
