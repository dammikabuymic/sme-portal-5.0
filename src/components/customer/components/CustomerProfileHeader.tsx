import React, { useState } from 'react';
import { User, Edit, Save, AlertCircle, Lock, Unlock, CheckCircle2 } from 'lucide-react';
import { Customer } from '../../../types';
import {
  validateCustomerName,
  validateCustomerPhone
} from '../../../utils/dataValidation';
import {
  extractCustomerStructuredAddress,
  parseAndFormatPhone
} from '../../../utils/customerFormatters';
import { CustomerPasswordChangeCard } from './CustomerPasswordChangeCard';
import {
  CustomerMobileChangeRequestBox,
  CustomerProfileAddressFields
} from './CustomerProfileAddressAndMobile';

interface CustomerProfileHeaderProps {
  customer: Customer;
  onLogout?: () => void;
  isEditingProfile: boolean;
  setIsEditingProfile: (val: boolean) => void;
  profileFirstName?: string;
  setProfileFirstName?: (val: string) => void;
  profileSurname?: string;
  setProfileSurname?: (val: string) => void;
  profilePhone: string;
  setProfilePhone: (val: string) => void;
  profileAddress: string;
  setProfileAddress: (val: string) => void;
  profileAddrHomeNo?: string;
  setProfileAddrHomeNo?: (val: string) => void;
  profileAddrStreet?: string;
  setProfileAddrStreet?: (val: string) => void;
  profileAddrLine1?: string;
  setProfileAddrLine1?: (val: string) => void;
  profileAddrLine2?: string;
  setProfileAddrLine2?: (val: string) => void;
  profilePostalCode?: string;
  setProfilePostalCode?: (val: string) => void;
  profileError?: string;
  profileSuccess?: string;
  isSavingProfile?: boolean;
  requestedPhone?: string;
  setRequestedPhone?: (val: string) => void;
  mobileChangeReason?: string;
  setMobileChangeReason?: (val: string) => void;
  mobileReqError?: string;
  mobileReqSuccess?: string;
  isSubmittingMobileReq?: boolean;
  onRequestMobileChange?: (e?: React.FormEvent) => void;
  onSaveProfile: () => void;
  t?: (key: string) => string;
}

