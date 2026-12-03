import React from 'react';
import { Product, ProductVariant, StoreDatabase } from '../../../types';
import { Heart, Eye, Star, Minus, Plus, ShoppingCart, MessageSquare } from 'lucide-react';
import { getTemplateButtonClass } from '../../../utils/templateButtonStyles';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode, handleImageFallbackError } from '../../../utils/lowBandwidthHelper';
import { resolveProductImage } from '../../../utils/image/imagePlaceholder';
import { usePublicTranslation } from '../../../utils/translations';
import { isProductPricesVisible } from '../../../utils/industry/storefrontModeHelper';
import { buildProductInquiryWhatsAppUrl, isWhatsAppInquiriesEnabled } from '../../../utils/whatsappDeepLink';

import { normalizeProductBadgeText } from '../../../utils/productBadgeHelper';

interface GroceryProductCardProps {
  product: Product;
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  activeVariant?: ProductVariant;
  selectedVariants: { [productId: string]: ProductVariant };
  onVariantSelect: (productId: string, variant: ProductVariant) => void;
  qty: number;
  onQtyChange: (productId: string, delta: number) => void;
  isWishlist: boolean;
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (p: Product) => void;
  onAddToCart: (product: Product, qty: number, variant?: ProductVariant) => void;
  compactMobile?: boolean;
}

