import React, { Suspense, lazy } from 'react';
import { CheckCircle2, Loader2, LogIn, X } from 'lucide-react';
import type { AppState, OnboardingCompleteNotice } from './useAppState';
import { PasswordChangeScreen } from '../auth/PasswordChangeScreen';

const VendorInviteOnboardingFlow = lazy(() =>
  import('../onboarding/VendorInviteOnboardingFlow').then(m => ({ default: m.VendorInviteOnboardingFlow }))
);

export const AppOnboardingInviteGate: React.FC<{
  state: AppState;
}> = ({ state }) => {
  const params = state.onboardingInviteParams;
  if (!params) return null;

  const clearOnboardingUrlAndSession = async () => {
    try {
      await fetch('/api/v1/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ reason: 'onboarding_completed' })
      }).catch(() => {});
    } catch {}
    try {
      sessionStorage.removeItem('isAdminLoggedIn');
      sessionStorage.removeItem('isSuperAdminLoggedIn');
      sessionStorage.removeItem('admin_portal_active');
      sessionStorage.removeItem('superadmin_portal_active');
      sessionStorage.removeItem('csrlmpToken');
      sessionStorage.removeItem('adminToken');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('csrlmpLicensePlan');
      sessionStorage.removeItem('currentUser');
      if (window.location.pathname.startsWith('/onboarding') || window.location.pathname.startsWith('/admin')) {
        window.history.replaceState(null, '', '/');
      }
    } catch {}
    state.setIsAdminLoggedIn(false);
    state.setIsSuperAdminLoggedIn(false);
    state.setIsAdminMode(false);
    state.setIsSuperAdminMode(false);
    state.setOnboardingInviteParams(null);
    state.setActivePage('home');
  };

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        </div>
      }
    >
      <VendorInviteOnboardingFlow
        tenantId={params.tenantId}
        invite={params.invite}
        onOnboardingCompleted={async (info) => {
          await clearOnboardingUrlAndSession();
          await state.refreshDatabase();
          state.setOnboardingCompleteNotice({
            tenantId: info.tenantId,
            storeName: info.storeName,
            adminEmail: info.adminEmail,
            message:
              'Store onboarding details have been saved to the database and Merchant Administrator access to the onboarding page is now disabled. Please log in as Administrator using your updated password to continue setting up your website.'
          });
        }}
        onExitToHome={() => {
          try {
            if (window.location.pathname.startsWith('/onboarding')) {
              window.history.replaceState(null, '', '/');
            }
          } catch {}
          state.setOnboardingInviteParams(null);
          state.setActivePage('home');
        }}
        onOpenAdminLogin={() => {
          try {
            if (window.location.pathname.startsWith('/onboarding')) {
              window.history.replaceState(null, '', '/');
            }
          } catch {}
          state.setOnboardingInviteParams(null);
          state.setActivePage('home');
          state.setIsAdminMode(true);
        }}
      />
    </Suspense>
  );
};

