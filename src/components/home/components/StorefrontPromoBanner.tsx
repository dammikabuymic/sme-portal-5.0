import React, { useState } from 'react';
import { Tag, Sparkles, Check, ArrowRight, Copy, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { getHomeIndustryContent } from '../homeIndustryHelpers';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode } from '../../../utils/lowBandwidthHelper';
import { usePublicTranslation } from '../../../utils/translations';
import { sanitizeImageUrl } from '../../../utils/image/imagePlaceholder';
import { getActiveHomePromotionalBanners } from '../../../utils/bannerQuota';
import { getHomeSectionVisibilityClass, isHomeSectionVisibleAnywhere } from '../../../utils/storefrontLayoutConfig';

interface StorefrontPromoBannerProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  setActivePage?: (page: any) => void;
  layout?: string;
  primaryColor?: string;
  className?: string;
}

export function StorefrontPromoBanner({
  db,
  renderLocal,
  setActivePage,
  layout = 'emerald',
  primaryColor = '#047857',
  className = ''
}: StorefrontPromoBannerProps) {
  const [copied, setCopied] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const { t } = usePublicTranslation(undefined, renderLocal);

  if (!isHomeSectionVisibleAnywhere(db.config, 'promoBanner')) return null;
  const visibilityClass = getHomeSectionVisibilityClass(db.config, 'promoBanner', 'block');

  const indContent = getHomeIndustryContent(db, renderLocal);
  const activeBanners = getActiveHomePromotionalBanners(db.announcements, db.config);
  const hasAnnouncements = activeBanners.length > 0;
  const currentBanner = hasAnnouncements ? activeBanners[slideIndex % activeBanners.length] : null;

  const couponCode = currentBanner?.couponCode || db.coupons?.[0]?.code || 'WELCOME10';
  const tag = currentBanner
    ? (renderLocal(currentBanner.badge) || 'SPECIAL PROMOTION')
    : (renderLocal(db.config.homePromoBannerTag) || t('newsletter_promo_tag'));
  const title = currentBanner
    ? (renderLocal(currentBanner.title) || renderLocal(db.config.homePromoBannerTitle) || t('newsletter_promo_title'))
    : (renderLocal(db.config.homePromoBannerTitle) || t('newsletter_promo_title'));
  const subtitle = currentBanner
    ? (renderLocal(currentBanner.subtitle) || renderLocal(currentBanner.message) || renderLocal(db.config.homePromoBannerSubtitle) || t('newsletter_promo_desc'))
    : (renderLocal(db.config.homePromoBannerSubtitle) || t('newsletter_promo_desc'));
  const btnText = currentBanner
    ? (renderLocal(currentBanner.ctaText) || renderLocal(db.config.homePromoBannerBtnText) || t('newsletter_promo_btn'))
    : (renderLocal(db.config.homePromoBannerBtnText) || t('newsletter_promo_btn'));
  const linkUrl = currentBanner?.linkUrl;
  const bannerNote = indContent.promoBannerNote;

  const norm = (layout || '').toLowerCase();
  const isSharp = norm === 'minimalist' || norm === '2' || norm === 'vintage' || norm === '10';
  const isSerif = norm === 'spice' || norm === '4' || norm === 'gold' || norm === '5' || norm === 'royal' || norm === '8' || norm === 'vintage' || norm === '10';

  const defaultBgByLayout =
    norm === 'minimalist' || norm === '2' ? 'bg-zinc-950 border-zinc-800' :
    norm === 'vintage' || norm === '10' ? 'bg-[#211812] border-amber-800/40' :
    norm === 'royal' || norm === '8' ? 'bg-[#26130F] border-amber-500/30' :
    norm === 'ocean' || norm === '9' ? 'bg-[#082438] border-sky-700/40' :
    norm === 'nordic' || norm === '6' ? 'bg-[#162E23] border-emerald-800/40' :
    norm === 'sage' || norm === '3' ? 'bg-[#123B2B] border-emerald-700/40' :
    norm === 'spice' || norm === '4' ? 'bg-[#361D10] border-amber-700/40' :
    norm === 'gold' || norm === '5' || norm === 'amber' || norm === '7' ? 'bg-[#171410] border-amber-500/30' :
    'bg-[#063B2B] border-emerald-800/40';

  const rawGradient = currentBanner?.bgGradient;
  const gradientClass = rawGradient
    ? (rawGradient.startsWith('bg-') ? `${rawGradient} border-white/15` : `bg-gradient-to-r ${rawGradient} border-white/15`)
    : defaultBgByLayout;

  const promoBg = sanitizeImageUrl(currentBanner?.bannerImage) ||
    sanitizeImageUrl(db.config.homePromoBannerImg) ||
    sanitizeImageUrl(indContent.defaults?.homePromoBannerImg) ||
    sanitizeImageUrl(indContent.heroImage);

  const handleCopyCoupon = () => {
    navigator.clipboard.writeText(couponCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    });
  };

  const isExternalLink = Boolean(linkUrl && /^https?:\/\//i.test(linkUrl));

  const handleCtaClick = () => {
    const trimmed = (linkUrl || '').trim();
    if (trimmed) {
      if (trimmed.startsWith('#')) {
        const target = document.querySelector(trimmed);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      if (trimmed === 'home' || trimmed === '/' || trimmed.includes('page=home')) {
        setActivePage?.('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (trimmed.includes('about')) {
        setActivePage?.('about');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (trimmed.includes('contact')) {
        setActivePage?.('contact');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (trimmed.startsWith('/category/') || trimmed.includes('catalog') || trimmed.includes('shop')) {
        setActivePage?.('shop');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }
    setActivePage?.('shop');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className={`${visibilityClass} max-w-7xl mx-auto px-4 text-left no-print ${className}`.trim()} data-testid="storefront-promo-banner-section">
      <div className={`relative ${isSharp ? 'rounded-none' : 'rounded-2xl sm:rounded-3xl'} overflow-hidden ${gradientClass} text-white p-5 sm:p-10 lg:p-12 border shadow-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 sm:gap-8 transition-all duration-300`}>
        {promoBg && !getIsLowBandwidthMode() && (
          <div className="absolute inset-0 z-0 opacity-15 pointer-events-none">
            <img
              src={getOptimizedImageUrl(promoBg, title, false, 1200)}
              srcSet={getOptimizedSrcSet(promoBg, title, false, [640, 1200])}
              sizes="(max-width: 1280px) 100vw, 1280px"
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="space-y-2.5 sm:space-y-4 relative z-10 max-w-2xl min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="inline-flex items-center gap-1.5 text-amber-300 text-[10px] sm:text-[11px] font-mono font-semibold uppercase tracking-[0.16em]">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate max-w-[200px]">{tag}</span>
            </div>

            {/* Multi-banner carousel navigation when upgraded quota allows multiple banners */}
            {activeBanners.length > 1 && (
              <div className={`inline-flex items-center gap-1.5 bg-black/40 backdrop-blur-xs px-2.5 py-1 ${isSharp ? 'rounded-none' : 'rounded-full'} border border-white/15 text-xs`}>
                <button
                  type="button"
                  onClick={() => setSlideIndex((prev) => (prev > 0 ? prev - 1 : activeBanners.length - 1))}
                  className="p-1 rounded-full hover:bg-white/20 transition text-white/80 hover:text-white cursor-pointer"
                  title="Previous promotional banner"
                  aria-label="Previous promotional banner"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <div className="flex items-center gap-1 px-1">
                  {activeBanners.map((b, idx) => (
                    <button
                      key={b.id || idx}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      title={`Banner ${idx + 1}: ${renderLocal(b.title)}`}
                      aria-label={`Go to promotional banner ${idx + 1}`}
                      className={`h-1.5 transition-all rounded-full cursor-pointer ${
                        (slideIndex % activeBanners.length) === idx
                          ? 'w-5 bg-amber-400'
                          : 'w-1.5 bg-white/40 hover:bg-white/70'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSlideIndex((prev) => (prev + 1) % activeBanners.length)}
                  className="p-1 rounded-full hover:bg-white/20 transition text-white/80 hover:text-white cursor-pointer"
                  title="Next promotional banner"
                  aria-label="Next promotional banner"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <h3 className={`text-xl sm:text-4xl font-bold tracking-tight leading-tight text-white break-words ${isSerif ? 'font-serif' : ''}`}>
            {title}
          </h3>

          <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-xl break-words line-clamp-2 sm:line-clamp-none">
            {subtitle}
          </p>

          {/* Coupon Code */}
          {couponCode && (
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-0.5 sm:pt-2">
              <div
                onClick={handleCopyCoupon}
                className={`inline-flex items-center gap-2 sm:gap-2.5 bg-white/10 hover:bg-white/15 px-3 py-1.5 sm:px-4 sm:py-2 ${isSharp ? 'rounded-none' : 'rounded-xl'} border border-white/20 cursor-pointer transition select-none group max-w-full`}
                title="Click to copy coupon code"
              >
                <Tag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
                <div className="text-left min-w-0">
                  <span className="text-[9px] text-white/70 uppercase font-mono block truncate">{t('voucher_code')}</span>
                  <span className="text-xs font-mono font-bold tracking-widest text-white truncate block">{couponCode}</span>
                </div>
                <button
                  type="button"
                  aria-label="Copy coupon code"
                  className="ml-1 sm:ml-2 p-1 rounded-md bg-white/10 group-hover:bg-white/20 transition text-amber-300 cursor-pointer shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              {copied && (
                <span className="text-xs font-bold text-emerald-300 animate-fade-in flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> {t('copied_clipboard')}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="relative z-10 shrink-0 w-full lg:w-auto flex flex-col sm:flex-row lg:flex-col gap-2 sm:gap-3">
          {isExternalLink ? (
            <a
              href={linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={btnText}
              className={`w-full sm:w-auto min-w-0 min-h-[44px] sm:min-h-[48px] bg-white hover:bg-amber-50 text-slate-950 font-bold text-xs px-6 py-3 sm:px-8 sm:py-3.5 ${isSharp ? 'rounded-none' : 'rounded-xl'} uppercase tracking-wider transition cursor-pointer shadow-md flex items-center justify-center gap-2 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
            >
              <span className="truncate max-w-[240px]">{btnText}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </a>
          ) : (
            <button
              type="button"
              onClick={handleCtaClick}
              title={btnText}
              className={`w-full sm:w-auto min-w-0 min-h-[44px] sm:min-h-[48px] bg-white hover:bg-amber-50 text-slate-950 font-bold text-xs px-6 py-3 sm:px-8 sm:py-3.5 ${isSharp ? 'rounded-none' : 'rounded-xl'} uppercase tracking-wider transition cursor-pointer shadow-md flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
            >
              <span className="truncate max-w-[240px]">{btnText}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}
          <div className="hidden sm:flex items-center justify-center gap-2 text-[10px] text-white/70 font-mono">
            <Clock className="w-3 h-3 shrink-0" />
            <span className="truncate">{bannerNote}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
