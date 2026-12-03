import React from 'react';
import { Star, ShieldCheck, Quote } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { getIndustryProfile } from '../../../data/industry-profiles/storefrontProfiles';
import { generateIndustryTestimonials } from '../../../utils/industry/industrySeedHelpers';
import { usePublicTranslation } from '../../../utils/translations';
import { getDynamicGridColsClass } from '../homeGridHelpers';
import { getHomeSectionVisibilityClass, isHomeSectionVisibleAnywhere } from '../../../utils/storefrontLayoutConfig';

interface StorefrontTestimonialsProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  layout?: string;
  className?: string;
}

export function StorefrontTestimonials({ db, renderLocal, layout = 'emerald', className = '' }: StorefrontTestimonialsProps) {
  const { t } = usePublicTranslation(undefined, renderLocal);
  if (!isHomeSectionVisibleAnywhere(db.config, 'testimonials')) return null;
  const visibilityClass = getHomeSectionVisibilityClass(db.config, 'testimonials', 'block');

  const norm = (layout || '').toLowerCase();

  const isMinimalist = norm === 'minimalist' || norm === '2';
  const isVintage = norm === 'vintage' || norm === 'vintage_herb' || norm === '10';
  const isAmber = norm === 'amber' || norm === '7';
  const isRoyal = norm === 'royal' || norm === 'saffron' || norm === '8';
  const isOcean = norm === 'ocean' || norm === 'ocean_breeze' || norm === '9';
  const isNordic = norm === 'nordic' || norm === '6';
  const isSpice = norm === 'spice' || norm === 'editorial' || norm === '4';
  const isGold = norm === 'gold' || norm === 'boutique' || norm === '5';
  const isSage = norm === 'sage' || norm === 'social' || norm === '3';

  const industryKey = db.config?.industry || 'spices_condiments';
  const profile = getIndustryProfile(industryKey);
  const generatedReviews = generateIndustryTestimonials(profile, db.products || []);

  const hasPersistedTestimonials = Array.isArray(db.config?.testimonials) && db.config.testimonials.length > 0;
  const reviews = (hasPersistedTestimonials ? db.config.testimonials : generatedReviews) || [];

  const hasAnyVerified = reviews.some((r: any) => r.isVerifiedCustomer === true);
  const cleanName = renderLocal(profile?.name) || t('storefront_fallback');

  const defaultTag = hasAnyVerified
    ? `${cleanName} — ${t('verified_reviews_tag')}`
    : t('showcase_testimonials_tag');
  const defaultHeading = hasAnyVerified
    ? `${cleanName} — ${t('verified_reviews_tag')}`
    : `${cleanName} — ${t('showcase_testimonials_heading')}`;
  const defaultSubtitle = t('showcase_testimonials_sub');

  const tag = renderLocal(db.config?.testimonialsTag) || defaultTag;
  const heading = renderLocal(db.config?.testimonialsTitle) || defaultHeading;
  const subtitle = renderLocal(db.config?.testimonialsSubtitle) || defaultSubtitle;

  let sectionBg = 'bg-slate-50/70 dark:bg-[#0B1110] border-t border-slate-200/80 dark:border-[#1E2D29] text-slate-900 dark:text-slate-100';
  let cardBg = 'bg-white dark:bg-[#131D1B] border border-slate-200/80 dark:border-[#1E2D29] rounded-2xl shadow-xs';
  let titleColor = 'text-slate-900 dark:text-white';
  let quoteColor = 'text-slate-600 dark:text-slate-300';
  let tagColor = 'text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60';

  if (isMinimalist) {
    sectionBg = 'bg-[#FAFAFA] dark:bg-[#09090B] border-t border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-zinc-50';
    cardBg = 'bg-white dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 rounded-none';
    titleColor = 'text-zinc-950 dark:text-white font-serif';
    quoteColor = 'text-zinc-600 dark:text-zinc-300 text-xs';
    tagColor = 'text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-mono';
  } else if (isVintage) {
    sectionBg = 'bg-[#FAF6EE] dark:bg-[#16110D] border-t border-[#E2D9C8] dark:border-[#33281F] text-stone-900 dark:text-amber-50';
    cardBg = 'bg-white dark:bg-[#211A14] border border-[#D4C7B0] dark:border-[#33281F] rounded-none';
    titleColor = 'text-stone-900 dark:text-amber-100 font-serif';
    quoteColor = 'text-[#5C4D42] dark:text-stone-300 font-serif italic text-xs';
    tagColor = 'text-[#78350F] dark:text-amber-300 border border-[#D4C7B0] dark:border-amber-800/50 font-serif';
  } else if (isAmber) {
    sectionBg = 'bg-[#FCFBF7] dark:bg-[#0D0C0A] border-t border-[#E7E2D8] dark:border-[#2F291E] text-stone-900 dark:text-amber-50';
    cardBg = 'bg-white dark:bg-[#181612] border border-[#E7E2D8] dark:border-amber-500/20 rounded-2xl shadow-xs';
    titleColor = 'text-stone-900 dark:text-amber-50 font-serif';
    quoteColor = 'text-stone-600 dark:text-stone-300 text-xs';
    tagColor = 'text-[#B45309] dark:text-amber-300 border border-amber-200 dark:border-amber-700/50 font-semibold';
  } else if (isRoyal) {
    sectionBg = 'bg-[#FDFBF7] dark:bg-[#140F0C] border-t border-[#E9DFD3] dark:border-[#33261E] text-[#241712] dark:text-amber-50';
    cardBg = 'bg-white dark:bg-[#1E1713] border border-[#E9DFD3] dark:border-amber-500/20 rounded-2xl shadow-xs';
    titleColor = 'text-[#241712] dark:text-amber-50 font-serif';
    quoteColor = 'text-[#6D4C3D] dark:text-stone-300 text-xs font-serif';
    tagColor = 'text-[#78350F] dark:text-amber-300 border border-[#E9DFD3] dark:border-amber-700/50';
  } else if (isOcean) {
    sectionBg = 'bg-[#F5F9FC] dark:bg-[#08131B] border-t border-[#DCE8F2] dark:border-[#1B3345] text-slate-900 dark:text-sky-50';
    cardBg = 'bg-white dark:bg-[#0F1F2B] border border-[#DCE8F2] dark:border-[#1B3345] rounded-2xl shadow-xs';
    titleColor = 'text-slate-900 dark:text-sky-50 font-sans';
    quoteColor = 'text-slate-600 dark:text-slate-300 text-xs';
    tagColor = 'text-[#0369A1] dark:text-sky-300 border border-[#DCE8F2] dark:border-sky-800/50';
  } else if (isNordic) {
    sectionBg = 'bg-[#F7F5F0] dark:bg-[#111613] border-t border-[#E2DFD7] dark:border-[#26342C] text-[#1A241E] dark:text-stone-100';
    cardBg = 'bg-white dark:bg-[#18211C] border border-[#E2DFD7] dark:border-[#26342C] rounded-2xl shadow-xs';
    titleColor = 'text-[#1A241E] dark:text-stone-100 font-serif';
    quoteColor = 'text-[#4B5E54] dark:text-stone-300 text-xs';
    tagColor = 'text-[#1B4332] dark:text-emerald-300 border border-[#E2DFD7] dark:border-[#26342C]';
  } else if (isSpice) {
    sectionBg = 'bg-[#FDFBF7] dark:bg-[#15100D] border-t border-[#EAE0D2] dark:border-[#35271E] text-[#2D1A0E] dark:text-amber-50';
    cardBg = 'bg-white dark:bg-[#1F1813] border border-[#EAE0D2] dark:border-[#35271E] rounded-2xl shadow-xs';
    titleColor = 'text-[#2D1A0E] dark:text-amber-50 font-serif';
    quoteColor = 'text-[#6B4C35] dark:text-stone-300 text-xs font-serif italic';
    tagColor = 'text-[#92400E] dark:text-amber-300 border border-[#EAE0D2] dark:border-amber-800/50';
  } else if (isGold) {
    sectionBg = 'bg-[#FAF8F5] dark:bg-[#11100E] border-t border-stone-200 dark:border-[#2E2A26] text-stone-900 dark:text-stone-50';
    cardBg = 'bg-white dark:bg-[#1C1917] border border-stone-200 dark:border-[#2E2A26] rounded-2xl shadow-xs';
    titleColor = 'text-stone-900 dark:text-amber-100 font-serif';
    quoteColor = 'text-stone-600 dark:text-stone-300 text-xs';
    tagColor = 'text-[#B45309] dark:text-amber-300 border border-stone-200 dark:border-amber-500/30';
  } else if (isSage) {
    sectionBg = 'bg-[#F7F9F7] dark:bg-[#0D1512] border-t border-[#D8E4DD] dark:border-[#1E3028] text-[#11221B] dark:text-stone-100';
    cardBg = 'bg-white dark:bg-[#14221C] border border-[#D8E4DD] dark:border-[#1E3028] rounded-2xl shadow-xs';
    titleColor = 'text-[#11221B] dark:text-stone-100 font-sans';
    quoteColor = 'text-[#4A6358] dark:text-stone-300 text-xs';
    tagColor = 'text-[#14533C] dark:text-emerald-300 border border-[#D8E4DD] dark:border-emerald-800/60';
  }

  return (
    <section className={`${visibilityClass} py-6 sm:py-16 ${sectionBg} text-left no-print ${className}`.trim()}>
      <div className="max-w-7xl mx-auto px-4 space-y-4 sm:space-y-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-2 sm:gap-4 border-b pb-3 sm:pb-4 border-black/10 dark:border-white/10">
          <div>
            <div className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.16em] mb-2 opacity-75">
              <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--color-primary, #059669)' }} />
              <span>{tag}</span>
            </div>
            <h3 className={`text-lg sm:text-3xl font-bold tracking-tight ${titleColor}`}>
              {heading}
            </h3>
            <p className="hidden sm:block text-xs opacity-75 mt-1 max-w-xl">
              {subtitle}
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 bg-black/[0.03] dark:bg-white/[0.04] px-4 py-2 rounded-xl border border-black/10 dark:border-white/10">
            <div className="flex text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-500" />
              ))}
            </div>
            <span className="text-xs font-bold font-mono tabular-nums">
              {hasAnyVerified ? '4.96 / 5.0 (Verified Orders)' : 'Quality Guarantee'}
            </span>
          </div>
        </div>

        <div className={`flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 -mx-4 px-4 scrollbar-none md:mx-0 md:px-0 md:pb-0 md:grid ${getDynamicGridColsClass(reviews.length, 3)} md:gap-6`}>
          {reviews.map((rev: any) => (
            <div
              key={rev.id}
              className={`w-[78vw] max-w-[292px] shrink-0 snap-start md:w-full md:max-w-none p-4 sm:p-6 flex flex-col justify-between space-y-3 sm:space-y-4 transition-all duration-300 hover:shadow-md ${cardBg}`}
            >
              <div className="space-y-2 sm:space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex text-amber-400">
                    {[...Array(rev.rating || 5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="text-[10px] opacity-60 font-mono">{rev.date || 'Recent'}</span>
                </div>
                <div className="relative">
                  <Quote className="w-5 h-5 sm:w-6 sm:h-6 opacity-15 absolute -top-1.5 sm:-top-2 -left-1" />
                  <p className={`relative z-10 leading-relaxed pt-1.5 sm:pt-2 line-clamp-3 sm:line-clamp-none ${quoteColor}`}>
                    "{typeof rev.text === 'object' ? renderLocal(rev.text) : rev.text}"
                  </p>
                </div>
              </div>

              <div className="pt-2.5 sm:pt-4 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="text-xs font-bold truncate">{typeof rev.name === 'object' ? renderLocal(rev.name) : rev.name}</h4>
                  <div className="flex items-center gap-1.5 text-[10px] opacity-75 truncate">
                    <span className="font-medium truncate">{typeof rev.location === 'object' ? renderLocal(rev.location) : rev.location}</span>
                    <span>•</span>
                    <span className="font-semibold truncate" style={{ color: 'var(--color-primary, #059669)' }}>
                      {typeof rev.role === 'object' ? renderLocal(rev.role) : (rev.isVerifiedCustomer ? 'Verified Customer' : 'Partner Showcase')}
                    </span>
                  </div>
                </div>
                <span className={`text-[9px] px-2 py-0.5 ${isMinimalist || isVintage ? 'rounded-none' : 'rounded-md'} font-semibold uppercase tracking-wider shrink-0 ${tagColor}`}>
                  {rev.isVerifiedCustomer ? t('verified_order_badge') : t('showcase_review_badge')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
