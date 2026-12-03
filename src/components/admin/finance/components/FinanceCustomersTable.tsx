import React from 'react';
import { StoreDatabase } from '../../../../types';
import { parseAndFormatPhone } from '../../customers/customerFormatters';

interface FinanceCustomersTableProps {
  db: StoreDatabase;
  t?: (key: string) => string;
}

export function FinanceCustomersTable({ db, t = (k: string) => k }: FinanceCustomersTableProps) {
  const customers = db.customers || [];

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
      <h3 className="text-base font-black text-slate-800">{t('fin_ltv_ledger_title')}</h3>

      {/* Mobile Stacked Customer LTV Cards */}
      <div className="md:hidden divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
        {customers.map(c => {
          const calculatedSpent = (db.orders || [])
            .filter(o => (o.customerEmail && o.customerEmail === c.email) || (o.customerPhone && o.customerPhone === c.phone))
            .reduce((sum, o) => sum + (o.total || 0), 0);
          const phoneInfo = parseAndFormatPhone(c.phone);
          return (
            <div key={c.id} className="p-3.5 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-bold text-slate-800">{c.name}</span>
                <span className="font-black text-emerald-800 font-mono">
                  LKR {calculatedSpent.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                {phoneInfo.mobile || c.phone || t('fin_na')}
              </div>
              <div className="text-[11px] text-slate-500 break-words">
                {c.email || t('fin_na')}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <th className="p-3">{t('fin_col_customer_name')}</th>
              <th className="p-3">{t('fin_col_phone')}</th>
              <th className="p-3">{t('fin_col_email')}</th>
              <th className="p-3 text-right">{t('fin_col_lifetime_spend')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map(c => {
              const calculatedSpent = (db.orders || [])
                .filter(o => (o.customerEmail && o.customerEmail === c.email) || (o.customerPhone && o.customerPhone === c.phone))
                .reduce((sum, o) => sum + (o.total || 0), 0);
              const phoneInfo = parseAndFormatPhone(c.phone);
              return (
                <tr key={c.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-3 font-bold text-slate-800">{c.name}</td>
                  <td className="p-3 text-slate-500">{phoneInfo.mobile || c.phone || t('fin_na')}</td>
                  <td className="p-3 text-slate-500 break-words">{c.email || t('fin_na')}</td>
                  <td className="p-3 text-right font-black text-emerald-800">
                    LKR {calculatedSpent.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
