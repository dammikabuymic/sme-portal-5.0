import React, { useState } from 'react';
import { StoreDatabase, Product, ProductVariant } from '../../types';
import { Search, ShoppingBag, X } from 'lucide-react';
import { usePublicTranslation } from '../../utils/translations';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';
import { ShopProductCard } from './shared/ShopProductCard';
import { getConfiguredProductGridClass, isMobileTwoColumnGrid } from '../../utils/storefrontLayoutConfig';

interface AmberHarvestLayoutProps {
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

export default function AmberHarvestLayout({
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
}: AmberHarvestLayoutProps) {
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
    <div className="w-full px-4 sm:px-6 py-8 sm:py-10 font-sans bg-[#FCFBF7] dark:bg-[#0D0C0A] text-stone-900 dark:text-[#FAF7F0] transition-colors">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Panel */}
        {(showHero || showFilters) && (
          <div className={`flex flex-col lg:flex-row lg:items-end ${showHero ? 'justify-between' : 'justify-end'} border-b border-[#E7E2D8] dark:border-[#2F291E] pb-6 gap-5 text-left`}>
            {showHero && (
              <div className="space-y-1.5">
                <span className="text-[11px] tracking-widest uppercase text-[#B45309] dark:text-amber-400 font-semibold font-mono block">
                  {renderLocal(db.config.heroBadge) || 'Craft & Precision Collection'}
                </span>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-[#FAF7F0] font-serif text-balance">
                  {renderLocal(db.config.title) || 'Amber Craft Collection'}
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed max-w-xl font-sans">
                  {renderLocal(db.config.description) || 'Precision-curated studio goods with transparent specifications and verified stock.'}
                </p>
              </div>
            )}

            {showFilters && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                <div className="relative w-full sm:w-60">
                  <Search className="w-3.5 h-3.5 text-[#B45309] dark:text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={t('search_products_placeholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-[42px] bg-white dark:bg-[#181612] border border-[#E7E2D8] dark:border-[#2F291E] rounded-xl pl-9 pr-8 py-2 text-xs text-stone-900 dark:text-amber-100 placeholder-stone-400 dark:placeholder-stone-500 outline-none focus:border-[#B45309] dark:focus:border-amber-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={t('clear_search')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#B45309] dark:hover:text-amber-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-amber-200 font-medium cursor-pointer shrink-0 min-h-[42px] px-1">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={(e) => setOnlyInStock(e.target.checked)}
                    className="w-4 h-4 rounded border-[#D6CEC0] dark:border-amber-800 bg-white dark:bg-[#181612] text-[#B45309] focus:ring-[#B45309]"
                  />
                  <span>{t('in_stock_only')}</span>
                </label>

                <div className="flex items-center gap-2 bg-white dark:bg-[#181612] border border-[#E7E2D8] dark:border-[#2F291E] px-3 min-h-[42px] rounded-xl text-xs w-full sm:w-auto justify-between">
                  <span className="text-stone-500 dark:text-stone-400 font-medium">{t('sort_label')}</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-transparent text-stone-900 dark:text-amber-300 font-semibold outline-none cursor-pointer"
                  >
                    <option value="default" className="bg-white dark:bg-[#181612] text-stone-900 dark:text-amber-200">{t('sort_featured')}</option>
                    {showPrices && <option value="priceAsc" className="bg-white dark:bg-[#181612] text-stone-900 dark:text-amber-200">{t('sort_price_asc')}</option>}
                    {showPrices && <option value="priceDesc" className="bg-white dark:bg-[#181612] text-stone-900 dark:text-amber-200">{t('sort_price_desc')}</option>}
                    <option value="rating" className="bg-white dark:bg-[#181612] text-stone-900 dark:text-amber-200">{t('sort_rating')}</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Category Filter Strip */}
        {showFilters && (
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 min-h-[42px] text-xs font-semibold px-4 py-2 rounded-xl transition-all border cursor-pointer whitespace-nowrap tabular-nums ${
                selectedCategory === 'all'
                  ? 'bg-stone-900 text-amber-200 border-stone-900 dark:bg-amber-500 dark:text-stone-950 dark:border-amber-400 shadow-xs'
                  : 'bg-white dark:bg-[#181612] text-stone-700 dark:text-amber-200 border-[#E7E2D8] dark:border-[#2F291E] hover:border-[#B45309]'
              }`}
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
                  className={`shrink-0 min-h-[42px] text-xs font-semibold px-4 py-2 rounded-xl transition-all border cursor-pointer whitespace-nowrap tabular-nums ${
                    isActive
                      ? 'bg-stone-900 text-amber-200 border-stone-900 dark:bg-amber-500 dark:text-stone-950 dark:border-amber-400 shadow-xs'
                      : 'bg-white dark:bg-[#181612] text-stone-700 dark:text-amber-200 border-[#E7E2D8] dark:border-[#2F291E] hover:border-[#B45309]'
                  }`}
                >
                  {renderLocal(cat.name)} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Responsive 1 / 2 / 3 Column Product Grid */}
        {showProducts &&
          (processedProducts.length === 0 ? (
            <div className="bg-white dark:bg-[#181612] border border-[#E7E2D8] dark:border-[#2F291E] rounded-3xl p-12 text-center text-stone-500 dark:text-stone-400 space-y-3">
              <ShoppingBag className="w-12 h-12 text-stone-300 dark:text-amber-800/60 mx-auto" />
              <h4 className="text-sm font-bold text-stone-900 dark:text-amber-100 font-serif">{t('no_matching_items')}</h4>
              <p className="text-xs text-stone-500 dark:text-stone-400 max-w-sm mx-auto font-sans">{t('try_reset_search')}</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setOnlyInStock(false);
                }}
                className="min-h-[42px] bg-stone-900 dark:bg-amber-500 text-amber-100 dark:text-stone-950 text-xs font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 transition cursor-pointer"
              >
                {t('reset_all_filters')}
              </button>
            </div>
          ) : (
            <div className={`grid ${shopGridClass} ${isShopMobileTwoCol ? 'gap-2.5' : 'gap-5'} sm:gap-6`}>
              {processedProducts.map((p) => (
                <ShopProductCard
                  key={p.id}
                  archetype="AMBER"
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
