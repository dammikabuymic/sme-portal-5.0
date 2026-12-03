import React from 'react';
import { Eye, EyeOff, UserPlus, KeyRound, CheckCircle2 } from 'lucide-react';
import { PasswordCriteria } from '../../customer/components/PasswordStrengthIndicator';
import { AvailabilityStatus } from '../../customer/components/CustomerRegisterForm';

interface WishlistRegisterFormProps {
  regFirstName: string;
  setRegFirstName: (val: string) => void;
  regSurname: string;
  setRegSurname: (val: string) => void;
  regEmail: string;
  setRegEmail: (val: string) => void;
  regPhone: string;
  setRegPhone: (val: string) => void;
  regPassword: string;
  setRegPassword: (val: string) => void;
  showRegPassword: boolean;
  setShowRegPassword: (val: boolean) => void;
  phoneVerified: boolean;
  setPhoneVerified: (val: boolean) => void;
  isSubmitting: boolean;
  fNameVal: { isValid: boolean; error?: string };
  sNameVal: { isValid: boolean; error?: string };
  emailVal: { isValid: boolean; error?: string };
  phoneVal: { isValid: boolean; error?: string };
  passChecks: PasswordCriteria;
  isPasswordStrong: boolean;
  emailCheckStatus: AvailabilityStatus | null;
  setEmailCheckStatus: React.Dispatch<React.SetStateAction<AvailabilityStatus | null>>;
  phoneCheckStatus: AvailabilityStatus | null;
  setPhoneCheckStatus: React.Dispatch<React.SetStateAction<AvailabilityStatus | null>>;
  onCheckEmailAvailability: () => void;
  onCheckPhoneAvailability: () => void;
  onStartOtp: (dest: string, type: 'mobile' | 'whatsapp' | 'email') => void;
  onRegisterSubmit: (e: React.FormEvent) => void;
  onSwitchToLogin?: () => void;
}

