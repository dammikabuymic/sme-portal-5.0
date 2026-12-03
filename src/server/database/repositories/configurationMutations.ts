import { isUseNeon, getNeonSql, getDbPool, getCachedDb, readDatabase, writeDatabase, invalidateAppCache } from '../../kernel';
import { isCloudflareEdgeRuntime, isProductionEnvironment } from '../../core/environment';
import { normalizeConfigLocalization } from '../../../utils/configLocalizationNormalizer';
import { stripTemplateSettingsAliases, reconcileIndustryConfigDefaults } from '../../../utils/industry/industryFooterDefaults';
import { ensureStoreConfigurationSchema } from '../migrations';
import { resolveCanonicalTemplateId, DEFAULT_TEMPLATE_ID } from '../../../utils/templateHelper';
import { assertStoreOnboardingCompleted, createOnboardingError } from '../../middleware/tenantGuard';
import { withDatabaseTransaction, DbTransactionClient } from '../transaction';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  generateDeterministicSystemId,
  generateRawUuid,
  generateStoreConfigId,
  ID_PREFIX,
  isDefaultTenantIdentifier,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';

export interface SystemConfigItem {
  config_key: string;
  config_value: string;
  last_updated?: string;
}

export interface UpdateConfigOptions {
  bypassOnboardingForSystemOp?: boolean;
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  reason?: string;
  operationMode?: 'MERCHANT_UPDATE' | 'SYSTEM_UPDATE';
  secrets?: Record<string, any> | null;
}

