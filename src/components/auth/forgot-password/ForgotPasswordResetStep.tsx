import React, { useState } from 'react';
import { KeyRound, Lock, CheckCircle2, XCircle, Eye, EyeOff } from 'lucide-react';

interface PasswordCriteriaResult {
  length: boolean;
  upper: boolean;
  lower: boolean;
  number: boolean;
  symbol: boolean;
}

interface ForgotPasswordResetStepProps {
  newPassword: string;
  setNewPassword: (val: string) => void;
  confirmPassword: string;
  setConfirmPassword: (val: string) => void;
  passChecks: PasswordCriteriaResult;
  isPassStrong: boolean;
  isMatch: boolean;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const ForgotPasswordResetStep: React.FC<ForgotPasswordResetStepProps> = ({
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  passChecks,
  isPassStrong,
  isMatch,
  loading,
  onSubmit
}) => {
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1">
          New Password *
        </label>
        <div className="relative">
          <input
            type={showNewPassword ? 'text' : 'password'}
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min. 8 characters"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-10 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-600 font-mono font-medium"
            style={{ color: '#0f172a', backgroundColor: '#f8fafc' }}
          />
          <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <button
            type="button"
            onClick={() => setShowNewPassword((prev) => !prev)}
            aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
            title={showNewPassword ? 'Hide new password' : 'Show new password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent p-1 cursor-pointer"
          >
            {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1">
          Confirm New Password *
        </label>
        <div className="relative">
          <input
            type={showConfirmPassword ? 'text' : 'password'}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-10 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-600 font-mono font-medium"
            style={{ color: '#0f172a', backgroundColor: '#f8fafc' }}
          />
          <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
            title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent p-1 cursor-pointer"
          >
            {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Password Requirements Checklist */}
      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5 text-xs">
        <p className="font-bold text-slate-700 text-[10px] uppercase tracking-wider">
          Security Checklist
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <div className="flex items-center gap-1.5">
            {passChecks.length ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            )}
            <span className={passChecks.length ? 'text-emerald-700 font-bold' : 'text-slate-500'}>
              At least 8 characters
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {passChecks.upper && passChecks.lower ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            )}
            <span className={passChecks.upper && passChecks.lower ? 'text-emerald-700 font-bold' : 'text-slate-500'}>
              Upper (A-Z) & Lower (a-z)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {passChecks.number && passChecks.symbol ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            )}
            <span className={passChecks.number && passChecks.symbol ? 'text-emerald-700 font-bold' : 'text-slate-500'}>
              Number & Special Symbol
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {isMatch ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            )}
            <span className={isMatch ? 'text-emerald-700 font-bold' : 'text-slate-500'}>
              Passwords match
            </span>
          </div>
        </div>
        <p className="text-[10px] text-slate-400 mt-1 italic">
          * Note: Passwords used within the last 1 year cannot be reused.
        </p>
      </div>

      <button
        type="submit"
        disabled={loading || !isPassStrong || !isMatch}
        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-xs border-0"
      >
        {loading ? (
          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <>
            <KeyRound className="w-3.5 h-3.5" />
            <span>Reset Password & Finish</span>
          </>
        )}
      </button>
    </form>
  );
};
