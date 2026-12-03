import React from 'react';
import { 
  Eye, 
  EyeOff, 
  UserPlus, 
  ExternalLink, 
  CheckCircle2, 
  AlertCircle, 
  KeyRound 
} from 'lucide-react';
import { PasswordCriteria, PasswordStrengthIndicator } from '../../customer/components/PasswordStrengthIndicator';
import { AvailabilityStatus, ChannelVerificationStatus } from '../../customer/components/CustomerRegisterForm';

interface CheckoutCustomerRegisterFormProps {
  regFirstName: string;
  setRegFirstName: (val: string) => void;
  regSurname: string;
  setRegSurname: (val: string) => void;
  setRegName: (val: string) => void;
  regEmail: string;
  setRegEmail: (val: string) => void;
  regPhone: string;
  setRegPhone: (val: string) => void;
  regWhatsapp: string;
  setRegWhatsapp: (val: string) => void;
  isWhatsappSameAsMobile: boolean;
  setIsWhatsappSameAsMobile: (val: boolean) => void;
  regPassword: string;
  setRegPassword: (val: string) => void;
  regConfirmPassword: string;
  setRegConfirmPassword: (val: string) => void;
  showRegPassword: boolean;
  setShowRegPassword: (val: boolean) => void;
  loading: boolean;
  fNameVal: { isValid: boolean; error?: string };
  sNameVal: { isValid: boolean; error?: string };
  emailVal: { isValid: boolean; error?: string };
  phoneVal: { isValid: boolean; error?: string };
  waVal: { isValid: boolean; error?: string };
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
  onSwitchToLogin: () => void;
  onRedirectToDashboard?: () => void;
}

