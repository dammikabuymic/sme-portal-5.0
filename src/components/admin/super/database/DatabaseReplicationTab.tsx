import React from 'react';
import { History, RefreshCw, Play, CheckCircle2 } from 'lucide-react';

interface DatabaseReplicationTabProps {
  targetTenant: string;
  setTargetTenant: (val: string) => void;
  replicating: boolean;
  replicationSuccess: string | null;
  onReplicateToTenant: () => void;
}

export const DatabaseReplicationTab: React.FC<DatabaseReplicationTabProps> = ({
  targetTenant,
  setTargetTenant,
  replicating,
  replicationSuccess,
  onReplicateToTenant,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/90 space-y-4">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600" />
            Replicate to Independent Merchant Process
          </h4>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Deploys and synchronizes this store's catalog, category taxonomy, active templates, and configurations into an independent branch merchant tenant, preparing for multi-store central control.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Target Tenant Identifier
            </label>
            <input
              type="text"
              value={targetTenant}
              onChange={(e) => setTargetTenant(e.target.value)}
              placeholder="e.g. tenant-galle, tenant-kandy, tenant-negombo"
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white font-mono"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={onReplicateToTenant}
              disabled={replicating}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer border-0 shadow-xs"
            >
              {replicating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Deploy Replication Process
            </button>
          </div>
        </div>

        {replicationSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{replicationSuccess}</span>
          </div>
        )}
      </div>
    </div>
  );
};
