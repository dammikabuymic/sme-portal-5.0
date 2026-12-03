import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StoreDatabase, Product, ProductVariant } from '../../types';
import { Search, ShoppingBag, Sparkles, X } from 'lucide-react';
import { usePublicTranslation } from '../../utils/translations';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';
import { ShopProductCard } from './shared/ShopProductCard';
import { getConfiguredProductGridClass, isMobileTwoColumnGrid } from '../../utils/storefrontLayoutConfig';

interface ClassicBoutiqueLayoutProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  selectedCategory: string;
  setSelectedCategory: (catId: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredProducts: Product[];
  setSelectedProduct: (product: Product) => void;
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  toggleWishlist: (id: string) => void;
  wishlist: string[];
  primaryColor: string;
}

export default function ClassicBoutiqueLayout({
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
}: ClassicBoutiqueLayoutProps) {
  const [sortBy, setSortBy] = useState<'default' | 'priceAsc' | 'priceDesc' | 'rating'>('default');
  const [selectedVariants, setSelectedVariants] = useState<{ [productId: string]: ProductVariant }>({});
  const [onlyInStock, setOnlyInStock] = useState(false);

  const handleVariantSelect = (productId: string, variant: ProductVariant) => {
    setSelectedVariants(prev => ({ ...prev, [productId]: variant }));
  };

  const getActiveVariant = (product: Product): ProductVariant | undefined => {
    if (!product.variants || product.variants.length === 0) return undefined;
    return selectedVariants[product.id] || product.variants[0];
  };

  const sections = db.config.pageSections?.shop;
  const showHero = sections?.hero !== false;
  const showFilters = sections?.filters !== false;
  const showProducts = sections?.products !== false;
  const showPrices = isProductPricesVisible(db.config);

  const processedProducts = filteredProducts
    .filter(p => !onlyInStock || (p.stock > 0 || (p.variants && p.variants.some(v => v.stock > 0))))
    .sort((a, b) => {
      const aVariant = getActiveVariant(a);
      const bVariant = getActiveVariant(b);
      const aPrice = aVariant?.price !== undefined ? aVariant.price : (a.discountPrice || a.price);
      const bPrice = bVariant?.price !== undefined ? bVariant.price : (b.discountPrice || b.price);

      if (sortBy === 'priceAsc') return aPrice - bPrice;
      if (sortBy === 'priceDesc') return bPrice - aPrice;
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      return 0;
    });

  const { t } = usePublicTranslation(undefined, renderLocal);
  const shopGridClass = getConfiguredProductGridClass(db.config, 'shop', processedProducts.length, {
    defaultMaxDesktop: 3,
    defaultMaxTablet: 2
  });
  const isShopMobileTwoCol = isMobileTwoColumnGrid(db.config, 'shop', processedProducts.length);

  return (
    <div className="w-full px-4 sm:px-6 py-8 font-sans bg-[#FAF8F5] dark:bg-[#11100E] text-stone-900 dark:text-stone-100 transition-colors">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Banner */}
        {showHero && (
          <div className="bg-[#1C1917] text-white rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-md relative overflow-hidden text-left border border-[#2E2A26]">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-amber-400 text-[11px] uppercase font-semibold tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{renderLocal(db.config.heroBadge) || 'Exclusive Boutique Collection'}</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight font-serif text-white">
                {renderLocal(db.config.title) || 'Classic Collection'}
              </h2>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                {renderLocal(db.config.description) || 'Standard curated collection.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-center gap-3 w-full lg:w-auto">
              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={t('search_products_placeholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[42px] bg-[#292524] border border-[#3F3A35] rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-amber-500 font-medium"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 bg-[#292524] px-3 min-h-[42px] rounded-xl border border-[#3F3A35] text-xs w-full sm:w-auto justify-between">
                <span className="text-stone-400 font-medium">{t('sort_label')}</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent text-amber-400 font-semibold outline-none cursor-pointer text-xs"
                >
                  <option className="bg-[#1C1917] text-amber-300" value="default">{t('sort_featured')}</option>
                  {showPrices && <option className="bg-[#1C1917] text-amber-300" value="priceAsc">{t('sort_price_asc')}</option>}
                  {showPrices && <option className="bg-[#1C1917] text-amber-300" value="priceDesc">{t('sort_price_desc')}</option>}
                  <option className="bg-[#1C1917] text-amber-300" value="rating">{t('sort_rating')}</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Category Filter Bar */}
        {showFilters && (
          <div className="bg-white dark:bg-[#1C1917] p-3 sm:p-4 rounded-2xl border border-stone-200 dark:border-[#2E2A26] shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none w-full pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`shrink-0 min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                  selectedCategory === 'all'
                    ? 'bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 shadow-xs'
                    : 'bg-[#FAF8F5] dark:bg-[#11100E] text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-[#292524]'
                }`}
              >
                {t('all_items')} ({db.products.length})
              </button>
              {db.categories.map(cat => {
                const count = db.products.filter(p => p.categoryId === cat.id).length;
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                      isActive
                        ? 'bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 shadow-xs'
                        : 'bg-[#FAF8F5] dark:bg-[#11100E] text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-[#292524]'
                    }`}
                  >
                    {renderLocal(cat.name)} ({count})
                  </button>
                );
              })}
            </div>

            <label className="hidden sm:flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-300 font-medium shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-stone-300 dark:border-stone-600 text-stone-900 focus:ring-stone-900"
              />
              <span>{t('in_stock_only')}</span>
            </label>
          </div>
        )}

        {/* Products Grid */}
        {showProducts && (
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCategory}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {processedProducts.length === 0 ? (
                <div className="bg-white dark:bg-[#1C1917] border border-stone-200 dark:border-[#2E2A26] rounded-3xl p-12 text-center text-stone-400 space-y-3">
                  <ShoppingBag className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto" />
                  <h4 className="text-sm font-bold text-stone-700 dark:text-stone-200">{t('no_matching_items')}</h4>
                  <p className="text-xs text-slate-500 dark:text-stone-400 max-w-sm mx-auto">{t('try_reset_search')}</p>
                  <button
                    type="button"
                    onClick={() => { setSelectedCategory('all'); setSearchQuery(''); setOnlyInStock(false); }}
                    className="min-h-[42px] bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-xs font-semibold px-5 py-2.5 rounded-xl hover:bg-stone-800 transition cursor-pointer"
                  >
                    {t('reset_all_filters')}
                  </button>
                </div>
              ) : (
                <div className={`grid ${shopGridClass} ${isShopMobileTwoCol ? 'gap-2.5' : 'gap-5'} sm:gap-6`}>
                  {processedProducts.map(p => (
                    <ShopProductCard
                      key={p.id}
                      archetype="GOLD"
                      product={p}
                      db={db}
                      renderLocal={renderLocal}
                      activeVariant={getActiveVariant(p)}
                      selectedVariants={selectedVariants}
                      onVariantSelect={handleVariantSelect}
                      isWishlist={wishlist.includes(p.id)}
                      onToggleWishlist={toggleWishlist}
                      onSelectProduct={setSelectedProduct}
                      onAddToCart={addToCart}
                      primaryColor={primaryColor}
                      compactMobile={isShopMobileTwoCol}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
