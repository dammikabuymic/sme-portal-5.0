import React, { useState } from 'react';
import { Save, Loader2, CheckCircle2, AlertCircle, RotateCcw, Layers, Download } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { useTheme } from '../../../context/ThemeContext';
import { TEMPLATE_DEFAULT_PALETTES, ColorPalette } from '../../../utils/theme/templatePalettes';
import { ConfigService } from '../../../services/configService';
import { applyDocumentTheme } from '../../../utils/themeController';
import { resolveCanonicalTemplateId, resolveTemplateRenderArchetype } from '../../../utils/templateHelper';
import { ThemePaletteStudioSection } from './customizer/ThemePaletteStudioSection';
import { ThemePreviewAndMenusSection } from './customizer/ThemePreviewAndMenusSection';

interface TemplateCustomizerFormProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  t: (key: string) => string;
  renderLocal: (val: any) => string;
  triggerStatus: (msg: string, status: any) => void;
}

export function TemplateCustomizerForm({
  db,
  onSaveDb,
  t,
  renderLocal,
  triggerStatus
}: TemplateCustomizerFormProps) {
  const theme = useTheme();
  const [isSaving, setIsSaving] = useState(false);
  const [modeSaving, setModeSaving] = useState<'light' | 'dark' | null>(null);
  const activeTmplId = resolveCanonicalTemplateId(db.config.layoutTemplate || theme.settings.activeTemplate || 'emerald', db.siteTemplates);
  const archetypeTmplId = resolveTemplateRenderArchetype(activeTmplId, db.siteTemplates);
  const [selectedMode, setSelectedMode] = useState<'light' | 'dark'>(theme.settings.activeMode || db.config.themeMode || 'light');
  const [saveStatus, setSaveStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  let settings: any = db.config.templateSettings?.[activeTmplId];
  if (!settings) {
    settings = db.config.templateSettings?.[resolveCanonicalTemplateId(db.config.layoutTemplate || 'emerald', db.siteTemplates)] || {};
  }

  const activePair = theme.settings.allTemplatePalettes?.[activeTmplId] || {
    light: settings?.lightPalette || TEMPLATE_DEFAULT_PALETTES[activeTmplId]?.light || TEMPLATE_DEFAULT_PALETTES[archetypeTmplId]?.light || TEMPLATE_DEFAULT_PALETTES.emerald.light,
    dark: settings?.darkPalette || TEMPLATE_DEFAULT_PALETTES[activeTmplId]?.dark || TEMPLATE_DEFAULT_PALETTES[archetypeTmplId]?.dark || TEMPLATE_DEFAULT_PALETTES.emerald.dark
  };

  const currentPalette = selectedMode === 'light' ? activePair.light : activePair.dark;

  const handleTokenChange = (tokenKey: keyof ColorPalette, hexVal: string) => {
    theme.updatePalette(selectedMode, { [tokenKey]: hexVal });
    const updatedDb = JSON.parse(JSON.stringify(db));
    if (!updatedDb.config.templateSettings) updatedDb.config.templateSettings = {};
    if (!updatedDb.config.templateSettings[activeTmplId]) updatedDb.config.templateSettings[activeTmplId] = {};
    const modeKey = selectedMode === 'light' ? 'lightPalette' : 'darkPalette';
    if (!updatedDb.config.templateSettings[activeTmplId][modeKey]) {
      updatedDb.config.templateSettings[activeTmplId][modeKey] = { ...currentPalette };
    }
    updatedDb.config.templateSettings[activeTmplId][modeKey][tokenKey] = hexVal;
    onSaveDb(updatedDb);
  };

  const handleCopyHex = (tokenKey: string, hexVal: string) => {
    navigator.clipboard.writeText(hexVal);
    setCopiedToken(tokenKey);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleModeSwitch = (mode: 'light' | 'dark') => {
    setSelectedMode(mode);
    theme.setMode(mode);
    setModeSaving(mode);
    updateActiveSettings('themeMode', mode);
  };

  const updateActiveSettings = async (field: string, val: any) => {
    setSaveStatus(null);
    const updatedDb = JSON.parse(JSON.stringify(db));
    if (!updatedDb.config.templateSettings) updatedDb.config.templateSettings = {};
    if (!updatedDb.config.templateSettings[activeTmplId]) updatedDb.config.templateSettings[activeTmplId] = {};

    updatedDb.config.templateSettings[activeTmplId][field] = val;
    if (field === 'themeMode') {
      updatedDb.config.themeMode = val;
      applyDocumentTheme(val);
    }
    if (field === 'primaryColor') updatedDb.config.primaryColor = val;
    if (field === 'secondaryColor') updatedDb.config.secondaryColor = val;
    if (field === 'fontStyle') updatedDb.config.fontStyle = val;

    setIsSaving(true);
    try {
      const token = sessionStorage.getItem('csrlmpToken') || '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/config/theme', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          layoutTemplate: activeTmplId,
          templateConfigured: true,
          primaryColor: updatedDb.config.primaryColor,
          secondaryColor: updatedDb.config.secondaryColor,
          fontStyle: updatedDb.config.fontStyle,
          themeMode: updatedDb.config.themeMode,
          settings: updatedDb.config.templateSettings[activeTmplId],
          lightPalette: theme.settings.lightPalette,
          darkPalette: theme.settings.darkPalette,
          allTemplatePalettes: theme.settings.allTemplatePalettes
        })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || errJson.error || `HTTP ${res.status}`);
      }

      updatedDb.config.templateConfigured = true;
      onSaveDb(updatedDb);
      setSaveStatus({ message: `Template customization '${field}' saved and synced live to database!`, type: 'success' });
      triggerStatus(`Template customization '${field}' saved successfully!`, 'success');
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err: any) {
      setSaveStatus({ message: `Failed to save: ${err.message}`, type: 'error' });
      triggerStatus(`Failed to save: ${err.message}`, 'error');
    } finally {
      setIsSaving(false);
      setModeSaving(null);
    }
  };

  const handleSaveLayoutWidth = async (width: string) => {
    setIsSaving(true);
    try {
      await ConfigService.saveStoreConfig({ maxDesktopContentWidth: width });
      const updatedDb = JSON.parse(JSON.stringify(db));
      if (!updatedDb.config) updatedDb.config = {};
      updatedDb.config.maxDesktopContentWidth = width;
      onSaveDb(updatedDb);
      setSaveStatus({ message: `Layout width (${width}) saved successfully!`, type: 'success' });
      triggerStatus(`Layout width saved: ${width}`, 'success');
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err: any) {
      setSaveStatus({ message: `Failed to save layout width: ${err.message}`, type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportThemeJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({
      templateId: activeTmplId,
      themeMode: selectedMode,
      lightPalette: activePair.light,
      darkPalette: activePair.dark
    }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `store-theme-${activeTmplId}-${selectedMode}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    triggerStatus(t('tpl_exported_toast') || 'Theme configuration successfully exported as JSON!', 'success');
  };

  const handleSaveThemeStudio = async () => {
    setIsSaving(true);
    setSaveStatus(null);
    try {
      await theme.saveTheme();
      const updatedDb = JSON.parse(JSON.stringify(db));
      if (!updatedDb.config) updatedDb.config = {};
      updatedDb.config.layoutTemplate = activeTmplId;
      updatedDb.config.activeThemeLayout = activeTmplId;
      updatedDb.config.templateConfigured = true;
      updatedDb.config.themeMode = selectedMode;
      if (!updatedDb.config.templateSettings) updatedDb.config.templateSettings = {};
      updatedDb.config.templateSettings[activeTmplId] = {
        ...(updatedDb.config.templateSettings[activeTmplId] || {}),
        themeMode: selectedMode,
        lightPalette: theme.settings.lightPalette,
        darkPalette: theme.settings.darkPalette
      };
      onSaveDb(updatedDb);
      const savedMsg = t('tpl_theme_saved_toast') || 'Theme palettes and template configuration successfully saved!';
      setSaveStatus({ message: savedMsg, type: 'success' });
      triggerStatus(savedMsg, 'success');
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err: any) {
      setSaveStatus({ message: err.message, type: 'error' });
      triggerStatus(err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const customSiteTemplate = Array.isArray(db.siteTemplates)
    ? db.siteTemplates.find((st: any) => String(st?.template_id || '').trim().toLowerCase() === activeTmplId)
    : undefined;
  const activeTemplateDisplayName = customSiteTemplate?.template_name || TEMPLATE_DEFAULT_PALETTES[activeTmplId]?.name || activeTmplId;

  return (
    <div className="space-y-6 animate-fade-in text-left font-sans">
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200/85 space-y-8">
        <div className="border-b border-slate-100 pb-5 flex flex-col lg:flex-row justify-between lg:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full text-[11px] font-extrabold uppercase tracking-wider mb-2">
              <span>{t('tpl_active_template_badge') || 'Active Template:'} {activeTemplateDisplayName}</span>
            </div>
            <h3 className="text-xl font-black text-slate-900 flex items-center gap-2.5">
              <Layers className="w-6 h-6 text-emerald-600" />
              <span>{t('tpl_customizer_title') || 'Theme Style & Color Customizer'}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {t('tpl_customizer_desc') || 'Customize tokenized dual-mode color palettes for the active template, layout width, typography, and menu navigation.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportThemeJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer border-0 shadow-2xs"
              title={t('tpl_export_json') || 'Export JSON'}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('tpl_export_json') || 'Export JSON'}</span>
            </button>
            <button
              type="button"
              onClick={() => theme.resetToTemplateDefaults()}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer border-0 shadow-2xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('tpl_reset_defaults') || 'Reset Defaults'}</span>
            </button>
            <button
              type="button"
              onClick={handleSaveThemeStudio}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold transition cursor-pointer shadow-md shadow-emerald-600/20 disabled:opacity-60 border-0"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{isSaving ? (t('saving_btn') || 'Saving...') : (t('tpl_save_theme_btn') || 'Save Theme Configuration')}</span>
            </button>
          </div>
        </div>

        {saveStatus && (
          <div className={`p-4 rounded-2xl border flex items-center gap-3 text-xs font-bold animate-fade-in ${
            saveStatus.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}>
            {saveStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
            <span>{saveStatus.message}</span>
          </div>
        )}

        <ThemePaletteStudioSection
          activeTemplateDisplayName={activeTemplateDisplayName}
          selectedMode={selectedMode}
          isSaving={isSaving}
          modeSaving={modeSaving}
          currentPalette={currentPalette}
          copiedToken={copiedToken}
          onModeSwitch={handleModeSwitch}
          onTokenChange={handleTokenChange}
          onCopyHex={handleCopyHex}
          t={t}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-100">
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              🖥️ {t('tpl_layout_width_title') || 'Storefront Layout & Viewport Width'}
            </h4>
            <p className="text-[11px] text-slate-500">
              {t('tpl_layout_width_desc') || 'Choose full-width edge-to-edge fluid layout or bounded max-width boxed display.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'full', label: 'Full-Width (100%)' },
                { id: '1200px', label: 'Boxed 1200px' },
                { id: '1280px', label: 'Boxed 1280px (7XL)' },
                { id: '1440px', label: 'Boxed 1440px' },
                { id: '1600px', label: 'Boxed 1600px' }
              ].map(wOpt => {
                const currentWidth = db.config.maxDesktopContentWidth || 'full';
                const isSelected = currentWidth === wOpt.id;
                return (
                  <button
                    key={wOpt.id}
                    type="button"
                    onClick={() => handleSaveLayoutWidth(wOpt.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <p className="text-xs font-bold">{wOpt.label}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              ✏️ {t('typography_font_style_title') || 'Typography & Font Style'}
            </h4>
            <p className="text-[11px] text-slate-500">
              {t('tpl_typography_desc') || 'Select font family styling for storefront headings and body copy.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { label: t('tpl_font_serif') || 'Classical Serif', value: 'serif' },
                { label: t('tpl_font_sans') || 'Modern Sans', value: 'sans' },
                { label: t('tpl_font_mono') || 'Technical Mono', value: 'mono' },
                { label: t('tpl_font_display') || 'Editorial Display', value: 'display' }
              ].map(fontOpt => {
                const isSelected = (settings?.fontStyle || db.config.fontStyle || 'sans') === fontOpt.value;
                return (
                  <button
                    key={fontOpt.value}
                    type="button"
                    onClick={() => updateActiveSettings('fontStyle', fontOpt.value)}
                    className={`p-3 text-left border rounded-xl transition cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-750'
                    }`}
                  >
                    <p className="text-xs font-bold">{fontOpt.label}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <ThemePreviewAndMenusSection
          db={db}
          onSaveDb={onSaveDb}
          currentPalette={currentPalette}
          renderLocal={renderLocal}
          triggerStatus={triggerStatus}
          t={t}
        />
      </div>
    </div>
  );
}
