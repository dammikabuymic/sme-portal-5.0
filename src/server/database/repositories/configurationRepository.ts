import { isUseNeon, getNeonSql, getCachedDb, readDatabase, getAppCache, setAppCache } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { normalizeConfigLocalization } from '../../../utils/configLocalizationNormalizer';
import { reconcileIndustryConfigDefaults } from '../../../utils/industry/industryFooterDefaults';
import { ensureStoreConfigurationSchema } from '../migrations';
import { resolveCanonicalTemplateId, DEFAULT_TEMPLATE_ID } from '../../../utils/templateHelper';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  generateStoreConfigId,
  isDefaultTenantIdentifier,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';
import {
  SystemConfigItem,
  UpdateConfigOptions,
  updateStoreConfigRecord,
  setSystemConfigRecord
} from './configurationMutations';

export type { SystemConfigItem };

export class ConfigurationRepository {
  /**
   * Get store configuration (strictly tenant-scoped; never falls back to platform settings for non-default vendors)
   */
  static async getConfig(tenantId: string = 'default-tenant'): Promise<any> {
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    const isDefault = isDefaultTenantIdentifier(tenantId) || canonicalTenantId === CANONICAL_DEFAULT_TENANT_ID;
    const cfgId = generateStoreConfigId(isDefault ? 'default' : canonicalTenantId);
    const isTest = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
    const cacheKey = `store_config:${canonicalTenantId}`;

    if (!isTest) {
      const memoryCached = getAppCache<any>(cacheKey);
      if (memoryCached) return memoryCached;
    }

    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const queryRows = async () => isDefault
        ? await neonSql`
            SELECT id, store_key, tenant_id, data FROM store_config 
            WHERE store_key IN (${tenantId}, ${canonicalTenantId}, 'default')
               OR tenant_id = ${CANONICAL_DEFAULT_TENANT_ID}
               OR id IN (${cfgId}, ${tenantId}, 'STR-CFG-DEF01', 'default')
          `
        : await neonSql`
            SELECT id, store_key, tenant_id, data FROM store_config 
            WHERE store_key IN (${tenantId}, ${canonicalTenantId})
               OR tenant_id = ${canonicalTenantId}
               OR id IN (${cfgId}, ${tenantId}, ${canonicalTenantId})
          `;
      try {
        let rows: any[];
        try {
          rows = await queryRows();
        } catch (colErr: any) {
          if (colErr.message && colErr.message.includes('store_key')) {
            await ensureStoreConfigurationSchema(neonSql);
            rows = await queryRows();
          } else {
            throw colErr;
          }
        }
        rows = (rows || []).filter((row: any) => {
          const rStoreKey = row.store_key ? String(row.store_key) : '';
          const rTenantId = row.tenant_id ? String(row.tenant_id) : '';
          const rId = row.id ? String(row.id) : '';
          if (isDefault) {
            return (
              rStoreKey === 'default' ||
              isDefaultTenantIdentifier(rStoreKey) ||
              isDefaultTenantIdentifier(rTenantId) ||
              rId === 'STR-CFG-DEF01' ||
              rId === 'default' ||
              (!rStoreKey && !rTenantId)
            );
          }
          return (
            rStoreKey === tenantId ||
            (rStoreKey && resolveCanonicalTenantId(rStoreKey) === canonicalTenantId) ||
            (rTenantId && resolveCanonicalTenantId(rTenantId) === canonicalTenantId) ||
            rId === cfgId ||
            rId === tenantId ||
            rId === canonicalTenantId
          );
        });
        if (rows && rows.length > 0) {
          const ordered = [...rows].sort((a: any, b: any) => {
            const aKey = a.store_key || a.id;
            const bKey = b.store_key || b.id;
            if (aKey === 'default' || a.id === 'STR-CFG-DEF01') return -1;
            if (bKey === 'default' || b.id === 'STR-CFG-DEF01') return 1;
            return 0;
          });
          let merged: any = {};
          for (const row of ordered) {
            const parsed = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
            if (parsed && typeof parsed === 'object') {
              merged = { ...merged, ...parsed };
            }
          }
          let siteTemplatesList: any[] = getCachedDb()?.siteTemplates || [];
          if (siteTemplatesList.length === 0) {
            try {
              siteTemplatesList = await neonSql`SELECT template_id, base_layout, settings FROM site_templates`;
            } catch {}
          }
          const resolvedLayout = resolveCanonicalTemplateId(merged.layoutTemplate || merged.activeThemeLayout || DEFAULT_TEMPLATE_ID, siteTemplatesList);
          if (merged.templateConfigured === undefined) {
            if (isDefault) {
              try {
                const sysRows = await neonSql`
                  SELECT config_key, config_value FROM system_configuration
                  WHERE config_key IN ('template_configured', 'layout_template', 'active_theme')
                `;
                const sysConfigured = sysRows.find((r: any) => r.config_key === 'template_configured')?.config_value;
                const sysTmpl = sysRows.find((r: any) => r.config_key === 'layout_template' || r.config_key === 'active_theme')?.config_value;
                if (sysConfigured === 'true') {
                  merged.templateConfigured = true;
                } else if (sysConfigured === 'false') {
                  merged.templateConfigured = false;
                } else {
                  const candidate = resolveCanonicalTemplateId(sysTmpl || resolvedLayout, siteTemplatesList);
                  merged.templateConfigured = candidate !== DEFAULT_TEMPLATE_ID;
                }
              } catch {
                merged.templateConfigured = resolvedLayout !== DEFAULT_TEMPLATE_ID;
              }
            } else {
              merged.templateConfigured = resolvedLayout !== DEFAULT_TEMPLATE_ID;
            }
          }
          if (merged.templateConfigured === false) {
            merged.layoutTemplate = DEFAULT_TEMPLATE_ID;
            merged.activeThemeLayout = DEFAULT_TEMPLATE_ID;
          } else {
            merged.layoutTemplate = resolvedLayout;
            merged.activeThemeLayout = resolvedLayout;
          }
          const configRes = reconcileIndustryConfigDefaults(normalizeConfigLocalization(merged));
          if (!isTest && configRes) {
            setAppCache(cacheKey, configRes, 25000);
          }
          return configRes;
        }
        return {};
      } catch (err: any) {
        console.error('[ConfigurationRepository] Error reading store_config from Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to read store configuration from PostgreSQL: ' + err.message);
        }
        throw err;
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    let localResult: any;
    if (!isDefault) {
      const tenantScoped = (db as any)?.tenantConfigs?.[canonicalTenantId] || {};
      localResult = normalizeConfigLocalization({ ...tenantScoped });
    } else {
      localResult = normalizeConfigLocalization({
        ...(db.config || {})
      });
    }
    if (!isTest && localResult) {
      setAppCache(cacheKey, localResult, 25000);
    }
    return localResult;
  }

  /**
   * Update store configuration atomically inside a tenant-scoped database transaction
   */
  static async updateConfig(
    updates: any,
    tenantId: string = 'default-tenant',
    options?: UpdateConfigOptions
  ): Promise<any> {
    return updateStoreConfigRecord(updates, (tid) => this.getConfig(tid), tenantId, options);
  }

  /**
   * Get all system configuration key-value items
   */
  static async getSystemConfiguration(): Promise<SystemConfigItem[]> {
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      try {
        const rows = await neonSql`
          SELECT config_key, config_value, last_updated 
          FROM system_configuration 
          ORDER BY config_key ASC
        `;
        return rows.map((r: any) => ({
          config_key: r.config_key,
          config_value: r.config_value,
          last_updated: r.last_updated ? new Date(r.last_updated).toISOString() : new Date().toISOString()
        }));
      } catch (err: any) {
        console.error('[ConfigurationRepository] Error reading system_configuration from Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to read system configuration from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    return db.systemConfiguration || [];
  }

  /**
   * Set a system configuration key-value item
   */
  static async setSystemConfig(key: string, value: string): Promise<SystemConfigItem[]> {
    return setSystemConfigRecord(key, value);
  }
}
