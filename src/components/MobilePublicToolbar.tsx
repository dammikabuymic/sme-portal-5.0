import React, { useState } from 'react';
import {
  Home,
  ShoppingBag,
  Info,
  Phone,
  Zap,
  ShoppingCart,
  User,
  Heart,
  MoreHorizontal,
  X,
  ExternalLink
} from 'lucide-react';
import { StoreDatabase } from '../types';
import { usePublicTranslation } from '../utils/translations';
import { isProductPricesVisible } from '../utils/industry/storefrontModeHelper';

interface MobilePublicToolbarProps {
  db?: StoreDatabase | null;
  renderLocal?: (str: any) => string;
  activePage: 'home' | 'shop' | 'about' | 'contact' | 'dashboard';
  setActivePage: (page: 'home' | 'shop' | 'about' | 'contact' | 'dashboard') => void;
  setSelectedCategory?: (catId: string) => void;
  isCartOpen?: boolean;
  cartCount: number;
  setIsCartOpen: (open: boolean) => void;
  isWishlistOpen?: boolean;
  wishlistCount?: number;
  setIsWishlistOpen?: (open: boolean) => void;
  loggedCustomer: any;
  primaryColor?: string;
}

export default function MobilePublicToolbar({
  db,
  renderLocal = (val: any) => (typeof val === 'string' ? val : val?.en || ''),
  activePage,
  setActivePage,
  setSelectedCategory,
  isCartOpen = false,
  cartCount,
  setIsCartOpen,
  isWishlistOpen = false,
  wishlistCount = 0,
  setIsWishlistOpen,
  loggedCustomer,
  primaryColor = '#047857'
}: MobilePublicToolbarProps) {
  const { t } = usePublicTranslation(undefined, renderLocal);
  const [morePagesOpen, setMorePagesOpen] = useState(false);

  const closeOverlays = () => {
    setIsCartOpen(false);
    setIsWishlistOpen?.(false);
    setMorePagesOpen(false);
  };

  const menus =
    db?.config?.menuManager && db.config.menuManager.length > 0
      ? db.config.menuManager
      : [
          { id: 'home', name: { en: 'Home', si: 'මුල් පිටුව', ta: 'முகப்பு' }, enabled: true },
          { id: 'shop', name: { en: 'Shop', si: 'කඩය', ta: 'கடை' }, enabled: true },
          { id: 'about', name: { en: 'About', si: 'අප ගැන', ta: 'பற்றி' }, enabled: true },
          { id: 'contact', name: { en: 'Contact', si: 'සම්බන්ධ', ta: 'தொடர்பு' }, enabled: true }
        ];

  const enabledMenus = menus.filter((m) => m.enabled !== false);
  const corePageOrder = ['home', 'shop', 'about', 'contact'];
  const coreMenus = corePageOrder
    .map((id) => enabledMenus.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));
  const extraMenus = enabledMenus.filter((m) => !corePageOrder.includes(m.id));

  const pricesVisible = isProductPricesVisible(db?.config);

  const navigateToMenu = (menu: any) => {
    const rawUrl = typeof menu?.url === 'string' ? menu.url.trim() : '';
    if (rawUrl && (rawUrl.startsWith('http://') || rawUrl.startsWith('https://'))) {
      const a = document.createElement('a');
      a.href = rawUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      closeOverlays();
      return;
    }

    const targetPage: 'home' | 'shop' | 'about' | 'contact' | 'dashboard' = ['home', 'shop', 'about', 'contact', 'dashboard'].includes(menu.id)
      ? menu.id
      : 'shop';

    if (targetPage === 'shop') {
      setSelectedCategory?.('all');
    }
    closeOverlays();
    setActivePage(targetPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getShortLabel = (menu: any, fallback: string): string => {
    if (menu.id === 'about') {
      const raw = renderLocal(menu.name) || fallback;
      return raw.toLowerCase() === 'about us' ? 'About' : raw;
    }
    if (menu.id === 'contact') {
      const raw = renderLocal(menu.name) || fallback;
      return raw.toLowerCase() === 'contact us' ? 'Contact' : raw;
    }
    return renderLocal(menu.name) || fallback;
  };

  const renderPageIcon = (id: string, isActive: boolean) => {
    const style = isActive ? { color: primaryColor } : undefined;
    const cls = 'w-[18px] h-[18px] shrink-0 transition-transform';
    switch (id) {
      case 'home':
        return <Home className={cls} style={style} />;
      case 'shop':
        return <ShoppingBag className={cls} style={style} />;
      case 'about':
        return <Info className={cls} style={style} />;
      case 'contact':
      default:
        return <Phone className={cls} style={style} />;
    }
  };

  const accountLabel = loggedCustomer?.firstName
    ? String(loggedCustomer.firstName).split(' ')[0]
    : loggedCustomer?.name
      ? String(loggedCustomer.name).split(' ')[0]
      : t('account') || 'Account';

  return (
    <>
      {morePagesOpen && extraMenus.length > 0 && (
        <div
          className="md:hidden fixed inset-0 z-[48] bg-black/40 backdrop-blur-xs flex items-end"
          onClick={() => setMorePagesOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Additional storefront pages"
        >
          <div
            className="w-full bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 p-4 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] shadow-2xl space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-white">More Storefront Pages</span>
              <button
                type="button"
                onClick={() => setMorePagesOpen(false)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 bg-transparent border-0 cursor-pointer"
                aria-label="Close pages menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {extraMenus.map((menu) => {
                const label = renderLocal(menu.name) || menu.id;
                const hasUrl = Boolean(typeof (menu as any).url === 'string' && (menu as any).url.startsWith('http'));
                return (
                  <button
                    key={menu.id}
                    type="button"
                    onClick={() => navigateToMenu(menu)}
                    className="min-h-[44px] w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700 cursor-pointer"
                  >
                    <span className="truncate">{label}</span>
                    {hasUrl && <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile storefront navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 z-50 px-1 pt-1 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
        style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="flex items-stretch justify-between gap-0.5 text-center w-full">
          {/* Core Storefront Pages: Home, Shop, About, Contact */}
          {coreMenus.map((menu) => {
            const isActive = !isCartOpen && !isWishlistOpen && !morePagesOpen && activePage === menu.id;
            const fullLabel = renderLocal(menu.name) || menu.id;
            const shortLabel = getShortLabel(menu, fullLabel);
            return (
              <button
                key={menu.id}
                type="button"
                aria-label={`${fullLabel} page`}
                aria-current={isActive ? 'page' : undefined}
                title={fullLabel}
                onClick={() => navigateToMenu(menu)}
                className={`min-h-[48px] min-w-0 flex-1 flex flex-col items-center justify-center px-0.5 py-1 rounded-xl transition cursor-pointer border-0 relative focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${
                  isActive
                    ? 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-950 dark:text-white font-bold'
                    : 'bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full"
                    style={{ backgroundColor: primaryColor }}
                  />
                )}
                {renderPageIcon(menu.id, isActive)}
                <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full block">
                  {shortLabel}
                </span>
              </button>
            );
          })}

          {/* Optional Extra Custom Pages Trigger */}
          {extraMenus.length > 0 && (
            <button
              type="button"
              aria-label="More pages"
              aria-expanded={morePagesOpen}
              onClick={() => {
                setIsCartOpen(false);
                setIsWishlistOpen?.(false);
                setMorePagesOpen((prev) => !prev);
              }}
              className={`min-h-[48px] min-w-0 flex-1 flex flex-col items-center justify-center px-0.5 py-1 rounded-xl transition cursor-pointer border-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${
                morePagesOpen
                  ? 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-950 dark:text-white font-bold'
                  : 'bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
              }`}
            >
              <MoreHorizontal className="w-[18px] h-[18px] shrink-0" />
              <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full block">More</span>
            </button>
          )}

          {/* Wishlist */}
          <button
            type="button"
            id="mobile-bottom-wishlist-btn"
            aria-label={`${t('wishlist') || 'Wishlist'}, ${wishlistCount} ${t('items_suffix') || 'items'}`}
            aria-pressed={isWishlistOpen}
            onClick={() => {
              setIsCartOpen(false);
              setMorePagesOpen(false);
              setIsWishlistOpen?.(!isWishlistOpen);
            }}
            className={`min-h-[48px] min-w-0 flex-1 flex flex-col items-center justify-center px-0.5 py-1 rounded-xl transition cursor-pointer relative border-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${
              isWishlistOpen
                ? 'bg-rose-50/90 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-bold'
                : 'bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
            }`}
            title={`${t('wishlist') || 'Wishlist'} (${wishlistCount})`}
          >
            <div className="relative inline-flex items-center justify-center">
              <Heart
                className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                  wishlistCount > 0 || isWishlistOpen ? 'text-rose-600 fill-rose-500' : ''
                }`}
              />
              {wishlistCount > 0 && (
                <span
                  className="absolute -top-1.5 -right-2 text-white text-[9px] min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center font-bold tabular-nums shadow-2xs"
                  style={{ backgroundColor: '#e11d48' }}
                >
                  {wishlistCount}
                </span>
              )}
            </div>
            <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full block">
              {t('wishlist') || 'Wishlist'}
            </span>
          </button>

          {/* Cart / Inquire */}
          {pricesVisible ? (
            <button
              type="button"
              id="mobile-bottom-cart-btn"
              aria-label={`${t('cart') || 'Cart'}, ${cartCount} ${t('items_suffix') || 'items'}`}
              aria-pressed={isCartOpen}
              onClick={() => {
                setIsWishlistOpen?.(false);
                setMorePagesOpen(false);
                setIsCartOpen(!isCartOpen);
              }}
              className={`min-h-[48px] min-w-0 flex-1 flex flex-col items-center justify-center px-0.5 py-1 rounded-xl transition cursor-pointer relative border-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${
                isCartOpen
                  ? 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-950 dark:text-white font-bold'
                  : 'bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
              }`}
              title={`${t('cart') || 'Cart'} (${cartCount})`}
            >
              {isCartOpen && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full"
                  style={{ backgroundColor: primaryColor }}
                />
              )}
              <div className="relative inline-flex items-center justify-center">
                <ShoppingCart className="w-[18px] h-[18px] shrink-0" style={{ color: isCartOpen ? primaryColor : undefined }} />
                {cartCount > 0 && (
                  <span
                    className="absolute -top-1.5 -right-2 text-white text-[9px] min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center font-bold tabular-nums shadow-2xs"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full block">
                {t('cart') || 'Cart'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              id="mobile-bottom-inquire-btn"
              aria-label="Inquire"
              onClick={() => {
                closeOverlays();
                setActivePage('contact');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[48px] min-w-0 flex-1 flex flex-col items-center justify-center px-0.5 py-1 rounded-xl transition cursor-pointer relative border-0 bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden"
            >
              <Zap className="w-[18px] h-[18px] shrink-0" />
              <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full block">Inquire</span>
            </button>
          )}

          {/* Account / Customer Dashboard */}
          <button
            type="button"
            id="mobile-bottom-account-btn"
            aria-label={loggedCustomer ? `${t('account') || 'Account'}: ${loggedCustomer.name}` : t('account') || 'Account'}
            aria-current={!isCartOpen && !isWishlistOpen && !morePagesOpen && activePage === 'dashboard' ? 'page' : undefined}
            title={loggedCustomer ? `${t('account') || 'Account'}: ${loggedCustomer.name}` : t('account') || 'Account'}
            onClick={() => {
              closeOverlays();
              setActivePage('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`min-h-[48px] min-w-0 flex-1 flex flex-col items-center justify-center px-0.5 py-1 rounded-xl transition cursor-pointer relative border-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${
              !isCartOpen && !isWishlistOpen && !morePagesOpen && activePage === 'dashboard'
                ? 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-950 dark:text-white font-bold'
                : 'bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
            }`}
          >
            {!isCartOpen && !isWishlistOpen && !morePagesOpen && activePage === 'dashboard' && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full"
                style={{ backgroundColor: primaryColor }}
              />
            )}
            <User className="w-[18px] h-[18px] shrink-0" style={{ color: !isCartOpen && !isWishlistOpen && !morePagesOpen && activePage === 'dashboard' ? primaryColor : undefined }} />
            <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full block">
              {accountLabel}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