export const AppPasswordChangeGate: React.FC<{
  state: AppState;
}> = ({ state }) => {
  const pending = state.pendingPasswordChange;
  if (!pending) return null;

  return (
    <PasswordChangeScreen
      isMandatory={true}
      token={pending.token}
      portalScope={pending.portalScope}
      userEmail={pending.user?.email}
      onSuccess={async (newToken, updatedUser) => {
        const resolvedUser = { ...(pending.user || {}), ...(updatedUser || {}), mustChangePassword: false };
        try {
          sessionStorage.setItem('last_active_timestamp', String(Date.now()));
        } catch {}

        if (pending.portalScope === 'customer') {
          try {
            if (newToken) sessionStorage.setItem('customerToken', newToken);
            sessionStorage.removeItem('csrlmpToken');
            sessionStorage.removeItem('adminToken');
            sessionStorage.removeItem('token');
            sessionStorage.removeItem('isAdminLoggedIn');
            sessionStorage.removeItem('isSuperAdminLoggedIn');
            sessionStorage.removeItem('admin_portal_active');
            sessionStorage.removeItem('superadmin_portal_active');
            sessionStorage.removeItem('currentUser');
          } catch {}

          let hydratedCustomer: any = null;
          const activeTok = newToken || pending.token || sessionStorage.getItem('customerToken') || '';
          if (activeTok) {
            try {
              const profileRes = await fetch('/api/v1/auth/customer/profile', {
                headers: { Authorization: `Bearer ${activeTok}` },
                credentials: 'include'
              });
              const profileJson = await profileRes.json().catch(() => ({}));
              const resolvedProfile = profileJson?.profile || profileJson?.customer;
              if (profileRes.ok && profileJson?.success && resolvedProfile) {
                hydratedCustomer = resolvedProfile;
              }
            } catch {}
          }
          if (!hydratedCustomer) {
            hydratedCustomer = {
              id: resolvedUser.id || `CUS-${Date.now()}`,
              name: resolvedUser.name || resolvedUser.email || 'Customer',
              email: resolvedUser.email || '',
              phone: '',
              address: '',
              totalSpent: 0,
              createdAt: new Date().toISOString()
            };
          }
          state.handleLoginCustomer(hydratedCustomer);
          state.setPendingPasswordChange(null);
          return;
        }

        if (pending.portalScope === 'superadmin') {
          try {
            if (newToken) sessionStorage.setItem('csrlmpToken', newToken);
            sessionStorage.removeItem('adminToken');
            sessionStorage.removeItem('token');
            sessionStorage.setItem('currentUser', JSON.stringify(resolvedUser));
            sessionStorage.setItem('isSuperAdminLoggedIn', 'true');
            sessionStorage.setItem('superadmin_portal_active', 'true');
            sessionStorage.removeItem('isAdminLoggedIn');
            sessionStorage.removeItem('admin_portal_active');
            sessionStorage.removeItem('logged_customer');
            sessionStorage.removeItem('customerToken');
          } catch {}
          state.setIsSuperAdminLoggedIn(true);
          state.setIsAdminLoggedIn(false);
          state.setIsSuperAdminMode(true);
          state.setIsAdminMode(false);
          state.setPendingPasswordChange(null);
          state.refreshDatabase();
          return;
        }

        try {
          if (newToken) sessionStorage.setItem('csrlmpToken', newToken);
          sessionStorage.removeItem('adminToken');
          sessionStorage.removeItem('token');
          sessionStorage.setItem('currentUser', JSON.stringify(resolvedUser));
          sessionStorage.setItem('isAdminLoggedIn', 'true');
          sessionStorage.setItem('admin_portal_active', 'true');
          sessionStorage.removeItem('isSuperAdminLoggedIn');
          sessionStorage.removeItem('superadmin_portal_active');
          sessionStorage.removeItem('logged_customer');
          sessionStorage.removeItem('customerToken');
        } catch {}
        state.setIsAdminLoggedIn(true);
        state.setIsSuperAdminLoggedIn(false);
        state.setIsAdminMode(true);
        state.setIsSuperAdminMode(false);
        state.setPendingPasswordChange(null);
        state.refreshDatabase();
      }}
    />
  );
};

export const AppOnboardingNoticeBanner: React.FC<{
  notice: OnboardingCompleteNotice;
  onDismiss: () => void;
  onOpenAdminLogin: () => void;
}> = ({ notice, onDismiss, onOpenAdminLogin }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-emerald-900 text-white border-b border-emerald-700 px-4 py-4 shadow-md"
    >
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm">
            <div className="font-bold text-white">
              {notice.storeName
                ? `${notice.storeName} — Onboarding Completed`
                : 'Store Onboarding Completed'}
            </div>
            <p className="text-emerald-100 leading-relaxed">
              {notice.message}
              {notice.adminEmail && (
                <>
                  {' '}
                  Administrator username:{' '}
                  <span className="font-mono font-semibold text-white">
                    {notice.adminEmail}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAdminLogin}
            className="px-4 py-2 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            <span>Log in as Administrator</span>
          </button>
          <button
            type="button"
            aria-label="Dismiss onboarding completion notice"
            onClick={onDismiss}
            className="p-2 text-emerald-200 hover:text-white rounded-lg cursor-pointer bg-transparent border-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
