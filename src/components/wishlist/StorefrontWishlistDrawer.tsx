import React, { useState, useEffect } from 'react';
import {
  Heart,
  X,
  ShoppingCart,
  Trash2,
  ShoppingBag
} from 'lucide-react';
import { StoreDatabase, Customer, Product } from '../../types';
import { WishlistCustomerAuthModal } from './components/WishlistCustomerAuthModal';
import { WishlistAccountBanner, WishlistProductItemRow } from './components/WishlistDrawerItems';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';

export interface StorefrontWishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wishlist: string[];
  toggleWishlist: (id: string) => void;
  clearWishlist: () => void;
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  primaryColor?: string;
  layout?: string;
  addToCart: (product: Product, quantity?: number) => void;
  onSelectProduct?: (product: Product) => void;
  loggedCustomer: Customer | null;
  onLoginCustomer: (customer: Customer) => void;
  setActivePage: (page: any) => void;
  onSaveDb: (db: StoreDatabase) => void;
}

export function StorefrontWishlistDrawer({
  isOpen,
  onClose,
  wishlist,
  toggleWishlist,
  clearWishlist,
  db,
  renderLocal,
  primaryColor = '#047857',
  layout = 'emerald',
  addToCart,
  onSelectProduct,
  loggedCustomer,
  onLoginCustomer,
  setActivePage,
  onSaveDb
}: StorefrontWishlistDrawerProps) {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [addedItemIds, setAddedItemIds] = useState<Record<string, boolean>>({});

  // Close wishlist drawer on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Resolve products in wishlist
  const showPrices = isProductPricesVisible(db?.config);
  const allProducts = db?.products || [];
  const wishlistProducts = wishlist
    .map(id => allProducts.find(p => p.id === id))
    .filter(Boolean) as Product[];

  const handleAddToCartWithFeedback = (product: Product) => {
    addToCart(product, 1);
    setAddedItemIds(prev => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedItemIds(prev => ({ ...prev, [product.id]: false }));
    }, 1800);
  };

  const handleAddAllToCart = () => {
    const inStockItems = wishlistProducts.filter(p => (p.stock ?? 1) > 0);
    inStockItems.forEach(p => addToCart(p, 1));
    const newFeedback: Record<string, boolean> = {};
    inStockItems.forEach(p => { newFeedback[p.id] = true; });
    setAddedItemIds(prev => ({ ...prev, ...newFeedback }));
    setTimeout(() => {
      setAddedItemIds({});
    }, 2000);
  };

  const handleAuthSuccess = (customer: Customer) => {
    onLoginCustomer(customer);
    // Persist updated customer list in database
    const existing = db.customers || [];
    const updated = existing.some(c => c.id === customer.id || c.email === customer.email)
      ? existing.map(c => (c.id === customer.id || c.email === customer.email) ? customer : c)
      : [...existing, customer];
    onSaveDb({ ...db, customers: updated });
  };

  const handleRedirectToPortal = () => {
    onClose();
    setActivePage('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="wishlist-drawer-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed top-0 left-0 right-0 bottom-[calc(3.625rem+env(safe-area-inset-bottom,0px))] md:inset-0 z-[45] md:z-50 bg-slate-900/80 backdrop-blur-xs flex justify-end"
      >
        <div 
          className="bg-white w-full max-w-lg h-full shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200"
          id="storefront-wishlist-drawer"
        >
          {/* Top Drawer Header */}
          <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/70">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                <Heart className="w-4.5 h-4.5 fill-rose-500" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 id="wishlist-drawer-title" className="text-base font-black text-slate-800 tracking-tight">
                    My Wishlist
                  </h2>
                  <span className="px-2 py-0.5 text-[10px] font-black rounded-full bg-rose-100 text-rose-700">
                    {wishlist.length} {wishlist.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  Your saved Ceylon artisanal products & organic favorites
                </p>
              </div>
            </div>

            <button 
              type="button" 
              onClick={onClose} 
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition cursor-pointer border-0 bg-transparent"
              aria-label="Close Wishlist"
              title="Close Wishlist"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <WishlistAccountBanner
            loggedCustomer={loggedCustomer}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onRedirectToPortal={handleRedirectToPortal}
          />

          {/* Scrollable Products List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {wishlistProducts.length === 0 ? (
              /* Empty State */
              <div className="py-16 px-6 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-rose-50 border border-rose-100 text-rose-400 flex items-center justify-center mx-auto shadow-inner">
                  <Heart className="w-8 h-8 stroke-1.5" />
                </div>
                <div className="space-y-1 max-w-xs mx-auto">
                  <h3 className="text-base font-black text-slate-800">
                    Your Wishlist is Empty
                  </h3>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed">
                    Explore our curated catalog and featured collections in {renderLocal(db.config?.title) || 'our store'}.
                    Click the heart icon on any item to save it here!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setActivePage('shop');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer border-0"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Explore Our Shop</span>
                </button>
              </div>
            ) : (
              /* List of Saved Products */
              wishlistProducts.map(product => (
                <WishlistProductItemRow
                  key={product.id}
                  product={product}
                  db={db}
                  renderLocal={renderLocal}
                  showPrices={showPrices}
                  isAdded={Boolean(addedItemIds[product.id])}
                  onSelectProduct={onSelectProduct}
                  onToggleWishlist={toggleWishlist}
                  onAddToCart={handleAddToCartWithFeedback}
                />
              ))
            )}
          </div>

          {/* Bottom Action Bar */}
          {wishlistProducts.length > 0 && (
            <div className="p-4 border-t border-slate-200/80 bg-slate-50/80 space-y-2.5">
              <div className="flex items-center gap-2">
                {showPrices && (
                  <button
                    type="button"
                    onClick={handleAddAllToCart}
                    className="flex-1 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer border-0"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add All In-Stock to Cart</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={clearWishlist}
                  className="py-3 px-4 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-bold text-xs rounded-xl border border-slate-200 hover:border-rose-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
                  title="Clear all items from wishlist"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 bg-transparent border-0 cursor-pointer"
                >
                  Continue Browsing Store
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Auth Modal for Direct Login/Registration to Save Wishlist */}
      <WishlistCustomerAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        db={db}
        wishlist={wishlist}
        onSuccessLoginOrRegister={handleAuthSuccess}
        onRedirectToDashboard={handleRedirectToPortal}
      />
    </>
  );
}
