import React, { useState } from 'react';
import { Eye, EyeOff, LogIn, ExternalLink } from 'lucide-react';
import { ForgotPasswordModal } from '../../auth/ForgotPasswordModal';

interface CheckoutCustomerLoginFormProps {
  loginIdentifier: string;
  setLoginIdentifier: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  showPassword: boolean;
  setShowPassword: (val: boolean) => void;
  loading: boolean;
  onLoginSubmit: (e: React.FormEvent) => void;
  onSwitchToRegister: () => void;
  onRedirectToDashboard?: () => void;
}

export const CheckoutCustomerLoginForm: React.FC<CheckoutCustomerLoginFormProps> = ({
  loginIdentifier,
  setLoginIdentifier,
  loginPassword,
  setLoginPassword,
  showPassword,
  setShowPassword,
  loading,
  onLoginSubmit,
  onSwitchToRegister,
  onRedirectToDashboard
}) => {
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  return (
    <>
      <form onSubmit={onLoginSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
            Registered Email, Phone, or Username
          </label>
          <input
            type="text"
            required
            value={loginIdentifier}
            onChange={e => setLoginIdentifier(e.target.value)}
            placeholder="Enter your email, phone, or username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck="false"
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-slate-800"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">Password</label>
            <button
              type="button"
              onClick={() => setShowForgotPassword(true)}
              className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 bg-transparent border-0 cursor-pointer p-0"
            >
              Forgot Password?
            </button>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={loginPassword}
              onChange={e => setLoginPassword(e.target.value)}
              placeholder="Enter your customer account password"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-slate-800"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 border-0 bg-transparent p-1 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-xs sm:text-sm rounded-xl transition shadow-md flex items-center justify-center gap-2 border-0 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            <span>Log In & Confirm Order</span>
          </button>
        </div>

        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => setShowForgotPassword(true)}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline bg-transparent border-0 cursor-pointer inline-flex items-center gap-1"
          >
            <span>Forgot Password? Reset via OTP</span>
          </button>
        </div>

        <div className="pt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100">
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="text-emerald-700 hover:text-emerald-800 font-semibold border-0 bg-transparent cursor-pointer p-0"
          >
            Need to create a new account instead?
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

      <ForgotPasswordModal
        isOpen={showForgotPassword}
        portalType="customer"
        initialEmail={loginIdentifier.includes('@') ? loginIdentifier : ''}
        onClose={() => setShowForgotPassword(false)}
        onSuccess={(newToken) => {
          if (newToken) {
            try { sessionStorage.setItem('customerToken', newToken); } catch {}
          }
          setShowForgotPassword(false);
        }}
      />
    </>
  );
};