export async function updateStoreConfigRecord(
  updates: any,
  getConfig: (tenantId: string) => Promise<any>,
  tenantId: string = 'default-tenant',
  options?: UpdateConfigOptions
): Promise<any> {
  invalidateAppCache('store_config:');
  if (updates.themeMode !== undefined) {
    if (updates.themeMode !== 'light' && updates.themeMode !== 'dark') {
      throw new Error('INVALID_THEME_MODE: themeMode must be either "light" or "dark"');
    }
  }

  const reqSecrets = options?.secrets;
  const isProdOrEdge = isProductionEnvironment(reqSecrets) || isCloudflareEdgeRuntime(reqSecrets);
  const hasNeonConn = Boolean(getNeonSql() || getDbPool() || reqSecrets?.NEON_DATABASE_URL || reqSecrets?.DATABASE_URL);

  if (!options?.bypassOnboardingForSystemOp) {
    if (isProdOrEdge && (!isUseNeon() || !hasNeonConn)) {
      throw createOnboardingError(
        503,
        'ONBOARDING_STATUS_UNAVAILABLE',
        'FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.',
        'DB_UNAVAILABLE'
      );
    }
    await assertStoreOnboardingCompleted(tenantId, 'updating store configuration');
  }

  const canonicalTenantId = resolveCanonicalTenantId(tenantId);
  const isDefault = isDefaultTenantIdentifier(tenantId) || canonicalTenantId === CANONICAL_DEFAULT_TENANT_ID;
  const preloadedCurrent = await getConfig(canonicalTenantId);

  const buildMergedConfig = (baseCfg: any) => {
    const next = normalizeConfigLocalization({
      ...(baseCfg || {}),
      ...updates
    });
    if ((updates.layoutTemplate !== undefined || updates.activeThemeLayout !== undefined) && updates.templateConfigured === undefined) {
      next.templateConfigured = true;
    }
    if (next.templateConfigured === false && !updates.layoutTemplate) {
      next.layoutTemplate = DEFAULT_TEMPLATE_ID;
      next.activeThemeLayout = DEFAULT_TEMPLATE_ID;
    }
    return next;
  };

  let merged = buildMergedConfig(preloadedCurrent);

  if (isUseNeon() && hasNeonConn) {
    const neonSql = getNeonSql();
    const storeKey = isDefault ? 'default' : canonicalTenantId;
    const cfgId = generateStoreConfigId(storeKey);

    try {
      merged = await withDatabaseTransaction(async (tx: DbTransactionClient) => {
        let txExisting: Record<string, any> = preloadedCurrent || {};
        try {
          if (tx.isTransactional) {
            await tx.query(`SAVEPOINT sp_lock_cfg`).catch(() => {});
          }
          const lockRows = await tx.query(
            `SELECT id, store_key, tenant_id, data
             FROM store_config
             WHERE store_key = $1 OR (tenant_id = $2 AND store_key != 'default')
             LIMIT 1
             FOR UPDATE`,
            [storeKey, canonicalTenantId]
          );
          if (lockRows.rows && lockRows.rows.length > 0 && lockRows.rows[0].data) {
            const parsed = typeof lockRows.rows[0].data === 'string'
              ? JSON.parse(lockRows.rows[0].data)
              : lockRows.rows[0].data;
            if (parsed && typeof parsed === 'object') {
              txExisting = { ...txExisting, ...parsed };
            }
          }
          if (tx.isTransactional) {
            await tx.query(`RELEASE SAVEPOINT sp_lock_cfg`).catch(() => {});
          }
        } catch {
          if (tx.isTransactional) {
            await tx.query(`ROLLBACK TO SAVEPOINT sp_lock_cfg`).catch(() => {});
          }
        }

        const nextMerged = buildMergedConfig(txExisting);
        const compactConfig = stripTemplateSettingsAliases(reconcileIndustryConfigDefaults(nextMerged));

        try {
          await tx.query(
            `INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
             VALUES ($1, $2, $3, $4::jsonb, CURRENT_TIMESTAMP)
             ON CONFLICT (store_key) DO UPDATE SET
               id = COALESCE(store_config.id, EXCLUDED.id),
               tenant_id = EXCLUDED.tenant_id,
               data = EXCLUDED.data,
               updated_at = CURRENT_TIMESTAMP`,
            [cfgId, storeKey, canonicalTenantId, JSON.stringify(compactConfig)]
          );
        } catch (colErr: any) {
          if (colErr.message && colErr.message.includes('store_key') && neonSql) {
            await ensureStoreConfigurationSchema(neonSql);
            await tx.query(
              `INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
               VALUES ($1, $2, $3, $4::jsonb, CURRENT_TIMESTAMP)
               ON CONFLICT (store_key) DO UPDATE SET
                 id = COALESCE(store_config.id, EXCLUDED.id),
                 tenant_id = EXCLUDED.tenant_id,
                 data = EXCLUDED.data,
                 updated_at = CURRENT_TIMESTAMP`,
              [cfgId, storeKey, canonicalTenantId, JSON.stringify(compactConfig)]
            );
          } else {
            throw colErr;
          }
        }

        try {
          if (tx.isTransactional) {
            await tx.query(`SAVEPOINT sp_cfg_rev`);
          }
          const verRes = await tx.query(
            `SELECT COALESCE(MAX(revision_version), 0) AS max_ver FROM store_config_revisions WHERE tenant_id = $1`,
            [canonicalTenantId]
          );
          const nextRev = Number(verRes.rows?.[0]?.max_ver || 0) + 1;
          const changedKeys = Object.keys(updates || {});
          await tx.query(
            `INSERT INTO store_config_revisions (
               id, tenant_id, store_key, revision_version,
               previous_data, new_data, changed_fields,
               actor_id, actor_email, actor_role, operation_mode,
               change_reason, onboarding_status_snapshot, confirmed_overwrite
             ) VALUES (
               $1, $2, $3, $4,
               $5::jsonb, $6::jsonb, $7::jsonb,
               $8, $9, $10, $11,
               $12, $13, FALSE
             )`,
            [
              `CFGREV-${generateRawUuid().replace(/-/g, '').slice(0, 12).toUpperCase()}`,
              canonicalTenantId,
              storeKey,
              nextRev,
              JSON.stringify(txExisting || {}),
              JSON.stringify(compactConfig),
              JSON.stringify(changedKeys),
              options?.actorId || 'SYSTEM',
              options?.actorEmail || null,
              options?.actorRole || 'MerchantAdmin',
              options?.operationMode || 'MERCHANT_UPDATE',
              options?.reason || 'Store configuration updated',
              String(nextMerged.onboardingStatus || 'COMPLETED')
            ]
          );
          if (tx.isTransactional) {
            await tx.query(`RELEASE SAVEPOINT sp_cfg_rev`);
          }
        } catch {
          if (tx.isTransactional) {
            await tx.query(`ROLLBACK TO SAVEPOINT sp_cfg_rev`).catch(() => {});
          }
        }

        if (isDefault) {
          if (nextMerged.themeMode) {
            await tx.query(
              `INSERT INTO system_configuration (id, config_key, config_value, last_updated)
               VALUES ($1, 'theme_mode', $2, CURRENT_TIMESTAMP)
               ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP`,
              [generateDeterministicSystemId(ID_PREFIX.CONFIG, 'theme_mode'), nextMerged.themeMode]
            );
          }
          if (nextMerged.templateConfigured !== undefined) {
            await tx.query(
              `INSERT INTO system_configuration (id, config_key, config_value, last_updated)
               VALUES ($1, 'template_configured', $2, CURRENT_TIMESTAMP)
               ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP`,
              [generateDeterministicSystemId(ID_PREFIX.CONFIG, 'template_configured'), nextMerged.templateConfigured ? 'true' : 'false']
            );
          }
          if (nextMerged.layoutTemplate) {
            const siteTemplatesList = getCachedDb()?.siteTemplates || [];
            const canonicalLayout = resolveCanonicalTemplateId(nextMerged.layoutTemplate, siteTemplatesList);
            const isConfigured = Boolean(nextMerged.templateConfigured);
            await tx.query(
              `INSERT INTO system_configuration (id, config_key, config_value, last_updated)
               VALUES ($1, 'layout_template', $2, CURRENT_TIMESTAMP)
               ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP`,
              [generateDeterministicSystemId(ID_PREFIX.CONFIG, 'layout_template'), canonicalLayout]
            );
            await tx.query(
              `INSERT INTO system_configuration (id, config_key, config_value, last_updated)
               VALUES ($1, 'active_theme', $2, CURRENT_TIMESTAMP)
               ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP`,
              [generateDeterministicSystemId(ID_PREFIX.CONFIG, 'active_theme'), canonicalLayout]
            );
            try {
              if (tx.isTransactional) {
                await tx.query(`SAVEPOINT sp_site_tpl`).catch(() => {});
              }
              if (isConfigured) {
                await tx.query(
                  `UPDATE site_templates
                   SET is_active = (template_id = $1),
                       is_user_selected = (template_id = $1),
                       updated_at = CURRENT_TIMESTAMP`,
                  [canonicalLayout]
                );
              } else {
                await tx.query(
                  `UPDATE site_templates
                   SET is_active = (template_id = $1),
                       is_user_selected = FALSE,
                       updated_at = CURRENT_TIMESTAMP`,
                  [canonicalLayout]
                );
              }
              if (tx.isTransactional) {
                await tx.query(`RELEASE SAVEPOINT sp_site_tpl`).catch(() => {});
              }
            } catch {
              if (tx.isTransactional) {
                await tx.query(`ROLLBACK TO SAVEPOINT sp_site_tpl`).catch(() => {});
              }
            }
          }
        }

        return nextMerged;
      }, { secrets: reqSecrets });
    } catch (err: any) {
      console.error('[ConfigurationRepository] Error updating store_config in Neon:', err.message);
      if (err?.code === 'TRANSACTION_UNAVAILABLE' || err?.statusCode === 503) {
        throw err;
      }
      throw new Error('FAIL_CLOSED: Failed to update store configuration in PostgreSQL: ' + err.message);
    }
  } else if (isProdOrEdge) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (isDefault) {
    db.config = merged;
  } else {
    if (!(db as any).tenantConfigs || typeof (db as any).tenantConfigs !== 'object') {
      (db as any).tenantConfigs = {};
    }
    (db as any).tenantConfigs[canonicalTenantId] = merged;
  }
  await writeDatabase(db);

  return merged;
}

