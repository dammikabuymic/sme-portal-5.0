import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  KeyRound,
  RefreshCw
} from 'lucide-react';
import { PasswordCriteria } from './PasswordStrengthIndicator';
import { CustomerRegisterPasswordAndWhatsapp } from './CustomerRegisterPasswordFields';

export interface ChannelVerificationStatus {
  email?: boolean;
  phone?: boolean;
  whatsapp?: boolean;
}

export interface AvailabilityStatus {
  checking: boolean;
  available?: boolean;
  valid?: boolean;
  message?: string;
}

interface CustomerRegisterFormProps {
  regFirstName: string;
  setRegFirstName?: (val: string) => void;
  regSurname: string;
  setRegSurname?: (val: string) => void;
  setRegName?: (val: string) => void;
  regEmail: string;
  setRegEmail: (val: string) => void;
  regPhone: string;
  setRegPhone: (val: string) => void;
  regWhatsapp?: string;
  setRegWhatsapp?: (val: string) => void;
  isWhatsappSameAsMobile: boolean;
  setIsWhatsappSameAsMobile?: (val: boolean) => void;
  regPassword: string;
  setRegPassword: (val: string) => void;
  regConfirmPassword?: string;
  setRegConfirmPassword?: (val: string) => void;
  showRegPassword: boolean;
  setShowRegPassword: (val: boolean) => void;
  effectiveFirstName: string;
  effectiveSurname: string;
  fNameVal: { isValid: boolean; error?: string };
  sNameVal: { isValid: boolean; error?: string };
  emailVal: { isValid: boolean; error?: string };
  phoneVal: { isValid: boolean; error?: string };
  waVal: { isValid: boolean; error?: string };
  effectiveWhatsapp: string;
  passChecks: PasswordCriteria;
  isPasswordStrong: boolean;
  verifiedChannels: ChannelVerificationStatus;
  emailCheckStatus: AvailabilityStatus | null;
  setEmailCheckStatus: React.Dispatch<React.SetStateAction<AvailabilityStatus | null>>;
  phoneCheckStatus: AvailabilityStatus | null;
  setPhoneCheckStatus: React.Dispatch<React.SetStateAction<AvailabilityStatus | null>>;
  onCheckEmailAvailability: () => void;
  onCheckPhoneAvailability: () => void;
  onStartOtp: (dest: string, type: 'mobile' | 'whatsapp' | 'email') => void;
  onRegisterSubmit: (e: React.FormEvent) => void;
  t?: (key: string) => string;
}