export const GroceryProductCard: React.FC<GroceryProductCardProps> = ({
  product: p,
  db,
  renderLocal,
  activeVariant,
  selectedVariants,
  onVariantSelect,
  qty,
  onQtyChange,
  isWishlist,
  onToggleWishlist,
  onSelectProduct,
  onAddToCart,
  compactMobile = false,
}) => {
  const activePrice = activeVariant?.price !== undefined ? activeVariant.price : (p.discountPrice || p.price);
  const originalPrice = activeVariant?.originalPrice || (p.discountPrice ? p.price : undefined);
  const discountPercent = originalPrice && originalPrice > activePrice 
    ? Math.round(((originalPrice - activePrice) / originalPrice) * 100) 
    : 0;

  const showPrices = isProductPricesVisible(db?.config);
  const isLowBandwidth = getIsLowBandwidthMode();
  const { t } = usePublicTranslation(undefined, renderLocal);
  const rawImg = resolveProductImage(p, db);
  const prodTitle = renderLocal(p.name);
  const categoryName = renderLocal(db.categories.find(c => c.id === p.categoryId)?.name || '');
  const imgSrc = getOptimizedImageUrl(rawImg, prodTitle, isLowBandwidth, 450);
  const imgSrcSet = getOptimizedSrcSet(rawImg, prodTitle, isLowBandwidth, [240, 450, 600]);
  const badgeText = normalizeProductBadgeText(p.badges);
  const activeStock = activeVariant ? activeVariant.stock : p.stock;
  const waInquiryUrl = buildProductInquiryWhatsAppUrl({
    config: db.config,
    product: p,
    categoryName,
    variant: activeVariant,
    quantity: qty,
    renderLocal
  });
  const primaryLabel = !showPrices
    ? 'Inquire / Get Qualified'
    : activeStock === 0
    ? t('out_of_stock')
    : qty > 1
    ? t('add_qty_to_cart', { qty })
    : t('add_to_cart');

  return (
    <article
      className={`bg-white dark:bg-[#131D1B] text-slate-900 dark:text-slate-100 rounded-2xl border border-slate-200/80 dark:border-[#1E2D29] hover:border-emerald-500 dark:hover:border-emerald-500/60 hover:shadow-lg transition-all duration-300 flex flex-col h-full ${compactMobile ? 'p-2.5 sm:p-4 space-y-2 sm:space-y-3' : 'p-4 space-y-3'} relative group text-left min-w-0`}
    >
      {/* Image Container */}
      <div 
        className="aspect-square bg-slate-50 dark:bg-[#0B1110] rounded-xl overflow-hidden relative cursor-pointer"
        onClick={() => onSelectProduct(p)}
      >
        <img
          src={imgSrc}
          srcSet={imgSrcSet}
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
          alt={prodTitle}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageFallbackError}
        />

        {/* Single Clean Tag Max */}
        {showPrices && discountPercent > 0 ? (
          <span className="absolute top-2.5 left-2.5 z-10 bg-rose-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-md shadow-xs tabular-nums pointer-events-none">
            -{discountPercent}%
          </span>
        ) : badgeText ? (
          <span className="absolute top-2.5 left-2.5 z-10 bg-slate-900/85 backdrop-blur-xs text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-md pointer-events-none">
            {badgeText}
          </span>
        ) : null}

        {/* Top Right Action Buttons (Wishlist + QuickView) */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(p.id);
            }}
            aria-label={isWishlist ? t('remove_from_wishlist_label') : t('add_to_wishlist_label')}
            className={`w-8 h-8 rounded-full bg-white/95 dark:bg-slate-800/95 backdrop-blur-xs shadow-md flex items-center justify-center transition-transform hover:scale-105 cursor-pointer ${
              isWishlist ? 'text-rose-500' : 'text-slate-600 dark:text-slate-300 hover:text-rose-500'
            }`}
            title={t('wishlist')}
          >
            <Heart className="w-4 h-4" fill={isWishlist ? 'currentColor' : 'none'} />
          </button>
          
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectProduct(p);
            }}
            aria-label={`${t('quick_view')} — ${prodTitle}`}
            className="w-8 h-8 rounded-full bg-white/95 dark:bg-slate-800/95 backdrop-blur-xs shadow-md text-slate-600 dark:text-slate-300 hover:text-emerald-700 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex cursor-pointer"
            title={t('quick_view')}
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        {/* Out of Stock Overlay */}
        {activeStock === 0 && (
          <div className="absolute inset-0 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center">
            <span className="bg-slate-900 text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-md border border-slate-700">
              {t('sold_out')}
            </span>
          </div>
        )}
      </div>

      {/* Content Block */}
      <div className="space-y-2 flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider">
          <span className="truncate">
            {categoryName || t('all_items')}
          </span>
          {p.rating && (
            <span className="inline-flex items-center gap-1 text-amber-500 shrink-0 tabular-nums">
              <Star className="w-3 h-3 fill-amber-400" />
              <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">{p.rating}</span>
            </span>
          )}
        </div>

        <h4 
          className={`${compactMobile ? 'text-xs sm:text-sm min-h-[2.1rem] sm:min-h-[2.45rem]' : 'text-sm min-h-[2.45rem]'} font-bold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug hover:text-emerald-700 dark:hover:text-emerald-400 cursor-pointer transition-colors`}
          onClick={() => onSelectProduct(p)}
        >
          {prodTitle}
        </h4>

        <p className={`${compactMobile ? 'hidden sm:block' : ''} text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed`}>
          {renderLocal(p.description)}
        </p>

        {/* Variant Selection Swatches */}
        {p.variants && p.variants.length > 0 && (
          <div className="pt-1">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1.5">{t('option_label')}</span>
            <div className="flex flex-wrap gap-1.5">
              {p.variants.map((v, idx) => {
                const isSelected = activeVariant?.id === v.id || (!selectedVariants[p.id] && idx === 0);
                return (
                  <button
                    key={v.id || idx}
                    type="button"
                    onClick={() => onVariantSelect(p.id, v)}
                    className={`min-h-[32px] max-w-full text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer truncate ${
                      isSelected 
                        ? 'bg-emerald-800 text-white border-emerald-800 shadow-2xs' 
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {v.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Price Block & Quantity Selector */}
        <div className={`${compactMobile ? 'pt-2 sm:pt-3 space-y-2 sm:space-y-2.5' : 'pt-3 space-y-2.5'} border-t border-slate-100 dark:border-slate-800 mt-auto min-w-0`}>
          {showPrices ? (
            <div className={`flex ${compactMobile ? 'flex-col sm:flex-row sm:items-center gap-1.5' : 'justify-between items-center gap-2'}`}>
              <div className="min-w-0">
                <p className={`${compactMobile ? 'hidden sm:block' : ''} text-[10px] text-slate-400 uppercase font-bold tracking-wider`}>{t('unit_price')}</p>
                <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
                  <span className={`${compactMobile ? 'text-sm sm:text-base' : 'text-base'} font-black font-mono text-slate-900 dark:text-slate-100`}>
                    Rs. {activePrice.toLocaleString()}
                  </span>
                  {originalPrice && originalPrice > activePrice && (
                    <span className={`${compactMobile ? 'text-[10px] sm:text-xs' : 'text-xs'} font-mono text-slate-400 line-through`}>
                      Rs. {originalPrice.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              {/* Inline Qty Widget */}
              <div className="flex items-center justify-between sm:justify-start gap-1 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 bg-slate-50 dark:bg-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => onQtyChange(p.id, -1)}
                  aria-label="Decrease quantity"
                  className={`${compactMobile ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-7 h-7'} flex items-center justify-center hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-md transition cursor-pointer`}
                  title="Decrease"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 px-1.5 min-w-[20px] text-center tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => onQtyChange(p.id, 1)}
                  aria-label="Increase quantity"
                  className={`${compactMobile ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-7 h-7'} flex items-center justify-center hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-md transition cursor-pointer`}
                  title="Increase"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Pricing provided after customer qualification
            </p>
          )}

          {/* Direct Add To Bag / Inquiry Action Button + WhatsApp Direct Inquiry */}
          <div className={`flex flex-col ${compactMobile ? 'gap-1.5 sm:gap-2' : 'gap-2'} w-full min-w-0`}>
            <button
              type="button"
              onClick={() => onAddToCart(p, qty, activeVariant)}
              disabled={showPrices && activeStock === 0}
              title={primaryLabel}
              aria-label={`${primaryLabel} — ${prodTitle}`}
              className={`${getTemplateButtonClass('GROCERY', 'product')} ${compactMobile ? '!px-2 sm:!px-4 !text-[11px] sm:!text-xs !min-h-[36px] sm:!min-h-[42px]' : ''}`}
            >
              <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="break-words truncate">{primaryLabel}</span>
            </button>

            {isWhatsAppInquiriesEnabled(db.config) && (
              <a
                href={waInquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title={t('inquire_whatsapp')}
                aria-label={`${t('inquire_whatsapp')} — ${prodTitle}`}
                className={`w-full min-w-0 max-w-full ${compactMobile ? 'min-h-[34px] sm:min-h-[40px] py-1.5 sm:py-2 px-2 sm:px-3.5 text-[11px] sm:text-xs' : 'min-h-[40px] py-2 px-3.5 text-xs'} rounded-xl font-semibold leading-snug text-center border border-emerald-600/30 text-emerald-800 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition flex items-center justify-center gap-1.5 sm:gap-2 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500`}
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
