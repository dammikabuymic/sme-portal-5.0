import React from 'react';
import { CheckCircle2, RefreshCw, Check } from 'lucide-react';
import { ImportOptions } from './types';

interface ImportPreviewPanelProps {
  importPreviewData: any;
  importOptions: ImportOptions;
  setImportOptions: React.Dispatch<React.SetStateAction<ImportOptions>>;
  isImporting: boolean;
  onCancel: () => void;
  onExecute: () => void;
}

export const ImportPreviewPanel: React.FC<ImportPreviewPanelProps> = ({
  importPreviewData,
  importOptions,
  setImportOptions,
  isImporting,
  onCancel,
  onExecute
}) => {
  return (
    <div className="border border-slate-200/80 rounded-2xl p-5 space-y-5 bg-slate-50/50 animate-fade-in">
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
        <div>
          <p className="text-xs font-bold text-slate-800">Master Data Verified Successfully</p>
          <p className="text-[10px] text-slate-500">Preview and configure database overrides below prior to executing the initialisation.</p>
        </div>
      </div>

      {/* Bento counts grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-5 gap-3">
        <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
          <span className="text-lg font-black text-slate-800">{importPreviewData.products?.length || 0}</span>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Products</p>
        </div>
        <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
          <span className="text-lg font-black text-slate-800">{importPreviewData.categories?.length || 0}</span>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Categories</p>
        </div>
        <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
          <span className="text-lg font-black text-slate-800">{importPreviewData.districts?.length || 0}</span>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Districts</p>
        </div>
        <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
          <span className="text-lg font-black text-slate-800">{importPreviewData.couriers?.length || 0}</span>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Couriers</p>
        </div>
        <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
          <span className="text-lg font-black text-slate-800">{importPreviewData.config?.bankAccounts?.length || importPreviewData.config?.bank_accounts?.length || 0}</span>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Banks</p>
        </div>
      </div>

      {/* Import options checklists */}
      <div className="space-y-4">
        <p className="text-xs font-bold text-slate-700">Specify elements to synchronize:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.products}
              onChange={(e) => setImportOptions({ ...importOptions, products: e.target.checked })}
              className="text-indigo-600 focus:ring-indigo-500 rounded"
            />
            <span>Products Catalog ({importPreviewData.products?.length || 0})</span>
          </label>
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.categories}
              onChange={(e) => setImportOptions({ ...importOptions, categories: e.target.checked })}
              className="text-indigo-600 focus:ring-indigo-500 rounded"
            />
            <span>Taxonomy Categories ({importPreviewData.categories?.length || 0})</span>
          </label>
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.districts}
              onChange={(e) => setImportOptions({ ...importOptions, districts: e.target.checked })}
              className="text-indigo-600 focus:ring-indigo-500 rounded"
            />
            <span>Shipping Districts ({importPreviewData.districts?.length || 0})</span>
          </label>
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.couriers}
              onChange={(e) => setImportOptions({ ...importOptions, couriers: e.target.checked })}
              className="text-indigo-600 focus:ring-indigo-500 rounded"
            />
            <span>Courier Dispatch Service ({importPreviewData.couriers?.length || 0})</span>
          </label>
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.pickupLocations}
              onChange={(e) => setImportOptions({ ...importOptions, pickupLocations: e.target.checked })}
              className="text-indigo-600 focus:ring-indigo-500 rounded"
            />
            <span>Pickup Outlets ({importPreviewData.pickupLocations?.length || 0})</span>
          </label>
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.bankAccounts}
              onChange={(e) => setImportOptions({ ...importOptions, bankAccounts: e.target.checked })}
              className="text-indigo-600 focus:ring-indigo-500 rounded"
            />
            <span>Corporate Bank Accounts</span>
          </label>
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.coupons}
              onChange={(e) => setImportOptions({ ...importOptions, coupons: e.target.checked })}
              className="text-indigo-600 focus:ring-indigo-500 rounded"
            />
            <span>Discounts & Coupons</span>
          </label>
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.promoters}
              onChange={(e) => setImportOptions({ ...importOptions, promoters: e.target.checked })}
              className="text-indigo-600 focus:ring-indigo-500 rounded"
            />
            <span>Affiliate Referrals Program</span>
          </label>
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={importOptions.config}
              onChange={(e) => setImportOptions({ ...importOptions, config: e.target.checked })}
              className="text-indigo-600 focus:ring-indigo-500 rounded"
            />
            <span>Global Config & Theme</span>
          </label>
        </div>
      </div>

      {/* Safety & Preservation Toggles */}
      <div className="space-y-4 border-t border-slate-200 pt-4">
        <p className="text-xs font-bold text-slate-700">Safety & Preservation Toggles:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-50 transition">
            <input
              type="checkbox"
              checked={importOptions.clearExistingOrders}
              onChange={(e) => setImportOptions({ ...importOptions, clearExistingOrders: e.target.checked })}
              className="text-rose-600 focus:ring-rose-500 rounded"
            />
            <div className="text-left">
              <span className="text-slate-800 font-bold block">Reset Customer Orders</span>
              <span className="text-[10px] text-slate-400">Wipes all sales histories and transaction logs</span>
            </div>
          </label>
          <label className="flex items-center gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-50 transition">
            <input
              type="checkbox"
              checked={importOptions.clearExistingAuditLogs}
              onChange={(e) => setImportOptions({ ...importOptions, clearExistingAuditLogs: e.target.checked })}
              className="text-rose-600 focus:ring-rose-500 rounded"
            />
            <div className="text-left">
              <span className="text-slate-800 font-bold block">Clear System Audit Trails</span>
              <span className="text-[10px] text-slate-400">Clears current administrative operation logs</span>
            </div>
          </label>
        </div>
      </div>

      {/* Mode selectors */}
      <div className="space-y-3 pt-3 border-t border-slate-200">
        <p className="text-xs font-bold text-slate-700">Database Overwrite Strategy:</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => setImportOptions({ ...importOptions, mode: 'merge' })}
            className={`flex-1 p-4 rounded-xl border text-left transition flex flex-col justify-between ${importOptions.mode === 'merge' ? 'border-indigo-600 bg-indigo-50/25 ring-2 ring-indigo-600/10' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
          >
            <div>
              <span className="text-xs font-bold text-slate-900 block">Smart Merge Synchronisation</span>
              <span className="text-[10px] text-slate-500 block mt-1 leading-normal">Matches existing items by Unique Identifier and updates their properties. Non-existent items are appended safely. Highly recommended for live sync operations.</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setImportOptions({ ...importOptions, mode: 'replace' })}
            className={`flex-1 p-4 rounded-xl border text-left transition flex flex-col justify-between ${importOptions.mode === 'replace' ? 'border-amber-600 bg-amber-50/25 ring-2 ring-amber-600/10' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
          >
            <div>
              <span className="text-xs font-bold text-slate-900 block flex items-center gap-1.5">
                Fresh Database Replace
                <span className="bg-amber-100 text-amber-800 font-black text-[8px] px-1.5 py-0.5 rounded-sm">Wipe & Override</span>
              </span>
              <span className="text-[10px] text-slate-500 block mt-1 leading-normal">Completely clears the selected database collections and replaces them entirely with the new CMS values. Bypasses allocated item limits during setup.</span>
            </div>
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="pt-4 border-t border-slate-200 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer"
        >
          Cancel Setup
        </button>
        <button
          type="button"
          onClick={onExecute}
          disabled={isImporting}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
        >
          {isImporting ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" /> Synchronising CMS...
            </>
          ) : (
            <>
              <Check className="w-4 h-4" /> Execute Master Import & Setup
            </>
          )}
        </button>
      </div>
    </div>
  );
};
