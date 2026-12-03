import { useEffect, Dispatch, SetStateAction } from 'react';
import { Customer, StoreDatabase } from '../../../types';
import { loadLanguagePack } from '../../../utils/translations';
import { useAppInactivityMonitor, useAppAuthBootstrap } from './useAppInactivityAndAuth';

export function checkInitialSessionTimeout(): boolean {
  try {
    const rawTimeout = Number(localStorage.getItem('session_timeout_minutes') || sessionStorage.getItem('session_timeout_minutes') || 30);
    const timeoutMinutes = Number.isFinite(rawTimeout) && rawTimeout >= 1 && rawTimeout <= 120 ? Math.round(rawTimeout) : 30;
    const lastActiveStr = sessionStorage.getItem('last_active_timestamp');
    if (lastActiveStr) {
      const lastActive = Number(lastActiveStr);
      if (lastActive && Date.now() - lastActive > timeoutMinutes * 60 * 1000) {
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
        return true;
      }
    }
  } catch {}
  return false;
}

interface PendingPasswordChangeState {
  token?: string;
  portalScope: 'superadmin' | 'admin' | 'customer';
  user: any;
}

interface UseAppSessionLifecycleProps {
  db: StoreDatabase | null;
  lang: 'en' | 'si' | 'ta';
  setLangState: Dispatch<SetStateAction<'en' | 'si' | 'ta'>>;
  setLangUpdateTick: Dispatch<SetStateAction<number>>;
  activePage: 'home' | 'shop' | 'about' | 'contact' | 'dashboard';
  setActivePage: Dispatch<SetStateAction<'home' | 'shop' | 'about' | 'contact' | 'dashboard'>>;
  isAdminMode: boolean;
  setIsAdminMode: Dispatch<SetStateAction<boolean>>;
  isAdminLoggedIn: boolean;
  setIsAdminLoggedIn: Dispatch<SetStateAction<boolean>>;
  isSuperAdminMode: boolean;
  setIsSuperAdminMode: Dispatch<SetStateAction<boolean>>;
  isSuperAdminLoggedIn: boolean;
  setIsSuperAdminLoggedIn: Dispatch<SetStateAction<boolean>>;
  loggedCustomer: Customer | null;
  setLoggedCustomer: Dispatch<SetStateAction<Customer | null>>;
  setIsSessionExpiredModalOpen: Dispatch<SetStateAction<boolean>>;
  setExpiredPortal: Dispatch<SetStateAction<'superadmin' | 'admin' | 'customer' | null>>;
  setPendingPasswordChange: Dispatch<SetStateAction<PendingPasswordChangeState | null>>;
  sessionTimeoutMinutes: number;
  setSessionTimeoutMinutes: Dispatch<SetStateAction<number>>;
}

