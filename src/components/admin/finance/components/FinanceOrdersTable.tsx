import React from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { Order } from '../../../../types';

interface FinanceOrdersTableProps {
  orders: Order[];
  financeSearchQuery: string;
  setFinanceSearchQuery: (val: string) => void;
  paymentMethodFilter: string;
  setPaymentMethodFilter: (val: string) => void;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  pageSize: number;
  onSelectOrder: (order: Order) => void;
  t?: (key: string) => string;
}

export function FinanceOrdersTable({
  orders,
  financeSearchQuery,
  setFinanceSearchQuery,
  paymentMethodFilter,
  setPaymentMethodFilter,
  currentPage,
  setCurrentPage,
  pageSize,
  onSelectOrder,
  t = (k: string) => k
}: FinanceOrdersTableProps) {
  const totalPages = Math.ceil(orders.length / pageSize) || 1;
  const paginated = orders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={financeSearchQuery}
            onChange={(e) => setFinanceSearchQuery(e.target.value)}
            placeholder={t('fin_search_placeholder')}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none"
          />
        </div>

        <select
          value={paymentMethodFilter}
          onChange={(e) => setPaymentMethodFilter(e.target.value)}
          aria-label={t('fin_filter_method_aria')}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 w-full sm:w-auto"
        >
          <option value="all">{t('fin_all_payment_methods')}</option>
          <option value="cod">{t('fin_method_cod')}</option>
          <option value="card">{t('fin_method_card')}</option>
          <option value="bank_transfer">{t('fin_method_bank')}</option>
        </select>
      </div>

      {/* Mobile Stacked Financial Order Cards */}
      <div className="md:hidden divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
        {paginated.map(ord => {
          const method = (ord.paymentMethod || 'cod').toLowerCase();
          const methodLabel =
            method === 'cod'
              ? t('fin_method_cod')
              : method === 'card'
                ? t('fin_method_card')
                : method === 'bank_transfer'
                  ? t('fin_method_bank')
                  : (ord.paymentMethod || 'cod');
          const isPaid = ord.payment_status === 'paid';
          return (
            <button
              key={ord.id}
              type="button"
              onClick={() => onSelectOrder(ord)}
              className="w-full text-left p-3.5 space-y-2 bg-white hover:bg-slate-50 transition cursor-pointer border-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold text-xs text-emerald-800">{ord.id}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                  {isPaid ? t('fin_status_paid') : t('fin_status_pending')}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800">{ord.customerName}</span>
                <span className="font-black text-slate-900 font-mono">
                  LKR {ord.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="capitalize">{methodLabel}</span>
                <span className="font-mono">{ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : t('fin_na')}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[660px] text-left text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <th className="p-3">{t('fin_col_order_id')}</th>
              <th className="p-3">{t('fin_col_customer')}</th>
              <th className="p-3">{t('fin_col_date')}</th>
              <th className="p-3">{t('fin_col_method')}</th>
              <th className="p-3">{t('fin_col_status')}</th>
              <th className="p-3 text-right">{t('fin_col_amount_lkr')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.map(ord => {
              const method = (ord.paymentMethod || 'cod').toLowerCase();
              const methodLabel =
                method === 'cod'
                  ? t('fin_method_cod')
                  : method === 'card'
                    ? t('fin_method_card')
                    : method === 'bank_transfer'
                      ? t('fin_method_bank')
                      : (ord.paymentMethod || 'cod');
              const isPaid = ord.payment_status === 'paid';
              return (
                <tr key={ord.id} onClick={() => onSelectOrder(ord)} className="hover:bg-slate-50/80 transition cursor-pointer">
                  <td className="p-3 font-mono font-bold text-emerald-800">{ord.id}</td>
                  <td className="p-3 font-semibold text-slate-800">{ord.customerName}</td>
                  <td className="p-3 text-slate-500">{ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : t('fin_na')}</td>
                  <td className="p-3 capitalize text-slate-600">{methodLabel}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {isPaid ? t('fin_status_paid') : t('fin_status_pending')}
                    </span>
                  </td>
                  <td className="p-3 text-right font-black text-slate-900">
                    LKR {ord.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100 text-xs">
          <span className="text-slate-500">{t('cust_page')} {currentPage} {t('fin_page_of')} {totalPages}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(currentPage - 1)}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 border-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 border-0 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
