import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Heart,
  LogOut,
  User
} from 'lucide-react';
import { StoreDatabase, Order, Product } from '../types';
import { ShopDropdownMenu } from './header/ShopDropdownMenu';
import { OrderTrackingLookup } from './header/OrderTrackingLookup';
import { MobileNavigationDrawer } from './header/MobileNavigationDrawer';
import { resolveHeaderBgClass, HeaderBrandLogo } from './header/HeaderBrandAndStyles';
import { getContentWidthClass } from '../utils/themeController';
import { getIsLowBandwidthMode } from '../utils/lowBandwidthHelper';
import { resolveTemplateRenderArchetype } from '../utils/templateHelper';
import { usePublicTranslation } from '../utils/translations';
import { isProductPricesVisible } from '../utils/industry/storefrontModeHelper';

interface StorefrontHeaderProps {
  db: StoreDatabase;
  lang: 'en' | 'si' | 'ta';
  setLang: (lang: 'en' | 'si' | 'ta') => void;
  activePage: 'home' | 'shop' | 'about' | 'contact' | 'dashboard';
  setActivePage: (page: 'home' | 'shop' | 'about' | 'contact' | 'dashboard') => void;
  isAdminMode: boolean;
  setIsAdminMode: (admin: boolean) => void;
  setIsCartOpen: (open: boolean) => void;
  cartCount: number;
  setIsWishlistOpen?: (open: boolean) => void;
  wishlistCount?: number;
  layout: string;
  primaryColor: string;
  renderLocal: (str: any) => string;
  onSearchInvoice: (order: Order) => void;
  loggedCustomer: any;
  onLogoutCustomer?: () => void;
  setSelectedCategory?: (catId: string) => void;
  setSearchQuery?: (q: string) => void;
  onSelectProduct?: (product: Product) => void;
}

