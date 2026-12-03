import React from 'react';
import { Eye, Heart, MessageSquare, ShoppingCart, Star } from 'lucide-react';
import { Product, ProductVariant, StoreDatabase } from '../../../types';
import { getTemplateButtonClass } from '../../../utils/templateButtonStyles';
import {
  getIsLowBandwidthMode,
  getOptimizedImageUrl,
  getOptimizedSrcSet,
  handleImageFallbackError
} from '../../../utils/lowBandwidthHelper';
import { resolveProductImage } from '../../../utils/image/imagePlaceholder';
import { usePublicTranslation } from '../../../utils/translations';
import { isProductPricesVisible } from '../../../utils/industry/storefrontModeHelper';
import { buildProductInquiryWhatsAppUrl, isWhatsAppInquiriesEnabled } from '../../../utils/whatsappDeepLink';
import { normalizeProductBadgeText } from '../../../utils/productBadgeHelper';
import { ARCHETYPE_THEMES } from './shopProductCardThemes';

export type ShopCardArchetype =
  | 'MINIMALIST'
  | 'SAGE'
  | 'SPICE'
  | 'GOLD'
  | 'NORDIC'
  | 'AMBER'
  | 'ROYAL'
  | 'OCEAN'
  | 'VINTAGE';

interface ShopProductCardProps {
  archetype: ShopCardArchetype;
  product: Product;
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  activeVariant?: ProductVariant;
  selectedVariants: { [productId: string]: ProductVariant };
  onVariantSelect: (productId: string, variant: ProductVariant) => void;
  isWishlist: boolean;
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (p: Product) => void;
  onAddToCart: (p: Product, qty?: number, v?: ProductVariant) => void;
  primaryColor?: string;
  storeTitle?: string;
  storeInitials?: string;
  compactMobile?: boolean;
}

