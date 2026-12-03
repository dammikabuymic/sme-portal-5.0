import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { ForgotPasswordModal } from '../../auth/ForgotPasswordModal';

interface CustomerLoginFormProps {
  loginInput: string;
  setLoginInput: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  onLoginSubmit: (e: React.FormEvent) => void;
  onGoogleSignIn?: () => void;
  onForgotPassword?: () => void;
  t?: (key: string) => string;
}

export const CustomerLoginForm: React.FC<CustomerLoginFormProps> = ({
  loginInput,
  setLoginInput,
  loginPassword,
  setLoginPassword,
  onLoginSubmit,
  onGoogleSignIn,
  onForgotPassword,
  t
}) => {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const googleClientId = String((import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '').trim();
  const isGoogleSignInEnabled = Boolean(
    onGoogleSignIn &&
      googleClientId &&
      !googleClientId.toLowerCase().includes('placeholder') &&
      !googleClientId.toLowerCase().includes('your_')
  );
  const openForgotPassword = () => {
    if (onForgotPassword) {
      onForgotPassword();
    } else {
      setShowForgotPassword(true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Method 1: One-Click Google Profile (hidden until Google Auth API client ID is configured) */}
      {isGoogleSignInEnabled && (
        <>
          <div>
            <button
              type="button"
              id="customer-google-signin-btn"
              onClick={onGoogleSignIn}
              className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-xl border border-slate-300 hover:border-slate-400 shadow-2xs transition flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>One-Click Google Profile</span>
              <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded font-extrabold ml-1 bg-emerald-100 text-emerald-800">
                READY
              </span>
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink mx-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">{tr('or_customer_password', 'or Customer Password')}</span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>
        </>
      )}

      {/* Customer Login Form */}
      <form onSubmit={onLoginSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
            {tr('login_email_or_phone', 'Customer Email Address')}
          </label>
          <input
            type="text"
            id="customer-login-identifier"
            value={loginInput}
            onChange={(e) => setLoginInput(e.target.value)}
            placeholder="customer@example.com"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck="false"
            className="w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 font-medium"
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">{tr('login_password', 'Customer Password')}</label>
            <button
              type="button"
              onClick={openForgotPassword}
              className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 bg-transparent border-0 cursor-pointer p-0"
            >
              {tr('forgot_password_btn', 'Forgot Password?')}
            </button>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              id="customer-login-password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Enter your account password"
              className="w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xl pl-3 pr-10 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 font-medium"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border-0 bg-transparent p-1 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          id="customer-login-submit-btn"
          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-2xs transition border-0 cursor-pointer flex items-center justify-center gap-2"
        >
          <span>{tr('login_submit_btn', 'Sign In as Customer')}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {!onForgotPassword && (
        <ForgotPasswordModal
          isOpen={showForgotPassword}
          portalType="customer"
          initialEmail={loginInput}
          onClose={() => setShowForgotPassword(false)}
          onSuccess={() => {
            setShowForgotPassword(false);
          }}
        />
      )}
    </div>
  );
};
