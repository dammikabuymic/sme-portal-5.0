import React from 'react';
import { Check, Sparkles, Save } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { registerRuntimeSiteTemplates, resolveCanonicalTemplateId, resolveTemplateRenderArchetype } from '../../../utils/templateHelper';
import { preloadTemplateBundle } from '../../../utils/templatePreloader';
import { BUILTIN_TEMPLATE_CARDS } from './templateCatalog';
import { ThemeSwitchConfirmModal } from './ThemeSwitchConfirmModal';

interface TemplateSelectionGridProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  t: (key: string) => string;
  triggerStatus: (msg: string, status: any) => void;
  previewLayout?: string | null;
  setPreviewLayout?: (layout: string | null) => void;
}

export function TemplateSelectionGrid({
  db,
  onSaveDb,
  t,
  triggerStatus,
  previewLayout = null,
  setPreviewLayout
}: TemplateSelectionGridProps) {
  const [confirmModalTmpl, setConfirmModalTmpl] = React.useState<{ id: string; refNum: string; name: string } | null>(null);

  React.useEffect(() => {
    if (Array.isArray(db?.siteTemplates)) {
      registerRuntimeSiteTemplates(db.siteTemplates);
    }
  }, [db?.siteTemplates]);

  const allTemplates = React.useMemo(() => {
    const known = new Set(BUILTIN_TEMPLATE_CARDS.map(item => item.id));
    const extras = (Array.isArray(db?.siteTemplates) ? db.siteTemplates : [])
      .filter((st: any) => st?.template_id && !known.has(String(st.template_id).trim().toLowerCase()))
      .map((st: any, idx: number) => {
        const tid = String(st.template_id).trim().toLowerCase();
        const refNum = st.template_ref ? String(st.template_ref) : String(11 + idx);
        const archetype = resolveTemplateRenderArchetype(tid, db.siteTemplates);
        const primary = st.settings?.primaryColor || '#047857';
        const secondary = st.settings?.secondaryColor || '#0f172a';
        return {
          id: tid,
          refNum,
          name: st.template_name || `Template #${refNum}: ${tid}`,
          tagline: `REF #${refNum} | ${archetype.toUpperCase()} CUSTOM`,
          desc: st.description || `Custom storefront template inheriting ${archetype} structural archetype.`,
          colors: [primary, secondary, '#64748b'],
          font: st.settings?.fontStyle ? `${String(st.settings.fontStyle)} (Custom)` : 'Adaptive'
        };
      });
    return [...BUILTIN_TEMPLATE_CARDS, ...extras];
  }, [db?.siteTemplates]);

  const activeTmplId = resolveCanonicalTemplateId(db.config.layoutTemplate || 'emerald', db.siteTemplates);
  const activeCard = allTemplates.find(item => item.id === activeTmplId) || allTemplates[0];
  const activeInfo = { refNum: activeCard.refNum, name: activeCard.name };

  const handlePurgeCache = async () => {
    try {
      triggerStatus(t('tpl_purging_toast') || 'Purging server template cache and reloading database state...', 'info');
      const token = typeof window !== 'undefined'
        ? (sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '')
        : '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/cache/clear', {
        method: 'POST',
        headers,
        credentials: 'include'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 403) {
          const dbRes = await fetch(`/api/db?_t=${Date.now()}`, { headers, credentials: 'include' });
          const dbJson = await dbRes.json().catch(() => null);
          if (dbRes.ok && dbJson) {
            onSaveDb(dbJson);
            if (setPreviewLayout) setPreviewLayout(null);
            triggerStatus(t('tpl_purged_toast') || 'Database reloaded from server.', 'success');
            return;
          }
        }
        throw new Error(data.message || data.error || `HTTP ${res.status}`);
      }
      if (data && data.db) {
        onSaveDb(data.db);
      } else {
        const dbRes = await fetch(`/api/db?_t=${Date.now()}`, { headers, credentials: 'include' });
        const dbJson = await dbRes.json().catch(() => null);
        if (dbRes.ok && dbJson) onSaveDb(dbJson);
      }
      if (setPreviewLayout) setPreviewLayout(null);
      triggerStatus(t('tpl_purged_toast') || 'Template cache cleared & live database refreshed successfully!', 'success');
    } catch (err: any) {
      console.error('Failed to clear cache:', err);
      triggerStatus(err?.message || 'Failed to clear cache.', 'error');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in text-left">
      <div className="bg-gradient-to-r from-emerald-900 via-teal-950 to-slate-900 p-5 sm:p-6 rounded-2xl text-white shadow-md border border-emerald-700/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded border border-emerald-500/30">
              {t('tpl_active_ref') || 'ACTIVE REF #'}{activeInfo.refNum}
            </span>
            <span className="bg-emerald-500 text-slate-950 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <Check className="w-3 h-3 text-slate-950" /> {t('tpl_saved_persisted') || 'SAVED & PERSISTED IN DATABASE'}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-black text-white pt-1">
            {t('tpl_currently_operating_on') || 'Currently Operating On:'} {activeInfo.name}
          </h3>
          <p className="text-xs text-emerald-100/80 font-sans">
            {t('tpl_banner_desc') || 'All storefront templates are pre-configured. Selecting any template below will instantly apply and save its layout, colors, and typography live.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full sm:w-auto">
          <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl border border-white/10 shrink-0 justify-between sm:justify-start text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full border border-white/30" style={{ backgroundColor: db.config.primaryColor || '#047857' }} />
              <span className="font-bold">{db.config.primaryColor || '#047857'}</span>
            </div>
            <span className="text-emerald-400">|</span>
            <span className="text-emerald-200 font-sans capitalize">{db.config.fontStyle || 'serif'} {t('tpl_font_suffix') || 'Font'}</span>
          </div>

          <button
            type="button"
            onClick={handlePurgeCache}
            className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs px-4 py-3 rounded-xl uppercase transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{t('tpl_purge_cache_btn') || 'Purge Cache & Refresh DB'}</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/85 space-y-6 text-left">
        <div>
          <h3 className="text-lg font-bold text-slate-900">{t('select_template_layout_title') || 'Select Website Template Layout'}</h3>
          <p className="text-xs text-slate-500 mt-1">
            {t('select_template_layout_desc') || 'Choose from 10 distinct storefront templates. Each template has its reference number (#01 - #10), independent styling, colors, fonts, and localized content presets.'}
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allTemplates.map(tmpl => {
            const isActive = activeTmplId === tmpl.id;
            const englishTemplateName = tmpl.name;
            const localizedDesc = t(`tmpl_desc_${tmpl.id}`) && t(`tmpl_desc_${tmpl.id}`) !== `tmpl_desc_${tmpl.id}` ? t(`tmpl_desc_${tmpl.id}`) : tmpl.desc;
            return (
              <div 
                key={tmpl.id} 
                className={`border rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all relative ${
                  isActive 
                    ? 'border-emerald-600 bg-emerald-50/20 shadow-xs ring-1 ring-emerald-500/50' 
                    : 'border-slate-200/80 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="bg-slate-100 text-slate-800 text-[10px] font-mono font-black px-2 py-0.5 rounded border border-slate-200">
                    REF #{tmpl.refNum}
                  </span>
                  {isActive && (
                    <span className="bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> {t('active_style_badge') || 'ACTIVE STYLE'}
                    </span>
                  )}
                </div>

                <div className="space-y-2 text-left">
                  <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">{tmpl.tagline}</p>
                  <h4 className="text-base font-bold text-slate-900">{englishTemplateName}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">{localizedDesc}</p>
                </div>
                
                <div className="space-y-3 pt-2">
                  <div className="flex gap-2.5 items-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">{t('colors_label') || 'Colors:'}</span>
                    <div className="flex gap-1.5">
                      {tmpl.colors.map((c, idx) => (
                        <span key={idx} className="w-3.5 h-3.5 rounded-full border border-slate-200" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  </div>
                  
                  <div className="text-[10px] text-slate-400 font-medium text-left">
                    {t('typography_label') || 'Typography:'} <strong className="text-slate-700">{tmpl.font}</strong>
                  </div>
                  
                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      onMouseEnter={() => { preloadTemplateBundle(tmpl.id, db.siteTemplates).catch(() => {}); }}
                      onClick={() => {
                        preloadTemplateBundle(tmpl.id, db.siteTemplates).catch(() => {});
                        if (setPreviewLayout) {
                          if (previewLayout === tmpl.id) {
                            setPreviewLayout(null);
                            triggerStatus(t('cleared_preview_toast') || 'Cleared layout preview. Returned to active live theme.', 'info');
                          } else {
                            setPreviewLayout(tmpl.id);
                            triggerStatus(t('previewing_style_toast') || `Previewing style '${englishTemplateName}'! Click 'View Storefront' in top header to see it live.`, 'success');
                          }
                        }
                      }}
                      className={`w-full py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        previewLayout === tmpl.id
                          ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-black shadow-3xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {previewLayout === tmpl.id 
                        ? (t('currently_previewing_btn') || 'Currently Previewing (Click to Cancel)') 
                        : (t('live_preview_layout_btn') || 'Live Preview Layout')}
                    </button>

                    <button
                      type="button"
                      onMouseEnter={() => { preloadTemplateBundle(tmpl.id, db.siteTemplates).catch(() => {}); }}
                      onClick={() => {
                        if (isActive) return;
                        preloadTemplateBundle(tmpl.id, db.siteTemplates).catch(() => {});
                        setConfirmModalTmpl({ id: tmpl.id, refNum: tmpl.refNum, name: tmpl.name });
                      }}
                      className={`w-full py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        isActive
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-default'
                          : 'bg-slate-900 hover:bg-slate-800 text-white shadow-3xs'
                      }`}
                      disabled={isActive}
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isActive ? (t('active_status') || 'Active') : `${t('tpl_save_set_active_prefix') || 'Save & Set Active'} (${tmpl.refNum})`}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {confirmModalTmpl && (
        <ThemeSwitchConfirmModal
          db={db}
          onSaveDb={onSaveDb}
          t={t}
          triggerStatus={triggerStatus}
          setPreviewLayout={setPreviewLayout}
          confirmModalTmpl={confirmModalTmpl}
          onClose={() => setConfirmModalTmpl(null)}
        />
      )}
    </div>
  );
}
