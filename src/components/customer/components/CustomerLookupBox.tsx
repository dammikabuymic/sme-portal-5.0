import React from 'react';
import { Search, ShieldAlert, Upload, Building, Package, MapPin, Phone } from 'lucide-react';
import { Order } from '../../../types';
import { parseAndFormatAddress, parseAndFormatPhone } from '../../../utils/customerFormatters';

interface CustomerLookupBoxProps {
  lookupOrderId: string;
  setLookupOrderId: (val: string) => void;
  searchedOrder: Order | null;
  lookupError: string;
  onLookupOrder: (e: React.FormEvent) => void;
  onSearchInvoice: (order: Order) => void;
  onOpenBankSlipModal?: (order: Order) => void;
  recentOrders?: Order[];
  t?: (key: string) => string;
}

export function CustomerLookupBox({
  lookupOrderId,
  setLookupOrderId,
  searchedOrder,
  lookupError,
  onLookupOrder,
  onSearchInvoice,
  onOpenBankSlipModal,
  recentOrders = [],
  t
}: CustomerLookupBoxProps) {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;

  const parsedShippingAddr = searchedOrder?.shippingAddress
    ? parseAndFormatAddress(searchedOrder.shippingAddress)
    : null;
  const formattedAddress =
    parsedShippingAddr && parsedShippingAddr.fullAddress !== 'Not provided'
      ? parsedShippingAddr.fullAddress
      : '';
  const formattedPhone = searchedOrder?.customerPhone
    ? parseAndFormatPhone(searchedOrder.customerPhone)
    : null;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-4 text-left">
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
          {tr('track_order_lookup_title', 'Track Order by Receipt ID')}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {tr('track_order_lookup_sub', 'Enter an Order Reference ID to inspect fulfillment status, invoice receipt, or bank slip verification.')}
        </p>
      </div>

      <form onSubmit={onLookupOrder} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={lookupOrderId}
            onChange={(e) => setLookupOrderId(e.target.value)}
            placeholder={tr('enter_order_id_placeholder', 'Enter Order ID (e.g. ORD-1001)')}
            className="w-full bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 font-medium"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-slate-900 dark:bg-emerald-700 text-white font-semibold text-xs rounded-xl hover:bg-slate-800 dark:hover:bg-emerald-800 transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full"
        >
          {tr('lookup_order_btn', 'Track Order')}
        </button>
      </form>

      {recentOrders.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
            {tr('recent_order_refs_label', 'Your recent order references (click to prefill):')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {recentOrders.slice(0, 6).map((ord) => (
              <button
                key={ord.id}
                type="button"
                onClick={() => setLookupOrderId(ord.id)}
                className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-mono font-medium cursor-pointer transition whitespace-normal sm:whitespace-nowrap break-words max-w-full tabular-nums"
              >
                {ord.id}
              </button>
            ))}
          </div>
        </div>
      )}

      {lookupError && (
        <p className="text-xs text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{lookupError}</span>
        </p>
      )}

      {searchedOrder && (
        <div className="p-4 sm:p-5 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <p className="font-mono font-bold text-xs text-emerald-900 dark:text-emerald-300 tabular-nums">
                  Order #{searchedOrder.id}
                </p>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Status:{' '}
                <span className="font-bold capitalize text-slate-900 dark:text-white">
                  {searchedOrder.fulfillment_status || 'processing'}
                </span>
                {typeof searchedOrder.total === 'number' && (
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {' '}
                    · LKR {searchedOrder.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onSearchInvoice(searchedOrder)}
                className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full"
              >
                Open Invoice
              </button>
            </div>
          </div>

          {(formattedPhone?.mobile || formattedAddress) && (
            <div className="pt-2.5 border-t border-emerald-200/70 dark:border-emerald-900/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
              {formattedPhone?.mobile && (
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span className="font-mono tabular-nums">{formattedPhone.displayMain}</span>
                </div>
              )}
              {formattedAddress && (
                <div className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{formattedAddress}</span>
                </div>
              )}
            </div>
          )}

          {searchedOrder.paymentMethod === 'bank_transfer' && onOpenBankSlipModal && (
            <div className="pt-2.5 border-t border-emerald-200/70 dark:border-emerald-900/60 flex items-center justify-between gap-2 flex-wrap">
              <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                <span>
                  {searchedOrder.bankSlipUrl ? 'Bank Slip: Submitted' : 'Bank Slip: Pending Upload'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenBankSlipModal(searchedOrder)}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold transition border-0 cursor-pointer flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap break-words max-w-full"
              >
                <Upload className="w-3 h-3" />
                <span>{searchedOrder.bankSlipUrl ? 'Update Slip' : 'Upload Bank Slip'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
