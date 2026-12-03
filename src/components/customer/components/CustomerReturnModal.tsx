import React, { useState } from 'react';
import { RotateCcw, X, AlertCircle, CheckCircle2, Package, RefreshCw, DollarSign } from 'lucide-react';
import { Order, StoreDatabase } from '../../../types';

interface CustomerReturnModalProps {
  order: Order;
  db: StoreDatabase;
  isOpen: boolean;
  onClose: () => void;
  onReturnSubmitted: (newReturn: any) => void;
  t?: (key: string) => string;
  renderLocal?: (str: any) => string;
}

export function CustomerReturnModal({
  order,
  db,
  isOpen,
  onClose,
  onReturnSubmitted,
  t,
  renderLocal
}: CustomerReturnModalProps) {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  const localRenderer = renderLocal || ((val: any) => typeof val === 'string' ? val : (val?.en || String(val || '')));
  const policy = db.config?.returnPolicy || {
    enabled: true,
    windowDays: 14,
    restockingFeePercentage: 0,
    allowDefective: true,
    allowChangeOfMind: true,
    requireProofImages: false
  };

  const [selectedItems, setSelectedItems] = useState<Record<string, { selected: boolean; quantity: number; reason: string }>>(() => {
    const initial: Record<string, { selected: boolean; quantity: number; reason: string }> = {};
    (order.items || []).forEach(item => {
      const key = `${item.productId}-${item.selectedVariantSku || item.variantSku || 'default'}`;
      initial[key] = {
        selected: true,
        quantity: item.quantity,
        reason: 'Defective or Damaged Item'
      };
    });
    return initial;
  });

  const [generalReason, setGeneralReason] = useState('Defective or Damaged Item');
  const [customerNotes, setCustomerNotes] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceImages, setEvidenceImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!isOpen) return null;

  // Calculate estimated refund
  let totalItemValue = 0;
  let hasChangeOfMind = false;

  (order.items || []).forEach(item => {
    const key = `${item.productId}-${item.selectedVariantSku || item.variantSku || 'default'}`;
    const entry = selectedItems[key];
    if (entry && entry.selected) {
      const unitPrice = item.unitPrice || item.price || 0;
      totalItemValue += unitPrice * entry.quantity;
      if (entry.reason.toLowerCase().includes('mind') || generalReason.toLowerCase().includes('mind')) {
        hasChangeOfMind = true;
      }
    }
  });

  const restockingFee = hasChangeOfMind ? Math.round((totalItemValue * (policy.restockingFeePercentage || 0)) / 100) : 0;
  const estimatedRefund = Math.max(0, totalItemValue - restockingFee);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const itemsToSubmit = (order.items || []).map(item => {
      const key = `${item.productId}-${item.selectedVariantSku || item.variantSku || 'default'}`;
      const entry = selectedItems[key];
      if (entry && entry.selected) {
        return {
          productId: item.productId,
          variantSku: item.selectedVariantSku || item.variantSku,
          name: typeof item.name === 'string' ? item.name : (item.name as any)?.en || 'Item',
          quantity: entry.quantity,
          unitPrice: item.unitPrice || item.price || 0,
          reason: entry.reason || generalReason
        };
      }
      return null;
    }).filter(Boolean);

    if (itemsToSubmit.length === 0) {
      setErrorMessage('Please select at least one item to return.');
      return;
    }

    setIsSubmitting(true);
    try {
      const token = sessionStorage.getItem('customerToken') || '';
      const res = await fetch('/api/returns/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify({
          orderId: order.id,
          customerEmail: order.customerEmail,
          items: itemsToSubmit,
          reason: generalReason,
          customerNotes: customerNotes.trim() || undefined,
          evidenceImages: evidenceImages.length > 0 ? evidenceImages : (evidenceUrl.trim() ? [evidenceUrl.trim()] : undefined)
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `HTTP ${res.status}`);
      }

      setSuccessMessage('Return request submitted successfully. Our team will review it.');
      onReturnSubmitted(data.returnRequest);
      setTimeout(() => {
        onClose();
      }, 1800);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit return request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="modal-container bg-white rounded-3xl max-w-xl w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(90dvh,calc(100dvh-3rem))] my-auto overflow-y-auto p-5 sm:p-6 space-y-6 shadow-2xl relative border border-slate-200 text-left font-sans">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{tr('initiate_return_order_title', 'Request Item Return (RMA)')}</h3>
              <p className="text-xs text-slate-400">{tr('order_prefix', 'Order #')}{order.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 border-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage ? (
          <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h4 className="text-sm font-bold text-emerald-900">{tr('return_request_review', 'Return Request Received')}</h4>
            <p className="text-xs text-emerald-700 leading-relaxed">
              {successMessage}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Items selection */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                {tr('select_items_to_return_label', 'Select Items and Return Quantities')}
              </label>

              <div className="space-y-2.5">
                {(order.items || []).map((item) => {
                  const key = `${item.productId}-${item.selectedVariantSku || item.variantSku || 'default'}`;
                  const entry = selectedItems[key] || { selected: false, quantity: item.quantity, reason: generalReason };
                  const unitPrice = item.unitPrice || item.price || 0;

                  return (
                    <div
                      key={key}
                      className={`p-3 rounded-xl border transition ${
                        entry.selected ? 'bg-amber-50/40 border-amber-300 ring-1 ring-amber-300' : 'bg-slate-50 border-slate-200 opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <label className="flex items-start gap-2.5 cursor-pointer select-none min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={entry.selected}
                            onChange={(e) => {
                              setSelectedItems(prev => ({
                                ...prev,
                                [key]: { ...entry, selected: e.target.checked }
                              }));
                            }}
                            className="mt-0.5 rounded text-amber-600 focus:ring-amber-500 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="font-bold text-xs text-slate-900 block leading-tight break-words">
                              {localRenderer(item.name)}
                            </span>
                            {(item.selectedVariantSku || item.variantSku) && (
                              <span className="text-[10px] font-mono text-indigo-600 break-words">
                                {tr('variant_sku_label', 'Variant SKU:')} {item.selectedVariantSku || item.variantSku}
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400 block font-mono">
                              {item.quantity} × LKR {unitPrice.toLocaleString()}
                            </span>
                          </div>
                        </label>

                        {entry.selected && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Qty:</label>
                            <input
                              type="number"
                              min="1"
                              max={item.quantity}
                              value={entry.quantity}
                              onChange={(e) => {
                                const val = Math.min(item.quantity, Math.max(1, Number(e.target.value) || 1));
                                setSelectedItems(prev => ({
                                  ...prev,
                                  [key]: { ...entry, quantity: val }
                                }));
                              }}
                              className="w-14 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-mono font-bold text-center focus:outline-none"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* General Reason */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700 uppercase">{tr('return_reason_primary_label', 'Primary Reason for Return')}</label>
              <select
                value={generalReason}
                onChange={(e) => setGeneralReason(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-600"
              >
                <option value="Defective or Damaged Item">{tr('reason_defective_damaged', 'Defective or Damaged Item upon delivery')}</option>
                <option value="Wrong Item Received">{tr('reason_wrong_item', 'Received incorrect product or variant')}</option>
                <option value="Changed Mind / Unwanted">{tr('reason_change_of_mind', 'Changed mind / No longer required')}</option>
                <option value="Quality Mismatch">{tr('reason_quality_issue', 'Product quality not as described')}</option>
                <option value="Other">{tr('other_label', 'Other reason')}</option>
              </select>
            </div>

            {/* Notes */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700 uppercase">{tr('customer_explanation_label', 'Additional Explanation (Optional)')}</label>
              <textarea
                rows={3}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Please describe the defect or issue in detail..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs leading-normal focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            {/* Evidence Photos */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700 uppercase">{tr('upload_evidence_photo_label', 'Evidence Photo URL (Optional)')}</label>
              <input
                type="url"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="https://images.unsplash.com/photo-..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            {/* Refund Estimate Breakdown */}
            <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal:</span>
                <span className="font-mono font-bold">LKR {totalItemValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
              {restockingFee > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Restocking Fee ({policy.restockingFeePercentage || 0}%):</span>
                  <span className="font-mono font-bold">- LKR {restockingFee.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              <div className="flex justify-between text-emerald-950 font-black pt-1.5 border-t border-emerald-200 text-sm">
                <span>Estimated Refund:</span>
                <span className="font-mono">LKR {estimatedRefund.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
              <p className="text-[10px] text-slate-500 pt-1">
                Policy Window: {policy.windowDays || 14} days. Final refund is confirmed upon receipt and verification of goods.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition border-0 cursor-pointer whitespace-normal break-words max-w-full"
              >
                {tr('cancel_btn', 'Cancel')}
              </button>

              <button
                type="submit"
                disabled={isSubmitting || totalItemValue <= 0}
                className="px-4 sm:px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition border-0 cursor-pointer flex items-center gap-2 shadow-2xs disabled:opacity-50 whitespace-normal break-words max-w-full"
              >
                {isSubmitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" /> : <RotateCcw className="w-3.5 h-3.5 shrink-0" />}
                <span>{isSubmitting ? tr('submitting_return_btn', 'Submitting...') : tr('submit_return_request_btn', 'Submit Return Request')}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
