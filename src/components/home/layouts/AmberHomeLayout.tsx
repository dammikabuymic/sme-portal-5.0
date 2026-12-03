import React from 'react';
import { ShoppingBag, ChevronRight } from 'lucide-react';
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
import { usePublicTranslation } from '../../../utils/translations';

export function AmberHomeLayout({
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

  return (
    <div className="flex flex-col gap-5 sm:gap-10 md:block md:space-y-16 pb-6 sm:pb-10 md:pb-16 bg-[#FCFBF7] dark:bg-[#0D0C0A] text-stone-900 dark:text-[#FAF7F0] font-sans text-left transition-colors">
      {/* 1. Amber Precision Craft Hero */}
      {showHero && (
        <div className={`${heroVisClass} order-1 md:order-none bg-[#171410] dark:bg-[#12100D] text-[#FAF7F0] py-8 sm:py-16 md:py-22 px-4 relative overflow-hidden border-b border-amber-500/20`}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center relative z-10">
            <div className="md:col-span-8 space-y-3.5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 text-amber-400 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] max-w-full">
                <BadgeIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{indContent.heroBadge}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-serif font-bold text-white tracking-tight leading-[1.1] text-balance max-w-2xl">
                {indContent.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-stone-300 leading-relaxed max-w-2xl line-clamp-2 sm:line-clamp-none">
                {indContent.heroDescription}
              </p>
              <div className="flex flex-wrap gap-3 pt-1 sm:pt-2">
                <button
                  onClick={() => setActivePage('shop')}
                  className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-xs sm:text-sm min-h-[44px] px-6 py-3 rounded-xl transition cursor-pointer shadow-sm flex items-center gap-2 whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>{indContent.heroBtnPrimary}</span>
                </button>
                <button
                  onClick={() => setActivePage('about')}
                  className="bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs sm:text-sm font-semibold min-h-[44px] px-6 py-3 rounded-xl transition cursor-pointer whitespace-nowrap"
                >
                  {indContent.heroBtnSecondary}
                </button>
              </div>
            </div>

            <div className="hidden md:block md:col-span-4 bg-[#201C16] p-6 border border-amber-500/25 rounded-2xl space-y-4 text-stone-100">
              <div className="flex items-center justify-between border-b border-amber-500/20 pb-3">
                <span className="text-[11px] text-amber-400 font-mono font-semibold uppercase tracking-wider">Sourcing Integrity</span>
                <span className="text-emerald-400 text-[11px] font-semibold">Verified</span>
              </div>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center"><span className="text-stone-400">Active Catalog</span> <strong className="text-white font-mono tabular-nums font-semibold">{db.products.length} Items</strong></div>
                <div className="flex justify-between items-center"><span className="text-stone-400">Origin Quality</span> <strong className="text-amber-300 font-semibold">Certified {indContent.industryName}</strong></div>
                <div className="flex justify-between items-center"><span className="text-stone-400">Fulfillment</span> <strong className="text-emerald-300 font-semibold">Ready for Dispatch</strong></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Trust Pillars */}
      <StorefrontTrustPillars db={db} renderLocal={renderLocal} layout="amber" className="order-7 md:order-none w-full" />

      {/* 3. Taxonomy Category Filter Index */}
      {showCategories && (
        <section className={`${categoriesVisClass} order-3 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex justify-between items-end gap-3 border-b border-[#E7E2D8] dark:border-[#2F291E] pb-2.5 sm:pb-3">
            <div className="min-w-0">
              <span className="hidden sm:block text-[11px] text-[#B45309] dark:text-amber-400 uppercase font-mono font-semibold tracking-wider">{indContent.categoriesSectionTag}</span>
              <h3 className="text-lg sm:text-2xl font-serif font-bold text-stone-900 dark:text-amber-50 truncate">{indContent.categoriesSectionTitle}</h3>
            </div>
            <button
              onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }}
              className="text-[#B45309] dark:text-amber-400 font-semibold text-xs hover:underline flex items-center gap-1 cursor-pointer shrink-0 min-h-[36px] whitespace-nowrap"
            >
              <span className="hidden sm:inline">{t('view_all_categories')} ({db.categories.length})</span>
              <span className="sm:hidden">{t('view_all')} ({db.categories.length})</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className={`flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 -mx-4 px-4 scrollbar-none md:mx-0 md:px-0 md:pb-0 md:grid ${getDynamicGridColsClass(db.categories.length, 6)} md:gap-4`}>
            {db.categories.map(cat => {
              const catName = renderLocal(cat.name);
              const count = db.products.filter(p => p.categoryId === cat.id).length;
              const visual = resolveCategoryVisual(cat, indContent.industryKey, catName);
              const CatIcon = visual.IconComponent;
              return (
                <button
                  key={cat.id}
                  onClick={() => { setSelectedCategory(cat.id); setActivePage('shop'); }}
                  className="min-w-[120px] max-w-[148px] shrink-0 snap-start md:min-w-0 md:max-w-none bg-white dark:bg-[#181612] border border-[#E7E2D8] dark:border-[#2F291E] rounded-2xl p-3 md:p-4 text-center hover:border-[#B45309] dark:hover:border-amber-500 hover:shadow-md transition cursor-pointer flex flex-col items-center justify-between group"
                >
                  {visual.mode === 'image' ? (
                    <div className="w-11 h-11 md:w-12 md:h-12 rounded-full overflow-hidden mb-2 border border-amber-300/60 dark:border-amber-700/50 bg-[#F7F3EA] dark:bg-[#0D0C0A] group-hover:scale-105 transition-transform">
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
                    <div className="w-10 h-10 rounded-full bg-amber-100/70 dark:bg-amber-500/15 text-[#B45309] dark:text-amber-400 flex items-center justify-center mb-2 group-hover:bg-amber-500 group-hover:text-stone-950 transition">
                      <CatIcon className="w-4 h-4 md:w-5 md:h-5" />
                    </div>
                  )}
                  <h4 className="font-semibold text-xs text-stone-900 dark:text-amber-50 group-hover:text-[#B45309] dark:group-hover:text-amber-400 line-clamp-1">{catName}</h4>
                  <span className="hidden md:inline text-[11px] text-stone-500 dark:text-stone-400 font-mono tabular-nums mt-0.5">{count} {t('items_suffix')}</span>
                </button>
              );
            })}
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
          title={indContent.featuredProductsTitle}
          subtitle={indContent.featuredProductsSubtitle}
          layout="amber"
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
        layout="amber"
        className="order-4 md:order-none w-full"
      />

      {/* 6. Promotional Banner */}
      <StorefrontPromoBanner
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        layout="amber"
        primaryColor={primaryColor}
        className="order-2 md:order-none w-full"
      />

      {/* 7. Latest & Fast-Moving Produce */}
      {showLatestProducts && (
        <section className={`${latestVisClass} order-6 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex justify-between items-end gap-3 border-b border-[#E7E2D8] dark:border-[#2F291E] pb-2.5 sm:pb-3">
            <div className="min-w-0">
              <span className="hidden sm:block text-[11px] text-[#B45309] dark:text-amber-400 uppercase font-mono font-semibold tracking-wider">{indContent.latestProductsTag}</span>
              <h3 className="text-lg sm:text-2xl font-serif font-bold text-stone-900 dark:text-amber-50 truncate">
                {indContent.latestProductsTitle}
              </h3>
            </div>
            <button
              onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }}
              className="text-[#B45309] dark:text-amber-400 font-semibold text-xs hover:underline cursor-pointer shrink-0 min-h-[36px] whitespace-nowrap"
            >
              {t('browse_all_products')} →
            </button>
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
                layout="amber"
                primaryColor={primaryColor}
                compactMobile={isLatestMobileTwoCol}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}

      {/* 8. Botanical Glossary & Reference Almanac */}
      {showGlossary && (
        <section className={`${glossaryVisClass} order-8 md:order-none w-full max-w-7xl mx-auto px-4`}>
          <div className="bg-white dark:bg-[#181612] border border-[#E7E2D8] dark:border-[#2F291E] rounded-3xl p-6 sm:p-10 space-y-6">
            <div className="border-b border-[#E7E2D8] dark:border-[#2F291E] pb-3">
              <span className="text-[11px] text-[#B45309] dark:text-amber-400 uppercase font-mono font-semibold tracking-wider block">{indContent.glossarySectionTag}</span>
              <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-amber-50 mt-1">
                {indContent.glossarySectionTitle}
              </h3>
            </div>

            {(() => {
              const glossaryItems = (db?.glossary || []).slice(0, 3);
              return (
                <div className={`grid ${getDynamicGridColsClass(glossaryItems.length, 3)} gap-6`}>
                  {glossaryItems.map((item, idx) => (
                    <div key={item.id} className="bg-[#FCFBF7] dark:bg-[#0D0C0A] p-5 rounded-2xl border border-[#E7E2D8] dark:border-[#2F291E] space-y-2">
                      <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#B45309] dark:text-amber-400">
                        <span>0{idx + 1}.</span>
                        <span aria-hidden="true">·</span>
                        <span className="uppercase">{item.category}</span>
                      </div>
                      <h4 className="font-serif font-bold text-sm text-stone-900 dark:text-amber-50">{item.term}</h4>
                      <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{renderLocal(item.definition)}</p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* 9. Customer Reviews */}
      <StorefrontTestimonials db={db} renderLocal={renderLocal} layout="amber" className="order-8 md:order-none w-full" />

      {/* 10. VIP Newsletter */}
      <StorefrontNewsletter db={db} renderLocal={renderLocal} layout="amber" primaryColor={primaryColor} className="order-9 md:order-none w-full" />
    </div>
  );
}
