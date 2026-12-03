import React from 'react';
import { Globe, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { GlossarySubTab } from '../useGlossaryState';

interface GlossaryHeaderProps {
  glossarySubTab: GlossarySubTab;
  setGlossarySubTab: (tab: GlossarySubTab) => void;
  ctsOnline: boolean | null;
  counts?: {
    overrides: number;
    botanical: number;
    dictionary_db: number;
    hitl: number;
  };
  t?: (key: string) => string;
}

export function GlossaryHeader({
  glossarySubTab,
  setGlossarySubTab,
  ctsOnline,
  counts,
  t = (k) => k
}: GlossaryHeaderProps) {
  const tabs: { id: GlossarySubTab; label: string; count?: number }[] = [
    {
      id: 'overrides',
      label: t('glossary_tab_overrides') || 'Priority Term Glossary',
      count: counts?.overrides
    },
    {
      id: 'botanical',
      label: t('glossary_tab_industry_terms') || 'Industry Terminology',
      count: counts?.botanical
    },
    {
      id: 'dictionary_db',
      label: t('glossary_tab_dictionary_db') || 'Dictionary DB',
      count: counts?.dictionary_db
    },
    {
      id: 'hitl',
      label: t('glossary_tab_hitl') || 'HITL Cache Logs',
      count: counts?.hitl
    },
    {
      id: 'crawler',
      label: t('glossary_tab_crawler') || 'Site Localizer Crawler'
    },
    {
      id: 'cts',
      label: t('glossary_tab_cts') || 'CTS Service Status'
    }
  ];

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-6 border border-slate-200/90 shadow-xs space-y-4 sm:space-y-5 text-center md:text-left">
      <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-3 sm:gap-4">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-2.5 sm:gap-3.5">
          <span className="p-2 sm:p-2.5 bg-indigo-50 border border-indigo-200/80 text-indigo-600 rounded-xl shrink-0">
            <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
              {t('glossary_main_title') || 'Industry Terminology & Localization Glossary'}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed mx-auto md:mx-0">
              {t('glossary_main_subtitle') ||
                'Define authoritative Sinhala, Tamil, and English translations for products and industry terms. The translation engine always checks this glossary first before calling external translators.'}
            </p>
          </div>
        </div>

        {ctsOnline !== null && (
          <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[10px] sm:text-[11px] font-bold shrink-0 self-center md:self-start">
            {ctsOnline ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            )}
            <span className="text-slate-700">
              CTS: {ctsOnline ? (t('cts_online_badge') || 'ONLINE') : (t('cts_offline_badge') || 'OFFLINE')}
            </span>
          </div>
        )}
      </div>

      {/* 4-Tier Translation Resolution Priority Pipeline */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-center md:justify-start gap-1.5 sm:gap-2 text-[10px] sm:text-[11px]">
        <span className="font-bold text-slate-500 uppercase tracking-wider text-[9px] sm:text-[10px] w-full md:w-auto md:mr-1 text-center md:text-left">
          {t('translation_priority_order') || 'Lookup Priority:'}
        </span>
        <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
          <span className="tabular-nums font-mono text-[9px] sm:text-[10px]">1.</span>
          {t('priority_step_glossary') || 'Admin Glossary & Term Overrides'}
        </span>
        <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
        <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md bg-white text-slate-700 border border-slate-200 font-semibold">
          <span className="tabular-nums font-mono text-[9px] sm:text-[10px]">2.</span>
          {t('priority_step_cache') || 'Verified HITL Cache'}
        </span>
        <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
        <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md bg-white text-slate-700 border border-slate-200 font-semibold">
          <span className="tabular-nums font-mono text-[9px] sm:text-[10px]">3.</span>
          {t('priority_step_cts') || 'CTS Repository'}
        </span>
        <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
        <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md bg-white text-slate-700 border border-slate-200 font-semibold">
          <span className="tabular-nums font-mono text-[9px] sm:text-[10px]">4.</span>
          {t('priority_step_external') || 'Gemini AI / Google API'}
        </span>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 sm:gap-2 pt-2 border-t border-slate-100">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setGlossarySubTab(tab.id)}
            className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-bold transition whitespace-normal sm:whitespace-nowrap text-center sm:text-left border cursor-pointer inline-flex items-center justify-center gap-1.5 sm:gap-2 ${
              glossarySubTab === tab.id
                ? 'bg-slate-900 text-white border-slate-900 shadow-3xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`text-[9px] sm:text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                  glossarySubTab === tab.id
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

