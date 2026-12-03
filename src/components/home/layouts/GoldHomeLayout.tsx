import React from 'react';
import { ChevronRight, ArrowRight } from 'lucide-react';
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
import { handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { HomeProductScroller } from '../HomeProductScroller';
import { HomeDirectShoppingHub } from '../HomeDirectShoppingHub';
import { StorefrontTrustPillars } from '../components/StorefrontTrustPillars';
import { StorefrontPromoBanner } from '../components/StorefrontPromoBanner';
import { StorefrontTestimonials } from '../components/StorefrontTestimonials';
import { StorefrontNewsletter } from '../components/StorefrontNewsletter';
import { StorefrontProductCard } from '../components/StorefrontProductCard';

export function GoldHomeLayout({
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
    <div className="flex flex-col gap-5 sm:gap-10 md:block md:space-y-16 pb-6 sm:pb-10 md:pb-16 bg-[#FAF8F5] dark:bg-[#11100E] text-stone-900 dark:text-stone-100 text-left relative overflow-hidden transition-colors">
      {/* 1. Boutique Ivory & Obsidian Gold Hero */}
      {showHero && (
        <div className={`${heroVisClass} order-1 md:order-none border-b border-stone-200 dark:border-[#2E2A26] py-8 sm:py-20 md:py-26 px-4 bg-gradient-to-b from-[#F5F1E9] to-[#FAF8F5] dark:from-[#161411] dark:to-[#11100E] relative`}>
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 text-center relative z-10">
            <div className="inline-flex items-center gap-2 text-[#B45309] dark:text-amber-400 text-[11px] font-semibold tracking-[0.16em] uppercase max-w-full">
              <BadgeIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{indContent.heroBadge}</span>
            </div>

            <h1 className="text-2xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.1] text-stone-950 dark:text-stone-50 font-serif text-balance max-w-4xl mx-auto">
              {indContent.heroTitle}
            </h1>

            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed max-w-xl mx-auto line-clamp-2 sm:line-clamp-none">
              {indContent.heroDescription}
            </p>

            <div className="flex flex-wrap justify-center gap-3 pt-1 sm:pt-3">
              <button
                onClick={() => setActivePage('shop')}
                className="bg-stone-950 hover:bg-stone-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-100 dark:text-stone-950 min-h-[44px] px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold tracking-wide transition cursor-pointer shadow-sm flex items-center gap-2 whitespace-nowrap"
              >
                <span>{indContent.heroBtnPrimary}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                onClick={() => setActivePage('about')}
                className="bg-white/80 dark:bg-transparent hover:bg-white dark:hover:bg-stone-900 text-stone-900 dark:text-stone-100 min-h-[44px] px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold tracking-wide transition border border-stone-300 dark:border-[#2E2A26] cursor-pointer whitespace-nowrap"
              >
                {indContent.heroBtnSecondary}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Trust Pillars */}
      <StorefrontTrustPillars db={db} renderLocal={renderLocal} layout="gold" className="order-7 md:order-none w-full" />

      {/* 3. Luxury Categories Grid */}
      {showCategories && (
        <section className={`${categoriesVisClass} order-3 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex justify-between items-end border-b border-stone-200 dark:border-[#2E2A26] pb-2.5 sm:pb-3">
            <div className="min-w-0">
              <span className="hidden sm:block text-[11px] font-semibold text-[#B45309] dark:text-amber-400 uppercase tracking-wider">{indContent.categoriesSectionTag}</span>
              <h3 className="text-lg sm:text-2xl font-bold text-stone-950 dark:text-white font-serif truncate">{indContent.categoriesSectionTitle}</h3>
            </div>
            <button
              onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }}
              className="text-xs font-semibold text-[#B45309] dark:text-amber-400 hover:opacity-80 flex items-center gap-1 cursor-pointer shrink-0 min-h-[36px] whitespace-nowrap"
            >
              <span>{indContent.categoriesSectionBtn}</span> <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className={`flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 -mx-4 px-4 scrollbar-none md:mx-0 md:px-0 md:pb-0 md:grid ${getDynamicGridColsClass(db.categories.length, 6)} md:gap-4`}>
            {db.categories.map(cat => {
              const catName = renderLocal(cat.name);
              const visual = resolveCategoryVisual(cat, indContent.industryKey, catName);
              const CatIcon = visual.IconComponent;
              return (
                <div
                  key={cat.id}
                  onClick={() => { setSelectedCategory(cat.id); setActivePage('shop'); }}
                  className="min-w-[120px] max-w-[148px] shrink-0 snap-start md:min-w-0 md:max-w-none bg-white dark:bg-[#1C1917] border border-stone-200 dark:border-[#2E2A26] p-3 md:p-5 rounded-2xl text-center cursor-pointer hover:border-amber-500 dark:hover:border-amber-500/70 hover:shadow-md transition duration-300 group flex flex-col items-center justify-center"
                >
                  {visual.mode === 'image' ? (
                    <div className="w-11 h-11 md:w-12 md:h-12 rounded-full overflow-hidden mx-auto mb-2 md:mb-3 border border-amber-500/30 bg-[#FAF8F5] dark:bg-[#11100E] group-hover:scale-105 transition-transform">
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
                    <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center text-[#B45309] dark:text-amber-400 mx-auto mb-2 md:mb-3 border border-amber-500/20 group-hover:bg-amber-500 group-hover:text-stone-950 transition">
                      <CatIcon className="w-4 h-4 md:w-5 md:h-5" />
                    </div>
                  )}
                  <h4 className="font-semibold text-xs text-stone-900 dark:text-stone-50 group-hover:text-[#B45309] dark:group-hover:text-amber-400 transition line-clamp-1">{catName}</h4>
                  <p className="hidden md:block text-[11px] text-stone-500 dark:text-stone-400 mt-1 line-clamp-1">{renderLocal(cat.description)}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3b. Product Scroller */}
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
          layout="gold"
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
        layout="gold"
        className="order-4 md:order-none w-full"
      />

      {/* 5. Mid-Page Promo Banner */}
      <StorefrontPromoBanner
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        layout="gold"
        primaryColor={primaryColor}
        className="order-2 md:order-none w-full"
      />

      {/* 6. Latest Products */}
      {showLatestProducts && (
        <section className={`${latestVisClass} order-6 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="text-left sm:text-center sm:max-w-xl sm:mx-auto space-y-1 sm:space-y-2">
            <span className="hidden sm:block text-[11px] font-semibold text-[#B45309] dark:text-amber-400 uppercase tracking-wider text-center">
              {indContent.latestProductsTag}
            </span>
            <h3 className="text-lg sm:text-2xl font-bold text-stone-950 dark:text-white font-serif sm:text-center">
              {indContent.latestProductsTitle}
            </h3>
            <p className="hidden sm:block text-xs text-stone-600 dark:text-stone-400 leading-normal text-center">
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
                layout="gold"
                primaryColor={primaryColor}
                compactMobile={isLatestMobileTwoCol}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}

      {/* 7. Boutique Reference Guide */}
      {showGlossary && (
        <section className={`${glossaryVisClass} order-8 md:order-none w-full max-w-7xl mx-auto px-4 pb-4`}>
          <div className="bg-white dark:bg-[#1C1917] border border-stone-200 dark:border-[#2E2A26] p-6 sm:p-10 rounded-3xl text-left space-y-6">
            <div className="border-b border-stone-200 dark:border-[#2E2A26] pb-3">
              <span className="text-[11px] font-semibold text-[#B45309] dark:text-amber-400 uppercase tracking-wider block">{indContent.glossarySectionTag}</span>
              <h3 className="text-xl font-bold text-stone-950 dark:text-white font-serif mt-1">{indContent.glossarySectionTitle}</h3>
            </div>

            {(() => {
              const glossaryItems = (db?.glossary || []).slice(0, 2);
              return (
                <div className={`grid ${getDynamicGridColsClass(glossaryItems.length, 2)} gap-4`}>
                  {glossaryItems.map(item => (
                    <div key={item.id} className="bg-[#FAF8F5] dark:bg-[#11100E] p-5 rounded-2xl border border-stone-200 dark:border-[#2E2A26] space-y-2">
                      <span className="text-[11px] font-semibold text-[#B45309] dark:text-amber-400 uppercase tracking-wider block">{item.category}</span>
                      <h4 className="font-bold text-stone-900 dark:text-white">{item.term}</h4>
                      <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed font-sans">{renderLocal(item.definition)}</p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* 8. Customer Reviews */}
      <StorefrontTestimonials db={db} renderLocal={renderLocal} layout="gold" className="order-8 md:order-none w-full" />

      {/* 9. VIP Newsletter */}
      <StorefrontNewsletter db={db} renderLocal={renderLocal} layout="gold" primaryColor={primaryColor} className="order-9 md:order-none w-full" />
    </div>
  );
}
