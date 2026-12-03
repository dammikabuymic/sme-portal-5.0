import React, { useState } from 'react';
import { Heart, Eye, Star } from 'lucide-react';
import { Product, StoreDatabase } from '../../../types';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode } from '../../../utils/lowBandwidthHelper';
import { ProductImage } from '../../common/ProductImage';
import { usePublicTranslation } from '../../../utils/translations';
import { normalizeProductBadgeText } from '../../../utils/productBadgeHelper';
import { resolveProductImage } from '../../../utils/image/imagePlaceholder';
import { isProductPricesVisible } from '../../../utils/industry/storefrontModeHelper';
import { buildProductInquiryWhatsAppUrl, isWhatsAppInquiriesEnabled } from '../../../utils/whatsappDeepLink';
import { ProductCardActionBar } from './ProductCardActionBar';

interface StorefrontProductCardProps {
  product: Product;
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  setSelectedProduct: (product: Product) => void;
  toggleWishlist: (id: string) => void;
  wishlist: string[];
  addToCart: (product: Product) => void;
  layout?: string;
  primaryColor?: string;
  className?: string;
  compactMobile?: boolean;
}

function StorefrontProductCardComponent({
  product,
  db,
  renderLocal,
  setSelectedProduct,
  toggleWishlist,
  wishlist,
  addToCart,
  layout = 'emerald',
  primaryColor = '#047857',
  className = '',
  compactMobile = false
}: StorefrontProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);
  const { t } = usePublicTranslation(undefined, renderLocal);

  const showPrices = isProductPricesVisible(db?.config);
  const isWish = wishlist.includes(product.id);
  const isLowBandwidth = getIsLowBandwidthMode();
  const activePrice = product.discountPrice || product.price;
  const originalPrice = product.discountPrice ? product.price : null;
  const discountPercent = originalPrice ? Math.round(((originalPrice - activePrice) / originalPrice) * 100) : null;
  const isLowStock = typeof product.stock === 'number' && product.stock > 0 && product.stock <= 5;
  const isOutOfStock = typeof product.stock === 'number' && product.stock <= 0;

  const rawImg = resolveProductImage(product, db);
  const optimizedImg = getOptimizedImageUrl(rawImg, renderLocal(product.name), isLowBandwidth, 450);
  const categoryName = db.categories?.find((c) => c.id === product.categoryId)?.name
    ? renderLocal(db.categories.find((c) => c.id === product.categoryId)?.name)
    : (renderLocal(db.config.title) || 'General');
  const waInquiryUrl = buildProductInquiryWhatsAppUrl({
    config: db.config,
    product,
    categoryName,
    renderLocal
  });

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (showPrices && isOutOfStock) return;
    addToCart(product);
    if (showPrices) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 2000);
    }
  };

  const norm = (layout || '').toLowerCase();
  const isMinimalist = norm === 'minimalist' || norm === '2';
  const isVintage = norm === 'vintage' || norm === '10';

  let cardClasses = 'bg-white dark:bg-[#141A18] text-slate-900 dark:text-slate-100 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col overflow-hidden group';
  if (isMinimalist) {
    cardClasses = 'bg-white dark:bg-[#141416] text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-900 dark:hover:border-zinc-400 rounded-none transition-all duration-300 flex flex-col overflow-hidden group';
  } else if (isVintage) {
    cardClasses = 'bg-white dark:bg-[#211A14] text-stone-900 dark:text-amber-50 border border-[#D4C7B0] dark:border-[#33281F] rounded-none hover:border-[#78350F] dark:hover:border-amber-500 transition-all duration-300 flex flex-col overflow-hidden group';
  }

  return (
    <div className={`${cardClasses} ${className}`.trim()}>
      {/* Image & Badges Container */}
      <div
        className="relative aspect-square bg-slate-100 dark:bg-slate-900 overflow-hidden cursor-pointer"
        onClick={() => setSelectedProduct(product)}
      >
        <ProductImage
          src={optimizedImg}
          srcSet={getOptimizedSrcSet(rawImg, renderLocal(product.name), isLowBandwidth, [240, 450, 600])}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          alt={renderLocal(product.name)}
          aspectRatio="square"
          fit="cover"
          className="group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          decoding="async"
        />

        {/* Single Clean Top Tag */}
        {(showPrices && discountPercent) ? (
          <span className={`absolute top-2.5 left-2.5 z-10 bg-rose-600 text-white text-[10px] font-semibold px-2 py-0.5 ${isMinimalist || isVintage ? 'rounded-none' : 'rounded-md'} shadow-xs tabular-nums`}>
            -{discountPercent}%
          </span>
        ) : normalizeProductBadgeText(product.badges) ? (
          <span className={`absolute top-2.5 left-2.5 z-10 bg-slate-900/85 backdrop-blur-xs text-white text-[10px] font-semibold px-2 py-0.5 ${isMinimalist || isVintage ? 'rounded-none' : 'rounded-md'} shadow-xs`}>
            {normalizeProductBadgeText(product.badges)}
          </span>
        ) : isLowStock ? (
          <span className={`absolute top-2.5 left-2.5 z-10 bg-amber-500 text-slate-950 text-[10px] font-semibold px-2 py-0.5 ${isMinimalist || isVintage ? 'rounded-none' : 'rounded-md'} shadow-xs tabular-nums`}>
            {product.stock} left
          </span>
        ) : null}

        {/* Wishlist Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`absolute top-2 right-2 p-2 ${isMinimalist || isVintage ? 'rounded-none' : 'rounded-full'} backdrop-blur-md transition cursor-pointer z-10 ${
            isWish
              ? 'bg-rose-50 text-rose-600 shadow-md scale-110'
              : 'bg-white/85 text-slate-600 hover:bg-white hover:text-rose-600 shadow-sm'
          }`}
          aria-label={isWish ? t('remove_from_wishlist_label') : t('add_to_wishlist_label')}
        >
          <Heart className={`w-4 h-4 ${isWish ? 'fill-rose-600' : ''}`} />
        </button>

        {/* Quick View Overlay Button */}
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center p-4">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedProduct(product);
            }}
            className={`bg-white/95 hover:bg-white text-slate-950 px-4 py-2 ${isMinimalist || isVintage ? 'rounded-none' : 'rounded-xl'} text-xs font-bold uppercase tracking-wider shadow-lg flex items-center gap-1.5 transform translate-y-2 group-hover:translate-y-0 transition-all cursor-pointer`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{t('quick_view')}</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className={`${compactMobile ? 'p-2.5' : 'p-3.5'} sm:p-4 flex-1 flex flex-col justify-between gap-2 sm:gap-3`}>
        <div className="space-y-1 sm:space-y-1.5">
          {/* Unboxed Metadata: Category & Rating */}
          <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] opacity-65">
            <span className="font-medium tracking-wide uppercase truncate">
              {categoryName}
            </span>
            <span className="inline-flex items-center gap-1 shrink-0 tabular-nums font-medium">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span>{product.rating || '4.9'}</span>
            </span>
          </div>

          {/* Aligned 2-Line Title */}
          <h4
            onClick={() => setSelectedProduct(product)}
            className={`font-semibold text-[13px] sm:text-[14px] leading-snug line-clamp-2 min-h-[2.3rem] sm:min-h-[2.45rem] cursor-pointer hover:opacity-75 transition-opacity ${
              isMinimalist || isVintage ? 'font-serif' : ''
            }`}
          >
            {renderLocal(product.name)}
          </h4>

          {/* Quiet Spec Line */}
          {product.attributes && (
            <p className="hidden sm:block text-[11px] opacity-65 truncate">
              {renderLocal(product.attributes).split('|')[0]?.trim()}
            </p>
          )}
        </div>

        {/* Aligned Price Baseline & 50/50 Split CTA Bar */}
        <div className="space-y-2 sm:space-y-3 pt-2 sm:pt-2.5 border-t border-black/8 dark:border-white/10 mt-auto">
          {showPrices ? (
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2 tabular-nums whitespace-nowrap">
                <span className="font-bold text-[15px] tracking-tight text-slate-950 dark:text-white">
                  Rs. {activePrice.toLocaleString()}
                </span>
                {originalPrice && (
                  <span className="text-xs opacity-45 line-through">
                    Rs. {originalPrice.toLocaleString()}
                  </span>
                )}
              </div>
              {isLowStock && (
                <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap tabular-nums">
                  {product.stock} in stock
                </span>
              )}
            </div>
          ) : (
            <p className="text-[11px] font-medium opacity-75">
              Tailored pricing upon inquiry
            </p>
          )}

          <ProductCardActionBar
            onAddToCart={handleQuickAdd}
            waInquiryUrl={waInquiryUrl}
            productName={renderLocal(product.name)}
            showPrices={showPrices}
            isOutOfStock={isOutOfStock}
            justAdded={justAdded}
            showWhatsApp={isWhatsAppInquiriesEnabled(db?.config)}
            primaryLabel={t('quick_add')}
            whatsappLabel={t('whatsapp_short')}
            fullWhatsappLabel={t('inquire_whatsapp')}
            outOfStockLabel={t('out_of_stock')}
            addedLabel={t('added_short')}
            quoteLabel={t('get_quote_short')}
            layout={layout}
            primaryColor={primaryColor}
            compactMobile={compactMobile}
          />
        </div>
      </div>
    </div>
  );
}

export const StorefrontProductCard = React.memo(StorefrontProductCardComponent);
export default StorefrontProductCard;
