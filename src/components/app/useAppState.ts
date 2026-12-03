import { useState, startTransition } from 'react';
import { StoreDatabase, Product, Order, OrderItem, Customer, BankSlipDetails, AddedToCartToastInfo } from '../../types';
import { DEFAULT_TEMPLATE_ID, registerRuntimeSiteTemplates } from '../../utils/templateHelper';
import { registerRuntimeIndustryTemplates } from '../../data/industryProfiles';
import { syncPreloaderSnapshotToStorage } from '../../utils/preloaderHelper';
import { ConfigService } from '../../services/configService';
import { checkInitialSessionTimeout, useAppSessionLifecycle } from './hooks/useAppSessionLifecycle';
import { useAppWishlistAndAuth } from './hooks/useAppWishlistAndAuth';
import {
  parseOnboardingInviteParams,
  refreshStoreDatabaseSnapshot,
  useAppBootLoader
} from './hooks/useAppBootLoader';
import { useAppNavigationSync } from './hooks/useAppNavigationSync';

export { parseOnboardingInviteParams };

export interface OnboardingCompleteNotice {
  tenantId?: string;
  storeName?: string;
  adminEmail?: string;
  message: string;
}

export function useAppState() {
  const [isDbLoaded, setIsDbLoaded] = useState(false);
  const [db, setDb] = useState<StoreDatabase | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [dbLoadAttempt, setDbLoadAttempt] = useState(0);

  const [loadingStage, setLoadingStage] = useState<string>('Initializing');
  const [loadingMessage, setLoadingMessage] = useState<string>('Connecting to store configuration & catalog...');
  const [loadingProgress, setLoadingProgress] = useState<number>(20);

  const [settledLayout, setSettledLayout] = useState<string>(DEFAULT_TEMPLATE_ID);
  const [isSwitchingTemplate, setIsSwitchingTemplate] = useState<boolean>(false);

  const reloadDb = () => {
    setIsDbLoaded(false);
    setDbError(null);
    setLoadingStage('Initializing');
    setLoadingMessage('Reconnecting to store configuration & catalog...');
    setLoadingProgress(20);
    setDbLoadAttempt(n => n + 1);
  };
  const [, setLangUpdateTick] = useState(0);

  const [isTimedOutOnMount] = useState(() => checkInitialSessionTimeout());
  const [onboardingInviteParams, setOnboardingInviteParams] = useState<{ tenantId: string; invite: string } | null>(() => parseOnboardingInviteParams());
  const [onboardingCompleteNotice, setOnboardingCompleteNotice] = useState<OnboardingCompleteNotice | null>(null);

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    if (isTimedOutOnMount) return false;
    return sessionStorage.getItem('isAdminLoggedIn') === 'true';
  });

  const [isAdminMode, setIsAdminMode] = useState(() => {
    if (isTimedOutOnMount) return false;
    try {
      if (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/')) {
        return true;
      }
      return sessionStorage.getItem('admin_portal_active') === 'true';
    } catch {}
    return false;
  });
  const [isSuperAdminMode, setIsSuperAdminMode] = useState(() => {
    try {
      const hasSuperUrl =
        window.location.pathname === '/superadmin' ||
        window.location.pathname.startsWith('/superadmin/') ||
        window.location.search.includes('superadmin') ||
        window.location.hash.includes('superadmin');
      if (hasSuperUrl) return true;
      if (!isTimedOutOnMount && sessionStorage.getItem('superadmin_portal_active') === 'true') {
        return true;
      }
    } catch {}
    return false;
  });
  const [isSuperAdminLoggedIn, setIsSuperAdminLoggedIn] = useState(() => {
    if (isTimedOutOnMount) return false;
    return sessionStorage.getItem('isSuperAdminLoggedIn') === 'true';
  });

  const [lang, setLangState] = useState<'en' | 'si' | 'ta'>(() => {
    try {
      const isInitialAdmin = sessionStorage.getItem('isAdminLoggedIn') === 'true' ||
        sessionStorage.getItem('isSuperAdminLoggedIn') === 'true' ||
        window.location.search.includes('superadmin') ||
        window.location.hash.includes('superadmin');
      if (isInitialAdmin) {
        return (sessionStorage.getItem('admin_session_lang') as 'en' | 'si' | 'ta') || 'si';
      }
      return (sessionStorage.getItem('customer_session_lang') as 'en' | 'si' | 'ta') || 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = (newLang: 'en' | 'si' | 'ta') => {
    setLangState(newLang);
    try {
      if (isAdminMode || isSuperAdminMode) {
        sessionStorage.setItem('admin_session_lang', newLang);
      } else {
        sessionStorage.setItem('customer_session_lang', newLang);
      }
    } catch {}
  };

  const [previewLayout, setPreviewLayout] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<'home' | 'shop' | 'about' | 'contact' | 'dashboard'>(() => {
    try {
      const p = window.location.pathname;
      if (p.startsWith('/admin') || p.startsWith('/superadmin') || p.startsWith('/onboarding')) return 'home';
      const q = new URLSearchParams(window.location.search).get('page');
      if (q === 'shop' || q === 'about' || q === 'contact' || q === 'dashboard' || q === 'home') return q;
      if (p === '/shop' || p.startsWith('/shop/') || p.startsWith('/category/')) return 'shop';
      if (p === '/about' || p.startsWith('/about/')) return 'about';
      if (p === '/contact' || p.startsWith('/contact/')) return 'contact';
      if (p === '/dashboard' || p.startsWith('/dashboard/') || p === '/customer') return 'dashboard';
    } catch {}
    return 'home';
  });
  const [loggedCustomer, setLoggedCustomer] = useState<Customer | null>(() => {
    try {
      const stored = sessionStorage.getItem('logged_customer');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    try {
      const cat = new URLSearchParams(window.location.search).get('category');
      return cat ? cat : 'all';
    } catch {
      return 'all';
    }
  });
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [lastAddedItem, setLastAddedItem] = useState<AddedToCartToastInfo | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [custName, setCustName] = useState('');
  const [custFirstName, setCustFirstName] = useState('');
  const [custSurname, setCustSurname] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [addrHomeNo, setAddrHomeNo] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrLine2, setAddrLine2] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [selectedDistrictId, setSelectedDistrictId] = useState('Colombo');
  const [payMethod, setPayMethod] = useState<'cod' | 'card' | 'bank_transfer'>('cod');
  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('delivery');
  const [bankSlipUrl, setBankSlipUrl] = useState('');
  const [bankSlipTiming, setBankSlipTiming] = useState<'now' | 'later'>('now');
  const [bankSlipDetails, setBankSlipDetails] = useState<BankSlipDetails | undefined>(undefined);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [inquiryProduct, setInquiryProduct] = useState<Product | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState<Order | null>(null);
  const [activePromo, setActivePromo] = useState<{
    code: string;
    description: string;
    promoterName?: string;
    type: 'coupon' | 'referral';
  } | null>(null);

  const [isSessionExpiredModalOpen, setIsSessionExpiredModalOpen] = useState(false);
  const [expiredPortal, setExpiredPortal] = useState<'superadmin' | 'admin' | 'customer' | null>(null);
  const [pendingPasswordChange, setPendingPasswordChange] = useState<{
    token?: string;
    portalScope: 'superadmin' | 'admin' | 'customer';
    user: any;
  } | null>(null);
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState<number>(() => {
    try {
      const stored = Number(localStorage.getItem('session_timeout_minutes') || sessionStorage.getItem('session_timeout_minutes') || 30);
      if (Number.isFinite(stored) && stored >= 1 && stored <= 120) return Math.round(stored);
    } catch {}
    return 30;
  });

  useAppSessionLifecycle({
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
  });

  const {
    wishlist,
    setWishlist,
    isWishlistOpen,
    setIsWishlistOpen,
    toggleWishlist,
    clearWishlist,
    handleLoginCustomer,
    handleLogoutCustomer
  } = useAppWishlistAndAuth(loggedCustomer, setLoggedCustomer, setDb);

  useAppNavigationSync({
    loggedCustomer,
    db,
    isDbLoaded,
    selectedProduct,
    activePage,
    selectedCategory,
    isAdminMode,
    isSuperAdminMode,
    setCustName,
    setCustFirstName,
    setCustSurname,
    setCustEmail,
    setCustPhone,
    setAddrHomeNo,
    setAddrStreet,
    setAddrLine1,
    setAddrLine2,
    setPostalCode,
    setCustAddress,
    setSelectedProduct,
    setActiveImageIndex,
    setActivePage,
    setSelectedCategory,
    setFulfillmentType
  });

  useAppBootLoader({
    db,
    isDbLoaded,
    dbLoadAttempt,
    previewLayout,
    settledLayout,
    isAdminMode,
    isSuperAdminMode,
    setIsDbLoaded,
    setDb,
    setDbError,
    setLoadingStage,
    setLoadingMessage,
    setLoadingProgress,
    setSettledLayout,
    setIsSwitchingTemplate,
    setOnboardingInviteParams,
    setIsAdminMode,
    setIsSuperAdminMode,
    setLang
  });

  const saveDatabase = async (newDb: StoreDatabase) => {
    if (Array.isArray(newDb?.industryTemplates)) {
      registerRuntimeIndustryTemplates(newDb.industryTemplates);
    }
    if (Array.isArray(newDb?.siteTemplates)) {
      registerRuntimeSiteTemplates(newDb.siteTemplates);
    }
    startTransition(() => setDb(newDb));
    try {
      syncPreloaderSnapshotToStorage(newDb, lang);
    } catch {}
    if (newDb.config) {
      try {
        await ConfigService.saveStoreConfig(newDb.config);
      } catch (err: any) {
        console.warn('[useAppState] Config persistence to backend failed:', err?.message || err);
      }
    }
  };

  const renderLocal = (str: any): string => {
    if (!str) return '';
    if (typeof str === 'string') return str;
    const localized = str[lang];
    if (typeof localized === 'string' && localized.trim()) return localized;
    const fallback = str['en'];
    return typeof fallback === 'string' ? fallback : '';
  };

  const refreshDatabase = async () => {
    await refreshStoreDatabaseSnapshot({ setSettledLayout, setDb });
  };

  return {
    isDbLoaded,
    loadingStage,
    loadingMessage,
    loadingProgress,
    settledLayout,
    isSwitchingTemplate,
    db, setDb,
    saveDatabase,
    refreshDatabase,
    isSessionExpiredModalOpen, setIsSessionExpiredModalOpen,
    expiredPortal, setExpiredPortal,
    pendingPasswordChange, setPendingPasswordChange,
    sessionTimeoutMinutes, setSessionTimeoutMinutes,
    onboardingInviteParams, setOnboardingInviteParams,
    onboardingCompleteNotice, setOnboardingCompleteNotice,
    isAdminMode, setIsAdminMode,
    isAdminLoggedIn, setIsAdminLoggedIn,
    isSuperAdminMode, setIsSuperAdminMode,
    isSuperAdminLoggedIn, setIsSuperAdminLoggedIn,
    lang, setLang,
    previewLayout, setPreviewLayout,
    activePage, setActivePage,
    loggedCustomer, setLoggedCustomer,
    handleLoginCustomer, handleLogoutCustomer,
    searchQuery, setSearchQuery,
    selectedCategory, setSelectedCategory,
    cart, setCart,
    lastAddedItem, setLastAddedItem,
    isCartOpen, setIsCartOpen,
    isCheckingOut, setIsCheckingOut,
    custName, setCustName,
    custFirstName, setCustFirstName,
    custSurname, setCustSurname,
    custEmail, setCustEmail,
    custPhone, setCustPhone,
    custAddress, setCustAddress,
    addrHomeNo, setAddrHomeNo,
    addrStreet, setAddrStreet,
    addrLine1, setAddrLine1,
    addrLine2, setAddrLine2,
    postalCode, setPostalCode,
    orderNotes, setOrderNotes,
    selectedDistrictId, setSelectedDistrictId,
    payMethod, setPayMethod,
    fulfillmentType, setFulfillmentType,
    bankSlipUrl, setBankSlipUrl,
    bankSlipTiming, setBankSlipTiming,
    bankSlipDetails, setBankSlipDetails,
    selectedProduct, setSelectedProduct,
    inquiryProduct, setInquiryProduct,
    activeImageIndex, setActiveImageIndex,
    activeInvoiceOrder, setActiveInvoiceOrder,
    wishlist, setWishlist,
    isWishlistOpen, setIsWishlistOpen,
    toggleWishlist, clearWishlist,
    activePromo, setActivePromo,
    renderLocal,
    dbError,
    reloadDb
  };
}

export type AppState = ReturnType<typeof useAppState>;
