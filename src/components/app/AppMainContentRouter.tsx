import React, { Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import HomePage from '../HomePage';
import { StoreDatabase, Product } from '../../types';
import { AppState } from './useAppState';
import { getTemplateButtonClass } from '../../utils/templateButtonStyles';
import { NeutralStorefrontSkeleton } from '../common/NeutralStorefrontSkeleton';
import { LazyLayoutFactory, LazyAboutPage, LazyContactPage } from './pageLoaders';

const CustomerDashboard = lazy(() => import('../CustomerDashboard'));

const PageLoadingFallback = () => (
  <NeutralStorefrontSkeleton
    stageLabel="Loading View"
    statusMessage="Preparing page layout and catalog items..."
    progressPercent={85}
  />
);

interface AppMainContentRouterProps {
  state: AppState;
  activeDb: StoreDatabase;
  filteredProducts: Product[];
  contentWidthClass: string;
  layout: string;
  primaryColor: string;
  handleNavigateCategory: (catId: string) => void;
  handleAddToCart: (p: Product, qty?: number, v?: any) => void;
}

export function AppMainContentRouter({
  state,
  activeDb,
  filteredProducts,
  contentWidthClass,
  layout,
  primaryColor,
  handleNavigateCategory,
  handleAddToCart
}: AppMainContentRouterProps) {
  return (
    <main className={`flex-1 overflow-x-clip ${contentWidthClass}`}>
      <AnimatePresence mode="wait">
        {state.activePage === 'home' && (
          <motion.div
            key="home"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <HomePage
              db={activeDb}
              renderLocal={state.renderLocal}
              setActivePage={state.setActivePage}
              setSelectedCategory={handleNavigateCategory}
              setSelectedProduct={state.setSelectedProduct}
              toggleWishlist={state.toggleWishlist}
              wishlist={state.wishlist}
              addToCart={(p) => handleAddToCart(p, 1)}
              layout={layout}
              primaryColor={primaryColor}
              buttonClass={getTemplateButtonClass(layout, 'primary')}
            />
          </motion.div>
        )}

        {state.activePage === 'shop' && (
          <motion.div
            key="shop"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <LazyLayoutFactory.Component
              db={activeDb}
              layout={layout}
              renderLocal={state.renderLocal}
              selectedCategory={state.selectedCategory}
              setSelectedCategory={state.setSelectedCategory}
              searchQuery={state.searchQuery}
              setSearchQuery={state.setSearchQuery}
              filteredProducts={filteredProducts}
              setSelectedProduct={state.setSelectedProduct}
              addToCart={handleAddToCart}
              toggleWishlist={state.toggleWishlist}
              wishlist={state.wishlist}
              primaryColor={primaryColor}
              buttonClass={getTemplateButtonClass(layout, 'primary')}
              onSelectProduct={state.setSelectedProduct}
            />
          </motion.div>
        )}

        {state.activePage === 'about' && (
          <motion.div
            key="about"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <LazyAboutPage.Component
              db={activeDb}
              renderLocal={state.renderLocal}
              layout={layout}
              primaryColor={primaryColor}
              lang={state.lang}
            />
          </motion.div>
        )}

        {state.activePage === 'contact' && (
          <motion.div
            key="contact"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <LazyContactPage.Component
              db={activeDb}
              layout={layout}
              primaryColor={primaryColor}
              buttonClass={getTemplateButtonClass(layout, 'primary')}
              lang={state.lang}
              renderLocal={state.renderLocal}
            />
          </motion.div>
        )}

        {state.activePage === 'dashboard' && (
          <Suspense fallback={<PageLoadingFallback />}>
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <CustomerDashboard
                db={activeDb}
                onSaveDb={state.saveDatabase}
                loggedCustomer={state.loggedCustomer}
                onLoginCustomer={state.handleLoginCustomer}
                onLogoutCustomer={state.handleLogoutCustomer}
                renderLocal={state.renderLocal}
                onSearchInvoice={state.setActiveInvoiceOrder}
                primaryColor={primaryColor}
                layout={layout}
                wishlistCount={state.wishlist.length}
                onOpenWishlist={() => state.setIsWishlistOpen(true)}
                onRefreshDb={state.refreshDatabase}
                onRepurchase={(items) => {
                  state.setCart(items);
                  state.setIsCartOpen(true);
                }}
                onClose={() => state.setActivePage('home')}
                activeLanguage={state.lang}
              />
            </motion.div>
          </Suspense>
        )}
      </AnimatePresence>
    </main>
  );
}
