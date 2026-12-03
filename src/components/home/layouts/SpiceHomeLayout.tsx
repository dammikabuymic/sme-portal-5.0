import React from 'react';
import { Award, ChevronRight, ArrowRight } from 'lucide-react';
import { HomeLayoutProps } from '../types';
import { getHomeIndustryContent, getIndustryCategoryIcon } from '../homeIndustryHelpers';
import { getDynamicGridColsClass } from '../homeGridHelpers';
import {
  getConfiguredProductGridClass,
  getHomeSectionVisibility,
  getHomeSectionVisibilityClass,
  getVisibilityClassForFlags,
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
import { resolveProductImage, sanitizeImageUrl } from '../../../utils/image/imagePlaceholder';

export function SpiceHomeLayout({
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
  const BadgeIcon = getIndustryCategoryIcon(indContent.industryKey);

  const isLowBandwidth = getIsLowBandwidthMode();
  const heroProd = indContent.heroFeaturedProduct || db.products?.find(p => sanitizeImageUrl(p.images?.[0] || (p as any).image)) || db.products?.[0];
  const rawHeroImg = resolveProductImage(heroProd, db, indContent.heroImage);
  const showHero = isHomeSectionVisibleAnywhere(db.config, 'hero');
  const heroVisClass = getHomeSectionVisibilityClass(db.config, 'hero', 'block');
  const brandVis = getHomeSectionVisibility(db.config, 'brandStory');
  const catVis = getHomeSectionVisibility(db.config, 'categories');
  const showBrandStory = brandVis.mobile || brandVis.tablet || brandVis.desktop;
  const showCategories = catVis.mobile || catVis.tablet || catVis.desktop;
  const bentoVisClass = getVisibilityClassForFlags(
    {
      mobile: brandVis.mobile || catVis.mobile,
      tablet: brandVis.tablet || catVis.tablet,
      desktop: brandVis.desktop || catVis.desktop
    },
    'grid'
  );
  const brandStoryVisClass = getVisibilityClassForFlags(brandVis, 'block');
  const categoriesVisClass = getVisibilityClassForFlags(catVis, 'block');
  const showLatestProducts = isHomeSectionVisibleAnywhere(db.config, 'latestProducts');
  const latestVisClass = getHomeSectionVisibilityClass(db.config, 'latestProducts', 'block');
  const showGlossary = isHomeSectionVisibleAnywhere(db.config, 'glossary');
  const glossaryVisClass = getHomeSectionVisibilityClass(db.config, 'glossary', 'block');
  const latestGridClass = getConfiguredProductGridClass(db.config, 'home', latestProducts.length, {
    defaultMaxDesktop: 4,
    defaultMaxTablet: 2
  });
  const isLatestMobileTwoCol = isMobileTwoColumnGrid(db.config, 'home', latestProducts.length);

  return (
    <div className="flex flex-col gap-5 sm:gap-10 md:block md:space-y-16 pb-6 sm:pb-10 md:pb-16 bg-[#FDFBF7] dark:bg-[#15100D] text-[#2D1A0E] dark:text-[#FAF3EA] text-left transition-colors">
      {/* 1. Asymmetric Artisanal Spice Hero */}
      {showHero && (
        <div className={`${heroVisClass} order-1 md:order-none bg-[#F5EDE1] dark:bg-[#1F1813] py-8 sm:py-16 md:py-22 px-4 border-b border-[#EAE0D2] dark:border-[#35271E] relative overflow-hidden`}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center relative z-10">
            <div className="hidden md:flex md:col-span-5 justify-center order-last md:order-first">
              <div
                onClick={() => heroProd ? setSelectedProduct(heroProd) : setActivePage('shop')}
                className="relative w-72 aspect-[4/5] rounded-2xl overflow-hidden border border-[#D8C5AF] dark:border-[#493629] shadow-lg bg-[#EAE0D2] dark:bg-[#15100D] cursor-pointer group"
              >
                <img
                  src={getOptimizedImageUrl(rawHeroImg, indContent.heroTitle, isLowBandwidth, 600)}
                  srcSet={getOptimizedSrcSet(rawHeroImg, indContent.heroTitle, isLowBandwidth, [320, 600, 900])}
                  sizes="288px"
                  alt={indContent.heroTitle}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>

            <div className="md:col-span-7 space-y-3.5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 text-[#92400E] dark:text-amber-400 text-[11px] font-semibold tracking-wider uppercase max-w-full">
                <BadgeIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{indContent.heroBadge}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-serif font-bold text-[#2D1A0E] dark:text-amber-50 leading-[1.12] text-balance max-w-2xl">
                {indContent.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-[#6B4C35] dark:text-[#D6B89C] leading-relaxed max-w-xl line-clamp-2 sm:line-clamp-none">
                {indContent.heroDescription}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  onClick={() => setActivePage('shop')}
                  className="bg-[#B45309] hover:bg-[#92400E] dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-stone-950 min-h-[44px] px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold transition shadow-sm cursor-pointer flex items-center gap-2 whitespace-nowrap"
                >
                  <span>{indContent.heroBtnPrimary}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  onClick={() => setActivePage('about')}
                  className="bg-white/80 dark:bg-[#15100D]/80 hover:bg-white dark:hover:bg-[#2A2019] text-[#78350F] dark:text-amber-200 min-h-[44px] px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold transition border border-[#D8C5AF] dark:border-[#493629] cursor-pointer whitespace-nowrap"
                >
                  {indContent.heroBtnSecondary}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Trust Pillars */}
      <StorefrontTrustPillars db={db} renderLocal={renderLocal} layout="spice" className="order-7 md:order-none w-full" />

      {/* 3. Bento Story & Categories */}
      {(showBrandStory || showCategories) && (
        <section className={`${bentoVisClass} ${catVis.mobile ? 'order-3 md:order-none' : 'order-7 md:order-none'} max-w-7xl mx-auto px-4 grid-cols-1 lg:grid-cols-12 gap-6 w-full`}>
          {showBrandStory && (
            <div className={`${brandStoryVisClass} ${catVis.desktop ? 'lg:col-span-8' : 'lg:col-span-12'} bg-[#F5EDE1]/70 dark:bg-[#1F1813] p-6 sm:p-8 rounded-2xl border border-[#EAE0D2] dark:border-[#35271E] text-left space-y-4`}>
              <span className="text-[11px] font-semibold text-[#92400E] dark:text-amber-400 uppercase tracking-wider block">{indContent.aboutSectionTag}</span>
              <h3 className="text-2xl font-serif font-bold text-[#2D1A0E] dark:text-amber-50">
                {indContent.aboutSectionTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#6B4C35] dark:text-[#D6B89C] leading-relaxed">
                {indContent.aboutSectionText || renderLocal(db.config.aboutText || '')}
              </p>
              <div className="pt-2 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#B45309]/10 dark:bg-amber-500/15 flex items-center justify-center text-[#92400E] dark:text-amber-400">
                  <Award className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-[#78350F] dark:text-amber-200">{indContent.aboutSectionBadge}</p>
              </div>
            </div>
          )}

          {showCategories && (() => {
            const visibleCategories = db.categories.slice(0, 6);
            return (
              <div className={`${categoriesVisClass} ${brandVis.desktop ? 'lg:col-span-4' : 'lg:col-span-12'} bg-transparent md:bg-white md:dark:bg-[#1F1813] p-0 md:p-6 rounded-2xl md:border md:border-[#EAE0D2] md:dark:border-[#35271E] space-y-3 md:space-y-4`}>
                <div className="flex items-end justify-between gap-3 border-b border-[#EAE0D2] dark:border-[#35271E] pb-2">
                  <h4 className="text-sm md:text-xs font-bold text-[#2D1A0E] dark:text-amber-100 uppercase tracking-wider truncate">{indContent.industryName} Categories</h4>
                  <button
                    type="button"
                    onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }}
                    className="md:hidden text-xs font-semibold text-[#92400E] dark:text-amber-400 hover:underline flex items-center gap-0.5 cursor-pointer shrink-0"
                  >
                    <span>{indContent.categoriesSectionBtn}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className={`flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 -mx-4 px-4 scrollbar-none md:mx-0 md:px-0 md:pb-0 md:grid ${getDynamicGridColsClass(visibleCategories.length, 4)} md:gap-3 ${brandVis.desktop ? 'lg:grid-cols-1 lg:gap-2.5' : ''}`}>
                  {visibleCategories.map(cat => {
                    const catName = renderLocal(cat.name);
                    const visual = resolveCategoryVisual(cat, indContent.industryKey, catName);
                    const CatIcon = visual.IconComponent;
                    return (
                      <div
                        key={cat.id}
                        onClick={() => { setSelectedCategory(cat.id); setActivePage('shop'); }}
                        className="min-w-[140px] max-w-[170px] shrink-0 snap-start md:min-w-0 md:max-w-none bg-white dark:bg-[#15100D] hover:bg-[#B45309]/10 dark:hover:bg-amber-500/10 p-3 rounded-xl border border-[#EAE0D2] dark:border-[#35271E] flex justify-between items-center gap-2.5 cursor-pointer transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {visual.mode === 'image' ? (
                            <div className="w-9 h-9 rounded-lg overflow-hidden border border-[#EAE0D2] dark:border-[#35271E] shrink-0 bg-[#F5EDE1] dark:bg-[#1F1813]">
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
                            <div className="w-9 h-9 rounded-lg bg-[#B45309]/10 dark:bg-amber-500/15 text-[#92400E] dark:text-amber-400 flex items-center justify-center shrink-0">
                              <CatIcon className="w-4 h-4" />
                            </div>
                          )}
                          <span className="text-xs font-semibold text-[#2D1A0E] dark:text-amber-50 font-serif truncate">{catName}</span>
                        </div>
                        <ChevronRight className="hidden md:block w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0" />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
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
          layout="spice"
          className="order-5 md:order-none w-full"
        />
      )}

      {/* 4. Direct Shopping Hub */}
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
        layout="spice"
        className="order-4 md:order-none w-full"
      />

      {/* 5. Mid-Page Promo Banner */}
      <StorefrontPromoBanner
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        layout="spice"
        primaryColor={primaryColor}
        className="order-2 md:order-none w-full"
      />

      {/* 6. Latest Products */}
      {showLatestProducts && (
        <section className={`${latestVisClass} order-6 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="text-left sm:text-center sm:max-w-xl sm:mx-auto space-y-1 sm:space-y-2">
            <span className="hidden sm:block text-[11px] font-semibold text-[#92400E] dark:text-amber-400 uppercase tracking-wider text-center">
              {indContent.latestProductsTag}
            </span>
            <h3 className="text-lg sm:text-2xl font-serif font-bold text-[#2D1A0E] dark:text-amber-50 sm:text-center">
              {indContent.latestProductsTitle}
            </h3>
            <p className="hidden sm:block text-xs text-[#6B4C35] dark:text-[#D6B89C] leading-normal italic font-serif text-center">
              {indContent.latestProductsSubtitle}
            </p>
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
                layout="spice"
                primaryColor={primaryColor}
                compactMobile={isLatestMobileTwoCol}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}

      {/* 7. Culinary & Heritage Almanac */}
      {showGlossary && (
        <section className={`${glossaryVisClass} order-8 md:order-none w-full max-w-7xl mx-auto px-4 pb-4`}>
          <div className="bg-[#5C280D] dark:bg-[#1F1813] border border-[#78350F] dark:border-[#35271E] text-[#FAF3EA] p-6 sm:p-10 rounded-3xl space-y-6">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <span className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider">{indContent.glossarySectionTag}</span>
              <h3 className="text-2xl font-serif font-bold text-white">{indContent.glossarySectionTitle}</h3>
              <p className="text-xs text-amber-100/80">{indContent.glossarySectionDesc}</p>
            </div>

            {(() => {
              const glossaryItems = (db?.glossary || []).slice(0, 2);
              return (
                <div className={`grid ${getDynamicGridColsClass(glossaryItems.length, 2)} gap-4`}>
                  {glossaryItems.map(item => (
                    <div key={item.id} className="bg-black/20 dark:bg-[#15100D] border border-amber-500/20 p-5 rounded-2xl space-y-2">
                      <span className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider block">{item.category}</span>
                      <h4 className="font-bold text-white">{item.term}</h4>
                      <p className="text-xs text-amber-100/80 leading-relaxed font-serif italic">{renderLocal(item.definition)}</p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* 8. Customer Reviews */}
      <StorefrontTestimonials db={db} renderLocal={renderLocal} layout="spice" className="order-8 md:order-none w-full" />

      {/* 9. VIP Newsletter */}
      <StorefrontNewsletter db={db} renderLocal={renderLocal} layout="spice" primaryColor={primaryColor} className="order-9 md:order-none w-full" />
    </div>
  );
}