export async function setSystemConfigRecord(key: string, value: string): Promise<SystemConfigItem[]> {
  const now = new Date().toISOString();
  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    try {
      await neonSql`
        INSERT INTO system_configuration (id, config_key, config_value, last_updated)
        VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, key)}, ${key}, ${String(value)}, CURRENT_TIMESTAMP)
        ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
      `;
    } catch (err: any) {
      console.error('[ConfigurationRepository] Error writing system_configuration to Neon:', err.message);
      throw new Error('FAIL_CLOSED: Failed to update system configuration in PostgreSQL: ' + err.message);
    }
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (!Array.isArray(db.systemConfiguration)) {
    db.systemConfiguration = [];
  }

  const upsertLocalSysKey = (k: string, v: string) => {
    const idx = db.systemConfiguration.findIndex((i: any) => i.config_key === k);
    if (idx >= 0) {
      db.systemConfiguration[idx] = { config_key: k, config_value: v, last_updated: now };
    } else {
      db.systemConfiguration.push({ config_key: k, config_value: v, last_updated: now });
    }
  };

  upsertLocalSysKey(key, String(value));

  if (key === 'layout_template' || key === 'active_theme') {
    if (!db.config) db.config = { title: { en: 'OmniStore SME Storefront' } };
    db.config.layoutTemplate = resolveCanonicalTemplateId(String(value), db.siteTemplates);
    db.config.activeThemeLayout = db.config.layoutTemplate;
    db.config.templateConfigured = true;
    upsertLocalSysKey('layout_template', db.config.layoutTemplate);
    upsertLocalSysKey('active_theme', db.config.layoutTemplate);
    upsertLocalSysKey('template_configured', 'true');
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      try {
        await neonSql`
          INSERT INTO system_configuration (id, config_key, config_value, last_updated)
          VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'template_configured')}, 'template_configured', 'true', CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
        `;
        await neonSql`
          INSERT INTO system_configuration (id, config_key, config_value, last_updated)
          VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'layout_template')}, 'layout_template', ${db.config.layoutTemplate}, CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
        `;
        await neonSql`
          INSERT INTO system_configuration (id, config_key, config_value, last_updated)
          VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'active_theme')}, 'active_theme', ${db.config.layoutTemplate}, CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
        `;
        await neonSql`UPDATE site_templates SET is_active = (template_id = ${db.config.layoutTemplate}), is_user_selected = (template_id = ${db.config.layoutTemplate}), updated_at = CURRENT_TIMESTAMP`;
      } catch {}
    }
  } else if (key === 'template_configured') {
    const configured = String(value).toLowerCase() === 'true';
    if (!db.config) db.config = { title: { en: 'OmniStore SME Storefront' } };
    db.config.templateConfigured = configured;
    if (!configured) {
      db.config.layoutTemplate = DEFAULT_TEMPLATE_ID;
      db.config.activeThemeLayout = DEFAULT_TEMPLATE_ID;
      upsertLocalSysKey('layout_template', DEFAULT_TEMPLATE_ID);
      upsertLocalSysKey('active_theme', DEFAULT_TEMPLATE_ID);
    }
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      try {
        if (!configured) {
          await neonSql`UPDATE site_templates SET is_active = (template_id = ${DEFAULT_TEMPLATE_ID}), is_user_selected = FALSE, updated_at = CURRENT_TIMESTAMP`;
        } else {
          const activeTmpl = resolveCanonicalTemplateId(db.config.layoutTemplate || DEFAULT_TEMPLATE_ID, db.siteTemplates);
          await neonSql`UPDATE site_templates SET is_active = (template_id = ${activeTmpl}), is_user_selected = (template_id = ${activeTmpl}), updated_at = CURRENT_TIMESTAMP`;
        }
      } catch {}
    }
  }

  await writeDatabase(db);
  return db.systemConfiguration;
}
