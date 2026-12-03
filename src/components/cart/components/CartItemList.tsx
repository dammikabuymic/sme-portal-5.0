import React from 'react';
import { Minus, Plus, Trash2, ShoppingCart } from 'lucide-react';
import { OrderItem } from '../../../types';
import { ProductImage } from '../../common/ProductImage';
import { usePublicTranslation } from '../../../utils/translations';

interface CartItemListProps {
  cart: OrderItem[];
  updateCartQuantity: (id: string, delta: number, variantSku?: string) => void;
  renderLocal: (str: any) => string;
}

export function CartItemList({ cart, updateCartQuantity, renderLocal }: CartItemListProps) {
  const { t } = usePublicTranslation(undefined, renderLocal);

  if (cart.length === 0) {
    return (
      <div className="py-16 text-center">
        <ShoppingCart className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
        <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">{t('empty_cart_title')}</h4>
        <p className="text-xs text-slate-400 mt-1">{t('empty_cart_desc')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {cart.map(item => {
        const title = renderLocal(item.name);
        const unitPrice = item.unitPrice || item.price || 0;
        const lineTotal = unitPrice * item.quantity;
        const variantSku = item.selectedVariantSku || item.variantSku;
        const variantName = item.selectedVariantName;

        return (
          <div 
            key={`${item.productId}-${variantSku || 'default'}`} 
            className="p-3.5 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-2.5 transition-all shadow-3xs"
          >
            {/* Top row: Image, full-width title, and delete button */}
            <div className="flex items-start gap-3">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden shrink-0 border border-slate-200/60 dark:border-slate-700 bg-white dark:bg-slate-900">
                <ProductImage
                  src={item.imageUrl || item.image}
                  alt={title}
                  aspectRatio="square"
                  fit="cover"
                  loading="lazy"
                  decoding="async"
                  className="rounded-xl w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0 pr-1">
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug break-words hyphens-auto [overflow-wrap:anywhere]">
                  {title}
                </h4>

                {/* Variant & SKU Details */}
                {(variantName || variantSku) && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {variantName && (
                      <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/50 dark:border-indigo-800 px-2 py-0.5 rounded-md break-words max-w-full">
                        {variantName}
                      </span>
                    )}
                    {variantSku && (
                      <span className="text-[10px] text-slate-400 dark:text-slate-400 font-mono break-all">
                        SKU: {variantSku}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                aria-label={`Remove ${title} from cart`}
                title={`Remove ${title}`}
                onClick={() => updateCartQuantity(item.productId, -item.quantity, variantSku)}
                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition border-0 bg-transparent cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-hidden"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom row: Unit price, Quantity controls, and Line total */}
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-700/60 gap-2">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-medium">{t('unit_label')} </span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 font-mono">
                  LKR {unitPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              {/* Quantity Stepper */}
              <div className="flex items-center gap-1.5 bg-white dark:bg-slate-700 px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-600 shadow-3xs">
                <button
                  type="button"
                  aria-label={`Decrease quantity of ${title}`}
                  onClick={() => updateCartQuantity(item.productId, -1, variantSku)}
                  className="w-6 h-6 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-600 rounded text-slate-600 dark:text-slate-250 border-0 bg-transparent cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold w-6 text-center text-slate-800 dark:text-white font-mono" aria-live="polite">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  aria-label={`Increase quantity of ${title}`}
                  onClick={() => updateCartQuantity(item.productId, 1, variantSku)}
                  className="w-6 h-6 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-600 rounded text-slate-600 dark:text-slate-250 border-0 bg-transparent cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Line Total */}
              <div className="text-right">
                <span className="text-[9px] text-slate-400 block uppercase font-bold">{t('cart_total')}</span>
                <span className="text-xs sm:text-sm font-black text-emerald-700 dark:text-emerald-400 font-mono">
                  LKR {lineTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
