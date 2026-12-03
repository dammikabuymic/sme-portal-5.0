import React, { useState, useEffect, useMemo } from 'react';
import { RotateCcw, Search, RefreshCw, Package, Eye } from 'lucide-react';
import { StoreDatabase, ReturnRequest } from '../../types';
import { ReturnStatusBadge } from './returns/ReturnStatusBadge';
import { ReturnDetailModal } from './returns/ReturnDetailModal';
import { getT, getRenderLocal } from './adminHelpers';

interface ReturnsTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage?: 'en' | 'si' | 'ta';
  t?: (key: string) => string;
  externalSearchQuery?: string;
}

export default function ReturnsTab({
  db,
  onSaveDb,
  triggerStatus,
  activeLanguage = 'en',
  t,
  externalSearchQuery
}: ReturnsTabProps) {
  const translate = t || getT(activeLanguage || (db.config?.adminDefaultLanguage as any) || 'en');
  const tr = (key: string, fallback: string) => translate(key) || fallback;
  const renderLocal = getRenderLocal(activeLanguage);
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>(() => db.returnRequests || []);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState(externalSearchQuery || '');
  const lastExtSearchRef = React.useRef(externalSearchQuery || '');
  const [statusFilter, setStatusFilter] = useState<'all' | ReturnRequest['status']>('all');
  const [selectedReturn, setSelectedReturn] = useState<ReturnRequest | null>(null);

  useEffect(() => {
    if (externalSearchQuery !== undefined && externalSearchQuery !== lastExtSearchRef.current) {
      lastExtSearchRef.current = externalSearchQuery;
      setSearchQuery(externalSearchQuery);
    }
  }, [externalSearchQuery]);

  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [confirmedRefund, setConfirmedRefund] = useState<number>(0);
  const [restockInventory, setRestockInventory] = useState(true);
  const [refundMethod, setRefundMethod] = useState<'store_credit' | 'bank_transfer' | 'cash_reversal'>('bank_transfer');
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState('');

  const fetchReturns = async () => {
    setIsLoading(true);
    try {
      const token = sessionStorage.getItem('csrlmpToken') || '';
      const res = await fetch('/api/returns', {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include'
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.returnRequests)) {
        setReturnRequests(data.returnRequests);
        onSaveDb({ ...db, returnRequests: data.returnRequests });
      } else {
        setReturnRequests(db.returnRequests || []);
      }
    } catch (err: any) {
      console.warn('[ReturnsTab] Fetch failed:', err.message);
      setReturnRequests(db.returnRequests || []);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, []);

  const filteredReturns = useMemo(() => {
    return returnRequests.filter(ret => {
      if (statusFilter !== 'all' && ret.status !== statusFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        ret.id.toLowerCase().includes(q) ||
        ret.orderId.toLowerCase().includes(q) ||
        (ret.customerEmail && ret.customerEmail.toLowerCase().includes(q)) ||
        (ret.customerName && ret.customerName.toLowerCase().includes(q)) ||
        (ret.reason && ret.reason.toLowerCase().includes(q))
      );
    });
  }, [returnRequests, statusFilter, searchQuery]);

  const counts = useMemo(() => ({
    total: returnRequests.length,
    requested: returnRequests.filter(r => r.status === 'requested').length,
    approved: returnRequests.filter(r => r.status === 'approved').length,
    goodsReceived: returnRequests.filter(r => r.status === 'goods_received').length,
    refundCompleted: returnRequests.filter(r => r.status === 'refund_completed').length,
    rejected: returnRequests.filter(r => r.status === 'rejected').length
  }), [returnRequests]);

  const openDetailModal = (ret: ReturnRequest) => {
    setSelectedReturn(ret);
    setAdminNotes(ret.adminNotes || '');
    setRejectionReason(ret.rejectionReason || '');
    setConfirmedRefund(ret.confirmedRefund || ret.estimatedRefund || 0);
    setRestockInventory(!ret.isRestocked);
    setActionError('');
  };

  const handleUpdateReturn = async (nextStatus: ReturnRequest['status']) => {
    if (!selectedReturn) return;
    setActionError('');

    if (nextStatus === 'rejected' && !rejectionReason.trim()) {
      setActionError(tr('rejection_reason_required_err', 'Please enter a rejection reason to inform the customer.'));
      return;
    }

    setIsProcessing(true);
    try {
      const token = sessionStorage.getItem('csrlmpToken') || '';
      const payload: any = {
        status: nextStatus,
        adminNotes: adminNotes.trim() || undefined,
        rejectionReason: nextStatus === 'rejected' ? rejectionReason.trim() : undefined,
        confirmedRefund: nextStatus === 'refund_completed' ? confirmedRefund : undefined,
        restockInventory: (nextStatus === 'goods_received' || nextStatus === 'refund_completed') ? restockInventory : false,
        refundMethod: nextStatus === 'refund_completed' ? refundMethod : undefined
      };

      const res = await fetch(`/api/returns/${selectedReturn.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `HTTP ${res.status}`);
      }

      const updatedItem = data.returnRequest || {
        ...selectedReturn,
        status: nextStatus,
        adminNotes: payload.adminNotes,
        rejectionReason: payload.rejectionReason,
        confirmedRefund: payload.confirmedRefund,
        refundStatus: nextStatus === 'refund_completed' ? 'manual_refund_recorded' : selectedReturn.refundStatus,
        isRestocked: payload.restockInventory ? true : selectedReturn.isRestocked
      };

      const nextList = returnRequests.map(r => r.id === updatedItem.id ? updatedItem : r);
      setReturnRequests(nextList);

      let updatedProducts = db.products;
      if (payload.restockInventory && !selectedReturn.isRestocked) {
        updatedProducts = (db.products || []).map(prod => {
          const retItem = selectedReturn.items.find(i => i.productId === prod.id);
          if (retItem) {
            let nextVariants = prod.variants;
            if (retItem.variantSku && Array.isArray(prod.variants)) {
              nextVariants = prod.variants.map(v =>
                v.sku === retItem.variantSku ? { ...v, stock: (v.stock || 0) + retItem.quantity } : v
              );
            }
            return {
              ...prod,
              stock: (prod.stock || 0) + retItem.quantity,
              variants: nextVariants
            };
          }
          return prod;
        });
      }

      onSaveDb({
        ...db,
        products: updatedProducts,
        returnRequests: nextList
      });

      setSelectedReturn(null);
      triggerStatus(`${tr('return_updated_toast', 'Return request updated successfully.')} (#${updatedItem.id})`, 'success');
    } catch (err: any) {
      setActionError(err.message || tr('return_update_failed_toast', 'Failed to update return request.'));
      triggerStatus(err.message || tr('return_update_failed_toast', 'Failed to update return request.'), 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 text-left">
      <div className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-6 shadow-xs border border-slate-200/85 space-y-3.5 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 text-center sm:text-left">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-2">
              <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-700 shrink-0" />
              <span>{tr('returns_rma_title', 'Customer Returns & RMA Management')}</span>
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              {tr('returns_rma_desc', 'Review customer return requests, inspect returned items, manage inventory restocking, and record refunds.')}
            </p>
          </div>

          <button
            type="button"
            onClick={fetchReturns}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] sm:text-xs font-bold transition border-0 cursor-pointer self-center sm:self-auto disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{tr('refresh_btn', 'Refresh')}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 sm:gap-2.5 pt-1 sm:pt-2">
          <div className="p-2.5 sm:p-3 bg-slate-50 rounded-xl border border-slate-100 text-center sm:text-left">
            <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase">{tr('total_rmas', 'Total RMAs')}</span>
            <p className="text-base sm:text-lg font-black text-slate-800 mt-0.5">{counts.total}</p>
          </div>
          <div className="p-2.5 sm:p-3 bg-amber-50 rounded-xl border border-amber-200/60 text-center sm:text-left">
            <span className="text-[9px] sm:text-[10px] font-bold text-amber-700 uppercase">{tr('rma_status_requested', 'Requested')}</span>
            <p className="text-base sm:text-lg font-black text-amber-800 mt-0.5">{counts.requested}</p>
          </div>
          <div className="p-2.5 sm:p-3 bg-indigo-50 rounded-xl border border-indigo-200/60 text-center sm:text-left">
            <span className="text-[9px] sm:text-[10px] font-bold text-indigo-700 uppercase">{tr('rma_status_approved', 'Approved')}</span>
            <p className="text-base sm:text-lg font-black text-indigo-800 mt-0.5">{counts.approved}</p>
          </div>
          <div className="p-2.5 sm:p-3 bg-purple-50 rounded-xl border border-purple-200/60 text-center sm:text-left">
            <span className="text-[9px] sm:text-[10px] font-bold text-purple-700 uppercase">{tr('rma_status_goods_in', 'Goods In')}</span>
            <p className="text-base sm:text-lg font-black text-purple-800 mt-0.5">{counts.goodsReceived}</p>
          </div>
          <div className="p-2.5 sm:p-3 bg-emerald-50 rounded-xl border border-emerald-200/60 text-center sm:text-left">
            <span className="text-[9px] sm:text-[10px] font-bold text-emerald-700 uppercase">{tr('rma_status_refunded', 'Refunded')}</span>
            <p className="text-base sm:text-lg font-black text-emerald-800 mt-0.5">{counts.refundCompleted}</p>
          </div>
          <div className="p-2.5 sm:p-3 bg-rose-50 rounded-xl border border-rose-200/60 text-center sm:text-left">
            <span className="text-[9px] sm:text-[10px] font-bold text-rose-700 uppercase">{tr('rma_status_rejected', 'Rejected')}</span>
            <p className="text-base sm:text-lg font-black text-rose-800 mt-0.5">{counts.rejected}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 pt-1 sm:pt-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('rma_search_placeholder', 'Search by RMA ID, Order #, Customer Email or Name...')}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-[11px] sm:text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pb-1 sm:pb-0">
            {[
              { id: 'all', label: tr('all_label', 'All') },
              { id: 'requested', label: tr('rma_status_requested', 'Requested') },
              { id: 'approved', label: tr('rma_status_approved', 'Approved') },
              { id: 'goods_received', label: tr('rma_status_goods_received', 'Goods Received') },
              { id: 'refund_completed', label: tr('rma_status_refunded', 'Refunded') },
              { id: 'rejected', label: tr('rma_status_rejected', 'Rejected') }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition whitespace-normal sm:whitespace-nowrap text-left cursor-pointer border-0 ${
                  statusFilter === tab.id
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 overflow-hidden">
        {filteredReturns.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Package className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-bold text-slate-600">{tr('no_return_requests', 'No return requests found')}</p>
            <p className="text-xs text-slate-400 mt-1">{tr('no_return_requests_sub', 'Customer return requests will appear here once submitted.')}</p>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Multi-Row Group Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredReturns.map(ret => (
                <div key={ret.id} className="p-4 space-y-3 hover:bg-slate-50/70 transition">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-xs text-indigo-700 block">{ret.id}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{tr('order_prefix', 'Order #')}{ret.orderId}</span>
                    </div>
                    <ReturnStatusBadge status={ret.status} t={translate} />
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 text-xs bg-slate-50/80 rounded-xl p-3 border border-slate-100">
                    <div className="flex flex-wrap items-baseline justify-between gap-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{tr('rma_col_customer', 'Customer')}</span>
                      <span className="font-bold text-slate-800">{ret.customerName || tr('customer_fallback', 'Customer')}</span>
                    </div>
                    {ret.customerEmail && (
                      <div className="text-[11px] text-slate-500 break-words">{ret.customerEmail}</div>
                    )}
                    <div className="flex flex-wrap items-baseline justify-between gap-1 pt-1 border-t border-slate-200/60">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{tr('rma_col_items', 'Items')}</span>
                      <span className="font-semibold text-slate-700">
                        {ret.items.length} {ret.items.length === 1 ? tr('item_singular', 'item') : tr('items_plural', 'items')}
                        {ret.items[0]?.name ? ` · ${renderLocal(ret.items[0]?.name)}` : ''}
                      </span>
                    </div>
                    <div className="pt-1 border-t border-slate-200/60">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">{tr('rma_col_reason', 'Reason')}</span>
                      <span className="text-xs font-medium text-slate-700 break-words">{ret.reason}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div>
                      <span className="font-mono font-bold text-xs text-emerald-800 block">
                        LKR {ret.estimatedRefund.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {ret.createdAt ? new Date(ret.createdAt).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openDetailModal(ret)}
                      className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 cursor-pointer border-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{tr('review_btn', 'Review')}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[760px] text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">{tr('rma_col_id_order', 'RMA ID & Order')}</th>
                    <th className="py-3 px-4">{tr('rma_col_customer', 'Customer')}</th>
                    <th className="py-3 px-4">{tr('rma_col_items', 'Items')}</th>
                    <th className="py-3 px-4">{tr('rma_col_reason', 'Reason')}</th>
                    <th className="py-3 px-4">{tr('rma_col_est_refund', 'Est. Refund')}</th>
                    <th className="py-3 px-4">{tr('rma_col_status', 'Status')}</th>
                    <th className="py-3 px-4">{tr('rma_col_date', 'Date')}</th>
                    <th className="py-3 px-4 text-right">{tr('rma_col_actions', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReturns.map(ret => (
                    <tr key={ret.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-indigo-700 block">{ret.id}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{tr('order_prefix', 'Order #')}{ret.orderId}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-800 block">{ret.customerName || tr('customer_fallback', 'Customer')}</span>
                        <span className="text-[10px] text-slate-400">{ret.customerEmail}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-700">
                          {ret.items.length} {ret.items.length === 1 ? tr('item_singular', 'item') : tr('items_plural', 'items')}
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate max-w-[120px]">
                          {renderLocal(ret.items[0]?.name)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="truncate max-w-[140px] block font-medium text-slate-700" title={ret.reason}>
                          {ret.reason}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-800">
                        LKR {ret.estimatedRefund.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4">
                        <ReturnStatusBadge status={ret.status} t={translate} />
                      </td>
                      <td className="py-3 px-4 text-[10px] text-slate-400">
                        {ret.createdAt ? new Date(ret.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openDetailModal(ret)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 cursor-pointer border-0"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{tr('review_btn', 'Review')}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {selectedReturn && (
        <ReturnDetailModal
          selectedReturn={selectedReturn}
          actionError={actionError}
          confirmedRefund={confirmedRefund}
          setConfirmedRefund={setConfirmedRefund}
          refundMethod={refundMethod}
          setRefundMethod={setRefundMethod}
          restockInventory={restockInventory}
          setRestockInventory={setRestockInventory}
          rejectionReason={rejectionReason}
          setRejectionReason={setRejectionReason}
          adminNotes={adminNotes}
          setAdminNotes={setAdminNotes}
          isProcessing={isProcessing}
          onClose={() => setSelectedReturn(null)}
          onUpdateReturn={handleUpdateReturn}
          t={translate}
          activeLanguage={activeLanguage}
        />
      )}
    </div>
  );
}
