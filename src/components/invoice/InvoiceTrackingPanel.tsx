import React from 'react';
import { Truck, ChevronDown, ChevronUp } from 'lucide-react';
import { Order } from '../../types';

interface InvoiceTrackingPanelProps {
  order: Order;
  isOnlinePayment: boolean;
  isBankTransfer: boolean;
  estDeliveryDate: string;
  showFullTracking: boolean;
  onToggleTracking: () => void;
}

export function InvoiceTrackingPanel({
  order,
  isOnlinePayment,
  isBankTransfer,
  estDeliveryDate,
  showFullTracking,
  onToggleTracking
}: InvoiceTrackingPanelProps) {
  return (
    <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 sm:p-5 print:hidden space-y-3 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0 border border-emerald-300 dark:border-emerald-700">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Live Logistics & Fulfillment
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Carrier: <span className="font-semibold text-slate-700 dark:text-slate-300">{order.courier || 'National Logistics Courier'}</span> • Tracking Code: <span className="font-mono text-emerald-700 dark:text-emerald-400 font-bold">{order.id}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTracking}
          className="text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:text-emerald-800 dark:hover:text-emerald-200 bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-slate-800 border border-emerald-300 dark:border-emerald-700 px-3.5 py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
        >
          <span>{showFullTracking ? 'Hide Delivery Milestones' : 'View Delivery Milestones'}</span>
          {showFullTracking ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {showFullTracking && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-700 animate-fade-in space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase block">Step 1: Placed</span>
              <span className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">Order Received</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase block">Step 2: Payment</span>
              <span className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
                {isOnlinePayment ? 'Confirmed & Settled' : isBankTransfer ? 'Slip Under Review' : 'COD Queued'}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Official Receipt Logged</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase block">Step 3: Processing</span>
              <span className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">Packing & Inspection</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Colombo Central Hub</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Step 4: Delivery</span>
              <span className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">Dispatched via Courier</span>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold block mt-0.5">
                Est: {estDeliveryDate}
              </span>
            </div>
          </div>

          <div className="text-[11px] text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <span>Destination: <strong>{order.shippingAddress || 'Store Pickup'}</strong></span>
            <span className="font-mono text-emerald-700 dark:text-emerald-400">Insured Package</span>
          </div>
        </div>
      )}
    </div>
  );
}
