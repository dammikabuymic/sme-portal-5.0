import React from 'react';
import { 
  Activity, CheckCircle2, Lock, RotateCcw, XCircle, Check 
} from 'lucide-react';

interface ActiveMigrationJobCardProps {
  activeJob: any;
  executingCutover: boolean;
  executingRollback: boolean;
  cancelling: boolean;
  onOpenCutoverConfirm: () => void;
  onRollback: () => void;
  onCancelJob: () => void;
}

export const ActiveMigrationJobCard: React.FC<ActiveMigrationJobCardProps> = ({
  activeJob,
  executingCutover,
  executingRollback,
  cancelling,
  onOpenCutoverConfirm,
  onRollback,
  onCancelJob
}) => {
  if (!activeJob) return null;

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Activity className="w-5 h-5 text-indigo-600 shrink-0" />
          <h4 className="text-sm font-bold text-slate-900 break-words">Migration Pipeline Status: {activeJob.id}</h4>
        </div>
        <span className={`text-xs font-bold px-3 py-1 rounded-xl uppercase font-mono ${
          activeJob.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
          activeJob.status === 'READY_FOR_CUTOVER' ? 'bg-indigo-100 text-indigo-800' :
          activeJob.status === 'FAILED' || activeJob.status === 'ROLLBACK_REQUIRED' ? 'bg-rose-100 text-rose-800' :
          'bg-amber-100 text-amber-800 animate-pulse'
        }`}>
          {activeJob.status}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap justify-between gap-2 text-xs font-bold text-slate-700">
          <span>{activeJob.step}</span>
          <span>{activeJob.progressPercent}%</span>
        </div>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-indigo-600 transition-all duration-300 rounded-full"
            style={{ width: `${activeJob.progressPercent}%` }}
          />
        </div>
      </div>

      {/* Table-by-Table Validation Comparison */}
      {activeJob.validation && (
        <div className="space-y-3 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              Post-Import Data Validation Report ({activeJob.validation.tablesMatched}/{activeJob.validation.totalTablesChecked} Tables Matched)
            </span>
            <span className="text-xs font-mono text-emerald-700 font-bold">
              {activeJob.validation.passed ? '100% Non-Destructive Integrity Verified' : 'Discrepancies Detected'}
            </span>
          </div>

          {/* Mobile Stacked Card List */}
          <div className="md:hidden max-h-56 overflow-y-auto space-y-2">
            {activeJob.validation.diffs?.map((d: any) => (
              <div
                key={d.tableName}
                className={`p-3 rounded-xl border border-slate-200 text-xs space-y-1.5 ${
                  d.matched ? 'bg-slate-50/50' : 'bg-rose-50/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-slate-800 break-words">{d.tableName}</span>
                  {d.matched ? (
                    <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold text-[11px] shrink-0">
                      <Check className="w-3 h-3" /> Matched
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-rose-600 font-bold text-[11px] shrink-0">
                      <XCircle className="w-3 h-3" /> Discrepancy
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono">
                  <span>Source: <strong className="text-slate-900">{d.sourceCount}</strong></span>
                  <span>Target: <strong className="text-slate-900">{d.targetCount}</strong></span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block max-h-48 overflow-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-semibold">Table Name</th>
                  <th className="py-2 px-3 font-semibold text-right">Source Count</th>
                  <th className="py-2 px-3 font-semibold text-right">Target Count</th>
                  <th className="py-2 px-3 font-semibold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {activeJob.validation.diffs?.map((d: any) => (
                  <tr key={d.tableName} className={d.matched ? 'hover:bg-slate-50' : 'bg-rose-50/50'}>
                    <td className="py-1.5 px-3 font-mono">{d.tableName}</td>
                    <td className="py-1.5 px-3 text-right font-mono">{d.sourceCount}</td>
                    <td className="py-1.5 px-3 text-right font-mono">{d.targetCount}</td>
                    <td className="py-1.5 px-3 text-center">
                      {d.matched ? (
                        <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold text-[11px]">
                          <Check className="w-3 h-3" /> Matched
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-rose-600 font-bold text-[11px]">
                          <XCircle className="w-3 h-3" /> Discrepancy
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Controlled Cutover Controls */}
      {activeJob.status === 'READY_FOR_CUTOVER' && (
        <div className="p-4 bg-indigo-50/80 rounded-xl border border-indigo-200 space-y-3">
          <div className="flex items-start gap-2 text-indigo-900">
            <Lock className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
            <div className="text-xs space-y-1">
              <p className="font-bold">Target Database is Fully Replicated & Verified!</p>
              <p className="text-indigo-700 leading-relaxed">
                All tables have been topologically transferred and verified. To finalize, approve cutover. 
                Maintenance mode will be briefly activated during the runtime switch, and instant rollback remains available.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenCutoverConfirm}
              disabled={executingCutover}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-sm border-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {executingCutover ? 'Executing Cutover...' : 'Approve & Execute Controlled Cutover'}
            </button>

            <button
              type="button"
              onClick={onRollback}
              disabled={executingRollback}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
              Rollback to Source
            </button>

            <button
              type="button"
              onClick={onCancelJob}
              disabled={cancelling}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Rollback button if already cutover or failed */}
      {activeJob.status === 'COMPLETED' && (
        <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Cutover completed! The application is operating against the target database.</span>
          </div>
          <button
            type="button"
            onClick={onRollback}
            disabled={executingRollback}
            className="px-3 py-1.5 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3 text-amber-600" />
            Emergency Rollback to Source
          </button>
        </div>
      )}
    </div>
  );
};