export function CustomerProfileHeader({
  customer,
  isEditingProfile,
  setIsEditingProfile,
  profileFirstName = '',
  setProfileFirstName,
  profileSurname = '',
  setProfileSurname,
  profilePhone,
  setProfilePhone,
  profileAddress,
  profileAddrHomeNo = '',
  setProfileAddrHomeNo,
  profileAddrStreet = '',
  setProfileAddrStreet,
  profileAddrLine1 = '',
  setProfileAddrLine1,
  profileAddrLine2 = '',
  setProfileAddrLine2,
  profilePostalCode = '',
  setProfilePostalCode,
  profileError = '',
  profileSuccess = '',
  isSavingProfile = false,
  requestedPhone = '',
  setRequestedPhone,
  mobileChangeReason = '',
  setMobileChangeReason,
  mobileReqError = '',
  mobileReqSuccess = '',
  isSubmittingMobileReq = false,
  onRequestMobileChange,
  onSaveProfile,
  t
}: CustomerProfileHeaderProps) {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  const [showMobileRequestForm, setShowMobileRequestForm] = useState(false);

  const parsedPhone = parseAndFormatPhone(customer.phone);
  const structuredAddr = extractCustomerStructuredAddress(customer);

  const hasSavedPhone = Boolean((parsedPhone.mobile || '').trim());
  const isMobileUnlockedByAdmin = customer.mobileLocked === false || customer.mobileChangeStatus === 'approved';
  const isPhoneInputLocked = hasSavedPhone && !isMobileUnlockedByAdmin;

  const cleanInputPhone = parseAndFormatPhone(profilePhone).mobile || profilePhone;

  // Real-time validation matching DeliveryFormFields
  const fNameVal = profileFirstName ? validateCustomerName(profileFirstName, 'First Name') : { isValid: false, error: 'First Name is required.' };
  const sNameVal = profileSurname ? validateCustomerName(profileSurname, 'Surname') : { isValid: false, error: 'Surname is required.' };
  const phoneVal = cleanInputPhone ? validateCustomerPhone(cleanInputPhone, 'Mobile') : { isValid: false, error: 'Phone Number is required.' };
  const cleanPostal = profilePostalCode.trim().replace(/[^0-9]/g, '');
  const postalValid = Boolean(cleanPostal && cleanPostal.length >= 4 && cleanPostal.length <= 6);

  const hasValidationError =
    !fNameVal.isValid ||
    !sNameVal.isValid ||
    !phoneVal.isValid ||
    !profileAddrHomeNo.trim() ||
    !profileAddrStreet.trim() ||
    !profileAddrLine1.trim() ||
    !postalValid;

  const displayAddress = structuredAddr.displayAddress || profileAddress || 'Not provided';

  return (
    <div className="space-y-6 text-left">
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-900/50 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight break-words">
                {tr('profile_details_heading', 'Personal Information & Delivery Address')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">
                {customer.firstName && customer.surname
                  ? `${customer.firstName} ${customer.surname}`
                  : customer.name}{' '}
                · <span className="break-words">{customer.email}</span> · {tr('verified_customer_label', 'Verified Customer')}
              </p>
            </div>
          </div>

          {!isEditingProfile && (
            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full self-start sm:self-auto"
            >
              <Edit className="w-3.5 h-3.5 shrink-0" />
              <span>{tr('edit_profile_btn', 'Edit Profile Details')}</span>
            </button>
          )}
        </div>

        {profileSuccess && !isEditingProfile && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}

        {isEditingProfile ? (
          <div className="space-y-4 p-4 sm:p-5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 max-w-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-700">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5 min-w-0 break-words">
                <Edit className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Edit Personal Profile Details</span>
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Synced with Checkout</span>
            </div>

            {profileError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  First Name *
                </label>
                <input
                  type="text"
                  value={profileFirstName}
                  onChange={(e) => setProfileFirstName && setProfileFirstName(e.target.value)}
                  placeholder="e.g. Kasun"
                  className={`w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border rounded-xl px-3 py-2 text-xs focus:outline-none transition font-medium ${
                    profileFirstName && !fNameVal.isValid
                      ? 'border-rose-300 ring-1 ring-rose-300'
                      : 'border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-emerald-600'
                  }`}
                />
                {profileFirstName && !fNameVal.isValid && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {fNameVal.error}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Surname *
                </label>
                <input
                  type="text"
                  value={profileSurname}
                  onChange={(e) => setProfileSurname && setProfileSurname(e.target.value)}
                  placeholder="e.g. Perera"
                  className={`w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border rounded-xl px-3 py-2 text-xs focus:outline-none transition font-medium ${
                    profileSurname && !sNameVal.isValid
                      ? 'border-rose-300 ring-1 ring-rose-300'
                      : 'border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-emerald-600'
                  }`}
                />
                {profileSurname && !sNameVal.isValid && (
                  <p className="text-[10px] font-semibold text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {sNameVal.error}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex flex-wrap items-center justify-between mb-1 gap-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Phone Number *</label>
                  {isPhoneInputLocked ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                      <Lock className="w-2.5 h-2.5" /> Locked to Account
                    </span>
                  ) : isMobileUnlockedByAdmin && hasSavedPhone ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                      <Unlock className="w-2.5 h-2.5" /> Admin Unlocked
                    </span>
                  ) : null}
                </div>
                <input
                  type="tel"
                  value={cleanInputPhone}
                  readOnly={isPhoneInputLocked}
                  disabled={isPhoneInputLocked}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="e.g. 0771234567"
                  className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none transition font-mono tabular-nums ${
                    isPhoneInputLocked
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 cursor-not-allowed'
                      : cleanInputPhone && !phoneVal.isValid
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-rose-300 ring-1 ring-rose-300'
                        : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-emerald-600'
                  }`}
                />
                {isPhoneInputLocked ? (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    Bound to your customer ID. Submit a request below if you need to change it.
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-400 mt-1">Used for courier dispatch & order SMS confirmation</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  value={customer.email}
                  readOnly
                  disabled
                  className="w-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-medium cursor-not-allowed"
                />
                <p className="text-[10px] text-slate-400 mt-1">Receive PDF order invoice directly</p>
              </div>
            </div>

            {isPhoneInputLocked && onRequestMobileChange && setRequestedPhone && setMobileChangeReason && (
              <CustomerMobileChangeRequestBox
                customer={customer}
                showMobileRequestForm={showMobileRequestForm}
                setShowMobileRequestForm={setShowMobileRequestForm}
                requestedPhone={requestedPhone}
                setRequestedPhone={setRequestedPhone}
                mobileChangeReason={mobileChangeReason}
                setMobileChangeReason={setMobileChangeReason}
                mobileReqError={mobileReqError}
                mobileReqSuccess={mobileReqSuccess}
                isSubmittingMobileReq={isSubmittingMobileReq}
                onRequestMobileChange={onRequestMobileChange}
              />
            )}

            <CustomerProfileAddressFields
              profileAddrHomeNo={profileAddrHomeNo}
              setProfileAddrHomeNo={setProfileAddrHomeNo}
              profileAddrStreet={profileAddrStreet}
              setProfileAddrStreet={setProfileAddrStreet}
              profileAddrLine1={profileAddrLine1}
              setProfileAddrLine1={setProfileAddrLine1}
              profileAddrLine2={profileAddrLine2}
              setProfileAddrLine2={setProfileAddrLine2}
              profilePostalCode={profilePostalCode}
              setProfilePostalCode={setProfilePostalCode}
              postalValid={postalValid}
            />

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-3.5 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-100 rounded-xl text-xs font-semibold border-0 cursor-pointer transition whitespace-normal sm:whitespace-nowrap break-words max-w-full"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={hasValidationError || isSavingProfile}
                onClick={onSaveProfile}
                className="px-4 py-2 bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 border-0 cursor-pointer flex items-center gap-1.5 transition whitespace-normal sm:whitespace-nowrap break-words max-w-full"
              >
                <Save className="w-3.5 h-3.5 shrink-0" />
                <span>{isSavingProfile ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        ) : (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-xs">
            <div className="space-y-1">
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">First Name</dt>
              <dd className="text-sm font-semibold text-slate-900 dark:text-white">
                {customer.firstName || (customer.name ? customer.name.split(' ')[0] : '—')}
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Surname</dt>
              <dd className="text-sm font-semibold text-slate-900 dark:text-white">
                {customer.surname || (customer.name && customer.name.includes(' ') ? customer.name.split(' ').slice(1).join(' ') : '—')}
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Phone Number</dt>
              <dd className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white font-mono tabular-nums">
                    {parsedPhone.mobile || parsedPhone.displayMain}
                  </span>
                  {isPhoneInputLocked && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-2 py-0.5 rounded-md">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>Locked</span>
                    </span>
                  )}
                  {customer.mobileChangeStatus === 'pending' && (
                    <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                      · Change Pending ({customer.requestedPhone})
                    </span>
                  )}
                  {isMobileUnlockedByAdmin && hasSavedPhone && (
                    <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      · Admin Approved Mobile Edit
                    </span>
                  )}
                </div>
                {parsedPhone.displaySub && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {parsedPhone.displaySub}
                  </p>
                )}
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Email Address</dt>
              <dd className="text-sm font-medium text-slate-800 dark:text-slate-200 break-words">{customer.email}</dd>
            </div>

            <div className="sm:col-span-2 space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Delivery Address</dt>
              <dd className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                {displayAddress}
              </dd>
            </div>
          </dl>
        )}
      </section>

      {/* Customer Security & Password Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800">
        <CustomerPasswordChangeCard customerEmail={customer.email} embedded />
      </section>
    </div>
  );
}
