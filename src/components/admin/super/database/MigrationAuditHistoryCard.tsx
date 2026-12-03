import React from 'react';
import { Clock, RefreshCw } from 'lucide-react';

interface MigrationAuditHistoryCardProps {
  auditHistory: any[];
  loadingHistory: boolean;
  onRefresh: () => void;
}

export const MigrationAuditHistoryCard: React.FC<MigrationAuditHistoryCardProps> = ({
  auditHistory,
  loadingHistory,
  onRefresh
}) => {
  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-600" />
          <h4 className="text-sm font-bold text-slate-900">Migration Audit Trail</h4>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loadingHistory}
          className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition cursor-pointer border-0 bg-transparent"
          title="Refresh History"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {auditHistory.length > 0 ? (
        <>
          {/* Mobile Stacked Card List */}
          <div className="md:hidden space-y-2.5">
            {auditHistory.map((log: any) => (
              <div key={log.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold font-mono ${
                    log.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                    log.status === 'READY_FOR_CUTOVER' ? 'bg-indigo-100 text-indigo-800' :
                    log.status === 'FAILED' || log.status === 'ROLLBACK_REQUIRED' ? 'bg-rose-100 text-rose-800' :
                    'bg-slate-100 text-slate-800'
                  }`}>
                    {log.status}
                  </span>
                  <span className="font-mono text-slate-500 text-[11px]">
                    {log.durationMs ? `${log.durationMs}ms` : '—'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-medium text-slate-800">{log.initiatorEmail || 'SuperAdmin'}</span>
                  <span className="font-mono text-slate-500">{new Date(log.createdAt).toLocaleString()}</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 pt-1 text-[11px] font-mono text-slate-600">
                  <div>
                    <span className="text-[10px] font-sans font-bold uppercase text-slate-400 mr-1.5">Source:</span>
                    <span className="break-words">{log.sourceHostMasked}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-sans font-bold uppercase text-slate-400 mr-1.5">Target:</span>
                    <span className="break-words">{log.targetHostMasked}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-semibold">Timestamp</th>
                  <th className="py-2 px-3 font-semibold">Initiator</th>
                  <th className="py-2 px-3 font-semibold">Status / Step</th>
                  <th className="py-2 px-3 font-semibold">Source Host</th>
                  <th className="py-2 px-3 font-semibold">Target Host</th>
                  <th className="py-2 px-3 font-semibold text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {auditHistory.map((log: any) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="py-2 px-3 font-medium">{log.initiatorEmail || 'SuperAdmin'}</td>
                    <td className="py-2 px-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold font-mono ${
                        log.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                        log.status === 'READY_FOR_CUTOVER' ? 'bg-indigo-100 text-indigo-800' :
                        log.status === 'FAILED' || log.status === 'ROLLBACK_REQUIRED' ? 'bg-rose-100 text-rose-800' :
                        'bg-slate-100 text-slate-800'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-500 break-words min-w-[140px]">{log.sourceHostMasked}</td>
                    <td className="py-2 px-3 font-mono text-slate-500 break-words min-w-[140px]">{log.targetHostMasked}</td>
                    <td className="py-2 px-3 text-right font-mono">{log.durationMs ? `${log.durationMs}ms` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="text-center py-6 text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
          No historical migration audit logs recorded yet.
        </div>
      )}
    </div>
  );
};
