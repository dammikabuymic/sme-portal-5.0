import React from 'react';
import { Crown, ArrowRight } from 'lucide-react';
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
import { handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { HomeProductScroller } from '../HomeProductScroller';
import { HomeDirectShoppingHub } from '../HomeDirectShoppingHub';
import { StorefrontTrustPillars } from '../components/StorefrontTrustPillars';
import { StorefrontPromoBanner } from '../components/StorefrontPromoBanner';
import { StorefrontTestimonials } from '../components/StorefrontTestimonials';
import { StorefrontNewsletter } from '../components/StorefrontNewsletter';
import { StorefrontProductCard } from '../components/StorefrontProductCard';

export function RoyalHomeLayout({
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
    <div className="flex flex-col gap-5 sm:gap-10 md:block md:space-y-16 pb-6 sm:pb-10 md:pb-16 bg-[#FDFBF7] dark:bg-[#140F0C] text-[#241712] dark:text-[#FAF5EE] text-left font-serif transition-colors">
      {/* 1. Burnished Saffron & Garnet Court Hero */}
      {showHero && (
        <div className={`${heroVisClass} order-1 md:order-none bg-[#3E1715] dark:bg-[#1C110E] text-white py-8 sm:py-16 md:py-24 px-4 border-b border-amber-500/25 relative`}>
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 text-center">
            <div className="inline-flex items-center gap-2 text-amber-300 text-[11px] font-semibold uppercase tracking-[0.16em] font-sans max-w-full">
              <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{indContent.heroBadge}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl md:text-6xl font-bold text-white tracking-tight leading-[1.1] text-balance max-w-4xl mx-auto">
              {indContent.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-amber-100/85 max-w-xl mx-auto leading-relaxed font-sans line-clamp-2 sm:line-clamp-none">
              {indContent.heroDescription}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-1 sm:pt-2 font-sans">
              <button
                onClick={() => setActivePage('shop')}
                className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-sans text-xs sm:text-sm font-semibold min-h-[44px] px-6 sm:px-8 py-3 rounded-full cursor-pointer transition shadow-sm flex items-center gap-2 whitespace-nowrap"
              >
                <span>{indContent.heroBtnPrimary}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                onClick={() => setActivePage('about')}
                className="bg-transparent hover:bg-amber-500/10 text-amber-200 border border-amber-400/40 font-sans text-xs sm:text-sm font-semibold min-h-[44px] px-6 sm:px-8 py-3 rounded-full cursor-pointer transition whitespace-nowrap"
              >
                {indContent.heroBtnSecondary}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Trust Pillars */}
      <StorefrontTrustPillars db={db} renderLocal={renderLocal} layout="royal" className="order-7 md:order-none w-full" />

      {/* 3. Heirloom Category Collections Grid */}
      {showCategories && (
        <section className={`${categoriesVisClass} order-3 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex justify-between items-end gap-3 border-b border-[#E9DFD3] dark:border-[#33261E] pb-2.5 sm:pb-3">
            <div className="min-w-0">
              <span className="hidden sm:block text-[11px] text-[#B45309] dark:text-amber-400 uppercase font-semibold tracking-wider font-sans">{indContent.categoriesSectionTag}</span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#241712] dark:text-amber-50 truncate">{indContent.categoriesSectionTitle}</h3>
            </div>
            <button
              onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }}
              className="text-[#92400E] dark:text-amber-400 font-semibold text-xs hover:underline cursor-pointer font-sans shrink-0 min-h-[36px] whitespace-nowrap"
            >
              <span className="hidden sm:inline">View Full Index ({db.products.length}) →</span>
              <span className="sm:hidden">View All ({db.products.length}) →</span>
            </button>
          </div>

          <div className={`flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 -mx-4 px-4 scrollbar-none md:mx-0 md:px-0 md:pb-0 md:grid ${getDynamicGridColsClass(db.categories.length, 6)} md:gap-3 font-sans`}>
            {db.categories.map(cat => {
              const catName = renderLocal(cat.name);
              const count = db.products.filter(p => p.categoryId === cat.id).length;
              const visual = resolveCategoryVisual(cat, indContent.industryKey, catName);
              const CatIcon = visual.IconComponent;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setActivePage('shop');
                  }}
                  className="min-w-[120px] max-w-[148px] shrink-0 snap-start md:min-w-0 md:max-w-none bg-white dark:bg-[#1E1713] border border-[#E9DFD3] dark:border-[#33261E] rounded-2xl p-3 md:p-4 text-center hover:border-[#B45309] dark:hover:border-amber-400 transition cursor-pointer flex flex-col items-center justify-between group"
                >
                  {visual.mode === 'image' ? (
                    <div className="w-11 h-11 md:w-12 md:h-12 rounded-full overflow-hidden mx-auto mb-2 border border-amber-400/35 bg-[#F9F4EC] dark:bg-[#140F0C] group-hover:scale-105 transition-transform">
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
                    <div className="w-10 h-10 rounded-full bg-amber-500/10 text-[#92400E] dark:text-amber-400 flex items-center justify-center mx-auto mb-2 group-hover:bg-[#B45309] group-hover:text-white dark:group-hover:bg-amber-500 dark:group-hover:text-stone-950 transition">
                      <CatIcon className="w-4 h-4 md:w-5 md:h-5" />
                    </div>
                  )}
                  <h4 className="font-semibold text-xs text-[#241712] dark:text-amber-50 group-hover:text-[#B45309] dark:group-hover:text-amber-400 line-clamp-1">{catName}</h4>
                  <span className="hidden md:inline text-[11px] text-[#6D4C3D] dark:text-[#D6C1B1] font-mono tabular-nums mt-0.5">{count} items</span>
                </button>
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
          layout="royal"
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
        layout="royal"
        className="order-4 md:order-none w-full"
      />

      {/* 6. Promotional Banner */}
      <StorefrontPromoBanner
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        layout="royal"
        primaryColor={primaryColor}
        className="order-2 md:order-none w-full"
      />

      {/* 7. Latest Royal Court Releases */}
      {showLatestProducts && (
        <section className={`${latestVisClass} order-6 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="border-b border-[#E9DFD3] dark:border-[#33261E] pb-2.5 sm:pb-3">
            <span className="hidden sm:block text-[11px] text-[#B45309] dark:text-amber-400 uppercase font-semibold tracking-wider font-sans">{indContent.latestProductsTag}</span>
            <h3 className="text-lg sm:text-2xl font-bold text-[#241712] dark:text-amber-50 leading-snug">{indContent.latestProductsTitle}</h3>
          </div>
          <div className={`grid ${latestGridClass} ${isLatestMobileTwoCol ? 'gap-2.5' : 'gap-4'} sm:gap-6 font-sans`}>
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
                layout="royal"
                primaryColor={primaryColor}
                compactMobile={isLatestMobileTwoCol}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}

      {/* 7b. Glossary & Heritage Codex */}
      {showGlossary && (
        <section className={`${glossaryVisClass} order-8 md:order-none w-full max-w-7xl mx-auto px-4`}>
          <div className="bg-[#3E1715] dark:bg-[#1E1713] border border-amber-500/25 rounded-3xl p-6 sm:p-10 space-y-6 text-white">
            <div className="border-b border-amber-500/25 pb-3">
              <span className="text-[11px] text-amber-300 uppercase font-semibold tracking-wider block font-sans">{indContent.glossarySectionTag}</span>
              <h3 className="text-xl font-bold text-white mt-1">{indContent.glossarySectionTitle}</h3>
            </div>
            {(() => {
              const glossaryItems = (db?.glossary || []).slice(0, 3);
              return (
                <div className={`grid ${getDynamicGridColsClass(glossaryItems.length, 3)} gap-4 font-sans`}>
                  {glossaryItems.map((item, idx) => (
                    <div key={item.id} className="bg-black/25 dark:bg-[#140F0C] p-5 rounded-2xl border border-amber-500/20 space-y-2">
                      <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-amber-300">
                        <span>0{idx + 1}.</span>
                        <span aria-hidden="true">·</span>
                        <span className="uppercase">{item.category}</span>
                      </div>
                      <h4 className="font-bold text-sm text-white font-serif">{item.term}</h4>
                      <p className="text-xs text-amber-100/80 leading-relaxed">{renderLocal(item.definition)}</p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* 8. Customer Reviews */}
      <StorefrontTestimonials db={db} renderLocal={renderLocal} layout="royal" className="order-8 md:order-none w-full" />

      {/* 9. VIP Newsletter */}
      <StorefrontNewsletter db={db} renderLocal={renderLocal} layout="royal" primaryColor={primaryColor} className="order-9 md:order-none w-full" />
    </div>
  );
}
