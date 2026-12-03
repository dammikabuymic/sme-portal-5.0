import React, { useState } from 'react';
import { StoreDatabase, Product, ProductVariant } from '../../types';
import { Search, ShoppingBag, X } from 'lucide-react';
import { usePublicTranslation } from '../../utils/translations';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';
import { ShopProductCard } from './shared/ShopProductCard';
import { getConfiguredProductGridClass, isMobileTwoColumnGrid } from '../../utils/storefrontLayoutConfig';

interface OceanBreezeLayoutProps {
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

export default function OceanBreezeLayout({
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
}: OceanBreezeLayoutProps) {
  const [sortBy, setSortBy] = useState<'default' | 'priceAsc' | 'priceDesc' | 'rating'>('default');
  const [selectedVariants, setSelectedVariants] = useState<{ [productId: string]: ProductVariant }>({});
  const [onlyInStock, setOnlyInStock] = useState(false);

  const handleVariantSelect = (productId: string, variant: ProductVariant) => {
    setSelectedVariants((prev) => ({ ...prev, [productId]: variant }));
  };

  const getActiveVariant = (product: Product): ProductVariant | undefined => {
    if (!product.variants || product.variants.length === 0) return undefined;
    return selectedVariants[product.id] || product.variants[0];
  };

  const processedProducts = filteredProducts
    .filter((p) => !onlyInStock || p.stock > 0 || (p.variants && p.variants.some((v) => v.stock > 0)))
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

  const { t } = usePublicTranslation(undefined, renderLocal);
  const shopSections = db.config.pageSections?.shop;
  const showHero = shopSections?.hero !== false;
  const showFilters = shopSections?.filters !== false;
  const showProducts = shopSections?.products !== false;
  const showPrices = isProductPricesVisible(db.config);
  const shopGridClass = getConfiguredProductGridClass(db.config, 'shop', processedProducts.length, {
    defaultMaxDesktop: 3,
    defaultMaxTablet: 2
  });
  const isShopMobileTwoCol = isMobileTwoColumnGrid(db.config, 'shop', processedProducts.length);

  return (
    <div className="w-full px-4 sm:px-6 py-8 sm:py-10 font-sans bg-[#F5F9FC] dark:bg-[#08131B] text-slate-900 dark:text-[#F0F9FF] transition-colors">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Coastal Header */}
        {showHero && (
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[11px] uppercase font-semibold tracking-widest text-[#0369A1] dark:text-sky-400 inline-block">
              {renderLocal(db.config.heroBadge) || 'Coastal Wellness & Minerals'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white font-sans text-balance">
              {renderLocal(db.config.title) || 'Ocean Breeze Catalog'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {renderLocal(db.config.description) || 'Crisp coastal aesthetic displaying your curated collection with instant filtering and custom variants.'}
            </p>
          </div>
        )}

        {/* Filter Toolbar */}
        {showFilters && (
          <>
            <div className="bg-white dark:bg-[#0F1F2B] rounded-2xl p-4 sm:p-5 border border-[#DCE8F2] dark:border-[#1B3345] shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between text-left">
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={t('search_products_placeholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-[42px] bg-[#F5F9FC] dark:bg-[#08131B] border border-[#DCE8F2] dark:border-[#1B3345] pl-9 pr-8 py-2 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#0369A1] dark:focus:ring-sky-400 text-slate-900 dark:text-slate-100"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={t('clear_search')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer min-h-[42px] px-1">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={(e) => setOnlyInStock(e.target.checked)}
                    className="w-4 h-4 rounded border-[#DCE8F2] dark:border-[#1B3345] text-[#0369A1] focus:ring-[#0369A1]"
                  />
                  <span>{t('in_stock_only')}</span>
                </label>
              </div>

              <div className="flex items-center gap-2 bg-[#F5F9FC] dark:bg-[#08131B] border border-[#DCE8F2] dark:border-[#1B3345] px-3 min-h-[42px] rounded-xl text-xs w-full md:w-auto justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-medium">{t('sort_label')}</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent font-semibold outline-none cursor-pointer text-slate-900 dark:text-slate-100"
                >
                  <option value="default" className="bg-white dark:bg-[#0F1F2B]">{t('sort_featured')}</option>
                  {showPrices && <option value="priceAsc" className="bg-white dark:bg-[#0F1F2B]">{t('sort_price_asc')}</option>}
                  {showPrices && <option value="priceDesc" className="bg-white dark:bg-[#0F1F2B]">{t('sort_price_desc')}</option>}
                  <option value="rating" className="bg-white dark:bg-[#0F1F2B]">{t('sort_rating')}</option>
                </select>
              </div>
            </div>

            {/* Category Bar */}
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`shrink-0 min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                  selectedCategory === 'all'
                    ? 'bg-[#0369A1] text-white shadow-xs'
                    : 'bg-white dark:bg-[#0F1F2B] text-slate-700 dark:text-slate-200 hover:bg-[#EFF6FB] dark:hover:bg-[#142938] border border-[#DCE8F2] dark:border-[#1B3345]'
                }`}
                style={{ backgroundColor: selectedCategory === 'all' ? (primaryColor || '#0369A1') : undefined }}
              >
                {t('all_items')} ({db.products.length})
              </button>
              {db.categories.map((cat) => {
                const count = db.products.filter((p) => p.categoryId === cat.id).length;
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                      isActive
                        ? 'bg-[#0369A1] text-white shadow-xs'
                        : 'bg-white dark:bg-[#0F1F2B] text-slate-700 dark:text-slate-200 hover:bg-[#EFF6FB] dark:hover:bg-[#142938] border border-[#DCE8F2] dark:border-[#1B3345]'
                    }`}
                    style={{ backgroundColor: isActive ? (primaryColor || '#0369A1') : undefined }}
                  >
                    {renderLocal(cat.name)} ({count})
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* Responsive 1 / 2 / 3 Column Products Grid */}
        {showProducts &&
          (processedProducts.length === 0 ? (
            <div className="bg-white dark:bg-[#0F1F2B] border border-[#DCE8F2] dark:border-[#1B3345] rounded-3xl p-12 text-center text-slate-400 space-y-3">
              <ShoppingBag className="w-12 h-12 text-sky-200 dark:text-sky-800 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">{t('no_matching_items')}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">{t('try_reset_search')}</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setOnlyInStock(false);
                }}
                className="min-h-[42px] bg-[#0369A1] text-white text-xs font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 transition cursor-pointer"
                style={{ backgroundColor: primaryColor || '#0369A1' }}
              >
                {t('reset_all_filters')}
              </button>
            </div>
          ) : (
            <div className={`grid ${shopGridClass} ${isShopMobileTwoCol ? 'gap-2.5' : 'gap-5'} sm:gap-6`}>
              {processedProducts.map((p) => (
                <ShopProductCard
                  key={p.id}
                  archetype="OCEAN"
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
          ))}
      </div>
    </div>
  );
}
