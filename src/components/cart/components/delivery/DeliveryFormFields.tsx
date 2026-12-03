import React from 'react';
import { User, Phone, Mail, MapPin, AlertCircle, Edit3, Lock } from 'lucide-react';
import { DeliveryValidationErrors } from '../../useCartState';

interface DeliveryFormFieldsProps {
  hasExistingProfile: boolean;
  onLock?: () => void;
  custFirstName: string;
  custSurname: string;
  custName: string;
  onFirstNameChange: (val: string) => void;
  onSurnameChange: (val: string) => void;
  custPhone: string;
  setCustPhone: (val: string) => void;
  custEmail: string;
  setCustEmail: (val: string) => void;
  fulfillmentType: 'delivery' | 'pickup';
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
  validationErrors?: DeliveryValidationErrors;
  isPhoneLocked?: boolean;
  isShippingEnabled?: boolean;
}

export const DeliveryFormFields: React.FC<DeliveryFormFieldsProps> = ({
  hasExistingProfile,
  onLock,
  custFirstName,
  custSurname,
  custName,
  onFirstNameChange,
  onSurnameChange,
  custPhone,
  setCustPhone,
  custEmail,
  setCustEmail,
  fulfillmentType,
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
  validationErrors = {},
  isPhoneLocked = false,
  isShippingEnabled = true,
}) => {
  return (
    <div className="space-y-3.5">
      {hasExistingProfile && (
        <div className="flex items-center justify-between pb-1">
          <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
            <Edit3 className="w-3 h-3" />
            <span>{isShippingEnabled ? 'Editing Shipping Details' : 'Editing Contact Details'}</span>
          </span>
          {onLock && (
            <button
              type="button"
              onClick={onLock}
              className="text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1 rounded-xl border border-slate-300 transition flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3 h-3 text-slate-600" />
              <span>Lock Details</span>
            </button>
          )}
        </div>
      )}

      {/* Divided Customer Name: First Name & Surname */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="delivery-cust-firstname" className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span>First Name *</span>
          </label>
          <input
            id="delivery-cust-firstname"
            type="text"
            value={custFirstName || custName.split(' ')[0] || ''}
            onChange={(e) => onFirstNameChange(e.target.value)}
            placeholder="e.g. Kasun"
            aria-required="true"
            aria-invalid={Boolean(validationErrors.firstName)}
            aria-describedby={validationErrors.firstName ? "err-delivery-firstname" : undefined}
            className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 ${
              validationErrors.firstName ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 focus:ring-emerald-500'
            }`}
            required
          />
          {validationErrors.firstName && (
            <p id="err-delivery-firstname" role="alert" className="text-[11px] text-rose-500 font-medium mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>{validationErrors.firstName}</span>
            </p>
          )}
        </div>

        <div>
          <label htmlFor="delivery-cust-surname" className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span>Surname *</span>
          </label>
          <input
            id="delivery-cust-surname"
            type="text"
            value={custSurname || custName.split(' ').slice(1).join(' ') || ''}
            onChange={(e) => onSurnameChange(e.target.value)}
            placeholder="e.g. Perera"
            aria-required="true"
            aria-invalid={Boolean(validationErrors.surname)}
            aria-describedby={validationErrors.surname ? "err-delivery-surname" : undefined}
            className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 ${
              validationErrors.surname ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 focus:ring-emerald-500'
            }`}
            required
          />
          {validationErrors.surname && (
            <p id="err-delivery-surname" role="alert" className="text-[11px] text-rose-500 font-medium mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>{validationErrors.surname}</span>
            </p>
          )}
        </div>
      </div>

      {/* Contact Information */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="delivery-cust-phone" className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
            <Phone className="w-3.5 h-3.5 text-slate-400" />
            <span>Phone Number *</span>
            {isPhoneLocked && (
              <span className="ml-auto inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                <Lock className="w-2.5 h-2.5" /> Locked
              </span>
            )}
          </label>
          <input
            id="delivery-cust-phone"
            type="tel"
            value={custPhone}
            readOnly={isPhoneLocked}
            onChange={(e) => {
              if (!isPhoneLocked) setCustPhone(e.target.value);
            }}
            placeholder="e.g. 0771234567"
            aria-required="true"
            aria-invalid={Boolean(validationErrors.phone)}
            aria-describedby={validationErrors.phone ? "err-delivery-phone" : "delivery-phone-help"}
            className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 ${
              isPhoneLocked
                ? 'bg-slate-100 text-slate-600 cursor-not-allowed border-slate-200'
                : validationErrors.phone
                  ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/20'
                  : 'bg-slate-50 border-slate-200 focus:ring-emerald-500'
            }`}
            required
          />
          {validationErrors.phone ? (
            <p id="err-delivery-phone" role="alert" className="text-[11px] text-rose-500 font-medium mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>{validationErrors.phone}</span>
            </p>
          ) : (
            <p id="delivery-phone-help" className="text-[10px] text-slate-400 mt-1">
              {isPhoneLocked
                ? 'Bound to your account. Request an admin-approved change inside Customer Dashboard.'
                : isShippingEnabled
                  ? 'Used for courier dispatch & order SMS confirmation'
                  : 'Used for reservation & appointment SMS confirmation'}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="delivery-cust-email" className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
            <Mail className="w-3.5 h-3.5 text-slate-400" />
            <span>Email Address (Optional)</span>
          </label>
          <input
            id="delivery-cust-email"
            type="email"
            value={custEmail}
            onChange={(e) => setCustEmail(e.target.value)}
            placeholder="e.g. kasun@example.com"
            aria-invalid={Boolean(validationErrors.email)}
            aria-describedby={validationErrors.email ? "err-delivery-email" : "delivery-email-help"}
            className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 ${
              validationErrors.email ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 focus:ring-emerald-500'
            }`}
          />
          {validationErrors.email ? (
            <p id="err-delivery-email" role="alert" className="text-[11px] text-rose-500 font-medium mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>{validationErrors.email}</span>
            </p>
          ) : (
            <p id="delivery-email-help" className="text-[10px] text-slate-400 mt-1">Receive PDF order invoice directly</p>
          )}
        </div>
      </div>

      {/* Granular Delivery Address */}
      {isShippingEnabled && fulfillmentType === 'delivery' && (
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>Delivery Address (Sri Lanka) *</span>
            </label>
            <span className="text-[10px] text-slate-400">Islandwide Courier Dispatch</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="delivery-addr-homeno" className="block text-[11px] font-semibold text-slate-600 mb-1">
                Home No / Apartment No *
              </label>
              <input
                id="delivery-addr-homeno"
                type="text"
                value={addrHomeNo}
                onChange={(e) => onHomeNoChange(e.target.value)}
                placeholder="e.g. No. 45/A or Apt 3B"
                aria-required="true"
                aria-invalid={Boolean(validationErrors.addrHomeNo)}
                aria-describedby={validationErrors.addrHomeNo ? "err-delivery-homeno" : undefined}
                className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 ${
                  validationErrors.addrHomeNo ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 focus:ring-emerald-500'
                }`}
                required
              />
              {validationErrors.addrHomeNo && (
                <p id="err-delivery-homeno" role="alert" className="text-[11px] text-rose-500 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{validationErrors.addrHomeNo}</span>
                </p>
              )}
            </div>

            <div>
              <label htmlFor="delivery-addr-street" className="block text-[11px] font-semibold text-slate-600 mb-1">
                Street / Apartment Name *
              </label>
              <input
                id="delivery-addr-street"
                type="text"
                value={addrStreet}
                onChange={(e) => onStreetChange(e.target.value)}
                placeholder="e.g. Temple Road"
                aria-required="true"
                aria-invalid={Boolean(validationErrors.addrStreet)}
                aria-describedby={validationErrors.addrStreet ? "err-delivery-street" : undefined}
                className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 ${
                  validationErrors.addrStreet ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 focus:ring-emerald-500'
                }`}
                required
              />
              {validationErrors.addrStreet && (
                <p id="err-delivery-street" role="alert" className="text-[11px] text-rose-500 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{validationErrors.addrStreet}</span>
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="delivery-addr-line1" className="block text-[11px] font-semibold text-slate-600 mb-1">
                Address Line 1 (Area / Town) *
              </label>
              <input
                id="delivery-addr-line1"
                type="text"
                value={addrLine1}
                onChange={(e) => onLine1Change(e.target.value)}
                placeholder="e.g. Kollupitiya, Colombo 03"
                aria-required="true"
                aria-invalid={Boolean(validationErrors.addrLine1)}
                aria-describedby={validationErrors.addrLine1 ? "err-delivery-line1" : undefined}
                className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 ${
                  validationErrors.addrLine1 ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 focus:ring-emerald-500'
                }`}
                required
              />
              {validationErrors.addrLine1 && (
                <p id="err-delivery-line1" role="alert" className="text-[11px] text-rose-500 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{validationErrors.addrLine1}</span>
                </p>
              )}
            </div>

            <div>
              <label htmlFor="delivery-addr-line2" className="block text-[11px] font-semibold text-slate-600 mb-1">
                Address Line 2 (District / Landmark, Optional)
              </label>
              <input
                id="delivery-addr-line2"
                type="text"
                value={addrLine2}
                onChange={(e) => onLine2Change(e.target.value)}
                placeholder="e.g. Near Cargills Food City"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="delivery-addr-postalcode" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Postal Code *
            </label>
            <input
              id="delivery-addr-postalcode"
              type="text"
              value={postalCode}
              onChange={(e) => onPostalCodeChange(e.target.value)}
              placeholder="e.g. 00300"
              maxLength={6}
              aria-required="true"
              aria-invalid={Boolean(validationErrors.postalCode)}
              aria-describedby={validationErrors.postalCode ? "err-delivery-postalcode" : undefined}
              className={`w-full sm:w-1/2 bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 ${
                validationErrors.postalCode ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 focus:ring-emerald-500'
              }`}
              required
            />
            {validationErrors.postalCode && (
              <p id="err-delivery-postalcode" role="alert" className="text-[11px] text-rose-500 font-medium mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{validationErrors.postalCode}</span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
