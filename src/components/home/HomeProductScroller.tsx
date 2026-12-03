import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { StoreDatabase, Product } from '../../types';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../utils/lowBandwidthHelper';
import { usePublicTranslation } from '../../utils/translations';
import { isArchivedProductBadge, normalizeProductBadgeText } from '../../utils/productBadgeHelper';
import { resolveProductImage } from '../../utils/image/imagePlaceholder';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';
import { getDynamicGridColsClass } from './homeGridHelpers';
import { buildProductInquiryWhatsAppUrl, isWhatsAppInquiriesEnabled } from '../../utils/whatsappDeepLink';
import { ProductCardActionBar } from './components/ProductCardActionBar';
import {
  getConfiguredProductGridClass,
  getHomeSectionVisibilityClass,
  isHomeSectionVisibleAnywhere,
  isMobileTwoColumnGrid
} from '../../utils/storefrontLayoutConfig';

interface HomeProductScrollerProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  setSelectedProduct: (product: Product) => void;
  toggleWishlist: (id: string) => void;
  wishlist: string[];
  addToCart: (product: Product) => void;
  title?: string;
  subtitle?: string;
  layout?: string;
  className?: string;
}

const FEATURED_PAGE_SIZE = 4;

export function HomeProductScroller({
  db,
  renderLocal,
  setSelectedProduct,
  toggleWishlist,
  wishlist,
  addToCart,
  title = 'Catalog Spotlight',
  subtitle = 'Discover our curated selection of top-rated items ready for order',
  layout,
  className = ''
}: HomeProductScrollerProps) {
  const { t } = usePublicTranslation(undefined, renderLocal);
  const showPrices = isProductPricesVisible(db?.config);
  const isEnabled = isHomeSectionVisibleAnywhere(db.config, 'latestProducts') && db.config?.featuredProductsEnabled !== false;
  const visibilityClass = getHomeSectionVisibilityClass(db.config, 'latestProducts', 'block');
  const [page, setPage] = useState(0);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const sortOrder = db.config?.featuredProductSortOrder || 'manual';
  const featuredIds = db.config?.featuredProductIds || [];

  let displayedProducts = (Array.isArray(db?.products) ? [...db.products] : []).filter(
    p => p && p.id && !isArchivedProductBadge(p.badges) && (p as any).status !== 'archived'
  );

  if (sortOrder === 'manual') {
    if (featuredIds.length > 0) {
      displayedProducts = displayedProducts.filter(p => featuredIds.includes(p.id));
      displayedProducts.sort((a, b) => featuredIds.indexOf(a.id) - featuredIds.indexOf(b.id));
    } else {
      displayedProducts = displayedProducts.slice(0, 12);
    }
  } else if (sortOrder === 'latest') {
    displayedProducts = displayedProducts.sort((a, b) => b.id.localeCompare(a.id)).slice(0, 12);
  } else if (sortOrder === 'sales') {
    displayedProducts = displayedProducts.sort((a, b) => (b.stock || 0) - (a.stock || 0)).slice(0, 12);
  }

  const totalPages = Math.max(1, Math.ceil(displayedProducts.length / FEATURED_PAGE_SIZE));

  useEffect(() => {
    if (page >= totalPages) {
      setPage(0);
    }
  }, [page, totalPages]);

  if (!isEnabled || displayedProducts.length === 0) return null;

  const safePage = Math.min(page, totalPages - 1);
  const visibleProducts = displayedProducts.slice(
    safePage * FEATURED_PAGE_SIZE,
    (safePage + 1) * FEATURED_PAGE_SIZE
  );
  const homeGridCfg = db.config?.pageSections?.productGridColumns?.home;
  const hasCustomHomeGridCols =
    homeGridCfg?.mobile === 2 ||
    (homeGridCfg?.tablet !== undefined && homeGridCfg.tablet !== 'auto') ||
    (homeGridCfg?.desktop !== undefined && homeGridCfg.desktop !== 'auto');
  const dynamicGridColsClass = hasCustomHomeGridCols
    ? getConfiguredProductGridClass(db.config, 'home', visibleProducts.length, {
        defaultMaxDesktop: 4,
        defaultMaxTablet: 2
      })
    : getDynamicGridColsClass(visibleProducts.length, 4);
  const isSingleItem = visibleProducts.length === 1;
  const isMobileTwoCol = !isSingleItem && isMobileTwoColumnGrid(db.config, 'home', visibleProducts.length);

  const activeLayout = (layout || db.config?.activeThemeLayout || db.config?.layoutTemplate || 'emerald').toLowerCase();
  const isSharp = activeLayout === 'minimalist' || activeLayout === '2' || activeLayout === 'vintage' || activeLayout === '10';

  return (
    <section className={`${visibilityClass} max-w-7xl mx-auto px-4 space-y-3 sm:space-y-5 ${className}`.trim()}>
      <div className="flex items-end justify-between gap-2 sm:gap-4">
        <div className="min-w-0">
          <span
            className="hidden sm:block text-[10px] font-bold uppercase tracking-[0.16em]"
            style={{ color: 'var(--color-primary, #059669)' }}
          >
            {t('featured_highlight')}
          </span>
          <h3 className="text-lg sm:text-2xl font-bold tracking-tight truncate">{title}</h3>
          <p className="hidden sm:block text-xs opacity-75">{subtitle}</p>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-mono tabular-nums opacity-70 mr-1">
              {safePage + 1} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage(prev => (prev - 1 + totalPages) % totalPages)}
              className="p-2 rounded-xl bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-500"
              aria-label="Previous featured items"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPage(prev => (prev + 1) % totalPages)}
              className="p-2 rounded-xl bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-500"
              aria-label="Next featured items"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div
        data-testid="featured-highlight-grid"
        data-columns={Math.min(visibleProducts.length, 4)}
        className={`grid ${dynamicGridColsClass} ${isMobileTwoCol ? 'gap-2.5' : 'gap-4'} sm:gap-6 items-stretch`}
      >
        {visibleProducts.map(prod => {
          const activePrice = prod.discountPrice || prod.price;
          const isWish = wishlist.includes(prod.id);
          const isLowBandwidth = getIsLowBandwidthMode();
          const rawImg = resolveProductImage(prod, db);
          const prodTitle = renderLocal(prod.name);
          const categoryName = renderLocal(db.categories.find(c => c.id === prod.categoryId)?.name);
          const imgSrc = getOptimizedImageUrl(rawImg, prodTitle, isLowBandwidth, isSingleItem ? 800 : 500);
          const imgSrcSet = getOptimizedSrcSet(rawImg, prodTitle, isLowBandwidth, [320, 500, 800]);
          const waInquiryUrl = buildProductInquiryWhatsAppUrl({
            config: db.config,
            product: prod,
            categoryName,
            renderLocal
          });

          return (
            <div
              key={prod.id}
              className={`group w-full bg-black/[0.02] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 ${isSharp ? 'rounded-none' : 'rounded-2xl'} ${isMobileTwoCol ? 'p-2.5' : 'p-3.5'} sm:p-4 flex ${
                isSingleItem
                  ? 'flex-col md:flex-row gap-3 sm:gap-4 md:gap-6 items-stretch'
                  : 'flex-col justify-between'
              } hover:-translate-y-0.5 hover:shadow-md transition-all duration-200`}
            >
              <div
                className={`relative ${isSharp ? 'rounded-none' : 'rounded-xl'} overflow-hidden bg-slate-100 dark:bg-slate-900 cursor-pointer shrink-0 ${
                  isSingleItem ? 'aspect-4/3 md:w-80 md:aspect-square' : 'aspect-4/3 w-full'
                }`}
                onClick={() => setSelectedProduct(prod)}
              >
                <img
                  src={imgSrc}
                  srcSet={imgSrcSet}
                  sizes={isSingleItem ? '(max-width: 768px) 100vw, 320px' : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw'}
                  alt={prodTitle}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                />
                {normalizeProductBadgeText(prod.badges) && (
                  <span className={`absolute top-2.5 left-2.5 bg-slate-900/85 text-white px-2 py-0.5 ${isSharp ? 'rounded-none' : 'rounded-md'} text-[10px] font-semibold shadow-xs`}>
                    {normalizeProductBadgeText(prod.badges)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); toggleWishlist(prod.id); }}
                  aria-label={`Toggle wishlist for ${prodTitle}`}
                  className="absolute top-2.5 right-2.5 bg-black/55 hover:bg-black/80 p-2 rounded-full text-rose-400 border border-white/10 cursor-pointer focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Heart className="w-3.5 h-3.5" fill={isWish ? 'currentColor' : 'none'} />
                </button>
              </div>

              <div className={`${isSingleItem ? 'pt-0 md:py-1' : 'pt-2 sm:pt-3.5'} space-y-2 sm:space-y-3 text-left flex-1 flex flex-col justify-between`}>
                <div className="space-y-1 sm:space-y-1.5">
                  {categoryName && (
                    <span className="text-[10px] sm:text-[11px] font-medium opacity-65 uppercase tracking-wide block truncate">
                      {categoryName}
                    </span>
                  )}
                  <h4
                    onClick={() => setSelectedProduct(prod)}
                    className={`font-semibold cursor-pointer hover:underline leading-snug ${isSingleItem ? 'text-base sm:text-xl' : 'text-[13px] sm:text-[14px] line-clamp-2 min-h-[2.25rem] sm:min-h-[2.45rem]'}`}
                  >
                    {prodTitle}
                  </h4>
                  {isSingleItem && renderLocal(prod.description) && (
                    <p className="text-xs opacity-75 leading-relaxed line-clamp-2 sm:line-clamp-3 max-w-2xl">
                      {renderLocal(prod.description)}
                    </p>
                  )}
                </div>

                <div className="pt-2 sm:pt-2.5 border-t border-black/10 dark:border-white/10 space-y-2 sm:space-y-3 mt-auto">
                  {showPrices ? (
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="hidden sm:inline text-[11px] opacity-60 font-medium uppercase tracking-wide">{t('price_label')}</span>
                      <div className="flex items-baseline gap-1.5 tabular-nums whitespace-nowrap">
                        <span className="font-bold text-[14px] sm:text-[15px] tracking-tight">Rs. {activePrice.toLocaleString()}</span>
                        {prod.discountPrice && prod.price > prod.discountPrice && (
                          <span className="text-[11px] sm:text-xs opacity-45 line-through">Rs. {prod.price.toLocaleString()}</span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] opacity-75 font-medium">Inquiry &amp; qualification required</p>
                  )}

                  <div className={isSingleItem ? 'max-w-md' : 'w-full'}>
                    <ProductCardActionBar
                      onAddToCart={(e) => {
                        e.stopPropagation();
                        addToCart(prod);
                        if (showPrices) {
                          setJustAddedId(prod.id);
                          setTimeout(() => setJustAddedId(prev => (prev === prod.id ? null : prev)), 1800);
                        }
                      }}
                      waInquiryUrl={waInquiryUrl}
                      productName={prodTitle}
                      showPrices={showPrices}
                      isOutOfStock={prod.stock === 0}
                      justAdded={justAddedId === prod.id}
                      showWhatsApp={isWhatsAppInquiriesEnabled(db.config)}
                      primaryLabel={t('add_to_cart')}
                      whatsappLabel={t('whatsapp_short')}
                      fullWhatsappLabel={t('inquire_whatsapp')}
                      outOfStockLabel={t('out_of_stock')}
                      addedLabel={t('added_short')}
                      quoteLabel={t('get_quote_short')}
                      layout={activeLayout}
                      compactMobile={isMobileTwoCol}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default HomeProductScroller;
