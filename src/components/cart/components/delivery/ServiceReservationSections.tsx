import React from 'react';
import { CalendarCheck, MapPin, Calendar, Clock, Users, FileText } from 'lucide-react';
import { DeliveryValidationErrors } from '../../useCartState';
import { DeliveryProfileSummary } from './DeliveryProfileSummary';
import { DeliveryFormFields } from './DeliveryFormFields';

interface ServiceReservationSectionsProps {
  serviceLabels: any;
  fulfillmentType: 'delivery' | 'pickup';
  setFulfillmentType: (val: 'delivery' | 'pickup') => void;
  reservationVenueLocation: string;
  setReservationVenueLocation?: (val: string) => void;
  setCustAddress: (val: string) => void;
  storeAddress?: string;
  todayIso: string;
  reservationDate: string;
  setReservationDate?: (val: string) => void;
  reservationTimeSlot: string;
  setReservationTimeSlot?: (val: string) => void;
  reservationPartyOrScope: string;
  setReservationPartyOrScope?: (val: string) => void;
  orderNotes: string;
  setOrderNotes?: (val: string) => void;
  isLocked: boolean;
  setIsLocked: (val: boolean) => void;
  onValidate?: () => boolean;
  hasExistingProfile: boolean;
  displayName: string;
  custFirstName: string;
  custSurname: string;
  custName: string;
  onFirstNameChange: (val: string) => void;
  onSurnameChange: (val: string) => void;
  custPhone: string;
  setCustPhone: (val: string) => void;
  custEmail: string;
  setCustEmail: (val: string) => void;
  addrHomeNo: string;
  onHomeNoChange: (val: string) => void;
  addrStreet: string;
  onStreetChange: (val: string) => void;
  addrLine1: string;
  onLine1Change: (val: string) => void;
  addrLine2: string;
  onLine2Change: (val: string) => void;
  postalCode: string;
  onPostalCodeChange: (val: string) => void;
  custAddress: string;
  validationErrors: DeliveryValidationErrors;
  isPhoneLocked: boolean;
}

