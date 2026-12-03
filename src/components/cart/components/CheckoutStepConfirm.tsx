import React from 'react';
import { ArrowLeft, CheckCircle, ShieldCheck, MapPin, User, Phone, CreditCard, Package, Upload, Clock, UserCheck, Calendar } from 'lucide-react';
import { OrderItem, BankSlipDetails, Customer } from '../../../types';
import { getFulfillmentLabels } from '../../../utils/industry/storefrontModeHelper';

interface CheckoutStepConfirmProps {
  custName: string;
  custFirstName?: string;
  custSurname?: string;
  custPhone: string;
  custEmail?: string;
  custAddress: string;
  addrHomeNo?: string;
  addrStreet?: string;
  addrLine1?: string;
  addrLine2?: string;
  postalCode?: string;
  payMethod: 'cod' | 'card' | 'bank_transfer';
  bankSlipTiming?: 'now' | 'later';
  bankSlipUrl?: string;
  bankSlipDetails?: BankSlipDetails;
  referenceNo?: string;
  fulfillmentType: 'delivery' | 'pickup';
  deliverySpeed?: 'standard' | 'express';
  billingSameAsShipping?: boolean;
  billingName?: string;
  billingAddress?: string;
  cart: OrderItem[];
  grandTotal: number;
  totalWeightKg?: number;
  deliveryFee?: number;
  orderNotes: string;
  setOrderNotes: (val: string) => void;
  onPlaceOrder: (e: React.FormEvent) => void;
  onBack: () => void;
  onBackToCart: () => void;
  onContinueShopping: () => void;
  renderLocal: (str: any) => string;
  loggedCustomer?: Customer | null;
  isShippingEnabled?: boolean;
  industryId?: string;
  reservationDate?: string;
  reservationTimeSlot?: string;
  reservationPartyOrScope?: string;
  reservationVenueLocation?: string;
}

