import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, ChevronRight, Heart } from 'lucide-react';
import { StoreDatabase, Product } from '../../types';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../utils/lowBandwidthHelper';
import { usePublicTranslation } from '../../utils/translations';
import { normalizeProductBadgeText } from '../../utils/productBadgeHelper';
import { resolveProductImage } from '../../utils/image/imagePlaceholder';
import { getDynamicGridColsClass } from './homeGridHelpers';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';
import { buildProductInquiryWhatsAppUrl, isWhatsAppInquiriesEnabled } from '../../utils/whatsappDeepLink';
import { ProductCardActionBar } from './components/ProductCardActionBar';
import {
  getConfiguredProductGridClass,
  getHomeSectionVisibilityClass,
  isHomeSectionVisibleAnywhere,
  isMobileTwoColumnGrid
} from '../../utils/storefrontLayoutConfig';

interface HomeDirectShoppingHubProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  setActivePage?: (page: any) => void;
  setSelectedCategory?: (catId: string) => void;
  setSelectedProduct: (product: Product) => void;
  toggleWishlist: (id: string) => void;
  wishlist: string[];
  addToCart: (product: Product) => void;
  hubCat?: string;
  setHubCat?: (cat: string) => void;
  hubSearch?: string;
  setHubSearch?: (search: string) => void;
  primaryColor?: string;
  buttonClass?: string;
  layout?: string;
  className?: string;
}

