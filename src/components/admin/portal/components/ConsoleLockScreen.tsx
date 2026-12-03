import React, { useState } from 'react';
import { Lock, KeyRound, LogOut, ArrowRight, ShieldCheck, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { getRoleBadge } from '../../../../utils/rbac';

interface ConsoleLockScreenProps {
  userName?: string;
  userEmail?: string;
  userRole?: string;
  onUnlock: (password: string) => Promise<{ success: boolean; error?: string }>;
  onLogout: () => void;
  t?: (key: string) => string;
}

export const ConsoleLockScreen: React.FC<ConsoleLockScreenProps> = ({
  userName = 'Administrator',
  userEmail = '',
  userRole = 'MerchantAdmin',
  onUnlock,
  onLogout,
  t,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const roleBadge = getRoleBadge(userRole);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError(t?.('enter_password_error') || 'Please enter your password to unlock the console.');
      return;
    }
    setError('');
    setIsVerifying(true);

    try {
      const result = await onUnlock(password);
      if (!result.success) {
        setError(result.error || (t?.('incorrect_password') || 'Incorrect password.'));
        setPassword('');
      }
    } catch {
      setError(t?.('failed_verify_password') || 'Failed to verify password.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[120] flex items-center justify-center p-4 text-left animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-3xl max-w-md w-full p-7 sm:p-8 space-y-6 shadow-2xl border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="w-14 h-14 bg-indigo-50 border border-indigo-200 text-indigo-600 rounded-3xl flex items-center justify-center shadow-xs">
            <Lock className="w-7 h-7" />
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${roleBadge.badgeClass}`}>
            {roleBadge.label}
          </span>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            {t?.('console_locked') || 'Console Locked'}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {t?.('console_locked_desc') || 'Your workstation is secured. Enter your credentials to unlock and continue your admin session.'}
          </p>
        </div>

        {/* User Card */}
        <div className="flex items-center gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center uppercase">
            {userName.charAt(0) || 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-slate-900 break-words">{userName}</div>
            <div className="text-[11px] text-slate-500 break-all">{userEmail}</div>
          </div>
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              {t?.('account_password') || 'Account Password'}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoFocus
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder={t?.('enter_password_unlock') || 'Enter password to unlock'}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl py-3 pl-10 pr-10 focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-hidden transition"
              />
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isVerifying}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm py-3.5 px-4 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-md active:scale-98 disabled:opacity-50"
          >
            <span>{isVerifying ? (t?.('verifying_password') || 'Verifying Password...') : (t?.('unlock_console') || 'Unlock Console')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-400">{t?.('not_your_session') || 'Not your session?'}</span>
          <button
            type="button"
            onClick={onLogout}
            className="font-bold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t?.('sign_out_completely') || 'Sign Out Completely'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
