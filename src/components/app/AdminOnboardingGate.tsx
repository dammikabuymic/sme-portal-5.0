import React, { lazy } from 'react';
import type { AppState } from './useAppState';
import { StoreDatabase } from '../../types';
import { OnboardingWizard } from '../onboarding/OnboardingWizard';
import { isAdminPortalRole } from '../../utils/rbac';

const AdminPortal = lazy(() => import('../AdminPortal'));

export const AdminLoadingFallback = () => (
  <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-2xl flex items-center gap-3 text-white">
      <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      <span className="text-sm font-semibold tracking-wide">Loading Administration Module...</span>
    </div>
  </div>
);

export const AdminOnboardingGate: React.FC<{
  effectiveDb: StoreDatabase;
  state: AppState;
}> = ({ effectiveDb, state }) => {
  const [onboardingStatus, setOnboardingStatus] = React.useState<string | null>(null);
  const [canAccessOnboarding, setCanAccessOnboarding] = React.useState<boolean>(true);
  const [checking, setChecking] = React.useState<boolean>(true);
  const [authDeniedMessage, setAuthDeniedMessage] = React.useState<string | null>(null);
  const [userRole, setUserRole] = React.useState<string>(() => {
    try {
      return JSON.parse(sessionStorage.getItem('currentUser') || '{}')?.role || '';
    } catch {
      return '';
    }
  });

  React.useEffect(() => {
    let isMounted = true;
    const checkStatus = async () => {
      try {
        const adminToken =
          sessionStorage.getItem('csrlmpToken') ||
          sessionStorage.getItem('adminToken') ||
          sessionStorage.getItem('token');
        const hasCustomerMarkers = Boolean(
          sessionStorage.getItem('customerToken') || sessionStorage.getItem('logged_customer')
        );

        if (!adminToken && hasCustomerMarkers) {
          if (isMounted) {
            state.setIsAdminLoggedIn(false);
            state.setIsSuperAdminLoggedIn(false);
            state.setIsAdminMode(false);
            state.setIsSuperAdminMode(false);
            try {
              sessionStorage.removeItem('isAdminLoggedIn');
              sessionStorage.removeItem('admin_portal_active');
              sessionStorage.removeItem('superadmin_portal_active');
              sessionStorage.removeItem('isSuperAdminLoggedIn');
            } catch {}
            setAuthDeniedMessage('Customer credentials cannot access the Merchant Admin Console.');
            setChecking(false);
          }
          return;
        }

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (adminToken) {
          headers.Authorization = `Bearer ${adminToken}`;
        }

        const meRes = await fetch('/api/v1/auth/me?portalScope=admin', { headers, credentials: 'include' });
        const meJson = await meRes.json().catch(() => ({}));
        const resolvedRole = meJson?.user?.role || '';

        if (meRes.ok && meJson?.success && meJson?.user?.mustChangePassword && isAdminPortalRole(resolvedRole)) {
          if (isMounted) {
            state.setIsAdminLoggedIn(false);
            try {
              sessionStorage.removeItem('isAdminLoggedIn');
            } catch {}
            state.setPendingPasswordChange({
              token: adminToken || undefined,
              portalScope: 'admin',
              user: meJson.user
            });
            setChecking(false);
          }
          return;
        }

        if (!meRes.ok || !meJson?.success || !meJson?.user || !isAdminPortalRole(resolvedRole)) {
          if (isMounted) {
            if (meRes.status === 401 && meJson?.code === 'SESSION_EXPIRED') {
              state.setExpiredPortal('admin');
              state.setIsSessionExpiredModalOpen(true);
            }
            state.setIsAdminLoggedIn(false);
            state.setIsSuperAdminLoggedIn(false);
            state.setIsAdminMode(false);
            state.setIsSuperAdminMode(false);
            try {
              sessionStorage.removeItem('isAdminLoggedIn');
              sessionStorage.removeItem('admin_portal_active');
              sessionStorage.removeItem('superadmin_portal_active');
              sessionStorage.removeItem('isSuperAdminLoggedIn');
            } catch {}
            setAuthDeniedMessage(meJson?.error || 'Access Restricted: Merchant Administrator or Store Staff session required.');
            setChecking(false);
          }
          return;
        }

        sessionStorage.setItem('currentUser', JSON.stringify(meJson.user));
        if (isMounted) setUserRole(resolvedRole);

        if (resolvedRole !== 'MerchantAdmin') {
          const fallbackStatus = effectiveDb?.config?.onboardingStatus ||
            (effectiveDb?.config?.storefrontSetupRequired ? 'PENDING_SETUP' : 'COMPLETED');
          if (isMounted) {
            setOnboardingStatus(fallbackStatus);
            setCanAccessOnboarding(false);
            setChecking(false);
          }
          return;
        }

        const res = await fetch('/api/v1/onboarding/status', {
          method: 'GET',
          headers,
          credentials: 'include'
        });
        const json = await res.json();
        if (!isMounted) return;
        if (json.success && json.onboardingStatus) {
          setOnboardingStatus(json.onboardingStatus);
          setCanAccessOnboarding(
            typeof json.canAccessOnboarding === 'boolean'
              ? json.canAccessOnboarding
              : json.onboardingStatus !== 'COMPLETED'
          );
        } else {
          const fallbackStatus = effectiveDb?.config?.onboardingStatus ||
            (effectiveDb?.config?.storefrontSetupRequired ? 'PENDING_SETUP' : 'COMPLETED');
          setOnboardingStatus(fallbackStatus);
          setCanAccessOnboarding(fallbackStatus !== 'COMPLETED');
        }
      } catch {
        if (isMounted) {
          const fallbackStatus = effectiveDb?.config?.onboardingStatus ||
            (effectiveDb?.config?.storefrontSetupRequired ? 'PENDING_SETUP' : 'COMPLETED');
          setOnboardingStatus(fallbackStatus);
          setCanAccessOnboarding(fallbackStatus !== 'COMPLETED');
        }
      } finally {
        if (isMounted) setChecking(false);
      }
    };
    checkStatus();
    return () => {
      isMounted = false;
    };
  }, [effectiveDb?.config?.onboardingStatus, effectiveDb?.config?.storefrontSetupRequired, userRole]);

  const clearAdminMarkersFromUrl = () => {
    try {
      if (
        window.location.pathname === '/admin' ||
        window.location.pathname.startsWith('/admin/') ||
        window.location.search.includes('admin') ||
        window.location.hash.includes('admin')
      ) {
        window.history.replaceState(null, '', '/');
      }
    } catch {}
  };

  const handleLogout = (reason?: string) => {
    const tok = (() => {
      try {
        return sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
      } catch {
        return '';
      }
    })();
    const logoutHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    if (tok) logoutHeaders.Authorization = `Bearer ${tok}`;
    fetch('/api/v1/auth/logout', {
      method: 'POST',
      headers: logoutHeaders,
      credentials: 'include',
      body: JSON.stringify({ reason: reason || 'user_action' })
    }).catch(() => {});
    state.setIsAdminLoggedIn(false);
    state.setIsSuperAdminLoggedIn(false);
    sessionStorage.removeItem('isAdminLoggedIn');
    sessionStorage.removeItem('isSuperAdminLoggedIn');
    sessionStorage.removeItem('admin_portal_active');
    sessionStorage.removeItem('csrlmpToken');
    sessionStorage.removeItem('adminToken');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('csrlmpLicensePlan');
    sessionStorage.removeItem('currentUser');
    clearAdminMarkersFromUrl();
    state.setIsAdminMode(false);
    state.setIsSuperAdminMode(false);
    if (reason === 'inactivity' || reason?.includes('timeout')) {
      state.setIsSessionExpiredModalOpen(true);
    }
  };

  const handleSetupCompleteReady = async () => {
    let adminEmail = '';
    try {
      adminEmail = JSON.parse(sessionStorage.getItem('currentUser') || '{}')?.email || '';
    } catch {}
    try {
      const tok = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
      const logoutHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (tok) logoutHeaders.Authorization = `Bearer ${tok}`;
      await fetch('/api/v1/auth/logout', {
        method: 'POST',
        headers: logoutHeaders,
        credentials: 'include',
        body: JSON.stringify({ reason: 'onboarding_completed' })
      }).catch(() => {});
    } catch {}
    try {
      await state.refreshDatabase();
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
    state.setOnboardingInviteParams(null);
    state.setActivePage('home');
    state.setIsSuperAdminMode(false);
    state.setIsAdminMode(false);
    state.setOnboardingCompleteNotice({
      adminEmail: adminEmail || undefined,
      message:
        'Store onboarding details have been saved to the database and onboarding access is now disabled for Merchant Administrators. Please log in as Administrator to continue configuring your website.'
    });
  };

  if (checking) {
    return <AdminLoadingFallback />;
  }

  if (authDeniedMessage) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 font-sans text-white">
        <div className="max-w-md w-full bg-slate-900 border border-rose-900/50 rounded-2xl p-8 space-y-6 shadow-2xl text-center">
          <div className="w-14 h-14 bg-rose-600/20 text-rose-400 border border-rose-500/30 rounded-2xl flex items-center justify-center mx-auto text-2xl font-bold">
            403
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-rose-200">Access Denied</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{authDeniedMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => handleLogout('role_mismatch')}
            className="w-full py-3 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  const isSetupIncomplete =
    onboardingStatus === 'PENDING_SETUP' ||
    onboardingStatus === 'IN_PROGRESS' ||
    onboardingStatus === 'FAILED';

  if (isSetupIncomplete && canAccessOnboarding) {
    if (userRole !== 'MerchantAdmin') {
      return (
        <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-slate-800 border border-slate-700 rounded-2xl p-6 text-center space-y-4">
            <h2 className="text-lg font-bold">Store Setup Pending</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Initial store setup must be completed by a Merchant Administrator before staff operations become available.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  try { sessionStorage.removeItem('admin_portal_active'); } catch {}
                  clearAdminMarkersFromUrl();
                  state.setIsAdminMode(false);
                }}
                className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-bold cursor-pointer"
              >
                Return to Storefront
              </button>
              <button
                type="button"
                onClick={() => handleLogout('user_action')}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      );
    }
    return (
      <OnboardingWizard
        onLogout={() => handleLogout('user_action')}
        onCompleteSetupReady={handleSetupCompleteReady}
      />
    );
  }

  return (
    <AdminPortal
      key="admin-portal-dashboard"
      db={effectiveDb}
      onSaveDb={state.saveDatabase}
      onLogout={handleLogout}
      renderLocal={state.renderLocal}
      lang={state.lang}
      setLang={state.setLang}
      previewLayout={state.previewLayout}
      setPreviewLayout={state.setPreviewLayout}
      superAdminOnly={false}
      sessionTimeoutMinutes={state.sessionTimeoutMinutes}
      onViewStorefront={() => {
        try { sessionStorage.removeItem('admin_portal_active'); } catch {}
        clearAdminMarkersFromUrl();
        state.setIsAdminMode(false);
      }}
    />
  );
};
