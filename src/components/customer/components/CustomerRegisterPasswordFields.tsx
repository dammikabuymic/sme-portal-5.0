import React from 'react';
import { ArrowRight, Eye, EyeOff, CheckCircle2, AlertCircle, KeyRound } from 'lucide-react';
import { PasswordCriteria, PasswordStrengthIndicator } from './PasswordStrengthIndicator';
import { ChannelVerificationStatus } from './CustomerRegisterForm';

interface CustomerRegisterPasswordAndWhatsappProps {
  regPhone: string;
  regWhatsapp: string;
  setRegWhatsapp?: (val: string) => void;
  isWhatsappSameAsMobile: boolean;
  setIsWhatsappSameAsMobile?: (val: boolean) => void;
  regPassword: string;
  setRegPassword: (val: string) => void;
  regConfirmPassword: string;
  setRegConfirmPassword?: (val: string) => void;
  showRegPassword: boolean;
  setShowRegPassword: (val: boolean) => void;
  waVal: { isValid: boolean; error?: string };
  effectiveWhatsapp: string;
  passChecks: PasswordCriteria;
  isPasswordStrong: boolean;
  verifiedChannels: ChannelVerificationStatus;
  onStartOtp: (dest: string, type: 'mobile' | 'whatsapp' | 'email') => void;
  submitDisabled: boolean;
  tr: (key: string, fallback: string) => string;
}

export const CustomerRegisterPasswordAndWhatsapp: React.FC<CustomerRegisterPasswordAndWhatsappProps> = ({
  regPhone,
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
  waVal,
  effectiveWhatsapp,
  passChecks,
  isPasswordStrong,
  verifiedChannels,
  onStartOtp,
  submitDisabled,
  tr
}) => (
  <>
    <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 space-y-2">
      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={isWhatsappSameAsMobile}
          onChange={(e) => {
            const checked = e.target.checked;
            if (setIsWhatsappSameAsMobile) setIsWhatsappSameAsMobile(checked);
            if (checked && setRegWhatsapp) {
              setRegWhatsapp(regPhone);
            }
          }}
          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-600 cursor-pointer"
        />
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
          WhatsApp number is the same as Mobile number
        </span>
      </label>

      {!isWhatsappSameAsMobile && (
        <div className="pt-1.5 animate-in fade-in slide-in-from-top-1">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              WhatsApp Number *
            </label>
            {verifiedChannels.whatsapp ? (
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                Verified
              </span>
            ) : effectiveWhatsapp && waVal.isValid && (
              <button
                type="button"
                onClick={() => onStartOtp(effectiveWhatsapp, 'whatsapp')}
                className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 cursor-pointer flex items-center gap-1"
              >
                <KeyRound className="w-2.5 h-2.5 text-amber-500" />
                Verify via WhatsApp
              </button>
            )}
          </div>
          <input
            type="tel"
            required={!isWhatsappSameAsMobile}
            value={regWhatsapp}
            onChange={(e) => setRegWhatsapp && setRegWhatsapp(e.target.value)}
            placeholder="e.g. 0779876543"
            className={`w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
              effectiveWhatsapp && !waVal.isValid ? 'border-rose-300 ring-1 ring-rose-300' : 'border-slate-300 dark:border-slate-700'
            }`}
          />
          {effectiveWhatsapp && !waVal.isValid && (
            <p className="text-[10px] font-bold text-rose-600 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              {waVal.error}
            </p>
          )}
        </div>
      )}
    </div>

    <div>
      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
        Create Password *
      </label>
      <div className="relative">
        <input
          type={showRegPassword ? 'text' : 'password'}
          value={regPassword}
          onChange={(e) => setRegPassword(e.target.value)}
          placeholder="Enter strong password"
          className="w-full bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-xl pl-3 pr-8 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 font-medium"
          required
          minLength={8}
        />
        <button
          type="button"
          onClick={() => setShowRegPassword(!showRegPassword)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 border-0 bg-transparent p-0.5 cursor-pointer"
        >
          {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>

    <div>
      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
        Confirm Password *
      </label>
      <div className="relative">
        <input
          type={showRegPassword ? 'text' : 'password'}
          value={regConfirmPassword}
          onChange={(e) => setRegConfirmPassword && setRegConfirmPassword(e.target.value)}
          placeholder="Re-enter password to confirm"
          className={`w-full bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border rounded-xl pl-3 pr-8 py-2 text-xs focus:outline-none focus:ring-1 font-medium ${
            regConfirmPassword && regConfirmPassword !== regPassword
              ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/20 dark:bg-rose-950/20'
              : regConfirmPassword && regConfirmPassword === regPassword
              ? 'border-emerald-500 focus:ring-emerald-600 bg-emerald-50/20 dark:bg-emerald-950/20'
              : 'border-slate-200 dark:border-slate-700 focus:ring-emerald-600'
          }`}
          required
          minLength={8}
        />
      </div>
      {regConfirmPassword && regConfirmPassword !== regPassword && (
        <p className="text-[10px] font-bold text-rose-600 mt-1 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 shrink-0" />
          Passwords do not match.
        </p>
      )}
      {regConfirmPassword && regConfirmPassword === regPassword && (
        <p className="text-[10px] font-bold text-emerald-600 mt-1 flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          Passwords match.
        </p>
      )}
    </div>

    <PasswordStrengthIndicator checks={passChecks} isStrong={isPasswordStrong} />

    <button
      type="submit"
      disabled={submitDisabled}
      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-2xs transition border-0 cursor-pointer flex items-center justify-center gap-2"
    >
      <span>{tr('register_submit_btn', 'Create Customer Account')}</span>
      <ArrowRight className="w-4 h-4" />
    </button>
  </>
);
