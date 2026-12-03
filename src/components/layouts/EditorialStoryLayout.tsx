import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StoreDatabase, Product, ProductVariant } from '../../types';
import { ChevronDown, ChevronUp, ShoppingBag, Search, ArrowUpDown, X } from 'lucide-react';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../utils/lowBandwidthHelper';
import { sanitizeImageUrl } from '../../utils/image/imagePlaceholder';
import { getIndustryContentDefaults } from '../../data/industry-profiles/industryContentDefaults';
import { usePublicTranslation } from '../../utils/translations';
import { isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';
import { ShopProductCard } from './shared/ShopProductCard';
import { getConfiguredProductGridClass, isMobileTwoColumnGrid } from '../../utils/storefrontLayoutConfig';

interface EditorialStoryLayoutProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  selectedCategory: string;
  setSelectedCategory: (catId: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredProducts: Product[];
  setSelectedProduct: (product: Product) => void;
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  toggleWishlist: (id: string) => void;
  wishlist: string[];
  primaryColor: string;
}

export default function EditorialStoryLayout({
  db,
  renderLocal,
  selectedCategory,
  setSelectedCategory,
  searchQuery,
  setSearchQuery,
  filteredProducts,
  setSelectedProduct,
  addToCart,
  toggleWishlist,
  wishlist,
  primaryColor
}: EditorialStoryLayoutProps) {
  const [openAccordion, setOpenAccordion] = useState<number | null>(0);
  const [sortBy, setSortBy] = useState<'default' | 'priceAsc' | 'priceDesc' | 'rating'>('default');
  const [selectedVariants, setSelectedVariants] = useState<{ [productId: string]: ProductVariant }>({});
  const [onlyInStock, setOnlyInStock] = useState(false);

  const handleVariantSelect = (productId: string, variant: ProductVariant) => {
    setSelectedVariants((prev) => ({ ...prev, [productId]: variant }));
  };

  const getActiveVariant = (product: Product): ProductVariant | undefined => {
    if (!product.variants || product.variants.length === 0) return undefined;
    return selectedVariants[product.id] || product.variants[0];
  };

  const processedProducts = filteredProducts
    .filter((p) => !onlyInStock || p.stock > 0 || (p.variants && p.variants.some((v) => v.stock > 0)))
    .sort((a, b) => {
      const aVar = getActiveVariant(a);
      const bVar = getActiveVariant(b);
      const aPrice = aVar?.price !== undefined ? aVar.price : (a.discountPrice || a.price);
      const bPrice = bVar?.price !== undefined ? bVar.price : (b.discountPrice || b.price);

      if (sortBy === 'priceAsc') return aPrice - bPrice;
      if (sortBy === 'priceDesc') return bPrice - aPrice;
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      return 0;
    });

  const industryDefaults = getIndustryContentDefaults(db.config?.industry);
  const resolvedStoryHeroImg =
    sanitizeImageUrl(db.config?.heroBannerImage) ||
    sanitizeImageUrl(industryDefaults.heroBannerImage) ||
    '/images/placeholder-product.svg';
  const resolvedStoryAboutImg =
    sanitizeImageUrl(db.config?.aboutImageUrl) ||
    sanitizeImageUrl(db.config?.aboutImage) ||
    sanitizeImageUrl(industryDefaults.aboutImage) ||
    resolvedStoryHeroImg;
  const resolvedStoryPromoImg =
    sanitizeImageUrl(db.config?.homePromoBannerImg) ||
    sanitizeImageUrl(industryDefaults.homePromoBannerImg) ||
    resolvedStoryHeroImg;

  const brandBenefits = [
    {
      title: renderLocal(db.config?.aboutTitle) || renderLocal(industryDefaults.aboutTitle) || 'Authentic Quality & Direct Sourcing',
      subtitle: renderLocal(db.config?.aboutPageTag) || renderLocal(industryDefaults.aboutPageTag) || 'Craft Quality · Verified Origin',
      text: renderLocal(db.config?.aboutText) || renderLocal(industryDefaults.aboutText) || 'Curated direct-to-consumer goods sourced with verified quality assurance and transparent provenance.',
      image: resolvedStoryAboutImg
    },
    {
      title: renderLocal(db.config?.trustPillars?.[1]?.title) || 'Express Islandwide Fulfillment & Service',
      subtitle: renderLocal(db.config?.trustPillars?.[0]?.title) || 'Convenience · Reliability',
      text:
        renderLocal(db.config?.trustPillars?.[1]?.desc) ||
        renderLocal(db.config?.promoBannerText) ||
        renderLocal(industryDefaults.homePromoBannerSubtitle) ||
        renderLocal(industryDefaults.description) ||
        'Every order is carefully inspected, securely packaged, and dispatched via reliable islandwide couriers.',
      image: resolvedStoryPromoImg
    }
  ];

  const shoppingFaqs = [
    {
      q: 'Do you support Cash on Delivery (COD)?',
      a: 'Yes! We support secure Cash on Delivery nationwide. Simply add items to your shopping cart, enter your shipping details, select COD, and hand cash to the delivery agent.'
    },
    {
      q: 'How long does delivery take?',
      a: 'Orders are dispatched within 24 hours. Standard delivery takes 1-2 days for major urban centers, and 2-3 days nationwide.'
    },
    {
      q: 'What is your return policy?',
      a: 'We offer a 7-day hassle-free replacement or full refund policy for any defective or damaged packages.'
    }
  ];

  const toggleAccordion = (idx: number) => {
    setOpenAccordion(openAccordion === idx ? null : idx);
  };

  const isLowBandwidth = getIsLowBandwidthMode();
  const { t } = usePublicTranslation(undefined, renderLocal);
  const shopSections = db.config.pageSections?.shop;
  const showHero = shopSections?.hero !== false;
  const showFilters = shopSections?.filters !== false;
  const showProducts = shopSections?.products !== false;
  const showPrices = isProductPricesVisible(db.config);
  const shopGridClass = getConfiguredProductGridClass(db.config, 'shop', processedProducts.length, {
    defaultMaxDesktop: 3,
    defaultMaxTablet: 2
  });
  const isShopMobileTwoCol = isMobileTwoColumnGrid(db.config, 'shop', processedProducts.length);

  return (
    <div className="space-y-10 pb-16 font-sans text-[#2D1A0E] dark:text-[#FAF3EA] bg-[#FDFBF7] dark:bg-[#15100D] transition-colors">
      {/* Compact Editorial Shop Banner */}
      {showHero && (
        <div className="relative min-h-[260px] sm:min-h-[320px] bg-[#2D1A0E] text-white flex items-center justify-center overflow-hidden py-12 px-4 border-b border-[#35271E]">
          <div className="absolute inset-0 opacity-35 mix-blend-overlay">
            <img
              src={getOptimizedImageUrl(resolvedStoryHeroImg, renderLocal(db.config.title) || 'Editorial background', isLowBandwidth, 1600)}
              srcSet={getOptimizedSrcSet(resolvedStoryHeroImg, renderLocal(db.config.title) || 'Editorial background', isLowBandwidth, [640, 1024, 1600])}
              sizes="100vw"
              alt={renderLocal(db.config.title) || 'Editorial catalog backdrop'}
              className="w-full h-full object-cover"
              loading="eager"
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              onError={handleImageFallbackError}
            />
          </div>
          <div className="max-w-3xl relative z-10 text-center space-y-4">
            <span className="text-[11px] tracking-[0.2em] uppercase text-amber-300 font-semibold inline-block">
              {renderLocal(db.config.heroBadge) || renderLocal(industryDefaults.heroBadge) || 'Curated Heritage Catalog'}
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight font-serif text-white leading-tight text-balance">
              {renderLocal(db.config.title) || 'Curated Artisanal & Heritage Goods'}
            </h1>
            <p className="text-xs sm:text-base text-amber-100/85 font-serif italic max-w-xl mx-auto leading-relaxed">
              {renderLocal(db.config.heroSlogan || db.config.description) ||
                'Celebrating authentic craftsmanship, certified sourcing, and time-honored quality.'}
            </p>
            <div className="flex items-center justify-center pt-1">
              <a
                href="#story-catalog"
                className="min-h-[44px] inline-flex items-center justify-center bg-[#B45309] hover:bg-[#92400E] text-white text-xs sm:text-sm font-semibold px-6 py-2.5 rounded-xl transition-all shadow-sm"
                style={{ backgroundColor: primaryColor || '#b45309' }}
              >
                {t('browse_catalog') || 'Browse Collection'}
              </a>
            </div>
          </div>
        </div>
      )}

      <div id="story-catalog" className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8 pt-2">
        {/* Category & Search Toolbar */}
        {showFilters && (
          <div className="bg-white dark:bg-[#1F1813] p-4 rounded-3xl border border-[#EAE0D2] dark:border-[#35271E] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-left">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none w-full lg:w-auto pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`shrink-0 min-h-[42px] text-xs font-semibold px-4 py-2 rounded-xl transition-all cursor-pointer tabular-nums whitespace-nowrap ${
                  selectedCategory === 'all'
                    ? 'bg-[#B45309] text-white shadow-xs'
                    : 'bg-[#F5EDE1] dark:bg-[#15100D] text-[#78350F] dark:text-amber-200 hover:bg-[#EAE0D2] dark:hover:bg-[#2A2019]'
                }`}
                style={{ backgroundColor: selectedCategory === 'all' ? (primaryColor || '#b45309') : undefined }}
              >
                {t('all_items')} ({db.products.length})
              </button>
              {db.categories.map((cat) => {
                const isActive = selectedCategory === cat.id;
                const count = db.products.filter((p) => p.categoryId === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 min-h-[42px] text-xs font-semibold px-4 py-2 rounded-xl transition-all cursor-pointer tabular-nums whitespace-nowrap ${
                      isActive
                        ? 'bg-[#B45309] text-white shadow-xs'
                        : 'bg-[#F5EDE1] dark:bg-[#15100D] text-[#78350F] dark:text-amber-200 hover:bg-[#EAE0D2] dark:hover:bg-[#2A2019]'
                    }`}
                    style={{ backgroundColor: isActive ? (primaryColor || '#b45309') : undefined }}
                  >
                    {renderLocal(cat.name)} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-between lg:justify-end">
              <div className="relative flex-1 sm:w-56 min-w-[170px]">
                <Search className="w-3.5 h-3.5 text-[#92400E] dark:text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={t('search_products_placeholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[40px] bg-[#FDFBF7] dark:bg-[#15100D] border border-[#EAE0D2] dark:border-[#35271E] rounded-xl pl-9 pr-8 py-1.5 text-xs text-[#2D1A0E] dark:text-[#FAF3EA] focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t('clear_search')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#92400E] dark:text-amber-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <label className="flex items-center gap-1.5 text-xs text-[#6B4C35] dark:text-[#D6B89C] font-medium cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-[#EAE0D2] dark:border-[#35271E] text-[#B45309] focus:ring-amber-500"
                />
                <span>{t('in_stock_only')}</span>
              </label>

              <div className="flex items-center gap-1.5 text-xs text-[#2D1A0E] dark:text-amber-100 bg-[#FDFBF7] dark:bg-[#15100D] px-3 min-h-[40px] rounded-xl border border-[#EAE0D2] dark:border-[#35271E] shrink-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#92400E] dark:text-amber-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent font-semibold text-[#2D1A0E] dark:text-amber-100 outline-none cursor-pointer text-xs"
                >
                  <option value="default" className="bg-white dark:bg-[#1F1813]">{t('sort_featured')}</option>
                  {showPrices && <option value="priceAsc" className="bg-white dark:bg-[#1F1813]">{t('sort_price_asc')}</option>}
                  {showPrices && <option value="priceDesc" className="bg-white dark:bg-[#1F1813]">{t('sort_price_desc')}</option>}
                  <option value="rating" className="bg-white dark:bg-[#1F1813]">{t('sort_rating')}</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Responsive 1 / 2 / 3 Column Editorial Product Grid */}
        {showProducts && (
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCategory}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {processedProducts.length === 0 ? (
                <div className="bg-white dark:bg-[#1F1813] border border-[#EAE0D2] dark:border-[#35271E] rounded-3xl p-12 text-center text-[#6B4C35] space-y-3">
                  <ShoppingBag className="w-12 h-12 text-amber-200 dark:text-amber-800 mx-auto" />
                  <h4 className="text-sm font-bold text-[#2D1A0E] dark:text-amber-50 font-serif">{t('no_matching_items')}</h4>
                  <p className="text-xs text-[#6B4C35] dark:text-[#D6B89C] max-w-sm mx-auto">{t('try_reset_search')}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                      setOnlyInStock(false);
                    }}
                    className="min-h-[42px] bg-[#B45309] text-white text-xs font-semibold px-5 py-2.5 rounded-xl hover:bg-[#92400E] transition cursor-pointer"
                    style={{ backgroundColor: primaryColor || '#b45309' }}
                  >
                    {t('reset_all_filters')}
                  </button>
                </div>
              ) : (
                <div className={`grid ${shopGridClass} ${isShopMobileTwoCol ? 'gap-2.5' : 'gap-5'} sm:gap-6`}>
                  {processedProducts.map((p) => (
                    <ShopProductCard
                      key={p.id}
                      archetype="SPICE"
                      product={p}
                      db={db}
                      renderLocal={renderLocal}
                      activeVariant={getActiveVariant(p)}
                      selectedVariants={selectedVariants}
                      onVariantSelect={handleVariantSelect}
                      isWishlist={wishlist.includes(p.id)}
                      onToggleWishlist={toggleWishlist}
                      onSelectProduct={setSelectedProduct}
                      onAddToCart={addToCart}
                      primaryColor={primaryColor}
                      compactMobile={isShopMobileTwoCol}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {/* Brand Story Chapters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          {brandBenefits.map((chap, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#1F1813] rounded-3xl p-6 border border-[#EAE0D2] dark:border-[#35271E] shadow-xs space-y-4 flex flex-col justify-between text-left"
            >
              <div className="space-y-2">
                <span className="text-[11px] font-semibold tracking-wider text-[#92400E] dark:text-amber-400 uppercase">{chap.subtitle}</span>
                <h3 className="text-lg font-bold text-[#2D1A0E] dark:text-amber-50 font-serif">{chap.title}</h3>
                <p className="text-xs text-[#6B4C35] dark:text-[#D6B89C] leading-relaxed">{chap.text}</p>
              </div>
              <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-[#F5EDE1] dark:bg-[#15100D]">
                <img
                  src={getOptimizedImageUrl(chap.image, chap.title, isLowBandwidth, 800)}
                  srcSet={getOptimizedSrcSet(chap.image, chap.title, isLowBandwidth, [400, 800, 1200])}
                  sizes="(max-width: 768px) 100vw, 50vw"
                  alt={chap.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Buyer Protection FAQ */}
        <div className="bg-white dark:bg-[#1F1813] rounded-3xl p-6 sm:p-8 border border-[#EAE0D2] dark:border-[#35271E] shadow-xs space-y-6 text-left">
          <div className="text-center max-w-xl mx-auto space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#92400E] dark:text-amber-400">Transparency & Support</span>
            <h3 className="text-xl font-bold font-serif text-[#2D1A0E] dark:text-amber-50">Buyer Protection & Logistics FAQ</h3>
          </div>

          <div className="space-y-3 max-w-2xl mx-auto">
            {shoppingFaqs.map((faq, idx) => {
              const isOpen = openAccordion === idx;
              return (
                <div key={idx} className="border border-[#EAE0D2] dark:border-[#35271E] rounded-2xl overflow-hidden transition-all">
                  <button
                    type="button"
                    onClick={() => toggleAccordion(idx)}
                    className="w-full min-h-[44px] flex items-center justify-between p-4 bg-[#FDFBF7] dark:bg-[#15100D] text-left font-bold text-xs text-[#2D1A0E] dark:text-amber-100 hover:bg-[#F5EDE1] dark:hover:bg-[#2A2019] cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#92400E] dark:text-amber-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#92400E] dark:text-amber-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="p-4 text-xs text-[#6B4C35] dark:text-[#D6B89C] leading-relaxed bg-white dark:bg-[#1F1813] border-t border-[#EAE0D2] dark:border-[#35271E]">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
