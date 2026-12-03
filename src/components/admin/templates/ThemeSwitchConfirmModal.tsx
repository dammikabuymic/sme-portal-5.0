import React from 'react';
import { Check } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { ensureTemplateSettings } from '../../../utils/templateHelper';
import { stripTemplateSettingsAliases } from '../../../utils/industry/industryFooterDefaults';
import { generateAuditLogId } from '../../../utils/idGenerator';

interface ThemeSwitchConfirmModalProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  t: (key: string) => string;
  triggerStatus: (msg: string, status: any) => void;
  setPreviewLayout?: (layout: string | null) => void;
  confirmModalTmpl: { id: string; refNum: string; name: string };
  onClose: () => void;
}

export const ThemeSwitchConfirmModal: React.FC<ThemeSwitchConfirmModalProps> = ({
  db,
  onSaveDb,
  t,
  triggerStatus,
  setPreviewLayout,
  confirmModalTmpl,
  onClose
}) => {
  const handleConfirmSwitch = () => {
    const tmplId = confirmModalTmpl.id;
    let updatedDb = JSON.parse(JSON.stringify(db));
    if (!updatedDb.config.templateSettings) {
      updatedDb = ensureTemplateSettings(updatedDb);
    }

    if (!updatedDb.config.templateSettings![tmplId]) {
      const ensured = ensureTemplateSettings(db);
      updatedDb.config.templateSettings![tmplId] = JSON.parse(JSON.stringify(ensured.config.templateSettings![tmplId]));
    }
    updatedDb.config = stripTemplateSettingsAliases(updatedDb.config);

    const activeSettings = updatedDb.config.templateSettings![tmplId] || {};
    updatedDb.config.layoutTemplate = tmplId;
    updatedDb.config.activeThemeLayout = tmplId;
    updatedDb.config.templateConfigured = true;
    if (activeSettings.title) updatedDb.config.title = activeSettings.title;
    if (activeSettings.description) updatedDb.config.description = activeSettings.description;
    if (activeSettings.heroBannerImage) updatedDb.config.heroBannerImage = activeSettings.heroBannerImage;
    if (activeSettings.primaryColor) updatedDb.config.primaryColor = activeSettings.primaryColor;
    if (activeSettings.secondaryColor) updatedDb.config.secondaryColor = activeSettings.secondaryColor;
    if (activeSettings.fontStyle) updatedDb.config.fontStyle = activeSettings.fontStyle;
    if (activeSettings.aboutTitle) updatedDb.config.aboutTitle = activeSettings.aboutTitle;
    if (activeSettings.aboutText) updatedDb.config.aboutText = activeSettings.aboutText;
    if (activeSettings.aboutImage) {
      updatedDb.config.aboutImage = activeSettings.aboutImage;
      updatedDb.config.aboutImageUrl = activeSettings.aboutImage;
    }
    if (activeSettings.footerDescription) updatedDb.config.footerDescription = activeSettings.footerDescription;
    if (activeSettings.contactPhone) updatedDb.config.contactPhone = activeSettings.contactPhone;
    if (activeSettings.contactAddress) updatedDb.config.contactAddress = activeSettings.contactAddress;
    if (activeSettings.contactEmail) updatedDb.config.contactEmail = activeSettings.contactEmail;
    if (activeSettings.promoBannerText) updatedDb.config.promoBannerText = activeSettings.promoBannerText;
    if (activeSettings.promoBannerEnabled !== undefined) updatedDb.config.promoBannerEnabled = activeSettings.promoBannerEnabled;
    if (activeSettings.promoBannerBg) updatedDb.config.promoBannerBg = activeSettings.promoBannerBg;
    if (activeSettings.promoBannerTextColor) updatedDb.config.promoBannerTextColor = activeSettings.promoBannerTextColor;

    if (!Array.isArray(updatedDb.systemConfiguration)) {
      updatedDb.systemConfiguration = [];
    }
    [
      { key: 'layout_template', val: tmplId },
      { key: 'active_theme', val: tmplId },
      { key: 'template_configured', val: 'true' }
    ].forEach(({ key, val }) => {
      const idx = updatedDb.systemConfiguration.findIndex((sc: any) => sc.config_key === key);
      if (idx >= 0) {
        updatedDb.systemConfiguration[idx].config_value = val;
        updatedDb.systemConfiguration[idx].last_updated = new Date().toISOString();
      } else {
        updatedDb.systemConfiguration.push({
          config_key: key,
          config_value: val,
          last_updated: new Date().toISOString()
        });
      }
    });

    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Merchant Admin',
      action: 'Template Selected',
      details: `Activated layout template: ${confirmModalTmpl.name} (Ref #${confirmModalTmpl.refNum})`,
      timestamp: new Date().toISOString()
    });

    onSaveDb(updatedDb);

    const token = typeof window !== 'undefined'
      ? (sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '')
      : '';
    const authHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) authHeaders['Authorization'] = `Bearer ${token}`;

    (async () => {
      try {
        const [res1, res2] = await Promise.all([
          fetch('/api/templates/active', {
            method: 'POST',
            headers: authHeaders,
            credentials: 'include',
            body: JSON.stringify({
              templateId: tmplId,
              settings: activeSettings
            })
          }),
          fetch('/api/config/theme', {
            method: 'POST',
            headers: authHeaders,
            credentials: 'include',
            body: JSON.stringify({
              layoutTemplate: tmplId,
              templateConfigured: true,
              primaryColor: activeSettings?.primaryColor,
              secondaryColor: activeSettings?.secondaryColor,
              fontStyle: activeSettings?.fontStyle,
              settings: activeSettings
            })
          })
        ]);

        if (!res1.ok || !res2.ok) {
          const errData = await (res1.ok ? res2.json() : res1.json()).catch(() => ({}));
          throw new Error(errData.message || errData.error || `Server responded with HTTP ${!res1.ok ? res1.status : res2.status}`);
        }

        fetch('/api/cache/clear', {
          method: 'POST',
          headers: authHeaders,
          credentials: 'include'
        }).catch(() => {});

        if (setPreviewLayout) {
          setPreviewLayout(null);
        }
        const successMsg = t('theme_switch_success_toast') || `Successfully activated and persisted '${confirmModalTmpl.name}' live to database!`;
        triggerStatus(successMsg, 'success');
        onClose();
      } catch (err: any) {
        console.error('Failed active template table save:', err);
        triggerStatus(`Failed to persist template: ${err.message}`, 'error');
        onClose();
      }
    })();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-slate-200 text-left">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold shrink-0 border border-amber-200">
            ⚠️
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">{t('confirm_theme_switch_title') || 'Confirm Live Theme Switch'}</h3>
            <p className="text-xs text-slate-400">{t('tpl_reference_prefix') || 'Reference #'}{confirmModalTmpl.refNum}</p>
          </div>
        </div>

        <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
          <p>
            {t('confirm_theme_switch_desc') || 'You are about to switch the live website layout to'} <strong className="text-slate-900 font-bold">{confirmModalTmpl.name}</strong> (Ref #{confirmModalTmpl.refNum}).
          </p>
          <p className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-slate-500 font-mono text-[11px]">
            {t('confirm_theme_switch_note') || 'Note: Updating this will immediately apply this design, colors, typography, and page layout to the public live site.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleConfirmSwitch}
            className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-3xs"
          >
            <Check className="w-4 h-4" /> {t('confirm_theme_switch_btn') || 'Confirm & Switch Theme Live'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition cursor-pointer text-center"
          >
            {t('keep_current_theme_btn') || 'Keep Current Theme (No Switch)'}
          </button>
        </div>
      </div>
    </div>
  );
};
