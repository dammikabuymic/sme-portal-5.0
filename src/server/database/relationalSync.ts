import { ensureTemplateSettings } from '../../utils/templateHelper';
import { normalizeConfigLocalization } from '../../utils/configLocalizationNormalizer';
import { reconcileIndustryConfigDefaults, stripTemplateSettingsAliases } from '../../utils/industry/industryFooterDefaults';
import { 
  getCachedDb, setCachedDb,
  isUseNeon, getNeonSql,
  invalidateAppCache
} from '../kernel';
import { rebuildCatalogIndexes } from '../core/catalogIndexCache';
import { invalidateCategoryCache } from '../core/categoryCache';
import { ensureStoreConfigurationSchema } from './migrations';
import { safeParseJson, hydrateBatch1CoreTables, hydrateBatch2AuxiliaryTables } from './relationalSyncMappers';
import { reconcileTemplateGlossaryAndIndustrySamples } from './relationalSyncCleanup';

let lastRelationalRefreshTime = 0;
let lastRelationalSyncAttemptAt = 0;
let lastRelationalSyncError: string | null = null;
const RELATIONAL_REFRESH_THROTTLE_MS = 3000;

function sanitizeSyncErrorMessage(err: any): string {
  const raw = String(err?.message || err || 'Unknown PostgreSQL sync error');
  return raw.replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, 'postgresql://***@***');
}

function isMissingSchemaObjectError(err: any): boolean {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === '42703' ||
    msg.includes('does not exist') ||
    msg.includes('no such table') ||
    msg.includes('no such column')
  );
}

export function getLastRelationalSyncError(): string | null {
  return lastRelationalSyncError;
}

export function getLastRelationalSyncAttemptAt(): number {
  return lastRelationalSyncAttemptAt;
}

export function clearLastRelationalSyncError(): void {
  lastRelationalSyncError = null;
  lastRelationalSyncAttemptAt = 0;
}

