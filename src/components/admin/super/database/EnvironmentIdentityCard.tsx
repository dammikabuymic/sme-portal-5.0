import React from 'react';
import { Server, RefreshCw } from 'lucide-react';

export interface EnvironmentIdentity {
  installationId: string;
  tenantId: string;
  environment: string;
  appVersion: string;
  requiredSchemaVersion: string;
  currentSchemaVersion: string;
  databaseHostMasked: string;
  providerType: string;
  maintenanceMode: boolean;
  maintenanceReason?: string;
  migrationsTotal?: number;
}

interface EnvironmentIdentityCardProps {
  identity: EnvironmentIdentity | null;
  loadingIdentity: boolean;
  onRefresh: () => void;
}

export const EnvironmentIdentityCard: React.FC<EnvironmentIdentityCardProps> = ({
  identity,
  loadingIdentity,
  onRefresh
}) => {
  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Server className="w-5 h-5 text-indigo-600" />
          <h4 className="text-sm font-bold text-slate-900">Current Environment & Installation Identity</h4>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loadingIdentity}
          className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition cursor-pointer border-0 bg-transparent"
          title="Refresh Environment"
        >
          <RefreshCw className={`w-4 h-4 ${loadingIdentity ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {identity ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 block uppercase">Installation ID</span>
            <span className="text-xs font-mono font-bold text-slate-800 break-all block mt-0.5">{identity.installationId}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 block uppercase">Environment</span>
            <span className="text-xs font-bold text-emerald-700 uppercase block mt-0.5">{identity.environment}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 block uppercase">Schema Version</span>
            <span className="text-xs font-mono font-bold text-indigo-700 block mt-0.5">
              Current: {identity.currentSchemaVersion} / Required: {identity.requiredSchemaVersion}
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 block uppercase">Maintenance Mode</span>
            <span className={`text-xs font-bold block mt-0.5 ${identity.maintenanceMode ? 'text-amber-600' : 'text-slate-600'}`}>
              {identity.maintenanceMode ? 'ACTIVE (Cutover)' : 'INACTIVE'}
            </span>
          </div>
          <div className="sm:col-span-2 md:col-span-4 p-3 bg-slate-50 rounded-xl border border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-slate-400 block uppercase">Authoritative Database Host (Masked)</span>
              <span className="text-xs font-mono text-slate-700 break-all block mt-0.5">{identity.databaseHostMasked}</span>
            </div>
            <span className="text-xs px-2.5 py-1 bg-indigo-50 text-indigo-700 font-bold rounded-lg border border-indigo-100">
              {identity.providerType}
            </span>
          </div>
        </div>
      ) : (
        <div className="text-xs text-slate-400 py-4 text-center">Loading installation metadata...</div>
      )}
    </div>
  );
};
