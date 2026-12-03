import React from 'react';
import { ArrowRight, Check, Globe, ShieldCheck, Truck, Star, BookOpen, ChevronRight } from 'lucide-react';
import { HomeLayoutProps } from '../types';
import { getHomeIndustryContent, getIndustryCategoryIcon } from '../homeIndustryHelpers';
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

export function SageHomeLayout({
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
  const sageSpotlightProd = indContent.heroFeaturedProduct || db.products.find(p => sanitizeImageUrl(p.images?.[0] || (p as any).image)) || db.products[0] || null;
  const sageSpotlightImg = resolveProductImage(sageSpotlightProd, db, indContent.heroImage);
  const HeroBadgeIcon = getIndustryCategoryIcon(indContent.industryKey);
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
      case 'Globe': return <Globe className="w-3.5 h-3.5 text-[#14533C] dark:text-emerald-400 shrink-0" />;
      case 'ShieldCheck': return <ShieldCheck className="w-3.5 h-3.5 text-[#14533C] dark:text-emerald-400 shrink-0" />;
      case 'Truck': return <Truck className="w-3.5 h-3.5 text-[#14533C] dark:text-emerald-400 shrink-0" />;
      case 'Check':
      default:
        return <Check className="w-3.5 h-3.5 text-[#14533C] dark:text-emerald-400 shrink-0" />;
    }
  };

  return (
    <div className="flex flex-col gap-5 sm:gap-10 md:block md:space-y-16 pb-6 sm:pb-10 md:pb-16 bg-[#F7F9F7] dark:bg-[#0D1512] text-[#11221B] dark:text-[#F2F7F4] text-left font-sans transition-colors">
      {/* 1. Botanical Sanctuary Hero */}
      {showHero && (
        <div className={`${heroVisClass} order-1 md:order-none bg-[#EAF1EC] dark:bg-[#14221C] py-8 sm:py-16 md:py-20 px-4 overflow-hidden border-b border-[#D8E4DD] dark:border-[#1E3028] relative`}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3.5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 text-[#14533C] dark:text-emerald-400 text-[11px] font-semibold tracking-wider uppercase max-w-full">
                <HeroBadgeIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{indContent.heroBadge}</span>
              </div>

              <h1 className="text-2xl sm:text-5xl md:text-6xl font-bold text-[#11221B] dark:text-white tracking-tight leading-[1.1] font-serif text-balance max-w-2xl">
                {indContent.heroTitle}
              </h1>

              <p className="text-sm sm:text-base text-[#4A6358] dark:text-[#A7C4B5] leading-relaxed max-w-xl line-clamp-2 sm:line-clamp-none">
                {indContent.heroDescription}
              </p>

              <div className="flex flex-wrap gap-3 pt-1 sm:pt-2">
                <button
                  onClick={() => setActivePage('shop')}
                  className="bg-[#14533C] hover:bg-[#0F3F2D] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 min-h-[44px] px-6 py-3 rounded-full text-xs sm:text-sm font-semibold transition-all shadow-sm cursor-pointer flex items-center gap-2 whitespace-nowrap"
                >
                  <span>{indContent.heroBtnPrimary}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  onClick={() => setActivePage('about')}
                  className="bg-white/85 dark:bg-[#0D1512]/80 hover:bg-white dark:hover:bg-[#192A23] text-[#14533C] dark:text-emerald-200 min-h-[44px] px-6 py-3 rounded-full text-xs sm:text-sm font-semibold transition border border-[#C6D8CE] dark:border-[#243B31] cursor-pointer whitespace-nowrap"
                >
                  {indContent.heroBtnSecondary}
                </button>
              </div>

              {/* Sage Natural Trust Grid */}
              <div className="hidden sm:grid pt-5 grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] font-medium text-[#4A6358] dark:text-[#A7C4B5] border-t border-[#D8E4DD] dark:border-[#1E3028]">
                {indContent.trustBarPillars.map((tp, idx) => (
                  <span key={idx} className="flex items-center gap-1.5">
                    {renderTrustBarIcon(tp.icon)} {tp.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Side: Hero Spotlight Card */}
            {sageSpotlightProd && (
              <div className="hidden md:flex lg:col-span-5 justify-center">
                <div className="bg-white dark:bg-[#14221C] rounded-3xl p-5 border border-[#D8E4DD] dark:border-[#1E3028] shadow-sm max-w-sm w-full space-y-4">
                  <div className="flex items-center justify-between text-[11px] font-medium border-b border-[#E6EFE9] dark:border-[#1E3028] pb-3">
                    <span className="uppercase tracking-wider text-[#14533C] dark:text-emerald-400">
                      {indContent.heroFeaturedBadge}
                    </span>
                    <span className="text-[#4A6358] dark:text-emerald-300 font-semibold">
                      {t('in_stock_badge')}
                    </span>
                  </div>

                  <div
                    onClick={() => setSelectedProduct(sageSpotlightProd)}
                    className="aspect-square bg-[#F0F5F2] dark:bg-[#0D1512] rounded-2xl overflow-hidden cursor-pointer relative group border border-[#D8E4DD] dark:border-[#1E3028]"
                  >
                    <img
                      src={getOptimizedImageUrl(sageSpotlightImg, renderLocal(sageSpotlightProd.name) || 'Featured', isLowBandwidth, 600)}
                      srcSet={getOptimizedSrcSet(sageSpotlightImg, renderLocal(sageSpotlightProd.name) || 'Featured', isLowBandwidth, [320, 600, 800])}
                      sizes="(max-width: 1024px) 90vw, 384px"
                      alt={renderLocal(sageSpotlightProd.name) || ''}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      referrerPolicy="no-referrer"
                      onError={handleImageFallbackError}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    {isProductPricesVisible(db?.config) && (
                      <div className="absolute bottom-3 right-3 bg-white/95 dark:bg-[#14221C]/95 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-bold font-mono tabular-nums text-[#11221B] dark:text-white border border-[#D8E4DD] dark:border-[#1E3028] shadow-xs">
                        Rs. {(sageSpotlightProd.discountPrice || sageSpotlightProd.price).toLocaleString()}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-medium text-[#14533C] dark:text-emerald-400 uppercase tracking-wider">
                      {renderLocal(db.categories.find(c => c.id === sageSpotlightProd.categoryId)?.name)}
                    </span>
                    <h3 onClick={() => setSelectedProduct(sageSpotlightProd)} className="font-bold text-base text-[#11221B] dark:text-white truncate cursor-pointer hover:underline">
                      {renderLocal(sageSpotlightProd.name)}
                    </h3>
                    <div className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 pt-0.5 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-bold">{sageSpotlightProd.rating || 4.9}</span>
                      <span className="text-[#4A6358] dark:text-[#A7C4B5] text-[11px]">({sageSpotlightProd.reviews?.length || 18} {t('customer_reviews_count')})</span>
                    </div>
                  </div>

                  <ProductCardActionBar
                    onAddToCart={() => addToCart(sageSpotlightProd)}
                    waInquiryUrl={buildProductInquiryWhatsAppUrl({
                      config: db.config,
                      product: sageSpotlightProd,
                      categoryName: renderLocal(db.categories.find(c => c.id === sageSpotlightProd.categoryId)?.name),
                      renderLocal
                    })}
                    productName={renderLocal(sageSpotlightProd.name)}
                    showPrices={isProductPricesVisible(db?.config)}
                    isOutOfStock={sageSpotlightProd.stock === 0}
                    showWhatsApp={isWhatsAppInquiriesEnabled(db?.config)}
                    primaryLabel={t('quick_reserve')}
                    whatsappLabel={t('whatsapp_short')}
                    fullWhatsappLabel={t('inquire_whatsapp')}
                    outOfStockLabel={t('out_of_stock')}
                    addedLabel={t('added_short')}
                    quoteLabel={t('get_quote_short')}
                    layout="sage"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Trust Pillars */}
      <StorefrontTrustPillars db={db} renderLocal={renderLocal} layout="sage" className="order-7 md:order-none w-full" />

      {/* 2b. Categories Grid */}
      {showCategories && (
        <section className={`${categoriesVisClass} order-3 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex flex-row justify-between items-end gap-3 border-b border-[#D8E4DD] dark:border-[#1E3028] pb-2.5 sm:pb-3">
            <div className="min-w-0">
              <span className="hidden sm:block text-[11px] font-semibold text-[#14533C] dark:text-emerald-400 uppercase tracking-wider">{indContent.categoriesSectionTag}</span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#11221B] dark:text-white font-serif truncate">{indContent.categoriesSectionTitle}</h3>
            </div>
            <button
              onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }}
              className="text-xs font-semibold text-[#14533C] dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer shrink-0 min-h-[36px] whitespace-nowrap"
            >
              <span>{indContent.categoriesSectionBtn}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className={`flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 -mx-4 px-4 scrollbar-none md:mx-0 md:px-0 md:pb-0 md:grid ${getDynamicGridColsClass(db.categories.length, 6)} md:gap-4`}>
            {db.categories.map(cat => {
              const catName = renderLocal(cat.name);
              const prodCount = db.products.filter(p => p.categoryId === cat.id).length;
              const visual = resolveCategoryVisual(cat, indContent.industryKey, catName);
              const CatIcon = visual.IconComponent;
              return (
                <div
                  key={cat.id}
                  onClick={() => { setSelectedCategory(cat.id); setActivePage('shop'); }}
                  className="min-w-[120px] max-w-[148px] shrink-0 snap-start md:min-w-0 md:max-w-none bg-white dark:bg-[#14221C] border border-[#D8E4DD] dark:border-[#1E3028] rounded-2xl p-3 md:p-4 flex flex-col items-center text-center gap-2 md:gap-2.5 cursor-pointer hover:border-[#14533C] dark:hover:border-emerald-500 hover:shadow-md transition-all group"
                >
                  {visual.mode === 'image' ? (
                    <div className="w-11 h-11 md:w-12 md:h-12 rounded-xl md:rounded-2xl overflow-hidden border border-[#D8E4DD] dark:border-[#1E3028] bg-[#EAF1EC] dark:bg-[#0D1512] shrink-0 group-hover:scale-105 transition-transform">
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
                    <div className="w-11 h-11 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-[#EAF1EC] dark:bg-[#0D1512] text-[#14533C] dark:text-emerald-400 flex items-center justify-center group-hover:bg-[#14533C] group-hover:text-white dark:group-hover:bg-emerald-500 dark:group-hover:text-slate-950 transition-all">
                      <CatIcon className="w-5 h-5 md:w-6 md:h-6" />
                    </div>
                  )}
                  <h4 className="font-semibold text-xs text-[#11221B] dark:text-white line-clamp-1">{catName}</h4>
                  <span className="hidden md:inline text-[11px] text-[#4A6358] dark:text-[#A7C4B5] font-mono tabular-nums">{prodCount} Items</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Botanical Almanac Section */}
      {showGlossary && (
        <section className={`${glossaryVisClass} order-8 md:order-none w-full max-w-7xl mx-auto px-4`}>
          <div className="bg-[#EAF1EC] dark:bg-[#14221C] rounded-3xl p-6 sm:p-10 border border-[#D8E4DD] dark:border-[#1E3028]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#14533C]/10 dark:bg-emerald-500/15 flex items-center justify-center text-[#14533C] dark:text-emerald-400">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold text-[#14533C] dark:text-emerald-400 uppercase tracking-wider block">{indContent.glossarySectionTag}</span>
                <h3 className="text-2xl font-bold text-[#11221B] dark:text-white leading-tight font-serif">
                  {indContent.glossarySectionTitle}
                </h3>
                <p className="text-xs text-[#4A6358] dark:text-[#A7C4B5] leading-relaxed">
                  {indContent.glossarySectionDesc}
                </p>
                <button
                  onClick={() => setActivePage('about')}
                  className="text-xs font-semibold text-[#14533C] dark:text-emerald-400 underline hover:opacity-80 block tracking-wide cursor-pointer"
                >
                  {indContent.aboutSectionBtn} →
                </button>
              </div>

              {(() => {
                const glossaryItems = (db?.glossary || []).slice(0, 2);
                return (
                  <div className={`lg:col-span-7 grid ${getDynamicGridColsClass(glossaryItems.length, 2)} gap-4`}>
                    {glossaryItems.map(item => (
                      <div key={item.id} className="bg-white dark:bg-[#0D1512] p-5 rounded-2xl border border-[#D8E4DD] dark:border-[#1E3028] space-y-2">
                        <span className="text-[11px] font-semibold text-[#14533C] dark:text-emerald-400 uppercase tracking-wider block">{item.category}</span>
                        <h4 className="font-bold text-sm text-[#11221B] dark:text-white">{item.term}</h4>
                        <p className="text-xs text-[#4A6358] dark:text-[#A7C4B5] leading-relaxed">{renderLocal(item.definition)}</p>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </section>
      )}

      {/* 4. Product Scroller Carousel */}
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
          layout="sage"
          className="order-5 md:order-none w-full"
        />
      )}

      {/* 5. Direct Shopping Hub */}
      <HomeDirectShoppingHub
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        setSelectedCategory={setSelectedCategory}
        wishlist={wishlist}
        toggleWishlist={toggleWishlist}
        setSelectedProduct={setSelectedProduct}
        addToCart={addToCart}
        hubCat={hubCat}
        setHubCat={setHubCat}
        hubSearch={hubSearch}
        setHubSearch={setHubSearch}
        primaryColor={primaryColor}
        buttonClass={buttonClass}
        layout="sage"
        className="order-4 md:order-none w-full"
      />

      {/* 6. Mid-Page Promo Banner */}
      <StorefrontPromoBanner
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        layout="sage"
        primaryColor={primaryColor}
        className="order-2 md:order-none w-full"
      />

      {/* 7. Latest & Fast-Moving Products */}
      {showLatestProducts && (
        <section className={`${latestVisClass} order-6 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 sm:gap-4 border-b border-[#D8E4DD] dark:border-[#1E3028] pb-2.5 sm:pb-3 text-left">
            <div>
              <span className="hidden sm:block text-[11px] font-semibold text-[#14533C] dark:text-emerald-400 uppercase tracking-wider">{indContent.latestProductsTag}</span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#11221B] dark:text-white font-serif">
                {indContent.latestProductsTitle}
              </h3>
              <p className="hidden sm:block text-xs text-[#4A6358] dark:text-[#A7C4B5] mt-1">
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
                layout="sage"
                primaryColor={primaryColor}
                compactMobile={isLatestMobileTwoCol}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}

      {/* 8. Customer Reviews */}
      <StorefrontTestimonials db={db} renderLocal={renderLocal} layout="sage" className="order-8 md:order-none w-full" />

      {/* 9. VIP Newsletter */}
      <StorefrontNewsletter db={db} renderLocal={renderLocal} layout="sage" primaryColor={primaryColor} className="order-9 md:order-none w-full" />
    </div>
  );
}