export async function refreshCacheFromRelational(force: boolean = false): Promise<boolean> {
  if (isUseNeon() && getNeonSql()) {
    const now = Date.now();
    if (!force && getCachedDb() && (now - lastRelationalRefreshTime < RELATIONAL_REFRESH_THROTTLE_MS)) {
      return true;
    }
    lastRelationalRefreshTime = now;
    lastRelationalSyncAttemptAt = now;
    lastRelationalSyncError = null;
    const neonSql = getNeonSql();
    try {
      let db = getCachedDb();
      if (!db) {
        db = {
          id: 'default',
          categories: [],
          products: [],
          orders: [],
          customers: [],
          coupons: [],
          staff: [],
          districts: [],
          couriers: [],
          pickupLocations: [],
          auditLogs: [],
          glossary: [],
          systemConfiguration: [],
          config: {} as any
        } as any;
      }

      const readStoreConfigRows = async () => {
        return await neonSql`
          SELECT id, store_key, data FROM store_config
          WHERE store_key IN ('default', 'default-tenant', 'TNT-DEF-001')
             OR id IN ('STR-CFG-DEF01', 'default', 'default-tenant')
        `;
      };

      const [sysConfigRows, initialStoreConfigRows] = await Promise.all([
        neonSql`SELECT config_key, config_value, last_updated FROM system_configuration ORDER BY last_updated DESC`.catch(() => []),
        readStoreConfigRows().catch(async (cfgErr: any) => {
          if (cfgErr?.message && cfgErr.message.includes('store_key')) {
            await ensureStoreConfigurationSchema(neonSql);
            return await readStoreConfigRows();
          }
          if (isMissingSchemaObjectError(cfgErr)) {
            return [];
          }
          throw cfgErr;
        })
      ]);

      db.systemConfiguration = (Array.isArray(sysConfigRows) ? sysConfigRows : []).map((item: any) => ({
        config_key: item.config_key,
        config_value: item.config_value,
        last_updated: item.last_updated
      }));

      let authoritativeIndustry = '';
      if (Array.isArray(db.systemConfiguration)) {
        authoritativeIndustry =
          db.systemConfiguration.find((item: any) => item.config_key === 'industry')?.config_value ||
          db.systemConfiguration.find((item: any) => item.config_key === 'industry_sector')?.config_value ||
          '';
      }
      if (!authoritativeIndustry) {
        try {
          const activeIndRows = await neonSql`SELECT industry_id FROM industries WHERE is_active = TRUE LIMIT 1`;
          if (activeIndRows?.[0]?.industry_id) {
            authoritativeIndustry = String(activeIndRows[0].industry_id);
          }
        } catch {}
      }

      try {
        const storeConfigRows: any[] = Array.isArray(initialStoreConfigRows) ? initialStoreConfigRows : [];
        if (storeConfigRows && storeConfigRows.length > 0) {
          const orderedRows = [...storeConfigRows].sort((a: any, b: any) => {
            const aKey = a.store_key || a.id;
            const bKey = b.store_key || b.id;
            if (aKey === 'default' || a.id === 'STR-CFG-DEF01') return -1;
            if (bKey === 'default' || b.id === 'STR-CFG-DEF01') return 1;
            return 0;
          });
          let mergedConfig: any = {};
          for (const row of orderedRows) {
            const scData = safeParseJson(row.data);
            if (scData && typeof scData === 'object') {
              mergedConfig = { ...mergedConfig, ...scData };
            }
          }
          if (!authoritativeIndustry && (mergedConfig.industry || mergedConfig.industrySector)) {
            authoritativeIndustry = String(mergedConfig.industry || mergedConfig.industrySector);
          }
          if (authoritativeIndustry) {
            mergedConfig.industry = authoritativeIndustry;
            mergedConfig.industrySector = authoritativeIndustry;
          }
          const beforeJson = JSON.stringify(orderedRows[0]?.data ? safeParseJson(orderedRows[0].data) : {});
          let healed = normalizeConfigLocalization(mergedConfig);
          healed = reconcileIndustryConfigDefaults(healed);
          const compactHealed = stripTemplateSettingsAliases(healed);
          const afterJson = JSON.stringify(compactHealed);
          if (beforeJson !== afterJson) {
            for (const row of orderedRows) {
              try {
                await neonSql`
                  UPDATE store_config
                  SET data = ${afterJson}, updated_at = CURRENT_TIMESTAMP
                  WHERE id = ${row.id}
                `;
              } catch {}
            }
          }
          db.config = { ...db.config, ...compactHealed };
        }
      } catch (cfgErr: any) {
        console.warn('[relationalSync] store_config read warning:', cfgErr.message);
      }

      if (!authoritativeIndustry) {
        authoritativeIndustry = String(db.config?.industry || db.config?.industrySector || 'spices_condiments');
      }
      if (db.config) {
        db.config.industry = authoritativeIndustry;
        db.config.industrySector = authoritativeIndustry;
      }

      const safeSchemaOptional = <T>(p: Promise<T>, fallback: T): Promise<T> =>
        p.catch((err: any) => {
          if (isMissingSchemaObjectError(err)) return fallback;
          throw err;
        });

      const runCoreParallel = async (): Promise<any[]> =>
        Promise.all([
          safeSchemaOptional(neonSql`SELECT * FROM coupons ORDER BY code ASC`, []),
          safeSchemaOptional(neonSql`SELECT * FROM referral_promoters ORDER BY name ASC`, []),
          safeSchemaOptional(neonSql`SELECT * FROM referral_tracking ORDER BY created_at DESC`, []),
          neonSql`SELECT * FROM categories ORDER BY id ASC`,
          neonSql`SELECT * FROM products ORDER BY id ASC`,
          neonSql`SELECT * FROM orders ORDER BY created_at DESC`,
          neonSql`SELECT * FROM customers ORDER BY created_at DESC`,
          safeSchemaOptional(neonSql`SELECT * FROM staff ORDER BY id ASC`, []),
          safeSchemaOptional(neonSql`SELECT * FROM districts ORDER BY id ASC`, []),
          safeSchemaOptional(neonSql`SELECT * FROM couriers ORDER BY id ASC`, []),
          safeSchemaOptional(neonSql`SELECT * FROM pickup_locations ORDER BY id ASC`, []),
          safeSchemaOptional(neonSql`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 1000`, [])
        ]);

      const runAuxParallel = async (): Promise<any[]> =>
        Promise.all([
          neonSql`SELECT * FROM promotion_events ORDER BY created_at DESC`.catch(() => []),
          neonSql`SELECT * FROM bank_slips ORDER BY uploaded_at DESC`.catch(() => []),
          neonSql`SELECT * FROM glossary ORDER BY term ASC`.catch(() => []),
          neonSql`SELECT * FROM translation_glossary ORDER BY term_en ASC`.catch(() => []),
          neonSql`SELECT * FROM translation_cache ORDER BY created_at DESC`.catch(() => []),
          neonSql`SELECT * FROM static_translations ORDER BY key ASC`.catch(() => []),
          neonSql`SELECT * FROM translation_memory ORDER BY created_at DESC`.catch(() => null),
          neonSql`SELECT * FROM media_assets ORDER BY created_at DESC`.catch(() => null),
          neonSql`SELECT * FROM feature_flags ORDER BY id ASC`.catch(() => null),
          neonSql`SELECT * FROM tenant_provider_configs ORDER BY id ASC`.catch(() => null),
          neonSql`SELECT * FROM payments ORDER BY created_at DESC`.catch(() => null),
          neonSql`SELECT * FROM shipments ORDER BY created_at DESC`.catch(() => null),
          neonSql`SELECT * FROM payment_audit_logs ORDER BY created_at DESC`.catch(() => null),
          neonSql`SELECT * FROM industries ORDER BY id ASC`.catch(() => null),
          neonSql`SELECT * FROM industry_product_attributes ORDER BY id ASC`.catch(() => null),
          neonSql`SELECT * FROM industry_seed_templates ORDER BY group_id ASC, id ASC`.catch(() => null),
          neonSql`SELECT * FROM site_templates ORDER BY template_number ASC`.catch(() => null)
        ]);

      let coreResults: any[];
      let auxResults: any[];

      if (typeof neonSql.transaction === 'function') {
        try {
          coreResults = await neonSql.transaction(
            (txn: any) => [
              txn`SELECT * FROM coupons ORDER BY code ASC`,
              txn`SELECT * FROM referral_promoters ORDER BY name ASC`,
              txn`SELECT * FROM referral_tracking ORDER BY created_at DESC`,
              txn`SELECT * FROM categories ORDER BY id ASC`,
              txn`SELECT * FROM products ORDER BY id ASC`,
              txn`SELECT * FROM orders ORDER BY created_at DESC`,
              txn`SELECT * FROM customers ORDER BY created_at DESC`,
              txn`SELECT * FROM staff ORDER BY id ASC`,
              txn`SELECT * FROM districts ORDER BY id ASC`,
              txn`SELECT * FROM couriers ORDER BY id ASC`,
              txn`SELECT * FROM pickup_locations ORDER BY id ASC`,
              txn`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 1000`
            ],
            { readOnly: true }
          );
        } catch (coreTxnErr: any) {
          coreResults = await runCoreParallel();
          void coreTxnErr;
        }

        try {
          auxResults = await neonSql.transaction(
            (txn: any) => [
              txn`SELECT * FROM promotion_events ORDER BY created_at DESC`,
              txn`SELECT * FROM bank_slips ORDER BY uploaded_at DESC`,
              txn`SELECT * FROM glossary ORDER BY term ASC`,
              txn`SELECT * FROM translation_glossary ORDER BY term_en ASC`,
              txn`SELECT * FROM translation_cache ORDER BY created_at DESC`,
              txn`SELECT * FROM static_translations ORDER BY key ASC`,
              txn`SELECT * FROM translation_memory ORDER BY created_at DESC`,
              txn`SELECT * FROM media_assets ORDER BY created_at DESC`,
              txn`SELECT * FROM feature_flags ORDER BY id ASC`,
              txn`SELECT * FROM tenant_provider_configs ORDER BY id ASC`,
              txn`SELECT * FROM payments ORDER BY created_at DESC`,
              txn`SELECT * FROM shipments ORDER BY created_at DESC`,
              txn`SELECT * FROM payment_audit_logs ORDER BY created_at DESC`,
              txn`SELECT * FROM industries ORDER BY id ASC`,
              txn`SELECT * FROM industry_product_attributes ORDER BY id ASC`,
              txn`SELECT * FROM industry_seed_templates ORDER BY group_id ASC, id ASC`,
              txn`SELECT * FROM site_templates ORDER BY template_number ASC`
            ],
            { readOnly: true }
          );
        } catch (auxTxnErr: any) {
          if (!isMissingSchemaObjectError(auxTxnErr)) {
            console.warn('[relationalSync] Auxiliary transaction warning, trying tolerant batch read:', auxTxnErr?.message);
          }
          auxResults = await runAuxParallel();
        }
      } else {
        [coreResults, auxResults] = await Promise.all([runCoreParallel(), runAuxParallel()]);
      }

      // Assemble canonical 29-slot result array preserving exact indices for batch mappers
      const batchResults: any[] = [
        coreResults[0],  // 0: coupons
        coreResults[1],  // 1: promoters
        auxResults[0],   // 2: promotion_events
        coreResults[2],  // 3: referral_tracking
        coreResults[3],  // 4: categories
        coreResults[4],  // 5: products
        coreResults[5],  // 6: orders
        auxResults[1],   // 7: bank_slips
        coreResults[6],  // 8: customers
        coreResults[7],  // 9: staff
        coreResults[8],  // 10: districts
        coreResults[9],  // 11: couriers
        coreResults[10], // 12: pickup_locations
        coreResults[11], // 13: audit_logs
        auxResults[2],   // 14: glossary
        auxResults[3],   // 15: translation_glossary
        auxResults[4],   // 16: translation_cache
        auxResults[5],   // 17: static_translations
        auxResults[6],   // 18: translation_memory
        auxResults[7],   // 19: media_assets
        auxResults[8],   // 20: feature_flags
        auxResults[9],   // 21: tenant_provider_configs
        auxResults[10],  // 22: payments
        auxResults[11],  // 23: shipments
        auxResults[12],  // 24: payment_audit_logs
        auxResults[13],  // 25: industries
        auxResults[14],  // 26: industry_product_attributes
        auxResults[15],  // 27: industry_seed_templates
        auxResults[16]   // 28: site_templates
      ];

      hydrateBatch1CoreTables(db, batchResults, authoritativeIndustry);
      hydrateBatch2AuxiliaryTables(db, batchResults);
      await reconcileTemplateGlossaryAndIndustrySamples(neonSql, db, authoritativeIndustry);

      db = ensureTemplateSettings(db);
      (db as any)._hydratedFromRelational = true;
      setCachedDb(db);
      try {
        rebuildCatalogIndexes(db);
        invalidateCategoryCache();
        invalidateAppCache();
      } catch (e) {}
      return true;
    } catch (err: any) {
      lastRelationalSyncError = sanitizeSyncErrorMessage(err);
      console.error('[Platform] Failed to refresh cachedDb from relational tables:', lastRelationalSyncError);
      return false;
    }
  }
  return false;
}
