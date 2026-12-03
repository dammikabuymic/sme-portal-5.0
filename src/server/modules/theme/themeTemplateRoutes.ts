import { Hono } from 'hono';
import { adaptHandler, readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../../kernel';
import { ensureTemplateSettings, DEFAULT_TEMPLATE_ID } from '../../../utils/templateHelper';
import { refreshCacheFromRelational } from '../../database/initDb';
import { ensureStoreConfigurationSchema } from '../../database/migrations';
import { EdgeAuthService } from '../../../services/authService';
import { CANONICAL_DEFAULT_TENANT_ID, generateDeterministicSystemId, generateStoreConfigId, ID_PREFIX, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { tenantContextMiddleware, requireOnboardingCompleted, rejectSuperAdminBusinessOp } from '../../middleware/tenantGuard';
import { normalizeTemplateId, resolveTemplateFromDbOrNeon } from './themeTemplateCatalog';

export function registerThemeTemplateRoutes(router: Hono): void {
  router.get('/templates', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    c.header('Pragma', 'no-cache');
    try {
      if (isUseNeon() && getNeonSql()) {
        await refreshCacheFromRelational();
      }
      const db = readDatabase();
      const activeTemplateId = db.config?.layoutTemplate || DEFAULT_TEMPLATE_ID;
      return c.json({
        success: true,
        activeTemplateId,
        templateConfigured: Boolean(db.config?.templateConfigured),
        templates: db.siteTemplates || [],
        config: db.config
      });
    } catch (err: any) {
      return c.json({ error: 'Failed to retrieve site templates', details: err.message }, 500);
    }
  });

  router.get('/templates/active', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    c.header('Pragma', 'no-cache');
    try {
      if (isUseNeon() && getNeonSql()) {
        await refreshCacheFromRelational();
      }
      const db = readDatabase();
      const activeTemplateId = normalizeTemplateId(db.config?.layoutTemplate, db) || DEFAULT_TEMPLATE_ID;
      const activeTemplate = (db.siteTemplates || []).find((t: any) => t.template_id === activeTemplateId) || {
        template_id: activeTemplateId,
        is_active: true,
        is_user_selected: Boolean(db.config?.templateConfigured)
      };
      return c.json({
        success: true,
        activeTemplateId,
        templateConfigured: Boolean(db.config?.templateConfigured),
        activeTemplate,
        config: db.config,
        templateSettings: db.config?.templateSettings?.[activeTemplateId] || null
      });
    } catch (err: any) {
      return c.json({ error: 'Failed to retrieve active template from database table', details: err.message }, 500);
    }
  });

  router.post('/templates/active', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant theme operations.'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { templateId: rawTemplateId, settings, themeMode } = req.body || {};
      if (!rawTemplateId) {
        return res.status(400).json({ error: 'MISSING_TEMPLATE_ID', message: 'Missing required field templateId' });
      }

      const db = readDatabase();
      const tmplMeta = await resolveTemplateFromDbOrNeon(rawTemplateId, db);
      if (!tmplMeta) {
        return res.status(400).json({
          error: 'INVALID_TEMPLATE_IDENTIFIER',
          message: `Unknown template identifier '${rawTemplateId}'. Must be a canonical template (1 through 10) or a registered site template.`
        });
      }

      const templateId = tmplMeta.id;
      if (!db.config) {
        db.config = {};
      }
      db.config.layoutTemplate = templateId;
      db.config.activeThemeLayout = templateId;
      db.config.templateConfigured = true;

      const effectiveThemeMode = themeMode || settings?.themeMode;
      if (effectiveThemeMode !== undefined) {
        if (effectiveThemeMode !== 'light' && effectiveThemeMode !== 'dark') {
          return res.status(400).json({ error: 'INVALID_THEME_MODE', message: 'themeMode must be either "light" or "dark"' });
        }
        db.config.themeMode = effectiveThemeMode;
      }

      if (settings) {
        if (!db.config.templateSettings) db.config.templateSettings = {};
        db.config.templateSettings[templateId] = {
          ...db.config.templateSettings[templateId],
          ...settings
        };
      }
      if (db.config.themeMode) {
        if (!db.config.templateSettings) db.config.templateSettings = {};
        if (!db.config.templateSettings[templateId]) db.config.templateSettings[templateId] = {} as any;
        db.config.templateSettings[templateId].themeMode = db.config.themeMode;
      }

      ensureTemplateSettings(db);

      if (isUseNeon() && getNeonSql()) {
        const neonSql = getNeonSql();
        const saveActiveTemplateSql = async () => {
          try {
            await neonSql`
              INSERT INTO site_templates (id, template_id, template_number, template_name, template_ref, base_layout, description, is_active, is_user_selected, updated_at)
              VALUES (${generateDeterministicSystemId(ID_PREFIX.TEMPLATE, templateId)}, ${templateId}, ${tmplMeta.number}, ${tmplMeta.name}, ${tmplMeta.ref}, ${tmplMeta.baseLayout}, ${tmplMeta.name}, TRUE, TRUE, CURRENT_TIMESTAMP)
              ON CONFLICT (template_id) DO UPDATE SET id = COALESCE(site_templates.id, EXCLUDED.id), is_active = TRUE, is_user_selected = TRUE, updated_at = CURRENT_TIMESTAMP;
            `;
          } catch {
            await neonSql`
              INSERT INTO site_templates (id, template_id, template_number, template_name, template_ref, description, is_active, is_user_selected, updated_at)
              VALUES (${generateDeterministicSystemId(ID_PREFIX.TEMPLATE, templateId)}, ${templateId}, ${tmplMeta.number}, ${tmplMeta.name}, ${tmplMeta.ref}, ${tmplMeta.name}, TRUE, TRUE, CURRENT_TIMESTAMP)
              ON CONFLICT (template_id) DO UPDATE SET id = COALESCE(site_templates.id, EXCLUDED.id), is_active = TRUE, is_user_selected = TRUE, updated_at = CURRENT_TIMESTAMP;
            `;
          }
          await neonSql`UPDATE site_templates SET is_active = FALSE, is_user_selected = FALSE WHERE template_id != ${templateId}`;
          await neonSql`
            INSERT INTO system_configuration (id, config_key, config_value, last_updated)
            VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'layout_template')}, 'layout_template', ${templateId}, CURRENT_TIMESTAMP)
            ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
          `;
          await neonSql`
            INSERT INTO system_configuration (id, config_key, config_value, last_updated)
            VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'active_theme')}, 'active_theme', ${templateId}, CURRENT_TIMESTAMP)
            ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
          `;
          await neonSql`
            INSERT INTO system_configuration (id, config_key, config_value, last_updated)
            VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'template_configured')}, 'template_configured', 'true', CURRENT_TIMESTAMP)
            ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
          `;
          if (db.config.themeMode) {
            await neonSql`
              INSERT INTO system_configuration (id, config_key, config_value, last_updated)
              VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'theme_mode')}, 'theme_mode', ${db.config.themeMode}, CURRENT_TIMESTAMP)
              ON CONFLICT (config_key) DO UPDATE SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP;
            `;
          }
          const activeTenantId = resolveCanonicalTenantId((req as any).tenant?.id || (req as any).user?.tenantId || CANONICAL_DEFAULT_TENANT_ID);
          await neonSql`
            INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
            VALUES (${generateStoreConfigId(activeTenantId)}, ${activeTenantId}, ${activeTenantId}, ${JSON.stringify(db.config)}, CURRENT_TIMESTAMP)
            ON CONFLICT (store_key) DO UPDATE SET id = COALESCE(store_config.id, EXCLUDED.id), data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP;
          `;
        };
        try {
          await saveActiveTemplateSql();
        } catch (sqlErr: any) {
          if (sqlErr?.message && (sqlErr.message.includes('store_key') || sqlErr.message.includes('is_user_selected'))) {
            try {
              await ensureStoreConfigurationSchema(neonSql);
              await saveActiveTemplateSql();
            } catch (retryErr: any) {
              console.error('[OmniStore] Active template SQL retry failed:', retryErr.message);
            }
          } else {
            console.error('[OmniStore] Active template SQL update failed:', sqlErr.message);
          }
        }
      }

      await writeDatabase(db);
      res.json({
        success: true,
        message: `Active template successfully updated in database table 'site_templates' to '${templateId}' (Ref #${tmplMeta.ref})`,
        activeTemplateId: templateId,
        templateConfigured: true,
        templateNumber: tmplMeta.number,
        templateRef: tmplMeta.ref,
        themeMode: db.config.themeMode,
        config: db.config,
        siteTemplates: db.siteTemplates || []
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to update active template in database table', details: err.message });
    }
  }));
}
