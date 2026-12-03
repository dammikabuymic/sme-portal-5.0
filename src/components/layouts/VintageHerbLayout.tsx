import React, { useState } from 'react';
import { StoreDatabase, Product, ProductVariant } from '../../types';
import { Search, ShoppingBag, X } from 'lucide-react';
import { usePublicTranslation } from '../../utils/translations';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';
import { ShopProductCard } from './shared/ShopProductCard';
import { getConfiguredProductGridClass, isMobileTwoColumnGrid } from '../../utils/storefrontLayoutConfig';

interface VintageHerbLayoutProps {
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

export default function VintageHerbLayout({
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
}: VintageHerbLayoutProps) {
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
    <div className="w-full px-4 sm:px-6 py-8 sm:py-10 font-serif bg-[#FAF6EE] dark:bg-[#16110D] text-[#1C1917] dark:text-[#F5F2EB] transition-colors">
      <div className="max-w-7xl mx-auto space-y-8 border border-[#D4C7B0] dark:border-[#33281F] p-4 sm:p-8 bg-[#FAF6EE] dark:bg-[#16110D]">
        {/* Header Block */}
        {showHero && (
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[11px] uppercase font-semibold tracking-widest text-[#78350F] dark:text-amber-400 font-mono inline-block">
              {renderLocal(db.config.heroBadge) || 'Established Trade Catalog'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-amber-50 font-serif border-b border-[#D4C7B0] dark:border-[#33281F] pb-3 text-balance">
              {renderLocal(db.config.title) || 'Heritage Trade Catalog'}
            </h2>
            <p className="text-xs sm:text-sm text-[#5C4D42] dark:text-stone-300 leading-relaxed italic font-serif">
              {renderLocal(db.config.description) || 'Established trade curations sourced under artisanal heritage standards.'}
            </p>
          </div>
        )}

        {/* Archival Filtering Toolbar */}
        {showFilters && (
          <>
            <div className="bg-[#F3ECE0] dark:bg-[#211A14] rounded-none p-4 sm:p-5 border border-[#D4C7B0] dark:border-[#33281F] shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between text-left">
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[#5C4D42] dark:text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={t('search_products_placeholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-[42px] bg-white dark:bg-[#16110D] border border-[#D4C7B0] dark:border-[#33281F] pl-9 pr-8 py-2 rounded-none text-xs outline-none focus:ring-1 focus:ring-[#78350F] dark:focus:ring-amber-500 text-[#1C1917] dark:text-stone-100 font-serif"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={t('clear_search')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C4D42] dark:text-stone-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs text-[#78350F] dark:text-amber-300 font-medium cursor-pointer font-serif min-h-[42px] px-1">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={(e) => setOnlyInStock(e.target.checked)}
                    className="w-4 h-4 rounded-none border-[#D4C7B0] dark:border-[#33281F] text-[#78350F] focus:ring-[#78350F]"
                  />
                  <span>{t('in_stock_only')}</span>
                </label>
              </div>

              <div className="flex items-center gap-2 bg-white dark:bg-[#16110D] border border-[#D4C7B0] dark:border-[#33281F] px-3 min-h-[42px] rounded-none text-xs w-full md:w-auto justify-between">
                <span className="text-[#5C4D42] dark:text-stone-400 font-medium font-serif">{t('sort_label')}</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent font-semibold outline-none cursor-pointer text-[#1C1917] dark:text-stone-100 font-serif"
                >
                  <option value="default" className="bg-white dark:bg-[#211A14]">{t('sort_featured')}</option>
                  {showPrices && <option value="priceAsc" className="bg-white dark:bg-[#211A14]">{t('sort_price_asc')}</option>}
                  {showPrices && <option value="priceDesc" className="bg-white dark:bg-[#211A14]">{t('sort_price_desc')}</option>}
                  <option value="rating" className="bg-white dark:bg-[#211A14]">{t('sort_rating')}</option>
                </select>
              </div>
            </div>

            {/* Category Bar */}
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`shrink-0 min-h-[42px] px-4 py-2 rounded-none text-xs font-semibold transition-all border cursor-pointer whitespace-nowrap tabular-nums font-serif ${
                  selectedCategory === 'all'
                    ? 'bg-[#78350F] text-amber-50 border-[#78350F] shadow-xs'
                    : 'bg-white dark:bg-[#211A14] text-[#1C1917] dark:text-stone-200 hover:bg-[#F3ECE0] dark:hover:bg-[#2A211A] border-[#D4C7B0] dark:border-[#33281F]'
                }`}
                style={{ backgroundColor: selectedCategory === 'all' ? (primaryColor || '#78350F') : undefined }}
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
                    className={`shrink-0 min-h-[42px] px-4 py-2 rounded-none text-xs font-semibold transition-all border cursor-pointer whitespace-nowrap tabular-nums font-serif ${
                      isActive
                        ? 'bg-[#78350F] text-amber-50 border-[#78350F] shadow-xs'
                        : 'bg-white dark:bg-[#211A14] text-[#1C1917] dark:text-stone-200 hover:bg-[#F3ECE0] dark:hover:bg-[#2A211A] border-[#D4C7B0] dark:border-[#33281F]'
                    }`}
                    style={{ backgroundColor: isActive ? (primaryColor || '#78350F') : undefined }}
                  >
                    {renderLocal(cat.name)} ({count})
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* Responsive 1 / 2 / 3 Column Grid */}
        {showProducts &&
          (processedProducts.length === 0 ? (
            <div className="bg-[#F3ECE0] dark:bg-[#211A14] border border-[#D4C7B0] dark:border-[#33281F] rounded-none p-12 text-center text-[#5C4D42] dark:text-stone-400 space-y-3">
              <ShoppingBag className="w-12 h-12 text-[#78350F]/40 dark:text-amber-500/40 mx-auto" />
              <h4 className="text-sm font-bold text-[#1C1917] dark:text-amber-100 font-serif">{t('no_matching_items')}</h4>
              <p className="text-xs text-[#5C4D42] dark:text-stone-400 max-w-sm mx-auto font-serif italic">{t('try_reset_search')}</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setOnlyInStock(false);
                }}
                className="min-h-[42px] bg-[#78350F] text-white text-xs font-semibold px-5 py-2.5 rounded-none hover:opacity-90 transition font-serif cursor-pointer"
                style={{ backgroundColor: primaryColor || '#78350F' }}
              >
                {t('reset_all_filters')}
              </button>
            </div>
          ) : (
            <div className={`grid ${shopGridClass} ${isShopMobileTwoCol ? 'gap-2.5' : 'gap-5'} sm:gap-6`}>
              {processedProducts.map((p) => (
                <ShopProductCard
                  key={p.id}
                  archetype="VINTAGE"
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
