import React from 'react';
import { CheckSquare, Square, MapPin, UserCheck, AlertCircle } from 'lucide-react';

interface BillingDetailsSectionProps {
  serviceLabels: any;
  isShippingEnabled: boolean;
  billingSameAsShipping: boolean;
  setBillingSameAsShipping?: (val: boolean) => void;
  billingName: string;
  setBillingName?: (val: string) => void;
  billingAddress: string;
  setBillingAddress?: (val: string) => void;
  shippingAddressSummary?: string;
  clientBillingSummary: string;
  billingError: string;
}

export const BillingDetailsSection: React.FC<BillingDetailsSectionProps> = ({
  serviceLabels,
  isShippingEnabled,
  billingSameAsShipping,
  setBillingSameAsShipping,
  billingName,
  setBillingName,
  billingAddress,
  setBillingAddress,
  shippingAddressSummary,
  clientBillingSummary,
  billingError
}) => (
  <section aria-labelledby="section-billing-details" className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
    <div className="border-b border-slate-100 pb-2.5">
      <h4 id="section-billing-details" className="text-xs font-black text-slate-900 tracking-tight">
        {serviceLabels.billingSectionTitle}
      </h4>
      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
        {serviceLabels.billingSectionSubtitle}
      </p>
    </div>

    <label
      onClick={() => setBillingSameAsShipping?.(!billingSameAsShipping)}
      className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800 select-none"
    >
      {billingSameAsShipping ? (
        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
      ) : (
        <Square className="w-4 h-4 text-slate-400 shrink-0" />
      )}
      <span>
        {serviceLabels.billingSameAsClientLabel}
      </span>
    </label>

    {billingSameAsShipping ? (
      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-[11px] text-slate-600 flex items-center gap-2">
        {isShippingEnabled ? (
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        ) : (
          <UserCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        )}
        <span className="truncate">
          {isShippingEnabled
            ? `${serviceLabels.billingSummaryPrefix}: ${shippingAddressSummary || 'Shipping Address'}`
            : `${serviceLabels.billingSummaryPrefix}: ${clientBillingSummary}`}
        </span>
      </div>
    ) : (
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 animate-in fade-in">
        <p className="text-xs font-bold text-slate-700">
          {isShippingEnabled ? 'Enter Distinct Billing Details' : 'Enter Corporate / Alternative Billing Details'}
        </p>
        <div>
          <label htmlFor="checkout-billing-name" className="block text-[11px] font-semibold text-slate-600 mb-1">
            {isShippingEnabled ? 'Billing Name *' : 'Billing Name / Company *'}
          </label>
          <input
            id="checkout-billing-name"
            type="text"
            value={billingName}
            onChange={(e) => setBillingName?.(e.target.value)}
            placeholder="e.g. Acme Corporation (Pvt) Ltd or Kasun Perera"
            aria-required="true"
            aria-invalid={Boolean(billingError && !billingName.trim())}
            aria-describedby={billingError ? 'err-checkout-billing' : undefined}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label htmlFor="checkout-billing-address" className="block text-[11px] font-semibold text-slate-600 mb-1">
            {isShippingEnabled ? 'Billing Address *' : 'Billing Address / Tax Invoice Email *'}
          </label>
          <input
            id="checkout-billing-address"
            type="text"
            value={billingAddress}
            onChange={(e) => setBillingAddress?.(e.target.value)}
            placeholder={isShippingEnabled ? 'e.g. No. 12, Corporate Tower, Colombo 01' : 'e.g. No. 12, Corporate Tower, Colombo 01 · accounts@company.lk'}
            aria-required="true"
            aria-invalid={Boolean(billingError && !billingAddress.trim())}
            aria-describedby={billingError ? 'err-checkout-billing' : undefined}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        {billingError && (
          <p id="err-checkout-billing" role="alert" className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            <span>{billingError}</span>
          </p>
        )}
      </div>
    )}
  </section>
);
