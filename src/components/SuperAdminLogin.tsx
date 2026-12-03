import React, { useState } from 'react';
import { ShieldCheck, Lock, User, Terminal, HelpCircle, X, Eye, EyeOff } from 'lucide-react';
import { PasswordChangeScreen } from './auth/PasswordChangeScreen';
import { ForgotPasswordModal } from './auth/ForgotPasswordModal';
import { authFetchJson, formatAuthError } from '../utils/authFetch';

interface SuperAdminLoginProps {
  onLogin?: () => void;
  onLoginSuccess?: () => void;
  onCancel?: () => void;
  db?: any;
  renderLocal?: any;
}

export default function SuperAdminLogin({ onLogin, onLoginSuccess, onCancel }: SuperAdminLoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [pendingChangePassword, setPendingChangePassword] = useState<{
    token?: string;
    user: any;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const email = username.trim().toLowerCase();
      const p = password;

      const { ok, data, errorMessage } = await authFetchJson('/api/v1/csrlmp/auth', {
        method: 'POST',
        body: JSON.stringify({ email, password: p, portalScope: 'superadmin' })
      });

      if (ok && data?.success && data.user?.role === 'SuperAdmin') {
        if (data.user?.mustChangePassword) {
          if (data.token) {
            try { sessionStorage.setItem('csrlmpToken', data.token); } catch {}
          }
          setPendingChangePassword({
            token: data.token,
            user: data.user
          });
          return;
        }

        sessionStorage.removeItem('logged_customer');
        sessionStorage.removeItem('customerToken');
        sessionStorage.removeItem('adminToken');
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('isAdminLoggedIn');
        sessionStorage.removeItem('admin_portal_active');
        if (data.token) {
          sessionStorage.setItem('csrlmpToken', data.token);
        }
        sessionStorage.setItem('isSuperAdminLoggedIn', 'true');
        sessionStorage.setItem('superadmin_portal_active', 'true');
        sessionStorage.setItem('csrlmpLicensePlan', 'SuperAdmin');
        sessionStorage.setItem('currentUser', JSON.stringify(data.user));
        sessionStorage.setItem('last_active_timestamp', String(Date.now()));
        onLogin?.();
        onLoginSuccess?.();
      } else {
        setError(errorMessage || data?.error || 'Access Denied: Invalid Super Admin passphrase or unauthorized role.');
      }
    } catch (err: any) {
      setError(formatAuthError(err, 'Connection to authentication authority failed.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordChangeComplete = (newToken?: string, updatedUserFromApi?: any) => {
    const mergedUser = updatedUserFromApi || pendingChangePassword?.user;
    if (mergedUser?.role !== 'SuperAdmin') {
      setPendingChangePassword(null);
      setError('Access Denied: Only Platform Super Admin accounts may access this console.');
      return;
    }
    sessionStorage.removeItem('logged_customer');
    sessionStorage.removeItem('customerToken');
    sessionStorage.removeItem('adminToken');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('isAdminLoggedIn');
    sessionStorage.removeItem('admin_portal_active');
    const resolvedToken = newToken || pendingChangePassword?.token || sessionStorage.getItem('csrlmpToken');
    if (resolvedToken) {
      sessionStorage.setItem('csrlmpToken', resolvedToken);
    }
    sessionStorage.setItem('isSuperAdminLoggedIn', 'true');
    sessionStorage.setItem('superadmin_portal_active', 'true');
    sessionStorage.setItem('csrlmpLicensePlan', 'SuperAdmin');
    const updatedUser = { ...mergedUser, mustChangePassword: false };
    sessionStorage.setItem('currentUser', JSON.stringify(updatedUser));
    sessionStorage.setItem('last_active_timestamp', String(Date.now()));
    setPendingChangePassword(null);
    onLogin?.();
    onLoginSuccess?.();
  };

  if (pendingChangePassword) {
    return (
      <PasswordChangeScreen
        token={pendingChangePassword.token}
        portalScope="superadmin"
        isMandatory={true}
        userEmail={pendingChangePassword.user?.email}
        reason={pendingChangePassword.user?.passwordExpired ? 'Your Super Admin password has expired according to system policy.' : 'A new personal password is required for your first Super Admin login.'}
        onSuccess={handlePasswordChangeComplete}
      />
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="superadmin-login-modal-title"
      className="login-window-viewport flex-1 flex items-center justify-center bg-slate-900 min-h-screen p-3 sm:p-6 font-sans"
    >
      <div className="w-full max-w-md max-h-[88vh] flex flex-col bg-slate-950 rounded-2xl shadow-2xl border border-slate-800/80 overflow-hidden animate-fade-in text-left">
        {/* Header Bar */}
        <div className="bg-indigo-950 px-5 sm:px-6 py-5 sm:py-6 border-b border-indigo-900/50 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 text-left">
            <div className="p-2.5 bg-indigo-600 rounded-lg text-white">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 id="superadmin-login-modal-title" className="text-base font-bold tracking-tight">Super Admin Provisioning Console</h2>
              <p className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-widest mt-0.5">Authoritative IAM Layer</p>
            </div>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="p-1.5 hover:bg-indigo-900/50 text-slate-400 hover:text-white rounded-full transition cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-500"
              aria-label="Close"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          )}
        </div>

        {/* Form Body with Right-Hand Vertical Scroller */}
        <form onSubmit={handleSubmit} className="login-window-scroll login-window-scroll-dark flex-1 min-h-0 p-4 sm:p-6 space-y-4 sm:space-y-5">
          {error && (
            <div className="p-3.5 bg-rose-950/40 border border-rose-800/80 text-rose-300 text-xs rounded-xl font-medium flex items-center gap-2" role="alert">
              <span>⚠️</span>
              <p>{error}</p>
            </div>
          )}

          {/* Console Notice */}
          <div className="p-3.5 sm:p-4 bg-indigo-950/30 border border-indigo-900/40 rounded-xl text-[11px] text-indigo-300 leading-relaxed font-medium">
            <p className="flex items-center gap-1.5 uppercase font-bold text-indigo-400 mb-1">
              <Terminal className="w-3.5 h-3.5" /> AUTHORITATIVE DATABASE IAM
            </p>
            You are accessing the Central Deployment console. Standard admins cannot access this console, and Super Admin credentials cannot view shop operations.
          </div>

          {/* Super Admin Username Input */}
          <div className="space-y-1.5">
            <label htmlFor="superadmin-user-id" className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">Superadmin User ID or Email</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 text-slate-500 w-4 h-4" />
              <input
                id="superadmin-user-id"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="superadmin@example.com"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
              />
            </div>
          </div>

          {/* Super Admin Passphrase Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="superadmin-password" className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">Passphrase / Key</label>
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 bg-transparent border-0 cursor-pointer p-0"
              >
                Emergency Recovery?
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 text-slate-500 w-4 h-4" />
              <input
                id="superadmin-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Super Admin Passphrase"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-10 py-2.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide passphrase' : 'Show passphrase'}
                title={showPassword ? 'Hide passphrase' : 'Show passphrase'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 border-0 bg-transparent p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-indigo-650 hover:bg-indigo-700 bg-indigo-600 text-white font-bold text-xs py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-lg hover:shadow-indigo-900/30"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Verifying Authoritative IAM Credentials...
              </span>
            ) : (
              <span>Unlock System Provisioning Console</span>
            )}
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-white font-bold text-xs py-2.5 rounded-xl transition cursor-pointer border border-slate-800 flex items-center justify-center gap-2"
            >
              ← Cancel / Return to Storefront
            </button>
          )}
        </form>
      </div>

      <ForgotPasswordModal
        isOpen={showForgotPassword}
        portalType="superadmin"
        initialEmail={username.trim()}
        onClose={() => setShowForgotPassword(false)}
        onSuccess={async (newToken) => {
          setShowForgotPassword(false);
          try {
            const headers: Record<string, string> = {};
            if (newToken) headers.Authorization = `Bearer ${newToken}`;
            const { ok, data: meJson } = await authFetchJson('/api/v1/auth/me?portalScope=superadmin', {
              headers,
              retryOnNetworkError: true
            });
            if (ok && meJson?.success && meJson.user?.role === 'SuperAdmin') {
              if (meJson.user.mustChangePassword) {
                setPendingChangePassword({ token: newToken, user: meJson.user });
                return;
              }
              sessionStorage.removeItem('logged_customer');
              sessionStorage.removeItem('customerToken');
              sessionStorage.removeItem('adminToken');
              sessionStorage.removeItem('token');
              sessionStorage.removeItem('isAdminLoggedIn');
              sessionStorage.removeItem('admin_portal_active');
              if (newToken) sessionStorage.setItem('csrlmpToken', newToken);
              sessionStorage.setItem('isSuperAdminLoggedIn', 'true');
              sessionStorage.setItem('superadmin_portal_active', 'true');
              sessionStorage.setItem('csrlmpLicensePlan', 'SuperAdmin');
              sessionStorage.setItem('currentUser', JSON.stringify(meJson.user));
              sessionStorage.setItem('last_active_timestamp', String(Date.now()));
              onLogin?.();
              onLoginSuccess?.();
            } else {
              setError('Please sign in with your newly reset Super Admin passphrase.');
            }
          } catch {
            setError('Please sign in with your newly reset Super Admin passphrase.');
          }
        }}
      />
    </div>
  );
}
