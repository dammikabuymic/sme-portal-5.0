import React, { Suspense, lazy, useLayoutEffect, useState, useEffect, useRef } from 'react';
import { AnimatePresence } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { useAppState } from './useAppState';
import { useAppCart } from './useAppCart';
import { useAppCatalogContext } from './useAppCatalogContext';
import { AppDbErrorScreen, AppMaintenanceScreen, AppStoreSetupPendingScreen } from './AppStatusScreens';
import { AppMainContentRouter } from './AppMainContentRouter';
import { AppAdminOverlays } from './AppAdminOverlays';
import { AppPasswordChangeGate, AppOnboardingNoticeBanner, AppOnboardingInviteGate } from './AppShellGates';
import { SessionExpiredModal } from '../common/SessionExpiredModal';
import StorefrontHeader from '../StorefrontHeader';
import StorefrontFooter from '../StorefrontFooter';
import LowBandwidthBar from '../LowBandwidthBar';
import MobilePublicToolbar from '../MobilePublicToolbar';
import FloatingScrollButtons from '../common/FloatingScrollButtons';
import { NeutralStorefrontSkeleton } from '../common/NeutralStorefrontSkeleton';
import { StorefrontLaunchExperience } from '../common/StorefrontLaunchExperience';
import { readPreloaderSnapshotFromStorage, PreloaderSnapshot } from '../../utils/preloaderHelper';
import { StorefrontSocialProofToast } from '../home/components/StorefrontSocialProofToast';
import { StorefrontAddedToCartToast } from '../common/StorefrontAddedToCartToast';
import { PublicContentProtection } from '../common/PublicContentProtection';
import { useTheme } from '../../context/ThemeContext';
import { resolveCanonicalTemplateId, DEFAULT_TEMPLATE_ID } from '../../utils/templateHelper';
import { PublicLanguageProvider } from '../../utils/translations';

const StorefrontCart = lazy(() => import('../StorefrontCart'));
const StorefrontWishlistDrawer = lazy(() => import('../wishlist').then(m => ({ default: m.StorefrontWishlistDrawer })));
const ProductDetailModal = lazy(() => import('../ProductDetailModal'));
const OrderSuccessInvoiceModal = lazy(() => import('../OrderSuccessInvoiceModal'));
const ProductInquiryModal = lazy(() => import('../common/ProductInquiryModal').then(m => ({ default: m.ProductInquiryModal })));

