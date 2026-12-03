import React from 'react';
import { motion } from 'motion/react';
import { Heart, MessageSquare, ShoppingCart, Minus, Plus } from 'lucide-react';
import { Product, ProductVariant, StoreDatabase } from '../../types';
import { isWhatsAppInquiriesEnabled } from '../../utils/whatsappDeepLink';

interface ProductDetailPurchaseActionsProps {
  product: Product;
  db: StoreDatabase;
  selectedVariant: ProductVariant | null;
  selectedVariantIdx: number;
  activePrice: number;
  originalPrice?: number;
  activeStock: number;
  maxQty: number;
  quantity: number;
  setQuantity: React.Dispatch<React.SetStateAction<number>>;
  showPrices: boolean;
  isQuoteWorkflow: boolean;
  isSharpCorner: boolean;
  isWish: boolean;
  primaryColor: string;
  primaryCtaLabel: string;
  inquiryNote: string;
  setInquiryNote: (val: string) => void;
  whatsappInquiryUrl: string;
  onAddToCart: () => void;
  onToggleWishlist: (id: string) => void;
  onWhatsAppQuickOrder: () => void;
  renderLocal: (str: any) => string;
  t: (key: string, params?: any) => string;
}

export const ProductDetailPurchaseActions: React.FC<ProductDetailPurchaseActionsProps> = ({
  product,
  db,
  selectedVariant,
  selectedVariantIdx,
  activePrice,
  originalPrice,
  activeStock,
  maxQty,
  quantity,
  setQuantity,
  showPrices,
  isQuoteWorkflow,
  isSharpCorner,
  isWish,
  primaryColor,
  primaryCtaLabel,
  inquiryNote,
  setInquiryNote,
  whatsappInquiryUrl,
  onAddToCart,
  onToggleWishlist,
  onWhatsAppQuickOrder,
  renderLocal,
  t
}) => (
  <div className="space-y-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
    {showPrices ? (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
            {selectedVariant
              ? `${t('price_label')} · ${selectedVariant.name}`
              : isQuoteWorkflow
              ? t('estimated_price_unit')
              : t('price_label')}
          </span>
          <motion.div
            key={`${activePrice}-${selectedVariantIdx}`}
            initial={{ opacity: 0.6, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="flex flex-wrap items-baseline gap-2 mt-0.5 tabular-nums"
          >
            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              Rs. {activePrice.toLocaleString()}
            </span>
            {originalPrice && originalPrice > activePrice && (
              <span className="line-through text-slate-400 dark:text-slate-500 font-normal text-sm">
                Rs. {originalPrice.toLocaleString()}
              </span>
            )}
          </motion.div>
        </div>

        {activeStock !== 0 && !isQuoteWorkflow && (
          <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 p-1 shrink-0">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-40 transition cursor-pointer border-0 bg-transparent"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-3 text-sm font-mono font-bold text-slate-900 dark:text-white tabular-nums min-w-[2.25rem] text-center">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
              disabled={quantity >= maxQty}
              aria-label="Increase quantity"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-40 transition cursor-pointer border-0 bg-transparent"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    ) : (
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 font-medium">
        {t('pricing_qualification_notice')}
      </div>
    )}

    <div className="flex flex-col gap-3">
      <div className="flex items-stretch gap-2.5">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={showPrices && activeStock === 0}
          title={primaryCtaLabel}
          aria-label={`${primaryCtaLabel}${selectedVariant ? ` (${selectedVariant.name})` : ''}`}
          className="flex-1 min-w-0 min-h-[48px] px-5 py-3 text-white font-bold text-xs sm:text-sm leading-snug text-center shadow-md transition disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 cursor-pointer border-0 flex items-center justify-center gap-2 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 overflow-hidden"
          style={{
            backgroundColor: showPrices && activeStock === 0 ? undefined : primaryColor || '#047857',
            borderRadius: isSharpCorner ? '0px' : '12px'
          }}
        >
          <ShoppingCart className="w-4 h-4 shrink-0" />
          <span className="break-words">{primaryCtaLabel}</span>
        </button>

        <button
          type="button"
          aria-label={isWish ? t('remove_from_wishlist_label') : t('add_to_wishlist_label')}
          title={isWish ? t('remove_from_wishlist_label') : t('add_to_wishlist_label')}
          onClick={() => onToggleWishlist(product.id)}
          className="w-12 min-w-[48px] min-h-[48px] shrink-0 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer bg-transparent flex items-center justify-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          style={{ borderRadius: isSharpCorner ? '0px' : '12px' }}
        >
          <Heart className="w-5 h-5 text-rose-500" fill={isWish ? 'currentColor' : 'none'} />
        </button>
      </div>

      {isWhatsAppInquiriesEnabled(db?.config) && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <label htmlFor="product-whatsapp-inquiry-note" className="flex items-center gap-1.5 cursor-pointer">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{t('whatsapp_inquiry_note_label')}</span>
            </label>
          </div>
          <input
            id="product-whatsapp-inquiry-note"
            type="text"
            value={inquiryNote}
            onChange={(e) => setInquiryNote(e.target.value)}
            placeholder={t('whatsapp_inquiry_note_placeholder')}
            className={`w-full px-3.5 py-2.5 text-xs ${
              isSharpCorner ? 'rounded-none' : 'rounded-xl'
            } border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500`}
          />

          <div className="grid grid-cols-1 gap-2.5 w-full">
            <button
              type="button"
              onClick={onWhatsAppQuickOrder}
              title={`${t('one_tap_whatsapp')}${selectedVariant ? ` (${selectedVariant.name})` : ''}`}
              aria-label={`${t('one_tap_whatsapp')}${selectedVariant ? ` (${selectedVariant.name})` : ''}`}
              className={`w-full min-w-0 min-h-[44px] px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white ${
                isSharpCorner ? 'rounded-none' : 'rounded-xl'
              } text-xs sm:text-sm font-bold leading-snug text-center transition flex items-center justify-center gap-2 cursor-pointer shadow-xs border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 overflow-hidden`}
            >
              <MessageSquare className="w-4 h-4 fill-white shrink-0" />
              <span className="break-words">{t('one_tap_whatsapp')}</span>
            </button>

            <a
              href={whatsappInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={t('inquire_whatsapp')}
              aria-label={`${t('inquire_whatsapp')} — ${renderLocal(product.name)}`}
              className={`w-full min-w-0 min-h-[44px] px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 ${
                isSharpCorner ? 'rounded-none' : 'rounded-xl'
              } text-xs sm:text-sm font-bold leading-snug text-center transition flex items-center justify-center gap-2 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 overflow-hidden`}
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span className="break-words">{t('inquire_whatsapp')}</span>
            </a>
          </div>
        </div>
      )}
    </div>
  </div>
);
