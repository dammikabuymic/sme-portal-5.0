import React, { lazy } from 'react';
import type { AppState } from './useAppState';
import { StoreDatabase } from '../../types';
import { AdminLoadingFallback } from './AdminOnboardingGate';

const AdminPortal = lazy(() => import('../AdminPortal'));

export const SuperAdminSessionGate: React.FC<{
  effectiveDb: StoreDatabase;
  state: AppState;
  onLogout: (reason?: string) => void;
  onViewStorefront: () => void;
}> = ({ effectiveDb, state, onLogout, onViewStorefront }) => {
  const [checking, setChecking] = React.useState(true);
  const [authDeniedMessage, setAuthDeniedMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    const verifySuperAdmin = async () => {
      try {
        const superToken =
          sessionStorage.getItem('csrlmpToken') ||
          sessionStorage.getItem('adminToken') ||
          sessionStorage.getItem('token');
        const hasCustomerMarkers = Boolean(
          sessionStorage.getItem('customerToken') || sessionStorage.getItem('logged_customer')
        );

        if (!superToken && hasCustomerMarkers) {
          if (isMounted) {
            state.setIsSuperAdminLoggedIn(false);
            try {
              sessionStorage.removeItem('isSuperAdminLoggedIn');
              sessionStorage.removeItem('superadmin_portal_active');
            } catch {}
            setAuthDeniedMessage('Customer credentials cannot access the Super Admin Console.');
            setChecking(false);
          }
          return;
        }

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (superToken) headers.Authorization = `Bearer ${superToken}`;

        const meRes = await fetch('/api/v1/auth/me?portalScope=superadmin', {
          headers,
          credentials: 'include'
        });
        const meJson = await meRes.json().catch(() => ({}));
        const resolvedRole = meJson?.user?.role || '';

        if (meRes.ok && meJson?.success && meJson?.user?.mustChangePassword && resolvedRole === 'SuperAdmin') {
          if (isMounted) {
            state.setIsSuperAdminLoggedIn(false);
            try {
              sessionStorage.removeItem('isSuperAdminLoggedIn');
            } catch {}
            state.setPendingPasswordChange({
              token: superToken || undefined,
              portalScope: 'superadmin',
              user: meJson.user
            });
            setChecking(false);
          }
          return;
        }

        if (!meRes.ok || !meJson?.success || resolvedRole !== 'SuperAdmin') {
          if (isMounted) {
            if (meRes.status === 401 && meJson?.code === 'SESSION_EXPIRED') {
              state.setExpiredPortal('superadmin');
              state.setIsSessionExpiredModalOpen(true);
            }
            state.setIsSuperAdminLoggedIn(false);
            try {
              sessionStorage.removeItem('isSuperAdminLoggedIn');
              sessionStorage.removeItem('superadmin_portal_active');
              sessionStorage.removeItem('csrlmpToken');
              sessionStorage.removeItem('adminToken');
              sessionStorage.removeItem('token');
              sessionStorage.removeItem('currentUser');
            } catch {}
            setAuthDeniedMessage(meJson?.error || 'Super Admin authentication session is required.');
            setChecking(false);
          }
          return;
        }

        try {
          sessionStorage.setItem('currentUser', JSON.stringify(meJson.user));
        } catch {}
      } catch {
        // Keep session active on transient offline errors if token already verified
      } finally {
        if (isMounted) setChecking(false);
      }
    };

    verifySuperAdmin();
    return () => {
      isMounted = false;
    };
  }, []);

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
            <h2 className="text-xl font-bold tracking-tight text-rose-200">Super Admin Session Required</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{authDeniedMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => onLogout('role_mismatch')}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <AdminPortal
      key="superadmin-portal-dashboard"
      db={effectiveDb}
      onSaveDb={state.saveDatabase}
      onLogout={onLogout}
      renderLocal={state.renderLocal}
      lang={state.lang}
      setLang={state.setLang}
      previewLayout={state.previewLayout}
      setPreviewLayout={state.setPreviewLayout}
      superAdminOnly={true}
      sessionTimeoutMinutes={state.sessionTimeoutMinutes}
      onRefreshDatabase={state.refreshDatabase}
      onViewStorefront={onViewStorefront}
    />
  );
};
