import React from 'react';
import { Palette, Paintbrush } from 'lucide-react';
import { StoreDatabase } from '../../types';
import { TemplateSelectionGrid } from './templates/TemplateSelectionGrid';
import { TemplateCustomizerForm } from './templates/TemplateCustomizerForm';

interface TemplatesTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  t: (key: string) => string;
  renderLocal: (val: any) => string;
  triggerStatus: (msg: string, status: any) => void;
  previewLayout?: string | null;
  setPreviewLayout?: (layout: string | null) => void;
  activeTab: 'select_template' | 'customize_template';
  setActiveTab?: (tab: 'select_template' | 'customize_template') => void;
}

export default function TemplatesTab({
  db,
  onSaveDb,
  t,
  renderLocal,
  triggerStatus,
  previewLayout = null,
  setPreviewLayout,
  activeTab,
  setActiveTab
}: TemplatesTabProps) {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Sub-navigation bar for Template Management */}
      {setActiveTab && (
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2.5 sm:gap-3 bg-slate-900/80 p-2 rounded-xl sm:rounded-2xl border border-slate-800 shadow-sm">
          <div className="flex flex-wrap justify-center items-center gap-1.5 p-1 bg-slate-950/70 rounded-xl border border-slate-800/80 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('select_template')}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-black rounded-lg transition-all border-0 cursor-pointer ${
                activeTab === 'select_template'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span>{t('select_modify_template') || '10 Storefront Layouts'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('customize_template')}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-black rounded-lg transition-all border-0 cursor-pointer ${
                activeTab === 'customize_template'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5 shrink-0" />
              <span>{t('customize_template_theme') || 'Theme & Style Customizer'}</span>
            </button>
          </div>

          <div className="px-3 py-1 text-[10px] sm:text-[11px] text-slate-400 font-mono flex items-center justify-center gap-2 w-full sm:w-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            {t('tpl_active_label') || 'Active:'} <strong className="text-emerald-400 font-semibold">{db.config.layoutTemplate || 'emerald'}</strong>
          </div>
        </div>
      )}

      {activeTab === 'select_template' ? (
        <TemplateSelectionGrid
          db={db}
          onSaveDb={onSaveDb}
          t={t}
          triggerStatus={triggerStatus}
          previewLayout={previewLayout}
          setPreviewLayout={setPreviewLayout}
        />
      ) : (
        <TemplateCustomizerForm
          db={db}
          onSaveDb={onSaveDb}
          t={t}
          renderLocal={renderLocal}
          triggerStatus={triggerStatus}
        />
      )}
    </div>
  );
}
