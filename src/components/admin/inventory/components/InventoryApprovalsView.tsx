import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { InventoryAdjustmentLedger } from '../types';
import { REASON_CODES } from '../constants';

interface InventoryApprovalsViewProps {
  ledgerEntries: InventoryAdjustmentLedger[];
  handleApproveReject: (adjId: string, action: 'APPROVE' | 'REJECT') => void;
  t?: (key: string) => string;
}

export function InventoryApprovalsView({ ledgerEntries, handleApproveReject, t = (k: string) => k }: InventoryApprovalsViewProps) {
  const pending = ledgerEntries.filter(e => e.status === 'PENDING_APPROVAL');

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 text-left space-y-6 shadow-xs">
      <div>
        <h3 className="text-base font-bold text-slate-950 flex items-center gap-1.5">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          {t('inv_approvals_title') || 'Tiered Audit & Control Review Queue'}
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          {t('inv_approvals_desc') || 'Manual stock corrections that exceed safety thresholds are intercepted here. Stock balance mutations do not execute until an authorized manager approves.'}
        </p>
      </div>

      {/* Mobile Stacked Approval Cards */}
      <div className="md:hidden divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
        {pending.length === 0 ? (
          <div className="px-5 py-12 text-center text-slate-400 text-xs font-semibold italic">
            {t('inv_approvals_empty') || 'Approvals queue is clean! No major stock adjustments are pending authorization.'}
          </div>
        ) : (
          pending.map((entry, idx) => {
            const rc = REASON_CODES[entry.reason_code_id] || { name: entry.reason_code_id, financialTag: 'N/A' };
            const financialImpact = Math.abs(entry.delta_quantity) * entry.unit_cost;
            return (
              <div key={idx} className="p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900 block">{entry.adjustment_id}</span>
                    <span className="text-[10px] text-slate-400">{new Date(entry.created_at).toLocaleString()}</span>
                  </div>
                  <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">{entry.sku_code}</span>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold text-slate-800">{rc.name}</span>
                    <span className="text-[9px] text-slate-500 font-semibold uppercase">{rc.financialTag}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                    <span className="font-black text-rose-600">{entry.delta_quantity} units</span>
                    <span className="font-black text-slate-900">Rs. {financialImpact.toLocaleString()}</span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Requestor: <strong>{entry.user_id}</strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleApproveReject(entry.adjustment_id, 'APPROVE')}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] px-3.5 py-1.5 rounded-lg transition cursor-pointer border-0"
                  >
                    {t('inv_approve_btn') || 'Approve'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApproveReject(entry.adjustment_id, 'REJECT')}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] px-3.5 py-1.5 rounded-lg transition cursor-pointer border-0"
                  >
                    {t('inv_reject_btn') || 'Reject'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl">
        <table className="w-full min-w-[740px] text-xs text-slate-600">
          <thead className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-left border-b border-slate-200">
            <tr>
              <th className="px-5 py-3.5">Submission Detail</th>
              <th className="px-5 py-3.5">SKU Specification</th>
              <th className="px-5 py-3.5">Reason Category</th>
              <th className="px-5 py-3.5 text-right">Adjustment Delta</th>
              <th className="px-5 py-3.5 text-right">Estimated Impact</th>
              <th className="px-5 py-3.5">Admin Requestor</th>
              <th className="px-5 py-3.5 text-center">Supervisor Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {pending.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-slate-400 font-semibold italic">
                  {t('inv_approvals_empty') || 'Approvals queue is clean! No major stock adjustments are pending authorization.'}
                </td>
              </tr>
            ) : (
              pending.map((entry, idx) => {
                const rc = REASON_CODES[entry.reason_code_id] || { name: entry.reason_code_id, financialTag: 'N/A' };
                const financialImpact = Math.abs(entry.delta_quantity) * entry.unit_cost;
                return (
                  <tr key={idx} className="hover:bg-slate-50/50 transition">
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-slate-900 block">{entry.adjustment_id}</span>
                      <span className="text-[10px] text-slate-400">{new Date(entry.created_at).toLocaleString()}</span>
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                      {entry.sku_code}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-slate-800 block">{rc.name}</span>
                      <span className="text-[9px] text-slate-400 font-semibold uppercase">{rc.financialTag}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-black text-rose-600">
                      {entry.delta_quantity} units
                    </td>
                    <td className="px-5 py-3.5 text-right font-black text-slate-900">
                      Rs. {financialImpact.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-700">
                      {entry.user_id}
                    </td>
                    <td className="px-5 py-3.5 text-center space-x-2">
                      <button
                        type="button"
                        onClick={() => handleApproveReject(entry.adjustment_id, 'APPROVE')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-3 py-1.5 rounded-lg transition cursor-pointer border-0"
                      >
                        {t('inv_approve_btn') || 'Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproveReject(entry.adjustment_id, 'REJECT')}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] px-3 py-1.5 rounded-lg transition cursor-pointer border-0"
                      >
                        {t('inv_reject_btn') || 'Reject'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
