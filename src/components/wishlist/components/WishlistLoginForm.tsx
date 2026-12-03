import React, { useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { ForgotPasswordModal } from '../../auth/ForgotPasswordModal';

interface WishlistLoginFormProps {
  loginEmail: string;
  setLoginEmail: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  showLoginPassword: boolean;
  setShowLoginPassword: (val: boolean) => void;
  isSubmitting: boolean;
  onLoginSubmit: (e: React.FormEvent) => void;
  onSwitchToRegister?: () => void;
}

export const WishlistLoginForm: React.FC<WishlistLoginFormProps> = ({
  loginEmail,
  setLoginEmail,
  loginPassword,
  setLoginPassword,
  showLoginPassword,
  setShowLoginPassword,
  isSubmitting,
  onLoginSubmit,
  onSwitchToRegister
}) => {
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  return (
    <>
      <form onSubmit={onLoginSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
            Email Address or Username
          </label>
          <input
            type="text"
            required
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            placeholder="e.g. customer@example.com"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck="false"
            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Password
            </label>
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
              type={showLoginPassword ? 'text' : 'password'}
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition pr-10"
            />
            <button
              type="button"
              onClick={() => setShowLoginPassword(!showLoginPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer"
              tabIndex={-1}
            >
              {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer border-0 mt-2"
        >
          {isSubmitting ? (
            <span>Verifying...</span>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Sign In & Save Wishlist</span>
            </>
          )}
        </button>

        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => setShowForgotPassword(true)}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline bg-transparent border-0 cursor-pointer inline-flex items-center gap-1"
          >
            <span>Forgot Password? Reset via OTP</span>
          </button>
        </div>
      </form>

      <ForgotPasswordModal
        isOpen={showForgotPassword}
        portalType="customer"
        initialEmail={loginEmail}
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
