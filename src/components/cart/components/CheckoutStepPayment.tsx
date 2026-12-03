import React, { useState } from 'react';
import { CreditCard, DollarSign, Building, ArrowRight, ArrowLeft, Lock, AlertCircle, Receipt } from 'lucide-react';
import { UpgradeModal } from '../../common/UpgradeModal';
import { StoreDatabase, BankSlipDetails } from '../../../types';
import { BankSlipPaymentSection } from './BankSlipPaymentSection';
import { BillingDetailsSection } from './BillingDetailsSection';
import { UploadedSlipMeta } from '../BankSlipUploader';
import { getFulfillmentLabels } from '../../../utils/industry/storefrontModeHelper';

interface CheckoutStepPaymentProps {
  db: StoreDatabase;
  grandTotal: number;
  payMethod: 'cod' | 'card' | 'bank_transfer';
  setPayMethod: (val: 'cod' | 'card' | 'bank_transfer') => void;
  onNext: () => void;
  onBack: () => void;
  onBackToCart: () => void;
  onContinueShopping: () => void;
  bankSlipUrl?: string;
  onBankSlipUploaded?: (url: string, meta?: UploadedSlipMeta) => void;
  bankSlipTiming: 'now' | 'later';
  setBankSlipTiming: (val: 'now' | 'later') => void;
  bankSlipDetails?: BankSlipDetails;
  setBankSlipDetails?: (details: BankSlipDetails) => void;
  referenceNo: string;
  isOnlineIpgUnlocked?: boolean;
  isAdminMode?: boolean;
  billingSameAsShipping?: boolean;
  setBillingSameAsShipping?: (val: boolean) => void;
  billingName?: string;
  setBillingName?: (val: string) => void;
  billingAddress?: string;
  setBillingAddress?: (val: string) => void;
  shippingAddressSummary?: string;
  isShippingEnabled?: boolean;
  industryId?: string;
  clientDisplayName?: string;
  clientPhone?: string;
  clientEmail?: string;
}