export const WishlistRegisterForm: React.FC<WishlistRegisterFormProps> = ({
  regFirstName,
  setRegFirstName,
  regSurname,
  setRegSurname,
  regEmail,
  setRegEmail,
  regPhone,
  setRegPhone,
  regPassword,
  setRegPassword,
  showRegPassword,
  setShowRegPassword,
  phoneVerified,
  setPhoneVerified,
  isSubmitting,
  fNameVal,
  sNameVal,
  emailVal,
  phoneVal,
  passChecks,
  isPasswordStrong,
  emailCheckStatus,
  setEmailCheckStatus,
  phoneCheckStatus,
  setPhoneCheckStatus,
  onCheckEmailAvailability,
  onCheckPhoneAvailability,
  onStartOtp,
  onRegisterSubmit,
  onSwitchToLogin
}) => {
  return (
    <form onSubmit={onRegisterSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold text-slate-700">
              First Name *
            </label>
            {regFirstName && (
              <span className={`text-[10px] font-bold ${fNameVal.isValid ? 'text-emerald-600' : 'text-rose-500'}`}>
                {fNameVal.isValid ? '✓' : 'Invalid'}
              </span>
            )}
          </div>
          <input
            type="text"
            required
            value={regFirstName}
            onChange={(e) => setRegFirstName(e.target.value)}
            placeholder="e.g. Kasun"
            className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
              regFirstName && !fNameVal.isValid ? 'border-rose-300' : 'border-slate-200'
            }`}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold text-slate-700">
              Surname *
            </label>
            {regSurname && (
              <span className={`text-[10px] font-bold ${sNameVal.isValid ? 'text-emerald-600' : 'text-rose-500'}`}>
                {sNameVal.isValid ? '✓' : 'Invalid'}
              </span>
            )}
          </div>
          <input
            type="text"
            required
            value={regSurname}
            onChange={(e) => setRegSurname(e.target.value)}
            placeholder="e.g. Perera"
            className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
              regSurname && !sNameVal.isValid ? 'border-rose-300' : 'border-slate-200'
            }`}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs font-bold text-slate-700">
            Email Address *
          </label>
          <div className="flex items-center gap-1.5">
            {emailCheckStatus?.message && (
              <span className={`text-[10px] font-bold ${emailCheckStatus.available ? 'text-emerald-600' : 'text-rose-500'}`}>
                {emailCheckStatus.message}
              </span>
            )}
            <button
              type="button"
              onClick={onCheckEmailAvailability}
              disabled={!regEmail.trim() || emailCheckStatus?.checking}
              className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 disabled:opacity-40 underline bg-transparent border-0 cursor-pointer p-0"
            >
              {emailCheckStatus?.checking ? 'Checking...' : 'Check Availability'}
            </button>
          </div>
        </div>
        <input
          type="email"
          required
          value={regEmail}
          onChange={(e) => {
            setRegEmail(e.target.value);
            setEmailCheckStatus(null);
          }}
          onBlur={onCheckEmailAvailability}
          placeholder="e.g. kasun@domain.com"
          className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
            regEmail && !emailVal.isValid ? 'border-rose-300' : 'border-slate-200'
          }`}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs font-bold text-slate-700">
            Mobile Phone / WhatsApp *
          </label>
          <div className="flex items-center gap-1.5">
            {phoneVerified ? (
              <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
                <CheckCircle2 className="w-3 h-3" /> Verified
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onStartOtp(regPhone, 'mobile')}
                disabled={!regPhone.trim() || !phoneVal.isValid}
                className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 disabled:opacity-40 underline bg-transparent border-0 cursor-pointer p-0 flex items-center gap-0.5"
              >
                <KeyRound className="w-2.5 h-2.5" />
                <span>Verify OTP</span>
              </button>
            )}
            <button
              type="button"
              onClick={onCheckPhoneAvailability}
              disabled={!regPhone.trim() || phoneCheckStatus?.checking}
              className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 disabled:opacity-40 underline bg-transparent border-0 cursor-pointer p-0 ml-1"
            >
              {phoneCheckStatus?.checking ? '...' : 'Check'}
            </button>
          </div>
        </div>
        <input
          type="tel"
          required
          value={regPhone}
          onChange={(e) => {
            setRegPhone(e.target.value);
            setPhoneCheckStatus(null);
            setPhoneVerified(false);
          }}
          placeholder="07X XXXXXXX"
          className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition ${
            regPhone && !phoneVal.isValid ? 'border-rose-300' : 'border-slate-200'
          }`}
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1">
          Password (min 8 chars, mixed case, symbol)
        </label>
        <div className="relative">
          <input
            type={showRegPassword ? 'text' : 'password'}
            required
            value={regPassword}
            onChange={(e) => setRegPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition pr-10"
          />
          <button
            type="button"
            onClick={() => setShowRegPassword(!showRegPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer"
            tabIndex={-1}
          >
            {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        {/* Compact Password Strength Indicator */}
        {regPassword.length > 0 && (
          <div className="grid grid-cols-5 gap-1 mt-1.5 text-[9px] text-center font-bold">
            <span className={`py-0.5 rounded ${passChecks.length ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>8+ Chars</span>
            <span className={`py-0.5 rounded ${passChecks.upper ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>Upper</span>
            <span className={`py-0.5 rounded ${passChecks.lower ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>Lower</span>
            <span className={`py-0.5 rounded ${passChecks.number ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>Number</span>
            <span className={`py-0.5 rounded ${passChecks.symbol ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>Symbol</span>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting || !isPasswordStrong}
        className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer border-0 mt-2"
      >
        {isSubmitting ? (
          <span>Creating Account...</span>
        ) : (
          <>
            <UserPlus className="w-4 h-4 text-emerald-200" />
            <span>Create Account & Save Wishlist</span>
          </>
        )}
      </button>
    </form>
  );
};
