import React, { useState } from 'react';
import { StoreDatabase, Product, ProductVariant } from '../../types';
import { Search, ArrowUpDown, ShoppingBag, X } from 'lucide-react';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../utils/lowBandwidthHelper';
import { sanitizeImageUrl } from '../../utils/image/imagePlaceholder';
import { getIndustryContentDefaults } from '../../data/industry-profiles/industryContentDefaults';
import { usePublicTranslation } from '../../utils/translations';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';
import { ShopProductCard } from './shared/ShopProductCard';
import { getConfiguredProductGridClass, isMobileTwoColumnGrid } from '../../utils/storefrontLayoutConfig';

interface MinimalistShowcaseLayoutProps {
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
  primaryColor?: string;
}

export default function MinimalistShowcaseLayout({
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
}: MinimalistShowcaseLayoutProps) {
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

  const isLowBandwidth = getIsLowBandwidthMode();
  const { t } = usePublicTranslation(undefined, renderLocal);
  const shopSections = db.config.pageSections?.shop;
  const showHero = shopSections?.hero !== false;
  const showFilters = shopSections?.filters !== false;
  const showProducts = shopSections?.products !== false;
  const showPrices = isProductPricesVisible(db.config);
  const industryDefaults = getIndustryContentDefaults(db.config?.industry);
  const rawHeroImg = sanitizeImageUrl(db.config.heroBannerImage) || sanitizeImageUrl(industryDefaults.heroBannerImage) || '/images/placeholder-product.svg';
  const heroTitle = renderLocal(db.config.title) || renderLocal(industryDefaults.title) || t('storefront_fallback');
  const shopGridClass = getConfiguredProductGridClass(db.config, 'shop', processedProducts.length, {
    defaultMaxDesktop: 3,
    defaultMaxTablet: 2
  });
  const isShopMobileTwoCol = isMobileTwoColumnGrid(db.config, 'shop', processedProducts.length);

  return (
    <div className="w-full font-sans bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-10">
        {/* Editorial Architectural Hero Section */}
        {showHero && (
          <div className="relative overflow-hidden min-h-[260px] sm:min-h-[320px] rounded-none bg-zinc-950 text-white flex items-center justify-center text-center p-8 sm:p-12 border border-zinc-800">
            <div className="absolute inset-0 opacity-30 mix-blend-overlay">
              <img
                src={getOptimizedImageUrl(rawHeroImg, heroTitle, isLowBandwidth, 1600)}
                srcSet={getOptimizedSrcSet(rawHeroImg, heroTitle, isLowBandwidth, [640, 1024, 1600])}
                sizes="100vw"
                alt={heroTitle}
                className="w-full h-full object-cover"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                onError={handleImageFallbackError}
              />
            </div>
            <div className="max-w-2xl relative z-10 space-y-3">
              <span className="text-[11px] tracking-[0.2em] uppercase text-zinc-300 font-mono block font-medium">
                {renderLocal(db.config.heroBadge) || 'Curated Gallery Showcase'}
              </span>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight font-serif leading-tight text-balance">
                {renderLocal(db.config.title) || 'Direct-To-Consumer Showcase'}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-300 font-normal max-w-lg mx-auto leading-relaxed">
                {renderLocal(db.config.description) || 'Curated specialized product collection. Clean, functional, refined.'}
              </p>
              <div className="w-12 h-[1px] bg-white/50 mx-auto mt-3" />
            </div>
          </div>
        )}

        {/* Collection Navigation & Filter Toolbar */}
        {showFilters && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4 gap-4">
              <div>
                <span className="text-[11px] tracking-[0.18em] font-semibold text-zinc-500 dark:text-zinc-400 uppercase font-mono block">
                  {t('collections_label')}
                </span>
                <span className="text-xs text-zinc-600 dark:text-zinc-400 font-medium mt-0.5 block tabular-nums">
                  {t('showing_items', { count: processedProducts.length })}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
                <div className="flex items-center gap-2 border-b border-zinc-300 dark:border-zinc-700 pb-1.5 text-xs w-full sm:w-56 focus-within:border-zinc-900 dark:focus-within:border-zinc-300 transition-colors">
                  <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <input
                    type="text"
                    placeholder={t('search_products_placeholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent text-zinc-900 dark:text-zinc-100 outline-none placeholder-zinc-400 text-xs w-full font-normal min-h-[34px]"
                  />
                  {searchQuery && (
                    <button type="button" onClick={() => setSearchQuery('')} className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={(e) => setOnlyInStock(e.target.checked)}
                    className="w-4 h-4 rounded-none border-zinc-300 dark:border-zinc-600 text-zinc-900 focus:ring-zinc-900"
                  />
                  <span>{t('in_stock_only')}</span>
                </label>

                <div className="flex items-center gap-1.5 border-b border-zinc-300 dark:border-zinc-700 pb-1.5 text-xs">
                  <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-transparent text-zinc-900 dark:text-zinc-100 outline-none cursor-pointer text-xs font-semibold min-h-[34px]"
                  >
                    <option className="bg-white dark:bg-[#141416] text-zinc-900 dark:text-zinc-100" value="default">{t('sort_featured')}</option>
                    {showPrices && <option className="bg-white dark:bg-[#141416] text-zinc-900 dark:text-zinc-100" value="priceAsc">{t('sort_price_asc')}</option>}
                    {showPrices && <option className="bg-white dark:bg-[#141416] text-zinc-900 dark:text-zinc-100" value="priceDesc">{t('sort_price_desc')}</option>}
                    <option className="bg-white dark:bg-[#141416] text-zinc-900 dark:text-zinc-100" value="rating">{t('sort_rating')}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Category Selector Tabs */}
            <div className="flex items-center gap-5 overflow-x-auto scrollbar-none pt-1 pb-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`min-h-[42px] text-xs uppercase tracking-wider shrink-0 transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                  selectedCategory === 'all'
                    ? 'text-zinc-950 dark:text-white font-bold border-b-2 border-zinc-950 dark:border-white'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 font-medium'
                }`}
              >
                {t('all_collections')} ({db.products.length})
              </button>
              {db.categories.map(cat => {
                const count = db.products.filter(p => p.categoryId === cat.id).length;
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`min-h-[42px] text-xs uppercase tracking-wider shrink-0 transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                      isActive
                        ? 'text-zinc-950 dark:text-white font-bold border-b-2 border-zinc-950 dark:border-white'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 font-medium'
                    }`}
                  >
                    {renderLocal(cat.name)} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Architectural Showcase Grid */}
        {showProducts && (
          processedProducts.length === 0 ? (
            <div className="bg-white dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 rounded-none p-12 text-center text-zinc-400 space-y-3">
              <ShoppingBag className="w-12 h-12 text-zinc-300 dark:text-zinc-600 mx-auto" />
              <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200 font-serif">{t('no_matching_items')}</h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{t('try_reset_search')}</p>
              <button
                type="button"
                onClick={() => { setSelectedCategory('all'); setSearchQuery(''); setOnlyInStock(false); }}
                className="min-h-[42px] px-5 py-2 text-xs uppercase tracking-wider font-semibold text-zinc-950 dark:text-white border border-zinc-900 dark:border-zinc-400 cursor-pointer hover:bg-zinc-950 hover:text-white dark:hover:bg-white dark:hover:text-zinc-950 transition"
              >
                {t('reset_all_filters')}
              </button>
            </div>
          ) : (
            <div className={`grid ${shopGridClass} ${isShopMobileTwoCol ? 'gap-2.5' : 'gap-6'} sm:gap-8`}>
              {processedProducts.map(p => (
                <ShopProductCard
                  key={p.id}
                  archetype="MINIMALIST"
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
          )
        )}
      </div>
    </div>
  );
}
