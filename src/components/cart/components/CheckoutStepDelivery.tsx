import React, { useState } from 'react';
import { Truck, Store, ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';
import { DeliveryValidationErrors } from '../useCartState';
import { DeliveryProfileSummary } from './delivery/DeliveryProfileSummary';
import { DeliveryFormFields } from './delivery/DeliveryFormFields';
import { DeliverySpeedSelector } from './delivery/DeliverySpeedSelector';
import { ServiceReservationSections } from './delivery/ServiceReservationSections';
import { getFulfillmentLabels } from '../../../utils/industry/storefrontModeHelper';

interface CheckoutStepDeliveryProps {
  custName: string;
  setCustName: (val: string) => void;
  custFirstName?: string;
  setCustFirstName?: (val: string) => void;
  custSurname?: string;
  setCustSurname?: (val: string) => void;
  custEmail: string;
  setCustEmail: (val: string) => void;
  custPhone: string;
  setCustPhone: (val: string) => void;
  custAddress: string;
  setCustAddress: (val: string) => void;
  addrHomeNo?: string;
  setAddrHomeNo?: (val: string) => void;
  addrStreet?: string;
  setAddrStreet?: (val: string) => void;
  addrLine1?: string;
  setAddrLine1?: (val: string) => void;
  addrLine2?: string;
  setAddrLine2?: (val: string) => void;
  postalCode?: string;
  setPostalCode?: (val: string) => void;
  fulfillmentType: 'delivery' | 'pickup';
  setFulfillmentType: (val: 'delivery' | 'pickup') => void;
  deliverySpeed?: 'standard' | 'express';
  setDeliverySpeed?: (val: 'standard' | 'express') => void;
  onNext: () => void;
  onBackToCart: () => void;
  onContinueShopping: () => void;
  validationErrors?: DeliveryValidationErrors;
  onValidate?: () => boolean;
  loggedCustomer?: any;
  isShippingEnabled?: boolean;
  industryId?: string;
  storeAddress?: string;
  reservationDate?: string;
  setReservationDate?: (val: string) => void;
  reservationTimeSlot?: string;
  setReservationTimeSlot?: (val: string) => void;
  reservationPartyOrScope?: string;
  setReservationPartyOrScope?: (val: string) => void;
  reservationVenueLocation?: string;
  setReservationVenueLocation?: (val: string) => void;
  orderNotes?: string;
  setOrderNotes?: (val: string) => void;
}

export function CheckoutStepDelivery({
  custName,
  setCustName,
  custFirstName = '',
  setCustFirstName,
  custSurname = '',
  setCustSurname,
  custEmail,
  setCustEmail,
  custPhone,
  setCustPhone,
  custAddress,
  setCustAddress,
  addrHomeNo = '',
  setAddrHomeNo,
  addrStreet = '',
  setAddrStreet,
  addrLine1 = '',
  setAddrLine1,
  addrLine2 = '',
  setAddrLine2,
  postalCode = '',
  setPostalCode,
  fulfillmentType,
  setFulfillmentType,
  deliverySpeed = 'standard',
  setDeliverySpeed,
  onNext,
  onBackToCart,
  onContinueShopping,
  validationErrors = {},
  onValidate,
  loggedCustomer,
  isShippingEnabled = true,
  industryId,
  storeAddress,
  reservationDate = '',
  setReservationDate,
  reservationTimeSlot = 'Flexible / Any Time',
  setReservationTimeSlot,
  reservationPartyOrScope = '',
  setReservationPartyOrScope,
  reservationVenueLocation = '',
  setReservationVenueLocation,
  orderNotes = '',
  setOrderNotes
}: CheckoutStepDeliveryProps) {
  const serviceLabels = getFulfillmentLabels(industryId, isShippingEnabled);
  const isPhoneLocked = Boolean(
    loggedCustomer?.phone &&
    loggedCustomer.mobileLocked !== false &&
    loggedCustomer.mobileChangeStatus !== 'approved'
  );

  const hasExistingProfile = Boolean(
    loggedCustomer ||
    (custPhone && (custFirstName || custSurname || custName))
  );

  const [isLocked, setIsLocked] = useState<boolean>(() => hasExistingProfile);

  const handleFirstNameChange = (val: string) => {
    setCustFirstName?.(val);
    const sn = custSurname || custName.split(' ').slice(1).join(' ');
    setCustName(`${val} ${sn}`.trim());
  };

  const handleSurnameChange = (val: string) => {
    setCustSurname?.(val);
    const fn = custFirstName || custName.split(' ')[0] || '';
    setCustName(`${fn} ${val}`.trim());
  };

  const syncFullAddress = (h: string, s: string, l1: string, l2: string, pc: string) => {
    const parts = [h, s, l1, l2, pc ? `Postal Code: ${pc}` : ''].filter(Boolean);
    setCustAddress(parts.join(', '));
  };

  const handleHomeNoChange = (val: string) => {
    setAddrHomeNo?.(val);
    syncFullAddress(val, addrStreet, addrLine1, addrLine2, postalCode);
  };

  const handleStreetChange = (val: string) => {
    setAddrStreet?.(val);
    syncFullAddress(addrHomeNo, val, addrLine1, addrLine2, postalCode);
  };

  const handleLine1Change = (val: string) => {
    setAddrLine1?.(val);
    syncFullAddress(addrHomeNo, addrStreet, val, addrLine2, postalCode);
  };

  const handleLine2Change = (val: string) => {
    setAddrLine2?.(val);
    syncFullAddress(addrHomeNo, addrStreet, addrLine1, val, postalCode);
  };

  const handlePostalCodeChange = (val: string) => {
    setPostalCode?.(val);
    syncFullAddress(addrHomeNo, addrStreet, addrLine1, addrLine2, val);
  };

  const handleProceed = () => {
    if (onValidate) {
      const isValid = onValidate();
      if (!isValid) {
        setIsLocked(false);
        return;
      }
    }
    onNext();
  };

  const displayName = [custFirstName, custSurname].filter(Boolean).join(' ') || custName;
  const todayIso = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-slate-800">
          {serviceLabels.stepperLabel}
        </h3>
        <span className="text-[11px] font-semibold text-slate-400">Step 1 of 3</span>
      </div>

      {isShippingEnabled ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFulfillmentType('delivery')}
              className={`flex items-center justify-center gap-2 p-3 rounded-2xl text-xs font-bold border cursor-pointer transition ${
                fulfillmentType === 'delivery'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-2xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Truck className="w-4 h-4" /> Home Delivery
            </button>
            <button
              type="button"
              onClick={() => setFulfillmentType('pickup')}
              className={`flex items-center justify-center gap-2 p-3 rounded-2xl text-xs font-bold border cursor-pointer transition ${
                fulfillmentType === 'pickup'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-2xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Store className="w-4 h-4" /> Store Pickup (Free)
            </button>
          </div>

          {isLocked ? (
            <DeliveryProfileSummary
              displayName={displayName}
              custPhone={custPhone}
              custEmail={custEmail}
              fulfillmentType={fulfillmentType}
              addrHomeNo={addrHomeNo}
              addrStreet={addrStreet}
              addrLine1={addrLine1}
              addrLine2={addrLine2}
              custAddress={custAddress}
              postalCode={postalCode}
              onEdit={() => setIsLocked(false)}
              isShippingEnabled={true}
            />
          ) : (
            <DeliveryFormFields
              hasExistingProfile={hasExistingProfile}
              onLock={() => {
                if (onValidate && !onValidate()) return;
                setIsLocked(true);
              }}
              custFirstName={custFirstName}
              custSurname={custSurname}
              custName={custName}
              onFirstNameChange={handleFirstNameChange}
              onSurnameChange={handleSurnameChange}
              custPhone={custPhone}
              setCustPhone={setCustPhone}
              custEmail={custEmail}
              setCustEmail={setCustEmail}
              fulfillmentType={fulfillmentType}
              addrHomeNo={addrHomeNo}
              onHomeNoChange={handleHomeNoChange}
              addrStreet={addrStreet}
              onStreetChange={handleStreetChange}
              addrLine1={addrLine1}
              onLine1Change={handleLine1Change}
              addrLine2={addrLine2}
              onLine2Change={handleLine2Change}
              postalCode={postalCode}
              onPostalCodeChange={handlePostalCodeChange}
              validationErrors={validationErrors}
              isPhoneLocked={isPhoneLocked}
              isShippingEnabled={true}
            />
          )}

          {fulfillmentType === 'delivery' && (
            <DeliverySpeedSelector
              deliverySpeed={deliverySpeed}
              setDeliverySpeed={setDeliverySpeed}
            />
          )}
        </>
      ) : (
        <ServiceReservationSections
          serviceLabels={serviceLabels}
          fulfillmentType={fulfillmentType}
          setFulfillmentType={setFulfillmentType}
          reservationVenueLocation={reservationVenueLocation}
          setReservationVenueLocation={setReservationVenueLocation}
          setCustAddress={setCustAddress}
          storeAddress={storeAddress}
          todayIso={todayIso}
          reservationDate={reservationDate}
          setReservationDate={setReservationDate}
          reservationTimeSlot={reservationTimeSlot}
          setReservationTimeSlot={setReservationTimeSlot}
          reservationPartyOrScope={reservationPartyOrScope}
          setReservationPartyOrScope={setReservationPartyOrScope}
          orderNotes={orderNotes}
          setOrderNotes={setOrderNotes}
          isLocked={isLocked}
          setIsLocked={setIsLocked}
          onValidate={onValidate}
          hasExistingProfile={hasExistingProfile}
          displayName={displayName}
          custFirstName={custFirstName}
          custSurname={custSurname}
          custName={custName}
          onFirstNameChange={handleFirstNameChange}
          onSurnameChange={handleSurnameChange}
          custPhone={custPhone}
          setCustPhone={setCustPhone}
          custEmail={custEmail}
          setCustEmail={setCustEmail}
          addrHomeNo={addrHomeNo}
          onHomeNoChange={handleHomeNoChange}
          addrStreet={addrStreet}
          onStreetChange={handleStreetChange}
          addrLine1={addrLine1}
          onLine1Change={handleLine1Change}
          addrLine2={addrLine2}
          onLine2Change={handleLine2Change}
          postalCode={postalCode}
          onPostalCodeChange={handlePostalCodeChange}
          custAddress={custAddress}
          validationErrors={validationErrors}
          isPhoneLocked={isPhoneLocked}
        />
      )}

      {validationErrors.general && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="font-semibold">{validationErrors.general}</span>
        </div>
      )}

      <div className="pt-2 space-y-2">
        <button
          type="button"
          onClick={handleProceed}
          className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition border-0 cursor-pointer flex items-center justify-center gap-2 shadow-sm"
        >
          <span>{serviceLabels.continueToPaymentLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="flex items-center justify-between pt-1 text-xs">
          <button
            type="button"
            onClick={onBackToCart}
            className="text-slate-600 hover:text-slate-900 font-semibold py-1.5 px-2 hover:bg-slate-100 rounded-lg transition border-0 bg-transparent cursor-pointer flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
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
    </div>
  );
}