export const CustomerRegisterForm: React.FC<CustomerRegisterFormProps> = ({
  regFirstName,
  setRegFirstName,
  regSurname,
  setRegSurname,
  setRegName,
  regEmail,
  setRegEmail,
  regPhone,
  setRegPhone,
  regWhatsapp = '',
  setRegWhatsapp,
  isWhatsappSameAsMobile,
  setIsWhatsappSameAsMobile,
  regPassword,
  setRegPassword,
  regConfirmPassword = '',
  setRegConfirmPassword,
  showRegPassword,
  setShowRegPassword,
  effectiveFirstName,
  effectiveSurname,
  fNameVal,
  sNameVal,
  emailVal,
  phoneVal,
  waVal,
  effectiveWhatsapp,
  passChecks,
  isPasswordStrong,
  verifiedChannels,
  emailCheckStatus,
  setEmailCheckStatus,
  phoneCheckStatus,
  setPhoneCheckStatus,
  onCheckEmailAvailability,
  onCheckPhoneAvailability,
  onStartOtp,
  onRegisterSubmit,
  t
}) => {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  return (
    <form onSubmit={onRegisterSubmit} className="space-y-3.5">
      {/* Separated First Name & Surname Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">First Name *</label>
          <input
            type="text"
            value={regFirstName}
            onChange={(e) => {
              const val = e.target.value;
              if (setRegFirstName) setRegFirstName(val);
              if (setRegName) setRegName(`${val} ${regSurname}`.trim());
            }}
            placeholder="e.g. Kasun"
            className={`w-full bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 transition font-medium ${
              effectiveFirstName && !fNameVal.isValid 
                ? 'border-rose-300 ring-1 ring-rose-300' 
                : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-600'
            }`}
            required
          />
          {effectiveFirstName && !fNameVal.isValid && (
            <p className="text-[10px] font-bold text-rose-600 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              {fNameVal.error}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Surname *</label>
          <input
            type="text"
            value={regSurname}
            onChange={(e) => {
              const val = e.target.value;
              if (setRegSurname) setRegSurname(val);
              if (setRegName) setRegName(`${regFirstName} ${val}`.trim());
            }}
            placeholder="e.g. Perera"
            className={`w-full bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 transition font-medium ${
              effectiveSurname && !sNameVal.isValid 
                ? 'border-rose-300 ring-1 ring-rose-300' 
                : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-600'
            }`}
            required
          />
          {effectiveSurname && !sNameVal.isValid && (
            <p className="text-[10px] font-bold text-rose-600 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              {sNameVal.error}
            </p>
          )}
        </div>
      </div>

      {/* Email Address with Availability & Validation */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">Email Address *</label>
          <div className="flex flex-wrap items-center gap-2">
            {verifiedChannels.email ? (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                Verified OTP
              </span>
            ) : (
              <button
                type="button"
                onClick={onCheckEmailAvailability}
                disabled={!regEmail.trim() || emailCheckStatus?.checking}
                className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 disabled:opacity-40 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-200 cursor-pointer transition flex items-center gap-1"
              >
                {emailCheckStatus?.checking ? (
                  <>
                    <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                    Checking...
                  </>
                ) : (
                  'Check Availability'
                )}
              </button>
            )}
          </div>
        </div>

        <div className="relative">
          <input
            type="email"
            value={regEmail}
            onChange={(e) => {
              setRegEmail(e.target.value);
              setEmailCheckStatus(null);
            }}
            placeholder="e.g. kasun@example.com"
            className={`w-full bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border rounded-xl pl-3 pr-20 py-2 text-xs focus:outline-none focus:ring-1 transition font-medium ${
              regEmail && !emailVal.isValid 
                ? 'border-rose-300 ring-1 ring-rose-300' 
                : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-600'
            }`}
            required
          />
          {!verifiedChannels.email && regEmail && emailVal.isValid && (
            <button
              type="button"
              onClick={() => onStartOtp(regEmail, 'email')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[10px] font-bold transition border-0 cursor-pointer flex items-center gap-1"
            >
              <KeyRound className="w-2.5 h-2.5 text-amber-400" />
              Verify OTP
            </button>
          )}
        </div>

        {/* Email Validation & Availability Status Badge */}
        {regEmail && !emailVal.isValid && (
          <p className="text-[10px] font-bold text-rose-600 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3 h-3 shrink-0" />
            {emailVal.error}
          </p>
        )}
        {emailCheckStatus && (
          <div className={`mt-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center justify-between ${
            emailCheckStatus.available && emailCheckStatus.valid
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}>
            <span className="flex items-center gap-1">
              {emailCheckStatus.available ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <AlertCircle className="w-3 h-3 text-rose-600" />}
              {emailCheckStatus.message || (emailCheckStatus.available ? 'Email is available for registration' : 'Email unavailable')}
            </span>
            {emailCheckStatus.available && !verifiedChannels.email && (
              <button
                type="button"
                onClick={() => onStartOtp(regEmail, 'email')}
                className="text-[10px] underline hover:no-underline font-extrabold cursor-pointer border-0 bg-transparent text-emerald-900"
              >
                Send code
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile Number with Availability & Validation */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">Mobile Number (10-digit Sri Lankan) *</label>
          <div className="flex flex-wrap items-center gap-2">
            {verifiedChannels.phone ? (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                Verified Mobile
              </span>
            ) : (
              <button
                type="button"
                onClick={onCheckPhoneAvailability}
                disabled={!regPhone.trim() || phoneCheckStatus?.checking}
                className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 disabled:opacity-40 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-200 cursor-pointer transition flex items-center gap-1"
              >
                {phoneCheckStatus?.checking ? (
                  <>
                    <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                    Checking...
                  </>
                ) : (
                  'Check Availability'
                )}
              </button>
            )}
          </div>
        </div>

        <div className="relative">
          <input
            type="tel"
            value={regPhone}
            onChange={(e) => {
              const val = e.target.value;
              setRegPhone(val);
              setPhoneCheckStatus(null);
              if (isWhatsappSameAsMobile && setRegWhatsapp) {
                setRegWhatsapp(val);
              }
            }}
            placeholder="e.g. 0771234567"
            className={`w-full bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border rounded-xl pl-3 pr-20 py-2 text-xs focus:outline-none focus:ring-1 transition font-medium ${
              regPhone && !phoneVal.isValid 
                ? 'border-rose-300 ring-1 ring-rose-300' 
                : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-600'
            }`}
            required
          />
          {!verifiedChannels.phone && regPhone && phoneVal.isValid && (
            <button
              type="button"
              onClick={() => onStartOtp(regPhone, 'mobile')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[10px] font-bold transition border-0 cursor-pointer flex items-center gap-1"
            >
              <KeyRound className="w-2.5 h-2.5 text-amber-300" />
              Verify OTP
            </button>
          )}
        </div>

        {/* Mobile Validation & Availability Status Badge */}
        {regPhone && !phoneVal.isValid && (
          <p className="text-[10px] font-bold text-rose-600 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3 h-3 shrink-0" />
            {phoneVal.error}
          </p>
        )}
        {phoneCheckStatus && (
          <div className={`mt-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center justify-between ${
            phoneCheckStatus.available && phoneCheckStatus.valid
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}>
            <span className="flex items-center gap-1">
              {phoneCheckStatus.available ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <AlertCircle className="w-3 h-3 text-rose-600" />}
              {phoneCheckStatus.message || (phoneCheckStatus.available ? 'Mobile number is available' : 'Mobile number registered')}
            </span>
            {phoneCheckStatus.available && !verifiedChannels.phone && (
              <button
                type="button"
                onClick={() => onStartOtp(regPhone, 'mobile')}
                className="text-[10px] underline hover:no-underline font-extrabold cursor-pointer border-0 bg-transparent text-emerald-900"
              >
                Send OTP
              </button>
            )}
          </div>
        )}
      </div>

      <CustomerRegisterPasswordAndWhatsapp
        regPhone={regPhone}
        regWhatsapp={regWhatsapp}
        setRegWhatsapp={setRegWhatsapp}
        isWhatsappSameAsMobile={isWhatsappSameAsMobile}
        setIsWhatsappSameAsMobile={setIsWhatsappSameAsMobile}
        regPassword={regPassword}
        setRegPassword={setRegPassword}
        regConfirmPassword={regConfirmPassword}
        setRegConfirmPassword={setRegConfirmPassword}
        showRegPassword={showRegPassword}
        setShowRegPassword={setShowRegPassword}
        waVal={waVal}
        effectiveWhatsapp={effectiveWhatsapp}
        passChecks={passChecks}
        isPasswordStrong={isPasswordStrong}
        verifiedChannels={verifiedChannels}
        onStartOtp={onStartOtp}
        submitDisabled={
          !effectiveFirstName ||
          !effectiveSurname ||
          !regEmail ||
          !regPhone ||
          !isPasswordStrong ||
          !fNameVal.isValid ||
          !sNameVal.isValid ||
          !emailVal.isValid ||
          !phoneVal.isValid ||
          !regConfirmPassword ||
          regPassword !== regConfirmPassword
        }
        tr={tr}
      />
    </form>
  );
};