export function HomeDirectShoppingHub({
  db,
  renderLocal,
  setActivePage,
  setSelectedCategory,
  setSelectedProduct,
  toggleWishlist,
  wishlist,
  addToCart,
  hubCat: propHubCat,
  setHubCat: propSetHubCat,
  hubSearch: propHubSearch,
  setHubSearch: propSetHubSearch,
  primaryColor,
  buttonClass,
  layout,
  className = ''
}: HomeDirectShoppingHubProps) {
  const [localHubCat, setLocalHubCat] = useState('all');
  const [localHubSearch, setLocalHubSearch] = useState('');
  const hubCat = propHubCat !== undefined ? propHubCat : localHubCat;
  const setHubCat = propSetHubCat || setLocalHubCat;
  const hubSearch = propHubSearch !== undefined ? propHubSearch : localHubSearch;
  const setHubSearch = propSetHubSearch || setLocalHubSearch;
  const isLowBandwidth = getIsLowBandwidthMode();
  const showPrices = isProductPricesVisible(db?.config);
  const { t } = usePublicTranslation(undefined, renderLocal);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  if (!isHomeSectionVisibleAnywhere(db.config, 'shoppingHub')) return null;
  const visibilityClass = getHomeSectionVisibilityClass(db.config, 'shoppingHub', 'block');

  const activeLayout = (layout || db.config?.activeThemeLayout || db.config?.layoutTemplate || 'emerald').toLowerCase();
  const isSharp = activeLayout === 'minimalist' || activeLayout === '2' || activeLayout === 'vintage' || activeLayout === '10';
  const accentColor = primaryColor || 'var(--color-primary, #059669)';

  const hubProducts = db.products.filter(p => {
    const matchCat = hubCat === 'all' || p.categoryId === hubCat;
    const nameStr = renderLocal(p.name);
    const matchSearch = !hubSearch || nameStr.toLowerCase().includes(hubSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <section className={`${visibilityClass} max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 ${className}`.trim()}>
      <div className="flex items-end justify-between gap-3 border-b border-black/10 dark:border-white/10 pb-2.5 sm:pb-4">
        <div className="min-w-0">
          <span
            className="hidden sm:block text-[10px] font-bold uppercase tracking-[0.16em]"
            style={{ color: accentColor }}
          >
            {t('homepage_shopping_hub_tag')}
          </span>
          <h3 className="text-lg sm:text-2xl font-bold tracking-tight truncate">
            {renderLocal(db.config.title) ? `${renderLocal(db.config.title)} — ${t('direct_catalog_heading')}` : t('direct_catalog_heading')}
          </h3>
          <p className="hidden sm:block text-xs opacity-75 mt-0.5">
            {t('direct_catalog_sub')}
          </p>
        </div>
        <button
          onClick={() => {
            setSelectedCategory?.(hubCat || 'all');
            setActivePage?.('shop');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          style={{ color: accentColor }}
          className="text-xs font-bold flex items-center gap-1 hover:opacity-80 cursor-pointer shrink-0"
        >
          {t('divert_to_shop')} <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Filter Pills & Search */}
      <div className={`flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 bg-black/[0.03] dark:bg-white/[0.04] p-2 sm:p-3 ${isSharp ? 'rounded-none' : 'rounded-2xl'} border border-black/10 dark:border-white/10`}>
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setHubCat('all')}
            style={hubCat === 'all' ? { backgroundColor: accentColor } : undefined}
            className={`min-h-[38px] px-3.5 py-1.5 ${isSharp ? 'rounded-none' : 'rounded-xl'} text-[11px] sm:text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              hubCat === 'all' ? 'text-white shadow-xs' : 'bg-transparent opacity-75 hover:opacity-100'
            }`}
          >
            {t('all_label')} ({db.products.length})
          </button>
          {db.categories.map(cat => {
            const count = db.products.filter(p => p.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                onClick={() => setHubCat(cat.id)}
                style={hubCat === cat.id ? { backgroundColor: accentColor } : undefined}
                className={`min-h-[38px] px-3.5 py-1.5 ${isSharp ? 'rounded-none' : 'rounded-xl'} text-[11px] sm:text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  hubCat === cat.id ? 'text-white shadow-xs' : 'bg-transparent opacity-75 hover:opacity-100'
                }`}
              >
                {renderLocal(cat.name)} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[200px] sm:min-w-[240px]">
          <Search className="w-4 h-4 opacity-50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={t('search_products_placeholder')}
            value={hubSearch}
            onChange={(e) => setHubSearch(e.target.value)}
            className={`w-full bg-white/90 dark:bg-slate-900/90 border border-black/15 dark:border-white/15 pl-9 pr-3 py-2 sm:py-1.5 ${isSharp ? 'rounded-none' : 'rounded-xl'} text-xs outline-none focus:ring-1 focus:ring-slate-400`}
          />
        </div>
      </div>

      {/* Grid */}
      <AnimatePresence mode="wait">
        <motion.div
          key={hubCat}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {hubProducts.length === 0 ? (
            <div className="text-center py-10 opacity-70 text-xs">
              {t('no_matching_items')}
            </div>
          ) : (() => {
            const visibleHubProducts = hubProducts.slice(0, 8);
            const mobileVisibleCount = Math.min(visibleHubProducts.length, 4);
            const hubGridClass = getConfiguredProductGridClass(db.config, 'home', visibleHubProducts.length, {
              defaultMaxDesktop: 4,
              defaultMaxTablet: 2
            });
            const isMobileTwoCol = isMobileTwoColumnGrid(db.config, 'home', mobileVisibleCount);
            return (
              <div className="space-y-3">
                <div className={`grid ${hubGridClass} ${isMobileTwoCol ? 'gap-2.5' : 'gap-4'} sm:gap-4`}>
                  {visibleHubProducts.map((prod, idx) => {
                    const activePrice = prod.discountPrice || prod.price;
                    const isWish = wishlist.includes(prod.id);
                    const categoryName = renderLocal(db.categories.find(c => c.id === prod.categoryId)?.name);
                    const waInquiryUrl = buildProductInquiryWhatsAppUrl({
                      config: db.config,
                      product: prod,
                      categoryName,
                      renderLocal
                    });
                    return (
                      <div
                        key={prod.id}
                        className={`w-full bg-black/[0.02] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 ${isMobileTwoCol ? 'p-2.5' : 'p-3.5'} sm:p-4 ${isSharp ? 'rounded-none' : 'rounded-xl sm:rounded-2xl'} ${idx >= 4 ? 'hidden md:flex' : 'flex'} flex-col justify-between group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}
                      >
                      <div className={`relative aspect-square ${isSharp ? 'rounded-none' : 'rounded-lg sm:rounded-xl'} overflow-hidden bg-slate-100 dark:bg-slate-950 cursor-pointer`} onClick={() => setSelectedProduct(prod)}>
                        {(() => {
                          const rawImg = resolveProductImage(prod, db);
                          const prodName = renderLocal(prod.name);
                          return (
                            <img
                              src={getOptimizedImageUrl(rawImg, prodName, isLowBandwidth, 450)}
                              srcSet={getOptimizedSrcSet(rawImg, prodName, isLowBandwidth, [240, 450, 600])}
                              sizes="(max-width: 640px) 50vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                              alt={prodName}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={handleImageFallbackError}
                            />
                          );
                        })()}
                        {normalizeProductBadgeText(prod.badges) && (
                          <span className={`absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 bg-slate-900/85 text-white px-2 py-0.5 ${isSharp ? 'rounded-none' : 'rounded-md'} text-[9px] sm:text-[10px] font-semibold shadow-xs max-w-[75%] truncate`}>
                            {normalizeProductBadgeText(prod.badges)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); toggleWishlist(prod.id); }}
                          aria-label={`Toggle wishlist for ${renderLocal(prod.name)}`}
                          className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 bg-black/45 hover:bg-black/70 p-1.5 sm:p-2 rounded-full text-white cursor-pointer focus-visible:ring-2 focus-visible:ring-white"
                        >
                          <Heart className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill={isWish ? 'currentColor' : 'none'} />
                        </button>
                      </div>

                      <div className="pt-2 sm:pt-3.5 space-y-1.5 sm:space-y-3 text-left flex-1 flex flex-col justify-between">
                        <div className="space-y-0.5 sm:space-y-1">
                          <span className="text-[10px] sm:text-[11px] font-medium opacity-65 uppercase tracking-wide block truncate">
                            {categoryName}
                          </span>
                          <h4 onClick={() => setSelectedProduct(prod)} className="font-semibold text-[12px] sm:text-[14px] leading-snug line-clamp-2 min-h-[2.05rem] sm:min-h-[2.45rem] cursor-pointer hover:underline">
                            {renderLocal(prod.name)}
                          </h4>
                        </div>

                        <div className="pt-1.5 sm:pt-2.5 border-t border-black/10 dark:border-white/10 space-y-1.5 sm:space-y-3 mt-auto">
                          {showPrices ? (
                            <div className="flex items-baseline justify-between gap-1.5 sm:gap-2">
                              <span className="hidden sm:inline text-[11px] opacity-60 font-medium uppercase tracking-wide">{t('price_label')}</span>
                              <div className="flex items-baseline gap-1.5 tabular-nums whitespace-nowrap overflow-hidden">
                                <span className="font-bold text-[13px] sm:text-[15px] tracking-tight">Rs. {activePrice.toLocaleString()}</span>
                                {prod.discountPrice && prod.price > prod.discountPrice && (
                                  <span className="text-[10px] sm:text-xs opacity-45 line-through">Rs. {prod.price.toLocaleString()}</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <p className="text-[10px] sm:text-[11px] opacity-75 font-medium line-clamp-1">Inquiry required</p>
                          )}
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
                            productName={renderLocal(prod.name)}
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
                            primaryColor={primaryColor}
                            compactMobile={isMobileTwoCol}
                          />
                        </div>
                      </div>
                    </div>
                  );
                  })}
                </div>
                {hubProducts.length > 4 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory?.(hubCat || 'all');
                      setActivePage?.('shop');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="md:hidden w-full py-2.5 px-4 rounded-xl border border-black/15 dark:border-white/15 bg-black/5 dark:bg-white/5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{t('divert_to_shop')} ({hubProducts.length})</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })()}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

export default HomeDirectShoppingHub;
