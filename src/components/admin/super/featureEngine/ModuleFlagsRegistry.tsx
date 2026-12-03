import React from 'react';
import { Cpu, Lock, RotateCcw, CheckCircle2, Sliders, Sparkles } from 'lucide-react';

interface ModuleFlagsRegistryProps {
  featureFlags: any[];
  isLoadingFlags: boolean;
  handleToggleFlag: (featureKey: string, newEnabledState: boolean) => void;
  handleResetFlags: () => void;
}

export function ModuleFlagsRegistry({
  featureFlags,
  isLoadingFlags,
  handleToggleFlag,
  handleResetFlags
}: ModuleFlagsRegistryProps) {
  return (
    <div className="space-y-5 border-t border-slate-100 pt-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h5 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
            <Cpu className="w-4 h-4 text-indigo-600" /> Controlled Module Registry & Feature Flags
          </h5>
          <p className="text-[11px] text-slate-500">
            Dynamically enable or disable store modules without code redeployments. Changes sync live across back-end services and merchant navigation.
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetFlags}
          disabled={isLoadingFlags}
          className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer shrink-0 border border-slate-200"
        >
          <RotateCcw className="w-3 h-3 text-slate-500" />
          Reset Baseline
        </button>
      </div>

      {/* 1. System Core Platform Infrastructure */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-emerald-600" />
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">System Core Platform Infrastructure (Locked)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {featureFlags.filter(f => f.is_system_core).map((flag) => (
            <div key={flag.feature_key} className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-3 flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-extrabold text-xs text-slate-800 break-words">{flag.name}</span>
                  <span className="bg-emerald-100 text-emerald-800 text-[8px] font-black px-1.5 py-0.5 rounded uppercase shrink-0">SYSTEM CORE</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-snug break-words">{flag.description}</p>
              </div>
              <div className="shrink-0 flex items-center gap-1 text-emerald-600 font-bold text-[10px]">
                <CheckCircle2 className="w-4 h-4" />
                <span>ACTIVE</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Optional Commerce & Platform Modules */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-3.5 h-3.5 text-indigo-600" />
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Optional Commerce & Platform Modules</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {featureFlags.filter(f => !f.is_system_core && f.category !== 'ai_tools' && f.category !== 'integrations').map((flag) => (
            <div key={flag.feature_key} className={`border rounded-xl p-3 flex items-start justify-between gap-2 transition-all ${flag.enabled ? 'bg-indigo-50/30 border-indigo-200/80' : 'bg-white border-slate-200'}`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-extrabold text-xs text-slate-800 break-words">{flag.name}</span>
                  <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase shrink-0 ${flag.enabled ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                    {flag.enabled ? 'ENABLED' : 'DISABLED'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-snug break-words">{flag.description}</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  checked={flag.enabled}
                  onChange={(e) => handleToggleFlag(flag.feature_key, e.target.checked)}
                  disabled={isLoadingFlags}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Advanced AI & Future Integrations */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Advanced AI & Future Service Connectors</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {featureFlags.filter(f => !f.is_system_core && (f.category === 'ai_tools' || f.category === 'integrations')).map((flag) => (
            <div key={flag.feature_key} className={`border rounded-xl p-3 flex items-start justify-between gap-2 transition-all ${flag.enabled ? 'bg-amber-50/40 border-amber-200' : 'bg-white border-slate-200'}`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-extrabold text-xs text-slate-800 break-words">{flag.name}</span>
                  <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase shrink-0 ${flag.enabled ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>
                    {flag.enabled ? 'ENABLED' : 'DISABLED'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-snug break-words">{flag.description}</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  checked={flag.enabled}
                  onChange={(e) => handleToggleFlag(flag.feature_key, e.target.checked)}
                  disabled={isLoadingFlags}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