export const ShopProductCard: React.FC<ShopProductCardProps> = ({
  archetype,
  product: p,
  db,
  renderLocal,
  activeVariant,
  selectedVariants,
  onVariantSelect,
  isWishlist,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
  primaryColor,
  storeTitle,
  storeInitials,
  compactMobile = false
}) => {
  const theme = ARCHETYPE_THEMES[archetype];
  const isLowBandwidth = getIsLowBandwidthMode();
  const { t } = usePublicTranslation(undefined, renderLocal);
  const showPrices = isProductPricesVisible(db.config);
  const showWhatsApp = isWhatsAppInquiriesEnabled(db.config);

  const activePrice = activeVariant?.price !== undefined ? activeVariant.price : (p.discountPrice || p.price);
  const originalPrice = activeVariant?.originalPrice || (p.discountPrice ? p.price : undefined);
  const discountPercent =
    showPrices && originalPrice && originalPrice > activePrice
      ? Math.round(((originalPrice - activePrice) / originalPrice) * 100)
      : 0;

  const activeStock = activeVariant ? activeVariant.stock : p.stock;
  const isOutOfStock = showPrices && activeStock === 0;
  const prodTitle = renderLocal(p.name);
  const categoryName = renderLocal(db.categories.find((c) => c.id === p.categoryId)?.name || '');
  const rawImg = resolveProductImage(p, db);
  const badgeText = normalizeProductBadgeText(p.badges);

  const waInquiryUrl = buildProductInquiryWhatsAppUrl({
    config: db.config,
    product: p,
    categoryName,
    variant: activeVariant,
    renderLocal
  });

  const primaryLabel = !showPrices
    ? 'Inquire / Get Qualified'
    : isOutOfStock
    ? t('out_of_stock')
    : t('add_to_cart');

  const isPaddedOutside = archetype === 'SAGE' || archetype === 'SPICE';

  return (
    <article className={theme.card}>
      {/* Optional Social Card Header for SAGE archetype */}
      {archetype === 'SAGE' && storeTitle && (
        <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center shrink-0">
              {storeInitials || 'SC'}
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">{storeTitle}</h4>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block truncate">
                {t('verified_storefront')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleWishlist(p.id)}
            aria-label={isWishlist ? t('remove_from_wishlist_label') : t('add_to_wishlist_label')}
            className={`w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition cursor-pointer shrink-0 ${
              isWishlist ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'
            }`}
          >
            <Heart className="w-4 h-4" fill={isWishlist ? 'currentColor' : 'none'} />
          </button>
        </div>
      )}

      {/* Media Container */}
      <div className={theme.mediaBox} onClick={() => onSelectProduct(p)}>
        <img
          src={getOptimizedImageUrl(rawImg, prodTitle, isLowBandwidth, 480)}
          srcSet={getOptimizedSrcSet(rawImg, prodTitle, isLowBandwidth, [240, 480, 640])}
          sizes={theme.aspect}
          alt={prodTitle}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageFallbackError}
        />

        {/* Single Clean Tag Max */}
        {discountPercent > 0 ? (
          <span
            className={`absolute top-2.5 left-2.5 z-10 text-[10px] font-bold px-2.5 py-0.5 shadow-xs tabular-nums ${theme.discountBadge}`}
          >
            -{discountPercent}%
          </span>
        ) : badgeText ? (
          <span
            className={`absolute top-2.5 left-2.5 z-10 text-[10px] font-semibold px-2.5 py-0.5 shadow-xs ${
              theme.isDarkTerminal
                ? 'bg-stone-950/90 text-amber-300 border border-amber-500/40 rounded'
                : 'bg-slate-900/85 text-white backdrop-blur-xs rounded-md'
            }`}
          >
            {badgeText}
          </span>
        ) : null}

        {/* Top-Right Wishlist & Quick View (for non-SAGE cards) */}
        {archetype !== 'SAGE' && (
          <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(p.id);
              }}
              aria-label={isWishlist ? t('remove_from_wishlist_label') : t('add_to_wishlist_label')}
              className={`w-8 h-8 shadow-md flex items-center justify-center transition-transform hover:scale-105 cursor-pointer ${
                theme.wishlistBtn
              } ${isWishlist ? '!text-rose-500' : 'hover:text-rose-500'}`}
            >
              <Heart className="w-4 h-4" fill={isWishlist ? 'currentColor' : 'none'} />
            </button>
          </div>
        )}

        {/* Quick View Pill on Hover */}
        <div className="absolute inset-0 bg-slate-950/25 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hidden sm:flex items-center justify-center pointer-events-none">
          <span
            className={`bg-white/95 text-slate-900 px-3.5 py-1.5 text-xs font-semibold shadow-lg inline-flex items-center gap-1.5 ${
              theme.isSharp ? 'rounded-none' : 'rounded-xl'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{t('quick_view')}</span>
          </span>
        </div>

        {/* Out of Stock Overlay */}
        {activeStock === 0 && (
          <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center">
            <span
              className={`bg-slate-950 text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 border border-white/25 ${
                theme.isSharp ? 'rounded-none' : 'rounded-md'
              }`}
            >
              {t('out_of_stock')}
            </span>
          </div>
        )}
      </div>

      {/* Content Block */}
      <div className={`${isPaddedOutside ? (compactMobile ? 'p-2.5 sm:p-4' : 'p-4') : (compactMobile ? 'pt-2.5 sm:pt-3.5' : 'pt-3.5')} flex-1 flex flex-col justify-between ${compactMobile ? 'gap-2 sm:gap-3' : 'gap-3'} min-w-0`}>
        <div className="space-y-1.5 min-w-0">
          {/* Unboxed Metadata: Category & Rating */}
          <div className={`flex items-center justify-between gap-1.5 sm:gap-2 ${compactMobile ? 'text-[10px] sm:text-[11px]' : 'text-[11px]'} font-semibold uppercase tracking-wider ${theme.categoryText}`}>
            <span className="truncate">{categoryName || t('all_items')}</span>
            {p.rating && (
              <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span className={theme.isDarkTerminal ? 'text-amber-300' : 'text-slate-700 dark:text-slate-300'}>
                  {p.rating}
                </span>
              </span>
            )}
          </div>

          {/* Aligned 2-Line Title */}
          <h4
            onClick={() => onSelectProduct(p)}
            className={`${compactMobile ? 'text-xs sm:text-sm min-h-[2.1rem] sm:min-h-[2.45rem]' : 'text-sm min-h-[2.45rem]'} font-bold leading-snug line-clamp-2 cursor-pointer transition-colors ${theme.titleText}`}
          >
            {prodTitle}
          </h4>

          {/* Description */}
          <p className={`${compactMobile ? 'hidden sm:block' : ''} text-xs line-clamp-2 leading-relaxed ${theme.descText}`}>
            {renderLocal(p.description)}
          </p>

          {/* Variant Selector Chips */}
          {p.variants && p.variants.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {p.variants.map((v, idx) => {
                const isSelected = activeVariant?.id === v.id || (!selectedVariants[p.id] && idx === 0);
                return (
                  <button
                    key={v.id || idx}
                    type="button"
                    onClick={() => onVariantSelect(p.id, v)}
                    style={isSelected && primaryColor && !theme.isDarkTerminal && archetype !== 'MINIMALIST' && archetype !== 'GOLD' ? { backgroundColor: primaryColor, borderColor: primaryColor } : undefined}
                    className={`min-h-[28px] max-w-full px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer truncate ${
                      isSelected ? theme.variantActive : theme.variantIdle
                    }`}
                  >
                    {v.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer: Price & Full-Text Overflow-Proof Actions */}
        <div className={`${compactMobile ? 'pt-2 sm:pt-3 space-y-2 sm:space-y-2.5' : 'pt-3 space-y-2.5'} border-t ${theme.divider} mt-auto min-w-0`}>
          {showPrices ? (
            <div className="flex flex-wrap items-baseline justify-between gap-1.5 sm:gap-2 tabular-nums">
              <span className={`${compactMobile ? 'hidden sm:inline' : ''} text-[10px] font-bold uppercase tracking-wider ${theme.priceLabel}`}>
                {t('price_label')}
              </span>
              <div className="flex items-baseline gap-1.5 sm:gap-2">
                <span className={`${compactMobile ? 'text-sm sm:text-base' : 'text-base'} font-black ${theme.priceValue}`}>
                  Rs. {activePrice.toLocaleString()}
                </span>
                {originalPrice && originalPrice > activePrice && (
                  <span className={`${compactMobile ? 'text-[10px] sm:text-xs' : 'text-xs'} line-through ${theme.strikePrice}`}>
                    Rs. {originalPrice.toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className={`${compactMobile ? 'text-[11px] sm:text-xs' : 'text-xs'} font-semibold ${theme.qualText}`}>
              Inquiry / Qualification Required
            </div>
          )}

          <div className={`flex flex-col ${compactMobile ? 'gap-1.5 sm:gap-2' : 'gap-2'} w-full min-w-0`}>
            <button
              type="button"
              onClick={() => onAddToCart(p, 1, activeVariant)}
              disabled={isOutOfStock}
              title={primaryLabel}
              aria-label={`${primaryLabel} — ${prodTitle}`}
              className={`${getTemplateButtonClass(archetype, 'product')} ${compactMobile ? '!px-2 sm:!px-4 !text-[11px] sm:!text-xs !min-h-[36px] sm:!min-h-[42px]' : ''}`}
            >
              <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="break-words truncate">{primaryLabel}</span>
            </button>

            {showWhatsApp && (
              <a
                href={waInquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title={t('inquire_whatsapp')}
                aria-label={`${t('inquire_whatsapp')} — ${prodTitle}`}
                className={`w-full min-w-0 max-w-full ${compactMobile ? 'min-h-[34px] sm:min-h-[40px] px-2 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs' : 'min-h-[40px] px-3.5 py-2 text-xs'} font-semibold leading-snug text-center transition flex items-center justify-center gap-1.5 sm:gap-2 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${theme.waButton}`}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{compactMobile ? t('whatsapp_short') : t('inquire_whatsapp')}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

export default ShopProductCard;
