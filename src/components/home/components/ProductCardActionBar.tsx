import React from 'react';
import { ShoppingCart, Check } from 'lucide-react';

interface ProductCardActionBarProps {
  onAddToCart: (e: React.MouseEvent<HTMLButtonElement>) => void;
  waInquiryUrl: string;
  productName: string;
  showPrices: boolean;
  isOutOfStock: boolean;
  justAdded?: boolean;
  showWhatsApp?: boolean;
  primaryLabel: string;
  whatsappLabel: string;
  fullWhatsappLabel: string;
  outOfStockLabel: string;
  addedLabel: string;
  quoteLabel: string;
  layout?: string;
  primaryColor?: string;
  className?: string;
  compactMobile?: boolean;
}

function WhatsAppIcon({ className = 'w-3.5 h-3.5 shrink-0' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

export function ProductCardActionBar({
  onAddToCart,
  waInquiryUrl,
  productName,
  showPrices,
  isOutOfStock,
  justAdded = false,
  showWhatsApp = true,
  primaryLabel,
  whatsappLabel,
  fullWhatsappLabel,
  outOfStockLabel,
  addedLabel,
  quoteLabel,
  layout = 'emerald',
  primaryColor,
  className = '',
  compactMobile = false
}: ProductCardActionBarProps) {
  const norm = (layout || '').toLowerCase();
  const isMinimalist = norm === 'minimalist' || norm === '2';
  const isVintage = norm === 'vintage' || norm === '10';
  const isGold = norm === 'gold' || norm === '5';
  const isAmber = norm === 'amber' || norm === '7';
  const isRoyal = norm === 'royal' || norm === '8';
  const isOcean = norm === 'ocean' || norm === '9';
  const isSpice = norm === 'spice' || norm === '4';
  const isNordic = norm === 'nordic' || norm === '6';

  const isSage = norm === 'sage' || norm === 'social' || norm === '3';

  const radiusClass = isMinimalist || isVintage ? 'rounded-none' : 'rounded-lg';

  let primaryBtnColors = 'bg-emerald-700 hover:bg-emerald-800 text-white border border-emerald-700';
  if (isMinimalist) {
    primaryBtnColors = 'bg-zinc-950 hover:bg-zinc-800 text-white border border-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100';
  } else if (isVintage) {
    primaryBtnColors = 'bg-[#78350F] hover:bg-[#5C280B] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-stone-950 border border-[#78350F]';
  } else if (isGold) {
    primaryBtnColors = 'bg-stone-900 hover:bg-black dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-200 dark:text-stone-950 border border-stone-800 dark:border-amber-400';
  } else if (isAmber) {
    primaryBtnColors = 'bg-[#B45309] hover:bg-[#92400E] dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-stone-950 border border-[#B45309]';
  } else if (isRoyal) {
    primaryBtnColors = 'bg-[#4A1C1A] hover:bg-[#381412] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-100 dark:text-stone-950 border border-[#4A1C1A]';
  } else if (isOcean) {
    primaryBtnColors = 'bg-[#0369A1] hover:bg-[#075985] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 border border-[#0369A1]';
  } else if (isSpice) {
    primaryBtnColors = 'bg-[#92400E] hover:bg-[#78350F] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-stone-950 border border-[#92400E]';
  } else if (isNordic) {
    primaryBtnColors = 'bg-[#1B4332] hover:bg-[#143326] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white border border-[#1B4332]';
  } else if (isSage) {
    primaryBtnColors = 'bg-[#14533C] hover:bg-[#0F3F2D] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white border border-[#14533C]';
  }

  const secondaryWaColors = isMinimalist
    ? 'border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 bg-transparent hover:bg-emerald-700 hover:text-white hover:border-emerald-700'
    : isVintage || isGold || isRoyal
    ? 'border border-emerald-700/35 dark:border-emerald-500/45 text-emerald-800 dark:text-emerald-300 bg-emerald-50/75 dark:bg-emerald-950/35 hover:bg-emerald-700 hover:text-white hover:border-emerald-700'
    : 'border border-emerald-600/35 text-emerald-700 dark:text-emerald-300 bg-emerald-50/75 dark:bg-emerald-950/35 hover:bg-emerald-600 hover:text-white hover:border-emerald-600';

  const resolvedPrimaryDisplay = !showPrices
    ? quoteLabel
    : justAdded
    ? addedLabel
    : isOutOfStock
    ? outOfStockLabel
    : primaryLabel;

  const fullPrimaryTitle = !showPrices
    ? 'Inquire / Get Qualified'
    : isOutOfStock
    ? outOfStockLabel
    : `${primaryLabel} — ${productName}`;

  const disabled = showPrices && isOutOfStock;

  return (
    <div
      data-testid="product-card-split-actions"
      className={`${
        showWhatsApp
          ? compactMobile
            ? 'flex items-stretch gap-1.5 sm:grid sm:grid-cols-2 sm:gap-2 w-full'
            : 'grid grid-cols-2 gap-2 w-full'
          : 'grid grid-cols-1 w-full'
      } items-stretch ${className}`.trim()}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={onAddToCart}
        title={fullPrimaryTitle}
        aria-label={fullPrimaryTitle}
        style={!disabled && !justAdded && primaryColor && !isMinimalist && !isVintage ? { backgroundColor: primaryColor, borderColor: primaryColor } : undefined}
        className={`${compactMobile && showWhatsApp ? 'flex-1' : 'w-full'} min-w-0 ${compactMobile ? 'min-h-[38px] sm:min-h-[40px] px-2 sm:px-2.5 text-[10px] sm:text-[11px]' : 'min-h-[40px] px-2.5 text-[11px]'} py-2 ${radiusClass} font-semibold leading-none transition-all duration-150 flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 ${
          disabled
            ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 cursor-not-allowed'
            : justAdded
            ? 'bg-emerald-600 text-white border border-emerald-600 cursor-pointer'
            : `${primaryBtnColors} cursor-pointer shadow-2xs hover:shadow-sm active:scale-[0.99]`
        }`}
      >
        {justAdded ? (
          <Check className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className="truncate">{resolvedPrimaryDisplay}</span>
      </button>

      {showWhatsApp && (
        <a
          href={waInquiryUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          title={fullWhatsappLabel}
          aria-label={`${fullWhatsappLabel} — ${productName}`}
          className={`${compactMobile ? 'w-9 sm:w-full shrink-0 min-h-[38px] sm:min-h-[40px] px-0 sm:px-2.5 text-[10px] sm:text-[11px]' : 'w-full min-h-[40px] px-2.5 text-[11px]'} min-w-0 py-2 ${radiusClass} font-semibold leading-none transition-colors duration-150 flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 ${secondaryWaColors}`}
        >
          <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
          <span className={compactMobile ? 'hidden sm:inline truncate' : 'truncate'}>{whatsappLabel}</span>
        </a>
      )}
    </div>
  );
}

export default ProductCardActionBar;
