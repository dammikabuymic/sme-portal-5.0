import React from 'react';
import { Layers, RefreshCw, CheckCircle2 } from 'lucide-react';

interface DatabaseRestructureTabProps {
  restructuring: boolean;
  restructureLogs: string[];
  onRestructure: () => void;
}

export const DatabaseRestructureTab: React.FC<DatabaseRestructureTabProps> = ({
  restructuring,
  restructureLogs,
  onRestructure,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              Database Restructuring & Schema Integrity Sweep
            </h4>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Performs deep schema validation, optimizes multi-tenant B-Tree indexes, cleans orphan foreign references, repairs missing configuration columns, and normalizes template settings.
            </p>
          </div>

          <button
            onClick={onRestructure}
            disabled={restructuring}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition flex items-center gap-2 cursor-pointer border-0 shadow-xs shrink-0"
          >
            {restructuring ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
            Run Full Restructure & Repair
          </button>
        </div>

        {restructureLogs.length > 0 && (
          <div className="p-4 bg-slate-900 rounded-xl space-y-2 font-mono text-xs text-slate-200">
            <p className="text-emerald-400 font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Restructuring Completed Successfully
            </p>
            <div className="space-y-1 text-[11px] text-slate-300">
              {restructureLogs.map((log, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-indigo-400">❯</span>
                  <span>{log}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
