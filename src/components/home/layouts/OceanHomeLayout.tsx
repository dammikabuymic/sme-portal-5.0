import React from 'react';
import { Waves, ArrowRight } from 'lucide-react';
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
import { resolveProductImage, sanitizeImageUrl } from '../../../utils/image/imagePlaceholder';

export function OceanHomeLayout({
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
  const isLowBandwidth = getIsLowBandwidthMode();
  const heroProd = indContent.heroFeaturedProduct || db.products?.find(p => sanitizeImageUrl(p.images?.[0] || (p as any).image)) || db.products?.[0];
  const rawHeroImg = resolveProductImage(heroProd, db, indContent.heroImage);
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
    <div className="flex flex-col gap-5 sm:gap-10 md:block md:space-y-16 pb-6 sm:pb-10 md:pb-16 bg-[#F5F9FC] dark:bg-[#08131B] text-slate-900 dark:text-[#F0F9FF] text-left transition-colors">
      {/* 1. Coastal Mineral & Aegean Slate Hero */}
      {showHero && (
        <div className={`${heroVisClass} order-1 md:order-none bg-[#EAF3FA] dark:bg-[#0D1E2B] py-8 sm:py-16 md:py-22 px-4 border-b border-[#DCE8F2] dark:border-[#1B3345] relative`}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-3.5 sm:space-y-6">
              <span className="inline-flex items-center gap-2 text-[#0369A1] dark:text-sky-400 text-[11px] font-semibold uppercase tracking-[0.14em] max-w-full">
                <Waves className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{indContent.heroBadge}</span>
              </span>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-slate-950 dark:text-white tracking-tight leading-[1.12] text-balance max-w-xl">
                {indContent.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed line-clamp-2 sm:line-clamp-none">
                {indContent.heroDescription}
              </p>
              <div className="flex flex-wrap gap-3 pt-1 sm:pt-2">
                <button
                  onClick={() => setActivePage('shop')}
                  className="bg-[#0369A1] hover:bg-[#075985] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold min-h-[44px] px-6 py-3 rounded-full transition cursor-pointer shadow-xs flex items-center gap-2 whitespace-nowrap"
                >
                  <span>{indContent.heroBtnPrimary}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  onClick={() => setActivePage('about')}
                  className="bg-white/90 dark:bg-transparent hover:bg-white dark:hover:bg-sky-950/60 text-[#0369A1] dark:text-sky-300 border border-[#BBD6EA] dark:border-[#1B3345] text-xs sm:text-sm font-semibold min-h-[44px] px-6 py-3 rounded-full transition cursor-pointer whitespace-nowrap"
                >
                  {indContent.heroBtnSecondary}
                </button>
              </div>
            </div>
            <div
              onClick={() => heroProd ? setSelectedProduct(heroProd) : setActivePage('shop')}
              className="hidden md:block aspect-[4/3] rounded-3xl overflow-hidden border border-[#DCE8F2] dark:border-[#1B3345] shadow-lg bg-white dark:bg-[#0F1F2B] cursor-pointer group"
            >
              <img
                src={getOptimizedImageUrl(rawHeroImg, indContent.heroTitle, isLowBandwidth, 720)}
                srcSet={getOptimizedSrcSet(rawHeroImg, indContent.heroTitle, isLowBandwidth, [360, 720, 1024])}
                sizes="(max-width: 768px) 100vw, 50vw"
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
        </div>
      )}

      {/* 2. Trust Pillars */}
      <StorefrontTrustPillars db={db} renderLocal={renderLocal} layout="ocean" className="order-7 md:order-none w-full" />

      {/* 3. Coastal Marine Category Grid */}
      {showCategories && (
        <section className={`${categoriesVisClass} order-3 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex justify-between items-end gap-3 border-b border-[#DCE8F2] dark:border-[#1B3345] pb-2.5 sm:pb-3">
            <div className="min-w-0">
              <span className="hidden sm:block text-[11px] text-[#0369A1] dark:text-sky-400 uppercase font-semibold tracking-wider">{indContent.categoriesSectionTag}</span>
              <h3 className="text-lg sm:text-2xl font-bold text-slate-950 dark:text-white truncate">{indContent.categoriesSectionTitle}</h3>
            </div>
            <button
              onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }}
              className="text-[#0369A1] dark:text-sky-400 font-semibold text-xs hover:underline cursor-pointer shrink-0 min-h-[36px] whitespace-nowrap"
            >
              Browse All ({db.products.length}) →
            </button>
          </div>

          <div className={`flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 -mx-4 px-4 scrollbar-none md:mx-0 md:px-0 md:pb-0 md:grid ${getDynamicGridColsClass(db.categories.length, 6)} md:gap-3`}>
            {db.categories.map(cat => {
              const catName = renderLocal(cat.name);
              const count = db.products.filter(p => p.categoryId === cat.id).length;
              const visual = resolveCategoryVisual(cat, indContent.industryKey, catName);
              const CatIcon = visual.IconComponent;
              return (
                <div
                  key={cat.id}
                  onClick={() => { setSelectedCategory(cat.id); setActivePage('shop'); }}
                  className="min-w-[120px] max-w-[148px] shrink-0 snap-start md:min-w-0 md:max-w-none bg-white dark:bg-[#0F1F2B] border border-[#DCE8F2] dark:border-[#1B3345] rounded-2xl p-3 md:p-4 text-center hover:border-[#0369A1] dark:hover:border-sky-400 hover:shadow-md transition cursor-pointer flex flex-col items-center justify-between group"
                >
                  {visual.mode === 'image' ? (
                    <div className="w-11 h-11 md:w-12 md:h-12 rounded-full overflow-hidden mx-auto mb-2 border border-[#DCE8F2] dark:border-[#1B3345] bg-[#EFF6FB] dark:bg-[#08131B] group-hover:scale-105 transition-transform">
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
                    <div className="w-10 h-10 rounded-full bg-[#EFF6FB] dark:bg-[#08131B] text-[#0369A1] dark:text-sky-400 flex items-center justify-center mx-auto mb-2 group-hover:bg-[#0369A1] group-hover:text-white dark:group-hover:bg-sky-400 dark:group-hover:text-slate-950 transition">
                      <CatIcon className="w-4 h-4 md:w-5 md:h-5" />
                    </div>
                  )}
                  <h4 className="font-semibold text-xs text-slate-900 dark:text-sky-50 group-hover:text-[#0369A1] dark:group-hover:text-sky-300 line-clamp-1">{catName}</h4>
                  <span className="hidden md:inline text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">{count} items</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Product Scroller */}
      {showLatestProducts && (
        <HomeProductScroller
          db={db}
          renderLocal={renderLocal}
          wishlist={wishlist}
          toggleWishlist={toggleWishlist}
          setSelectedProduct={setSelectedProduct}
          addToCart={addToCart}
          title={indContent.featuredProductsTitle}
          subtitle={indContent.featuredProductsSubtitle}
          layout="ocean"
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
        layout="ocean"
        className="order-4 md:order-none w-full"
      />

      {/* 6. Promotional Banner */}
      <StorefrontPromoBanner
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        layout="ocean"
        primaryColor={primaryColor}
        className="order-2 md:order-none w-full"
      />

      {/* 7. Latest Coastal Arrivals */}
      {showLatestProducts && (
        <section className={`${latestVisClass} order-6 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="border-b border-[#DCE8F2] dark:border-[#1B3345] pb-2.5 sm:pb-3">
            <span className="hidden sm:block text-[11px] text-[#0369A1] dark:text-sky-400 uppercase font-semibold tracking-wider">{indContent.latestProductsTag}</span>
            <h3 className="text-lg sm:text-2xl font-bold text-slate-950 dark:text-white">{indContent.latestProductsTitle}</h3>
          </div>
          <div className={`grid ${latestGridClass} ${isLatestMobileTwoCol ? 'gap-2.5' : 'gap-4'} sm:gap-6`}>
            {latestProducts.map(p => (
              <StorefrontProductCard
                key={p.id}
                product={p}
                db={db}
                renderLocal={renderLocal}
                setSelectedProduct={setSelectedProduct}
                toggleWishlist={toggleWishlist}
                wishlist={wishlist}
                addToCart={addToCart}
                layout="ocean"
                primaryColor={primaryColor}
                compactMobile={isLatestMobileTwoCol}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}

      {/* 7b. Glossary & Curated Reference */}
      {showGlossary && (
        <section className={`${glossaryVisClass} order-8 md:order-none w-full max-w-7xl mx-auto px-4`}>
          <div className="bg-[#EAF3FA]/70 dark:bg-[#0F1F2B] border border-[#DCE8F2] dark:border-[#1B3345] rounded-3xl p-6 sm:p-10 space-y-6">
            <div className="border-b border-[#DCE8F2] dark:border-[#1B3345] pb-3">
              <span className="text-[11px] text-[#0369A1] dark:text-sky-400 uppercase font-semibold tracking-wider block">{indContent.glossarySectionTag}</span>
              <h3 className="text-xl font-bold text-slate-950 dark:text-white mt-1">{indContent.glossarySectionTitle}</h3>
            </div>
            {(() => {
              const glossaryItems = (db?.glossary || []).slice(0, 3);
              return (
                <div className={`grid ${getDynamicGridColsClass(glossaryItems.length, 3)} gap-4`}>
                  {glossaryItems.map((item, idx) => (
                    <div key={item.id} className="bg-white dark:bg-[#08131B] p-5 rounded-2xl border border-[#DCE8F2] dark:border-[#1B3345] space-y-2">
                      <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#0369A1] dark:text-sky-400">
                        <span>0{idx + 1}.</span>
                        <span aria-hidden="true">·</span>
                        <span className="uppercase">{item.category}</span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-sky-50">{item.term}</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{renderLocal(item.definition)}</p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* 8. Customer Reviews */}
      <StorefrontTestimonials db={db} renderLocal={renderLocal} layout="ocean" className="order-8 md:order-none w-full" />

      {/* 9. VIP Newsletter */}
      <StorefrontNewsletter db={db} renderLocal={renderLocal} layout="ocean" primaryColor={primaryColor} className="order-9 md:order-none w-full" />
    </div>
  );
}
