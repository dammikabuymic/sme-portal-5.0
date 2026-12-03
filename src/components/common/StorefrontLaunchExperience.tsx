import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Pause, Play, X } from 'lucide-react';
import {
  PRELOADER_ARTWORK_PRESETS,
  PreloaderSnapshot,
  readPreloaderSnapshotFromStorage
} from '../../utils/preloaderHelper';

export interface StorefrontLaunchExperienceProps {
  snapshot?: PreloaderSnapshot;
  stageLabel?: string;
  statusMessage?: string;
  progressPercent?: number;
  isClosing?: boolean;
  previewMode?: boolean;
  onSkip?: () => void;
  onSelectCategoryIntent?: (categoryId?: string) => void;
}

function getTransitionAnimClass(style?: string): string {
  if (style === 'crossfade') return 'preloader-anim-crossfade';
  if (style === 'ken-burns') return 'preloader-anim-ken-burns';
  return 'preloader-anim-slide-fade';
}

export function StorefrontLaunchExperience({
  snapshot: providedSnapshot,
  progressPercent = 45,
  isClosing = false,
  previewMode = false,
  onSkip,
  onSelectCategoryIntent
}: StorefrontLaunchExperienceProps) {
  const snapshot = useMemo(
    () => providedSnapshot || readPreloaderSnapshotFromStorage(),
    [providedSnapshot]
  );

  const messages = snapshot.messages.length > 0
    ? snapshot.messages
    : [
        {
          id: 'default-welcome',
          kicker: snapshot.industryName || 'Curated Storefront',
          headline: `Discover ${snapshot.businessName}`,
          subtext: snapshot.tagline || 'Small-batch selections curated fresh for your arrival.',
          ctaLabel: 'Step Inside',
          imageUrl: snapshot.heroFallbackImage || PRELOADER_ARTWORK_PRESETS[0].url
        }
      ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [queuedCategoryId, setQueuedCategoryId] = useState<string | null>(null);

  useEffect(() => {
    setLogoFailed(false);
  }, [snapshot.logoUrl]);

  useEffect(() => {
    if (activeIndex >= messages.length) {
      setActiveIndex(0);
    }
  }, [messages.length, activeIndex]);

  // Preload slide images silently so transitions stay seamless
  useEffect(() => {
    if (typeof window === 'undefined') return;
    for (const m of messages) {
      if (m.imageUrl) {
        const img = new window.Image();
        img.referrerPolicy = 'no-referrer';
        img.src = m.imageUrl;
      }
    }
  }, [messages]);

  useEffect(() => {
    if (isPaused || messages.length <= 1) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const interval = Math.max(1500, snapshot.rotationIntervalMs || 2600);
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % messages.length);
    }, interval);
    return () => window.clearInterval(timer);
  }, [isPaused, messages.length, snapshot.rotationIntervalMs]);

  const currentMessage = messages[activeIndex] || messages[0];
  const clampedProgress = Math.max(10, Math.min(100, Math.round(progressPercent)));
  const accentColor = snapshot.primaryColor || '#047857';
  const brandInitial = (snapshot.businessName || 'S').trim().charAt(0).toUpperCase();
  const visualStyle = snapshot.visualStyle || 'editorial-split';
  const animClass = getTransitionAnimClass(snapshot.transitionStyle);

  const rawImageUrl =
    currentMessage.imageUrl ||
    snapshot.heroFallbackImage ||
    PRELOADER_ARTWORK_PRESETS[activeIndex % PRELOADER_ARTWORK_PRESETS.length].url;
  const hasWorkingImage = Boolean(rawImageUrl && !failedImages[rawImageUrl]);

  const handleIntentSelect = (categoryId?: string) => {
    if (categoryId) {
      setQueuedCategoryId(categoryId);
    }
    if (onSelectCategoryIntent) {
      onSelectCategoryIntent(categoryId);
    } else if (!previewMode && onSkip) {
      onSkip();
    }
  };

  const handleImageError = (url: string) => {
    setFailedImages((prev) => ({ ...prev, [url]: true }));
  };

  const renderGraphicVisual = (aspectClass: string) => (
    <div
      key={`media-${currentMessage.id}-${activeIndex}`}
      className={`relative overflow-hidden rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 ${aspectClass}`}
    >
      {hasWorkingImage && rawImageUrl ? (
        <img
          src={rawImageUrl}
          alt={currentMessage.headline || snapshot.businessName}
          referrerPolicy="no-referrer"
          onError={() => handleImageError(rawImageUrl)}
          className={`w-full h-full object-cover select-none ${animClass}`}
        />
      ) : (
        <div
          className={`w-full h-full flex items-center justify-center relative ${animClass}`}
          style={{
            background: `radial-gradient(circle at 25% 20%, ${accentColor}38, transparent 62%), linear-gradient(135deg, ${accentColor}1f 0%, rgba(15,23,42,0.08) 100%)`
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            className="w-20 h-20 opacity-40"
            style={{ color: accentColor }}
            fill="none"
          >
            <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
            <path
              d="M60 28C47 40 42 54 42 66C42 78 50 88 60 92C70 88 78 78 78 66C78 54 73 40 60 28Z"
              stroke="currentColor"
              strokeWidth="1.75"
            />
            <path d="M60 36V86" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </div>
      )}
    </div>
  );

  const containerClasses = previewMode
    ? 'rounded-2xl bg-[#fdfdfb] dark:bg-[#0a0f1d] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-opacity duration-300 overflow-hidden'
    : `fixed inset-0 z-[100] min-h-screen bg-[#fdfdfb] dark:bg-[#0a0f1d] text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-all duration-300 ease-out overflow-hidden ${
        isClosing ? 'opacity-0 -translate-y-1.5 pointer-events-none' : 'opacity-100 translate-y-0'
      }`;

  return (
    <div
      className={containerClasses}
      role={previewMode ? undefined : 'dialog'}
      aria-modal={previewMode ? undefined : 'true'}
      aria-busy={previewMode ? undefined : 'true'}
      aria-label={`Loading ${snapshot.businessName}`}
      onMouseEnter={() => previewMode && setIsPaused(true)}
      onMouseLeave={() => previewMode && setIsPaused(false)}
    >
      {/* Slim Top Brand Header */}
      <header
        className={
          previewMode
            ? 'flex items-center justify-between gap-4'
            : 'max-w-5xl w-full mx-auto px-6 sm:px-10 pt-6 sm:pt-8 flex items-center justify-between gap-4'
        }
      >
        <div className="flex items-center gap-3 min-w-0">
          {snapshot.showBrandLogo && snapshot.logoUrl && !logoFailed ? (
            <img
              src={snapshot.logoUrl}
              alt={`${snapshot.businessName} logo`}
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="w-9 h-9 rounded-xl object-contain bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-1 shrink-0"
            />
          ) : (
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              {brandInitial}
            </div>
          )}

          <div className="min-w-0 text-left">
            <span className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight block truncate">
              {snapshot.businessName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {previewMode && messages.length > 1 && (
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? 'Play' : 'Pause'}</span>
            </button>
          )}
          {!previewMode && snapshot.allowSkip && onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg text-xs font-medium transition cursor-pointer bg-transparent border-0 whitespace-nowrap shrink-0"
            >
              <span>Skip</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Graphical Showcase */}
      <main
        className={
          previewMode
            ? 'w-full flex-1 flex flex-col justify-center'
            : 'max-w-5xl w-full mx-auto px-6 sm:px-10 py-6 flex-1 flex flex-col justify-center'
        }
      >
        {visualStyle === 'cinematic-backdrop' ? (
          <section
            aria-live="polite"
            className={`relative w-full overflow-hidden rounded-2xl bg-slate-900 ${
              previewMode ? 'aspect-[16/10]' : 'aspect-[4/3] sm:aspect-[16/9] max-h-[68vh]'
            }`}
          >
            <div key={`backdrop-${currentMessage.id}-${activeIndex}`} className="absolute inset-0">
              {hasWorkingImage && rawImageUrl ? (
                <img
                  src={rawImageUrl}
                  alt={currentMessage.headline || snapshot.businessName}
                  referrerPolicy="no-referrer"
                  onError={() => handleImageError(rawImageUrl)}
                  className={`w-full h-full object-cover select-none ${animClass}`}
                />
              ) : (
                <div
                  className={`w-full h-full ${animClass}`}
                  style={{
                    background: `radial-gradient(circle at 30% 25%, ${accentColor}55, #0f172a 75%)`
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/15" />
            </div>

            <div
              key={`caption-${currentMessage.id}-${activeIndex}`}
              className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-10 text-left max-w-2xl preloader-caption-rise"
            >
              {currentMessage.kicker && (
                <p className="text-xs font-medium tracking-wide text-white/80 mb-2">
                  {currentMessage.kicker}
                </p>
              )}
              <h1
                className={`font-serif font-semibold text-white tracking-tight leading-[1.12] [text-wrap:balance] ${
                  previewMode ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-4xl'
                }`}
              >
                {currentMessage.headline}
              </h1>
              {currentMessage.subtext && (
                <p className="mt-2.5 text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
                  {currentMessage.subtext}
                </p>
              )}
            </div>
          </section>
        ) : visualStyle === 'minimal-spotlight' ? (
          <section
            aria-live="polite"
            className="w-full max-w-xl mx-auto flex flex-col items-center text-center space-y-5"
          >
            <div className="w-full">
              {renderGraphicVisual(previewMode ? 'aspect-[16/9]' : 'aspect-[16/10] shadow-sm')}
            </div>

            <div
              key={`minimal-text-${currentMessage.id}-${activeIndex}`}
              className="space-y-2.5 px-2 preloader-caption-rise"
            >
              {currentMessage.kicker && (
                <p
                  className="text-xs font-medium tracking-wide"
                  style={{ color: accentColor }}
                >
                  {currentMessage.kicker}
                </p>
              )}
              <h1
                className={`font-serif font-semibold text-slate-900 dark:text-white tracking-tight leading-[1.15] [text-wrap:balance] ${
                  previewMode ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-4xl'
                }`}
              >
                {currentMessage.headline}
              </h1>
              {currentMessage.subtext && (
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
                  {currentMessage.subtext}
                </p>
              )}
            </div>
          </section>
        ) : (
          /* Default: editorial-split — serene image + curiosity copy side-by-side */
          <section
            aria-live="polite"
            className={`grid items-center gap-6 sm:gap-10 ${
              previewMode ? 'grid-cols-1 md:grid-cols-12' : 'grid-cols-1 md:grid-cols-12'
            }`}
          >
            <div className={previewMode ? 'md:col-span-6' : 'md:col-span-7'}>
              {renderGraphicVisual('aspect-[16/10] shadow-xs')}
            </div>

            <div
              key={`split-text-${currentMessage.id}-${activeIndex}`}
              className={`${
                previewMode ? 'md:col-span-6' : 'md:col-span-5'
              } text-left space-y-3.5 preloader-caption-rise`}
            >
              {currentMessage.kicker && (
                <p
                  className="text-xs font-semibold tracking-wide"
                  style={{ color: accentColor }}
                >
                  {currentMessage.kicker}
                </p>
              )}

              <h1
                className={`font-serif font-semibold text-slate-900 dark:text-white tracking-tight leading-[1.15] [text-wrap:balance] ${
                  previewMode ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-4xl'
                }`}
              >
                {currentMessage.headline}
              </h1>

              {currentMessage.subtext && (
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">
                  {currentMessage.subtext}
                </p>
              )}

              {snapshot.showPortfolioChips && snapshot.portfolioItems.length > 0 && (
                <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {snapshot.portfolioItems.slice(0, 3).map((item, idx) => (
                    <React.Fragment key={item.id || item.name}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <button
                        type="button"
                        onClick={() => handleIntentSelect(item.categoryId)}
                        className={`inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition cursor-pointer bg-transparent border-0 p-0 font-medium ${
                          queuedCategoryId && queuedCategoryId === item.categoryId ? 'underline underline-offset-4' : ''
                        }`}
                      >
                        <span>{item.name}</span>
                        <ArrowRight className="w-3 h-3 opacity-60" />
                      </button>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Calm Ambient Progress & Slide Dots Footer */}
      <footer
        className={
          previewMode
            ? 'pt-2 flex items-center justify-between gap-4'
            : 'max-w-5xl w-full mx-auto px-6 sm:px-10 pb-7 pt-2 flex items-center justify-between gap-6'
        }
      >
        <div className="flex-1 h-1 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${clampedProgress}%`,
              backgroundColor: accentColor
            }}
          />
        </div>

        {snapshot.showSlideIndicators && messages.length > 1 && (
          <div className="flex items-center gap-1.5 shrink-0" role="tablist" aria-label="Highlights">
            {messages.map((msg, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={msg.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Highlight ${idx + 1}: ${msg.headline}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 border-0 cursor-pointer ${
                    isCurrent
                      ? 'w-6'
                      : 'w-1.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600'
                  }`}
                  style={isCurrent ? { backgroundColor: accentColor } : undefined}
                />
              );
            })}
          </div>
        )}
      </footer>
    </div>
  );
}
