import React from 'react';
import { Product } from '../../../../../types';

interface TopDemandingProduct {
  product: Product | null;
  title: string;
  qty: number;
  totalSpend: number;
  lastDate: string;
}

interface CustomerTopProductsTabProps {
  topDemandingProducts: TopDemandingProduct[];
  t?: (key: string) => string;
}

export const CustomerTopProductsTab: React.FC<CustomerTopProductsTabProps> = ({
  topDemandingProducts,
  t = (k: string) => k
}) => {
  return (
    <div className="space-y-4 text-left font-sans">
      {topDemandingProducts.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-xs italic bg-slate-50 rounded-xl">
          {t('cust_no_top_products')}
        </div>
      ) : (
        <>
          {/* Mobile Stacked Card List */}
          <div className="md:hidden space-y-2.5">
            {topDemandingProducts.map((item, idx) => (
              <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 flex items-start gap-2">
                    <span className="font-black text-slate-400 font-mono shrink-0">#{idx + 1}</span>
                    <span className="font-bold text-slate-900 break-words">{item.title}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="font-bold font-mono text-slate-700">
                    {item.qty} {t('cust_units_suffix')}
                  </span>
                  <span className="font-black font-mono text-emerald-700">
                    LKR {item.totalSpend.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[520px] text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                  <th className="p-3">{t('cust_col_rank')}</th>
                  <th className="p-3">{t('cust_col_product_name')}</th>
                  <th className="p-3 text-center">{t('cust_col_units_purchased')}</th>
                  <th className="p-3 text-right">{t('cust_col_revenue_spent')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topDemandingProducts.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition">
                    <td className="p-3 font-black text-slate-400 font-mono text-center">#{idx + 1}</td>
                    <td className="p-3 font-bold text-slate-900">{item.title}</td>
                    <td className="p-3 text-center font-bold font-mono text-slate-800">{item.qty} {t('cust_units_suffix')}</td>
                    <td className="p-3 text-right font-black font-mono text-emerald-700">LKR {item.totalSpend.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