export default function StorefrontHeader({
  db,
  lang,
  setLang,
  activePage,
  setActivePage,
  isAdminMode,
  setIsAdminMode,
  setIsCartOpen,
  cartCount,
  setIsWishlistOpen,
  wishlistCount = 0,
  layout,
  primaryColor,
  renderLocal,
  onSearchInvoice,
  loggedCustomer,
  onLogoutCustomer,
  setSelectedCategory,
  setSearchQuery,
  onSelectProduct
}: StorefrontHeaderProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isLowBandwidth = getIsLowBandwidthMode();
  const { t } = usePublicTranslation(lang);

  useEffect(() => {
    setLogoFailed(false);
  }, [db?.config?.logoUrl]);

  const safeRenderLocal = typeof renderLocal === 'function' ? renderLocal : (str: any) => {
    if (!str) return '';
    if (typeof str === 'string') return str;
    const localized = str[lang];
    if (typeof localized === 'string' && localized.trim()) return localized;
    const fallback = str['en'];
    return typeof fallback === 'string' ? fallback : '';
  };

  const normLayout = resolveTemplateRenderArchetype(layout, db?.siteTemplates);
  const isGold = normLayout === 'gold';
  const headerBg = resolveHeaderBgClass(normLayout);

  const menus = db?.config?.menuManager || [
    { id: 'home', name: { en: 'Home', si: 'මුල් පිටුව', ta: 'முகப்பு' }, enabled: true },
    { id: 'shop', name: { en: 'Shop', si: 'කඩය', ta: 'கடை' }, enabled: true, showCategories: true },
    { id: 'about', name: { en: 'About Us', si: 'අප ගැන', ta: 'எங்களைப் பற்றி' }, enabled: true },
    { id: 'contact', name: { en: 'Contact', si: 'සම්බන්ධ වන්න', ta: 'தொடர்பு கொள்ள' }, enabled: true }
  ];

  const handleMenuNavigation = (page: any, catId?: string) => {
    const rawUrl = typeof page.url === 'string' ? page.url.trim() : '';
    if (rawUrl && (rawUrl.startsWith('http://') || rawUrl.startsWith('https://'))) {
      const a = document.createElement('a');
      a.href = rawUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      setMobileMenuOpen(false);
      return;
    }

    const targetPage = ['home', 'shop', 'about', 'contact', 'dashboard'].includes(page.id) ? page.id : 'shop';
    if (targetPage === 'shop') {
      const nextCat = catId || 'all';
      setSearchQuery?.('');
      setSelectedCategory?.(nextCat);
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('page', 'shop');
        url.searchParams.set('category', nextCat);
        url.searchParams.delete('product');
        window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      } catch {}
    }
    setActivePage(targetPage as any);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMobileSubmenuProduct = (prod: Product) => {
    const nextCat = prod.categoryId || 'all';
    setSearchQuery?.('');
    setSelectedCategory?.(nextCat);
    setActivePage('shop');
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('page', 'shop');
      url.searchParams.set('category', nextCat);
      url.searchParams.set('product', prod.id);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {}
    onSelectProduct?.(prod);
    setMobileMenuOpen(false);
  };

  return (
    <header className={`sticky top-0 z-40 transition-colors ${headerBg}`}>
      <div className={`${getContentWidthClass(db?.config?.maxDesktopContentWidth)} px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-4 relative`}>
        <HeaderBrandLogo
          db={db}
          lang={lang}
          isAdminMode={isAdminMode}
          isGold={isGold}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          setActivePage={setActivePage}
          logoFailed={logoFailed}
          setLogoFailed={setLogoFailed}
          isLowBandwidth={isLowBandwidth}
          primaryColor={primaryColor}
          safeRenderLocal={safeRenderLocal}
        />

        {!isAdminMode && (
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1 bg-slate-100/80 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/60 relative">
            {menus.filter(m => m.enabled).map(page => {
              const isActive = activePage === page.id;
              const menuName = safeRenderLocal(page.name);

              const isShopSubmenuActive = (
                page.id === 'shop' &&
                db?.config?.shopSubmenuEnabled !== false &&
                page.showCategories !== false
              );

              if (isShopSubmenuActive) {
                return (
                  <ShopDropdownMenu
                    key={page.id}
                    isActive={isActive}
                    menuName={menuName}
                    db={db}
                    selectedCategories={page.selectedCategories}
                    renderLocal={safeRenderLocal}
                    setActivePage={setActivePage}
                    setSelectedCategory={setSelectedCategory}
                    setSearchQuery={setSearchQuery}
                    onSelectProduct={onSelectProduct}
                    primaryColor={primaryColor}
                  />
                );
              }

              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => handleMenuNavigation(page)}
                  className={`px-3.5 py-1.5 text-xs font-semibold transition-all rounded-lg cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${
                    isActive
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {menuName}
                </button>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div className="flex items-center gap-0.5 sm:gap-1 bg-slate-100/90 dark:bg-slate-800/90 p-0.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60" role="group" aria-label="Language selector">
            {(['en', 'si', 'ta'] as const).map(langOpt => (
              <button
                key={langOpt}
                type="button"
                onClick={() => setLang(langOpt)}
                aria-label={`Switch language to ${langOpt === 'en' ? 'English' : langOpt === 'si' ? 'Sinhala' : 'Tamil'}`}
                className={`px-1.5 sm:px-2.5 py-1 text-[9px] sm:text-[10px] font-bold rounded-lg transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${
                  lang === langOpt ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {langOpt === 'en' ? 'EN' : langOpt === 'si' ? 'සිං' : 'தமிழ்'}
              </button>
            ))}
          </div>

          {!isAdminMode && setIsWishlistOpen && (
            <button
              type="button"
              onClick={() => setIsWishlistOpen(true)}
              className="relative p-2 rounded-xl transition cursor-pointer text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden"
              title={t('view_wishlist')}
              aria-label={`${t('view_wishlist')}, ${wishlistCount} ${t('items_suffix')}`}
            >
              <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>
          )}

          {!isAdminMode && (
            isProductPricesVisible(db?.config) ? (
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="relative flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-white font-bold text-xs shadow-xs transition hover:brightness-105 active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden"
                style={{ backgroundColor: primaryColor || '#047857' }}
                title={t('view_cart')}
                aria-label={`${t('view_cart')}, ${cartCount} ${t('items_suffix')}`}
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="hidden sm:inline">{t('cart')}</span>
                {cartCount > 0 && (
                  <span className="bg-white/25 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ml-0.5 tabular-nums">
                    {cartCount}
                  </span>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActivePage('contact')}
                className="relative flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-white font-bold text-xs shadow-xs transition hover:brightness-105 active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden"
                style={{ backgroundColor: primaryColor || '#047857' }}
                title="Submit Qualification Inquiry"
              >
                <span className="hidden sm:inline">Inquire</span>
              </button>
            )
          )}

          {!isAdminMode && (
            <button
              type="button"
              onClick={() => {
                setActivePage('dashboard');
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`p-2 rounded-xl border transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${
                activePage === 'dashboard'
                  ? 'bg-slate-900 dark:bg-emerald-700 text-white border-slate-900 dark:border-emerald-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200/70 dark:border-slate-700'
              }`}
              title={loggedCustomer ? `${t('account')}: ${loggedCustomer.name}` : t('sign_in_orders')}
              aria-label={loggedCustomer ? `${t('account')}: ${loggedCustomer.name}` : t('sign_in_orders')}
            >
              <User className="w-4 h-4" />
            </button>
          )}

          {!isAdminMode && loggedCustomer && onLogoutCustomer && (
            <button
              type="button"
              onClick={onLogoutCustomer}
              className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-hidden"
              title={t('sign_out')}
              aria-label={t('sign_out')}
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}

          {!isAdminMode && (
            <OrderTrackingLookup
              orders={db?.orders || []}
              onSearchInvoice={onSearchInvoice}
            />
          )}

          {isAdminMode && (
            <button
              type="button"
              onClick={() => setIsAdminMode(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
            >
              {t('exit_console')}
            </button>
          )}
        </div>
      </div>

      {!isAdminMode && mobileMenuOpen && (
        <MobileNavigationDrawer
          db={db}
          menus={menus}
          activePage={activePage}
          safeRenderLocal={safeRenderLocal}
          isLowBandwidth={isLowBandwidth}
          onNavigateMenu={handleMenuNavigation}
          onSelectSubmenuProduct={handleMobileSubmenuProduct}
        />
      )}
    </header>
  );
}
