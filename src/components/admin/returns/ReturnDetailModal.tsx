import React from 'react';
import {
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  X,
  DollarSign,
  Truck
} from 'lucide-react';
import { ReturnRequest } from '../../../types';
import { ReturnStatusBadge } from './ReturnStatusBadge';
import { getRenderLocal } from '../adminHelpers';

interface ReturnDetailModalProps {
  selectedReturn: ReturnRequest;
  actionError: string;
  confirmedRefund: number;
  setConfirmedRefund: (val: number) => void;
  refundMethod: 'store_credit' | 'bank_transfer' | 'cash_reversal';
  setRefundMethod: (val: 'store_credit' | 'bank_transfer' | 'cash_reversal') => void;
  restockInventory: boolean;
  setRestockInventory: (val: boolean) => void;
  rejectionReason: string;
  setRejectionReason: (val: string) => void;
  adminNotes: string;
  setAdminNotes: (val: string) => void;
  isProcessing: boolean;
  onClose: () => void;
  onUpdateReturn: (nextStatus: ReturnRequest['status']) => void;
  t?: (key: string) => string;
  activeLanguage?: 'en' | 'si' | 'ta';
}

export const ReturnDetailModal: React.FC<ReturnDetailModalProps> = ({
  selectedReturn,
  actionError,
  confirmedRefund,
  setConfirmedRefund,
  refundMethod,
  setRefundMethod,
  restockInventory,
  setRestockInventory,
  rejectionReason,
  setRejectionReason,
  adminNotes,
  setAdminNotes,
  isProcessing,
  onClose,
  onUpdateReturn,
  t,
  activeLanguage = 'en'
}) => {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  const renderLocal = getRenderLocal(activeLanguage);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="modal-container bg-white rounded-3xl max-w-2xl w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(90dvh,calc(100dvh-3rem))] overflow-y-auto p-6 space-y-6 shadow-2xl relative border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <span className="font-mono text-xs font-bold text-indigo-700">RMA #{selectedReturn.id}</span>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">{tr('return_request_review', 'Return Request Review')}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 border-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {actionError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200/70 text-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">{tr('customer_details_label', 'Customer Details')}</span>
            <p className="font-bold text-slate-800 mt-0.5">{selectedReturn.customerName || tr('anonymous_customer', 'Anonymous Customer')}</p>
            <p className="text-slate-500">{selectedReturn.customerEmail}</p>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">{tr('associated_order_label', 'Associated Order')}</span>
            <p className="font-bold text-slate-800 font-mono mt-0.5">{tr('order_prefix', 'Order #')}{selectedReturn.orderId}</p>
            <div className="mt-1"><ReturnStatusBadge status={selectedReturn.status} t={t} /></div>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">{tr('items_requested_return', 'Items Requested for Return')}</h4>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {selectedReturn.items.map((item, idx) => (
              <div key={idx} className="p-3 bg-white flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">{renderLocal(item.name)}</p>
                  {item.variantSku && (
                    <span className="text-[10px] font-mono text-indigo-600 block">{tr('variant_sku_label', 'Variant SKU:')} {item.variantSku}</span>
                  )}
                  <span className="text-[11px] text-slate-500">{tr('reason_prefix', 'Reason:')} {item.reason}</span>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-slate-800">{item.quantity} × LKR {item.unitPrice.toLocaleString()}</span>
                  <span className="block font-mono font-black text-emerald-800 text-xs">
                    LKR {(item.quantity * item.unitPrice).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1 text-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase">{tr('primary_return_reason', 'Primary Return Reason')}</span>
          <p className="font-medium text-slate-800">{selectedReturn.reason}</p>
          {selectedReturn.customerNotes && (
            <div className="pt-2 border-t border-slate-200/50 mt-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">{tr('customer_note_label', 'Customer Note:')}</span>
              <p className="text-slate-600 italic">"{selectedReturn.customerNotes}"</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-slate-500 uppercase">{tr('confirmed_refund_amount', 'Confirmed Refund Amount (LKR)')}</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={confirmedRefund}
              onChange={(e) => setConfirmedRefund(Number(e.target.value))}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
            <span className="text-[10px] text-slate-400 block">{tr('est_prefix', 'Est:')} LKR {selectedReturn.estimatedRefund.toLocaleString()}</span>
          </div>

          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-slate-500 uppercase">{tr('refund_method_recorded', 'Refund Method Recorded')}</label>
            <select
              value={refundMethod}
              onChange={(e) => setRefundMethod(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="bank_transfer">{tr('refund_method_bank', 'Manual Bank Transfer / Slip Reversal')}</option>
              <option value="store_credit">{tr('refund_method_credit', 'Store Credit Coupon / Voucher')}</option>
              <option value="cash_reversal">{tr('refund_method_cash', 'Cash on Delivery Settlement Reversal')}</option>
            </select>
            <span className="text-[9px] text-slate-400 block">{tr('refund_audit_hint', 'Records internal audit trail accurately without false gateway claims')}</span>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer p-3 bg-emerald-50/60 border border-emerald-200/60 rounded-xl">
          <input
            type="checkbox"
            checked={restockInventory}
            disabled={selectedReturn.isRestocked}
            onChange={(e) => setRestockInventory(e.target.checked)}
            className="rounded text-emerald-600 focus:ring-emerald-500"
          />
          <span>
            {selectedReturn.isRestocked
              ? tr('already_restocked_msg', '✓ Quantities already restocked to product inventory')
              : tr('restock_on_completion_msg', 'Restock returned item quantities back to active inventory stock on completion')}
          </span>
        </label>

        <div className="space-y-1">
          <label className="block text-[10px] font-bold text-slate-500 uppercase">
            {tr('rejection_reason_label', 'Rejection Reason (Required only if rejecting)')}
          </label>
          <input
            type="text"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder={tr('rejection_reason_placeholder', 'e.g. Return window expired, item unsealed/tampered, or damage not covered...')}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[10px] font-bold text-slate-500 uppercase">{tr('internal_staff_notes', 'Internal Staff Notes')}</label>
          <input
            type="text"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder={tr('internal_staff_notes_placeholder', 'Internal audit notes (e.g. courier tracking #, inspection notes)...')}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition border-0 cursor-pointer"
          >
            {tr('close_btn', 'Close')}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {selectedReturn.status !== 'rejected' && selectedReturn.status !== 'refund_completed' && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => onUpdateReturn('rejected')}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition border-0 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{tr('reject_request_btn', 'Reject Request')}</span>
              </button>
            )}

            {selectedReturn.status === 'requested' && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => onUpdateReturn('approved')}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition border-0 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{tr('approve_return_btn', 'Approve Return')}</span>
              </button>
            )}

            {['requested', 'under_review', 'approved'].includes(selectedReturn.status) && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => onUpdateReturn('goods_received')}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition border-0 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>{tr('mark_goods_received_btn', 'Mark Goods Received')}</span>
              </button>
            )}

            {selectedReturn.status !== 'refund_completed' && selectedReturn.status !== 'rejected' && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => onUpdateReturn('refund_completed')}
                className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition border-0 cursor-pointer flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
              >
                {isProcessing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <DollarSign className="w-3.5 h-3.5" />}
                <span>{tr('record_refund_completed_btn', 'Record Refund Completed')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
