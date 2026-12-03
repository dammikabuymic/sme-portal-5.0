import { useEffect, Dispatch, SetStateAction } from 'react';
import { Customer, Product, StoreDatabase } from '../../../types';
import { isShippingLogisticsEnabled, getServiceFulfillmentLabels } from '../../../utils/industry/storefrontModeHelper';

export function useAppNavigationSync(params: {
  loggedCustomer: Customer | null;
  db: StoreDatabase | null;
  isDbLoaded: boolean;
  selectedProduct: Product | null;
  activePage: 'home' | 'shop' | 'about' | 'contact' | 'dashboard';
  selectedCategory: string;
  isAdminMode: boolean;
  isSuperAdminMode: boolean;
  setCustName: Dispatch<SetStateAction<string>>;
  setCustFirstName: Dispatch<SetStateAction<string>>;
  setCustSurname: Dispatch<SetStateAction<string>>;
  setCustEmail: Dispatch<SetStateAction<string>>;
  setCustPhone: Dispatch<SetStateAction<string>>;
  setAddrHomeNo: Dispatch<SetStateAction<string>>;
  setAddrStreet: Dispatch<SetStateAction<string>>;
  setAddrLine1: Dispatch<SetStateAction<string>>;
  setAddrLine2: Dispatch<SetStateAction<string>>;
  setPostalCode: Dispatch<SetStateAction<string>>;
  setCustAddress: Dispatch<SetStateAction<string>>;
  setSelectedProduct: Dispatch<SetStateAction<Product | null>>;
  setActiveImageIndex: Dispatch<SetStateAction<number>>;
  setActivePage: Dispatch<SetStateAction<'home' | 'shop' | 'about' | 'contact' | 'dashboard'>>;
  setSelectedCategory: Dispatch<SetStateAction<string>>;
  setFulfillmentType: Dispatch<SetStateAction<'delivery' | 'pickup'>>;
}) {
  const {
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
  } = params;

  // Sync loggedCustomer granular profile fields into checkout state whenever customer logs in or updates profile
  useEffect(() => {
    if (!loggedCustomer) return;
    const fName = loggedCustomer.firstName || (loggedCustomer.name ? loggedCustomer.name.split(' ')[0] : '');
    const sName = loggedCustomer.surname || (loggedCustomer.name && loggedCustomer.name.includes(' ') ? loggedCustomer.name.split(' ').slice(1).join(' ') : '');
    const fullName = [fName, sName].filter(Boolean).join(' ') || loggedCustomer.name || '';
    const fullAddr = loggedCustomer.address || [
      loggedCustomer.addrHomeNo,
      loggedCustomer.addrStreet,
      loggedCustomer.addrLine1,
      loggedCustomer.addrLine2,
      loggedCustomer.postalCode ? `Postal Code: ${loggedCustomer.postalCode}` : ''
    ].filter(Boolean).join(', ');

    if (fullName) setCustName(fullName);
    if (fName) setCustFirstName(fName);
    if (sName) setCustSurname(sName);
    if (loggedCustomer.email) setCustEmail(loggedCustomer.email);
    if (loggedCustomer.phone) setCustPhone(loggedCustomer.phone);
    if (loggedCustomer.addrHomeNo !== undefined) setAddrHomeNo(loggedCustomer.addrHomeNo || '');
    if (loggedCustomer.addrStreet !== undefined) setAddrStreet(loggedCustomer.addrStreet || '');
    if (loggedCustomer.addrLine1 !== undefined) setAddrLine1(loggedCustomer.addrLine1 || '');
    if (loggedCustomer.addrLine2 !== undefined) setAddrLine2(loggedCustomer.addrLine2 || '');
    if (loggedCustomer.postalCode !== undefined) setPostalCode(loggedCustomer.postalCode || '');
    if (fullAddr) setCustAddress(fullAddr);
  }, [loggedCustomer]);

  useEffect(() => {
    if (!isDbLoaded || !db?.products) return;
    try {
      const prodParam = new URLSearchParams(window.location.search).get('product');
      if (prodParam && !selectedProduct) {
        const matched = db.products.find(p => p.id === prodParam);
        if (matched) {
          setSelectedProduct(matched);
          setActiveImageIndex(0);
        }
      }
    } catch {}
  }, [isDbLoaded, db?.products]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      try {
        const path = window.location.pathname;
        if (path.startsWith('/admin') || path.startsWith('/superadmin') || path.startsWith('/onboarding')) return;
        const params = new URLSearchParams(window.location.search);
        const pageParam = params.get('page');
        if (pageParam === 'shop' || pageParam === 'about' || pageParam === 'contact' || pageParam === 'dashboard' || pageParam === 'home') {
          setActivePage(pageParam);
        } else if (path === '/shop' || path.startsWith('/shop/') || path.startsWith('/category/')) {
          setActivePage('shop');
        } else if (path === '/about' || path.startsWith('/about/')) {
          setActivePage('about');
        } else if (path === '/contact' || path.startsWith('/contact/')) {
          setActivePage('contact');
        } else if (path === '/dashboard' || path.startsWith('/dashboard/') || path === '/customer') {
          setActivePage('dashboard');
        } else {
          setActivePage('home');
        }
        setSelectedCategory(params.get('category') || 'all');
      } catch {}
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || isAdminMode || isSuperAdminMode) return;
    try {
      const path = window.location.pathname;
      if (path.startsWith('/admin') || path.startsWith('/superadmin') || path.startsWith('/onboarding')) return;
      const canonicalPath =
        path === '/shop' || path.startsWith('/shop/') || path.startsWith('/category/') ||
        path === '/about' || path.startsWith('/about/') ||
        path === '/contact' || path.startsWith('/contact/') ||
        path === '/dashboard' || path.startsWith('/dashboard/') || path === '/customer'
          ? '/'
          : path;
      const urlParams = new URLSearchParams(window.location.search);
      if (activePage === 'home') urlParams.delete('page');
      else urlParams.set('page', activePage);
      if (!selectedCategory || selectedCategory === 'all' || activePage !== 'shop') urlParams.delete('category');
      else urlParams.set('category', selectedCategory);
      if (selectedProduct?.id) urlParams.set('product', selectedProduct.id);
      else urlParams.delete('product');

      const nextQs = urlParams.toString();
      const targetUrl = `${canonicalPath}${nextQs ? `?${nextQs}` : ''}${window.location.hash || ''}`;
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash || ''}`;
      if (targetUrl !== currentUrl) {
        window.history.replaceState(null, '', targetUrl);
      }
    } catch {}
  }, [activePage, selectedCategory, selectedProduct?.id, isAdminMode, isSuperAdminMode]);

  // Dynamically align default fulfillment mode only when store shipping configuration / industry sector changes
  useEffect(() => {
    if (!db?.config) return;
    const shippingEnabled = isShippingLogisticsEnabled(db.config);
    if (!shippingEnabled) {
      const labels = getServiceFulfillmentLabels(db.config.industry);
      setFulfillmentType(labels.primaryFulfillmentValue);
    }
  }, [db?.config?.enableShippingLogistics, db?.config?.industry]);
}
