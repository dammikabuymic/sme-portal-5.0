import React from 'react';
import { Save, Zap } from 'lucide-react';

interface CentralConnectionSectionProps {
  centralUrl: string;
  setCentralUrl: (url: string) => void;
  heartbeatInterval: number;
  setHeartbeatInterval: (val: number) => void;
  autoSyncFeatures: boolean;
  setAutoSyncFeatures: (val: boolean) => void;
  autoSyncSchema: boolean;
  setAutoSyncSchema: (val: boolean) => void;
  telemetrySharing: boolean;
  setTelemetrySharing: (val: boolean) => void;
  onConnect: () => void;
  onSaveConfig: () => void;
  isConnecting: boolean;
  isSavingConfig: boolean;
}

export function CentralConnectionSection({
  centralUrl,
  setCentralUrl,
  heartbeatInterval,
  setHeartbeatInterval,
  autoSyncFeatures,
  setAutoSyncFeatures,
  autoSyncSchema,
  setAutoSyncSchema,
  telemetrySharing,
  setTelemetrySharing,
  onConnect,
  onSaveConfig,
  isConnecting,
  isSavingConfig
}: CentralConnectionSectionProps) {
  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 max-w-2xl">
      <h3 className="text-base font-black text-slate-800">HQ Server Handshake & Credentials</h3>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Central API Gateway URL</label>
          <input
            type="url"
            value={centralUrl}
            onChange={(e) => setCentralUrl(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Heartbeat Interval (Minutes)</label>
          <input
            type="number"
            min={1}
            value={heartbeatInterval}
            onChange={(e) => setHeartbeatInterval(parseInt(e.target.value) || 15)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <label className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={autoSyncFeatures} onChange={(e) => setAutoSyncFeatures(e.target.checked)} className="rounded" />
            <span>Auto-Sync Features</span>
          </label>
          <label className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={autoSyncSchema} onChange={(e) => setAutoSyncSchema(e.target.checked)} className="rounded" />
            <span>Auto-Sync Schema</span>
          </label>
          <label className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={telemetrySharing} onChange={(e) => setTelemetrySharing(e.target.checked)} className="rounded" />
            <span>Health Telemetry</span>
          </label>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onSaveConfig}
            disabled={isSavingConfig}
            className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition border-0 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Save className="w-4 h-4" /> {isSavingConfig ? 'Saving...' : 'Save Central Config'}
          </button>
          <button
            type="button"
            onClick={onConnect}
            disabled={isConnecting}
            className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition border-0 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Zap className="w-4 h-4" /> {isConnecting ? 'Handshaking...' : 'Test TLS Handshake & Sync'}
          </button>
        </div>
      </div>
    </div>
  );
}
