import React, { Suspense, lazy } from 'react';
import { NetworkConnectivityNotifier } from '../common/NetworkConnectivityNotifier';
import { SessionExpiredModal } from '../common/SessionExpiredModal';
import { AppState } from './useAppState';
import { StoreDatabase } from '../../types';
import { isAdminPortalRole } from '../../utils/rbac';
import { AdminLoadingFallback, AdminOnboardingGate } from './AdminOnboardingGate';
import { SuperAdminSessionGate } from './SuperAdminSessionGate';

const AdminLoginOverlay = lazy(() => import('../AdminLoginOverlay'));
const SuperAdminLogin = lazy(() => import('../SuperAdminLogin'));

interface AppAdminOverlaysProps {
  state: AppState;
  activeDb?: StoreDatabase | null;
}

export const AppAdminOverlays: React.FC<AppAdminOverlaysProps> = ({ state, activeDb }) => {
  const effectiveDb = activeDb || state.db;
  if (!effectiveDb) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans text-white">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-300">Initialising Management Console...</p>
        </div>
      </div>
    );
  }

  const clearSuperAdminMarkersFromUrl = () => {
    try {
      if (
        window.location.pathname === '/superadmin' ||
        window.location.pathname.startsWith('/superadmin/') ||
        window.location.search.includes('superadmin') ||
        window.location.hash.includes('superadmin')
      ) {
        window.history.replaceState(null, '', '/');
      }
    } catch {}
  };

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

  let currentStoredRole: string | null = null;
  try {
    currentStoredRole = JSON.parse(sessionStorage.getItem('currentUser') || '{}')?.role || null;
  } catch {}
  const isAuthenticatedSuperAdmin = state.isSuperAdminLoggedIn && currentStoredRole === 'SuperAdmin';

  let content: React.ReactNode = null;

  if (state.isSuperAdminMode) {
    if (!isAuthenticatedSuperAdmin) {
      content = (
        <SuperAdminLogin
          key="superadmin-login-screen"
          db={effectiveDb}
          onLoginSuccess={() => {
            state.setIsSuperAdminLoggedIn(true);
            state.setIsSuperAdminMode(true);
            state.setIsAdminMode(false);
            try {
              sessionStorage.setItem('isSuperAdminLoggedIn', 'true');
              sessionStorage.setItem('superadmin_portal_active', 'true');
              sessionStorage.removeItem('admin_portal_active');
              sessionStorage.setItem('last_active_timestamp', String(Date.now()));
            } catch {}
            state.refreshDatabase();
          }}
          onCancel={() => {
            try { sessionStorage.removeItem('superadmin_portal_active'); } catch {}
            clearSuperAdminMarkersFromUrl();
            state.setIsSuperAdminMode(false);
          }}
          renderLocal={state.renderLocal}
        />
      );
    } else {
      const handleSuperAdminLogout = (reason?: string) => {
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
        state.setIsSuperAdminLoggedIn(false);
        state.setIsAdminLoggedIn(false);
        try {
          sessionStorage.removeItem('isSuperAdminLoggedIn');
          sessionStorage.removeItem('isAdminLoggedIn');
          sessionStorage.removeItem('superadmin_portal_active');
          sessionStorage.removeItem('admin_portal_active');
          sessionStorage.removeItem('csrlmpToken');
          sessionStorage.removeItem('adminToken');
          sessionStorage.removeItem('token');
          sessionStorage.removeItem('csrlmpLicensePlan');
          sessionStorage.removeItem('currentUser');
        } catch {}
        clearSuperAdminMarkersFromUrl();
        state.setIsSuperAdminMode(false);
        state.setIsAdminMode(false);
        if (reason === 'inactivity' || reason?.includes('timeout')) {
          state.setIsSessionExpiredModalOpen(true);
        }
      };

      content = (
        <SuperAdminSessionGate
          key="superadmin-session-gate"
          effectiveDb={effectiveDb}
          state={state}
          onLogout={handleSuperAdminLogout}
          onViewStorefront={() => {
            try {
              sessionStorage.removeItem('admin_portal_active');
              sessionStorage.removeItem('superadmin_portal_active');
            } catch {}
            clearSuperAdminMarkersFromUrl();
            state.setIsSuperAdminMode(false);
            state.setIsAdminMode(false);
          }}
        />
      );
    }
  } else if (state.isAdminMode) {
    if (!state.isAdminLoggedIn) {
      content = (
        <AdminLoginOverlay
          key="admin-login-screen"
          db={effectiveDb}
          onLogin={(chosenLang) => {
            state.setLang(chosenLang);
          }}
          onLoginSuccess={(user?: any, chosenLang?: 'en' | 'si' | 'ta') => {
            if (chosenLang) {
              state.setLang(chosenLang);
            }
            const role = user?.role || (() => {
              try { return JSON.parse(sessionStorage.getItem('currentUser') || '{}')?.role; } catch { return null; }
            })();
            if (!isAdminPortalRole(role)) {
              state.setIsAdminLoggedIn(false);
              try {
                sessionStorage.removeItem('isAdminLoggedIn');
                sessionStorage.removeItem('admin_portal_active');
              } catch {}
              return;
            }
            state.setIsAdminLoggedIn(true);
            try {
              sessionStorage.setItem('isAdminLoggedIn', 'true');
              sessionStorage.setItem('admin_portal_active', 'true');
              sessionStorage.removeItem('superadmin_portal_active');
              sessionStorage.setItem('last_active_timestamp', String(Date.now()));
            } catch {}
            state.refreshDatabase();
          }}
          onClose={() => {
            try { sessionStorage.removeItem('admin_portal_active'); } catch {}
            clearAdminMarkersFromUrl();
            state.setIsAdminMode(false);
          }}
          onCancel={() => {
            try { sessionStorage.removeItem('admin_portal_active'); } catch {}
            clearAdminMarkersFromUrl();
            state.setIsAdminMode(false);
          }}
          renderLocal={state.renderLocal}
        />
      );
    } else {
      content = <AdminOnboardingGate effectiveDb={effectiveDb} state={state} />;
    }
  }

  return (
    <>
      <NetworkConnectivityNotifier onReconnected={state.refreshDatabase} />
      <SessionExpiredModal
        isOpen={state.isSessionExpiredModalOpen}
        onClose={() => state.setIsSessionExpiredModalOpen(false)}
        onLoginAgain={() => {
          state.setIsSessionExpiredModalOpen(false);
          if (state.expiredPortal === 'superadmin') {
            state.setIsSuperAdminMode(true);
            state.setIsAdminMode(false);
          } else if (state.expiredPortal === 'admin') {
            state.setIsAdminMode(true);
            state.setIsSuperAdminMode(false);
          } else if (state.expiredPortal === 'customer') {
            state.setIsAdminMode(false);
            state.setIsSuperAdminMode(false);
            state.setActivePage('dashboard');
          }
          state.setExpiredPortal(null);
        }}
      />
      <Suspense fallback={<AdminLoadingFallback />}>
        {content}
      </Suspense>
    </>
  );
};
