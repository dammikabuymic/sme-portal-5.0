/**
 * Template-specific button styling engine for Shopify-grade e-commerce storefront archetypes.
 * Enforces >= 44px touch targets on primary actions, crisp contrasts, and unified light/dark parity.
 */

export type ButtonVariant = 'primary' | 'secondary' | 'product' | 'outline' | 'ghost' | 'pill';

export function getTemplateButtonClass(layout: string, variant: ButtonVariant = 'primary'): string {
  const norm = (layout || '').toUpperCase();

  // 1. MINIMALIST / SHOWCASE Archetype (Architectural Gallery Luxury)
  if (norm === 'MINIMALIST' || norm === '2') {
    switch (variant) {
      case 'secondary':
      case 'outline':
        return 'min-w-0 max-w-full min-h-[44px] overflow-hidden bg-transparent hover:bg-zinc-900 hover:text-white dark:text-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-100 dark:hover:text-zinc-950 text-zinc-900 font-sans font-semibold text-xs px-5 py-2.5 rounded-none tracking-[0.12em] uppercase border border-zinc-300 hover:border-zinc-900 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
      case 'product':
        return 'w-full min-w-0 max-w-full min-h-[44px] overflow-hidden bg-zinc-900 hover:bg-zinc-950 dark:bg-zinc-100 dark:hover:bg-white dark:text-zinc-950 text-white font-sans font-semibold text-xs tracking-[0.12em] uppercase py-2.5 px-4 rounded-none border border-zinc-900 dark:border-zinc-200 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight disabled:opacity-40 disabled:cursor-not-allowed';
      case 'ghost':
        return 'min-w-0 max-w-full min-h-[40px] overflow-hidden bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-sans font-semibold text-xs px-3.5 py-2 rounded-none transition-all cursor-pointer flex items-center justify-center gap-1.5';
      case 'primary':
      default:
        return 'min-w-0 max-w-full min-h-[46px] overflow-hidden bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white dark:text-zinc-950 text-white font-sans font-semibold text-xs px-6 py-3 rounded-none tracking-[0.14em] uppercase border border-zinc-900 dark:border-zinc-100 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
    }
  }

  // 2. SAGE / SOCIAL Archetype (Eucalyptus Botanical Social Commerce)
  if (norm === 'SAGE' || norm === 'SOCIAL' || norm === 'SOCIAL_CHAT' || norm === '3') {
    switch (variant) {
      case 'secondary':
      case 'outline':
        return 'min-w-0 max-w-full min-h-[44px] overflow-hidden bg-white dark:bg-[#14221C] hover:bg-emerald-50 dark:hover:bg-[#1B2E26] text-[#14533C] dark:text-emerald-300 font-semibold text-xs px-5 py-2.5 rounded-xl border border-[#D8E4DD] dark:border-emerald-800/70 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
      case 'product':
        return 'w-full min-w-0 max-w-full min-h-[44px] overflow-hidden bg-[#14533C] hover:bg-[#0F3F2D] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight disabled:opacity-40 disabled:cursor-not-allowed';
      case 'ghost':
        return 'min-w-0 max-w-full min-h-[40px] overflow-hidden bg-[#EDF3EF] hover:bg-[#DFEBE4] dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-[#14533C] dark:text-emerald-200 font-semibold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5';
      case 'primary':
      default:
        return 'min-w-0 max-w-full min-h-[46px] overflow-hidden bg-[#14533C] hover:bg-[#0F3F2D] dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
    }
  }

  // 3. SPICE / EDITORIAL Archetype (Artisanal Narrative & Terracotta)
  if (norm === 'SPICE' || norm === 'EDITORIAL' || norm === '4') {
    switch (variant) {
      case 'secondary':
      case 'outline':
        return 'min-w-0 max-w-full min-h-[44px] overflow-hidden bg-white/90 hover:bg-amber-50 dark:bg-[#1F1813] dark:hover:bg-[#2B211A] text-[#78350F] dark:text-amber-200 font-serif font-semibold text-xs px-5 py-2.5 rounded-xl border border-[#EAE0D2] dark:border-amber-800/50 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
      case 'product':
        return 'w-full min-w-0 max-w-full min-h-[44px] overflow-hidden bg-[#92400E] hover:bg-[#78350F] dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-stone-950 text-amber-50 font-serif font-semibold text-xs py-2.5 px-4 rounded-xl shadow-xs transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight disabled:opacity-40 disabled:cursor-not-allowed';
      case 'ghost':
        return 'min-w-0 max-w-full min-h-[40px] overflow-hidden bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-200 font-serif font-semibold text-xs px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5';
      case 'primary':
      default:
        return 'min-w-0 max-w-full min-h-[46px] overflow-hidden bg-[#92400E] hover:bg-[#78350F] dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-stone-950 text-amber-50 font-serif font-bold text-xs px-6 py-3 rounded-xl shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
    }
  }

  // 4. GOLD / BOUTIQUE / CLASSIC Archetype (Luxury High-End Retail)
  if (norm === 'GOLD' || norm === 'BOUTIQUE' || norm === 'CLASSIC' || norm === 'CLASSIC_RETAIL' || norm === '5') {
    switch (variant) {
      case 'secondary':
      case 'outline':
        return 'min-w-0 max-w-full min-h-[44px] overflow-hidden bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-900 dark:text-amber-300 font-semibold text-xs px-5 py-2.5 rounded-xl tracking-wide border border-stone-300 dark:border-amber-500/40 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
      case 'product':
        return 'w-full min-w-0 max-w-full min-h-[44px] overflow-hidden bg-stone-900 hover:bg-stone-950 dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-200 dark:text-stone-950 font-semibold text-xs tracking-wide py-2.5 px-4 rounded-xl border border-stone-800 dark:border-amber-400 shadow-xs transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight disabled:opacity-40 disabled:cursor-not-allowed';
      case 'ghost':
        return 'min-w-0 max-w-full min-h-[40px] overflow-hidden bg-amber-50 hover:bg-amber-100 dark:bg-stone-800 dark:hover:bg-stone-700 text-amber-900 dark:text-amber-300 font-semibold text-xs px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5';
      case 'primary':
      default:
        return 'min-w-0 max-w-full min-h-[46px] overflow-hidden bg-stone-900 hover:bg-black dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-200 dark:text-stone-950 font-bold text-xs px-6 py-3 rounded-xl tracking-[0.12em] uppercase shadow-sm border border-amber-500/30 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
    }
  }

  // 5. NORDIC Archetype (Scandinavian Spruce & Raw Linen)
  if (norm === 'NORDIC' || norm === '6') {
    switch (variant) {
      case 'secondary':
      case 'outline':
        return 'min-w-0 max-w-full min-h-[44px] overflow-hidden bg-white hover:bg-[#F1EEE7] dark:bg-[#18211C] dark:hover:bg-[#222E27] text-[#1A241E] dark:text-stone-100 font-sans font-semibold text-xs px-5 py-2.5 rounded-xl border border-[#E2DFD7] dark:border-[#26342C] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
      case 'product':
        return 'w-full min-w-0 max-w-full min-h-[44px] overflow-hidden bg-[#1B4332] hover:bg-[#143326] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-xs py-2.5 px-4 rounded-xl transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight disabled:opacity-40 disabled:cursor-not-allowed';
      case 'ghost':
        return 'min-w-0 max-w-full min-h-[40px] overflow-hidden bg-[#EFECE4] hover:bg-[#E5E1D6] dark:bg-[#18211C] dark:hover:bg-[#222E27] text-[#1A241E] dark:text-stone-200 font-semibold text-xs px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5';
      case 'primary':
      default:
        return 'min-w-0 max-w-full min-h-[46px] overflow-hidden bg-[#1B4332] hover:bg-[#143326] dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-stone-950 text-white font-sans font-bold text-xs px-6 py-3 rounded-xl shadow-xs transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
    }
  }

  // 6. AMBER Archetype (Precision Craft Studio — Light Alabaster & Dark Obsidian)
  if (norm === 'AMBER' || norm === '7') {
    switch (variant) {
      case 'secondary':
      case 'outline':
        return 'min-w-0 max-w-full min-h-[44px] overflow-hidden bg-white dark:bg-[#181612] hover:bg-amber-50 dark:hover:bg-[#242019] text-stone-900 dark:text-amber-200 font-semibold text-xs px-5 py-2.5 rounded-xl border border-[#E7E2D8] dark:border-amber-500/30 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
      case 'product':
        return 'w-full min-w-0 max-w-full min-h-[44px] overflow-hidden bg-stone-900 hover:bg-stone-950 dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-100 dark:text-stone-950 font-semibold text-xs py-2.5 px-4 rounded-xl border border-stone-800 dark:border-amber-400 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight disabled:opacity-40 disabled:cursor-not-allowed';
      case 'ghost':
        return 'min-w-0 max-w-full min-h-[40px] overflow-hidden bg-amber-100/70 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-300 font-semibold text-xs px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5';
      case 'primary':
      default:
        return 'min-w-0 max-w-full min-h-[46px] overflow-hidden bg-[#B45309] hover:bg-[#92400E] dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-stone-950 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
    }
  }

  // 7. ROYAL / SAFFRON Archetype (Royal Court Saffron & Burnished Garnet)
  if (norm === 'ROYAL' || norm === 'SAFFRON' || norm === '8') {
    switch (variant) {
      case 'secondary':
      case 'outline':
        return 'min-w-0 max-w-full min-h-[44px] overflow-hidden bg-white dark:bg-[#1E1713] hover:bg-amber-50 dark:hover:bg-[#2A201A] text-[#4A1C1A] dark:text-amber-300 font-serif font-semibold text-xs px-5 py-2.5 rounded-xl border border-[#E9DFD3] dark:border-amber-500/35 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
      case 'product':
        return 'w-full min-w-0 max-w-full min-h-[44px] overflow-hidden bg-[#4A1C1A] hover:bg-[#381412] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-100 dark:text-stone-950 font-semibold text-xs tracking-wide py-2.5 px-4 rounded-xl border border-amber-700/40 shadow-xs transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight disabled:opacity-40 disabled:cursor-not-allowed';
      case 'ghost':
        return 'min-w-0 max-w-full min-h-[40px] overflow-hidden bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-[#78350F] dark:text-amber-300 font-semibold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5';
      case 'primary':
      default:
        return 'min-w-0 max-w-full min-h-[46px] overflow-hidden bg-[#B45309] hover:bg-[#92400E] dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-stone-950 text-white font-bold text-xs px-6 py-3 rounded-xl tracking-wider uppercase shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
    }
  }

  // 8. OCEAN Archetype (Coastal Mineral & Aegean Slate)
  if (norm === 'OCEAN' || norm === 'OCEAN_BREEZE' || norm === '9') {
    switch (variant) {
      case 'secondary':
      case 'outline':
        return 'min-w-0 max-w-full min-h-[44px] overflow-hidden bg-white dark:bg-[#0F1F2B] hover:bg-sky-50 dark:hover:bg-[#162C3D] text-sky-900 dark:text-sky-200 font-semibold text-xs px-5 py-2.5 rounded-xl border border-[#DCE8F2] dark:border-sky-800/60 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
      case 'product':
        return 'w-full min-w-0 max-w-full min-h-[44px] overflow-hidden bg-[#0369A1] hover:bg-[#075985] dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-xs transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight disabled:opacity-40 disabled:cursor-not-allowed';
      case 'ghost':
        return 'min-w-0 max-w-full min-h-[40px] overflow-hidden bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-900 dark:text-sky-200 font-semibold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5';
      case 'primary':
      default:
        return 'min-w-0 max-w-full min-h-[46px] overflow-hidden bg-[#0369A1] hover:bg-[#075985] dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
    }
  }

  // 9. VINTAGE Archetype (Heritage Apothecary & Curated Press)
  if (norm === 'VINTAGE' || norm === 'VINTAGE_HERB' || norm === 'VINTAGE_APOTHECARY' || norm === '10') {
    switch (variant) {
      case 'secondary':
      case 'outline':
        return 'min-w-0 max-w-full min-h-[44px] overflow-hidden bg-white dark:bg-[#211A14] hover:bg-[#F3ECE0] dark:hover:bg-[#2C221A] text-[#451A03] dark:text-amber-200 font-serif font-semibold text-xs px-5 py-2.5 rounded-none border border-[#D4C7B0] dark:border-amber-800/50 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
      case 'product':
        return 'w-full min-w-0 max-w-full min-h-[44px] overflow-hidden bg-[#78350F] hover:bg-[#5C280B] dark:bg-amber-600 dark:hover:bg-amber-500 text-amber-50 dark:text-stone-950 font-serif font-semibold text-xs tracking-wide py-2.5 px-4 rounded-none border border-[#78350F] dark:border-amber-500 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight disabled:opacity-40 disabled:cursor-not-allowed';
      case 'ghost':
        return 'min-w-0 max-w-full min-h-[40px] overflow-hidden bg-[#F3ECE0] hover:bg-[#E7DEC9] dark:bg-stone-800 dark:hover:bg-stone-700 text-[#451A03] dark:text-amber-200 font-serif font-semibold text-xs px-3.5 py-2 rounded-none border border-[#E2D9C8] dark:border-stone-700 transition-all cursor-pointer flex items-center justify-center gap-1.5';
      case 'primary':
      default:
        return 'min-w-0 max-w-full min-h-[46px] overflow-hidden bg-[#451A03] hover:bg-[#2C1002] dark:bg-amber-500 dark:hover:bg-amber-400 text-amber-50 dark:text-stone-950 font-serif font-bold text-xs px-6 py-3 rounded-none tracking-[0.12em] uppercase border border-[#78350F] shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
    }
  }

  // DEFAULT / EMERALD / GROCERY Archetype (Fresh Organic Market)
  switch (variant) {
    case 'secondary':
    case 'outline':
      return 'min-w-0 max-w-full min-h-[44px] overflow-hidden bg-white dark:bg-[#131D1B] hover:bg-emerald-50 dark:hover:bg-[#1A2926] text-emerald-900 dark:text-emerald-200 font-semibold text-xs px-5 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
    case 'product':
      return 'w-full min-w-0 max-w-full min-h-[44px] overflow-hidden bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-xs tracking-wide py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight disabled:opacity-50 disabled:cursor-not-allowed';
    case 'ghost':
      return 'min-w-0 max-w-full min-h-[40px] overflow-hidden bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-semibold text-xs px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5';
    case 'primary':
    default:
      return 'min-w-0 max-w-full min-h-[46px] overflow-hidden bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 text-center leading-tight';
  }
}
