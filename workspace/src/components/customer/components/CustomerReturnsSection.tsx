import React from 'react';
import { RotateCcw, Package, AlertCircle, CheckCircle2, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import { Order, ReturnRequest } from '../../../types';

interface CustomerReturnsSectionProps {
  orders: Order[];
  returnRequests: ReturnRequest[];
  onOpenReturnModal: (order: Order) => void;
  renderLocal: (str: any) => string;
}

export function CustomerReturnsSection({
  orders,
  returnRequests,
  onOpenReturnModal,
  renderLocal
}: CustomerReturnsSectionProps) {
  // Filter return requests matching customer orders or customer email
  const customerOrderIds = new Set(orders.map(o => o.id));
  const myReturns = returnRequests.filter(r => customerOrderIds.has(r.orderId));

  const deliveredOrdersWithoutReturn = orders.filter(o => {
    const isDelivered = o.fulfillment_status === 'delivered' || o.status === 'delivered';
    const hasReturn = returnRequests.some(r => r.orderId === o.id);
    return isDelivered && !hasReturn;
  });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/60 dark:border-amber-900/40 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">Returns & RMA Management</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Track your product return requests, refunds, and policy guidelines.</p>
          </div>
        </div>
        <span className="px-3 py-1 bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-black rounded-full self-start sm:self-auto">
          {myReturns.length} Active Return Requests
        </span>
      </div>

      {/* Return Policy Quick Info Banner */}
      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 flex flex-col sm:flex-row items-start sm:items-center gap-3.5">
        <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
          <p className="font-bold text-slate-900 dark:text-white">Ceylon Organics 14-Day Return Guarantee</p>
          <p>Delivered orders can be returned within 14 days for defects, wrong items, or quality issues. Refunds are processed securely after inspection.</p>
        </div>
      </div>

      {/* My Return Requests List */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Your Return Claims History</h4>

        {myReturns.length === 0 ? (
          <div className="p-6 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
            <Package className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">No Return Claims Submitted</p>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              If you received a defective or incorrect item from a delivered order, you can initiate a return claim instantly from your order history below.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {myReturns.map(ret => {
              const statusLower = ret.status.toLowerCase();
              const badgeBg = statusLower.includes('approved') || statusLower.includes('inspect')
                ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300'
                : statusLower.includes('refund') || statusLower.includes('complet')
                ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300'
                : statusLower.includes('reject')
                ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300'
                : 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300';

              return (
                <div key={ret.id} className="p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-2xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-700/60 pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-amber-800 dark:text-amber-400">RMA #{ret.id}</span>
                        <span className="text-xs text-slate-400">• Order #{ret.orderId}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${badgeBg}`}>
                          {ret.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Submitted on {ret.createdAt ? new Date(ret.createdAt).toLocaleDateString() : 'N/A'} • Reason: <strong>{ret.reason}</strong>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase">Est. Refund</span>
                      <span className="text-xs font-black text-slate-900 dark:text-white font-mono">
                        LKR {(ret.estimatedRefund || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  {/* Return items summary */}
                  <div className="text-xs space-y-1">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Returned Items ({ret.items?.length || 0}):</span>
                    <div className="space-y-1">
                      {(ret.items || []).map((item, idx) => (
                        <div key={idx} className="flex justify-between text-slate-600 dark:text-slate-400 text-[11px] bg-white dark:bg-slate-900/60 p-2 rounded-xl border border-slate-200/60 dark:border-slate-800">
                          <span>{item.quantity}× {item.name} {item.variantSku ? `(${item.variantSku})` : ''}</span>
                          <span className="font-mono">LKR {(item.unitPrice * item.quantity).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {ret.rejectionReason && (
                    <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span><strong>Rejection Note:</strong> {ret.rejectionReason}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Eligible Delivered Orders for Return */}
      {deliveredOrdersWithoutReturn.length > 0 && (
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Delivered Orders Eligible for Return</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {deliveredOrdersWithoutReturn.map(ord => (
              <div key={ord.id} className="p-3.5 bg-amber-50/40 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 rounded-2xl flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono font-bold text-xs text-amber-900 dark:text-amber-300 block">Order #{ord.id}</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">Delivered • LKR {ord.total.toLocaleString()}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenReturnModal(ord)}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-2xs transition cursor-pointer border-0 shrink-0 flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Request Return</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
