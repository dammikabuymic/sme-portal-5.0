import React from 'react';
import { Lock, Edit3 } from 'lucide-react';

interface DeliveryProfileSummaryProps {
  displayName: string;
  custPhone: string;
  custEmail?: string;
  fulfillmentType: 'delivery' | 'pickup';
  addrHomeNo?: string;
  addrStreet?: string;
  addrLine1?: string;
  addrLine2?: string;
  custAddress?: string;
  postalCode?: string;
  onEdit: () => void;
  isShippingEnabled?: boolean;
}

export const DeliveryProfileSummary: React.FC<DeliveryProfileSummaryProps> = ({
  displayName,
  custPhone,
  custEmail,
  fulfillmentType,
  addrHomeNo,
  addrStreet,
  addrLine1,
  addrLine2,
  custAddress,
  postalCode,
  onEdit,
  isShippingEnabled = true,
}) => {
  return (
    <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">
              {isShippingEnabled ? 'Saved Shipping Profile' : 'Saved Primary Client Profile'}
            </p>
            <p className="text-[10px] text-slate-500">Locked to prevent accidental changes</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-white hover:bg-emerald-50 border border-emerald-300 px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>{isShippingEnabled ? 'Edit Shipping Details' : 'Edit Client Details'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/60 text-xs">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            {isShippingEnabled ? 'Recipient' : 'Primary Client / Guest'}
          </span>
          <span className="font-semibold text-slate-800">{displayName || 'Valued Customer'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Phone Number</span>
          <span className="font-semibold text-slate-800 font-mono">{custPhone || '—'}</span>
        </div>
        {custEmail && (
          <div className="sm:col-span-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Email Address</span>
            <span className="font-semibold text-slate-700">{custEmail}</span>
          </div>
        )}
        {isShippingEnabled && fulfillmentType === 'delivery' && (
          <div className="sm:col-span-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Delivery Address</span>
            <span className="font-semibold text-slate-700 leading-relaxed">
              {[addrHomeNo, addrStreet, addrLine1, addrLine2].filter(Boolean).join(', ') || custAddress || '—'}
              {postalCode ? ` (Postal Code: ${postalCode})` : ''}
            </span>
          </div>
        )}
      </div>

      <div className="pt-1 flex justify-end">
        <button
          type="button"
          onClick={onEdit}
          className="text-[11px] text-slate-500 hover:text-emerald-700 underline flex items-center gap-1 border-0 bg-transparent cursor-pointer"
        >
          <span>{isShippingEnabled ? 'Ship to a Different Location' : 'Update Client Contact Details'}</span>
        </button>
      </div>
    </div>
  );
};
