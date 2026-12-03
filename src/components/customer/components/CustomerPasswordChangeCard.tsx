import React, { useState } from 'react';
import { ShieldCheck, KeyRound, Lock, CheckCircle2, XCircle, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { checkPasswordCriteria } from './PasswordStrengthIndicator';
import { ForgotPasswordModal } from '../../auth/ForgotPasswordModal';
import { authFetchJson, formatAuthError } from '../../../utils/authFetch';

interface CustomerPasswordChangeCardProps {
  customerEmail: string;
  embedded?: boolean;
}

export const CustomerPasswordChangeCard: React.FC<CustomerPasswordChangeCardProps> = ({ customerEmail, embedded = false }) => {
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const passChecks = checkPasswordCriteria(newPassword);
  const isPassStrong = passChecks.length && passChecks.upper && passChecks.lower && passChecks.number && passChecks.symbol;
  const isMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const isDifferent = newPassword.length > 0 && currentPassword.length > 0 && newPassword !== currentPassword;
  const isPasswordFormValid = isPassStrong && isMatch && isDifferent && currentPassword.length > 0;

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!isPasswordFormValid) {
      if (!isPassStrong) {
        setPasswordError('New password must satisfy all security requirements below.');
        return;
      }
      if (!isDifferent) {
        setPasswordError('New password must be different from your current password.');
        return;
      }
      if (!isMatch) {
        setPasswordError('New password and confirmation do not match.');
        return;
      }
      return;
    }

    setIsSubmittingPassword(true);
    try {
      const headers: Record<string, string> = {
        'X-Portal-Scope': 'customer'
      };
      const customerToken = typeof window !== 'undefined' ? sessionStorage.getItem('customerToken') : null;
      if (customerToken) {
        headers['Authorization'] = `Bearer ${customerToken}`;
      }
      const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/change-password', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
          portalScope: 'customer'
        })
      });

      if (!ok || !data?.success) {
        setPasswordError(errorMessage || data?.error || 'Failed to change password. Please check your current password.');
      } else {
        if (data.token) {
          try { sessionStorage.setItem('customerToken', data.token); } catch {}
        }
        setPasswordSuccess('Password successfully updated! Your new password is now active.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          setIsChangingPassword(false);
          setPasswordSuccess(null);
        }, 3000);
      }
    } catch (err: any) {
      setPasswordError(formatAuthError(err, 'Network error occurred while updating password.'));
    } finally {
      setIsSubmittingPassword(false);
    }
  };

  return (
    <div className={embedded ? '' : 'mt-4 pt-4 border-t border-slate-100 dark:border-slate-800'}>
      {!isChangingPassword ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Account Security & Password</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Update your password or recover account access</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsChangingPassword(true);
              setPasswordError(null);
              setPasswordSuccess(null);
            }}
            className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-700 dark:hover:text-emerald-300 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-200 dark:hover:border-emerald-800 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full self-start sm:self-auto"
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span>Change Password</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleChangePasswordSubmit} className="space-y-3 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-700 pb-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">Update Account Password</h4>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsChangingPassword(false);
                setPasswordError(null);
                setPasswordSuccess(null);
              }}
              className="text-xs text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer font-bold"
            >
              Cancel
            </button>
          </div>

          {passwordError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-800 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{passwordError}</span>
            </div>
          )}

          {passwordSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2 text-xs text-emerald-800 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <label className="block text-xs font-bold text-slate-700">
                Current Password *
              </label>
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-transparent border-0 cursor-pointer p-0 underline whitespace-normal text-left"
              >
                Forgot your password?
              </button>
            </div>
            <div className="relative">
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your current password"
                className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-10 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 font-mono"
              />
              <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((prev) => !prev)}
                aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                title={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent p-1 cursor-pointer"
              >
                {showCurrentPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-10 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 font-mono"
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
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-10 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 font-mono"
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
          </div>

          {/* Security Policy Checklist */}
          <div className="p-3 bg-white rounded-xl border border-slate-200/80 space-y-1.5 text-xs">
            <p className="font-bold text-slate-700 text-[10px] uppercase tracking-wider">
              Password Security Checklist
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

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200/60">
            <button
              type="button"
              onClick={() => {
                setIsChangingPassword(false);
                setPasswordError(null);
                setPasswordSuccess(null);
              }}
              className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold border-0 cursor-pointer transition whitespace-normal break-words max-w-full"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingPassword || !isPasswordFormValid}
              className="px-4 py-2 bg-emerald-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 border-0 cursor-pointer flex items-center gap-1.5 transition shadow-xs whitespace-normal break-words max-w-full"
            >
              {isSubmittingPassword ? (
                <>
                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Update Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Profile Password Reset via Recovery Modal */}
      <ForgotPasswordModal
        isOpen={showForgotPassword}
        portalType="customer"
        initialEmail={customerEmail}
        onClose={() => setShowForgotPassword(false)}
        onSuccess={(newToken) => {
          if (newToken) {
            try { sessionStorage.setItem('customerToken', newToken); } catch {}
          }
          setShowForgotPassword(false);
          setIsChangingPassword(false);
          setPasswordSuccess('Password reset completed successfully.');
        }}
      />
    </div>
  );
};

export default CustomerPasswordChangeCard;
