import React from 'react';

interface CustomerPaymentPatternTabProps {
  codOrdersCount: number;
  codPct: number;
  bankOrdersCount: number;
  bankPct: number;
  cardOrdersCount: number;
  cardPct: number;
  t?: (key: string) => string;
}

export const CustomerPaymentPatternTab: React.FC<CustomerPaymentPatternTabProps> = ({
  codOrdersCount,
  codPct,
  bankOrdersCount,
  bankPct,
  cardOrdersCount,
  cardPct,
  t = (k: string) => k
}) => {
  return (
    <div className="space-y-6 text-left font-sans">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
          <div className="flex justify-between items-center text-xs font-bold text-slate-700">
            <span>{t('cust_pay_cod')}</span>
            <span className="font-mono">{codOrdersCount} {t('cust_orders_unit')} ({codPct}%)</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
            <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${codPct}%` }} />
          </div>
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
          <div className="flex justify-between items-center text-xs font-bold text-slate-700">
            <span>{t('cust_pay_bank')}</span>
            <span className="font-mono">{bankOrdersCount} {t('cust_orders_unit')} ({bankPct}%)</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
            <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${bankPct}%` }} />
          </div>
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
          <div className="flex justify-between items-center text-xs font-bold text-slate-700">
            <span>{t('cust_pay_card')}</span>
            <span className="font-mono">{cardOrdersCount} {t('cust_orders_unit')} ({cardPct}%)</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
            <div className="bg-teal-600 h-full rounded-full" style={{ width: `${cardPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};
