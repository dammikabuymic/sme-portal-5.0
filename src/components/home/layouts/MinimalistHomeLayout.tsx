import React from 'react';
import { Award, ArrowRight, Heart, Check, Globe, ShieldCheck, Truck } from 'lucide-react';
import { HomeLayoutProps } from '../types';
import { getHomeIndustryContent } from '../homeIndustryHelpers';
import { getDynamicGridColsClass } from '../homeGridHelpers';
import {
  getConfiguredProductGridClass,
  getHomeSectionVisibilityClass,
  isHomeSectionVisibleAnywhere,
  isMobileTwoColumnGrid
} from '../../../utils/storefrontLayoutConfig';
import { resolveCategoryVisual } from '../../../utils/categoryIconHelper';
import { HomeProductScroller } from '../HomeProductScroller';
import { HomeDirectShoppingHub } from '../HomeDirectShoppingHub';
import { StorefrontTrustPillars } from '../components/StorefrontTrustPillars';
import { StorefrontPromoBanner } from '../components/StorefrontPromoBanner';
import { StorefrontTestimonials } from '../components/StorefrontTestimonials';
import { StorefrontNewsletter } from '../components/StorefrontNewsletter';
import { StorefrontProductCard } from '../components/StorefrontProductCard';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { usePublicTranslation } from '../../../utils/translations';
import { resolveProductImage, sanitizeImageUrl } from '../../../utils/image/imagePlaceholder';
import { isProductPricesVisible } from '../../../utils/industry/storefrontModeHelper';
import { buildProductInquiryWhatsAppUrl, isWhatsAppInquiriesEnabled } from '../../../utils/whatsappDeepLink';
import { ProductCardActionBar } from '../components/ProductCardActionBar';

