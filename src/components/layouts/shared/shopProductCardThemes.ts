import type { ShopCardArchetype } from './ShopProductCard';

export interface ArchetypeTheme {
  card: string;
  mediaBox: string;
  aspect: string;
  discountBadge: string;
  wishlistBtn: string;
  categoryText: string;
  titleText: string;
  descText: string;
  variantActive: string;
  variantIdle: string;
  divider: string;
  priceLabel: string;
  priceValue: string;
  strikePrice: string;
  qualText: string;
  waButton: string;
  isSharp: boolean;
  isSerif: boolean;
  isDarkTerminal: boolean;
}

export const ARCHETYPE_THEMES: Record<ShopCardArchetype, ArchetypeTheme> = {
  MINIMALIST: {
    card: 'bg-white dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-900 dark:hover:border-zinc-400 rounded-none p-4 transition-all duration-300 flex flex-col h-full text-left group',
    mediaBox: 'relative aspect-[3/4] bg-zinc-100 dark:bg-zinc-900 overflow-hidden cursor-pointer',
    aspect: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    discountBadge: 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 rounded-none font-mono',
    wishlistBtn: 'bg-white/95 dark:bg-zinc-900/95 text-zinc-700 dark:text-zinc-200 rounded-none',
    categoryText: 'text-zinc-500 dark:text-zinc-400 font-mono',
    titleText: 'text-zinc-950 dark:text-zinc-50 font-serif hover:text-zinc-600 dark:hover:text-zinc-300',
    descText: 'text-zinc-600 dark:text-zinc-400',
    variantActive: 'bg-zinc-950 text-white border-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100 rounded-none',
    variantIdle: 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 rounded-none',
    divider: 'border-zinc-200 dark:border-zinc-800',
    priceLabel: 'text-zinc-500 dark:text-zinc-400 font-mono',
    priceValue: 'text-zinc-950 dark:text-white font-mono tabular-nums',
    strikePrice: 'text-zinc-400 dark:text-zinc-500',
    qualText: 'text-zinc-700 dark:text-zinc-300',
    waButton: 'rounded-none border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 bg-transparent hover:bg-emerald-700 hover:text-white hover:border-emerald-700',
    isSharp: true,
    isSerif: true,
    isDarkTerminal: false
  },
  SAGE: {
    card: 'bg-white dark:bg-[#14221C] border border-[#D8E4DD] dark:border-[#1E3028] rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:border-[#14533C]/50 dark:hover:border-emerald-500/50 transition-all duration-300 flex flex-col h-full text-left group',
    mediaBox: 'relative aspect-square bg-[#F0F5F2] dark:bg-[#0D1512] overflow-hidden cursor-pointer',
    aspect: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    discountBadge: 'bg-[#14533C] text-white dark:bg-emerald-500 dark:text-slate-950 rounded-md',
    wishlistBtn: 'bg-white/95 dark:bg-[#14221C]/95 text-[#14533C] dark:text-emerald-200 rounded-full',
    categoryText: 'text-[#14533C] dark:text-emerald-400',
    titleText: 'text-[#11221B] dark:text-stone-100 hover:text-[#14533C] dark:hover:text-emerald-300',
    descText: 'text-[#4A6358] dark:text-emerald-100/70',
    variantActive: 'bg-[#14533C] text-white border-[#14533C] dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500 rounded-lg',
    variantIdle: 'bg-[#F7F9F7] dark:bg-[#0D1512] text-[#11221B] dark:text-stone-300 border-[#D8E4DD] dark:border-[#1E3028] hover:border-[#14533C]/50 rounded-lg',
    divider: 'border-[#E6EFE9] dark:border-[#1E3028]',
    priceLabel: 'text-[#4A6358] dark:text-emerald-200/60',
    priceValue: 'text-[#11221B] dark:text-white font-mono tabular-nums',
    strikePrice: 'text-slate-400 dark:text-slate-500',
    qualText: 'text-[#14533C] dark:text-emerald-400',
    waButton: 'rounded-xl border border-[#14533C]/25 text-[#14533C] dark:text-emerald-300 bg-[#EDF3EF] dark:bg-emerald-950/40 hover:bg-[#DFEBE4] dark:hover:bg-emerald-900/60',
    isSharp: false,
    isSerif: false,
    isDarkTerminal: false
  },
  SPICE: {
    card: 'bg-white dark:bg-[#1F1813] border border-[#EAE0D2] dark:border-[#35271E] rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:border-[#B45309]/60 dark:hover:border-amber-500/60 transition-all duration-300 flex flex-col h-full text-left group',
    mediaBox: 'relative aspect-[4/5] bg-[#F7F1E7] dark:bg-[#15100D] overflow-hidden cursor-pointer',
    aspect: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    discountBadge: 'bg-[#78350F] text-amber-50 dark:bg-amber-500 dark:text-stone-950 rounded-md font-mono',
    wishlistBtn: 'bg-white/95 dark:bg-[#1F1813]/95 text-[#6B4C35] dark:text-amber-200 rounded-full',
    categoryText: 'text-[#92400E] dark:text-amber-400',
    titleText: 'text-[#2D1A0E] dark:text-amber-50 font-serif hover:text-[#B45309] dark:hover:text-amber-300',
    descText: 'text-[#6B4C35] dark:text-stone-400 font-serif italic',
    variantActive: 'bg-[#92400E] text-white border-[#92400E] dark:bg-amber-500 dark:text-stone-950 dark:border-amber-500 rounded-lg',
    variantIdle: 'bg-[#FDFBF7] dark:bg-[#15100D] text-[#451A03] dark:text-amber-200 border-[#EAE0D2] dark:border-[#35271E] rounded-lg',
    divider: 'border-[#F2EBE0] dark:border-[#35271E]',
    priceLabel: 'text-[#6B4C35] dark:text-stone-400',
    priceValue: 'text-[#2D1A0E] dark:text-amber-100 font-mono tabular-nums',
    strikePrice: 'text-stone-400 dark:text-stone-500',
    qualText: 'text-[#92400E] dark:text-amber-400',
    waButton: 'rounded-xl border border-emerald-700/25 text-emerald-900 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60',
    isSharp: false,
    isSerif: true,
    isDarkTerminal: false
  },
  GOLD: {
    card: 'bg-white dark:bg-[#1C1917] rounded-2xl border border-stone-200 dark:border-[#2E2A26] hover:border-amber-500 dark:hover:border-amber-500/70 hover:shadow-lg transition-all duration-300 flex flex-col h-full p-4 text-left group',
    mediaBox: 'relative aspect-square bg-[#FAF8F5] dark:bg-[#11100E] rounded-xl overflow-hidden cursor-pointer',
    aspect: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    discountBadge: 'bg-stone-900 text-amber-300 dark:bg-amber-500 dark:text-stone-950 rounded-md',
    wishlistBtn: 'bg-white/95 dark:bg-stone-800/95 text-stone-700 dark:text-stone-200 rounded-full',
    categoryText: 'text-[#B45309] dark:text-amber-400',
    titleText: 'text-stone-900 dark:text-stone-50 font-serif hover:text-[#B45309] dark:hover:text-amber-400',
    descText: 'text-stone-600 dark:text-stone-400',
    variantActive: 'bg-stone-900 dark:bg-amber-500 text-amber-100 dark:text-stone-950 border-stone-900 dark:border-amber-500 rounded-lg',
    variantIdle: 'bg-[#FAF8F5] dark:bg-[#11100E] text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 rounded-lg',
    divider: 'border-stone-100 dark:border-[#2E2A26]',
    priceLabel: 'text-stone-500 dark:text-stone-400',
    priceValue: 'text-stone-900 dark:text-amber-100 font-mono tabular-nums',
    strikePrice: 'text-stone-400 dark:text-stone-500',
    qualText: 'text-[#B45309] dark:text-amber-400',
    waButton: 'rounded-xl border border-emerald-700/25 text-emerald-900 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60',
    isSharp: false,
    isSerif: true,
    isDarkTerminal: false
  },
  NORDIC: {
    card: 'bg-white dark:bg-[#18211C] rounded-2xl border border-[#E2DFD7] dark:border-[#26342C] hover:border-[#1B4332] dark:hover:border-emerald-500/60 hover:shadow-lg transition-all duration-300 flex flex-col h-full p-4 text-left group',
    mediaBox: 'relative aspect-square bg-[#F2EFE8] dark:bg-[#111613] rounded-xl overflow-hidden cursor-pointer',
    aspect: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    discountBadge: 'bg-[#1B4332] text-emerald-50 dark:bg-emerald-500 dark:text-stone-950 rounded-md',
    wishlistBtn: 'bg-white/95 dark:bg-[#18211C]/95 text-[#1A241E] dark:text-stone-200 rounded-full',
    categoryText: 'text-[#1B4332] dark:text-emerald-400',
    titleText: 'text-[#1A241E] dark:text-stone-100 font-serif hover:text-[#1B4332] dark:hover:text-emerald-400',
    descText: 'text-[#4B5E54] dark:text-stone-400',
    variantActive: 'bg-[#1B4332] text-white border-[#1B4332] dark:bg-emerald-500 dark:text-stone-950 dark:border-emerald-500 rounded-lg',
    variantIdle: 'bg-[#F7F5F0] dark:bg-[#111613] text-[#1A241E] dark:text-stone-300 border-[#E2DFD7] dark:border-[#26342C] rounded-lg',
    divider: 'border-[#EBE8DF] dark:border-[#26342C]',
    priceLabel: 'text-[#4B5E54] dark:text-stone-400',
    priceValue: 'text-[#1A241E] dark:text-stone-100 font-mono tabular-nums',
    strikePrice: 'text-stone-400 dark:text-stone-500',
    qualText: 'text-[#1B4332] dark:text-emerald-400',
    waButton: 'rounded-xl border border-emerald-700/25 text-emerald-900 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60',
    isSharp: false,
    isSerif: true,
    isDarkTerminal: false
  },
  AMBER: {
    card: 'bg-white dark:bg-[#181612] border border-[#E7E2D8] dark:border-amber-500/25 rounded-2xl p-4 flex flex-col h-full hover:border-[#B45309] dark:hover:border-amber-500/70 hover:shadow-lg transition-all duration-300 text-left group',
    mediaBox: 'relative aspect-square bg-[#F7F3EA] dark:bg-[#0D0C0A] rounded-xl overflow-hidden cursor-pointer border border-[#EAE4D7] dark:border-amber-500/20',
    aspect: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    discountBadge: 'bg-[#B45309] text-white dark:bg-amber-500 dark:text-stone-950 rounded-md font-mono',
    wishlistBtn: 'bg-white/95 dark:bg-[#181612]/95 border border-[#E7E2D8] dark:border-amber-500/30 text-stone-700 dark:text-stone-300 rounded-full',
    categoryText: 'text-[#B45309] dark:text-amber-400',
    titleText: 'text-stone-900 dark:text-amber-50 hover:text-[#B45309] dark:hover:text-amber-400 font-mono',
    descText: 'text-stone-600 dark:text-stone-400',
    variantActive: 'bg-stone-900 text-amber-200 border-stone-900 dark:bg-amber-500 dark:text-stone-950 dark:border-amber-400 rounded-lg',
    variantIdle: 'bg-[#FCFBF7] dark:bg-[#0D0C0A] text-stone-700 dark:text-amber-300 border-[#E7E2D8] dark:border-amber-900/50 hover:border-amber-600 rounded-lg',
    divider: 'border-[#EFEAE0] dark:border-amber-900/30',
    priceLabel: 'text-stone-500 dark:text-stone-400 font-mono',
    priceValue: 'text-stone-900 dark:text-amber-300 font-mono tabular-nums',
    strikePrice: 'text-stone-400 dark:text-stone-500',
    qualText: 'text-[#B45309] dark:text-amber-400',
    waButton: 'rounded-xl border border-emerald-700/25 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/70',
    isSharp: false,
    isSerif: false,
    isDarkTerminal: false
  },
  ROYAL: {
    card: 'bg-white dark:bg-[#1E1713] rounded-2xl border border-[#E9DFD3] dark:border-amber-500/25 hover:border-[#B45309] dark:hover:border-amber-400 hover:shadow-lg transition-all duration-300 flex flex-col h-full p-4 text-left group',
    mediaBox: 'relative aspect-square bg-[#F9F4EC] dark:bg-[#140F0C] rounded-xl overflow-hidden cursor-pointer',
    aspect: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    discountBadge: 'bg-[#4A1C1A] text-amber-100 dark:bg-amber-500 dark:text-stone-950 rounded-md',
    wishlistBtn: 'bg-white/95 dark:bg-[#1E1713]/95 text-[#4A1C1A] dark:text-amber-200 rounded-full',
    categoryText: 'text-[#92400E] dark:text-amber-400',
    titleText: 'text-[#241712] dark:text-amber-50 font-serif hover:text-[#B45309] dark:hover:text-amber-300',
    descText: 'text-[#6D4C3D] dark:text-stone-400 font-serif',
    variantActive: 'bg-[#4A1C1A] text-amber-100 border-[#4A1C1A] dark:bg-amber-500 dark:text-stone-950 dark:border-amber-500 rounded-lg',
    variantIdle: 'bg-[#FDFBF7] dark:bg-[#140F0C] text-[#4A1C1A] dark:text-stone-300 border-[#E9DFD3] dark:border-[#33261E] rounded-lg',
    divider: 'border-[#F2EAE0] dark:border-[#33261E]',
    priceLabel: 'text-[#6D4C3D] dark:text-stone-400',
    priceValue: 'text-[#241712] dark:text-amber-100 font-mono tabular-nums',
    strikePrice: 'text-stone-400 dark:text-stone-500',
    qualText: 'text-[#92400E] dark:text-amber-400',
    waButton: 'rounded-xl border border-emerald-700/25 text-emerald-900 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60',
    isSharp: false,
    isSerif: true,
    isDarkTerminal: false
  },
  OCEAN: {
    card: 'bg-white dark:bg-[#0F1F2B] rounded-2xl border border-[#DCE8F2] dark:border-[#1B3345] hover:border-[#0369A1] dark:hover:border-sky-400 hover:shadow-lg transition-all duration-300 flex flex-col h-full p-4 text-left group',
    mediaBox: 'relative aspect-square bg-[#EFF6FB] dark:bg-[#08131B] rounded-xl overflow-hidden cursor-pointer',
    aspect: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    discountBadge: 'bg-[#0369A1] text-white dark:bg-sky-400 dark:text-slate-950 rounded-md',
    wishlistBtn: 'bg-white/95 dark:bg-[#0F1F2B]/95 text-sky-900 dark:text-sky-200 rounded-full',
    categoryText: 'text-[#0369A1] dark:text-sky-400',
    titleText: 'text-slate-900 dark:text-sky-50 hover:text-[#0369A1] dark:hover:text-sky-300',
    descText: 'text-slate-600 dark:text-slate-400',
    variantActive: 'bg-[#0369A1] text-white border-[#0369A1] dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500 rounded-lg',
    variantIdle: 'bg-[#F5F9FC] dark:bg-[#08131B] text-slate-700 dark:text-slate-300 border-[#DCE8F2] dark:border-[#1B3345] rounded-lg',
    divider: 'border-slate-100 dark:border-[#1B3345]',
    priceLabel: 'text-slate-500 dark:text-slate-400',
    priceValue: 'text-slate-900 dark:text-white font-mono tabular-nums',
    strikePrice: 'text-slate-400 dark:text-slate-500',
    qualText: 'text-[#0369A1] dark:text-sky-400',
    waButton: 'rounded-xl border border-emerald-700/25 text-emerald-900 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60',
    isSharp: false,
    isSerif: false,
    isDarkTerminal: false
  },
  VINTAGE: {
    card: 'bg-white dark:bg-[#211A14] rounded-none border border-[#D4C7B0] dark:border-[#33281F] hover:border-[#78350F] dark:hover:border-amber-500 hover:shadow-lg transition-all duration-300 flex flex-col h-full p-4 text-left group',
    mediaBox: 'relative aspect-square bg-[#FAF6EE] dark:bg-[#16110D] rounded-none overflow-hidden cursor-pointer border border-[#E2D9C8] dark:border-[#33281F]',
    aspect: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    discountBadge: 'bg-[#451A03] text-amber-100 dark:bg-amber-500 dark:text-stone-950 rounded-none font-mono',
    wishlistBtn: 'bg-white/95 dark:bg-[#211A14]/95 text-[#451A03] dark:text-amber-200 rounded-none',
    categoryText: 'text-[#78350F] dark:text-amber-400 font-serif',
    titleText: 'text-stone-900 dark:text-amber-50 font-serif hover:text-[#78350F] dark:hover:text-amber-300',
    descText: 'text-[#5C4D42] dark:text-stone-400 italic font-serif',
    variantActive: 'bg-[#78350F] text-white border-[#78350F] dark:bg-amber-500 dark:text-stone-950 dark:border-amber-500 rounded-none',
    variantIdle: 'bg-[#FAF6EE] dark:bg-[#16110D] text-stone-800 dark:text-stone-200 border-[#E2D9C8] dark:border-[#33281F] rounded-none',
    divider: 'border-[#E2D9C8] dark:border-[#33281F]',
    priceLabel: 'text-[#5C4D42] dark:text-stone-400 font-serif',
    priceValue: 'text-stone-900 dark:text-amber-200 font-mono tabular-nums',
    strikePrice: 'text-stone-400 dark:text-stone-500',
    qualText: 'text-[#78350F] dark:text-amber-400 font-serif',
    waButton: 'rounded-none border border-emerald-700/35 text-emerald-900 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60',
    isSharp: true,
    isSerif: true,
    isDarkTerminal: false
  }
};
