import { useState, useEffect, Dispatch, SetStateAction } from 'react';
import { Customer, StoreDatabase } from '../../../types';

export function useAppWishlistAndAuth(
  loggedCustomer: Customer | null,
  setLoggedCustomer: Dispatch<SetStateAction<Customer | null>>,
  setDb: Dispatch<SetStateAction<StoreDatabase | null>>
) {
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ceylon_organics_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('ceylon_organics_wishlist', JSON.stringify(wishlist));
    } catch {}

    if (loggedCustomer) {
      const currentCustWishlist = Array.isArray(loggedCustomer.wishlist) ? loggedCustomer.wishlist : [];
      const hasChanged = wishlist.length !== currentCustWishlist.length || wishlist.some(id => !currentCustWishlist.includes(id));
      if (hasChanged) {
        const updatedCust: Customer = {
          ...loggedCustomer,
          wishlist: [...wishlist]
        };
        setLoggedCustomer(updatedCust);
        try {
          sessionStorage.setItem('logged_customer', JSON.stringify(updatedCust));
        } catch {}

        setDb(prev => {
          if (!prev) return prev;
          const existing = prev.customers || [];
          const updatedCusts = existing.map(c => (c.id === updatedCust.id || c.email === updatedCust.email) ? updatedCust : c);
          return { ...prev, customers: updatedCusts };
        });

        const customerToken = typeof window !== 'undefined' ? sessionStorage.getItem('customerToken') : null;
        const isAdminActive = typeof window !== 'undefined' && (
          sessionStorage.getItem('isAdminLoggedIn') === 'true' ||
          sessionStorage.getItem('isSuperAdminLoggedIn') === 'true'
        );
        if (customerToken && !isAdminActive) {
          fetch('/api/v1/customers', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${customerToken}`
            },
            credentials: 'include',
            body: JSON.stringify(updatedCust)
          }).catch(() => {});
        }
      }
    }
  }, [wishlist, loggedCustomer?.id]);

  const toggleWishlist = (productId: string) => {
    setWishlist(prev => prev.includes(productId) ? prev.filter(x => x !== productId) : [...prev, productId]);
  };

  const clearWishlist = () => {
    setWishlist([]);
  };

  const handleLoginCustomer = (customer: Customer) => {
    const customerWishlist = Array.isArray(customer.wishlist) ? customer.wishlist : [];
    const mergedWishlist = Array.from(new Set([...wishlist, ...customerWishlist]));
    const updatedCust: Customer = {
      ...customer,
      wishlist: mergedWishlist
    };

    setWishlist(mergedWishlist);
    setLoggedCustomer(updatedCust);

    try {
      sessionStorage.setItem('logged_customer', JSON.stringify(updatedCust));
      sessionStorage.setItem('last_active_timestamp', String(Date.now()));
      localStorage.setItem('ceylon_organics_wishlist', JSON.stringify(mergedWishlist));
    } catch {}

    setDb(prev => {
      if (!prev) return prev;
      const existing = prev.customers || [];
      const updatedCusts = existing.some(c => c.id === updatedCust.id || c.email === updatedCust.email)
        ? existing.map(c => (c.id === updatedCust.id || c.email === updatedCust.email) ? updatedCust : c)
        : [...existing, updatedCust];
      return { ...prev, customers: updatedCusts };
    });

    const customerToken = typeof window !== 'undefined' ? sessionStorage.getItem('customerToken') : null;
    const isAdminActive = typeof window !== 'undefined' && (
      sessionStorage.getItem('isAdminLoggedIn') === 'true' ||
      sessionStorage.getItem('isSuperAdminLoggedIn') === 'true'
    );
    if (customerToken && !isAdminActive) {
      fetch('/api/v1/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${customerToken}`
        },
        credentials: 'include',
        body: JSON.stringify(updatedCust)
      }).catch(() => {});
    }
  };

  const handleLogoutCustomer = () => {
    setLoggedCustomer(null);
    try {
      sessionStorage.removeItem('logged_customer');
      sessionStorage.removeItem('customerToken');
    } catch {}
    fetch('/api/v1/auth/customer/logout', {
      method: 'POST',
      credentials: 'include'
    }).catch(() => {});
  };

  return {
    wishlist,
    setWishlist,
    isWishlistOpen,
    setIsWishlistOpen,
    toggleWishlist,
    clearWishlist,
    handleLoginCustomer,
    handleLogoutCustomer
  };
}
