import React from 'react';
import { Truck, ShieldCheck, Award, Clock, RefreshCw, HeartHandshake, Leaf } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { getIndustryContentDefaults } from '../../../data/industry-profiles/industryContentDefaults';
import { getIndustryProfile } from '../../../data/industry-profiles/storefrontProfiles';
import { usePublicTranslation } from '../../../utils/translations';
import { getDynamicGridColsClass } from '../homeGridHelpers';
import { getHomeSectionVisibilityClass, isHomeSectionVisibleAnywhere } from '../../../utils/storefrontLayoutConfig';

interface StorefrontTrustPillarsProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  layout?: string;
  className?: string;
}

export function StorefrontTrustPillars({ db, renderLocal, layout = 'emerald', className = '' }: StorefrontTrustPillarsProps) {
  const { t } = usePublicTranslation(undefined, renderLocal);
  if (!isHomeSectionVisibleAnywhere(db.config, 'trustPillars')) return null;
  const visibilityClass = getHomeSectionVisibilityClass(db.config, 'trustPillars', 'block');

  const norm = (layout || '').toLowerCase();

  const isMinimalist = norm === 'minimalist' || norm === '2';
  const isNordic = norm === 'nordic' || norm === '6';
  const isAmber = norm === 'amber' || norm === '7';
  const isRoyal = norm === 'royal' || norm === 'saffron' || norm === '8';
  const isOcean = norm === 'ocean' || norm === 'ocean_breeze' || norm === '9';
  const isVintage = norm === 'vintage' || norm === 'vintage_herb' || norm === '10';
  const isSpice = norm === 'spice' || norm === 'editorial' || norm === '4';
  const isGold = norm === 'gold' || norm === 'boutique' || norm === '5';
  const isSage = norm === 'sage' || norm === 'social' || norm === '3';

  const industryKey = db.config?.industry || 'spices_condiments';
  const defaults = getIndustryContentDefaults(industryKey);
  const profile = getIndustryProfile(industryKey);
  const industryName = renderLocal(profile?.name) || t('storefront_fallback');

  const defaultPillars = [
    {
      id: 'delivery',
      icon: 'Truck',
      title: t('pillar_delivery_title'),
      desc: t('pillar_delivery_desc')
    },
    {
      id: 'quality',
      icon: 'Award',
      title: t('pillar_quality_title').replace('{industry}', industryName),
      desc: t('pillar_quality_desc').replace('{industry}', industryName.toLowerCase())
    },
    {
      id: 'security',
      icon: 'ShieldCheck',
      title: t('pillar_security_title'),
      desc: t('pillar_security_desc')
    },
    {
      id: 'support',
      icon: 'HeartHandshake',
      title: t('pillar_support_title'),
      desc: t('pillar_support_desc')
    }
  ];

  const rawPillars = (Array.isArray(db.config.trustPillars) && db.config.trustPillars.length > 0)
    ? db.config.trustPillars
    : (defaults?.trustPillars && defaults.trustPillars.length > 0)
    ? defaults.trustPillars
    : defaultPillars;

  const getPillarIcon = (iconName?: string) => {
    switch (iconName) {
      case 'Award': return Award;
      case 'ShieldCheck': return ShieldCheck;
      case 'Heart':
      case 'HeartHandshake': return HeartHandshake;
      case 'Clock': return Clock;
      case 'Leaf': return Leaf;
      case 'Truck':
      default:
        return Truck;
    }
  };

  const pillars = rawPillars.map((pillar: any) => ({
    id: pillar.id,
    icon: typeof pillar.icon === 'function' ? pillar.icon : getPillarIcon(pillar.icon),
    title: typeof pillar.title === 'string' ? pillar.title : renderLocal(pillar.title),
    desc: typeof pillar.desc === 'string' ? pillar.desc : renderLocal(pillar.desc)
  }));

  // Pick theme-specific container & card styles with full light/dark parity
  let containerBg = 'bg-white/90 dark:bg-[#0B1110] border-y border-slate-200/80 dark:border-[#1E2D29]';
  let cardBg = 'bg-slate-50/80 dark:bg-[#131D1B] border border-slate-200/70 dark:border-[#1E2D29] rounded-2xl';
  let iconBg = 'bg-emerald-100/90 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 rounded-xl';
  let titleColor = 'text-slate-900 dark:text-slate-100';
  let descColor = 'text-slate-600 dark:text-slate-400 text-xs';

  if (isMinimalist) {
    containerBg = 'bg-[#FAFAFA] dark:bg-[#09090B] border-y border-zinc-200 dark:border-zinc-800';
    cardBg = 'bg-white dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 rounded-none';
    iconBg = 'bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 rounded-none';
    titleColor = 'text-zinc-950 dark:text-zinc-50 font-sans uppercase tracking-wider';
    descColor = 'text-zinc-600 dark:text-zinc-400 text-xs';
  } else if (isVintage) {
    containerBg = 'bg-[#FAF6EE] dark:bg-[#16110D] border-y border-[#E2D9C8] dark:border-[#33281F]';
    cardBg = 'bg-white dark:bg-[#211A14] border border-[#D4C7B0] dark:border-[#33281F] rounded-none';
    iconBg = 'bg-[#F3ECE0] dark:bg-amber-950/60 text-[#78350F] dark:text-amber-300 border border-[#D4C7B0] dark:border-amber-800/40 rounded-none';
    titleColor = 'text-stone-900 dark:text-amber-100 font-serif';
    descColor = 'text-[#5C4D42] dark:text-stone-400 font-serif text-xs';
  } else if (isAmber) {
    containerBg = 'bg-[#FCFBF7] dark:bg-[#0D0C0A] border-y border-[#E7E2D8] dark:border-[#2F291E]';
    cardBg = 'bg-white dark:bg-[#181612] border border-[#E7E2D8] dark:border-amber-500/20 rounded-2xl';
    iconBg = 'bg-amber-100 dark:bg-amber-500/15 text-[#B45309] dark:text-amber-400 rounded-xl';
    titleColor = 'text-stone-900 dark:text-amber-50 font-bold';
    descColor = 'text-stone-600 dark:text-stone-400 text-xs';
  } else if (isRoyal) {
    containerBg = 'bg-[#FDFBF7] dark:bg-[#140F0C] border-y border-[#E9DFD3] dark:border-[#33261E]';
    cardBg = 'bg-white dark:bg-[#1E1713] border border-[#E9DFD3] dark:border-amber-500/20 rounded-2xl';
    iconBg = 'bg-amber-100/80 dark:bg-amber-500/15 text-[#4A1C1A] dark:text-amber-300 border border-amber-200 dark:border-amber-500/25 rounded-xl';
    titleColor = 'text-[#241712] dark:text-amber-50 font-serif font-bold';
    descColor = 'text-[#6D4C3D] dark:text-stone-400 text-xs';
  } else if (isOcean) {
    containerBg = 'bg-[#F5F9FC] dark:bg-[#08131B] border-y border-[#DCE8F2] dark:border-[#1B3345]';
    cardBg = 'bg-white dark:bg-[#0F1F2B] border border-[#DCE8F2] dark:border-[#1B3345] rounded-2xl';
    iconBg = 'bg-sky-100 dark:bg-sky-500/15 text-[#0369A1] dark:text-sky-300 rounded-xl';
    titleColor = 'text-slate-900 dark:text-sky-50 font-bold';
    descColor = 'text-slate-600 dark:text-slate-400 text-xs';
  } else if (isNordic) {
    containerBg = 'bg-[#F7F5F0] dark:bg-[#111613] border-y border-[#E2DFD7] dark:border-[#26342C]';
    cardBg = 'bg-white dark:bg-[#18211C] border border-[#E2DFD7] dark:border-[#26342C] rounded-2xl';
    iconBg = 'bg-[#EAE6DC] dark:bg-emerald-950/60 text-[#1B4332] dark:text-emerald-300 rounded-xl';
    titleColor = 'text-[#1A241E] dark:text-stone-100 font-serif font-bold';
    descColor = 'text-[#4B5E54] dark:text-stone-400 text-xs';
  } else if (isSpice) {
    containerBg = 'bg-[#FDFBF7] dark:bg-[#15100D] border-y border-[#EAE0D2] dark:border-[#35271E]';
    cardBg = 'bg-white dark:bg-[#1F1813] border border-[#EAE0D2] dark:border-[#35271E] rounded-2xl';
    iconBg = 'bg-amber-100/90 dark:bg-amber-950/60 text-[#92400E] dark:text-amber-300 rounded-xl';
    titleColor = 'text-[#2D1A0E] dark:text-amber-50 font-serif font-bold';
    descColor = 'text-[#6B4C35] dark:text-stone-400 text-xs font-serif';
  } else if (isGold) {
    containerBg = 'bg-[#FAF8F5] dark:bg-[#11100E] border-y border-stone-200 dark:border-[#2E2A26]';
    cardBg = 'bg-white dark:bg-[#1C1917] border border-stone-200 dark:border-[#2E2A26] rounded-2xl';
    iconBg = 'bg-amber-100/80 dark:bg-amber-500/15 text-[#B45309] dark:text-amber-400 rounded-xl';
    titleColor = 'text-stone-900 dark:text-stone-50 font-serif font-bold';
    descColor = 'text-stone-600 dark:text-stone-400 text-xs';
  } else if (isSage) {
    containerBg = 'bg-[#F7F9F7] dark:bg-[#0D1512] border-y border-[#D8E4DD] dark:border-[#1E3028]';
    cardBg = 'bg-white dark:bg-[#14221C] border border-[#D8E4DD] dark:border-[#1E3028] rounded-2xl';
    iconBg = 'bg-[#E5EFE9] dark:bg-emerald-950/60 text-[#14533C] dark:text-emerald-300 rounded-xl';
    titleColor = 'text-[#11221B] dark:text-stone-100 font-bold';
    descColor = 'text-[#4A6358] dark:text-stone-400 text-xs';
  }

  return (
    <section className={`${visibilityClass} py-5 sm:py-12 ${containerBg} no-print ${className}`.trim()}>
      <div className="max-w-7xl mx-auto px-4">
        <div className={`grid ${pillars.length > 1 ? 'grid-cols-2 lg:grid-cols-4' : getDynamicGridColsClass(pillars.length, 4)} gap-2.5 sm:gap-6`}>
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.id}
                className={`p-3 sm:p-5 flex items-center sm:items-start gap-2.5 sm:gap-4 transition-transform duration-200 hover:-translate-y-0.5 ${cardBg}`}
              >
                <div className={`w-9 h-9 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center ${iconBg}`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="space-y-0.5 sm:space-y-1 min-w-0">
                  <h4 className={`text-[11px] sm:text-xs font-bold leading-snug line-clamp-2 sm:line-clamp-none ${titleColor}`}>{pillar.title}</h4>
                  <p className={`hidden sm:block leading-relaxed ${descColor}`}>{pillar.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