export function AppShell() {
  const state = useAppState();
  const { syncFromDb, applyResolvedTemplate } = useTheme();
  const { handleAddToCart, updateCartQuantity, handlePlaceOrder } = useAppCart(state);
  const { activeDb, filteredProducts, contentWidthClass, handleNavigateCategory } = useAppCatalogContext(state);

  useLayoutEffect(() => {
    if (state.isDbLoaded && state.db?.config) {
      syncFromDb(state.db);
    }
  }, [state.isDbLoaded, state.db?.config, syncFromDb]);

  useLayoutEffect(() => {
    if (state.isDbLoaded && state.settledLayout) {
      const mode = state.db?.config?.themeMode === 'dark' ? 'dark' : 'light';
      applyResolvedTemplate(state.settledLayout, mode);
    }
  }, [state.isDbLoaded, state.settledLayout, state.db?.config?.themeMode, applyResolvedTemplate]);

  const [preloaderSnapshot] = useState<PreloaderSnapshot>(() => readPreloaderSnapshotFromStorage());
  const [isPreloaderDismissed, setIsPreloaderDismissed] = useState(() => {
    try {
      if (typeof window === 'undefined') return true;
      const path = window.location.pathname;
      if (path.startsWith('/admin') || path.startsWith('/superadmin') || path.startsWith('/onboarding')) {
        return true;
      }
    } catch {}
    return false;
  });
  const [isPreloaderClosing, setIsPreloaderClosing] = useState(false);
  const mountTimeRef = useRef(Date.now());
  const pendingCategoryIntentRef = useRef<string | null>(null);

  const isAdminRoute = Boolean(
    state.isAdminMode ||
    state.isSuperAdminMode ||
    state.onboardingInviteParams ||
    (typeof window !== 'undefined' && (
      window.location.pathname.startsWith('/admin') ||
      window.location.pathname.startsWith('/superadmin') ||
      window.location.pathname.startsWith('/onboarding')
    ))
  );

  useEffect(() => {
    if (!state.isDbLoaded || !activeDb || isPreloaderDismissed) return;

    const isExplicitlyDisabled =
      isAdminRoute ||
      activeDb?.config?.preloaderConfig?.enabled === false ||
      preloaderSnapshot.enabled === false;

    if (isExplicitlyDisabled) {
      setIsPreloaderDismissed(true);
      return;
    }

    const minHold = activeDb.config?.preloaderConfig?.minHoldMs ?? preloaderSnapshot.minHoldMs ?? 0;
    const elapsed = Date.now() - mountTimeRef.current;
    const remainingWait = Math.max(0, minHold - elapsed);

    const closeTimer = window.setTimeout(() => {
      setIsPreloaderClosing(true);
      const finishTimer = window.setTimeout(() => {
        setIsPreloaderDismissed(true);
        if (pendingCategoryIntentRef.current) {
          handleNavigateCategory(pendingCategoryIntentRef.current);
          pendingCategoryIntentRef.current = null;
        }
      }, 220);
      return () => window.clearTimeout(finishTimer);
    }, remainingWait);

    return () => window.clearTimeout(closeTimer);
  }, [state.isDbLoaded, activeDb, isPreloaderDismissed, preloaderSnapshot, isAdminRoute, handleNavigateCategory]);

  const handlePreloaderSkip = () => {
    setIsPreloaderClosing(true);
    setTimeout(() => {
      setIsPreloaderDismissed(true);
      if (pendingCategoryIntentRef.current) {
        handleNavigateCategory(pendingCategoryIntentRef.current);
        pendingCategoryIntentRef.current = null;
      }
    }, 120);
  };

  const handlePreloaderCategorySelect = (categoryId?: string) => {
    if (categoryId) {
      pendingCategoryIntentRef.current = categoryId;
    }
    if (state.isDbLoaded && activeDb) {
      handlePreloaderSkip();
    }
  };

  const layout = state.settledLayout || DEFAULT_TEMPLATE_ID;
  const activeSettings = state.db?.config?.templateSettings?.[resolveCanonicalTemplateId(layout, state.db?.siteTemplates)] as any;
  const primaryColor = activeSettings?.primaryColor || state.db?.config?.primaryColor || '#047857';

  if (state.dbError && !activeDb) {
    return (
      <AppDbErrorScreen
        dbError={state.dbError}
        onRetry={state.reloadDb}
        onOpenAdmin={() => state.setIsAdminMode(true)}
      />
    );
  }

  if (!state.isDbLoaded || !activeDb) {
    if (isAdminRoute || preloaderSnapshot.enabled === false) {
      return (
        <NeutralStorefrontSkeleton
          stageLabel={state.loadingStage}
          statusMessage={state.loadingMessage}
          progressPercent={state.loadingProgress}
        />
      );
    }
    return (
      <StorefrontLaunchExperience
        snapshot={preloaderSnapshot}
        stageLabel={state.loadingStage}
        statusMessage={state.loadingMessage}
        progressPercent={state.loadingProgress}
        onSkip={handlePreloaderSkip}
        onSelectCategoryIntent={handlePreloaderCategorySelect}
      />
    );
  }

  if (state.onboardingInviteParams) {
    return <AppOnboardingInviteGate state={state} />;
  }

  const handleSessionExpiredLoginAgain = () => {
    state.setIsSessionExpiredModalOpen(false);
    if (state.expiredPortal === 'superadmin') {
      state.setIsSuperAdminMode(true);
      state.setIsAdminMode(false);
    } else if (state.expiredPortal === 'admin') {
      state.setIsAdminMode(true);
      state.setIsSuperAdminMode(false);
    } else {
      state.setActivePage('dashboard');
    }
    state.setExpiredPortal(null);
  };

  if (state.pendingPasswordChange) {
    return <AppPasswordChangeGate state={state} />;
  }

  if (state.isSuperAdminMode || state.isAdminMode) {
    return <AppAdminOverlays state={state} activeDb={activeDb} />;
  }

  if (activeDb?.config?.storefrontSetupRequired) {
    return (
      <>
        <AppStoreSetupPendingScreen
          onOpenAdmin={() => state.setIsAdminMode(true)}
          onOpenSuperAdmin={() => state.setIsSuperAdminMode(true)}
        />
        <SessionExpiredModal
          isOpen={state.isSessionExpiredModalOpen}
          onClose={() => state.setIsSessionExpiredModalOpen(false)}
          onLoginAgain={handleSessionExpiredLoginAgain}
        />
      </>
    );
  }

  if (activeDb?.config?.storefrontDisabled) {
    return (
      <>
        <AppMaintenanceScreen
          activeDb={activeDb}
          renderLocal={state.renderLocal}
          onOpenAdmin={() => state.setIsAdminMode(true)}
          onOpenSuperAdmin={() => state.setIsSuperAdminMode(true)}
        />
        <SessionExpiredModal
          isOpen={state.isSessionExpiredModalOpen}
          onClose={() => state.setIsSessionExpiredModalOpen(false)}
          onLoginAgain={handleSessionExpiredLoginAgain}
        />
      </>
    );
  }

  return (
    <PublicLanguageProvider lang={state.lang}>
      <div className="min-h-screen bg-slate-50 dark:bg-[#0a0f1d] flex flex-col font-sans text-slate-900 dark:text-slate-100 transition-colors duration-200">
        {!isPreloaderDismissed && !isAdminRoute && (
          <StorefrontLaunchExperience
            snapshot={preloaderSnapshot}
            stageLabel="Ready"
            statusMessage="Entering storefront"
            progressPercent={100}
            isClosing={isPreloaderClosing}
            onSkip={handlePreloaderSkip}
            onSelectCategoryIntent={handlePreloaderCategorySelect}
          />
        )}
        {state.isSwitchingTemplate && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-4 right-4 z-[60] bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-lg rounded-xl px-3.5 py-2 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 backdrop-blur-md"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 shrink-0" />
            <span>Preparing template view...</span>
          </div>
        )}
        <PublicContentProtection enabled={false} />
        <LowBandwidthBar db={activeDb} onSaveDb={state.saveDatabase} lang={state.lang} />

      <StorefrontHeader
        db={activeDb}
        lang={state.lang}
        setLang={state.setLang}
        activePage={state.activePage}
        setActivePage={state.setActivePage}
        isAdminMode={state.isAdminMode}
        setIsAdminMode={state.setIsAdminMode}
        setIsCartOpen={state.setIsCartOpen}
        cartCount={state.cart.reduce((sum, item) => sum + item.quantity, 0)}
        setIsWishlistOpen={state.setIsWishlistOpen}
        wishlistCount={state.wishlist.length}
        layout={layout}
        primaryColor={primaryColor}
        renderLocal={state.renderLocal}
        onSearchInvoice={state.setActiveInvoiceOrder}
        loggedCustomer={state.loggedCustomer}
        onLogoutCustomer={state.handleLogoutCustomer}
        setSelectedCategory={handleNavigateCategory}
        setSearchQuery={state.setSearchQuery}
        onSelectProduct={state.setSelectedProduct}
      />

      {state.onboardingCompleteNotice && state.activePage === 'home' && (
        <AppOnboardingNoticeBanner
          notice={state.onboardingCompleteNotice}
          onDismiss={() => state.setOnboardingCompleteNotice(null)}
          onOpenAdminLogin={() => {
            state.setOnboardingCompleteNotice(null);
            state.setIsAdminMode(true);
          }}
        />
      )}

      <AppMainContentRouter
        state={state}
        activeDb={activeDb}
        filteredProducts={filteredProducts}
        contentWidthClass={contentWidthClass}
        layout={layout}
        primaryColor={primaryColor}
        handleNavigateCategory={handleNavigateCategory}
        handleAddToCart={handleAddToCart}
      />

      <StorefrontFooter
        db={activeDb}
        renderLocal={state.renderLocal}
        footerBg={(activeDb.config.templateSettings?.[resolveCanonicalTemplateId(layout, activeDb.siteTemplates)] as any)?.footerBg || ''}
        layout={layout}
        lang={state.lang}
        setActivePage={state.setActivePage}
        setSelectedCategory={handleNavigateCategory}
        onAdminToggle={() => state.setIsAdminMode(true)}
        onServiceToggle={() => state.setIsSuperAdminMode(true)}
      />

      <FloatingScrollButtons />

      <StorefrontSocialProofToast
        db={activeDb}
        renderLocal={state.renderLocal}
        setSelectedProduct={state.setSelectedProduct}
        isCartToastActive={Boolean(state.lastAddedItem)}
      />

      <StorefrontAddedToCartToast
        item={state.lastAddedItem}
        onClose={() => state.setLastAddedItem(null)}
        onViewCart={() => state.setIsCartOpen(true)}
        onUpdateQuantity={(delta) => {
          if (state.lastAddedItem) {
            updateCartQuantity(state.lastAddedItem.productId, delta);
          }
        }}
        renderLocal={state.renderLocal}
        onSelectProduct={state.setSelectedProduct}
        db={activeDb}
        cartCount={state.cart.reduce((sum, item) => sum + item.quantity, 0)}
      />

      <MobilePublicToolbar
        db={activeDb}
        renderLocal={state.renderLocal}
        activePage={state.activePage}
        setActivePage={state.setActivePage}
        setSelectedCategory={handleNavigateCategory}
        isCartOpen={state.isCartOpen}
        cartCount={state.cart.reduce((sum, item) => sum + item.quantity, 0)}
        setIsCartOpen={state.setIsCartOpen}
        isWishlistOpen={state.isWishlistOpen}
        wishlistCount={state.wishlist.length}
        setIsWishlistOpen={state.setIsWishlistOpen}
        loggedCustomer={state.loggedCustomer}
        primaryColor={primaryColor}
      />

      {state.isCartOpen && (
        <Suspense fallback={null}>
          <StorefrontCart
            db={activeDb}
            renderLocal={state.renderLocal}
            cart={state.cart}
            updateCartQuantity={updateCartQuantity}
            isCheckingOut={state.isCheckingOut}
            setIsCheckingOut={state.setIsCheckingOut}
            custName={state.custName}
            setCustName={state.setCustName}
            custFirstName={state.custFirstName}
            setCustFirstName={state.setCustFirstName}
            custSurname={state.custSurname}
            setCustSurname={state.setCustSurname}
            custEmail={state.custEmail}
            setCustEmail={state.setCustEmail}
            custPhone={state.custPhone}
            setCustPhone={state.setCustPhone}
            custAddress={state.custAddress}
            setCustAddress={state.setCustAddress}
            addrHomeNo={state.addrHomeNo}
            setAddrHomeNo={state.setAddrHomeNo}
            addrStreet={state.addrStreet}
            setAddrStreet={state.setAddrStreet}
            addrLine1={state.addrLine1}
            setAddrLine1={state.setAddrLine1}
            addrLine2={state.addrLine2}
            setAddrLine2={state.setAddrLine2}
            postalCode={state.postalCode}
            setPostalCode={state.setPostalCode}
            orderNotes={state.orderNotes}
            setOrderNotes={state.setOrderNotes}
            selectedDistrictId={state.selectedDistrictId}
            setSelectedDistrictId={state.setSelectedDistrictId}
            payMethod={state.payMethod}
            setPayMethod={state.setPayMethod}
            fulfillmentType={state.fulfillmentType}
            setFulfillmentType={state.setFulfillmentType}
            bankSlipUrl={state.bankSlipUrl}
            setBankSlipUrl={state.setBankSlipUrl}
            bankSlipTiming={state.bankSlipTiming}
            setBankSlipTiming={state.setBankSlipTiming}
            bankSlipDetails={state.bankSlipDetails}
            setBankSlipDetails={state.setBankSlipDetails}
            isAdminMode={state.isAdminMode}
            loggedCustomer={state.loggedCustomer}
            onLoginCustomer={state.handleLoginCustomer}
            onSaveDb={state.saveDatabase}
            setActivePage={state.setActivePage}
            handlePlaceOrder={handlePlaceOrder}
            onClose={() => state.setIsCartOpen(false)}
          />
        </Suspense>
      )}

      {state.isWishlistOpen && (
        <Suspense fallback={null}>
          <StorefrontWishlistDrawer
            isOpen={state.isWishlistOpen}
            onClose={() => state.setIsWishlistOpen(false)}
            wishlist={state.wishlist}
            toggleWishlist={state.toggleWishlist}
            clearWishlist={state.clearWishlist}
            db={activeDb}
            renderLocal={state.renderLocal}
            primaryColor={primaryColor}
            layout={layout}
            addToCart={(p, qty = 1) => handleAddToCart(p, qty)}
            onSelectProduct={(p) => state.setSelectedProduct(p)}
            loggedCustomer={state.loggedCustomer}
            onLoginCustomer={state.handleLoginCustomer}
            setActivePage={state.setActivePage}
            onSaveDb={state.saveDatabase}
          />
        </Suspense>
      )}

      <AnimatePresence>
        {state.selectedProduct && (
          <Suspense fallback={null}>
            <ProductDetailModal
              product={state.selectedProduct}
              db={activeDb}
              onClose={() => {
                state.setSelectedProduct(null);
                try {
                  const url = new URL(window.location.href);
                  if (url.searchParams.has('product')) {
                    url.searchParams.delete('product');
                    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
                  }
                } catch {}
              }}
              renderLocal={state.renderLocal}
              addToCart={(p, qty = 1, v) => handleAddToCart(p, qty, v)}
              toggleWishlist={state.toggleWishlist}
              wishlist={state.wishlist}
              primaryColor={primaryColor}
              layout={layout}
            />
          </Suspense>
        )}
      </AnimatePresence>

      {state.activeInvoiceOrder && (
        <Suspense fallback={null}>
          <OrderSuccessInvoiceModal
            order={state.activeInvoiceOrder}
            db={activeDb}
            onClose={() => state.setActiveInvoiceOrder(null)}
            primaryColor={primaryColor}
            layout={layout}
          />
        </Suspense>
      )}

      {state.inquiryProduct && (
        <Suspense fallback={null}>
          <ProductInquiryModal
            product={state.inquiryProduct}
            db={activeDb}
            onClose={() => state.setInquiryProduct(null)}
            renderLocal={state.renderLocal}
            loggedCustomer={state.loggedCustomer}
            primaryColor={primaryColor}
          />
        </Suspense>
      )}
      <SessionExpiredModal
        isOpen={state.isSessionExpiredModalOpen}
        onClose={() => state.setIsSessionExpiredModalOpen(false)}
        onLoginAgain={handleSessionExpiredLoginAgain}
      />
      </div>
    </PublicLanguageProvider>
  );
}
