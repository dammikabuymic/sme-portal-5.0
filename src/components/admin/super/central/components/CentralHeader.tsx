import React from 'react';
import { Server, Zap, RefreshCw } from 'lucide-react';

interface CentralHeaderProps {
  activeTabSection: 'vendors' | 'connection' | 'features' | 'database' | 'updates';
  setActiveTabSection: (section: 'vendors' | 'connection' | 'features' | 'database' | 'updates') => void;
  isConnected: boolean;
  lastSyncTime: string | null;
  onRefresh: () => void;
}

export function CentralHeader({
  activeTabSection,
  setActiveTabSection,
  isConnected,
  lastSyncTime,
  onRefresh
}: CentralHeaderProps) {
  const sections: { id: 'vendors' | 'connection' | 'features' | 'database' | 'updates'; label: string }[] = [
    { id: 'vendors', label: 'Vendors & Onboarding' },
    { id: 'connection', label: 'HQ Server Handshake' },
    { id: 'features', label: 'Feature Flags Matrix' },
    { id: 'database', label: 'Schema & Metrics' },
    { id: 'updates', label: 'Software Channels' }
  ];

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs mb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Server className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Central HQ Management Console</h2>
            <p className="text-xs text-slate-500 font-medium">Telemetry, remote feature matrix, and enterprise update deployment.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
            <span className="text-slate-600">{isConnected ? 'CONNECTED TO HQ' : 'DISCONNECTED'}</span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition border-0 cursor-pointer"
            title="Refresh Central Status"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-6 pb-1">
        {sections.map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveTabSection(s.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-normal sm:whitespace-nowrap text-left border-0 cursor-pointer ${
              activeTabSection === s.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/80'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
