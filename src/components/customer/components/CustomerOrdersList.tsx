import React, { useMemo, useState } from 'react';
import {
  Package,
  MessageSquare,
  RefreshCw,
  Eye,
  Upload,
  Building,
  RotateCcw,
  Search
} from 'lucide-react';
import { Order, ReturnRequest } from '../../../types';
import { formatPlaintextSmsOrder } from '../../../utils/lowBandwidthHelper';

interface CustomerOrdersListProps {
  orders: Order[];
  onSearchInvoice: (order: Order) => void;
  onShareSmsReceipt: (order: Order) => void;
  onRepurchase: (items: any[]) => void;
  onOpenBankSlipModal?: (order: Order) => void;
  onOpenReturnModal?: (order: Order) => void;
  returnRequests?: ReturnRequest[];
  storeTitle?: string;
  renderLocal: (str: any) => string;
  t?: (key: string) => string;
}

type OrderFilterMode = 'all' | 'in_progress' | 'delivered' | 'bank_transfer';

export function CustomerOrdersList({
  orders,
  onSearchInvoice,
  onShareSmsReceipt,
  onRepurchase,
  onOpenBankSlipModal,
  onOpenReturnModal,
  returnRequests = [],
  storeTitle = 'Storefront',
  renderLocal,
  t
}: CustomerOrdersListProps) {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderFilterMode>('all');

  const counts = useMemo(() => {
    let inProgress = 0;
    let delivered = 0;
    let bankTransfer = 0;

    for (const order of orders) {
      const isDel = order.fulfillment_status === 'delivered' || order.status === 'delivered';
      if (isDel) delivered += 1;
      else if (order.status !== 'cancelled') inProgress += 1;

      if (order.paymentMethod === 'bank_transfer') bankTransfer += 1;
    }

    return {
      all: orders.length,
      in_progress: inProgress,
      delivered,
      bank_transfer: bankTransfer
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const isDel = order.fulfillment_status === 'delivered' || order.status === 'delivered';
      if (statusFilter === 'delivered' && !isDel) return false;
      if (statusFilter === 'in_progress' && (isDel || order.status === 'cancelled')) return false;
      if (statusFilter === 'bank_transfer' && order.paymentMethod !== 'bank_transfer') return false;

      if (!q) return true;
      if ((order.id || '').toLowerCase().includes(q)) return true;
      return (order.items || []).some((item: any) => {
        const name = renderLocal(item?.name || item?.title || '').toLowerCase();
        return name.includes(q);
      });
    });
  }, [orders, searchQuery, statusFilter, renderLocal]);

  if (orders.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-10 border border-slate-200 dark:border-slate-800 text-center">
        <Package className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
          {tr('no_orders_found_title', 'No Orders Found')}
        </h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {tr('no_orders_found_desc', "You haven't placed any orders with this account yet.")}
        </p>
      </div>
    );
  }

  const filterTabs: { id: OrderFilterMode; label: string; count: number }[] = [
    { id: 'all', label: tr('filter_all_orders', 'All'), count: counts.all },
    { id: 'in_progress', label: tr('filter_in_progress', 'In Progress'), count: counts.in_progress },
    { id: 'delivered', label: tr('filter_delivered', 'Delivered'), count: counts.delivered },
    { id: 'bank_transfer', label: tr('filter_bank_transfer', 'Bank Transfer'), count: counts.bank_transfer }
  ];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-5 text-left">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
            {tr('your_order_history', 'Your Order History')} ({orders.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {tr('orders_history_sub', 'View receipts, upload bank deposit slips, request returns, or reorder past items.')}
          </p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr('search_orders_placeholder', 'Search Order ID or product...')}
            className="w-full bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>
      </div>

      {/* Status Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {filterTabs.map((tab) => {
          const isActive = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border whitespace-normal sm:whitespace-nowrap break-words max-w-full inline-flex items-center gap-1.5 ${
                isActive
                  ? 'bg-slate-900 dark:bg-emerald-700 text-white border-slate-900 dark:border-emerald-700'
                  : 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] font-mono tabular-nums ${
                  isActive ? 'text-slate-200' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {tr('no_matching_orders', 'No orders match the selected filter.')}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('all');
            }}
            className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline bg-transparent border-0 cursor-pointer"
          >
            {tr('reset_filters_btn', 'Reset filters')}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const activeReturn = returnRequests.find((r) => r.orderId === order.id);
            const isDelivered = order.fulfillment_status === 'delivered' || order.status === 'delivered';
            const itemCount = (order.items || []).reduce(
              (sum: number, item: any) => sum + (Number(item?.quantity) || 1),
              0
            );

            return (
              <article
                key={order.id}
                className="p-4 sm:p-5 bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/70 dark:border-slate-700/70">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-xs text-emerald-800 dark:text-emerald-400 tabular-nums">
                        Order #{order.id}
                      </span>
                      {activeReturn && (
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                            activeReturn.status === 'approved'
                              ? 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300'
                              : activeReturn.status === 'refund_completed'
                                ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                                : activeReturn.status === 'rejected'
                                  ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                                  : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          RMA: {activeReturn.status.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                      Placed on {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'} ·{' '}
                      {order.paymentMethod === 'bank_transfer'
                        ? 'Bank Transfer'
                        : order.paymentMethod?.toUpperCase()}{' '}
                      · {itemCount} {itemCount === 1 ? 'unit' : 'units'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 max-w-full">
                    <span
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize ${
                        isDelivered
                          ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                          : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {order.fulfillment_status || 'processing'}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                      LKR {Number(order.total || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* Compact Item Summary */}
                {Array.isArray(order.items) && order.items.length > 0 && (
                  <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-4 gap-y-1 min-w-0">
                    {order.items.slice(0, 3).map((item: any, idx: number) => (
                      <span key={idx} className="break-words max-w-full">
                        {item.quantity || 1}× {renderLocal(item.name || item.title)}
                      </span>
                    ))}
                    {order.items.length > 3 && (
                      <span className="text-slate-400 dark:text-slate-500">
                        +{order.items.length - 3} more
                      </span>
                    )}
                  </div>
                )}

                {/* Bank Transfer Status Alert if bank transfer order */}
                {order.paymentMethod === 'bank_transfer' &&
                  (() => {
                    const payUp = String(order.payment_status || '').toUpperCase();
                    const isVerified = payUp === 'VERIFIED' || payUp === 'PAID';
                    const isRejected = payUp === 'REJECTED';
                    const isPurged =
                      order.bankSlipUrl === '[DELETED_AFTER_RETENTION]' ||
                      order.bankSlipDetails?.receiptDeletionStatus === 'DELETED';
                    return (
                      <div
                        className={`p-3 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 border ${
                          isVerified
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-950 dark:text-emerald-200'
                            : isRejected
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-950 dark:text-rose-200'
                              : order.bankSlipUrl
                                ? 'bg-purple-50/70 dark:bg-purple-950/40 border-purple-200 dark:border-purple-900 text-purple-950 dark:text-purple-200'
                                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-950 dark:text-amber-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Building className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0" />
                          <div className="text-[11px]">
                            {isVerified ? (
                              <span>
                                Payment Verified (
                                {order.bankSlipDetails?.receiptNumber ||
                                  order.bankSlipDetails?.referenceNo ||
                                  'Confirmed'}
                                )
                                {isPurged && (
                                  <span className="text-amber-700 dark:text-amber-300 block text-[10px]">
                                    Receipt purged after 7-day retention window
                                  </span>
                                )}
                              </span>
                            ) : isRejected ? (
                              <span>
                                <strong className="text-rose-800 dark:text-rose-300">Bank slip rejected:</strong>{' '}
                                {order.bankSlipDetails?.rejectionReason || 'Please upload a valid deposit slip.'}
                              </span>
                            ) : order.bankSlipUrl ? (
                              <span>
                                Bank deposit slip submitted ({order.bankSlipDetails?.referenceNo || order.id}) ·{' '}
                                <strong>Pending Admin Verification</strong>
                              </span>
                            ) : (
                              <span>
                                Payment slip not yet uploaded · Please transfer{' '}
                                <strong className="font-mono tabular-nums">
                                  LKR {Number(order.total || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                </strong>{' '}
                                & upload slip receipt.
                              </span>
                            )}
                          </div>
                        </div>

                        {onOpenBankSlipModal && !isVerified && (
                          <button
                            type="button"
                            onClick={() => onOpenBankSlipModal(order)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border-0 cursor-pointer flex items-center gap-1.5 transition self-start sm:self-auto whitespace-normal sm:whitespace-nowrap break-words max-w-full ${
                              isRejected
                                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                : order.bankSlipUrl
                                  ? 'bg-purple-600 hover:bg-purple-700 text-white'
                                  : 'bg-amber-600 hover:bg-amber-700 text-white'
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {isRejected ? 'Resubmit Slip' : order.bankSlipUrl ? 'Update Slip' : 'Upload Bank Slip'}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })()}

                {/* Active Return Alert if present */}
                {activeReturn && (
                  <div className="p-3 rounded-xl text-xs bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 flex flex-wrap items-center justify-between gap-2 text-amber-950 dark:text-amber-200">
                    <div className="flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                      <span>
                        RMA Request <strong className="font-mono">{activeReturn.id}</strong> (
                        {activeReturn.status.replace('_', ' ')}) · Est. Refund:{' '}
                        <strong className="font-mono tabular-nums">
                          LKR {Number(activeReturn.estimatedRefund || 0).toLocaleString()}
                        </strong>
                        {activeReturn.rejectionReason && (
                          <span className="text-rose-700 dark:text-rose-300 block text-[10px]">
                            Rejection Reason: {activeReturn.rejectionReason}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onSearchInvoice(order)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer inline-flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap break-words max-w-full"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>{tr('view_invoice_receipt_btn', 'View Receipt')}</span>
                  </button>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(formatPlaintextSmsOrder(order, storeTitle))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onShareSmsReceipt(order)}
                    className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 rounded-lg text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition cursor-pointer inline-flex items-center gap-1.5 no-underline whitespace-normal sm:whitespace-nowrap break-words max-w-full"
                  >
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                    <span>{tr('share_receipt_btn', 'WhatsApp Receipt')}</span>
                  </a>

                  {isDelivered && !activeReturn && onOpenReturnModal && (
                    <button
                      type="button"
                      onClick={() => onOpenReturnModal(order)}
                      className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-900 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap break-words max-w-full"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                      <span>{tr('request_return_rma_btn', 'Request Return')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onRepurchase(order.items)}
                    className="px-3 py-1.5 bg-slate-900 dark:bg-emerald-700 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-800 transition border-0 cursor-pointer inline-flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap break-words max-w-full"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>{tr('buy_again_btn', 'Buy Again')}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
