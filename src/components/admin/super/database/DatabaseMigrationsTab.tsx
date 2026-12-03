import React from 'react';
import { ArrowUpCircle, RefreshCw, CheckCircle2, AlertTriangle, Terminal } from 'lucide-react';

export interface MigrationRecord {
  version: string;
  name: string;
  status: 'APPLIED' | 'PENDING';
  executedAt?: string | null;
  executionTimeMs?: number | null;
}

interface DatabaseMigrationsTabProps {
  currentVersion: string;
  migrations: MigrationRecord[];
  loadingMigrations: boolean;
  onRefresh: () => void;
}

export const DatabaseMigrationsTab: React.FC<DatabaseMigrationsTabProps> = ({
  currentVersion,
  migrations,
  loadingMigrations,
  onRefresh,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ArrowUpCircle className="w-4 h-4 text-emerald-600" />
            Schema Versioning Registry (Read-Only)
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Current Applied Version: <span className="font-mono font-bold text-slate-800">{currentVersion}</span> • Total Defined Migrations: <span className="font-bold text-slate-800">{migrations.length}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onRefresh}
            disabled={loadingMigrations}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-2 cursor-pointer border-0"
            title="Refresh migration registry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingMigrations ? 'animate-spin' : ''}`} />
            Refresh Status
          </button>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200/90 rounded-2xl p-4 flex items-start gap-3">
        <Terminal className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
        <div className="text-xs text-amber-900 space-y-1">
          <p className="font-bold">
            HTTP Migration Execution Disabled — Operator CLI Required
          </p>
          <p className="text-amber-800 leading-relaxed">
            Schema migrations cannot be executed over HTTP endpoints or edge workers. Operators must apply pending migrations from a controlled environment with a direct Neon PostgreSQL connection using <code className="px-1.5 py-0.5 bg-amber-100 rounded font-mono text-[11px]">npm run db:status -- --require-db</code> and <code className="px-1.5 py-0.5 bg-amber-100 rounded font-mono text-[11px]">npm run db:migrate</code>.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="divide-y divide-slate-100">
          {migrations.map((mig) => (
            <div key={mig.version} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition">
              <div className="flex items-center gap-3">
                <span className="w-12 text-center font-mono text-xs font-bold px-2 py-1 bg-slate-100 rounded-lg text-slate-700">
                  {mig.version}
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-900">{mig.name}</p>
                  {mig.executedAt && (
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                      Executed: {new Date(mig.executedAt).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-md border flex items-center gap-1 ${
                  mig.status === 'APPLIED' 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {mig.status === 'APPLIED' ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                  {mig.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
