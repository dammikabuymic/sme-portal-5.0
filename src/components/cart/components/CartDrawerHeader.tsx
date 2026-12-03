import React from 'react';
import { ShoppingCart, X, ArrowLeft } from 'lucide-react';

interface CartDrawerHeaderProps {
  isCheckingOut: boolean;
  setIsCheckingOut: (val: boolean) => void;
  checkoutStep: number;
  setCheckoutStep: (step: 1 | 2 | 3) => void;
  shippingEnabled: boolean;
  serviceLabels: any;
  validateStep1: () => boolean;
  onHeaderBack: () => void;
  onClose: () => void;
  t: (key: string, fallback: string) => string;
  stepOfTotalLabel: string;
}

export const CartDrawerHeader: React.FC<CartDrawerHeaderProps> = ({
  isCheckingOut,
  setIsCheckingOut,
  checkoutStep,
  setCheckoutStep,
  shippingEnabled,
  serviceLabels,
  validateStep1,
  onHeaderBack,
  onClose,
  t,
  stepOfTotalLabel
}) => (
  <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {isCheckingOut && (
          <button
            type="button"
            onClick={onHeaderBack}
            className="p-1.5 -ml-1 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition border-0 bg-transparent cursor-pointer flex items-center gap-1 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-emerald-500"
            title="Back to preceding step"
            aria-label="Back to preceding checkout step"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
        <ShoppingCart className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <div>
          <h2 id="cart-drawer-heading" className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100">
            {isCheckingOut
              ? (checkoutStep === 1
                  ? (shippingEnabled ? t('step_shipping', 'Shipping & Delivery') : serviceLabels.stepTitle)
                  : checkoutStep === 2
                    ? (shippingEnabled ? t('step_payment', 'Payment & Billing Details') : serviceLabels.paymentStepTitle)
                    : (shippingEnabled ? t('step_confirm', 'Review & Confirm') : serviceLabels.confirmStepTitle))
              : t('shopping_bag_title', 'Your Shopping Cart')}
          </h2>
          {isCheckingOut && (
            <p className="text-[10px] text-slate-400 dark:text-slate-400 font-medium">{stepOfTotalLabel}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 py-1 px-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition border-0 bg-transparent cursor-pointer flex items-center gap-1 focus-visible:ring-2 focus-visible:ring-emerald-500"
          title={t('continue_shopping', 'Continue Shopping')}
        >
          <span>{t('continue_shopping', 'Continue Shopping')}</span>
          <X className="w-4 h-4 ml-0.5" />
        </button>
      </div>
    </div>

    {isCheckingOut && (
      <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100 text-[11px] font-semibold text-slate-400">
        <button
          type="button"
          onClick={() => setIsCheckingOut(false)}
          className="hover:text-emerald-700 transition cursor-pointer border-0 bg-transparent p-0"
        >
          {t('cart_step', '1. Cart')}
        </button>
        <span>›</span>
        <button
          type="button"
          onClick={() => setCheckoutStep(1)}
          className={`transition border-0 bg-transparent p-0 cursor-pointer ${checkoutStep === 1 ? 'text-emerald-700 font-bold' : 'hover:text-emerald-700'}`}
        >
          {shippingEnabled ? t('shipping_step', '2. Shipping') : serviceLabels.stepperLabel}
        </button>
        <span>›</span>
        <button
          type="button"
          onClick={() => {
            if (validateStep1()) {
              setCheckoutStep(2);
            }
          }}
          className={`transition border-0 bg-transparent p-0 cursor-pointer ${checkoutStep === 2 ? 'text-emerald-700 font-bold' : 'hover:text-emerald-700'}`}
        >
          {shippingEnabled ? t('payment_step', '3. Payment') : serviceLabels.paymentStepperLabel}
        </button>
        <span>›</span>
        <button
          type="button"
          onClick={() => {
            if (validateStep1()) {
              setCheckoutStep(3);
            }
          }}
          className={`transition border-0 bg-transparent p-0 cursor-pointer ${checkoutStep === 3 ? 'text-emerald-700 font-bold' : 'hover:text-emerald-700'}`}
        >
          {shippingEnabled ? t('review_step', '4. Review') : serviceLabels.confirmStepperLabel}
        </button>
      </div>
    )}
  </div>
);
