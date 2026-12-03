import React from 'react';
import { DollarSign, FileText, Download, Users, ShoppingBag, Truck } from 'lucide-react';

interface FinanceHeaderProps {
  financeSubTab: 'orders' | 'customers' | 'products' | 'courier';
  onSubTabChange: (tab: 'orders' | 'customers' | 'products' | 'courier') => void;
  totalGrossRevenue: number;
  avgAov: number;
  totalOrdersCount: number;
  onExportCsv: () => void;
  t?: (key: string) => string;
}

export function FinanceHeader({
  financeSubTab,
  onSubTabChange,
  totalGrossRevenue,
  avgAov,
  totalOrdersCount,
  onExportCsv,
  t = (k: string) => k
}: FinanceHeaderProps) {
  const tabs: { id: 'orders' | 'customers' | 'products' | 'courier'; label: string; icon: any }[] = [
    { id: 'orders', label: t('subtab_order_transactions') || 'Order Transactions', icon: FileText },
    { id: 'customers', label: t('subtab_customer_value') || 'Customer Value', icon: Users },
    { id: 'products', label: t('subtab_product_revenue') || 'Product Revenue', icon: ShoppingBag },
    { id: 'courier', label: t('subtab_courier_cod_audit') || 'Courier & COD Audit', icon: Truck }
  ];

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 border border-slate-200/80 shadow-xs mb-4 sm:mb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-6 border-b border-slate-100 text-center md:text-left">
        <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3">
          <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
            <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
          <div>
            <h2 className="text-base sm:text-xl font-black text-slate-800 tracking-tight">
              {t('finance_reports_title') || 'Financial Reports & Auditing'}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5">
              {t('finance_reports_sub') || 'Revenue, payment status verification, and merchant ledger.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onExportCsv}
          className="flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-[11px] sm:text-xs font-bold transition shadow-xs border-0 cursor-pointer self-center md:self-auto"
        >
          <Download className="w-4 h-4 text-emerald-400" /> {t('export_csv_report') || 'Export CSV Report'}
        </button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 my-4 sm:my-6">
        <div className="p-3 sm:p-4 bg-emerald-50/60 border border-emerald-200/60 rounded-xl sm:rounded-2xl text-center sm:text-left">
          <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
            {t('gross_revenue') || 'Gross Revenue'}
          </p>
          <p className="text-base sm:text-lg font-black text-emerald-900 mt-1 break-words">LKR {totalGrossRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
        </div>
        <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200/60 rounded-xl sm:rounded-2xl text-center sm:text-left">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            {t('average_order_value') || 'Average Order Value (AOV)'}
          </p>
          <p className="text-base sm:text-lg font-black text-slate-800 mt-1 break-words">LKR {avgAov.toLocaleString()}</p>
        </div>
        <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200/60 rounded-xl sm:rounded-2xl text-center sm:text-left">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            {t('total_orders_audited') || 'Audited Orders'}
          </p>
          <p className="text-base sm:text-lg font-black text-slate-800 mt-1 break-words">{totalOrdersCount} {t('transactions') || 'Transactions'}</p>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2 pb-1">
        {tabs.map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSubTabChange(t.id)}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-normal sm:whitespace-nowrap text-left border-0 cursor-pointer ${
                financeSubTab === t.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
