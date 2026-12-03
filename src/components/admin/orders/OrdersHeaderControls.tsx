import React from 'react';
import { ShoppingBag, Search, X, Settings } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { OrderTab } from '../../../hooks/useOrderFiltering';

interface OrdersHeaderControlsProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  orderQuery: string;
  setOrderQuery: (val: string) => void;
  setOrderPage: (page: number) => void;
  showOrderSettings: boolean;
  setShowOrderSettings: (show: boolean) => void;
  selectedOrderTab: OrderTab;
  setSelectedOrderTab: (tab: OrderTab) => void;
  queueCounts: Record<string, number>;
  t: (key: string) => string;
}

export const OrdersHeaderControls: React.FC<OrdersHeaderControlsProps> = ({
  db,
  onSaveDb,
  triggerStatus,
  orderQuery,
  setOrderQuery,
  setOrderPage,
  showOrderSettings,
  setShowOrderSettings,
  selectedOrderTab,
  setSelectedOrderTab,
  queueCounts,
  t
}) => {
  return (
    <div className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-5 shadow-xs border border-slate-200/85 space-y-3 sm:space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 pb-2.5 sm:pb-2 border-b border-slate-100 text-center lg:text-left">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-bold text-slate-950 flex items-center justify-center lg:justify-start gap-2">
            <ShoppingBag className="w-4 h-4 sm:w-5.5 sm:h-5.5 text-emerald-700 shrink-0" />
            <span>{t('customer_orders_heading')}</span>
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed max-w-2xl mx-auto lg:mx-0">
            {t('customer_orders_desc')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full lg:w-auto shrink-0">
          <div className="relative w-full sm:w-72 lg:w-80">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={orderQuery}
              onChange={(e) => {
                setOrderQuery(e.target.value);
                setOrderPage(1);
              }}
              placeholder={t('order_search_placeholder') || 'Search order #, customer, phone...'}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-[11px] sm:text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition font-sans shadow-xs"
            />
            {orderQuery && (
              <button
                type="button"
                onClick={() => setOrderQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowOrderSettings(!showOrderSettings)}
            className={`text-[11px] sm:text-xs font-bold px-3.5 sm:px-4 py-2 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs whitespace-normal sm:whitespace-nowrap text-center border ${
              showOrderSettings 
                ? 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800' 
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            <Settings className="w-4 h-4 text-emerald-600" />
            <span>{t('settings_short') || 'Settings'}</span>
          </button>
        </div>
      </div>

      {showOrderSettings && (
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-3 animate-fade-in text-xs font-sans">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2 mb-2">
            <Settings className="w-4 h-4 text-emerald-700" />
            <h4 className="font-bold text-slate-900">{t('order_proc_doc_config') || 'Order Processing & Document Configurations'}</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-start gap-2.5 p-2 bg-white rounded-lg border border-slate-100 hover:border-slate-200 transition cursor-pointer">
              <input
                type="checkbox"
                checked={!!db.config?.enableInvoiceAtCart}
                onChange={(e) => {
                  const updatedConfig = { ...db.config, enableInvoiceAtCart: e.target.checked };
                  onSaveDb({ ...db, config: updatedConfig });
                  triggerStatus('Cart invoice setting saved!', 'success');
                }}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-500 mt-0.5"
              />
              <div>
                <p className="font-bold text-slate-800">{t('auto_gen_invoice_cart') || 'Auto-Generate Invoice at Cart for Bank Transfer'}</p>
                <p className="text-[10px] text-slate-400">{t('auto_gen_invoice_cart_desc') || 'Allows customers to immediately see or download invoice on bank transfer order placement.'}</p>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-2 bg-white rounded-lg border border-slate-100 hover:border-slate-200 transition cursor-pointer">
              <input
                type="checkbox"
                checked={db.config?.enableInvoiceGen !== false}
                onChange={(e) => {
                  const updatedConfig = { ...db.config, enableInvoiceGen: e.target.checked };
                  onSaveDb({ ...db, config: updatedConfig });
                  triggerStatus('Invoice generation setting saved!', 'success');
                }}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-500 mt-0.5"
              />
              <div>
                <p className="font-bold text-slate-800">{t('enable_invoice_gen') || 'Enable Invoice Document Generation'}</p>
                <p className="text-[10px] text-slate-400">{t('enable_invoice_gen_desc') || 'Allows generation of PDF / Print Ready invoices for dispatched orders.'}</p>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-2 bg-white rounded-lg border border-slate-100 hover:border-slate-200 transition cursor-pointer">
              <input
                type="checkbox"
                checked={db.config?.enablePackingList !== false}
                onChange={(e) => {
                  const updatedConfig = { ...db.config, enablePackingList: e.target.checked };
                  onSaveDb({ ...db, config: updatedConfig });
                  triggerStatus('Packing list setting saved!', 'success');
                }}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-500 mt-0.5"
              />
              <div>
                <p className="font-bold text-slate-800">{t('enable_packing_list_generation') || 'Enable Packing List Generation'}</p>
                <p className="text-[10px] text-slate-400">{t('enable_packing_list_desc') || 'Allows generating picker packing checklist for dispatched orders.'}</p>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-2 bg-white rounded-lg border border-slate-100 hover:border-slate-200 transition cursor-pointer">
              <input
                type="checkbox"
                checked={db.config?.enableDeliveryNote !== false}
                onChange={(e) => {
                  const updatedConfig = { ...db.config, enableDeliveryNote: e.target.checked };
                  onSaveDb({ ...db, config: updatedConfig });
                  triggerStatus('Delivery note setting saved!', 'success');
                }}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-500 mt-0.5"
              />
              <div>
                <p className="font-bold text-slate-800">{t('enable_delivery_note_generation') || 'Enable Delivery Note Generation'}</p>
                <p className="text-[10px] text-slate-400">{t('enable_delivery_note_desc') || 'Allows generating proof-of-handover notes with signatures for couriers.'}</p>
              </div>
            </label>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5 sm:gap-2 border-t border-slate-100 pt-3">
        {[
          { id: 'new_orders', label: t('new_orders_tab'), icon: '🆕' },
          { id: 'approved_orders', label: t('approved_orders_tab'), icon: '✅' },
          { id: 'bank_verified', label: t('bank_verified_tab'), icon: '🏦' },
          { id: 'cod_verification', label: t('cod_check_tab'), icon: '📲' },
          { id: 'cod_payment_verified', label: t('cod_paid_tab'), icon: '💵' },
          { id: 'processing', label: t('processing_tab'), icon: '⚙️' },
          { id: 'on_delivery', label: t('dispatched_tab'), icon: '🚚' },
          { id: 'delivered', label: t('delivered_tab'), icon: '🏠' },
          { id: 'returned', label: t('returned_tab'), icon: '📦' },
          { id: 'all', label: t('all_orders_tab'), icon: '📋' }
        ].map(tab => {
          const count = queueCounts[tab.id as keyof typeof queueCounts] || 0;
          const isSelected = selectedOrderTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setSelectedOrderTab(tab.id as any);
                setOrderPage(1);
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-normal sm:whitespace-nowrap text-left border cursor-pointer font-sans ${
                isSelected 
                  ? 'bg-slate-900 border-slate-900 text-white shadow-xs' 
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              <span className={`text-[9px] sm:text-[10px] font-mono px-1.5 py-0.5 rounded-full font-bold ${
                isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {selectedOrderTab === 'new_orders' && (
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 sm:p-3.5 text-center sm:text-left text-[11px] sm:text-xs text-emerald-950 font-sans">
          <p className="font-bold flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm text-emerald-900">🆕 {t('new_orders_title')}</p>
          <p className="text-[11px] sm:text-xs text-emerald-800 mt-1 leading-relaxed">{t('tab_notice_new_orders')}</p>
        </div>
      )}
      {selectedOrderTab === 'approved_orders' && (
        <div className="bg-teal-50 border border-teal-200 rounded-xl p-3 sm:p-3.5 text-center sm:text-left text-[11px] sm:text-xs text-teal-950 font-sans">
          <p className="font-bold flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm text-teal-900">✅ {t('approved_orders_title')}</p>
          <p className="text-[11px] sm:text-xs text-teal-800 mt-1 leading-relaxed">{t('tab_notice_approved_orders')}</p>
        </div>
      )}
      {selectedOrderTab === 'bank_verified' && (
        <div className="bg-sky-50/90 border border-sky-200 rounded-xl p-3 sm:p-3.5 text-center sm:text-left text-[11px] sm:text-xs text-sky-950 font-sans">
          <p className="font-bold flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm text-sky-900">🏦 {t('bank_verified_title')}</p>
          <p className="text-[11px] sm:text-xs text-sky-800 mt-1 leading-relaxed">{t('tab_notice_bank_verified')}</p>
        </div>
      )}
      {selectedOrderTab === 'cod_verification' && (
        <div className="bg-purple-50/80 border border-purple-200 rounded-xl p-3 sm:p-3.5 text-center sm:text-left text-[11px] sm:text-xs text-purple-950 font-sans">
          <p className="font-bold flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm text-purple-900">📲 {t('cod_check_title')}</p>
          <p className="text-[11px] sm:text-xs text-purple-800 mt-1 leading-relaxed">{t('tab_notice_cod_verification')}</p>
        </div>
      )}
      {selectedOrderTab === 'cod_payment_verified' && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 sm:p-3.5 text-center sm:text-left text-[11px] sm:text-xs text-amber-950 font-sans">
          <p className="font-bold flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm text-amber-900">💵 {t('cod_paid_title')}</p>
          <p className="text-[11px] sm:text-xs text-amber-800 mt-1 leading-relaxed">{t('tab_notice_cod_payment_verified')}</p>
        </div>
      )}
      {selectedOrderTab === 'processing' && (
        <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-3 sm:p-3.5 text-center sm:text-left text-[11px] sm:text-xs text-indigo-950 font-sans">
          <p className="font-bold flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm text-indigo-900">⚙️ {t('processing_title')}</p>
          <p className="text-[11px] sm:text-xs text-indigo-800 mt-1 leading-relaxed">{t('tab_notice_processing')}</p>
        </div>
      )}
      {selectedOrderTab === 'on_delivery' && (
        <div className="bg-orange-50/80 border border-orange-200 rounded-xl p-3 sm:p-3.5 text-center sm:text-left text-[11px] sm:text-xs text-orange-950 font-sans">
          <p className="font-bold flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm text-orange-900">🚚 {t('dispatched_title')}</p>
          <p className="text-[11px] sm:text-xs text-orange-800 mt-1 leading-relaxed">{t('tab_notice_on_delivery')}</p>
        </div>
      )}
      {selectedOrderTab === 'delivered' && (
        <div className="bg-teal-50/80 border border-teal-200 rounded-xl p-3 sm:p-3.5 text-center sm:text-left text-[11px] sm:text-xs text-teal-950 font-sans">
          <p className="font-bold flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm text-teal-900">🏠 {t('delivered_title')}</p>
          <p className="text-[11px] sm:text-xs text-teal-800 mt-1 leading-relaxed">{t('tab_notice_delivered')}</p>
        </div>
      )}
      {selectedOrderTab === 'returned' && (
        <div className="bg-rose-50/80 border border-rose-200 rounded-xl p-3 sm:p-3.5 text-center sm:text-left text-[11px] sm:text-xs text-rose-950 font-sans">
          <p className="font-bold flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm text-rose-900">📦 {t('returned_title')}</p>
          <p className="text-[11px] sm:text-xs text-rose-800 mt-1 leading-relaxed">{t('tab_notice_returned')}</p>
        </div>
      )}
      {selectedOrderTab === 'all' && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 sm:p-3.5 text-center sm:text-left text-[11px] sm:text-xs text-slate-800 font-sans">
          <p className="font-bold flex items-center justify-center sm:justify-start gap-1.5 text-xs sm:text-sm text-slate-900">📋 {t('all_orders_title')}</p>
          <p className="text-[11px] sm:text-xs text-slate-600 mt-1 leading-relaxed">{t('tab_notice_all')}</p>
        </div>
      )}
    </div>
  );
};
