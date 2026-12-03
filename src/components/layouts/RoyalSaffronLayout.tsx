import React, { useState } from 'react';
import { StoreDatabase, Product, ProductVariant } from '../../types';
import { Search, Filter, ShoppingBag, X } from 'lucide-react';
import { getIndustryContentDefaults } from '../../data/industry-profiles/industryContentDefaults';
import { usePublicTranslation } from '../../utils/translations';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';
import { ShopProductCard } from './shared/ShopProductCard';
import { getConfiguredProductGridClass, isMobileTwoColumnGrid } from '../../utils/storefrontLayoutConfig';

interface RoyalSaffronLayoutProps {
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

export default function RoyalSaffronLayout({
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
}: RoyalSaffronLayoutProps) {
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
  const activeCatObj = db.categories.find((c) => c.id === selectedCategory);
  const industryDefaults = getIndustryContentDefaults(db.config?.industry);
  const shopGridClass = getConfiguredProductGridClass(db.config, 'shop', processedProducts.length, {
    defaultMaxDesktop: 3,
    defaultMaxTablet: 2
  });
  const isShopMobileTwoCol = isMobileTwoColumnGrid(db.config, 'shop', processedProducts.length);

  return (
    <div className="w-full px-4 sm:px-6 py-8 font-sans bg-[#FDFBF7] dark:bg-[#140F0C] text-[#241712] dark:text-[#FAF5EE] transition-colors">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Signature Heritage Banner */}
        {showHero && (
          <div className="bg-[#3E1715] dark:bg-[#1C110E] rounded-3xl p-6 sm:p-8 text-white text-left relative overflow-hidden shadow-md border border-amber-500/25">
            <div className="relative z-10 max-w-2xl space-y-2">
              <span className="text-[11px] uppercase font-semibold tracking-widest text-amber-300 inline-block">
                {renderLocal(db.config.heroBadge) || renderLocal(industryDefaults.heroBadge) || 'Signature Heritage Collection'}
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight font-serif text-white text-balance">
                {renderLocal(db.config.title) || renderLocal(industryDefaults.title) || 'Signature Collection'}
              </h2>
              <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed font-serif">
                {renderLocal(db.config.description) ||
                  renderLocal(industryDefaults.description) ||
                  'Curated premium collection showcasing verified quality standards.'}
              </p>
            </div>
          </div>
        )}

        {/* Mobile Horizontal Category Bar */}
        {showFilters && (
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                selectedCategory === 'all'
                  ? 'bg-[#4A1C1A] text-amber-100 shadow-xs'
                  : 'bg-white dark:bg-[#1E1713] text-[#4A1C1A] dark:text-amber-200 hover:bg-[#F5EDE1] dark:hover:bg-[#2A201A] border border-[#E9DFD3] dark:border-[#33261E]'
              }`}
              style={{ backgroundColor: selectedCategory === 'all' ? (primaryColor || '#4A1C1A') : undefined }}
            >
              {t('all_collections')} ({db.products.length})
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
                      ? 'bg-[#4A1C1A] text-amber-100 shadow-xs'
                      : 'bg-white dark:bg-[#1E1713] text-[#4A1C1A] dark:text-amber-200 hover:bg-[#F5EDE1] dark:hover:bg-[#2A201A] border border-[#E9DFD3] dark:border-[#33261E]'
                  }`}
                  style={{ backgroundColor: isActive ? (primaryColor || '#4A1C1A') : undefined }}
                >
                  {renderLocal(cat.name)} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Split Sidebar & Product Grid */}
        {(showFilters || showProducts) && (
          <div className={`grid grid-cols-1 ${showFilters && showProducts ? 'lg:grid-cols-4' : 'lg:grid-cols-1'} gap-8`}>
            {/* Desktop Left Sidebar Controls */}
            {showFilters && (
              <aside
                className={`hidden lg:block ${
                  showProducts ? 'lg:col-span-1' : 'lg:col-span-full'
                } space-y-6 text-left bg-white dark:bg-[#1E1713] border border-[#E9DFD3] dark:border-[#33261E] rounded-2xl p-5 shadow-xs h-fit sticky top-24`}
              >
                <div className="border-b border-[#F2EAE0] dark:border-[#33261E] pb-3 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-[#92400E] dark:text-amber-400" />
                  <h3 className="font-bold text-sm text-[#241712] dark:text-amber-50 font-serif">{t('filters') || 'Filters'}</h3>
                </div>

                {/* Search */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-[#6D4C3D] dark:text-stone-400 uppercase tracking-wider">
                    {t('search_catalog')}
                  </label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#6D4C3D] dark:text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder={t('search_products_placeholder')}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full min-h-[42px] bg-[#FDFBF7] dark:bg-[#140F0C] border border-[#E9DFD3] dark:border-[#33261E] rounded-xl pl-9 pr-8 py-2 text-xs text-[#241712] dark:text-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label={t('clear_search')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6D4C3D] dark:text-stone-400 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Category List */}
                <div className="space-y-2">
                  <label className="text-[11px] font-semibold text-[#6D4C3D] dark:text-stone-400 uppercase tracking-wider">
                    {t('product_categories_label')}
                  </label>
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('all')}
                      className={`w-full min-h-[42px] flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition cursor-pointer ${
                        selectedCategory === 'all'
                          ? 'bg-[#4A1C1A] text-amber-100 shadow-xs'
                          : 'text-[#241712] dark:text-stone-200 hover:bg-[#F5EDE1] dark:hover:bg-[#2A201A]'
                      }`}
                      style={selectedCategory === 'all' ? { backgroundColor: primaryColor || '#4A1C1A' } : undefined}
                    >
                      <span className="truncate">{t('all_collections')}</span>
                      <span className={`text-[11px] font-mono tabular-nums shrink-0 ${selectedCategory === 'all' ? 'text-amber-200' : 'text-[#6D4C3D] dark:text-amber-400/80'}`}>
                        {db.products.length}
                      </span>
                    </button>

                    {db.categories.map((cat) => {
                      const count = db.products.filter((p) => p.categoryId === cat.id).length;
                      const isActive = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`w-full min-h-[42px] flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition cursor-pointer ${
                            isActive
                              ? 'bg-[#4A1C1A] text-amber-100 shadow-xs'
                              : 'text-[#241712] dark:text-stone-200 hover:bg-[#F5EDE1] dark:hover:bg-[#2A201A]'
                          }`}
                          style={isActive ? { backgroundColor: primaryColor || '#4A1C1A' } : undefined}
                        >
                          <span className="truncate pr-2">{renderLocal(cat.name)}</span>
                          <span className={`text-[11px] font-mono tabular-nums shrink-0 ${isActive ? 'text-amber-200' : 'text-[#6D4C3D] dark:text-amber-400/80'}`}>
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* In Stock Toggle */}
                <div className="pt-4 border-t border-[#F2EAE0] dark:border-[#33261E]">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#241712] dark:text-stone-200">
                    <input
                      type="checkbox"
                      checked={onlyInStock}
                      onChange={(e) => setOnlyInStock(e.target.checked)}
                      className="w-4 h-4 rounded text-[#92400E] focus:ring-amber-600 border-[#E9DFD3] dark:border-[#33261E]"
                    />
                    <span>{t('in_stock_only')}</span>
                  </label>
                </div>
              </aside>
            )}

            {/* Main Grid Column */}
            {showProducts && (
              <div className={`${showFilters ? 'lg:col-span-3' : 'lg:col-span-full'} space-y-5`}>
                {/* Top Sort Header */}
                <div className="bg-white dark:bg-[#1E1713] p-4 rounded-2xl border border-[#E9DFD3] dark:border-[#33261E] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#241712] dark:text-amber-50 font-serif tabular-nums">
                      {t('showing_items', { count: processedProducts.length })}
                    </span>
                    {selectedCategory !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('all')}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-[#F5EDE1] dark:bg-amber-950/60 text-[#92400E] dark:text-amber-300 border border-[#E9DFD3] dark:border-amber-800 px-2.5 py-1 rounded-lg hover:bg-[#EBDDCA] transition cursor-pointer"
                        title={t('reset_all_filters')}
                      >
                        <span>{activeCatObj ? renderLocal(activeCatObj.name) : selectedCategory}</span>
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {showFilters && (
                    <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="lg:hidden relative flex-1 max-w-[210px]">
                        <Search className="w-3.5 h-3.5 text-[#6D4C3D] dark:text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder={t('search_products_placeholder')}
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full min-h-[42px] bg-[#FDFBF7] dark:bg-[#140F0C] border border-[#E9DFD3] dark:border-[#33261E] rounded-xl pl-8 pr-2 py-1.5 text-xs text-[#241712] dark:text-amber-50 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-[#241712] dark:text-stone-200 bg-[#FDFBF7] dark:bg-[#140F0C] px-3 min-h-[42px] rounded-xl border border-[#E9DFD3] dark:border-[#33261E] shrink-0">
                        <span className="font-medium text-[#6D4C3D] dark:text-stone-400 hidden sm:inline">{t('sort_label')}</span>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as any)}
                          className="bg-transparent text-[#241712] dark:text-amber-50 font-semibold outline-none cursor-pointer text-xs font-serif"
                        >
                          <option value="default" className="bg-white dark:bg-[#1E1713]">{t('sort_featured')}</option>
                          {showPrices && <option value="priceAsc" className="bg-white dark:bg-[#1E1713]">{t('sort_price_asc')}</option>}
                          {showPrices && <option value="priceDesc" className="bg-white dark:bg-[#1E1713]">{t('sort_price_desc')}</option>}
                          <option value="rating" className="bg-white dark:bg-[#1E1713]">{t('sort_rating')}</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {/* Cards Grid (1 col mobile, 2 cols tablet, 3 cols xl with sidebar) */}
                {processedProducts.length === 0 ? (
                  <div className="bg-white dark:bg-[#1E1713] border border-[#E9DFD3] dark:border-[#33261E] rounded-3xl p-12 text-center text-[#6D4C3D] dark:text-stone-400 space-y-3">
                    <ShoppingBag className="w-12 h-12 text-amber-300 dark:text-amber-700 mx-auto" />
                    <h4 className="text-sm font-bold text-[#241712] dark:text-amber-50 font-serif">{t('no_matching_items')}</h4>
                    <p className="text-xs text-[#6D4C3D] dark:text-stone-400 max-w-sm mx-auto">{t('try_reset_search')}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        setSearchQuery('');
                        setOnlyInStock(false);
                      }}
                      className="min-h-[42px] bg-[#4A1C1A] text-amber-100 text-xs font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 transition cursor-pointer"
                      style={{ backgroundColor: primaryColor || '#4A1C1A' }}
                    >
                      {t('reset_all_filters')}
                    </button>
                  </div>
                ) : (
                  <div className={`grid ${shopGridClass} ${isShopMobileTwoCol ? 'gap-2.5' : 'gap-5'} sm:gap-6`}>
                    {processedProducts.map((p) => (
                      <ShopProductCard
                        key={p.id}
                        archetype="ROYAL"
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
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