export const ServiceReservationSections: React.FC<ServiceReservationSectionsProps> = ({
  serviceLabels,
  fulfillmentType,
  setFulfillmentType,
  reservationVenueLocation,
  setReservationVenueLocation,
  setCustAddress,
  storeAddress,
  todayIso,
  reservationDate,
  setReservationDate,
  reservationTimeSlot,
  setReservationTimeSlot,
  reservationPartyOrScope,
  setReservationPartyOrScope,
  orderNotes,
  setOrderNotes,
  isLocked,
  setIsLocked,
  onValidate,
  hasExistingProfile,
  displayName,
  custFirstName,
  custSurname,
  custName,
  onFirstNameChange,
  onSurnameChange,
  custPhone,
  setCustPhone,
  custEmail,
  setCustEmail,
  addrHomeNo,
  onHomeNoChange,
  addrStreet,
  onStreetChange,
  addrLine1,
  onLine1Change,
  addrLine2,
  onLine2Change,
  postalCode,
  onPostalCodeChange,
  custAddress,
  validationErrors,
  isPhoneLocked
}) => {
  const isPrimaryServiceSelected = fulfillmentType === serviceLabels.primaryFulfillmentValue;
  const isSecondaryServiceSelected = fulfillmentType === serviceLabels.secondaryFulfillmentValue;
  const isOffsiteOrClientSelected = fulfillmentType === 'delivery';

  return (
    <div className="space-y-4">
      {/* SECTION A: RESERVATION FORMAT & VENUE SELECTION */}
      <section aria-labelledby="section-reservation-venue" className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="border-b border-slate-100 pb-2.5">
          <h4 id="section-reservation-venue" className="text-xs font-black text-slate-900 tracking-tight">
            {serviceLabels.venueSectionTitle}
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
            {serviceLabels.venueSectionSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setFulfillmentType(serviceLabels.primaryFulfillmentValue)}
            className={`flex flex-col items-start text-left gap-1 p-3 rounded-xl text-xs font-bold border cursor-pointer transition ${
              isPrimaryServiceSelected
                ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-1.5">
              {serviceLabels.primaryFulfillmentValue === 'pickup' ? (
                <CalendarCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
              )}
              <span>{serviceLabels.primaryOptionLabel}</span>
            </span>
            <span className="text-[10px] font-normal text-slate-500 leading-snug">
              {serviceLabels.primaryOptionDesc}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFulfillmentType(serviceLabels.secondaryFulfillmentValue)}
            className={`flex flex-col items-start text-left gap-1 p-3 rounded-xl text-xs font-bold border cursor-pointer transition ${
              isSecondaryServiceSelected
                ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-1.5">
              {serviceLabels.secondaryFulfillmentValue === 'pickup' ? (
                <CalendarCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
              )}
              <span>{serviceLabels.secondaryOptionLabel}</span>
            </span>
            <span className="text-[10px] font-normal text-slate-500 leading-snug">
              {serviceLabels.secondaryOptionDesc}
            </span>
          </button>
        </div>

        {isOffsiteOrClientSelected ? (
          <div className="pt-1">
            <label htmlFor="reservation-venue-location" className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>{serviceLabels.venueAddressLabel}</span>
            </label>
            <input
              id="reservation-venue-location"
              type="text"
              value={reservationVenueLocation}
              onChange={(e) => {
                setReservationVenueLocation?.(e.target.value);
                setCustAddress(e.target.value);
              }}
              placeholder={serviceLabels.venueAddressPlaceholder}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        ) : (
          storeAddress && (
            <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-800">Venue Address:</strong> {storeAddress}
              </span>
            </div>
          )
        )}

        <div className="flex items-center justify-between text-[11px] text-emerald-800 bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3 py-2 font-medium">
          <span>Courier Shipping Not Applicable</span>
          <span className="font-mono font-bold">Booking Fee: FREE</span>
        </div>
      </section>

      {/* SECTION B: PREFERRED SCHEDULE & SESSION DETAILS */}
      <section aria-labelledby="section-reservation-schedule" className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="border-b border-slate-100 pb-2.5">
          <h4 id="section-reservation-schedule" className="text-xs font-black text-slate-900 tracking-tight">
            {serviceLabels.scheduleSectionTitle}
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
            {serviceLabels.scheduleSectionSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="reservation-preferred-date" className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Preferred Date (Optional)</span>
            </label>
            <input
              id="reservation-preferred-date"
              type="date"
              min={todayIso}
              value={reservationDate}
              onChange={(e) => setReservationDate?.(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="reservation-time-slot" className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Preferred Time Window</span>
            </label>
            <select
              id="reservation-time-slot"
              value={reservationTimeSlot}
              onChange={(e) => setReservationTimeSlot?.(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="Flexible / Any Time">Flexible / Any Time</option>
              <option value="Morning (09:00 – 12:00)">Morning (09:00 – 12:00)</option>
              <option value="Afternoon (12:00 – 16:00)">Afternoon (12:00 – 16:00)</option>
              <option value="Evening (16:00 – 19:00)">Evening (16:00 – 19:00)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="reservation-party-scope" className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>{serviceLabels.partyOrScopeLabel} (Optional)</span>
          </label>
          <input
            id="reservation-party-scope"
            type="text"
            value={reservationPartyOrScope}
            onChange={(e) => setReservationPartyOrScope?.(e.target.value)}
            placeholder={serviceLabels.partyOrScopePlaceholder}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label htmlFor="reservation-notes-step1" className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <FileText className="w-3.5 h-3.5 text-slate-400" />
            <span>Reservation Requests / Instructions (Optional)</span>
          </label>
          <textarea
            id="reservation-notes-step1"
            value={orderNotes}
            onChange={(e) => setOrderNotes?.(e.target.value)}
            placeholder={serviceLabels.notesPlaceholder}
            rows={2}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
      </section>

      {/* SECTION C: PRIMARY CLIENT / GUEST CONTACT INFORMATION */}
      <section aria-labelledby="section-reservation-contact" className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="border-b border-slate-100 pb-2.5">
          <h4 id="section-reservation-contact" className="text-xs font-black text-slate-900 tracking-tight">
            {serviceLabels.contactSectionTitle}
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
            {serviceLabels.contactSectionSubtitle}
          </p>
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
            isShippingEnabled={false}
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
            onFirstNameChange={onFirstNameChange}
            onSurnameChange={onSurnameChange}
            custPhone={custPhone}
            setCustPhone={setCustPhone}
            custEmail={custEmail}
            setCustEmail={setCustEmail}
            fulfillmentType={fulfillmentType}
            addrHomeNo={addrHomeNo}
            onHomeNoChange={onHomeNoChange}
            addrStreet={addrStreet}
            onStreetChange={onStreetChange}
            addrLine1={addrLine1}
            onLine1Change={onLine1Change}
            addrLine2={addrLine2}
            onLine2Change={onLine2Change}
            postalCode={postalCode}
            onPostalCodeChange={onPostalCodeChange}
            validationErrors={validationErrors}
            isPhoneLocked={isPhoneLocked}
            isShippingEnabled={false}
          />
        )}
      </section>
    </div>
  );
};
