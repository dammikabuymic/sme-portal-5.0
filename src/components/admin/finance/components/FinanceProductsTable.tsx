import React from 'react';
import { StoreDatabase } from '../../../../types';

interface FinanceProductsTableProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  t?: (key: string) => string;
}

export function FinanceProductsTable({ db, renderLocal, t = (k: string) => k }: FinanceProductsTableProps) {
  const products = db.products || [];

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
      <h3 className="text-base font-black text-slate-800">{t('fin_products_audit_title')}</h3>

      {/* Mobile Stacked Product Audit Cards */}
      <div className="md:hidden divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
        {products.map(p => (
          <div key={p.id} className="p-3.5 space-y-1.5 text-xs">
            <div className="font-bold text-slate-800">{renderLocal(p.name)}</div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-mono text-slate-500">SKU: {p.sku || t('fin_na')}</span>
              <span className="font-semibold text-slate-700">LKR {p.price.toFixed(2)}</span>
            </div>
            <div className="text-[11px] font-bold text-slate-700">
              {t('fin_col_stock_count')}: {p.stock}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <th className="p-3">{t('fin_col_product_name')}</th>
              <th className="p-3">{t('fin_col_sku')}</th>
              <th className="p-3">{t('fin_col_price')}</th>
              <th className="p-3 text-right">{t('fin_col_stock_count')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map(p => (
              <tr key={p.id} className="hover:bg-slate-50/80 transition">
                <td className="p-3 font-bold text-slate-800">{renderLocal(p.name)}</td>
                <td className="p-3 font-mono text-slate-500">{p.sku || t('fin_na')}</td>
                <td className="p-3 font-semibold text-slate-700">LKR {p.price.toFixed(2)}</td>
                <td className="p-3 text-right font-bold text-slate-800">{p.stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
