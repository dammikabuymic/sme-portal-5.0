import React, { useState } from 'react';
import { ShieldAlert, Lock, Mail, Check, Globe, HelpCircle, X, KeyRound, Eye, EyeOff } from 'lucide-react';
import { StoreDatabase } from '../types';
import { PasswordChangeScreen } from './auth/PasswordChangeScreen';
import { ForgotPasswordModal } from './auth/ForgotPasswordModal';
import { authFetchJson, formatAuthError } from '../utils/authFetch';
import { isAdminPortalRole } from '../utils/rbac';

interface AdminLoginOverlayProps {
  db: StoreDatabase;
  onLogin?: (selectedDefaultLang: 'en' | 'si' | 'ta') => void;
  onLoginSuccess?: (user?: any, selectedLang?: 'en' | 'si' | 'ta') => void;
  onCancel?: () => void;
  onClose?: () => void;
  renderLocal?: any;
}

export default function AdminLoginOverlay({ db, onLogin, onLoginSuccess, onCancel, onClose, renderLocal }: AdminLoginOverlayProps) {
  const handleClose = () => {
    if (onCancel) onCancel();
    if (onClose) onClose();
  };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedLang, setSelectedLang] = useState<'en' | 'si' | 'ta'>(() => {
    try {
      const saved = sessionStorage.getItem('admin_session_lang') as 'en' | 'si' | 'ta' | null;
      return saved || db.config.adminDefaultLanguage || 'si';
    } catch {
      return db.config.adminDefaultLanguage || 'si';
    }
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [pendingChangePassword, setPendingChangePassword] = useState<{
    token?: string;
    user: any;
  } | null>(null);

  const completeAdminSessionLogin = (data: any) => {
    const userRole = data.user?.role;
    if (!isAdminPortalRole(userRole)) {
      setError(
        userRole === 'SuperAdmin'
          ? 'Access Restricted: Super Admin accounts must sign in through the dedicated Super Admin Console.'
          : 'Access Restricted: Only Merchant Administrator or Store Staff accounts may access the Admin Console.'
      );
      return;
    }

    if (data.user?.mustChangePassword) {
      if (data.token) {
        try { sessionStorage.setItem('csrlmpToken', data.token); } catch {}
      }
      // Mandatory first-login or expired password change required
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
    sessionStorage.removeItem('isSuperAdminLoggedIn');
    sessionStorage.removeItem('superadmin_portal_active');
    sessionStorage.setItem('admin_session_lang', selectedLang);
    sessionStorage.setItem('admin_portal_active', 'true');
    sessionStorage.setItem('isAdminLoggedIn', 'true');
    if (data.token) {
      sessionStorage.setItem('csrlmpToken', data.token);
    }
    sessionStorage.setItem('csrlmpLicensePlan', userRole);
    sessionStorage.setItem('currentUser', JSON.stringify(data.user));
    sessionStorage.setItem('last_active_timestamp', String(Date.now()));
    if (onLogin) onLogin(selectedLang);
    if (onLoginSuccess) onLoginSuccess(data.user, selectedLang);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const { ok, data, errorMessage } = await authFetchJson('/api/v1/csrlmp/auth', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password, portalScope: 'admin' })
      });

      if (ok && data?.success && data.user) {
        completeAdminSessionLogin(data);
      } else {
        setError(errorMessage || data?.error || 'Authentication rejected by Authoritative IAM Service.');
      }
    } catch (err: any) {
      console.error('[IAM Auth Connect Error]:', err);
      setError(formatAuthError(err, 'Connection to authentication server failed. Please check network connectivity.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordChangeComplete = (newToken?: string, updatedUserFromApi?: any) => {
    const mergedSource = updatedUserFromApi || pendingChangePassword?.user;
    const updatedUser = mergedSource ? { ...mergedSource, mustChangePassword: false } : null;
    if (!updatedUser || !isAdminPortalRole(updatedUser.role)) {
      setPendingChangePassword(null);
      setError('Access Restricted: Only Merchant Administrator or Store Staff accounts may access this portal.');
      return;
    }
    sessionStorage.removeItem('logged_customer');
    sessionStorage.removeItem('customerToken');
    sessionStorage.removeItem('adminToken');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('isSuperAdminLoggedIn');
    sessionStorage.removeItem('superadmin_portal_active');
    const resolvedToken = newToken || pendingChangePassword?.token || sessionStorage.getItem('csrlmpToken');
    if (resolvedToken) {
      sessionStorage.setItem('csrlmpToken', resolvedToken);
    }
    sessionStorage.setItem('admin_session_lang', selectedLang);
    sessionStorage.setItem('admin_portal_active', 'true');
    sessionStorage.setItem('isAdminLoggedIn', 'true');
    sessionStorage.setItem('csrlmpLicensePlan', updatedUser.role);
    sessionStorage.setItem('currentUser', JSON.stringify(updatedUser));
    sessionStorage.setItem('last_active_timestamp', String(Date.now()));
    setPendingChangePassword(null);
    if (onLogin) onLogin(selectedLang);
    if (onLoginSuccess) onLoginSuccess(updatedUser, selectedLang);
  };

  // Close on Escape key only when mandatory password change or recovery modal is not active
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingChangePassword && !showForgotPassword) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingChangePassword, showForgotPassword]);

  if (pendingChangePassword) {
    return (
      <PasswordChangeScreen
        token={pendingChangePassword.token}
        portalScope="admin"
        isMandatory={true}
        userEmail={pendingChangePassword.user?.email}
        reason={pendingChangePassword.user?.passwordExpired ? 'Your password has expired according to system policy.' : 'A new personal password is required for your first login.'}
        onSuccess={handlePasswordChangeComplete}
      />
    );
  }

  return (
    <div 
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-modal-title"
      className="login-window-viewport flex-1 flex items-center justify-center bg-slate-100/50 dark:bg-slate-950/60 p-3 sm:p-6 min-h-[80vh]"
    >
      <div className="w-full max-w-md max-h-[88vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden animate-fade-in text-left">
        {/* Header Bar */}
        <div className="bg-slate-900 px-5 sm:px-6 py-4 sm:py-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 text-left">
            <div className="p-2 bg-emerald-600 rounded-lg text-white">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 id="admin-login-modal-title" className="text-sm sm:text-base font-bold">
                {selectedLang === 'si' ? 'පරිපාලක පුවරු ආරක්ෂාව (Admin Console)' : selectedLang === 'ta' ? 'நிர்வாகப் பலகை பாதுகாப்பு (Admin Console)' : 'Admin Console Security'}
              </h2>
              <p className="text-[10px] text-slate-300 font-semibold uppercase tracking-wider">
                {selectedLang === 'si' ? 'අධිකාරී IAM ප්‍රවේශය (Authoritative IAM Access)' : selectedLang === 'ta' ? 'அங்கீகரிக்கப்பட்ட IAM அணுகல் (Authoritative IAM Access)' : 'Authoritative IAM Access'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            id="close-admin-login-overlay-btn"
            className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-white rounded-full transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500"
            aria-label="Close"
            title="Return to Storefront"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Form Body with Right-Hand Vertical Scroller */}
        <form onSubmit={handleSubmit} className="login-window-scroll flex-1 min-h-0 p-4 sm:p-6 space-y-4 sm:space-y-5">
          {error && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs rounded-xl font-semibold flex items-center gap-2" role="alert">
              <span>⚠️</span>
              <p>{error}</p>
            </div>
          )}

          {/* Admin Email Input */}
          <div className="space-y-1.5">
            <label htmlFor="admin-login-email" className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              {selectedLang === 'si' ? 'කාර්ය මණ්ඩල විද්‍යුත් තැපෑල (Staff Email)' : selectedLang === 'ta' ? 'பணியாளர் மின்னஞ்சல் முகவரி (Staff Email)' : 'Staff Email Address'}
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 text-slate-400 dark:text-slate-500 w-4 h-4" />
              <input
                id="admin-login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@example.com"
                className="w-full bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white dark:focus:bg-slate-800"
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="admin-login-password" className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                {selectedLang === 'si' ? 'ප්‍රවේශ මුරපදය (Access Password)' : selectedLang === 'ta' ? 'அணுகல் கடவுச்சொல் (Access Password)' : 'Access Password'}
              </label>
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 bg-transparent border-0 cursor-pointer p-0"
              >
                {selectedLang === 'si' ? 'මුරපදය අමතකද? (Forgot Password?)' : selectedLang === 'ta' ? 'கடவுச்சொல் மறந்துவிட்டதா? (Forgot Password?)' : 'Forgot Password?'}
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 text-slate-400 dark:text-slate-500 w-4 h-4" />
              <input
                id="admin-login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-10 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white dark:focus:bg-slate-800"
                placeholder="••••••••"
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

          {/* LANGUAGE SETTING SELECTOR (MANDATORY REQUIREMENT) */}
          <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
            <div className="flex justify-between items-center">
              <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                {selectedLang === 'si' ? 'පාලක පුවරුවේ පෙරනිමි භාෂාව (Dashboard Language)' : selectedLang === 'ta' ? 'டாஷ்போர்டு இயல்புநிலை மொழி (Dashboard Language)' : 'Dashboard Default Language'}
              </span>
              <span className="text-[9px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded font-bold uppercase flex items-center gap-1">
                <Globe className="w-2.5 h-2.5" /> {selectedLang === 'si' ? 'පද්ධති පෙරනිමිය' : selectedLang === 'ta' ? 'கணினி இயல்புநிலை' : 'Sets System Default'}
              </span>
            </div>
            
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
              {selectedLang === 'si'
                ? 'පරිපාලන පාලක පුවරුව (Admin Dashboard) සඳහා පෙරනිමි භාෂාව තෝරන්න. සාමාන්‍ය සැකසුම් යටතේ මෙය ඕනෑම වේලාවක වෙනස් කළ හැක.'
                : selectedLang === 'ta'
                ? 'நிர்வாகக் கட்டுப்பாட்டு பலகைக்கான (Admin Dashboard) இயல்புநிலை மொழியைத் தேர்ந்தெடுக்கவும். பொது அமைப்புகளில் இதை எப்போது வேண்டுமானாலும் மாற்றலாம்.'
                : 'Select the default layout language for the administrative control panel. You can toggle this anytime under general configuration settings.'}
            </p>

            <div className="grid grid-cols-3 gap-2 mt-1">
              {[
                { code: 'en', label: 'English', desc: 'EN' },
                { code: 'si', label: 'සිංහල', desc: 'Sinhala' },
                { code: 'ta', label: 'தமிழ்', desc: 'Tamil' }
              ].map((opt) => {
                const isSelected = selectedLang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setSelectedLang(opt.code as any)}
                    className={`p-2 sm:p-2.5 border rounded-xl flex flex-col items-center justify-center transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-600 text-emerald-950 dark:text-emerald-200 ring-1 ring-emerald-600'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span className="text-xs font-bold">{opt.label}</span>
                    <span className="text-[8px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5">{opt.desc}</span>
                    {isSelected && (
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 mt-1" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Button Row */}
          <div className="flex gap-2 sm:gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-3 sm:px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer text-center focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              {selectedLang === 'si' ? '← අවලංගු කරන්න (Cancel)' : selectedLang === 'ta' ? '← ரத்து செய் (Cancel)' : '← Cancel / Return'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-3 sm:px-4 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition cursor-pointer text-center flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {isSubmitting ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                selectedLang === 'si' ? 'ආරක්ෂිතව පිවිසෙන්න (Secure Login)' : selectedLang === 'ta' ? 'பாதுகாப்பாக உள்நுழைக (Secure Login)' : 'Secure Login'
              )}
            </button>
          </div>
        </form>
      </div>

      <ForgotPasswordModal
        isOpen={showForgotPassword}
        portalType="admin"
        initialEmail={email}
        onClose={() => setShowForgotPassword(false)}
        onSuccess={async (newToken) => {
          setShowForgotPassword(false);
          try {
            const headers: Record<string, string> = {};
            if (newToken) headers.Authorization = `Bearer ${newToken}`;
            const { ok, data: meJson } = await authFetchJson('/api/v1/auth/me?portalScope=admin', {
              headers,
              retryOnNetworkError: true
            });
            if (ok && meJson?.success && isAdminPortalRole(meJson.user?.role)) {
              if (meJson.user.mustChangePassword) {
                setPendingChangePassword({ token: newToken, user: meJson.user });
                return;
              }
              sessionStorage.removeItem('logged_customer');
              sessionStorage.removeItem('customerToken');
              sessionStorage.removeItem('adminToken');
              sessionStorage.removeItem('token');
              sessionStorage.removeItem('isSuperAdminLoggedIn');
              sessionStorage.removeItem('superadmin_portal_active');
              if (newToken) sessionStorage.setItem('csrlmpToken', newToken);
              sessionStorage.setItem('admin_session_lang', selectedLang);
              sessionStorage.setItem('admin_portal_active', 'true');
              sessionStorage.setItem('isAdminLoggedIn', 'true');
              sessionStorage.setItem('csrlmpLicensePlan', meJson.user.role);
              sessionStorage.setItem('currentUser', JSON.stringify(meJson.user));
              sessionStorage.setItem('last_active_timestamp', String(Date.now()));
              if (onLogin) onLogin(selectedLang);
              if (onLoginSuccess) onLoginSuccess(meJson.user, selectedLang);
            } else {
              setError('Please sign in with your newly reset Administrator password.');
            }
          } catch {
            setError('Please sign in with your newly reset Administrator password.');
          }
        }}
      />
    </div>
  );
}
