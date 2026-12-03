import React from 'react';
import { Phone, Send, MapPin } from 'lucide-react';
import { Customer } from '../../../types';

interface CustomerMobileChangeRequestBoxProps {
  customer: Customer;
  showMobileRequestForm: boolean;
  setShowMobileRequestForm: (val: boolean) => void;
  requestedPhone: string;
  setRequestedPhone: (val: string) => void;
  mobileChangeReason: string;
  setMobileChangeReason: (val: string) => void;
  mobileReqError: string;
  mobileReqSuccess: string;
  isSubmittingMobileReq: boolean;
  onRequestMobileChange: (e?: React.FormEvent) => void;
}

export const CustomerMobileChangeRequestBox: React.FC<CustomerMobileChangeRequestBoxProps> = ({
  customer,
  showMobileRequestForm,
  setShowMobileRequestForm,
  requestedPhone,
  setRequestedPhone,
  mobileChangeReason,
  setMobileChangeReason,
  mobileReqError,
  mobileReqSuccess,
  isSubmittingMobileReq,
  onRequestMobileChange
}) => (
  <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2.5">
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
        <Phone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
        <span>Mobile Number Change Request</span>
      </div>
      {customer.mobileChangeStatus === 'pending' && (
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-mono tabular-nums">
          Pending Admin Approval ({customer.requestedPhone})
        </span>
      )}
      {customer.mobileChangeStatus === 'rejected' && (
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300">
          Previous Request Declined
        </span>
      )}
    </div>

    {mobileReqError && (
      <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">{mobileReqError}</p>
    )}
    {mobileReqSuccess && (
      <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">{mobileReqSuccess}</p>
    )}

    {customer.mobileChangeStatus !== 'pending' && (
      <>
        {!showMobileRequestForm ? (
          <button
            type="button"
            onClick={() => setShowMobileRequestForm(true)}
            className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-900 px-3 py-1.5 rounded-lg transition cursor-pointer whitespace-normal break-words max-w-full text-left"
          >
            Request Admin Approval to Change Number
          </button>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <input
              type="tel"
              value={requestedPhone}
              onChange={(e) => setRequestedPhone(e.target.value)}
              placeholder="New mobile (e.g. 0779876543)"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <input
              type="text"
              value={mobileChangeReason}
              onChange={(e) => setMobileChangeReason(e.target.value)}
              placeholder="Reason (e.g. Lost SIM / New number)"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <div className="sm:col-span-2 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMobileRequestForm(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg border-0 cursor-pointer whitespace-normal break-words max-w-full"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isSubmittingMobileReq}
                onClick={() => onRequestMobileChange()}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg border-0 cursor-pointer flex items-center gap-1 whitespace-normal break-words max-w-full"
              >
                <Send className="w-3 h-3 shrink-0" />
                <span>{isSubmittingMobileReq ? 'Sending...' : 'Submit Request'}</span>
              </button>
            </div>
          </div>
        )}
      </>
    )}
  </div>
);

interface CustomerProfileAddressFieldsProps {
  profileAddrHomeNo: string;
  setProfileAddrHomeNo?: (val: string) => void;
  profileAddrStreet: string;
  setProfileAddrStreet?: (val: string) => void;
  profileAddrLine1: string;
  setProfileAddrLine1?: (val: string) => void;
  profileAddrLine2: string;
  setProfileAddrLine2?: (val: string) => void;
  profilePostalCode: string;
  setProfilePostalCode?: (val: string) => void;
  postalValid: boolean;
}

export const CustomerProfileAddressFields: React.FC<CustomerProfileAddressFieldsProps> = ({
  profileAddrHomeNo,
  setProfileAddrHomeNo,
  profileAddrStreet,
  setProfileAddrStreet,
  profileAddrLine1,
  setProfileAddrLine1,
  profileAddrLine2,
  setProfileAddrLine2,
  profilePostalCode,
  setProfilePostalCode,
  postalValid
}) => (
  <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 min-w-0 break-words">
        <MapPin className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
        <span>Delivery Address (Sri Lanka) *</span>
      </label>
      <span className="text-[11px] text-slate-500 dark:text-slate-400">Islandwide Courier Dispatch</span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
          Home No / Apartment No *
        </label>
        <input
          type="text"
          value={profileAddrHomeNo}
          onChange={(e) => setProfileAddrHomeNo && setProfileAddrHomeNo(e.target.value)}
          placeholder="e.g. No. 45/A or Apt 3B"
          className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
          Street / Apartment Name *
        </label>
        <input
          type="text"
          value={profileAddrStreet}
          onChange={(e) => setProfileAddrStreet && setProfileAddrStreet(e.target.value)}
          placeholder="e.g. Temple Road"
          className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
        />
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
          Address Line 1 (Area / Town) *
        </label>
        <input
          type="text"
          value={profileAddrLine1}
          onChange={(e) => setProfileAddrLine1 && setProfileAddrLine1(e.target.value)}
          placeholder="e.g. Kollupitiya, Colombo 03"
          className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
          Address Line 2 (District / Landmark, Optional)
        </label>
        <input
          type="text"
          value={profileAddrLine2}
          onChange={(e) => setProfileAddrLine2 && setProfileAddrLine2(e.target.value)}
          placeholder="e.g. Near Cargills Food City"
          className="w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
        />
      </div>
    </div>

    <div>
      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
        Postal Code *
      </label>
      <input
        type="text"
        value={profilePostalCode}
        onChange={(e) => setProfilePostalCode && setProfilePostalCode(e.target.value)}
        placeholder="e.g. 00300"
        maxLength={6}
        className={`w-full sm:w-1/2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border rounded-xl px-3 py-2 text-xs font-mono tabular-nums focus:outline-none focus:ring-1 ${
          profilePostalCode && !postalValid ? 'border-rose-300 focus:ring-rose-400' : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-600'
        }`}
      />
    </div>
  </div>
);