export function MinimalistHomeLayout({
  db,
  renderLocal,
  setActivePage,
  setSelectedCategory,
  setSelectedProduct,
  toggleWishlist,
  wishlist,
  addToCart,
  latestProducts,
  hubCat,
  setHubCat,
  hubSearch,
  setHubSearch,
  primaryColor,
  buttonClass
}: HomeLayoutProps) {
  const indContent = getHomeIndustryContent(db, renderLocal);
  const heroFeaturedProd = indContent.heroFeaturedProduct || db.products.find(p => sanitizeImageUrl(p.images?.[0] || (p as any).image)) || db.products[0] || null;
  const heroFeaturedImg = resolveProductImage(heroFeaturedProd, db, indContent.heroImage);
  const isLowBandwidth = getIsLowBandwidthMode();
  const { t } = usePublicTranslation(undefined, renderLocal);
  const showHero = isHomeSectionVisibleAnywhere(db.config, 'hero');
  const heroVisClass = getHomeSectionVisibilityClass(db.config, 'hero', 'block');
  const showCategories = isHomeSectionVisibleAnywhere(db.config, 'categories');
  const categoriesVisClass = getHomeSectionVisibilityClass(db.config, 'categories', 'block');
  const showLatestProducts = isHomeSectionVisibleAnywhere(db.config, 'latestProducts');
  const latestVisClass = getHomeSectionVisibilityClass(db.config, 'latestProducts', 'block');
  const showGlossary = isHomeSectionVisibleAnywhere(db.config, 'glossary');
  const glossaryVisClass = getHomeSectionVisibilityClass(db.config, 'glossary', 'block');
  const latestGridClass = getConfiguredProductGridClass(db.config, 'home', latestProducts.length, {
    defaultMaxDesktop: 4,
    defaultMaxTablet: 2
  });
  const isLatestMobileTwoCol = isMobileTwoColumnGrid(db.config, 'home', latestProducts.length);

  const renderTrustBarIcon = (icon: string) => {
    switch (icon) {
      case 'Globe': return <Globe className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300 shrink-0" />;
      case 'ShieldCheck': return <ShieldCheck className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300 shrink-0" />;
      case 'Truck': return <Truck className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300 shrink-0" />;
      case 'Check':
      default:
        return <Check className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300 shrink-0" />;
    }
  };

  return (
    <div className="flex flex-col gap-5 sm:gap-10 md:block md:space-y-16 pb-6 sm:pb-10 md:pb-16 bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 font-sans text-left transition-colors">
      {/* 1. Architectural Gallery Luxury Split Hero */}
      {showHero && (
        <div className={`${heroVisClass} order-1 md:order-none border-b border-zinc-200 dark:border-zinc-800 py-8 sm:py-16 md:py-20 px-4 bg-[#F4F4F2] dark:bg-[#111113] relative overflow-hidden`}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-4 sm:space-y-6">
              <div className="inline-flex items-center gap-2 text-zinc-600 dark:text-zinc-400 text-[11px] font-medium tracking-[0.14em] uppercase max-w-full">
                <Award className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-100 shrink-0" />
                <span className="truncate">{indContent.heroBadge}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-zinc-950 dark:text-white leading-[1.08] max-w-2xl font-serif text-balance">
                {indContent.heroTitle}
              </h1>

              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl line-clamp-2 sm:line-clamp-none">
                {indContent.heroDescription}
              </p>

              <div className="flex flex-wrap gap-3 pt-1 sm:pt-2">
                <button
                  onClick={() => setActivePage('shop')}
                  className="bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 min-h-[44px] px-6 py-3 text-xs sm:text-sm font-semibold tracking-wide rounded-none transition cursor-pointer flex items-center gap-2 whitespace-nowrap"
                >
                  <span>{indContent.heroBtnPrimary}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  onClick={() => setActivePage('about')}
                  className="bg-transparent hover:bg-zinc-200/60 dark:hover:bg-zinc-800 text-zinc-950 dark:text-zinc-100 min-h-[44px] px-6 py-3 text-xs sm:text-sm font-semibold tracking-wide rounded-none transition border border-zinc-300 dark:border-zinc-700 cursor-pointer whitespace-nowrap"
                >
                  {indContent.heroBtnSecondary}
                </button>
              </div>

              {/* Architectural Trust Strip */}
              <div className="hidden sm:grid pt-5 grid-cols-2 sm:grid-cols-4 gap-4 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 border-t border-zinc-200 dark:border-zinc-800">
                {indContent.trustBarPillars.map((tp, idx) => (
                  <span key={idx} className="flex items-center gap-1.5">
                    {renderTrustBarIcon(tp.icon)} {tp.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Side: Hero Spotlight Gallery Card */}
            {heroFeaturedProd ? (
              <div className="hidden md:flex lg:col-span-5 justify-center">
                <div className="w-full max-w-sm bg-white dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 rounded-none overflow-hidden shadow-sm">
                  <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center text-[11px] font-medium tracking-wider uppercase text-zinc-600 dark:text-zinc-400">
                    <span>{indContent.heroFeaturedBadge}</span>
                    <span className="font-mono text-zinc-900 dark:text-zinc-100">Featured</span>
                  </div>
                  <div
                    className="aspect-[3/4] bg-zinc-100 dark:bg-zinc-900 overflow-hidden relative cursor-pointer group"
                    onClick={() => setSelectedProduct(heroFeaturedProd)}
                  >
                    <img
                      src={getOptimizedImageUrl(heroFeaturedImg, renderLocal(heroFeaturedProd.name) || 'Featured', isLowBandwidth, 600)}
                      srcSet={getOptimizedSrcSet(heroFeaturedImg, renderLocal(heroFeaturedProd.name) || 'Featured', isLowBandwidth, [320, 600, 800])}
                      sizes="(max-width: 1024px) 90vw, 384px"
                      alt={renderLocal(heroFeaturedProd.name) || ''}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      referrerPolicy="no-referrer"
                      onError={handleImageFallbackError}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleWishlist(heroFeaturedProd.id); }}
                      aria-label={`Toggle wishlist for ${renderLocal(heroFeaturedProd.name)}`}
                      className="absolute top-3 right-3 bg-white/95 dark:bg-zinc-900/95 border border-zinc-200 dark:border-zinc-700 p-2 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition"
                    >
                      <Heart className="w-4 h-4" fill={wishlist.includes(heroFeaturedProd.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <div className="p-5 space-y-4">
                    <div className="space-y-1">
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Direct Verified Origin</span>
                      <h3 className="font-serif font-bold text-lg text-zinc-950 dark:text-white line-clamp-1">{renderLocal(heroFeaturedProd.name)}</h3>
                    </div>
                    {isProductPricesVisible(db?.config) && (
                      <div className="flex items-baseline justify-between border-t border-b border-zinc-200 dark:border-zinc-800 py-2.5 font-mono tabular-nums">
                        <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium uppercase">{t('price_label')}</span>
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-bold text-zinc-950 dark:text-white">
                            Rs. {(heroFeaturedProd.discountPrice || heroFeaturedProd.price).toLocaleString()}
                          </span>
                          {heroFeaturedProd.discountPrice && (
                            <span className="text-xs text-zinc-400 line-through">
                              Rs. {heroFeaturedProd.price.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                    <ProductCardActionBar
                      onAddToCart={() => addToCart(heroFeaturedProd)}
                      waInquiryUrl={buildProductInquiryWhatsAppUrl({
                        config: db.config,
                        product: heroFeaturedProd,
                        categoryName: renderLocal(db.categories.find(c => c.id === heroFeaturedProd.categoryId)?.name),
                        renderLocal
                      })}
                      productName={renderLocal(heroFeaturedProd.name)}
                      showPrices={isProductPricesVisible(db?.config)}
                      isOutOfStock={heroFeaturedProd.stock === 0}
                      showWhatsApp={isWhatsAppInquiriesEnabled(db?.config)}
                      primaryLabel={t('quick_add')}
                      whatsappLabel={t('whatsapp_short')}
                      fullWhatsappLabel={t('inquire_whatsapp')}
                      outOfStockLabel={t('out_of_stock')}
                      addedLabel={t('added_short')}
                      quoteLabel={t('get_quote_short')}
                      layout="minimalist"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="hidden md:flex lg:col-span-5 justify-center">
                <div className="w-full max-w-sm bg-white dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 rounded-none overflow-hidden shadow-sm">
                  <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center text-[11px] font-medium uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    <span>{indContent.heroFeaturedBadge}</span>
                    <span className="font-mono text-zinc-900 dark:text-zinc-100">Collection</span>
                  </div>
                  <div className="aspect-[3/4] bg-zinc-100 dark:bg-zinc-900 overflow-hidden cursor-pointer" onClick={() => setActivePage('shop')}>
                    <img
                      src={getOptimizedImageUrl(indContent.heroImage, indContent.heroTitle, isLowBandwidth, 600)}
                      alt={indContent.heroTitle}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      referrerPolicy="no-referrer"
                      onError={handleImageFallbackError}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <button
                      onClick={() => setActivePage('shop')}
                      className="w-full bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-semibold text-xs min-h-[44px] py-3 rounded-none uppercase tracking-wider cursor-pointer flex items-center justify-center gap-2 transition"
                    >
                      <span>{indContent.heroBtnPrimary}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Trust Pillars */}
      <StorefrontTrustPillars db={db} renderLocal={renderLocal} layout="minimalist" className="order-7 md:order-none w-full" />

      {/* 3. Minimalist Category Grid */}
      {showCategories && (
        <section className={`${categoriesVisClass} order-3 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex justify-between items-end border-b border-zinc-200 dark:border-zinc-800 pb-2.5 sm:pb-3">
            <div className="min-w-0">
              <span className="hidden sm:block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">{indContent.categoriesSectionTag}</span>
              <h3 className="text-lg sm:text-2xl font-bold text-zinc-950 dark:text-white font-serif truncate">{indContent.categoriesSectionTitle}</h3>
            </div>
            <button
              onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }}
              className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:underline flex items-center gap-1 cursor-pointer shrink-0 min-h-[36px] whitespace-nowrap"
            >
              <span>{indContent.categoriesSectionBtn}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className={`flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1.5 -mx-4 px-4 scrollbar-none md:mx-0 md:px-0 md:pb-0 md:grid ${getDynamicGridColsClass(db.categories.length, 6)} md:gap-3`}>
            {db.categories.map((cat, i) => {
              const catName = renderLocal(cat.name);
              const visual = resolveCategoryVisual(cat, indContent.industryKey, catName);
              const CatIcon = visual.IconComponent;
              return (
                <div
                  key={cat.id}
                  onClick={() => { setSelectedCategory(cat.id); setActivePage('shop'); }}
                  className="min-w-[132px] max-w-[160px] shrink-0 snap-start md:min-w-0 md:max-w-none bg-white dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 p-3 md:p-4 rounded-none hover:border-zinc-900 dark:hover:border-zinc-400 transition group cursor-pointer flex flex-col justify-between min-h-[82px] md:min-h-[112px] gap-2 md:gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-mono tabular-nums text-zinc-400 dark:text-zinc-500 font-medium block">{String(i + 1).padStart(2, '0')}.</span>
                    {visual.mode === 'image' ? (
                      <div className="w-9 h-9 md:w-10 md:h-10 border border-zinc-200 dark:border-zinc-700 overflow-hidden bg-zinc-100 dark:bg-zinc-900 shrink-0">
                        <img
                          src={visual.imageUrl}
                          alt={catName}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={handleImageFallbackError}
                        />
                      </div>
                    ) : (
                      <div className="w-8 h-8 md:w-9 md:h-9 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 flex items-center justify-center shrink-0 group-hover:bg-zinc-950 group-hover:text-white dark:group-hover:bg-zinc-100 dark:group-hover:text-zinc-950 transition">
                        <CatIcon className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold text-xs text-zinc-950 dark:text-white truncate">{catName}</h4>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white group-hover:translate-x-0.5 transition shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3b. Featured Scroller */}
      {showLatestProducts && (
        <HomeProductScroller
          db={db}
          renderLocal={renderLocal}
          wishlist={wishlist}
          toggleWishlist={toggleWishlist}
          setSelectedProduct={setSelectedProduct}
          addToCart={addToCart}
          title={indContent.scrollerTitle}
          subtitle={indContent.scrollerSubtitle}
          layout="minimalist"
          className="order-5 md:order-none w-full"
        />
      )}

      {/* 4. Direct Homepage Shopping Hub */}
      <HomeDirectShoppingHub
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        setSelectedCategory={setSelectedCategory}
        setSelectedProduct={setSelectedProduct}
        toggleWishlist={toggleWishlist}
        wishlist={wishlist}
        addToCart={addToCart}
        hubCat={hubCat}
        setHubCat={setHubCat}
        hubSearch={hubSearch}
        setHubSearch={setHubSearch}
        primaryColor={primaryColor}
        buttonClass={buttonClass}
        layout="minimalist"
        className="order-4 md:order-none w-full"
      />

      {/* 5. Mid-Page Promo Banner */}
      <StorefrontPromoBanner
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        layout="minimalist"
        primaryColor={primaryColor}
        className="order-2 md:order-none w-full"
      />

      {/* 6. Latest & Fast-Moving Products */}
      {showLatestProducts && (
        <section className={`${latestVisClass} order-6 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 sm:gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-2.5 sm:pb-3 text-left">
            <div>
              <span className="hidden sm:block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">{indContent.latestProductsTag}</span>
              <h3 className="text-lg sm:text-2xl font-bold text-zinc-950 dark:text-white font-serif">
                {indContent.latestProductsTitle}
              </h3>
              <p className="hidden sm:block text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                {indContent.latestProductsSubtitle}
              </p>
            </div>
          </div>

          <div className={`grid ${latestGridClass} ${isLatestMobileTwoCol ? 'gap-2.5' : 'gap-4'} sm:gap-6 text-left`}>
            {latestProducts.map(prod => (
              <StorefrontProductCard
                key={prod.id}
                product={prod}
                db={db}
                renderLocal={renderLocal}
                setSelectedProduct={setSelectedProduct}
                toggleWishlist={toggleWishlist}
                wishlist={wishlist}
                addToCart={addToCart}
                layout="minimalist"
                primaryColor={primaryColor}
                compactMobile={isLatestMobileTwoCol}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}

      {/* 7. Archival Reference Almanac */}
      {showGlossary && (
        <section className={`${glossaryVisClass} order-8 md:order-none w-full max-w-7xl mx-auto px-4 pb-4`}>
          <div className="bg-white dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 space-y-6">
            <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">{indContent.glossarySectionTag}</span>
              <h3 className="text-xl font-bold text-zinc-950 dark:text-white font-serif mt-1">
                {indContent.glossarySectionTitle}
              </h3>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {(db?.glossary || []).slice(0, 3).map((item, idx) => (
                <div key={item.id} className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-3 first:pt-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                    <span>0{idx + 1}.</span>
                    <span aria-hidden="true">·</span>
                    <span className="uppercase tracking-wider">{item.category}</span>
                  </div>
                  <h4 className="font-semibold text-xs uppercase text-zinc-950 dark:text-zinc-100">{item.term}</h4>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{renderLocal(item.definition)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Customer Reviews */}
      <StorefrontTestimonials db={db} renderLocal={renderLocal} layout="minimalist" className="order-8 md:order-none w-full" />

      {/* 9. VIP Newsletter */}
      <StorefrontNewsletter db={db} renderLocal={renderLocal} layout="minimalist" primaryColor={primaryColor} className="order-9 md:order-none w-full" />
    </div>
  );
}
