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

export function VintageHomeLayout({
  db,
  renderLocal,
  setActivePage,
  setSelectedCategory,
  setSelectedProduct,
  toggleWishlist,
  wishlist,
  addToCart,
  latestProducts,
  primaryColor,
  buttonClass,
  hubCat,
  setHubCat,
  hubSearch,
  setHubSearch
}: HomeLayoutProps) {
  const indContent = getHomeIndustryContent(db, renderLocal);
  const BadgeIcon = getIndustryCategoryIcon(indContent.industryKey);
  const isLowBandwidth = getIsLowBandwidthMode();
  const { t } = usePublicTranslation(undefined, renderLocal);
  const rawAboutImg = sanitizeImageUrl(db.config.aboutImage) || sanitizeImageUrl(db.config.aboutImageUrl) || sanitizeImageUrl(indContent.defaults?.aboutImage) || indContent.heroImage;
  const showHero = isHomeSectionVisibleAnywhere(db.config, 'hero');
  const heroVisClass = getHomeSectionVisibilityClass(db.config, 'hero', 'block');
  const showBrandStory = isHomeSectionVisibleAnywhere(db.config, 'brandStory');
  const brandStoryVisClass = getHomeSectionVisibilityClass(db.config, 'brandStory', 'block');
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
    <div className="flex flex-col gap-5 sm:gap-10 md:block md:space-y-16 pb-6 sm:pb-10 md:pb-16 bg-[#FAF6EE] dark:bg-[#16110D] text-[#1C1917] dark:text-[#F5F2EB] text-left font-serif transition-colors">
      {/* 1. Archival Parchment & Walnut Heritage Hero */}
      {showHero && (
        <div className={`${heroVisClass} order-1 md:order-none bg-[#F3ECE0] dark:bg-[#211A14] py-8 sm:py-16 md:py-22 px-4 border-b border-[#D4C7B0] dark:border-[#33281F] relative`}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center">
            <div className="md:col-span-7 space-y-3.5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 text-[#78350F] dark:text-amber-400 text-[11px] font-semibold uppercase tracking-[0.14em] font-sans max-w-full">
                <BadgeIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{indContent.heroBadge}</span>
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-[#1C1917] dark:text-amber-50 tracking-tight leading-[1.12] font-serif border-b border-[#D4C7B0] dark:border-[#33281F] pb-3 text-balance max-w-2xl">
                {indContent.heroTitle}
              </h1>

              <p className="text-sm sm:text-base text-[#5C4D42] dark:text-[#B8A99A] leading-relaxed max-w-xl font-serif line-clamp-2 sm:line-clamp-none">
                {indContent.heroDescription}
              </p>

              <div className="flex flex-wrap gap-3 pt-1 sm:pt-2 font-sans">
                <button
                  onClick={() => setActivePage('shop')}
                  className="bg-[#78350F] hover:bg-[#451A03] dark:bg-amber-600 dark:hover:bg-amber-500 text-amber-50 dark:text-stone-950 min-h-[44px] px-6 py-3 text-xs sm:text-sm font-semibold uppercase tracking-wider transition cursor-pointer border border-[#78350F] dark:border-amber-500 flex items-center gap-2 whitespace-nowrap"
                >
                  <span>{indContent.heroBtnPrimary}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  onClick={() => setActivePage('about')}
                  className="bg-white/80 dark:bg-transparent hover:bg-white dark:hover:bg-[#2B221A] text-[#451A03] dark:text-amber-200 min-h-[44px] px-6 py-3 text-xs sm:text-sm font-semibold uppercase tracking-wider transition border border-[#D4C7B0] dark:border-[#493A2E] cursor-pointer whitespace-nowrap"
                >
                  {indContent.heroBtnSecondary}
                </button>
              </div>

              {/* Archival Heritage Facts */}
              <div className="hidden sm:grid grid-cols-3 gap-4 pt-6 border-t border-[#D4C7B0] dark:border-[#33281F]">
                <div>
                  <h4 className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#78350F] dark:text-amber-400">1892</h4>
                  <p className="text-[11px] text-[#5C4D42] dark:text-[#B8A99A] font-sans font-medium mt-0.5">Heritage Craft</p>
                </div>
                <div>
                  <h4 className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#78350F] dark:text-amber-400">100%</h4>
                  <p className="text-[11px] text-[#5C4D42] dark:text-[#B8A99A] font-sans font-medium mt-0.5">Quality Verified</p>
                </div>
                <div>
                  <h4 className="text-xl sm:text-2xl font-bold text-[#78350F] dark:text-amber-400">Direct</h4>
                  <p className="text-[11px] text-[#5C4D42] dark:text-[#B8A99A] font-sans font-medium mt-0.5">Artisan Origin</p>
                </div>
              </div>
            </div>

            {/* Right Side Featured Product Spotlight Cards */}
            <div className={`hidden md:grid md:col-span-5 ${db.products.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-4`}>
              {db.products.length > 0 ? (
                db.products.slice(0, 2).map((prod, idx) => (
                  <div
                    key={prod.id}
                    onClick={() => setSelectedProduct(prod)}
                    className="bg-white dark:bg-[#211A14] border border-[#D4C7B0] dark:border-[#33281F] p-4 space-y-3 cursor-pointer hover:border-[#78350F] dark:hover:border-amber-500 transition flex flex-col justify-between shadow-xs"
                  >
                    <div className="aspect-square bg-[#FAF6EE] dark:bg-[#16110D] overflow-hidden border border-[#E2D9C8] dark:border-[#33281F]">
                      {(() => {
                        const prodImg = resolveProductImage(prod, db, indContent.heroImage);
                        const prodName = renderLocal(prod.name) || 'Heritage Item';
                        return (
                          <img
                            src={getOptimizedImageUrl(prodImg, prodName, isLowBandwidth, 400)}
                            srcSet={getOptimizedSrcSet(prodImg, prodName, isLowBandwidth, [240, 400, 600])}
                            sizes="(max-width: 640px) 100vw, 240px"
                            alt={prodName}
                            loading="eager"
                            decoding="async"
                            fetchPriority={idx === 0 ? 'high' : undefined}
                            referrerPolicy="no-referrer"
                            onError={handleImageFallbackError}
                            className="w-full h-full object-cover hover:scale-105 transition duration-500"
                          />
                        );
                      })()}
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-[#78350F] dark:text-amber-400 uppercase font-semibold tracking-wider block font-sans">
                        {renderLocal(db.categories.find(c => c.id === prod.categoryId)?.name)}
                      </span>
                      <h4 className="font-bold text-xs text-stone-900 dark:text-amber-50 line-clamp-1">{renderLocal(prod.name)}</h4>
                      {isProductPricesVisible(db?.config) && (
                        <div className="font-mono tabular-nums text-xs font-bold text-[#78350F] dark:text-amber-300 pt-0.5">
                          Rs. {(prod.discountPrice || prod.price).toLocaleString()}
                        </div>
                      )}
                    </div>
                    <ProductCardActionBar
                      onAddToCart={(e) => { e.stopPropagation(); addToCart(prod); }}
                      waInquiryUrl={buildProductInquiryWhatsAppUrl({
                        config: db.config,
                        product: prod,
                        categoryName: renderLocal(db.categories.find(c => c.id === prod.categoryId)?.name),
                        renderLocal
                      })}
                      productName={renderLocal(prod.name)}
                      showPrices={isProductPricesVisible(db?.config)}
                      isOutOfStock={prod.stock === 0}
                      showWhatsApp={isWhatsAppInquiriesEnabled(db?.config)}
                      primaryLabel={t('quick_reserve')}
                      whatsappLabel={t('whatsapp_short')}
                      fullWhatsappLabel={t('inquire_whatsapp')}
                      outOfStockLabel={t('out_of_stock')}
                      addedLabel={t('added_short')}
                      quoteLabel={t('get_quote_short')}
                      layout="vintage"
                      primaryColor={primaryColor}
                    />
                  </div>
                ))
              ) : (
                <div className="sm:col-span-2 bg-white dark:bg-[#211A14] border border-[#D4C7B0] dark:border-[#33281F] p-4 shadow-xs">
                  <div className="aspect-[4/3] bg-[#FAF6EE] dark:bg-[#16110D] overflow-hidden border border-[#E2D9C8] dark:border-[#33281F]">
                    <img
                      src={getOptimizedImageUrl(indContent.heroImage, indContent.heroTitle, isLowBandwidth, 700)}
                      alt={indContent.heroTitle}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      referrerPolicy="no-referrer"
                      onError={handleImageFallbackError}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Trust Pillars */}
      <StorefrontTrustPillars db={db} renderLocal={renderLocal} layout="vintage" className="order-7 md:order-none w-full" />

      {/* 3. Ancestral Story & Provenance Showcase */}
      {showBrandStory && (
        <section className={`${brandStoryVisClass} order-7 md:order-none w-full max-w-7xl mx-auto px-4`}>
          <div className="bg-[#F3ECE0] dark:bg-[#211A14] border border-[#D4C7B0] dark:border-[#33281F] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="text-[11px] font-semibold text-[#78350F] dark:text-amber-400 uppercase tracking-wider block font-sans">{indContent.aboutSectionTag}</span>
              <h3 className="text-2xl font-bold text-[#1C1917] dark:text-amber-50 font-serif">
                {indContent.aboutSectionTitle}
              </h3>
              <p className="text-sm text-[#5C4D42] dark:text-[#B8A99A] leading-relaxed font-serif">
                {indContent.aboutSectionText || renderLocal(db.config.aboutText || '')}
              </p>
              <button
                onClick={() => setActivePage('about')}
                className="text-[#78350F] dark:text-amber-400 underline font-semibold uppercase text-xs tracking-wider block hover:opacity-80 font-sans cursor-pointer"
              >
                {indContent.aboutSectionBtn} →
              </button>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-video border border-[#D4C7B0] dark:border-[#33281F] overflow-hidden shadow-md bg-[#16110D]">
                <img
                  src={getOptimizedImageUrl(rawAboutImg, 'Heritage Provenance', isLowBandwidth, 700)}
                  srcSet={getOptimizedSrcSet(rawAboutImg, 'Heritage Provenance', isLowBandwidth, [360, 700, 1024])}
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  alt="Heritage Provenance"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3b. Categories Ledger Grid */}
      {showCategories && (
        <section className={`${categoriesVisClass} order-3 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="flex justify-between items-end gap-3 border-b border-[#D4C7B0] dark:border-[#33281F] pb-2.5 sm:pb-3">
            <div className="min-w-0">
              <span className="hidden sm:block text-[11px] text-[#78350F] dark:text-amber-400 uppercase font-semibold tracking-wider font-sans">{indContent.categoriesSectionTag}</span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#1C1917] dark:text-amber-50 font-serif truncate">{indContent.categoriesSectionTitle}</h3>
            </div>
            <button
              onClick={() => { setSelectedCategory('all'); setActivePage('shop'); }}
              className="text-[#78350F] dark:text-amber-400 underline font-semibold text-xs hover:opacity-80 flex items-center gap-1 cursor-pointer font-sans shrink-0 min-h-[36px] whitespace-nowrap"
            >
              <span>{indContent.categoriesSectionBtn}</span>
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
                <div
                  key={cat.id}
                  onClick={() => { setSelectedCategory(cat.id); setActivePage('shop'); }}
                  className="min-w-[120px] max-w-[148px] shrink-0 snap-start md:min-w-0 md:max-w-none bg-white dark:bg-[#211A14] border border-[#D4C7B0] dark:border-[#33281F] p-3 md:p-4 text-center cursor-pointer hover:border-[#78350F] dark:hover:border-amber-500 transition flex flex-col items-center justify-between gap-2 group"
                >
                  {visual.mode === 'image' ? (
                    <div className="w-11 h-11 md:w-12 md:h-12 border border-[#D4C7B0] dark:border-[#33281F] overflow-hidden bg-[#FAF6EE] dark:bg-[#16110D] group-hover:scale-105 transition-transform">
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
                    <div className="w-10 h-10 border border-[#D4C7B0] dark:border-[#33281F] bg-[#FAF6EE] dark:bg-[#16110D] text-[#78350F] dark:text-amber-400 flex items-center justify-center group-hover:bg-[#78350F] group-hover:text-amber-50 dark:group-hover:bg-amber-500 dark:group-hover:text-stone-950 transition">
                      <CatIcon className="w-4 h-4 md:w-5 md:h-5" />
                    </div>
                  )}
                  <h4 className="font-bold text-xs text-[#1C1917] dark:text-amber-50 line-clamp-1">{catName}</h4>
                  <span className="hidden md:inline text-[11px] text-[#5C4D42] dark:text-[#B8A99A] font-mono tabular-nums">{count} {t('items_suffix')}</span>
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
          layout="vintage"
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
        layout="vintage"
        className="order-4 md:order-none w-full"
      />

      {/* 6. Promotional Banner */}
      <StorefrontPromoBanner
        db={db}
        renderLocal={renderLocal}
        setActivePage={setActivePage}
        layout="vintage"
        primaryColor={primaryColor}
        className="order-2 md:order-none w-full"
      />

      {/* 7. Latest & Fast-Moving Heritage Products Grid */}
      {showLatestProducts && (
        <section className={`${latestVisClass} order-6 md:order-none max-w-7xl mx-auto px-4 space-y-3 sm:space-y-6 w-full`}>
          <div className="border-b border-[#D4C7B0] dark:border-[#33281F] pb-2.5 sm:pb-3">
            <span className="hidden sm:block text-[11px] text-[#78350F] dark:text-amber-400 uppercase font-semibold tracking-wider font-sans">{indContent.latestProductsTag}</span>
            <h3 className="text-lg sm:text-2xl font-bold text-[#1C1917] dark:text-amber-50 font-serif">
              {indContent.latestProductsTitle}
            </h3>
          </div>

          <div className={`grid ${latestGridClass} ${isLatestMobileTwoCol ? 'gap-2.5' : 'gap-4'} sm:gap-6 font-sans`}>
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
                layout="vintage"
                primaryColor={primaryColor}
                compactMobile={isLatestMobileTwoCol}
                className="w-full"
              />
            ))}
          </div>
        </section>
      )}

      {/* 8. Botanical Almanac & Glossary Showcase */}
      {showGlossary && (
        <section className={`${glossaryVisClass} order-8 md:order-none w-full max-w-7xl mx-auto px-4`}>
          <div className="bg-[#F3ECE0] dark:bg-[#211A14] border border-[#D4C7B0] dark:border-[#33281F] p-6 sm:p-8 space-y-6">
            <div className="border-b border-[#D4C7B0] dark:border-[#33281F] pb-3">
              <span className="text-[11px] text-[#78350F] dark:text-amber-400 uppercase font-semibold tracking-wider block font-sans">{indContent.glossarySectionTag}</span>
              <h3 className="text-xl font-bold text-[#1C1917] dark:text-amber-50 mt-1 font-serif">
                {indContent.glossarySectionTitle}
              </h3>
            </div>

            <div className="divide-y divide-[#D4C7B0] dark:divide-[#33281F] font-serif">
              {(db?.glossary || []).slice(0, 3).map((item, idx) => (
                <div key={item.id} className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-3 first:pt-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#78350F] dark:text-amber-400">
                    <span>0{idx + 1}.</span>
                    <span aria-hidden="true">·</span>
                    <span className="uppercase">{item.category}</span>
                  </div>
                  <h4 className="font-bold text-xs uppercase text-[#1C1917] dark:text-amber-50">{item.term}</h4>
                  <p className="text-xs text-[#5C4D42] dark:text-[#B8A99A] leading-relaxed italic">{renderLocal(item.definition)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Customer Reviews */}
      <StorefrontTestimonials db={db} renderLocal={renderLocal} layout="vintage" className="order-8 md:order-none w-full" />

      {/* 10. VIP Newsletter */}
      <StorefrontNewsletter db={db} renderLocal={renderLocal} layout="vintage" primaryColor={primaryColor} className="order-9 md:order-none w-full" />
    </div>
  );
}