export const CheckoutCustomerRegisterForm: React.FC<CheckoutCustomerRegisterFormProps> = ({
  regFirstName,
  setRegFirstName,
  regSurname,
  setRegSurname,
  setRegName,
  regEmail,
  setRegEmail,
  regPhone,
  setRegPhone,
  regWhatsapp,
  setRegWhatsapp,
  isWhatsappSameAsMobile,
  setIsWhatsappSameAsMobile,
  regPassword,
  setRegPassword,
  regConfirmPassword,
  setRegConfirmPassword,
  showRegPassword,
  setShowRegPassword,
  loading,
  fNameVal,
  sNameVal,
  emailVal,
  phoneVal,
  waVal,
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
  onSwitchToLogin,
  onRedirectToDashboard
}) => {
  return (
    <form onSubmit={onRegisterSubmit} className="space-y-3">
      {/* Separated First Name and Surname Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            First Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={regFirstName}
            onChange={e => {
              setRegFirstName(e.target.value);
              setRegName(`${e.target.value} ${regSurname}`.trim());
            }}
            placeholder="e.g. Kasun"
            className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:bg-white transition ${
              regFirstName && !fNameVal.isValid ? 'border-rose-300 focus:ring-rose-400' : 'border-slate-200 focus:ring-emerald-500'
            }`}
          />
          {regFirstName && !fNameVal.isValid && (
            <p className="text-[10px] text-rose-600 font-medium mt-1">{fNameVal.error}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Surname / Last Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={regSurname}
            onChange={e => {
              setRegSurname(e.target.value);
              setRegName(`${regFirstName} ${e.target.value}`.trim());
            }}
            placeholder="e.g. Perera"
            className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:bg-white transition ${
              regSurname && !sNameVal.isValid ? 'border-rose-300 focus:ring-rose-400' : 'border-slate-200 focus:ring-emerald-500'
            }`}
          />
          {regSurname && !sNameVal.isValid && (
            <p className="text-[10px] text-rose-600 font-medium mt-1">{sNameVal.error}</p>
          )}
        </div>
      </div>

      {/* Email & Mobile with Availability Checkers & OTP buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold text-slate-700">
              Email Address <span className="text-rose-500">*</span>
            </label>
            {regEmail && emailVal.isValid && (
              <button
                type="button"
                onClick={onCheckEmailAvailability}
                disabled={emailCheckStatus?.checking}
                className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded transition border border-emerald-200 cursor-pointer"
              >
                {emailCheckStatus?.checking ? 'Checking...' : 'Check Availability'}
              </button>
            )}
          </div>
          <input
            type="email"
            required
            value={regEmail}
            onChange={e => {
              setRegEmail(e.target.value);
              setEmailCheckStatus(null);
            }}
            placeholder="email@example.com"
            className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:bg-white transition ${
              regEmail && !emailVal.isValid ? 'border-rose-300 focus:ring-rose-400' : 'border-slate-200 focus:ring-emerald-500'
            }`}
          />
          {regEmail && !emailVal.isValid && (
            <p className="text-[10px] text-rose-600 font-medium mt-1">{emailVal.error}</p>
          )}
          {emailCheckStatus && (
            <p className={`text-[10px] font-medium mt-1 flex items-center gap-1 ${
              emailCheckStatus.available ? 'text-emerald-600' : 'text-rose-600'
            }`}>
              {emailCheckStatus.available ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
              <span>{emailCheckStatus.message}</span>
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold text-slate-700">
              Mobile Number <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-1">
              {regPhone && phoneVal.isValid && !verifiedChannels.phone && (
                <>
                  <button
                    type="button"
                    onClick={onCheckPhoneAvailability}
                    disabled={phoneCheckStatus?.checking}
                    className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded transition border border-emerald-200 cursor-pointer"
                  >
                    {phoneCheckStatus?.checking ? 'Checking...' : 'Check'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartOtp(regPhone, 'mobile')}
                    className="text-[10px] font-bold text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-1.5 py-0.5 rounded transition border border-blue-200 flex items-center gap-0.5 cursor-pointer"
                  >
                    <KeyRound className="w-2.5 h-2.5" />
                    <span>Verify OTP</span>
                  </button>
                </>
              )}
              {verifiedChannels.phone && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                  <CheckCircle2 className="w-2.5 h-2.5" /> Verified
                </span>
              )}
            </div>
          </div>
          <input
            type="tel"
            required
            value={regPhone}
            onChange={e => {
              setRegPhone(e.target.value);
              setPhoneCheckStatus(null);
              if (isWhatsappSameAsMobile) {
                setRegWhatsapp(e.target.value);
              }
            }}
            placeholder="e.g. 0771234567"
            className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:bg-white transition ${
              regPhone && !phoneVal.isValid ? 'border-rose-300 focus:ring-rose-400' : 'border-slate-200 focus:ring-emerald-500'
            }`}
          />
          {regPhone && !phoneVal.isValid && (
            <p className="text-[10px] text-rose-600 font-medium mt-1">{phoneVal.error}</p>
          )}
          {phoneCheckStatus && (
            <p className={`text-[10px] font-medium mt-1 flex items-center gap-1 ${
              phoneCheckStatus.available ? 'text-emerald-600' : 'text-rose-600'
            }`}>
              {phoneCheckStatus.available ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
              <span>{phoneCheckStatus.message}</span>
            </p>
          )}
        </div>
      </div>

      {/* Mobile & WhatsApp Number Option */}
      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isWhatsappSameAsMobile}
            onChange={(e) => {
              const checked = e.target.checked;
              setIsWhatsappSameAsMobile(checked);
              if (checked) {
                setRegWhatsapp(regPhone);
              }
            }}
            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 cursor-pointer"
          />
          <span className="text-xs font-bold text-slate-700">
            WhatsApp number is the same as Mobile number
          </span>
        </label>

        {!isWhatsappSameAsMobile && (
          <div className="pt-1.5 animate-in fade-in slide-in-from-top-1">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                WhatsApp Number <span className="text-rose-500">*</span>
              </label>
              {regWhatsapp && waVal.isValid && !verifiedChannels.whatsapp && (
                <button
                  type="button"
                  onClick={() => onStartOtp(regWhatsapp, 'whatsapp')}
                  className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded transition border border-emerald-200 flex items-center gap-0.5 cursor-pointer"
                >
                  <KeyRound className="w-2.5 h-2.5" />
                  <span>Verify WhatsApp OTP</span>
                </button>
              )}
              {verifiedChannels.whatsapp && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                  <CheckCircle2 className="w-2.5 h-2.5" /> Verified
                </span>
              )}
            </div>
            <input
              type="tel"
              required={!isWhatsappSameAsMobile}
              value={regWhatsapp}
              onChange={e => setRegWhatsapp(e.target.value)}
              placeholder="e.g. 0779876543"
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {regWhatsapp && !waVal.isValid && (
              <p className="text-[10px] text-rose-600 font-medium mt-1">{waVal.error}</p>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Create Password *
          </label>
          <div className="relative">
            <input
              type={showRegPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={regPassword}
              onChange={e => setRegPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3 pr-8 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
            <button
              type="button"
              onClick={() => setShowRegPassword(!showRegPassword)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 border-0 bg-transparent p-0.5 cursor-pointer"
            >
              {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Confirm Password *</label>
          <input
            type={showRegPassword ? 'text' : 'password'}
            required
            minLength={8}
            value={regConfirmPassword}
            onChange={e => setRegConfirmPassword(e.target.value)}
            placeholder="Repeat password"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>
      </div>

      {/* Real-time Password Security Criteria Badges */}
      <PasswordStrengthIndicator checks={passChecks} isStrong={isPasswordStrong} />

      <div className="pt-2">
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-xs sm:text-sm rounded-xl transition shadow-md flex items-center justify-center gap-2 border-0 cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <UserPlus className="w-4 h-4" />
          )}
          <span>Register & Confirm Order</span>
        </button>
      </div>

      <div className="pt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100">
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="text-emerald-700 hover:text-emerald-800 font-semibold border-0 bg-transparent cursor-pointer p-0"
        >
          Already have an account? Sign In
        </button>

        {onRedirectToDashboard && (
          <button
            type="button"
            onClick={onRedirectToDashboard}
            className="text-slate-500 hover:text-slate-800 flex items-center gap-1 border-0 bg-transparent cursor-pointer p-0"
          >
            <span>Full Account Page</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        )}
      </div>
    </form>
  );
};
