import React from 'react';
import { ShieldAlert, Lock } from 'lucide-react';
import { Order } from '../../../../../types';
import { parseAndFormatPhone, parseAndFormatAddress } from '../../../customers/customerFormatters';

interface LockedCustomerProfileCardProps {
  editingOrderDetails: Order;
  tr: (key: string, fallback: string) => string;
}

export const LockedCustomerProfileCard: React.FC<LockedCustomerProfileCardProps> = ({
  editingOrderDetails,
  tr
}) => {
  const phoneInfo = parseAndFormatPhone(editingOrderDetails.customerPhone);
  const addrInfo = parseAndFormatAddress(editingOrderDetails.shippingAddress);

  return (
    <div className="space-y-3 font-sans text-left">
      {/* Security & Audit Restriction Banner */}
      <div className="bg-amber-50 border border-amber-200/90 rounded-xl p-3 flex items-start gap-2.5 text-amber-950 text-xs">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">{tr('customer_details_locked_notice', 'Customer contact details and delivery addresses are locked for order audit integrity.')}</p>
          <p className="text-[11px] text-amber-800 mt-0.5">{tr('qty_amendment_only_notice', 'Admin access is restricted strictly to updating order item quantities. Customer profiles and addresses cannot be altered.')}</p>
        </div>
      </div>

      {/* Locked Read-Only Customer Profile */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Lock className="w-3 h-3 text-slate-400" />
            Locked Customer Profile
          </span>
          <span className="text-[10px] font-mono text-slate-400">Order #{editingOrderDetails.id}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase">Customer Name</label>
            <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-medium mt-1 select-none">
              {editingOrderDetails.customerName}
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase">Phone Number</label>
            <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 font-mono mt-1 select-none">
              {phoneInfo.mobile || editingOrderDetails.customerPhone}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase">Delivery Address</label>
          <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 text-xs mt-1 leading-relaxed select-none">
            {addrInfo.fullAddress} {editingOrderDetails.district ? `(${editingOrderDetails.district})` : ''}
          </div>
        </div>
      </div>
    </div>
  );
};
