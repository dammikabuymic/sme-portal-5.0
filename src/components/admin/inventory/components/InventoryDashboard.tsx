import React from 'react';
import { Sparkles, Plus, RefreshCw, Trash2, Info } from 'lucide-react';
import { StockItem } from '../types';

interface InventoryDashboardProps {
  stockItems: StockItem[];
  setAdjustType: (type: string) => void;
  setAdjustDelta: (delta: number) => void;
  t?: (key: string) => string;
}

export function InventoryDashboard({ stockItems, setAdjustType, setAdjustDelta, t = (k: string) => k }: InventoryDashboardProps) {
  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3 text-left">
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider mr-2 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-emerald-600" /> {t('inv_quick_ops') || 'Quick Stock Operations:'}
        </span>
        <button
          type="button"
          onClick={() => { setAdjustType('SUPPLIER_INTAKE'); setAdjustDelta(50); }}
          className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200 transition cursor-pointer flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> {t('inv_op_restock') || 'Order Restock / Intake (+50)'}
        </button>
        <button
          type="button"
          onClick={() => { setAdjustType('CUSTOMER_RETURN'); setAdjustDelta(1); }}
          className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold rounded-xl border border-blue-200 transition cursor-pointer flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> {t('inv_op_return') || 'Customer Return (+1)'}
        </button>
        <button
          type="button"
          onClick={() => { setAdjustType('DAMAGED_EXPIRED'); setAdjustDelta(-1); }}
          className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-xl border border-rose-200 transition cursor-pointer flex items-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" /> {t('inv_op_defect') || 'Remove Defect Item (-1)'}
        </button>
        <button
          type="button"
          onClick={() => { setAdjustType('SAMPLE_MARKETING'); setAdjustDelta(-1); }}
          className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold rounded-xl border border-amber-200 transition cursor-pointer flex items-center gap-1.5"
        >
          <Info className="w-3.5 h-3.5" /> {t('inv_op_sample') || 'Sample / R&D Issue (-1)'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-left">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-3xs">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('inv_kpi_skus') || 'Active SKU Registries'}</p>
          <p className="text-3xl font-black text-slate-900 mt-1">{stockItems.length}</p>
          <p className="text-[10px] text-slate-500 mt-1">{t('inv_kpi_skus_sub') || 'Global unique product codes'}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-3xs">
          <p className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider">{t('inv_kpi_on_hand') || 'Aggregate Units On Hand'}</p>
          <p className="text-3xl font-black text-emerald-800 mt-1">
            {stockItems.reduce((sum, item) => sum + item.quantity_on_hand, 0)}
          </p>
          <p className="text-[10px] text-slate-500 mt-1">{t('inv_kpi_on_hand_sub') || 'Calculated physical volume'}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-3xs">
          <p className="text-[10px] font-extrabold text-amber-600 uppercase tracking-wider">{t('inv_kpi_reserved') || 'Reserved Order Stock'}</p>
          <p className="text-3xl font-black text-amber-600 mt-1">
            {stockItems.reduce((sum, item) => sum + item.quantity_reserved, 0)}
          </p>
          <p className="text-[10px] text-slate-500 mt-1">{t('inv_kpi_reserved_sub') || 'Locked in active checkouts'}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-3xs">
          <p className="text-[10px] font-extrabold text-rose-600 uppercase tracking-wider">{t('inv_kpi_low_stock') || 'Low Stock Warnings'}</p>
          <p className="text-3xl font-black text-rose-600 mt-1">
            {stockItems.filter(item => item.quantity_available < 15 && item.quantity_available > 0).length}
          </p>
          <p className="text-[10px] text-slate-500 mt-1">{t('inv_kpi_low_stock_sub') || 'Under safety buffer margin'}</p>
        </div>
      </div>
    </div>
  );
}
