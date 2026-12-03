import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause, ArrowRight } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { LOCAL_PRODUCT_PLACEHOLDER_PATH, sanitizeImageUrl } from '../../../utils/image/imagePlaceholder';
import { getContentWidthClass } from '../../../utils/themeController';
import { getOptimizedImageUrl, getOptimizedSrcSet, getIsLowBandwidthMode } from '../../../utils/lowBandwidthHelper';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';

interface StorefrontHeroSliderProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  setActivePage?: (page: 'home' | 'shop' | 'about' | 'contact') => void;
  layout?: string;
}

export function StorefrontHeroSlider({
  db,
  renderLocal,
  setActivePage,
  layout = 'emerald'
}: StorefrontHeroSliderProps) {
  const slides = (db.config.heroSlides || []).filter((s: any) => s.enabled !== false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Check prefers-reduced-motion media query
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setIsReducedMotion(mediaQuery.matches);
      if (mediaQuery.matches) {
        setIsPlaying(false);
      }
      const listener = (e: MediaQueryListEvent) => {
        setIsReducedMotion(e.matches);
        if (e.matches) setIsPlaying(false);
      };
      mediaQuery.addEventListener?.('change', listener);
      return () => {
        mediaQuery.removeEventListener?.('change', listener);
      };
    }
    return () => {};
  }, []);

  const totalSlides = slides.length;

  const nextSlide = useCallback(() => {
    if (totalSlides === 0) return;
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const prevSlide = useCallback(() => {
    if (totalSlides === 0) return;
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  // Autoplay timer
  useEffect(() => {
    if (isPlaying && !isReducedMotion && totalSlides > 1) {
      timerRef.current = setInterval(nextSlide, 6000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, isReducedMotion, totalSlides, nextSlide]);

  if (totalSlides === 0) {
    return null;
  }

  const footerDefaults = getIndustryFooterDefaults(db.config?.industry, db.config?.title);
  const defaultSlide = footerDefaults.heroSlides?.[currentIndex] || footerDefaults.heroSlides?.[0];
  const activeSlide = slides[currentIndex] || slides[0];
  const slideTitle = renderLocal(activeSlide.title) || renderLocal(defaultSlide?.title) || renderLocal(db.config?.heroSlogan) || 'Featured Collection';
  const slideSubtitle = renderLocal(activeSlide.subtitle) || renderLocal(defaultSlide?.subtitle) || renderLocal(db.config?.tagline) || '';
  const ctaText = renderLocal(activeSlide.ctaText) || renderLocal(defaultSlide?.ctaText) || 'Explore Collection';
  const ctaLink = activeSlide.ctaLink || 'shop';

  const rawBg = activeSlide.bgImage || db.config.heroBannerImage || LOCAL_PRODUCT_PLACEHOLDER_PATH;
  const isImageFailed = failedImages[activeSlide.id || currentIndex];
  const isLowBandwidth = getIsLowBandwidthMode();
  const currentImage = isImageFailed 
    ? LOCAL_PRODUCT_PLACEHOLDER_PATH
    : (sanitizeImageUrl(rawBg) || LOCAL_PRODUCT_PLACEHOLDER_PATH);
  const optimizedHeroSrc = isImageFailed
    ? LOCAL_PRODUCT_PLACEHOLDER_PATH
    : getOptimizedImageUrl(currentImage, slideTitle, isLowBandwidth, 1600);
  const optimizedHeroSrcSet = isImageFailed
    ? undefined
    : getOptimizedSrcSet(currentImage, slideTitle, isLowBandwidth, [640, 1024, 1600]);

  const handleCtaClick = () => {
    if (ctaLink.startsWith('#') || ctaLink.startsWith('http')) {
      if (ctaLink.startsWith('#')) {
        const target = document.querySelector(ctaLink);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      } else {
        const link = document.createElement('a');
        link.href = ctaLink;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.click();
        return;
      }
    }
    if (setActivePage) {
      if (ctaLink.includes('about')) setActivePage('about');
      else if (ctaLink.includes('contact')) setActivePage('contact');
      else setActivePage('shop');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const maxWidthClass = getContentWidthClass(db.config.maxDesktopContentWidth);
  const norm = (layout || '').toLowerCase();
  const isSharp = norm === 'minimalist' || norm === '2' || norm === 'vintage' || norm === '10';
  const isSerif = norm === 'spice' || norm === '4' || norm === 'gold' || norm === '5' || norm === 'royal' || norm === '8' || norm === 'vintage' || norm === '10';

  return (
    <section 
      aria-roledescription="carousel"
      aria-label="Storefront Highlights and Seasonal Features"
      className="relative overflow-hidden bg-slate-950 text-white min-h-[270px] sm:min-h-[480px] lg:min-h-[580px] flex items-center border-b border-white/10"
      onMouseEnter={() => !isReducedMotion && setIsPlaying(false)}
      onMouseLeave={() => !isReducedMotion && setIsPlaying(true)}
    >
      {/* Background Slides with crossfade */}
      <div className="absolute inset-0 z-0">
        <img
          key={activeSlide.id || currentIndex}
          src={optimizedHeroSrc}
          srcSet={optimizedHeroSrcSet}
          sizes="100vw"
          alt={slideTitle}
          onError={() => {
            setFailedImages((prev) => ({ ...prev, [activeSlide.id || currentIndex]: true }));
          }}
          className="w-full h-full object-cover opacity-40 transition-opacity duration-700 ease-in-out scale-105"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-slate-950/40" />
      </div>

      {/* Content Container */}
      <div className={`relative z-10 ${maxWidthClass} px-4 sm:px-6 lg:px-8 py-9 pb-14 sm:py-24`}>
        <div className="max-w-2xl space-y-3 sm:space-y-6 text-left">
          <div className="inline-flex items-center gap-2.5 text-[10px] sm:text-[11px] font-mono font-semibold tracking-[0.18em] uppercase text-white/80">
            <span className="tabular-nums">
              {String(currentIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
            </span>
            <span className="w-4 h-px bg-white/40" aria-hidden="true" />
            <span>{renderLocal(db.config?.title) || 'Featured Highlight'}</span>
          </div>

          <h1 className={`text-2xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.1] ${isSerif ? 'font-serif' : ''}`}>
            {slideTitle}
          </h1>

          <p className="text-xs sm:text-base lg:text-lg text-slate-200/90 leading-relaxed font-sans max-w-xl line-clamp-2 sm:line-clamp-none">
            {slideSubtitle}
          </p>

          <div className="pt-1 sm:pt-2 flex flex-wrap items-center gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={handleCtaClick}
              style={{ backgroundColor: 'var(--color-primary, #059669)' }}
              className={`min-h-[44px] px-5 py-2.5 sm:px-6 sm:py-3.5 hover:brightness-110 text-white font-bold ${isSharp ? 'rounded-none uppercase tracking-[0.12em]' : 'rounded-xl tracking-wide'} shadow-lg transition-all flex items-center gap-2 cursor-pointer focus-visible:ring-2 focus-visible:ring-white text-xs sm:text-sm`}
            >
              <span>{ctaText}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {setActivePage && (
              <button
                type="button"
                onClick={() => setActivePage('about')}
                className={`hidden sm:inline-flex min-h-[44px] px-5 py-3.5 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold ${isSharp ? 'rounded-none uppercase tracking-wider' : 'rounded-xl'} transition cursor-pointer text-xs sm:text-sm items-center`}
              >
                {renderLocal(db.config?.heroBtnSecondary) || 'About Our Story'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Slider Controls (Previous / Next / Pause / Dots) */}
      {totalSlides > 1 && (
        <>
          <div className={`absolute right-3 sm:right-8 bottom-3 sm:bottom-6 z-20 flex items-center gap-1 sm:gap-2 bg-slate-900/80 backdrop-blur-md p-1 sm:p-1.5 ${isSharp ? 'rounded-none' : 'rounded-2xl'} border border-white/15 shadow-lg`}>
            {/* Prev */}
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous slide"
              className={`p-2 ${isSharp ? 'rounded-none' : 'rounded-xl'} text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-white`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Play/Pause */}
            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              aria-label={isPlaying ? 'Pause automatic slide rotation' : 'Start automatic slide rotation'}
              className={`p-2 ${isSharp ? 'rounded-none' : 'rounded-xl'} text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-white`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            {/* Next */}
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next slide"
              className={`p-2 ${isSharp ? 'rounded-none' : 'rounded-xl'} text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-white`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Dots Indicator */}
          <div 
            role="tablist" 
            aria-label="Slide selectors" 
            className="absolute left-4 sm:left-1/2 sm:-translate-x-1/2 bottom-4 sm:bottom-6 z-20 flex items-center gap-2"
          >
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={idx === currentIndex}
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setCurrentIndex(idx)}
                style={idx === currentIndex ? { backgroundColor: 'var(--color-primary, #10b981)' } : undefined}
                className={`transition-all duration-300 rounded-full cursor-pointer h-2 ${
                  idx === currentIndex 
                    ? 'w-8 shadow-sm' 
                    : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