export function useAppSessionLifecycle({
  db,
  lang,
  setLangState,
  setLangUpdateTick,
  activePage,
  setActivePage,
  isAdminMode,
  setIsAdminMode,
  isAdminLoggedIn,
  setIsAdminLoggedIn,
  isSuperAdminMode,
  setIsSuperAdminMode,
  isSuperAdminLoggedIn,
  setIsSuperAdminLoggedIn,
  loggedCustomer,
  setLoggedCustomer,
  setIsSessionExpiredModalOpen,
  setExpiredPortal,
  setPendingPasswordChange,
  sessionTimeoutMinutes,
  setSessionTimeoutMinutes
}: UseAppSessionLifecycleProps) {
  useEffect(() => {
    if (lang === 'si' || lang === 'ta') {
      loadLanguagePack(lang).then(() => {
        setLangUpdateTick(t => t + 1);
      });
    }
  }, [lang, setLangUpdateTick]);

  // Synchronize authoritative session timeout policy across server, DB config, and browser tabs
  useEffect(() => {
    const dbVal = Number(db?.config?.securitySettings?.sessionTimeoutMinutes);
    if (Number.isFinite(dbVal) && dbVal >= 1 && dbVal <= 120) {
      const clamped = Math.round(dbVal);
      setSessionTimeoutMinutes(clamped);
      try {
        localStorage.setItem('session_timeout_minutes', String(clamped));
        sessionStorage.setItem('session_timeout_minutes', String(clamped));
      } catch {}
    }
  }, [db?.config?.securitySettings?.sessionTimeoutMinutes, setSessionTimeoutMinutes]);

  useEffect(() => {
    let active = true;
    const syncSessionPolicy = async () => {
      try {
        const res = await fetch('/api/v1/auth/session-policy', { cache: 'no-store', credentials: 'include' });
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        const val = Number(data?.timeoutMinutes);
        if (res.ok && data?.success && Number.isFinite(val) && val >= 1 && val <= 120) {
          const clamped = Math.round(val);
          setSessionTimeoutMinutes(clamped);
          try {
            localStorage.setItem('session_timeout_minutes', String(clamped));
            sessionStorage.setItem('session_timeout_minutes', String(clamped));
          } catch {}
        }
      } catch {}
    };
    syncSessionPolicy();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'session_timeout_minutes' && e.newValue) {
        const val = Number(e.newValue);
        if (Number.isFinite(val) && val >= 1 && val <= 120) {
          setSessionTimeoutMinutes(Math.round(val));
        }
      }
    };
    const handlePolicyEvent = (e: Event) => {
      const val = Number((e as CustomEvent)?.detail?.timeoutMinutes);
      if (Number.isFinite(val) && val >= 1 && val <= 120) {
        setSessionTimeoutMinutes(Math.round(val));
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('session-timeout-updated', handlePolicyEvent);
    return () => {
      active = false;
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('session-timeout-updated', handlePolicyEvent);
    };
  }, [setSessionTimeoutMinutes]);

  useAppInactivityMonitor({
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
  });

  // Network Connectivity Resilience
  useEffect(() => {
    const handleNetworkOffline = () => {
      try {
        const stateSnapshot = {
          activePage,
          isAdminMode,
          isSuperAdminMode,
          timestamp: Date.now()
        };
        sessionStorage.setItem('disturbed_link_screen', JSON.stringify(stateSnapshot));
      } catch {}
    };

    const handleNetworkOnline = () => {
      try {
        const saved = sessionStorage.getItem('disturbed_link_screen');
        if (saved) {
          const snapshot = JSON.parse(saved);
          if (snapshot && Date.now() - snapshot.timestamp < 2 * 3600 * 1000) {
            if (snapshot.activePage) setActivePage(snapshot.activePage);
            if (typeof snapshot.isAdminMode === 'boolean') setIsAdminMode(snapshot.isAdminMode);
            if (typeof snapshot.isSuperAdminMode === 'boolean') setIsSuperAdminMode(snapshot.isSuperAdminMode);
          }
        }
      } catch {}
    };

    window.addEventListener('offline', handleNetworkOffline);
    window.addEventListener('online', handleNetworkOnline);
    return () => {
      window.removeEventListener('offline', handleNetworkOffline);
      window.removeEventListener('online', handleNetworkOnline);
    };
  }, [activePage, isAdminMode, isSuperAdminMode]);

  useEffect(() => {
    const hasSuperAdminUrl = () => {
      try {
        return (
          window.location.pathname === '/superadmin' ||
          window.location.pathname.startsWith('/superadmin/') ||
          window.location.search.includes('superadmin') ||
          window.location.hash.includes('superadmin')
        );
      } catch {
        return false;
      }
    };

    if (hasSuperAdminUrl()) {
      setIsSuperAdminMode(true);
    }

    const handlePopOrHashChange = () => {
      if (hasSuperAdminUrl()) {
        setIsSuperAdminMode(true);
      } else {
        try {
          if (sessionStorage.getItem('superadmin_portal_active') !== 'true') {
            setIsSuperAdminMode(false);
          }
        } catch {}
      }
    };

    window.addEventListener('popstate', handlePopOrHashChange);
    window.addEventListener('hashchange', handlePopOrHashChange);
    return () => {
      window.removeEventListener('popstate', handlePopOrHashChange);
      window.removeEventListener('hashchange', handlePopOrHashChange);
    };
  }, [setIsSuperAdminMode]);

  useEffect(() => {
    try {
      if (window.location.pathname.startsWith('/onboarding') && db && !db.config?.storefrontSetupRequired) {
        const params = new URLSearchParams(window.location.search);
        const hasInvite = Boolean(params.get('tenantId') && params.get('invite'));
        if (!hasInvite) {
          window.history.replaceState(null, '', '/');
        }
      }
    } catch {}
  }, [db]);

  useEffect(() => {
    try {
      if (isAdminMode) {
        sessionStorage.setItem('admin_portal_active', 'true');
      } else {
        sessionStorage.removeItem('admin_portal_active');
      }
    } catch {}
  }, [isAdminMode]);

  useEffect(() => {
    try {
      if (isSuperAdminMode) {
        sessionStorage.setItem('superadmin_portal_active', 'true');
      } else {
        sessionStorage.removeItem('superadmin_portal_active');
      }
    } catch {}
  }, [isSuperAdminMode]);

  useEffect(() => {
    if (isAdminMode || isSuperAdminMode) {
      const savedAdminLang = sessionStorage.getItem('admin_session_lang') as 'en' | 'si' | 'ta' | null;
      if (savedAdminLang) {
        setLangState(savedAdminLang);
      } else {
        const defaultAdminLang = db?.config?.adminDefaultLanguage || 'si';
        setLangState(defaultAdminLang);
        try {
          sessionStorage.setItem('admin_session_lang', defaultAdminLang);
        } catch {}
      }
    } else {
      const savedCustomerLang = sessionStorage.getItem('customer_session_lang') as 'en' | 'si' | 'ta' | null;
      if (savedCustomerLang) {
        setLangState(savedCustomerLang);
      } else {
        setLangState('en');
        try {
          sessionStorage.setItem('customer_session_lang', 'en');
        } catch {}
      }
    }
  }, [isAdminMode, isSuperAdminMode]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage, isAdminMode, isSuperAdminMode]);

  useAppAuthBootstrap({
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
  });
}
