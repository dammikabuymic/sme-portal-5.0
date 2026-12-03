import React from 'react';
import { RefreshCw, Sliders } from 'lucide-react';

interface CentralFeaturesSectionProps {
  featureFlags: any[];
  isSyncing: boolean;
  onSyncFeatures: () => void;
  onToggleFlag: (featureKey: string, enabled: boolean) => void;
}

export function CentralFeaturesSection({
  featureFlags,
  isSyncing,
  onSyncFeatures,
  onToggleFlag
}: CentralFeaturesSectionProps) {
  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-black text-slate-800">Remote Feature Flags Matrix</h3>
        </div>
        <button
          type="button"
          onClick={onSyncFeatures}
          disabled={isSyncing}
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{isSyncing ? 'Syncing...' : 'Sync Feature Matrix'}</span>
        </button>
      </div>

      <div className="divide-y divide-slate-100">
        {featureFlags.map((flag, idx) => {
          const flagKey = String(flag.feature_key || flag.key || flag.id || idx);
          const isLockedCore = Boolean(flag.is_system_core);
          return (
            <div key={flagKey} className="py-3 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-slate-800">{flag.name || flagKey}</p>
                  {isLockedCore && (
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">CORE</span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500">{flag.description || 'System feature toggle'}</p>
              </div>
              {isLockedCore ? (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                  LOCKED ON
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => onToggleFlag(flagKey, !flag.enabled)}
                  className={`px-3 py-1.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
                    flag.enabled
                      ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  {flag.enabled ? 'ENABLED' : 'DISABLED'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
