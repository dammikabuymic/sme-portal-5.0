import React, { useState } from 'react';
import { KeyRound, ShieldAlert, CheckCircle2, XCircle, ArrowRight, Lock, Eye, EyeOff } from 'lucide-react';
import { authFetchJson, formatAuthError } from '../../utils/authFetch';
import { checkClientPasswordWeakness } from '../customer/components/PasswordStrengthIndicator';

interface PasswordChangeScreenProps {
  token?: string;
  portalScope?: 'admin' | 'superadmin' | 'customer';
  isMandatory?: boolean;
  userEmail?: string;
  reason?: string;
  onSuccess: (newToken?: string, updatedUser?: any) => void;
  onCancel?: () => void;
}

export const PasswordChangeScreen: React.FC<PasswordChangeScreenProps> = ({
  token,
  portalScope,
  isMandatory = false,
  userEmail,
  reason,
  onSuccess,
  onCancel
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isMinLength = newPassword.length >= 8;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSymbol = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`#]/.test(newPassword);
  const isStrong = isMinLength && hasUpper && hasLower && hasNumber && hasSymbol;
  const weaknessError = newPassword.length > 0 ? checkClientPasswordWeakness(newPassword, { email: userEmail }) : null;
  const isMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const isDifferent = newPassword.length > 0 && currentPassword.length > 0 && newPassword !== currentPassword;
  const isFormValid = isStrong && !weaknessError && isMatch && isDifferent && currentPassword.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) {
      if (!isMinLength) {
        setError('New password must be at least 8 characters.');
        return;
      }
      if (!hasUpper || !hasLower || !hasNumber || !hasSymbol) {
        setError('New password must include uppercase, lowercase, a number, and a special symbol (!@#$%^&*).');
        return;
      }
      if (weaknessError) {
        setError(weaknessError);
        return;
      }
      if (!isDifferent) {
        setError('New password must be different from current password.');
        return;
      }
      if (!isMatch) {
        setError('New password and confirmation do not match.');
        return;
      }
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const resolvedBearer =
        token ||
        (portalScope === 'customer'
          ? sessionStorage.getItem('customerToken')
          : sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken')) ||
        '';
      const headers: Record<string, string> = {};
      if (resolvedBearer) {
        headers['Authorization'] = `Bearer ${resolvedBearer}`;
      }
      if (portalScope) {
        headers['X-Portal-Scope'] = portalScope;
      }

      const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/change-password', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
          ...(portalScope ? { portalScope } : {})
        })
      });

      if (!ok || !data?.success) {
        throw new Error(errorMessage || data?.error || 'Failed to update password.');
      }

      try {
        sessionStorage.setItem('last_active_timestamp', String(Date.now()));
        sessionStorage.removeItem('adminToken');
        sessionStorage.removeItem('token');
        if (data.token) {
          if (portalScope === 'customer') {
            sessionStorage.removeItem('csrlmpToken');
            sessionStorage.setItem('customerToken', data.token);
          } else {
            sessionStorage.removeItem('customerToken');
            sessionStorage.setItem('csrlmpToken', data.token);
          }
        }
      } catch {}

      onSuccess(data.token, data.user);
    } catch (err: any) {
      setError(formatAuthError(err, 'An error occurred while updating your password.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="password-change-modal-title"
      className="login-window-viewport fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md max-h-[88vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white text-center shrink-0">
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
            <KeyRound className="w-6 h-6 text-white" />
          </div>
          <h2 id="password-change-modal-title" className="text-xl font-bold tracking-tight">
            {isMandatory ? 'Mandatory Password Update' : 'Change Password'}
          </h2>
          <p className="text-xs text-emerald-100 mt-1">
            {reason || (isMandatory 
              ? 'To protect system integrity, a new password must be configured before accessing the dashboard.' 
              : 'Keep your account secure by setting a strong, unique password.')}
          </p>
          {userEmail && (
            <div className="mt-2 inline-block px-2.5 py-0.5 rounded-full bg-black/20 text-xs font-mono text-emerald-100">
              {userEmail}
            </div>
          )}
        </div>

        {/* Content with Right-Hand Vertical Scroller */}
        <form onSubmit={handleSubmit} className="login-window-scroll flex-1 min-h-0 p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                required
                className="w-full pl-9 pr-10 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((prev) => !prev)}
                aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                title={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border-0 bg-transparent p-1 cursor-pointer"
              >
                {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min. 8 characters)"
                required
                className="w-full pl-9 pr-10 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                title={showNewPassword ? 'Hide new password' : 'Show new password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border-0 bg-transparent p-1 cursor-pointer"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
                className="w-full pl-9 pr-10 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border-0 bg-transparent p-1 cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Password Policy Requirements Checklist */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
            <p className="font-semibold text-slate-600 dark:text-slate-400 text-[11px] uppercase tracking-wider">
              Security Requirements
            </p>
            <div className="flex items-center gap-2">
              {isMinLength ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span className={isMinLength ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500'}>
                At least 8 characters
              </span>
            </div>
            <div className="flex items-center gap-2">
              {hasUpper && hasLower && hasNumber && hasSymbol ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span className={hasUpper && hasLower && hasNumber && hasSymbol ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500'}>
                Uppercase, lowercase, number, and symbol (!@#$%^&*)
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isDifferent ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span className={isDifferent ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500'}>
                Different from current password
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isMatch ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span className={isMatch ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500'}>
                Passwords match
              </span>
            </div>
            {weaknessError && (
              <div className="flex items-start gap-2 text-amber-700 dark:text-amber-300 pt-1">
                <XCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>{weaknessError}</span>
              </div>
            )}
            <p className="text-[10px] text-slate-400 mt-1 italic">
              * Note: Passwords used within the last 1 year or breached/predictable patterns cannot be reused.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex gap-3">
            {!isMandatory && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={isSubmitting}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting || !isFormValid}
              className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-md shadow-emerald-700/20 flex items-center justify-center gap-2 transition-colors"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <span>{isMandatory ? 'Set Password & Continue' : 'Update Password'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
