import React from 'react';
import { Tag, Check } from 'lucide-react';
import { usePublicTranslation } from '../../../utils/translations';

interface CartSummaryProps {
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  grandTotal: number;
  promoCodeInput: string;
  setPromoCodeInput: (val: string) => void;
  appliedPromo: { code: string; discountPercent: number } | null;
  promoError: string;
  onApplyPromo: () => void;
  fulfillmentType: 'delivery' | 'pickup';
  totalWeightKg?: number;
  isShippingEnabled?: boolean;
}

export function CartSummary({
  subtotal,
  discountAmount,
  deliveryFee,
  grandTotal,
  promoCodeInput,
  setPromoCodeInput,
  appliedPromo,
  promoError,
  onApplyPromo,
  fulfillmentType,
  totalWeightKg = 0,
  isShippingEnabled = true
}: CartSummaryProps) {
  const { t } = usePublicTranslation();

  return (
    <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
      {/* Coupon promo code input */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Tag className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            aria-label={t('promo_code_placeholder')}
            value={promoCodeInput}
            onChange={(e) => setPromoCodeInput(e.target.value)}
            placeholder={t('promo_code_placeholder')}
            className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl pl-9 pr-3 py-1.5 text-xs uppercase text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <button
          type="button"
          aria-label={t('apply_btn')}
          onClick={onApplyPromo}
          className="px-3 py-1.5 bg-slate-900 dark:bg-emerald-650 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition border-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden"
        >
          {t('apply_btn')}
        </button>
      </div>

      {appliedPromo && (
        <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/60 p-2 rounded-xl">
          <Check className="w-3.5 h-3.5" /> "{appliedPromo.code}" (-{appliedPromo.discountPercent}%)
        </div>
      )}

      {promoError && (
        <p className="text-xs text-rose-500 font-medium">{promoError}</p>
      )}

      <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
        <div className="flex justify-between text-slate-600 dark:text-slate-300">
          <span>{t('cart_subtotal')}</span>
          <span className="font-bold">LKR {subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
        </div>

        {discountAmount > 0 && (
          <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
            <span>{t('discount_label')}</span>
            <span>- LKR {discountAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
          </div>
        )}

        <div className="flex justify-between items-start text-slate-600 dark:text-slate-300">
          <div>
            {isShippingEnabled ? (
              <>
                <span>{t('delivery_charge_label')} ({fulfillmentType === 'pickup' ? t('store_pickup_label') : t('islandwide_delivery')})</span>
                {fulfillmentType === 'delivery' && totalWeightKg > 0 && (
                  <p className="text-[10px] text-slate-400">{t('total_weight_baseline').replace('{weight}', totalWeightKg.toFixed(2))}</p>
                )}
              </>
            ) : (
              <span>Service / Facility Arrangement</span>
            )}
          </div>
          <span className="font-bold">{(!isShippingEnabled || deliveryFee === 0) ? t('free_label') : `LKR ${deliveryFee.toFixed(2)}`}</span>
        </div>

        <div className="flex justify-between text-sm font-black text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-700">
          <span>{t('total_amount_label')}</span>
          <span className="text-emerald-700 dark:text-emerald-400">LKR {grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
        </div>
      </div>
    </div>
  );
}
