import React from 'react';
import { Award, ChevronRight, Info } from 'lucide-react';
import { HomeLayoutProps } from '../types';
import { getTemplateButtonClass } from '../../../utils/templateButtonStyles';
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
import { ProductImage } from '../../common/ProductImage';
import { StorefrontHeroSlider } from '../components/StorefrontHeroSlider';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { resolveProductImage, sanitizeImageUrl } from '../../../utils/image/imagePlaceholder';

export function EmeraldHomeLayout({
  db,
  renderLocal,
  setActivePage,
  setSelectedCategory,
  setSelectedProduct,
  toggleWishlist,
  wishlist,
  addToCart,
  latestProducts,
  buttonClass,
  primaryColor,
  hubCat,
  setHubCat,
  hubSearch,
  setHubSearch
}: HomeLayoutProps) {
  const indContent = getHomeIndustryContent(db, renderLocal);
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

  return (
    <div className="flex flex-col gap-5 sm:gap-10 md:block md:space-y-16 pb-6 sm:pb-10 md:pb-16 bg-[#F8FAF9] dark:bg-[#0B1110] text-slate-900 dark:text-slate-100 text-left transition-colors">
      {/* 1. Classic Emerald Hero Banner or Configurable Hero Slider */}
      {showHero && (
        <div className={`${heroVisClass} order-1 md:order-none`}>
          {Boolean(db.config.heroSliderEnabled && (db.config.heroSlides || []).some((s: any) => s.enabled !== false)) ? (
            <StorefrontHeroSlider db={db} renderLocal={renderLocal} setActivePage={setActivePage} layout="emerald" />
          ) : (
            <div className="bg-[#062C22] dark:bg-[#061F18] text-white overflow-hidden py-8 sm:py-16 md:py-22 border-b border-emerald-900/60 relative">
              {(() => {
                const heroBg = sanitizeImageUrl(db.config.heroBannerImage) || sanitizeImageUrl(indContent.heroImage);
                return heroBg && !getIsLowBandwidthMode() ? (
                  <div className="absolute inset-0 z-0">
                    <img
                      src={getOptimizedImageUrl(heroBg, indContent.heroTitle, false, 1600)}
                      srcSet={getOptimizedSrcSet(heroBg, indContent.heroTitle, false, [640, 1024, 1600])}
                      sizes="100vw"
                      alt={indContent.heroTitle}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      referrerPolicy="no-referrer"
                      onError={handleImageFallbackError}
                      className="w-full h-full object-cover opacity-20"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#062C22] via-[#062C22]/85 to-transparent" />
                  </div>
                ) : null;
              })()}

              <div className="max-w-7xl mx-auto px-4 relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center">
                <div className="md:col-span-7 space-y-3.5 sm:space-y-5">
                  <div className="inline-flex items-center gap-2 text-emerald-300 text-[11px] font-semibold tracking-wider uppercase max-w-full">
                    <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">{indContent.heroBadge}</span>
                  </div>

                  <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.12] text-white text-balance max-w-2xl">
                    {indContent.heroTitle}
                  </h1>

                  <p className="text-sm sm:text-base text-emerald-100/85 leading-relaxed max-w-xl line-clamp-2 sm:line-clamp-none">
                    {indContent.heroDescription}
                  </p>

                  <div className="flex flex-wrap gap-3 pt-1 sm:pt-2">
                    <button
                      onClick={() => setActivePage('shop')}
                      className={`${getTemplateButtonClass('EMERALD', 'primary')} min-h-[44px] px-5 sm:px-6 text-xs sm:text-sm whitespace-nowrap`}
                    >
                      {indContent.heroBtnPrimary}
                    </button>
                    <button
                      onClick={() => setActivePage('about')}
                      className={`${getTemplateButtonClass('EMERALD', 'secondary')} min-h-[44px] px-5 sm:px-6 text-xs sm:text-sm whitespace-nowrap`}
                    >
                      {indContent.heroBtnSecondary}
                    </button>
                  </div>
                </div>

                <div className="hidden md:flex md:col-span-5 justify-end">
                  <div
                    onClick={() => indContent.heroFeaturedProduct ? setSelectedProduct(indContent.heroFeaturedProduct) : setActivePage('shop')}
                    className="w-80 aspect-[3/4] rounded-2xl overflow-hidden border border-emerald-700/60 shadow-2xl relative bg-emerald-900 cursor-pointer group"
                  >
                    <ProductImage
                      src={resolveProductImage(indContent.heroFeaturedProduct, db, indContent.heroImage)}
                      alt={indContent.heroFeaturedProductName}
                      aspectRatio="auto"
                      fit="cover"
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      containerClassName="w-full h-full"
                      className="w-full h-full group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white">
                      <span className="text-[10px] uppercase font-semibold tracking-wider text-amber-300 block">{indContent.heroFeaturedBadge}</span>
                      <p className="font-bold text-sm truncate mt-0.5">{indContent.heroFeaturedProductName}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Trust Pillars */}
      <StorefrontTrustPillars db={db} renderLocal={renderLocal} layout="emerald" className="order-7 md:order-none" />

      {/* 3. Featured Categories Rail */}
      {showCategories && (
        <section className={`${categoriesVisClass} order-3 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex items-end justify-between border-b border-slate-200 dark:border-[#1E2D29] pb-2.5 sm:pb-4">
            <div className="min-w-0">
              <span className="hidden sm:block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">{indContent.categoriesSectionTag}</span>
              <h3 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white truncate">{indContent.categoriesSectionTitle}</h3>
            </div>
            <button
              onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 flex items-center gap-1 cursor-pointer shrink-0 min-h-[36px] whitespace-nowrap"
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
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setActivePage('shop');
                  }}
                  className="min-w-[120px] max-w-[148px] shrink-0 snap-start md:min-w-0 md:max-w-none bg-white dark:bg-[#131D1B] border border-slate-200 dark:border-[#1E2D29] rounded-2xl p-3 md:p-4 flex flex-col items-center text-center gap-2 md:gap-3 cursor-pointer hover:border-emerald-600 dark:hover:border-emerald-500 hover:shadow-md transition-all group"
                >
                  {visual.mode === 'image' ? (
                    <div className="w-11 h-11 md:w-14 md:h-14 rounded-xl md:rounded-2xl overflow-hidden border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/60 shrink-0 group-hover:scale-105 transition-transform">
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
                    <div className="w-11 h-11 md:w-14 md:h-14 rounded-xl md:rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                      <CatIcon className="w-5 h-5 md:w-6 md:h-6" />
                    </div>
                  )}
                  <div className="min-w-0 w-full">
                    <h4 className="font-semibold text-xs text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition line-clamp-1">
                      {catName}
                    </h4>
                    <span className="hidden md:inline text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">{prodCount} Products</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Product Scroller Spotlight */}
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
          layout="emerald"
          className="order-5 md:order-none w-full"
        />
      )}

      {/* 5. Direct Homepage Shopping Hub */}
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
        layout="emerald"
        className="order-4 md:order-none w-full"
      />

      {/* 5. Interactive Mid-Page Promo Banner */}
      <StorefrontPromoBanner
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        layout="emerald"
        primaryColor={primaryColor}
        className="order-2 md:order-none w-full"
      />

      {/* 6. Fast-Moving & Curated Products Grid */}
      {showLatestProducts && (
        <section className={`${latestVisClass} order-6 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="text-left sm:text-center sm:max-w-xl sm:mx-auto space-y-1 sm:space-y-2">
            <span className="hidden sm:block text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 text-center">
              {indContent.latestProductsTag}
            </span>
            <h3 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white sm:text-center">
              {indContent.latestProductsTitle}
            </h3>
            <p className="hidden sm:block text-xs text-slate-600 dark:text-slate-400 leading-normal text-center">
              {indContent.latestProductsSubtitle}
            </p>
          </div>

          <div className={`grid ${latestGridClass} ${isLatestMobileTwoCol ? 'gap-2.5' : 'gap-4'} sm:gap-6`}>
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
                layout="emerald"
                primaryColor={primaryColor}
                compactMobile={isLatestMobileTwoCol}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}

      {/* 7. Product Reference Almanac Snippet */}
      {showGlossary && (
        <section className={`${glossaryVisClass} order-8 md:order-none w-full max-w-7xl mx-auto px-4`}>
          <div className="bg-emerald-50/70 dark:bg-[#131D1B] border border-emerald-200/70 dark:border-[#1E2D29] rounded-3xl p-6 sm:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">
                  <Info className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                  {indContent.glossarySectionTag}
                </span>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {indContent.glossarySectionTitle}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {indContent.glossarySectionDesc}
                </p>
              </div>

              {(() => {
                const glossaryItems = (db?.glossary || []).slice(0, 2);
                return (
                  <div className={`lg:col-span-2 grid ${getDynamicGridColsClass(glossaryItems.length, 2)} gap-4`}>
                    {glossaryItems.map(item => (
                      <div
                        key={item.id}
                        className="bg-white dark:bg-[#0B1110] p-5 border border-emerald-100 dark:border-[#1E2D29] rounded-2xl space-y-2"
                      >
                        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                          {item.category}
                        </span>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">{item.term}</h4>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{renderLocal(item.definition)}</p>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </section>
      )}

      {/* 8. Customer Testimonials */}
      <StorefrontTestimonials db={db} renderLocal={renderLocal} layout="emerald" className="order-8 md:order-none w-full" />

      {/* 9. VIP Newsletter Subscription */}
      <StorefrontNewsletter db={db} renderLocal={renderLocal} layout="emerald" primaryColor={primaryColor} className="order-9 md:order-none w-full" />
    </div>
  );
}
