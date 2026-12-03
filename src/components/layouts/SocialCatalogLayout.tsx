import React, { useState } from 'react';
import { StoreDatabase, Product, ProductVariant } from '../../types';
import { MessageSquare, Search, ArrowUpDown, ShoppingBag, X } from 'lucide-react';
import { getOptimizedImageUrl, getIsLowBandwidthMode } from '../../utils/lowBandwidthHelper';
import { resolveCategoryImage, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../utils/image/imagePlaceholder';
import { usePublicTranslation } from '../../utils/translations';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';
import { isWhatsAppInquiriesEnabled, resolveMerchantWhatsAppPhone } from '../../utils/whatsappDeepLink';
import { ShopProductCard } from './shared/ShopProductCard';
import { getConfiguredProductGridClass, isMobileTwoColumnGrid } from '../../utils/storefrontLayoutConfig';

interface SocialCatalogLayoutProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  selectedCategory: string;
  setSelectedCategory: (catId: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredProducts: Product[];
  setSelectedProduct: (product: Product) => void;
  toggleWishlist: (id: string) => void;
  wishlist: string[];
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant) => void;
}

export default function SocialCatalogLayout({
  db,
  renderLocal,
  selectedCategory,
  setSelectedCategory,
  searchQuery,
  setSearchQuery,
  filteredProducts,
  setSelectedProduct,
  toggleWishlist,
  wishlist,
  addToCart
}: SocialCatalogLayoutProps) {
  const cleanWaPhone = resolveMerchantWhatsAppPhone(db.config);
  const waHref = cleanWaPhone
    ? `https://wa.me/${cleanWaPhone}?text=${encodeURIComponent('Hello! I would like to inquire about items in your catalog.')}`
    : `https://wa.me/?text=${encodeURIComponent('Hello! I would like to inquire about items in your catalog.')}`;

  const [sortBy, setSortBy] = useState<'default' | 'priceAsc' | 'priceDesc' | 'rating'>('default');
  const [selectedVariants, setSelectedVariants] = useState<{ [productId: string]: ProductVariant }>({});
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [failedCatImgIds, setFailedCatImgIds] = useState<Record<string, boolean>>({});
  const isLowBandwidth = getIsLowBandwidthMode();
  const { t } = usePublicTranslation(undefined, renderLocal);
  const shopSections = db.config.pageSections?.shop;
  const showHero = shopSections?.hero !== false;
  const showFilters = shopSections?.filters !== false;
  const showProducts = shopSections?.products !== false;
  const showPrices = isProductPricesVisible(db.config);
  const showWhatsApp = isWhatsAppInquiriesEnabled(db.config);
  const storeTitle = renderLocal(db.config.title) || t('storefront_fallback');
  const storeInitials = storeTitle
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'SC';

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

  const shopGridClass = getConfiguredProductGridClass(db.config, 'shop', processedProducts.length, {
    defaultMaxDesktop: 3,
    defaultMaxTablet: 2
  });
  const isShopMobileTwoCol = isMobileTwoColumnGrid(db.config, 'shop', processedProducts.length);

  return (
    <div className="w-full font-sans bg-[#F7F9F7] dark:bg-[#0D1512] text-[#11221B] dark:text-[#F2F7F4] transition-colors">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-6">
        {/* Social Storefront Header */}
        {showHero && (
          <div className="bg-white dark:bg-[#14221C] p-5 sm:p-6 rounded-3xl border border-[#D8E4DD] dark:border-[#1E3028] shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#14533C] dark:bg-emerald-500 text-white dark:text-slate-950 font-bold flex items-center justify-center text-lg shadow-xs shrink-0">
                {storeInitials}
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-xl font-bold font-serif text-[#11221B] dark:text-white truncate">
                  {storeTitle}
                </h2>
                <p className="text-xs text-[#4A6358] dark:text-[#A7C4B5] mt-0.5 line-clamp-2">
                  {renderLocal(db.config.description) || 'Direct-to-consumer messaging shop. Chat live or place fast cart orders.'}
                </p>
              </div>
            </div>

            {showWhatsApp && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-[44px] bg-[#14533C] hover:bg-[#0F3F2D] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold px-5 py-2.5 rounded-2xl transition-all shadow-xs flex items-center justify-center gap-2 shrink-0 text-center leading-snug"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span className="break-words">{t('whatsapp_support')}</span>
              </a>
            )}
          </div>
        )}

        {/* Social "Story" Category Circles Bar */}
        {showFilters && (
          <>
            <div className="bg-white dark:bg-[#14221C] p-4 rounded-3xl border border-[#D8E4DD] dark:border-[#1E3028] shadow-xs space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#4A6358] dark:text-[#A7C4B5] px-1">
                <span className="uppercase tracking-wider text-[11px]">{t('category_stories')}</span>
                <span className="text-[11px] text-[#14533C] dark:text-emerald-400 tabular-nums">{t('collections_count', { count: db.categories.length })}</span>
              </div>

              <div className="flex items-center gap-4 overflow-x-auto scrollbar-none py-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
                >
                  <div className={`w-14 h-14 rounded-full p-0.5 border-2 transition-all ${
                    selectedCategory === 'all' ? 'border-[#14533C] dark:border-emerald-400 ring-2 ring-[#14533C]/15 dark:ring-emerald-400/20' : 'border-[#D8E4DD] dark:border-[#1E3028] hover:border-[#14533C]/50'
                  }`}>
                    <div className="w-full h-full bg-[#14533C] dark:bg-emerald-500 text-white dark:text-slate-950 rounded-full flex items-center justify-center font-bold text-[10px] text-center px-1 truncate">
                      {t('all_label')}
                    </div>
                  </div>
                  <span className={`text-[11px] font-semibold ${selectedCategory === 'all' ? 'text-[#14533C] dark:text-emerald-400' : 'text-[#4A6358] dark:text-[#A7C4B5]'}`}>
                    {t('all_items')}
                  </span>
                </button>

                {db.categories.map(cat => {
                  const isActive = selectedCategory === cat.id;
                  const rawCatImg = resolveCategoryImage(cat, db, null);
                  const catTitle = renderLocal(cat.name);
                  const showCatImage = rawCatImg !== LOCAL_PRODUCT_PLACEHOLDER_PATH && !failedCatImgIds[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
                    >
                      <div className={`w-14 h-14 rounded-full p-0.5 border-2 transition-all overflow-hidden ${
                        isActive ? 'border-[#14533C] dark:border-emerald-400 ring-2 ring-[#14533C]/15 dark:ring-emerald-400/20' : 'border-[#D8E4DD] dark:border-[#1E3028] hover:border-[#14533C]/50'
                      }`}>
                        {showCatImage ? (
                          <img
                            src={getOptimizedImageUrl(rawCatImg, catTitle, isLowBandwidth, 160, 'fill')}
                            alt={catTitle}
                            className="w-full h-full object-cover rounded-full"
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => setFailedCatImgIds(prev => ({ ...prev, [cat.id]: true }))}
                          />
                        ) : (
                          <div className="w-full h-full bg-[#EAF1EC] dark:bg-[#0D1512] text-[#14533C] dark:text-emerald-300 rounded-full flex items-center justify-center font-bold text-xs">
                            {catTitle.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <span className={`text-[11px] font-semibold max-w-[72px] truncate ${isActive ? 'text-[#14533C] dark:text-emerald-400' : 'text-[#4A6358] dark:text-[#A7C4B5]'}`}>
                        {catTitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Control Bar: Search + Sort */}
            <div className="bg-white dark:bg-[#14221C] p-4 rounded-2xl border border-[#D8E4DD] dark:border-[#1E3028] shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#4A6358] dark:text-[#A7C4B5] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={t('search_products_placeholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[40px] bg-[#F7F9F7] dark:bg-[#0D1512] border border-[#D8E4DD] dark:border-[#1E3028] text-[#11221B] dark:text-stone-100 rounded-xl pl-9 pr-8 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#14533C] dark:focus:ring-emerald-500"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4A6358] hover:text-[#11221B] dark:hover:text-white cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                <label className="flex items-center gap-1.5 text-xs text-[#4A6358] dark:text-[#A7C4B5] font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={(e) => setOnlyInStock(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-[#D8E4DD] dark:border-[#1E3028] text-[#14533C] focus:ring-[#14533C]"
                  />
                  <span>{t('in_stock_only')}</span>
                </label>

                <div className="flex items-center gap-1.5 text-xs text-[#11221B] dark:text-stone-200 bg-[#F7F9F7] dark:bg-[#0D1512] px-3 min-h-[40px] rounded-xl border border-[#D8E4DD] dark:border-[#1E3028]">
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#4A6358] dark:text-[#A7C4B5] shrink-0" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-transparent font-semibold text-[#11221B] dark:text-stone-100 outline-none cursor-pointer text-xs"
                  >
                    <option className="bg-white dark:bg-[#14221C] text-[#11221B] dark:text-stone-100" value="default">{t('sort_featured')}</option>
                    {showPrices && <option className="bg-white dark:bg-[#14221C] text-[#11221B] dark:text-stone-100" value="priceAsc">{t('sort_price_asc')}</option>}
                    {showPrices && <option className="bg-white dark:bg-[#14221C] text-[#11221B] dark:text-stone-100" value="priceDesc">{t('sort_price_desc')}</option>}
                    <option className="bg-white dark:bg-[#14221C] text-[#11221B] dark:text-stone-100" value="rating">{t('sort_rating')}</option>
                  </select>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Social Feed Product Cards Grid */}
        {showProducts && (
          processedProducts.length === 0 ? (
            <div className="bg-white dark:bg-[#14221C] border border-[#D8E4DD] dark:border-[#1E3028] rounded-3xl p-12 text-center text-[#4A6358] space-y-3">
              <ShoppingBag className="w-12 h-12 text-[#D8E4DD] dark:text-[#1E3028] mx-auto" />
              <h4 className="text-sm font-bold text-[#11221B] dark:text-stone-100">{t('no_matching_items')}</h4>
              <p className="text-xs text-[#4A6358] dark:text-[#A7C4B5] max-w-sm mx-auto">
                {t('try_reset_search')}
              </p>
              <button
                type="button"
                onClick={() => { setSelectedCategory('all'); setSearchQuery(''); setOnlyInStock(false); }}
                className="min-h-[42px] bg-[#14533C] dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 transition cursor-pointer"
              >
                {t('reset_all_filters')}
              </button>
            </div>
          ) : (
            <div className={`grid ${shopGridClass} ${isShopMobileTwoCol ? 'gap-2.5' : 'gap-5'} sm:gap-6`}>
              {processedProducts.map(p => (
                <ShopProductCard
                  key={p.id}
                  archetype="SAGE"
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
                  storeTitle={storeTitle}
                  storeInitials={storeInitials}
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
