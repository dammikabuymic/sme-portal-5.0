import React from 'react';
import { PasswordChangeScreen } from '../../../auth/PasswordChangeScreen';

interface MustChangePasswordViewProps {
  activeToken: string | null;
  expectedScope: 'superadmin' | 'admin';
  resolvedUser: any;
  superAdminOnly?: boolean;
  onSuccess: (newToken?: string, updatedUser?: any) => void;
}

export const MustChangePasswordView: React.FC<MustChangePasswordViewProps> = ({
  activeToken,
  expectedScope,
  resolvedUser,
  superAdminOnly,
  onSuccess
}) => (
  <PasswordChangeScreen
    isMandatory={true}
    token={activeToken || undefined}
    portalScope={expectedScope}
    userEmail={resolvedUser?.email}
    onSuccess={(newToken, updatedUser) => {
      const finalUser = { ...resolvedUser, ...(updatedUser || {}), mustChangePassword: false };
      try {
        if (newToken) sessionStorage.setItem('csrlmpToken', newToken);
        sessionStorage.setItem('currentUser', JSON.stringify(finalUser));
        sessionStorage.setItem('last_active_timestamp', String(Date.now()));
        if (superAdminOnly) {
          sessionStorage.setItem('isSuperAdminLoggedIn', 'true');
          sessionStorage.setItem('superadmin_portal_active', 'true');
        } else {
          sessionStorage.setItem('isAdminLoggedIn', 'true');
          sessionStorage.setItem('admin_portal_active', 'true');
        }
      } catch {}
      onSuccess(newToken, updatedUser);
    }}
  />
);

interface PortalAccessDeniedViewProps {
  superAdminOnly?: boolean;
  isSuperViolation: boolean;
  portalDenyMessage: string;
  t: (key: string) => string;
  onLogout?: (reason?: string) => void;
}

export const PortalAccessDeniedView: React.FC<PortalAccessDeniedViewProps> = ({
  superAdminOnly,
  isSuperViolation,
  portalDenyMessage,
  t,
  onLogout
}) => (
  <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 font-sans text-white">
    <div className={`max-w-md w-full bg-slate-900 border ${isSuperViolation ? 'border-amber-900/50' : 'border-rose-900/50'} rounded-2xl p-8 space-y-6 shadow-2xl text-center`}>
      <div className={`w-14 h-14 ${isSuperViolation ? 'bg-amber-600/20 text-amber-400 border-amber-500/30' : 'bg-rose-600/20 text-rose-400 border-rose-500/30'} border rounded-2xl flex items-center justify-center mx-auto text-2xl font-bold`}>
        403
      </div>
      <div className="space-y-2">
        <h2 className={`text-xl font-bold tracking-tight ${isSuperViolation ? 'text-amber-200' : 'text-rose-200'}`}>
          {superAdminOnly ? 'Super Administrator Access Required' : (t('access_denied_role') || 'Access Denied: Unauthorized Role')}
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          {portalDenyMessage || 'Customer or mismatched credentials do not have permission to access this administrative console.'}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          sessionStorage.removeItem('isAdminLoggedIn');
          sessionStorage.removeItem('isSuperAdminLoggedIn');
          sessionStorage.removeItem('admin_portal_active');
          sessionStorage.removeItem('superadmin_portal_active');
          onLogout?.('role_mismatch');
        }}
        className={`w-full py-3 ${isSuperViolation ? 'bg-amber-600 hover:bg-amber-700' : 'bg-rose-700 hover:bg-rose-800'} text-white text-xs font-bold rounded-xl transition cursor-pointer`}
      >
        {superAdminOnly ? 'Return to Storefront' : (t('return_to_storefront') || 'Return to Storefront')}
      </button>
    </div>
  </div>
);

export const PortalLoadingView: React.FC<{ message: string }> = ({ message }) => (
  <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans text-white">
    <div className="text-center space-y-3">
      <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-xs font-bold text-slate-300">{message}</p>
    </div>
  </div>
);

interface OnboardingGateViewProps {
  onboardingStatus: string;
  t: (key: string) => string;
}

export const OnboardingPendingView: React.FC<OnboardingGateViewProps> = ({ onboardingStatus, t }) => (
  <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 font-sans text-white">
    <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-6 shadow-2xl text-center">
      <div className="w-14 h-14 bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 rounded-2xl flex items-center justify-center mx-auto text-2xl">
        🚀
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-bold tracking-tight">{t('first_time_setup_required') || 'First-Time Store Setup Required'}</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          {t('first_time_setup_desc') || 'Your vendor account is authenticated and password updated. Store initialization status is currently'}{' '}
          <strong className="text-emerald-400 font-mono">{onboardingStatus}</strong>.
        </p>
      </div>
      <div className="p-4 bg-slate-800/80 rounded-xl border border-slate-700/60 text-xs text-slate-300 text-left space-y-2">
        <div className="font-semibold text-white">{t('next_step_onboarding') || 'Next Step:'}</div>
        <p className="text-[11px] text-slate-400">
          {t('next_step_onboarding_desc') || 'The full Business Onboarding Wizard will guide you through entering business details, contact information, industry selection, and storefront template generation.'}
        </p>
      </div>
      <div className="pt-2 flex gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition cursor-pointer"
        >
          {t('launch_setup_wizard') || 'Launch Setup Wizard'}
        </button>
        <button
          type="button"
          onClick={() => {
            fetch('/api/v1/auth/logout', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ reason: 'user_action' })
            }).catch(() => {});
            sessionStorage.clear();
            window.location.href = '/';
          }}
          className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer border border-slate-700"
        >
          {t('sign_out') || 'Sign Out'}
        </button>
      </div>
    </div>
  </div>
);

export const OnboardingFailedView: React.FC<{ t: (key: string) => string }> = ({ t }) => (
  <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 font-sans text-white">
    <div className="max-w-md w-full bg-slate-900 border border-rose-900/50 rounded-2xl p-8 space-y-6 shadow-2xl text-center">
      <div className="w-14 h-14 bg-rose-600/20 text-rose-400 border border-rose-500/30 rounded-2xl flex items-center justify-center mx-auto text-2xl">
        ⚠️
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-bold tracking-tight text-rose-200">{t('setup_execution_failed') || 'Setup Execution Failed'}</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          {t('setup_execution_failed_desc') || 'Store setup encountered an error or was interrupted. Please contact platform support or retry initialization.'}
        </p>
      </div>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="w-full py-3 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold rounded-xl transition cursor-pointer"
      >
        {t('retry_connection') || 'Retry Connection'}
      </button>
    </div>
  </div>
);
