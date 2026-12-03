import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StoreDatabase, Product, ProductVariant } from '../../types';
import { Leaf, ShoppingBag, ArrowUpDown, Search, Sparkles, X } from 'lucide-react';
import { GroceryProductCard } from './grocery/GroceryProductCard';
import { GroceryCategorySidebar } from './grocery/GroceryCategorySidebar';
import { usePublicTranslation } from '../../utils/translations';
import { isProductPricesVisible, isShippingLogisticsEnabled, getServiceFulfillmentLabels } from '../../utils/industry/storefrontModeHelper';
import { getConfiguredProductGridClass, isMobileTwoColumnGrid } from '../../utils/storefrontLayoutConfig';

interface GroceryGridLayoutProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  selectedCategory: string;
  setSelectedCategory: (catId: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredProducts: Product[];
  setSelectedProduct: (product: Product) => void;
  addToCart: (product: Product, qty?: number, variant?: ProductVariant) => void;
  toggleWishlist: (id: string) => void;
  wishlist: string[];
  primaryColor: string;
}

export default function GroceryGridLayout({
  db,
  renderLocal,
  selectedCategory,
  setSelectedCategory,
  searchQuery,
  setSearchQuery,
  filteredProducts,
  setSelectedProduct,
  addToCart,
  toggleWishlist,
  wishlist,
  primaryColor
}: GroceryGridLayoutProps) {
  const [quantities, setQuantities] = useState<{ [productId: string]: number }>({});
  const [selectedVariants, setSelectedVariants] = useState<{ [productId: string]: ProductVariant }>({});
  const [sortBy, setSortBy] = useState<'default' | 'priceAsc' | 'priceDesc' | 'rating'>('default');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const { t } = usePublicTranslation(undefined, renderLocal);

  const handleQtyChange = (productId: string, delta: number) => {
    setQuantities(prev => {
      const current = prev[productId] || 1;
      const next = Math.max(1, current + delta);
      return { ...prev, [productId]: next };
    });
  };

  const getQty = (productId: string) => quantities[productId] || 1;

  const handleVariantSelect = (productId: string, variant: ProductVariant) => {
    setSelectedVariants(prev => ({ ...prev, [productId]: variant }));
  };

  const getActiveVariant = (product: Product): ProductVariant | undefined => {
    if (!product.variants || product.variants.length === 0) return undefined;
    return selectedVariants[product.id] || product.variants[0];
  };

  const processedProducts = filteredProducts
    .filter(p => !onlyInStock || (p.stock > 0 || (p.variants && p.variants.some(v => v.stock > 0))))
    .sort((a, b) => {
      const aVar = getActiveVariant(a);
      const bVar = getActiveVariant(b);
      const aPrice = aVar?.price !== undefined ? aVar.price : (a.discountPrice || a.price);
      const bPrice = bVar?.price !== undefined ? bVar.price : (b.discountPrice || b.price);

      if (sortBy === 'priceAsc') return aPrice - bPrice;
      if (sortBy === 'priceDesc') return bPrice - aPrice;
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      return 0;
    });

  const sections = db.config.pageSections?.shop;
  const showHero = sections?.hero !== false;
  const showFilters = sections?.filters !== false;
  const showProducts = sections?.products !== false;
  const showPrices = isProductPricesVisible(db.config);
  const shippingEnabled = isShippingLogisticsEnabled(db.config);
  const serviceLabels = getServiceFulfillmentLabels(db.config?.industry);
  const shopGridClass = getConfiguredProductGridClass(db.config, 'shop', processedProducts.length, {
    defaultMaxDesktop: 3,
    defaultMaxTablet: 2
  });
  const isShopMobileTwoCol = isMobileTwoColumnGrid(db.config, 'shop', processedProducts.length);

  return (
    <div className="w-full bg-[#F8FAF9] dark:bg-[#0B1110] text-slate-900 dark:text-slate-100 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6 font-sans">
        {/* Hero Retail Banner */}
        {showHero && (
          <div
            className="text-white p-6 sm:p-8 rounded-3xl shadow-md flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden transition-all"
            style={{ backgroundColor: primaryColor || '#059669' }}
          >
            <div className="space-y-2.5 text-center md:text-left z-10 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-emerald-100 text-[11px] font-semibold tracking-wider uppercase">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{renderLocal(db.config.heroBadge) || 'Curated Essentials Collection'}</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold font-sans tracking-tight text-balance">
                {renderLocal(db.config.title) || 'High-Density Essentials Collection'}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-50/90 font-medium leading-relaxed">
                {renderLocal(db.config.description) || 'Optimized for quick orders, custom packaging & express nationwide delivery.'}
              </p>
            </div>

            <div className="z-10 shrink-0 bg-black/20 backdrop-blur-md p-4 rounded-2xl border border-white/15 text-center min-w-[190px]">
              {shippingEnabled ? (
                <>
                  <span className="text-[11px] font-semibold text-emerald-100 uppercase tracking-wider block">{t('logistics_guarantee')}</span>
                  <p className="text-sm font-bold font-mono tabular-nums text-white mt-1">{t('fast_delivery_days')}</p>
                  <span className="text-[11px] text-emerald-100/80 block mt-0.5">{t('insured_courier')}</span>
                </>
              ) : (
                <>
                  <span className="text-[11px] font-semibold text-emerald-100 uppercase tracking-wider block">Service Fulfillment</span>
                  <p className="text-sm font-bold font-mono text-white mt-1">{serviceLabels.primaryOptionLabel}</p>
                  <span className="text-[11px] text-emerald-100/80 block mt-0.5">No courier shipping required</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Mobile Horizontal Category Tabs */}
        {showFilters && (
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto scrollbar-none py-2 border-b border-slate-200 dark:border-[#1E2D29]">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 min-h-[42px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap tabular-nums ${
                selectedCategory === 'all'
                  ? 'bg-emerald-700 text-white border-transparent shadow-xs'
                  : 'bg-white dark:bg-[#131D1B] border-slate-200 dark:border-[#1E2D29] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1A2825]'
              }`}
              style={{ backgroundColor: selectedCategory === 'all' ? (primaryColor || '#059669') : undefined }}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>{t('all_items')}</span>
              <span className="opacity-80 font-mono text-[11px]">({db.products.length})</span>
            </button>

            {db.categories.map(cat => {
              const count = db.products.filter(p => p.categoryId === cat.id).length;
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 min-h-[42px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap tabular-nums ${
                    isActive
                      ? 'bg-emerald-700 text-white border-transparent shadow-xs'
                      : 'bg-white dark:bg-[#131D1B] border-slate-200 dark:border-[#1E2D29] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1A2825]'
                  }`}
                  style={{ backgroundColor: isActive ? (primaryColor || '#059669') : undefined }}
                >
                  <Leaf className="w-3.5 h-3.5 shrink-0" />
                  <span>{renderLocal(cat.name)}</span>
                  <span className="opacity-80 font-mono text-[11px]">({count})</span>
                </button>
              );
            })}
          </div>
        )}

        <div className={`grid grid-cols-1 ${showFilters ? 'lg:grid-cols-4' : 'lg:grid-cols-1'} gap-8`}>
          {/* Desktop Sticky Left Category & Filter Sidebar */}
          {showFilters && (
            <GroceryCategorySidebar
              db={db}
              renderLocal={renderLocal}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              onlyInStock={onlyInStock}
              setOnlyInStock={setOnlyInStock}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
            />
          )}

          {/* Main Product Grid Column */}
          {showProducts && (
            <div className={`${showFilters ? 'lg:col-span-3' : 'lg:col-span-1'} space-y-5`}>
              {/* Top Control Header */}
              <div className="bg-white dark:bg-[#131D1B] border border-slate-200 dark:border-[#1E2D29] rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {t('showing_items', { count: processedProducts.length })}
                  </span>
                  {selectedCategory !== 'all' && (
                    <button
                      onClick={() => setSelectedCategory('all')}
                      className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer hover:bg-emerald-100 transition"
                    >
                      <span>{renderLocal(db.categories.find(c => c.id === selectedCategory)?.name || '')}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                  {/* Mobile Search Input */}
                  <div className="lg:hidden relative flex-1 max-w-[210px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder={t('search_products_placeholder')}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full min-h-[38px] bg-slate-50 dark:bg-[#0B1110] border border-slate-200 dark:border-[#1E2D29] text-slate-900 dark:text-slate-100 rounded-xl pl-8 pr-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Sort Dropdown */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0B1110] px-3 min-h-[38px] rounded-xl border border-slate-200 dark:border-[#1E2D29] shrink-0">
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-medium hidden sm:inline">{t('sort_label')}</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="bg-transparent text-slate-900 dark:text-slate-100 font-semibold outline-none cursor-pointer text-xs"
                    >
                      <option className="bg-white dark:bg-[#131D1B] text-slate-900 dark:text-slate-100" value="default">{t('sort_featured')}</option>
                      {showPrices && <option className="bg-white dark:bg-[#131D1B] text-slate-900 dark:text-slate-100" value="priceAsc">{t('sort_price_asc')}</option>}
                      {showPrices && <option className="bg-white dark:bg-[#131D1B] text-slate-900 dark:text-slate-100" value="priceDesc">{t('sort_price_desc')}</option>}
                      <option className="bg-white dark:bg-[#131D1B] text-slate-900 dark:text-slate-100" value="rating">{t('sort_rating')}</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Animated Category Transition Area */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedCategory}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  {processedProducts.length === 0 ? (
                    <div className="bg-white dark:bg-[#131D1B] border border-slate-200 dark:border-[#1E2D29] rounded-3xl p-12 text-center text-slate-400 space-y-3">
                      <ShoppingBag className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
                      <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">{t('no_matching_items')}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                        {t('try_reset_search')}
                      </p>
                      <button
                        onClick={() => { setSelectedCategory('all'); setSearchQuery(''); setOnlyInStock(false); }}
                        className="bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold px-5 py-2.5 min-h-[42px] rounded-xl hover:bg-slate-800 dark:hover:bg-emerald-500 transition cursor-pointer border-0"
                      >
                        {t('reset_all_filters')}
                      </button>
                    </div>
                  ) : (
                    <div className={`grid ${shopGridClass} ${isShopMobileTwoCol ? 'gap-2.5' : 'gap-5'} sm:gap-6`}>
                      {processedProducts.map(p => {
                        const activeVariant = getActiveVariant(p);
                        const qty = getQty(p.id);
                        const isWish = wishlist.includes(p.id);

                        return (
                          <GroceryProductCard
                            key={p.id}
                            product={p}
                            db={db}
                            renderLocal={renderLocal}
                            activeVariant={activeVariant}
                            selectedVariants={selectedVariants}
                            onVariantSelect={handleVariantSelect}
                            qty={qty}
                            onQtyChange={handleQtyChange}
                            isWishlist={isWish}
                            onToggleWishlist={toggleWishlist}
                            onSelectProduct={setSelectedProduct}
                            onAddToCart={addToCart}
                            compactMobile={isShopMobileTwoCol}
                          />
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