export function CheckoutStepConfirm({
  custName,
  custFirstName,
  custSurname,
  custPhone,
  custEmail,
  custAddress,
  addrHomeNo,
  addrStreet,
  addrLine1,
  addrLine2,
  postalCode,
  payMethod,
  bankSlipTiming = 'now',
  bankSlipUrl,
  bankSlipDetails,
  referenceNo,
  fulfillmentType,
  deliverySpeed = 'standard',
  billingSameAsShipping = true,
  billingName,
  billingAddress,
  cart,
  grandTotal,
  totalWeightKg = 0,
  deliveryFee = 0,
  orderNotes,
  setOrderNotes,
  onPlaceOrder,
  onBack,
  onBackToCart,
  onContinueShopping,
  renderLocal,
  loggedCustomer,
  isShippingEnabled = true,
  industryId,
  reservationDate,
  reservationTimeSlot,
  reservationPartyOrScope,
  reservationVenueLocation
}: CheckoutStepConfirmProps) {
  const serviceLabels = getFulfillmentLabels(industryId, isShippingEnabled);
  const granularAddress = [addrHomeNo, addrStreet, addrLine1, addrLine2].filter(Boolean).join(', ');
  const displayAddress = granularAddress || custAddress;
  const fullName = [custFirstName, custSurname].filter(Boolean).join(' ') || custName;
  const selectedServiceOptionLabel =
    fulfillmentType === serviceLabels.primaryFulfillmentValue
      ? serviceLabels.primaryOptionLabel
      : serviceLabels.secondaryOptionLabel;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-slate-800">
          {`4. ${serviceLabels.confirmStepTitle}`}
        </h3>
        <span className="text-[11px] font-semibold text-slate-400">Step 3 of 3</span>
      </div>

      {/* Recipient & Destination / Client & Reservation Summary Card */}
      <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
            <User className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{serviceLabels.confirmClientHeader}</span>
            {loggedCustomer && (
              <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 px-1.5 py-0.5 rounded-md font-semibold flex items-center gap-0.5 border border-emerald-300 dark:border-emerald-700">
                <UserCheck className="w-3 h-3" /> Verified Member
              </span>
            )}
          </div>
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 text-right">
            {!isShippingEnabled
              ? selectedServiceOptionLabel
              : (fulfillmentType === 'delivery'
                ? (deliverySpeed === 'express' ? 'Express Delivery' : 'Standard Delivery')
                : 'Store Pickup')}
          </span>
        </div>

        <div className="text-xs space-y-1">
          <p className="font-bold text-slate-900 dark:text-slate-100">{fullName || 'Valued Customer'}</p>
          <p className="text-slate-600 dark:text-slate-300 flex items-center gap-1 font-mono">
            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{custPhone}</span>
          </p>
          {custEmail && (
            <p className="text-slate-600 dark:text-slate-300 truncate">{custEmail}</p>
          )}

          {isShippingEnabled && fulfillmentType === 'delivery' && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <p className="leading-snug">{displayAddress || 'Address on file'}</p>
                {postalCode && (
                  <p className="text-[10px] text-slate-400 font-mono">Postal Code: {postalCode}</p>
                )}
                <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium mt-0.5">
                  {deliverySpeed === 'express' ? '⚡ Express Courier Dispatch (Next Day)' : '📦 Standard National Courier (2-3 Business Days)'}
                </p>
              </div>
            </div>
          )}

          {!isShippingEnabled && (reservationDate || reservationTimeSlot || reservationPartyOrScope || reservationVenueLocation) && (
            <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-700 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
              {reservationDate && (
                <p className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>Preferred Date: <strong className="text-slate-900 dark:text-white font-mono">{reservationDate}</strong></span>
                </p>
              )}
              {reservationTimeSlot && (
                <p className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>Time Window: <strong className="text-slate-900 dark:text-white">{reservationTimeSlot}</strong></span>
                </p>
              )}
              {reservationPartyOrScope && (
                <p>Scope / Participants: <strong className="text-slate-900 dark:text-white">{reservationPartyOrScope}</strong></p>
              )}
              {reservationVenueLocation && fulfillmentType === 'delivery' && (
                <p className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>Location: <strong className="text-slate-900 dark:text-white">{reservationVenueLocation}</strong></span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Payment & Billing Method Card */}
      <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2 shadow-xs">
        <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-slate-700">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            Payment & Billing
          </span>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {payMethod === 'cod'
              ? serviceLabels.payAtVenueLabel
              : payMethod === 'bank_transfer'
                ? 'Direct Bank Transfer'
                : 'Online Card'}
          </span>
        </div>

        {payMethod === 'bank_transfer' && (
          <div className="text-xs space-y-1 pt-1">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
              <span>Transfer Option:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1">
                {bankSlipTiming === 'now' ? (
                  <><Upload className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Slip Attached</>
                ) : (
                  <><Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" /> Upload Later</>
                )}
              </span>
            </div>
            {bankSlipDetails?.bankName && (
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>Bank Deposited:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-100">{bankSlipDetails.bankName}</span>
              </div>
            )}
            {referenceNo && (
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>Reference Ref:</span>
                <span className="font-mono text-slate-800 dark:text-slate-100">{referenceNo}</span>
              </div>
            )}
          </div>
        )}

        {!billingSameAsShipping && billingAddress && (
          <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Billing To:</p>
            <p className="font-semibold text-slate-800 dark:text-slate-100">{billingName}</p>
            <p className="text-slate-600 dark:text-slate-300">{billingAddress}</p>
          </div>
        )}
      </div>

      {/* Itemized Order / Reservation Items Summary */}
      <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-slate-700">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{serviceLabels.confirmItemsHeader} ({cart.length})</span>
          </span>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 font-semibold">
            {isShippingEnabled && totalWeightKg > 0 ? `Est. Weight: ${totalWeightKg.toFixed(2)} kg` : ''}
          </span>
        </div>

        <div className="max-h-40 overflow-y-auto space-y-2 pr-1 divide-y divide-slate-200 dark:divide-slate-700">
          {cart.map((item, index) => {
            const price = item.unitPrice || item.price || 0;
            const variantName = item.selectedVariantName;
            return (
              <div key={`${item.productId}-${item.selectedVariantSku || ''}-${index}`} className="flex items-center justify-between text-xs pt-1.5 first:pt-0 gap-2">
                <div className="flex-1 min-w-0 pr-2">
                  <p className="font-bold text-slate-800 dark:text-slate-100 leading-snug break-words hyphens-auto">{renderLocal(item.name)}</p>
                  {variantName && (
                    <span className="inline-block text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 px-1.5 py-0.2 rounded mt-0.5 break-words">
                      {variantName}
                    </span>
                  )}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                    {item.quantity} × LKR {price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <span className="font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums text-xs shrink-0">
                  LKR {(price * item.quantity).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1 text-xs">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
            <span>{isShippingEnabled ? 'Delivery Fee:' : 'Service / Arrangement Fee:'}</span>
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {(!isShippingEnabled || deliveryFee === 0) ? 'FREE' : `LKR ${deliveryFee.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm font-black text-slate-900 dark:text-slate-100 pt-1 border-t border-slate-200 dark:border-slate-700">
            <span>Total Payable:</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
              LKR {grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* Optional Order / Reservation Notes */}
      <div>
        <label htmlFor="checkout-order-notes" className="block text-xs font-bold text-slate-700 mb-1">
          {isShippingEnabled ? 'Special Delivery Instructions (Optional)' : 'Additional Reservation / Service Notes (Optional)'}
        </label>
        <textarea
          id="checkout-order-notes"
          value={orderNotes}
          onChange={(e) => setOrderNotes(e.target.value)}
          placeholder={isShippingEnabled ? 'e.g. Leave with security guard, call before delivery, etc.' : serviceLabels.notesPlaceholder}
          rows={2}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
      </div>

      <div className="pt-2 space-y-2.5">
        <button
          type="button"
          onClick={onPlaceOrder}
          className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-md hover:shadow-lg transition-all border-0 cursor-pointer flex items-center justify-center gap-2.5"
        >
          <CheckCircle className="w-4 h-4" />
          <span>
            {serviceLabels.confirmCtaLabel} • LKR {grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </span>
        </button>

        <div className="flex items-center justify-between px-1 text-xs">
          <button
            type="button"
            onClick={onBack}
            className="text-slate-600 hover:text-slate-900 font-semibold py-1.5 px-2 hover:bg-slate-100 rounded-lg transition border-0 bg-transparent cursor-pointer flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Payment</span>
          </button>

          <button
            type="button"
            onClick={onBackToCart}
            className="text-slate-500 hover:text-slate-800 font-medium py-1.5 px-2 hover:bg-slate-100 rounded-lg transition border-0 bg-transparent cursor-pointer flex items-center gap-1"
          >
            <span>Back to Cart</span>
          </button>

          <button
            type="button"
            onClick={onContinueShopping}
            className="text-slate-500 hover:text-slate-800 font-medium py-1.5 px-2 hover:bg-slate-100 rounded-lg transition border-0 bg-transparent cursor-pointer flex items-center gap-1"
          >
            <span>Continue Shopping</span>
          </button>
        </div>

        <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400 font-medium pt-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>{isShippingEnabled ? '256-Bit SSL Encrypted & Verified Order' : '256-Bit SSL Encrypted & Verified Reservation'}</span>
        </div>
      </div>
    </div>
  );
}
