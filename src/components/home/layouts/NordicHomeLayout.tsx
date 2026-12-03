import React from 'react';
import { ArrowRight } from 'lucide-react';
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

export function NordicHomeLayout({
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
    <div className="flex flex-col gap-5 sm:gap-10 md:block md:space-y-16 pb-6 sm:pb-10 md:pb-16 bg-[#F7F5F0] dark:bg-[#111613] text-[#1A241E] dark:text-[#F2F5F3] text-left transition-colors">
      {/* 1. Nordic Craft Hero Banner */}
      {showHero && (
        <div className={`${heroVisClass} order-1 md:order-none bg-[#ECE8DF] dark:bg-[#18211C] py-8 sm:py-16 md:py-22 px-4 border-b border-[#E2DFD7] dark:border-[#26342C] relative`}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-3.5 sm:space-y-6">
              <span className="inline-block text-[#1B4332] dark:text-emerald-400 text-[11px] font-semibold uppercase tracking-[0.14em] max-w-full truncate">
                {indContent.heroBadge}
              </span>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#1A241E] dark:text-white leading-[1.12] font-serif text-balance max-w-xl">
                {indContent.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-[#4B5E54] dark:text-[#9BB5A8] leading-relaxed max-w-lg line-clamp-2 sm:line-clamp-none">
                {indContent.heroDescription}
              </p>
              <div className="flex flex-wrap gap-3 pt-1 sm:pt-2">
                <button
                  onClick={() => setActivePage('shop')}
                  className="bg-[#1B4332] dark:bg-emerald-500 hover:bg-[#143326] dark:hover:bg-emerald-400 text-white dark:text-stone-950 min-h-[44px] px-6 py-3 text-xs sm:text-sm font-semibold transition rounded-xl cursor-pointer shadow-xs flex items-center gap-2 whitespace-nowrap"
                >
                  <span>{indContent.heroBtnPrimary}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  onClick={() => setActivePage('about')}
                  className="bg-white/75 dark:bg-transparent hover:bg-white dark:hover:bg-white/10 text-[#1B4332] dark:text-emerald-200 border border-[#C9C4B8] dark:border-[#26342C] min-h-[44px] px-6 py-3 text-xs sm:text-sm font-semibold transition rounded-xl cursor-pointer whitespace-nowrap"
                >
                  {indContent.heroBtnSecondary}
                </button>
              </div>
            </div>
            <div
              onClick={() => heroProd ? setSelectedProduct(heroProd) : setActivePage('shop')}
              className="hidden md:block aspect-[4/3] rounded-2xl overflow-hidden border border-[#D8D3C8] dark:border-[#26342C] shadow-lg bg-[#E2DFD7] dark:bg-[#111613] cursor-pointer group"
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
      <StorefrontTrustPillars db={db} renderLocal={renderLocal} layout="nordic" className="order-7 md:order-none w-full" />

      {/* 3. Category Taxonomy Grid */}
      {showCategories && (
        <section className={`${categoriesVisClass} order-3 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex justify-between items-end gap-3 border-b border-[#E2DFD7] dark:border-[#26342C] pb-2.5 sm:pb-3">
            <div className="min-w-0">
              <span className="hidden sm:block text-[11px] text-[#4B5E54] dark:text-[#9BB5A8] uppercase font-semibold tracking-wider">{indContent.categoriesSectionTag}</span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#1A241E] dark:text-white font-serif truncate">{indContent.categoriesSectionTitle}</h3>
            </div>
            <button onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }} className="text-xs font-semibold text-[#1B4332] dark:text-emerald-400 hover:underline cursor-pointer shrink-0 min-h-[36px] whitespace-nowrap">
              {indContent.categoriesSectionBtn} →
            </button>
          </div>
          <div className={`flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 -mx-4 px-4 scrollbar-none md:mx-0 md:px-0 md:pb-0 md:grid ${getDynamicGridColsClass(db.categories.length, 6)} md:gap-3`}>
            {db.categories.map((c, i) => {
              const catName = renderLocal(c.name);
              const visual = resolveCategoryVisual(c, indContent.industryKey, catName);
              const CatIcon = visual.IconComponent;
              return (
                <div
                  key={c.id}
                  onClick={() => { setSelectedCategory(c.id); setActivePage('shop'); }}
                  className="min-w-[126px] max-w-[154px] shrink-0 snap-start md:min-w-0 md:max-w-none bg-white dark:bg-[#18211C] border border-[#E2DFD7] dark:border-[#26342C] p-3 md:p-4 rounded-xl hover:border-[#1B4332] dark:hover:border-emerald-500 transition cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="hidden md:inline text-[11px] font-mono tabular-nums text-[#4B5E54] dark:text-[#9BB5A8] font-medium">{String(i + 1).padStart(2, '0')}.</span>
                    {visual.mode === 'image' ? (
                      <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#E2DFD7] dark:border-[#26342C] shrink-0 bg-[#ECE8DF] dark:bg-[#111613] mx-auto md:mx-0">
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
                      <div className="w-9 h-9 rounded-lg bg-[#ECE8DF] dark:bg-[#111613] text-[#1B4332] dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:bg-[#1B4332] group-hover:text-white dark:group-hover:bg-emerald-500 dark:group-hover:text-stone-950 transition mx-auto md:mx-0">
                        <CatIcon className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                  <h4 className="font-semibold text-xs text-[#1A241E] dark:text-white mt-2.5 md:mt-3 group-hover:text-[#1B4332] dark:group-hover:text-emerald-400 text-center md:text-left line-clamp-1">{catName}</h4>
                  <span className="hidden md:inline text-[11px] text-[#4B5E54] dark:text-[#9BB5A8] mt-0.5 font-mono tabular-nums">{db.products.filter(p => p.categoryId === c.id).length} Items</span>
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
          title={indContent.scrollerTitle}
          subtitle={indContent.scrollerSubtitle}
          layout="nordic"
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
        layout="nordic"
        className="order-4 md:order-none w-full"
      />

      {/* 6. Promotional Banner */}
      <StorefrontPromoBanner
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        layout="nordic"
        primaryColor={primaryColor}
        className="order-2 md:order-none w-full"
      />

      {/* 7. Latest Products Section */}
      {showLatestProducts && (
        <section className={`${latestVisClass} order-6 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="border-b border-[#E2DFD7] dark:border-[#26342C] pb-2.5 sm:pb-3">
            <span className="hidden sm:block text-[11px] text-[#4B5E54] dark:text-[#9BB5A8] uppercase font-semibold tracking-wider">{indContent.latestProductsTag}</span>
            <h3 className="text-lg sm:text-2xl font-bold text-[#1A241E] dark:text-white font-serif">{indContent.latestProductsTitle}</h3>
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
                layout="nordic"
                primaryColor={primaryColor}
                compactMobile={isLatestMobileTwoCol}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}

      {/* 7b. Glossary & Reference Guide */}
      {showGlossary && (
        <section className={`${glossaryVisClass} order-8 md:order-none w-full max-w-7xl mx-auto px-4`}>
          <div className="bg-[#ECE8DF]/70 dark:bg-[#18211C] border border-[#E2DFD7] dark:border-[#26342C] rounded-2xl p-6 sm:p-10 space-y-6">
            <div className="border-b border-[#D8D3C8] dark:border-[#26342C] pb-3">
              <span className="text-[11px] text-[#1B4332] dark:text-emerald-400 uppercase font-semibold tracking-wider block">{indContent.glossarySectionTag}</span>
              <h3 className="text-xl font-bold text-[#1A241E] dark:text-white font-serif mt-1">{indContent.glossarySectionTitle}</h3>
            </div>
            {(() => {
              const glossaryItems = (db?.glossary || []).slice(0, 3);
              return (
                <div className={`grid ${getDynamicGridColsClass(glossaryItems.length, 3)} gap-4`}>
                  {glossaryItems.map((item, idx) => (
                    <div key={item.id} className="bg-white dark:bg-[#111613] p-5 rounded-xl border border-[#E2DFD7] dark:border-[#26342C] space-y-2">
                      <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#4B5E54] dark:text-emerald-400">
                        <span>0{idx + 1}.</span>
                        <span aria-hidden="true">·</span>
                        <span className="uppercase">{item.category}</span>
                      </div>
                      <h4 className="font-bold text-sm text-[#1A241E] dark:text-white font-serif">{item.term}</h4>
                      <p className="text-xs text-[#4B5E54] dark:text-[#9BB5A8] leading-relaxed">{renderLocal(item.definition)}</p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* 8. Customer Reviews */}
      <StorefrontTestimonials db={db} renderLocal={renderLocal} layout="nordic" className="order-8 md:order-none w-full" />

      {/* 9. VIP Newsletter */}
      <StorefrontNewsletter db={db} renderLocal={renderLocal} layout="nordic" primaryColor={primaryColor} className="order-9 md:order-none w-full" />
    </div>
  );
}