export function CheckoutStepPayment({
  db,
  grandTotal,
  payMethod,
  setPayMethod,
  onNext,
  onBack,
  onBackToCart,
  onContinueShopping,
  bankSlipUrl,
  onBankSlipUploaded,
  bankSlipTiming,
  setBankSlipTiming,
  bankSlipDetails,
  setBankSlipDetails,
  referenceNo,
  isOnlineIpgUnlocked = false,
  isAdminMode = false,
  billingSameAsShipping = true,
  setBillingSameAsShipping,
  billingName = '',
  setBillingName,
  billingAddress = '',
  setBillingAddress,
  shippingAddressSummary,
  isShippingEnabled = true,
  industryId,
  clientDisplayName = '',
  clientPhone = '',
  clientEmail = ''
}: CheckoutStepPaymentProps) {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [slipValidationError, setSlipValidationError] = useState('');
  const [billingError, setBillingError] = useState('');

  const serviceLabels = getFulfillmentLabels(industryId, isShippingEnabled);
  const paymentConfig = (db.config as any)?.paymentConfig || {};
  const isCodEnabled = paymentConfig.acceptCod !== undefined ? Boolean(paymentConfig.acceptCod) : (db.config?.enableCod !== false);
  const isBankTransferEnabled = paymentConfig.acceptBankTransfer !== undefined ? Boolean(paymentConfig.acceptBankTransfer) : true;
  const isCardConfigured = Boolean(paymentConfig.acceptCard);

  React.useEffect(() => {
    if (payMethod === 'cod' && !isCodEnabled) {
      if (isBankTransferEnabled) setPayMethod('bank_transfer');
      else if (isCardConfigured && isOnlineIpgUnlocked) setPayMethod('card');
    } else if (payMethod === 'bank_transfer' && !isBankTransferEnabled) {
      if (isCodEnabled) setPayMethod('cod');
      else if (isCardConfigured && isOnlineIpgUnlocked) setPayMethod('card');
    }
  }, [payMethod, isCodEnabled, isBankTransferEnabled, isCardConfigured, isOnlineIpgUnlocked, setPayMethod]);

  const handleCardSelect = () => {
    if (!isOnlineIpgUnlocked) {
      if (isAdminMode) {
        setShowUpgradeModal(true);
      }
    } else {
      setPayMethod('card');
      setSlipValidationError('');
    }
  };

  const handleProceed = () => {
    setSlipValidationError('');
    setBillingError('');

    if (payMethod === 'bank_transfer' && bankSlipTiming === 'now') {
      if (!bankSlipUrl) {
        setSlipValidationError('Bank deposit slip receipt image/PDF is required to proceed. Please attach your payment receipt or select "Will update bank slip later".');
        return;
      }
    }

    if (!billingSameAsShipping) {
      if (!billingName.trim()) {
        setBillingError('Billing full name / organization is required before proceeding.');
        return;
      }
      if (!billingAddress.trim()) {
        setBillingError(isShippingEnabled ? 'Billing address is required before proceeding.' : 'Billing address or invoice email is required before proceeding.');
        return;
      }
    }

    onNext();
  };

  const clientBillingSummary = [
    clientDisplayName || 'Primary Client',
    clientPhone,
    clientEmail
  ].filter(Boolean).join(' · ');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-slate-800">3. Payment & Billing Details</h3>
        <span className="text-[11px] font-semibold text-slate-400">Step 2 of 3</span>
      </div>

      {/* Payable Summary Strip */}
      <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <p className="text-[11px] font-bold text-slate-700">
              {isShippingEnabled ? 'Order Total Payable' : 'Reservation Total Payable'}
            </p>
            <p className="text-[10px] text-slate-500">Ref: <span className="font-mono">{referenceNo}</span></p>
          </div>
        </div>
        <span className="text-sm font-black font-mono tabular-nums text-emerald-800">
          LKR {grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </span>
      </div>

      {/* SECTION A: SETTLEMENT & PAYMENT METHOD */}
      <section aria-labelledby="section-payment-methods" className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="border-b border-slate-100 pb-2.5">
          <h4 id="section-payment-methods" className="text-xs font-black text-slate-900 tracking-tight">
            {serviceLabels.paymentMethodSectionTitle}
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
            {serviceLabels.paymentMethodSectionSubtitle}
          </p>
        </div>

        <div className="space-y-2.5">
          {/* COD / Pay at Venue */}
          {isCodEnabled && (
            <label className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
              payMethod === 'cod' ? 'bg-emerald-50 border-emerald-500 text-emerald-950' : 'bg-slate-50/50 border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}>
              <input
                type="radio"
                name="payment"
                value="cod"
                checked={payMethod === 'cod'}
                onChange={() => {
                  setPayMethod('cod');
                  setSlipValidationError('');
                }}
                className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
              />
              <DollarSign className="w-4.5 h-4.5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs font-bold">
                  {serviceLabels.payAtVenueLabel}
                </p>
                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                  {serviceLabels.payAtVenueDesc}
                </p>
              </div>
            </label>
          )}

          {/* Direct Bank Transfer */}
          {isBankTransferEnabled && (
            <label className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
              payMethod === 'bank_transfer' ? 'bg-emerald-50 border-emerald-500 text-emerald-950' : 'bg-slate-50/50 border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}>
              <input
                type="radio"
                name="payment"
                value="bank_transfer"
                checked={payMethod === 'bank_transfer'}
                onChange={() => {
                  setPayMethod('bank_transfer');
                  setSlipValidationError('');
                }}
                className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
              />
              <Building className="w-4.5 h-4.5 text-purple-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs font-bold">
                  {serviceLabels.bankTransferTitle}
                </p>
                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                  {serviceLabels.bankTransferDesc}
                </p>
              </div>
            </label>
          )}

          {!isCodEnabled && !isBankTransferEnabled && !(isCardConfigured && isOnlineIpgUnlocked) && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
              No storefront payment methods are currently enabled. Please contact the store administrator.
            </div>
          )}

          {isBankTransferEnabled && payMethod === 'bank_transfer' && (
            <BankSlipPaymentSection
              db={db}
              grandTotal={grandTotal}
              bankSlipUrl={bankSlipUrl}
              onBankSlipUploaded={(url, meta) => {
                if (onBankSlipUploaded) onBankSlipUploaded(url, meta);
                if (url) setSlipValidationError('');
              }}
              bankSlipTiming={bankSlipTiming}
              setBankSlipTiming={(timing) => {
                setBankSlipTiming(timing);
                setSlipValidationError('');
              }}
              bankSlipDetails={bankSlipDetails}
              setBankSlipDetails={setBankSlipDetails}
              referenceNo={referenceNo}
              isShippingEnabled={isShippingEnabled}
              industryId={industryId}
            />
          )}

          {slipValidationError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold">{slipValidationError}</span>
            </div>
          )}

          {isAdminMode && (
            <div
              onClick={handleCardSelect}
              className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                !isOnlineIpgUnlocked
                  ? 'bg-slate-50 border-slate-200 text-slate-600 opacity-90'
                  : payMethod === 'card'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <input
                type="radio"
                name="payment"
                value="card"
                disabled={!isOnlineIpgUnlocked}
                checked={payMethod === 'card'}
                onChange={handleCardSelect}
                className="text-emerald-600 focus:ring-emerald-500"
              />
              <CreditCard className="w-5 h-5 text-sky-600 shrink-0" />
              <div className="flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold">Online Card Gateway (PayHere / WEBXPAY)</p>
                  <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-1.5 py-0.5 rounded">
                    Admin Preview Only
                  </span>
                  {!isOnlineIpgUnlocked && (
                    <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                      <Lock className="w-3 h-3" /> Upgrade
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500">
                  {!isOnlineIpgUnlocked
                    ? 'Gateway configuration reserved for upgraded subscription tier. Hidden from public users.'
                    : 'Secure online gateway checkout enabled.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <BillingDetailsSection
        serviceLabels={serviceLabels}
        isShippingEnabled={isShippingEnabled}
        billingSameAsShipping={billingSameAsShipping}
        setBillingSameAsShipping={setBillingSameAsShipping}
        billingName={billingName}
        setBillingName={setBillingName}
        billingAddress={billingAddress}
        setBillingAddress={setBillingAddress}
        shippingAddressSummary={shippingAddressSummary}
        clientBillingSummary={clientBillingSummary}
        billingError={billingError}
      />

      {/* PERSISTENT STEP NAVIGATION & CONTROLS */}
      <div className="pt-1 space-y-2">
        <button
          type="button"
          onClick={handleProceed}
          className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition border-0 cursor-pointer flex items-center justify-center gap-2 shadow-sm"
        >
          <span>{serviceLabels.reviewCtaLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="flex items-center justify-between pt-1 text-xs">
          <button
            type="button"
            onClick={onBack}
            className="text-slate-600 hover:text-slate-900 font-semibold py-1.5 px-2 hover:bg-slate-100 rounded-lg transition border-0 bg-transparent cursor-pointer flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{serviceLabels.backToStep1Label}</span>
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
      </div>

      {isAdminMode && (
        <UpgradeModal
          isOpen={showUpgradeModal}
          onClose={() => setShowUpgradeModal(false)}
          featureName="Online Payment Gateways (IPGs)"
          description="PayHere, WEBXPAY, Genie, and Koko BNPL integrations require a Pro subscription tier plan."
        />
      )}
    </div>
  );
}
