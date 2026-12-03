import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { OnboardingWizard } from './OnboardingWizard';
import { OnboardingLanguageSwitcher } from './OnboardingLanguageSwitcher';
import {
  OnboardingLanguage,
  getOnboardingT,
  getStoredOnboardingLanguage,
  setStoredOnboardingLanguage,
  translateOnboardingValue
} from './onboardingTranslations';
import { authFetchJson, formatAuthError } from '../../utils/authFetch';
import {
  VendorInviteVerifyingScreen,
  VendorInviteErrorScreen,
  InvitePasswordRulesBox,
  InvitePasswordField
} from './VendorInviteStatusScreens';

interface VerifiedInviteData {
  tenantId: string;
  storeName: string;
  domain: string | null;
  planType: string;
  onboardingStatus: string;
  expiresAt: string;
  adminUser: {
    email: string;
    name: string;
    mustChangePassword: boolean;
  };
}

interface VendorInviteOnboardingFlowProps {
  tenantId: string;
  invite: string;
  onOnboardingCompleted: (info: {
    tenantId: string;
    storeName: string;
    adminEmail: string;
  }) => Promise<void> | void;
  onExitToHome: () => void;
  onOpenAdminLogin: () => void;
}

export const VendorInviteOnboardingFlow: React.FC<VendorInviteOnboardingFlowProps> = ({
  tenantId,
  invite,
  onOnboardingCompleted,
  onExitToHome,
  onOpenAdminLogin
}) => {
  const [language, setLanguage] = useState<OnboardingLanguage>(() => getStoredOnboardingLanguage('en'));
  const t = getOnboardingT(language);

  const handleLanguageChange = (nextLang: OnboardingLanguage) => {
    setLanguage(nextLang);
    setStoredOnboardingLanguage(nextLang);
  };

  const [verifying, setVerifying] = useState(true);
  const [verifyError, setVerifyError] = useState<{ code?: string; messageKey?: string; message?: string } | null>(null);
  const [verifiedData, setVerifiedData] = useState<VerifiedInviteData | null>(null);
  const [stage, setStage] = useState<'credentials' | 'wizard'>('credentials');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [activating, setActivating] = useState(false);
  const [submitError, setSubmitError] = useState<{ key?: string; raw?: string } | null>(null);

  useEffect(() => {
    let active = true;
    const verifyInvite = async () => {
      try {
        setVerifying(true);
        setVerifyError(null);
        const res = await fetch(
          `/api/v1/onboarding/invite/verify?tenantId=${encodeURIComponent(tenantId)}&invite=${encodeURIComponent(invite)}`,
          { method: 'GET', cache: 'no-store', credentials: 'include' }
        );
        const json = await res.json().catch(() => ({}));
        if (!active) return;

        if (!res.ok || !json?.success || !json?.valid) {
          setVerifyError({
            code: json?.code,
            messageKey: json?.error ? undefined : 'invite_invalid_fallback',
            message: json?.error
          });
          return;
        }

        setVerifiedData({
          tenantId: json.tenantId,
          storeName: json.storeName,
          domain: json.domain || null,
          planType: json.planType,
          onboardingStatus: json.onboardingStatus,
          expiresAt: json.expiresAt,
          adminUser: json.adminUser
        });
      } catch (err: any) {
        if (!active) return;
        setVerifyError({
          messageKey: err?.message ? undefined : 'invite_network_error',
          message: err?.message
        });
      } finally {
        if (active) setVerifying(false);
      }
    };

    verifyInvite();
    return () => {
      active = false;
    };
  }, [tenantId, invite]);

  const rules = {
    length: newPassword.length >= 8,
    upper: /[A-Z]/.test(newPassword),
    lower: /[a-z]/.test(newPassword),
    digit: /[0-9]/.test(newPassword),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`#]/.test(newPassword),
    matches: Boolean(newPassword) && newPassword === confirmPassword
  };

  const handleActivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedData) return;
    setSubmitError(null);

    const requiresPasswordSet = verifiedData.adminUser.mustChangePassword;
    if (requiresPasswordSet) {
      if (!rules.length || !rules.upper || !rules.lower || !rules.digit || !rules.special) {
        setSubmitError({ key: 'err_password_strength' });
        return;
      }
      if (!rules.matches) {
        setSubmitError({ key: 'err_password_mismatch' });
        return;
      }
    } else if (!currentPassword) {
      setSubmitError({ key: 'err_enter_current_password' });
      return;
    } else if (newPassword && (!rules.length || !rules.upper || !rules.lower || !rules.digit || !rules.special || !rules.matches)) {
      setSubmitError({ key: 'err_optional_password_rules' });
      return;
    }

    try {
      setActivating(true);
      const { ok, data: json, errorMessage } = await authFetchJson('/api/v1/onboarding/invite/activate', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: verifiedData.tenantId,
          invite,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
          confirmPassword: confirmPassword || undefined
        })
      });

      if (!ok || !json?.success) {
        if (json?.code === 'ONBOARDING_ALREADY_COMPLETED') {
          setVerifyError({
            code: 'ONBOARDING_ALREADY_COMPLETED',
            messageKey: json?.error ? undefined : 'err_already_completed_locked',
            message: json.error
          });
          return;
        }
        setSubmitError(
          errorMessage || json?.error
            ? { raw: errorMessage || json?.error }
            : { key: 'err_activate_session' }
        );
        return;
      }

      try {
        if (json.token) {
          sessionStorage.setItem('csrlmpToken', json.token);
        }
        if (json.user) {
          sessionStorage.setItem('currentUser', JSON.stringify(json.user));
        }
        sessionStorage.setItem('isAdminLoggedIn', 'true');
        sessionStorage.removeItem('isSuperAdminLoggedIn');
        sessionStorage.removeItem('superadmin_portal_active');
        sessionStorage.setItem('last_active_timestamp', String(Date.now()));
      } catch {}

      setStage('wizard');
    } catch (err: any) {
      const formatted = formatAuthError(err, '');
      setSubmitError(formatted ? { raw: formatted } : { key: 'err_network_credentials' });
    } finally {
      setActivating(false);
    }
  };

  if (verifying) {
    return (
      <VendorInviteVerifyingScreen
        language={language}
        onChangeLanguage={handleLanguageChange}
        t={t}
      />
    );
  }

  if (verifyError) {
    return (
      <VendorInviteErrorScreen
        verifyError={verifyError}
        language={language}
        onChangeLanguage={handleLanguageChange}
        onExitToHome={onExitToHome}
        onOpenAdminLogin={onOpenAdminLogin}
        t={t}
      />
    );
  }

  if (stage === 'wizard' && verifiedData) {
    return (
      <OnboardingWizard
        mode="initial_setup"
        tenantIdOverride={verifiedData.tenantId}
        language={language}
        onChangeLanguage={handleLanguageChange}
        onLogout={onExitToHome}
        onCompleteSetupReady={() =>
          onOnboardingCompleted({
            tenantId: verifiedData.tenantId,
            storeName: verifiedData.storeName,
            adminEmail: verifiedData.adminUser.email
          })
        }
      />
    );
  }

  if (!verifiedData) return null;

  const mustSetPassword = verifiedData.adminUser.mustChangePassword;
  const resolvedSubmitError = submitError ? (submitError.key ? t(submitError.key) : submitError.raw) : null;

  return (
    <div className="login-window-viewport min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="max-w-lg w-full max-h-[90vh] flex flex-col bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        <div className="border-b border-slate-800 p-6 sm:px-8 sm:pt-7 pb-5 shrink-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 uppercase tracking-wide">
              {translateOnboardingValue('plan', verifiedData.planType, language)}
            </span>
            <OnboardingLanguageSwitcher language={language} onChange={handleLanguageChange} variant="dark" compact />
          </div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-white leading-snug">{t('merchant_store_onboarding_title')}</h1>
              <p className="text-xs text-slate-300 mt-0.5 truncate">
                {verifiedData.storeName} · <span className="font-mono text-emerald-300">{verifiedData.tenantId}</span>
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleActivateSubmit} className="login-window-scroll login-window-scroll-dark flex-1 min-h-0 p-6 sm:px-8 sm:py-6 space-y-4">
          {resolvedSubmitError && (
            <div className="p-3 bg-rose-950/70 border border-rose-700 text-rose-200 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="leading-relaxed">{resolvedSubmitError}</span>
            </div>
          )}

          {/* Predefined Admin Username (Locked by Technical Service Provider / Super Admin) */}
          <div className="space-y-1.5">
            <label htmlFor="predefined-admin-username" className="block text-xs font-semibold text-slate-100">
              {t('predefined_admin_username_label')}
            </label>
            <div className="relative">
              <input
                id="predefined-admin-username"
                type="text"
                readOnly
                value={verifiedData.adminUser.email}
                className="w-full pl-3.5 pr-10 py-2.5 bg-slate-800 border border-slate-600 rounded-xl text-xs font-mono font-semibold text-white cursor-not-allowed focus:outline-none"
              />
              <Lock className="w-4 h-4 text-slate-300 absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {t('predefined_admin_username_help')}
            </p>
          </div>

          <InvitePasswordField
            id="invite-current-password"
            label={mustSetPassword ? t('temp_password_label') : t('current_admin_password_label')}
            required={!mustSetPassword}
            value={currentPassword}
            onChange={setCurrentPassword}
            placeholder={mustSetPassword ? t('temp_password_placeholder') : t('current_admin_password_placeholder')}
            show={showCurrent}
            onToggleShow={() => setShowCurrent((v) => !v)}
            showAriaLabel={t('show_current_password')}
            hideAriaLabel={t('hide_current_password')}
            showIcon={<Eye className="w-4 h-4" />}
            hideIcon={<EyeOff className="w-4 h-4" />}
          />

          <InvitePasswordField
            id="invite-new-password"
            label={mustSetPassword ? t('set_personal_password_label') : t('update_admin_password_optional_label')}
            required={mustSetPassword}
            value={newPassword}
            onChange={setNewPassword}
            placeholder={t('set_personal_password_placeholder')}
            show={showNew}
            onToggleShow={() => setShowNew((v) => !v)}
            showAriaLabel={t('show_new_password')}
            hideAriaLabel={t('hide_new_password')}
            showIcon={<Eye className="w-4 h-4" />}
            hideIcon={<EyeOff className="w-4 h-4" />}
          />

          <InvitePasswordField
            id="invite-confirm-password"
            label={mustSetPassword ? t('confirm_admin_password_label') : t('confirm_updated_password_label')}
            required={mustSetPassword || Boolean(newPassword)}
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder={t('confirm_admin_password_placeholder')}
            show={showConfirm}
            onToggleShow={() => setShowConfirm((v) => !v)}
            showAriaLabel={t('show_confirm_password')}
            hideAriaLabel={t('hide_confirm_password')}
            showIcon={<Eye className="w-4 h-4" />}
            hideIcon={<EyeOff className="w-4 h-4" />}
          />

          {(mustSetPassword || newPassword.length > 0) && (
            <InvitePasswordRulesBox rules={rules} t={t} />
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExitToHome}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold cursor-pointer border border-slate-700"
            >
              {t('cancel_btn')}
            </button>
            <button
              type="submit"
              disabled={activating}
              className="flex-1 min-w-[200px] py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              {activating && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
              <span>{mustSetPassword ? t('update_password_start_setup') : t('verify_continue_setup')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
