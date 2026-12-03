import { Hono } from 'hono';
import { adaptHandler, readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { ensureTemplateSettings, DEFAULT_TEMPLATE_ID } from '../../../utils/templateHelper';
import { refreshCacheFromRelational } from '../../database/initDb';
import { ensureStoreConfigurationSchema } from '../../database/migrations';
import { EdgeAuthService } from '../../../services/authService';
import { CANONICAL_DEFAULT_TENANT_ID, generateDeterministicSystemId, generateStoreConfigId, ID_PREFIX, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { tenantContextMiddleware, requireOnboardingCompleted, rejectSuperAdminBusinessOp } from '../../middleware/tenantGuard';
import { normalizeTemplateId, resolveTemplateFromDbOrNeon } from './themeTemplateCatalog';

export function registerThemeConfigRoutes(router: Hono): void {
  router.get('/config/theme', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    c.header('Pragma', 'no-cache');
    try {
      if (isUseNeon() && getNeonSql()) {
        await refreshCacheFromRelational();
      }
      const db = readDatabase();
      const layoutTemplate = normalizeTemplateId(db.config?.layoutTemplate, db) || DEFAULT_TEMPLATE_ID;
      const templateSettings = db.config?.templateSettings?.[layoutTemplate] || null;
      return c.json({
        success: true,
        activeTheme: layoutTemplate,
        templateConfigured: Boolean(db.config?.templateConfigured),
        themeMode: db.config?.themeMode || 'light',
        config: db.config,
        templateSettings,
        systemConfiguration: db.systemConfiguration || []
      });
    } catch (err: any) {
      return c.json({ error: 'Failed to retrieve theme configuration', details: err.message }, 500);
    }
  });

  router.post('/config/theme', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant theme operations.'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { layoutTemplate, primaryColor, secondaryColor, fontStyle, themeMode, settings, templateConfigured } = req.body || {};
      const db = readDatabase();

      if (!db.config) {
        db.config = {
          title: { en: 'OmniStore SME Storefront' },
          description: { en: 'SME Storefront' }
        };
      }

      if (themeMode !== undefined) {
        if (themeMode !== 'light' && themeMode !== 'dark') {
          return res.status(400).json({ error: 'INVALID_THEME_MODE', message: 'themeMode must be either "light" or "dark"' });
        }
        db.config.themeMode = themeMode;
      }

      if (layoutTemplate) {
        const resolvedMeta = await resolveTemplateFromDbOrNeon(layoutTemplate, db);
        if (!resolvedMeta) {
          return res.status(400).json({
            error: 'INVALID_TEMPLATE_IDENTIFIER',
            message: `Unknown layoutTemplate identifier '${layoutTemplate}'. Must match a canonical or registered site template.`
          });
        }
        const normLayout = resolvedMeta.id;
        db.config.layoutTemplate = normLayout;
        db.config.activeThemeLayout = normLayout;
        db.config.templateConfigured = templateConfigured !== undefined ? Boolean(templateConfigured) : true;
      } else if (templateConfigured !== undefined) {
        db.config.templateConfigured = Boolean(templateConfigured);
      }
      if (primaryColor) db.config.primaryColor = primaryColor;
      if (secondaryColor) db.config.secondaryColor = secondaryColor;
      if (fontStyle) db.config.fontStyle = fontStyle;

      const targetLayout = db.config.layoutTemplate || DEFAULT_TEMPLATE_ID;
      if (!db.config.templateSettings) db.config.templateSettings = {};
      if (!db.config.templateSettings[targetLayout]) db.config.templateSettings[targetLayout] = {} as any;

      if (settings) {
        db.config.templateSettings[targetLayout] = {
          ...db.config.templateSettings[targetLayout],
          ...settings
        };
      }

      if (db.config.themeMode) {
        db.config.templateSettings[targetLayout].themeMode = db.config.themeMode;
      }

      ensureTemplateSettings(db);

      if (isUseNeon() && getNeonSql()) {
        const neonSql = getNeonSql();
        const persistThemeToNeon = async () => {
          if (db.config.themeMode) {
            await neonSql`
              INSERT INTO system_configuration (id, config_key, config_value, last_updated)
              VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'theme_mode')}, 'theme_mode', ${db.config.themeMode}, CURRENT_TIMESTAMP)
              ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
            `;
          }
          const configuredFlag = db.config.templateConfigured ? 'true' : 'false';
          await neonSql`
            INSERT INTO system_configuration (id, config_key, config_value, last_updated)
            VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'template_configured')}, 'template_configured', ${configuredFlag}, CURRENT_TIMESTAMP)
            ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
          `;
          if (db.config.layoutTemplate) {
            const canonicalId = db.config.layoutTemplate;
            await neonSql`
              INSERT INTO system_configuration (id, config_key, config_value, last_updated)
              VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'layout_template')}, 'layout_template', ${canonicalId}, CURRENT_TIMESTAMP)
              ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
            `;
            await neonSql`
              INSERT INTO system_configuration (id, config_key, config_value, last_updated)
              VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'active_theme')}, 'active_theme', ${canonicalId}, CURRENT_TIMESTAMP)
              ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
            `;
            if (db.config.templateConfigured) {
              await neonSql`UPDATE site_templates SET is_active = (template_id = ${canonicalId}), is_user_selected = (template_id = ${canonicalId}), updated_at = CURRENT_TIMESTAMP`;
            } else {
              await neonSql`UPDATE site_templates SET is_active = (template_id = ${canonicalId}), is_user_selected = FALSE, updated_at = CURRENT_TIMESTAMP`;
            }
          }
          const activeTenantId = resolveCanonicalTenantId((req as any).tenant?.id || (req as any).user?.tenantId || CANONICAL_DEFAULT_TENANT_ID);
          await neonSql`
            INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
            VALUES (${generateStoreConfigId(activeTenantId)}, ${activeTenantId}, ${activeTenantId}, ${JSON.stringify(db.config)}, CURRENT_TIMESTAMP)
            ON CONFLICT (store_key) DO UPDATE SET id = COALESCE(store_config.id, EXCLUDED.id), data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP;
          `;
        };
        try {
          await persistThemeToNeon();
        } catch (sqlErr: any) {
          if (sqlErr?.message && (sqlErr.message.includes('store_key') || sqlErr.message.includes('is_user_selected'))) {
            try {
              await ensureStoreConfigurationSchema(neonSql);
              await persistThemeToNeon();
            } catch (retryErr: any) {
              console.error('[OmniStore] Theme PostgreSQL retry failed:', retryErr.message);
            }
          } else {
            console.error('[OmniStore] Theme PostgreSQL update failed:', sqlErr.message);
          }
        }
      }

      await writeDatabase(db);
      res.json({
        success: true,
        message: 'Theme layout and mode saved and connected to database successfully',
        activeTheme: db.config.layoutTemplate,
        templateConfigured: Boolean(db.config.templateConfigured),
        themeMode: db.config.themeMode,
        config: db.config
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to persist theme to database table', details: err.message });
    }
  }));

  router.get('/admin/theme-settings', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      if (isUseNeon() && getNeonSql()) {
        await refreshCacheFromRelational();
      }
      const db = readDatabase();
      const activeTheme = normalizeTemplateId(db.config?.layoutTemplate, db) || DEFAULT_TEMPLATE_ID;
      const settings = db.config?.templateSettings?.[activeTheme] || {};
      return c.json({
        success: true,
        activeTheme,
        templateConfigured: Boolean(db.config?.templateConfigured),
        themeMode: db.config?.themeMode || 'light',
        lightPalette: settings.lightPalette || null,
        darkPalette: settings.darkPalette || null,
        templateSettings: settings,
        config: db.config
      });
    } catch (err: any) {
      return c.json({ error: 'Failed to retrieve admin theme settings', details: err.message }, 500);
    }
  });

  router.post('/admin/theme-settings', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant theme operations.'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { activeMode, lightPalette, darkPalette, activeTemplate, settings: rawSettings } = req.body || {};
      const db = readDatabase();
      if (!db.config) db.config = {};

      if (activeMode) db.config.themeMode = activeMode;
      if (activeTemplate) {
        const resolved = await resolveTemplateFromDbOrNeon(activeTemplate, db);
        if (resolved) {
          db.config.layoutTemplate = resolved.id;
          db.config.activeThemeLayout = resolved.id;
          db.config.templateConfigured = true;
        }
      }

      const targetLayout = db.config.layoutTemplate || DEFAULT_TEMPLATE_ID;
      if (!db.config.templateSettings) db.config.templateSettings = {};
      if (!db.config.templateSettings[targetLayout]) db.config.templateSettings[targetLayout] = {} as any;

      if (lightPalette) db.config.templateSettings[targetLayout].lightPalette = lightPalette;
      if (darkPalette) db.config.templateSettings[targetLayout].darkPalette = darkPalette;
      if (rawSettings) {
        db.config.templateSettings[targetLayout] = {
          ...db.config.templateSettings[targetLayout],
          ...rawSettings
        };
      }
      if (db.config.themeMode) {
        db.config.templateSettings[targetLayout].themeMode = db.config.themeMode;
      }

      ensureTemplateSettings(db);

      if (isUseNeon() && getNeonSql()) {
        const neonSql = getNeonSql();
        const saveAdminThemeSql = async () => {
          const activeTenantId = resolveCanonicalTenantId((req as any).tenant?.id || (req as any).user?.tenantId || CANONICAL_DEFAULT_TENANT_ID);
          await neonSql`
            INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
            VALUES (${generateStoreConfigId(activeTenantId)}, ${activeTenantId}, ${activeTenantId}, ${JSON.stringify(db.config)}, CURRENT_TIMESTAMP)
            ON CONFLICT (store_key) DO UPDATE SET id = COALESCE(store_config.id, EXCLUDED.id), data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP;
          `;
          if (activeTemplate && db.config.layoutTemplate) {
            await neonSql`
              INSERT INTO system_configuration (id, config_key, config_value, last_updated)
              VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'template_configured')}, 'template_configured', 'true', CURRENT_TIMESTAMP)
              ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
            `;
            await neonSql`UPDATE site_templates SET is_active = (template_id = ${db.config.layoutTemplate}), is_user_selected = (template_id = ${db.config.layoutTemplate}), updated_at = CURRENT_TIMESTAMP`;
          }
        };
        try {
          await saveAdminThemeSql();
        } catch (sqlErr: any) {
          if (sqlErr?.message && (sqlErr.message.includes('store_key') || sqlErr.message.includes('is_user_selected'))) {
            try {
              await ensureStoreConfigurationSchema(neonSql);
              await saveAdminThemeSql();
            } catch (retryErr: any) {
              console.error('[OmniStore] Admin theme settings SQL retry failed:', retryErr.message);
            }
          } else {
            console.error('[OmniStore] Admin theme settings SQL update failed:', sqlErr.message);
          }
        }
      }

      await writeDatabase(db);
      res.json({
        success: true,
        message: 'Theme settings successfully persisted to database and application state',
        templateConfigured: Boolean(db.config.templateConfigured),
        settings: db.config.templateSettings[targetLayout],
        config: db.config
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to persist theme settings', details: err.message });
    }
  }));
}
