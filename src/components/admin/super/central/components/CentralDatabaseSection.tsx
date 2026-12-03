import React from 'react';
import { Database, RefreshCw } from 'lucide-react';

interface CentralDatabaseSectionProps {
  dbMetrics: any;
  isSyncingDb: boolean;
  onSyncDb: () => void;
}

export function CentralDatabaseSection({ dbMetrics, isSyncingDb, onSyncDb }: CentralDatabaseSectionProps) {
  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-black text-slate-800">Database Metrics & Schema Verification</h3>
        </div>
        <button
          type="button"
          onClick={onSyncDb}
          disabled={isSyncingDb}
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDb ? 'animate-spin' : ''}`} />
          <span>{isSyncingDb ? 'Optimizing...' : 'Sync Schema & Optimize'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 text-center">
          <p className="text-[10px] font-bold text-slate-400">Schema Version</p>
          <p className="text-sm font-black text-slate-800 mt-1">v{dbMetrics.schemaVersion || '039'}</p>
        </div>
        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 text-center">
          <p className="text-[10px] font-bold text-slate-400">Products Count</p>
          <p className="text-sm font-black text-slate-800 mt-1">{dbMetrics.productsCount}</p>
        </div>
        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 text-center">
          <p className="text-[10px] font-bold text-slate-400">Categories Count</p>
          <p className="text-sm font-black text-slate-800 mt-1">{dbMetrics.categoriesCount}</p>
        </div>
        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 text-center">
          <p className="text-[10px] font-bold text-slate-400">Orders Count</p>
          <p className="text-sm font-black text-slate-800 mt-1">{dbMetrics.ordersCount}</p>
        </div>
      </div>
    </div>
  );
}
