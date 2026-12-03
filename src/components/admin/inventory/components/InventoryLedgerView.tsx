import React from 'react';
import { History } from 'lucide-react';
import { InventoryAdjustmentLedger } from '../types';
import { REASON_CODES } from '../constants';

interface InventoryLedgerViewProps {
  ledgerEntries: InventoryAdjustmentLedger[];
  reconstructionTime: string;
  setReconstructionTime: (time: string) => void;
  reconstructedStock: Record<string, number> | null;
  setReconstructedStock: (val: Record<string, number> | null) => void;
  handleReconstructStock: () => void;
  t?: (key: string) => string;
}

export function InventoryLedgerView({
  ledgerEntries,
  reconstructionTime,
  setReconstructionTime,
  reconstructedStock,
  setReconstructedStock,
  handleReconstructStock,
  t = (k: string) => k
}: InventoryLedgerViewProps) {
  return (
    <div className="space-y-6 text-left">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-xs">
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <History className="w-4.5 h-4.5 text-emerald-600" />
          {t('inv_ledger_recon_title') || 'GAAP Compliance: Point-in-Time Inventory Reconstruction'}
        </h4>
        <p className="text-xs text-slate-500">
          {t('inv_ledger_recon_desc') || 'Select a historic date and timestamp. The engine traverses all approved ledger events chronologically to compute exact stock volume at that moment.'}
        </p>

        <div className="flex items-center gap-3 flex-wrap">
          <input
            type="datetime-local"
            value={reconstructionTime}
            onChange={(e) => setReconstructionTime(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
          <button
            type="button"
            onClick={handleReconstructStock}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer border-0"
          >
            {t('inv_reconstruct_btn') || 'Reconstruct Historic Balances'}
          </button>
          {reconstructedStock && (
            <button
              type="button"
              onClick={() => setReconstructedStock(null)}
              className="text-xs text-slate-500 hover:text-slate-800 font-bold border-0 bg-transparent cursor-pointer"
            >
              {t('inv_clear_recon') || 'Clear Reconstruction'}
            </button>
          )}
        </div>

        {reconstructedStock && (
          <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 space-y-3">
            <p className="text-xs font-extrabold text-emerald-950">Reconstructed Stock Balance at {new Date(reconstructionTime).toLocaleString()}:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {Object.keys(reconstructedStock).map(sku => (
                <div key={sku} className="bg-white p-3 rounded-xl border border-emerald-200/50 flex justify-between items-center">
                  <span className="font-mono text-xs font-bold text-slate-800">{sku}</span>
                  <span className="font-black text-xs text-emerald-900">{reconstructedStock[sku]} units</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-200 bg-slate-50 flex justify-between items-center flex-wrap gap-4">
          <div>
            <h4 className="text-sm font-bold text-slate-900">{t('inv_audit_stream_title') || 'Unalterable Audit Event Stream'}</h4>
            <p className="text-xs text-slate-500 mt-0.5">{t('inv_audit_stream_desc') || 'Chronological immutable log of all inventory events and adjustments.'}</p>
          </div>
          <span className="text-[10px] font-extrabold text-white bg-slate-800 px-3 py-1 rounded-md uppercase tracking-wider">
            {ledgerEntries.length}
          </span>
        </div>

        {/* Mobile Stacked Audit Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {ledgerEntries.length === 0 ? (
            <div className="px-5 py-8 text-center text-slate-400 text-xs font-semibold italic">
              {t('inv_ledger_empty') || 'No ledger transactions recorded. Execute a stock adjustment to create entries.'}
            </div>
          ) : (
            ledgerEntries.map((entry, idx) => {
              const rc = REASON_CODES[entry.reason_code_id] || { name: entry.reason_code_id, financialTag: 'N/A' };
              const isPositive = entry.delta_quantity > 0;
              return (
                <div key={idx} className="p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-slate-900 block">{entry.sku_code}</span>
                      <span className="font-mono text-[10px] font-bold text-slate-500">{entry.adjustment_id}</span>
                    </div>
                    {entry.status === 'APPROVED' ? (
                      <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[9px] px-2 py-0.5 rounded font-extrabold uppercase">COMMITTED</span>
                    ) : entry.status === 'REJECTED' ? (
                      <span className="bg-rose-50 border border-rose-200 text-rose-800 text-[9px] px-2 py-0.5 rounded font-extrabold uppercase">REJECTED</span>
                    ) : (
                      <span className="bg-amber-50 border border-amber-200 text-amber-800 text-[9px] px-2 py-0.5 rounded font-extrabold uppercase animate-pulse">PENDING REVIEW</span>
                    )}
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-slate-800">{rc.name}</span>
                      <span className="text-[9px] text-slate-500 font-semibold uppercase">{rc.financialTag}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                      <span className={`font-black font-mono ${isPositive ? 'text-emerald-700' : 'text-rose-600'}`}>
                        Delta: {isPositive ? `+${entry.delta_quantity}` : entry.delta_quantity}
                      </span>
                      <span className="font-bold text-slate-900 font-mono">
                        Balance: {entry.quantity_after} units
                      </span>
                    </div>
                    {entry.admin_notes && (
                      <p className="text-[11px] text-slate-500 break-words pt-1 border-t border-slate-200/60">
                        {entry.admin_notes}
                      </p>
                    )}
                  </div>

                  <div className="text-[10px] text-slate-400 font-medium">
                    {new Date(entry.created_at).toLocaleString()}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[780px] text-xs text-slate-600">
            <thead className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-left border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Timestamp (UTC)</th>
                <th className="px-5 py-3">Adjustment Code</th>
                <th className="px-5 py-3">SKU Code</th>
                <th className="px-5 py-3">Reason Category</th>
                <th className="px-5 py-3 text-right">Delta Qty</th>
                <th className="px-5 py-3 text-right">Computed Balance</th>
                <th className="px-5 py-3 text-center">Audit Status</th>
                <th className="px-5 py-3">Admin Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {ledgerEntries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-slate-400 font-semibold italic">
                    {t('inv_ledger_empty') || 'No ledger transactions recorded. Execute a stock adjustment to create entries.'}
                  </td>
                </tr>
              ) : (
                ledgerEntries.map((entry, idx) => {
                  const rc = REASON_CODES[entry.reason_code_id] || { name: entry.reason_code_id, financialTag: 'N/A' };
                  const isPositive = entry.delta_quantity > 0;
                  return (
                    <tr key={idx} className="hover:bg-slate-50/50 transition">
                      <td className="px-5 py-3.5 text-slate-400 font-medium">
                        {new Date(entry.created_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[10px] font-bold text-slate-500">
                        {entry.adjustment_id}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-900 font-bold">
                        {entry.sku_code}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-slate-800 block">{rc.name}</span>
                        <span className="text-[9px] text-slate-400 font-semibold uppercase">{rc.financialTag}</span>
                      </td>
                      <td className={`px-5 py-3.5 text-right font-black ${isPositive ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {isPositive ? `+${entry.delta_quantity}` : entry.delta_quantity}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                        {entry.quantity_after} units
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        {entry.status === 'APPROVED' ? (
                          <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[9px] px-2 py-0.5 rounded font-extrabold uppercase">COMMITTED</span>
                        ) : entry.status === 'REJECTED' ? (
                          <span className="bg-rose-50 border border-rose-200 text-rose-800 text-[9px] px-2 py-0.5 rounded font-extrabold uppercase">REJECTED</span>
                        ) : (
                          <span className="bg-amber-50 border border-amber-200 text-amber-800 text-[9px] px-2 py-0.5 rounded font-extrabold uppercase animate-pulse">PENDING REVIEW</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 max-w-xs break-words">
                        {entry.admin_notes}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
