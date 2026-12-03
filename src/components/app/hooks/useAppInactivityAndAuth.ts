import { useEffect, Dispatch, SetStateAction } from 'react';
import { Customer, StoreDatabase } from '../../../types';
import { isAdminPortalRole } from '../../../utils/rbac';

interface PendingPasswordChangeState {
  token?: string;
  portalScope: 'superadmin' | 'admin' | 'customer';
  user: any;
}

export function useAppInactivityMonitor(params: {
  db: StoreDatabase | null;
  loggedCustomer: Customer | null;
  setLoggedCustomer: Dispatch<SetStateAction<Customer | null>>;
  isAdminLoggedIn: boolean;
  setIsAdminLoggedIn: Dispatch<SetStateAction<boolean>>;
  isSuperAdminLoggedIn: boolean;
  setIsSuperAdminLoggedIn: Dispatch<SetStateAction<boolean>>;
  isAdminMode: boolean;
  setIsAdminMode: Dispatch<SetStateAction<boolean>>;
  isSuperAdminMode: boolean;
  setIsSuperAdminMode: Dispatch<SetStateAction<boolean>>;
  setActivePage: Dispatch<SetStateAction<'home' | 'shop' | 'about' | 'contact' | 'dashboard'>>;
  setExpiredPortal: Dispatch<SetStateAction<'superadmin' | 'admin' | 'customer' | null>>;
  setIsSessionExpiredModalOpen: Dispatch<SetStateAction<boolean>>;
  sessionTimeoutMinutes: number;
}) {
  const {
    db,
    loggedCustomer,
    setLoggedCustomer,
    isAdminLoggedIn,
    setIsAdminLoggedIn,
    isSuperAdminLoggedIn,
    setIsSuperAdminLoggedIn,
    isAdminMode,
    setIsAdminMode,
    isSuperAdminMode,
    setIsSuperAdminMode,
    setActivePage,
    setExpiredPortal,
    setIsSessionExpiredModalOpen,
    sessionTimeoutMinutes
  } = params;

  useEffect(() => {
    if (!sessionStorage.getItem('last_active_timestamp')) {
      sessionStorage.setItem('last_active_timestamp', String(Date.now()));
    }

    let lastCustomerRefresh = Date.now();
    const recordUserActivity = () => {
      const now = Date.now();
      sessionStorage.setItem('last_active_timestamp', String(now));

      if (loggedCustomer && !isAdminMode && !isSuperAdminMode) {
        const resolvedMinutes = Math.max(
          1,
          Math.min(
            120,
            Number(sessionTimeoutMinutes) || Number(db?.config?.securitySettings?.sessionTimeoutMinutes) || 30
          )
        );
        const refreshIntervalMs = Math.max(15000, Math.floor(resolvedMinutes * 30000));
        const custTok = sessionStorage.getItem('customerToken');
        if (custTok && now - lastCustomerRefresh >= refreshIntervalMs) {
          lastCustomerRefresh = now;
          fetch('/api/v1/auth/refresh', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${custTok}`
            },
            credentials: 'include',
            body: JSON.stringify({ portalScope: 'customer' })
          })
            .then(async (res) => {
              if (res.ok) {
                const data = await res.json().catch(() => ({}));
                if (data?.token) {
                  try {
                    sessionStorage.setItem('customerToken', data.token);
                  } catch {}
                }
              }
            })
            .catch(() => {});
        }
      }
    };

    const activityEvents = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    activityEvents.forEach((evt) => window.addEventListener(evt, recordUserActivity, { passive: true }));

    const interval = setInterval(() => {
      const isAnyLoggedIn = isAdminLoggedIn || isSuperAdminLoggedIn || !!loggedCustomer;
      if (!isAnyLoggedIn) return;

      const resolvedMinutes = Math.max(
        1,
        Math.min(
          120,
          Number(sessionTimeoutMinutes) || Number(db?.config?.securitySettings?.sessionTimeoutMinutes) || 30
        )
      );
      const timeoutMs = resolvedMinutes * 60 * 1000;
      const lastActive = Number(sessionStorage.getItem('last_active_timestamp') || Date.now());
      const elapsed = Date.now() - lastActive;

      const hardExpiryThreshold = isAdminMode || isSuperAdminMode ? timeoutMs + 5000 : timeoutMs;
      if (elapsed >= hardExpiryThreshold) {
        const portalScope: 'superadmin' | 'admin' | 'customer' =
          isSuperAdminLoggedIn || isSuperAdminMode ? 'superadmin' : isAdminLoggedIn || isAdminMode ? 'admin' : 'customer';

        try {
          const activeTok =
            sessionStorage.getItem('csrlmpToken') ||
            sessionStorage.getItem('adminToken') ||
            sessionStorage.getItem('customerToken') ||
            '';
          const logoutHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
          if (activeTok) logoutHeaders.Authorization = `Bearer ${activeTok}`;
          fetch('/api/v1/auth/logout', {
            method: 'POST',
            headers: logoutHeaders,
            credentials: 'include',
            body: JSON.stringify({ reason: 'inactivity' })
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
          sessionStorage.removeItem('logged_customer');
          sessionStorage.removeItem('customerToken');
          sessionStorage.removeItem('currentUser');
          sessionStorage.removeItem('last_active_timestamp');
          sessionStorage.removeItem('admin_active_tab');
          sessionStorage.removeItem('super_admin_active_tab');
        } catch {}

        setExpiredPortal(portalScope);
        setIsAdminLoggedIn(false);
        setIsSuperAdminLoggedIn(false);
        setLoggedCustomer(null);
        setIsAdminMode(false);
        setIsSuperAdminMode(false);
        setActivePage('home');
        setIsSessionExpiredModalOpen(true);
      }
    }, 5000);

    return () => {
      activityEvents.forEach((evt) => window.removeEventListener(evt, recordUserActivity));
      clearInterval(interval);
    };
  }, [
    isAdminLoggedIn,
    isSuperAdminLoggedIn,
    loggedCustomer,
    isAdminMode,
    isSuperAdminMode,
    sessionTimeoutMinutes,
    db?.config?.securitySettings?.sessionTimeoutMinutes
  ]);
}

export function useAppAuthBootstrap(params: {
  activePage: 'home' | 'shop' | 'about' | 'contact' | 'dashboard';
  setActivePage: Dispatch<SetStateAction<'home' | 'shop' | 'about' | 'contact' | 'dashboard'>>;
  isAdminMode: boolean;
  setIsAdminMode: Dispatch<SetStateAction<boolean>>;
  setIsAdminLoggedIn: Dispatch<SetStateAction<boolean>>;
  isSuperAdminMode: boolean;
  setIsSuperAdminMode: Dispatch<SetStateAction<boolean>>;
  setIsSuperAdminLoggedIn: Dispatch<SetStateAction<boolean>>;
  setLoggedCustomer: Dispatch<SetStateAction<Customer | null>>;
  setIsSessionExpiredModalOpen: Dispatch<SetStateAction<boolean>>;
  setExpiredPortal: Dispatch<SetStateAction<'superadmin' | 'admin' | 'customer' | null>>;
  setPendingPasswordChange: Dispatch<SetStateAction<PendingPasswordChangeState | null>>;
}) {
  const {
    activePage,
    setActivePage,
    isAdminMode,
    setIsAdminMode,
    setIsAdminLoggedIn,
    isSuperAdminMode,
    setIsSuperAdminMode,
    setIsSuperAdminLoggedIn,
    setLoggedCustomer,
    setIsSessionExpiredModalOpen,
    setExpiredPortal,
    setPendingPasswordChange
  } = params;

  useEffect(() => {
    const token =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || sessionStorage.getItem('customerToken') || null
        : null;
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    fetch('/api/v1/auth/me', { headers, credentials: 'include' })
      .then(async (res) => ({ status: res.status, data: await res.json().catch(() => ({})) }))
      .then(({ status, data }) => {
        if (data.success && data.user) {
          const role = data.user.role;
          if (data.user.mustChangePassword) {
            const scope: 'superadmin' | 'admin' | 'customer' =
              role === 'SuperAdmin' ? 'superadmin' : role === 'Customer' ? 'customer' : 'admin';
            setIsAdminLoggedIn(false);
            setIsSuperAdminLoggedIn(false);
            setLoggedCustomer(null);
            sessionStorage.removeItem('isAdminLoggedIn');
            sessionStorage.removeItem('isSuperAdminLoggedIn');
            sessionStorage.removeItem('logged_customer');
            setPendingPasswordChange({
              token: token || undefined,
              portalScope: scope,
              user: data.user
            });
            return;
          }
          if (role === 'SuperAdmin') {
            setIsSuperAdminLoggedIn(true);
            setIsAdminLoggedIn(false);
            sessionStorage.setItem('isSuperAdminLoggedIn', 'true');
            sessionStorage.removeItem('isAdminLoggedIn');
            sessionStorage.removeItem('admin_portal_active');
            sessionStorage.removeItem('logged_customer');
            sessionStorage.removeItem('customerToken');
            sessionStorage.setItem('currentUser', JSON.stringify(data.user));
            if (activePage === 'dashboard') {
              setActivePage('home');
            }
            try {
              const inPortalContext =
                sessionStorage.getItem('superadmin_portal_active') === 'true' ||
                window.location.pathname === '/superadmin' ||
                window.location.pathname.startsWith('/superadmin/') ||
                window.location.search.includes('superadmin') ||
                window.location.hash.includes('superadmin');
              if (inPortalContext) {
                sessionStorage.setItem('superadmin_portal_active', 'true');
                setIsSuperAdminMode(true);
                setIsAdminMode(false);
              }
            } catch {}
          } else if (isAdminPortalRole(role)) {
            setIsAdminLoggedIn(true);
            setIsSuperAdminLoggedIn(false);
            setIsSuperAdminMode(false);
            sessionStorage.setItem('isAdminLoggedIn', 'true');
            sessionStorage.removeItem('isSuperAdminLoggedIn');
            sessionStorage.removeItem('superadmin_portal_active');
            sessionStorage.removeItem('logged_customer');
            sessionStorage.removeItem('customerToken');
            sessionStorage.setItem('currentUser', JSON.stringify(data.user));
            if (activePage === 'dashboard') {
              setActivePage('home');
            }
          } else if (role === 'Customer') {
            setIsAdminLoggedIn(false);
            setIsSuperAdminLoggedIn(false);
            setIsAdminMode(false);
            setIsSuperAdminMode(false);
            sessionStorage.removeItem('isAdminLoggedIn');
            sessionStorage.removeItem('isSuperAdminLoggedIn');
            sessionStorage.removeItem('admin_portal_active');
            sessionStorage.removeItem('superadmin_portal_active');
            sessionStorage.removeItem('csrlmpToken');
            sessionStorage.removeItem('adminToken');
            sessionStorage.removeItem('token');
            sessionStorage.removeItem('csrlmpLicensePlan');
            sessionStorage.removeItem('currentUser');
            try {
              if (
                window.location.pathname === '/admin' ||
                window.location.pathname.startsWith('/admin/') ||
                window.location.pathname === '/superadmin' ||
                window.location.pathname.startsWith('/superadmin/') ||
                window.location.pathname.startsWith('/onboarding')
              ) {
                window.history.replaceState(null, '', '/');
              }
            } catch {}
            setLoggedCustomer(
              (prev) =>
                prev || {
                  id: data.user.id,
                  name: data.user.name,
                  email: data.user.email,
                  phone: '',
                  address: '',
                  totalSpent: 0,
                  createdAt: new Date().toISOString()
                }
            );
          }
        } else {
          if (status === 401 && data?.code === 'SESSION_EXPIRED') {
            setExpiredPortal(isSuperAdminMode ? 'superadmin' : isAdminMode ? 'admin' : 'customer');
            setIsSessionExpiredModalOpen(true);
            setLoggedCustomer(null);
            sessionStorage.removeItem('logged_customer');
            sessionStorage.removeItem('customerToken');
          }
          setIsAdminLoggedIn(false);
          setIsSuperAdminLoggedIn(false);
          sessionStorage.removeItem('isAdminLoggedIn');
          sessionStorage.removeItem('isSuperAdminLoggedIn');
          sessionStorage.removeItem('admin_portal_active');
          sessionStorage.removeItem('superadmin_portal_active');
          sessionStorage.removeItem('csrlmpToken');
          sessionStorage.removeItem('adminToken');
          sessionStorage.removeItem('token');
          sessionStorage.removeItem('currentUser');
        }
      })
      .catch(() => {});
  }, []);
}
