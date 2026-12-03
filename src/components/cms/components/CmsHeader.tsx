import React, { useRef, useState, useEffect } from 'react';
import { Layers, Sparkles, Eye, ChevronLeft, ChevronRight } from 'lucide-react';

interface CmsHeaderProps {
  cmsTab: 'header' | 'sections' | 'home' | 'shop' | 'about' | 'contact' | 'footer' | 'images' | 'preloader';
  setCmsTab: (tab: 'header' | 'sections' | 'home' | 'shop' | 'about' | 'contact' | 'footer' | 'images' | 'preloader') => void;
  isTranslatingAll: boolean;
  onTranslateAll: () => void;
  onViewStorefront?: () => void;
  t?: (key: string) => string;
}

export function CmsHeader({
  cmsTab,
  setCmsTab,
  isTranslatingAll,
  onTranslateAll,
  onViewStorefront,
  t = (k: string) => k
}: CmsHeaderProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const tabs: { id: 'header' | 'sections' | 'home' | 'shop' | 'about' | 'contact' | 'footer' | 'images' | 'preloader'; label: string }[] = [
    { id: 'sections', label: 'Page Sections (Enable/Disable)' },
    { id: 'header', label: t('subtab_store_header') || 'Store Header & Logo' },
    { id: 'preloader', label: t('subtab_launch_preloader') || 'Launch Preloader' },
    { id: 'home', label: t('subtab_homepage_builder') || 'Homepage Builder' },
    { id: 'shop', label: t('subtab_shop_page') || 'Shop Page' },
    { id: 'about', label: t('subtab_about_brand') || 'About Brand' },
    { id: 'contact', label: t('subtab_contact_map') || 'Contact & Map' },
    { id: 'footer', label: t('subtab_footer_links') || 'Footer & Links' },
    { id: 'images', label: t('subtab_media_library') || 'Media Library' }
  ];

  const checkScroll = () => {
    const el = scrollContainerRef.current;
    if (el) {
      setCanScrollLeft(el.scrollLeft > 4);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, []);

  const handleScroll = (direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (el) {
      const scrollAmount = direction === 'left' ? -220 : 220;
      el.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(checkScroll, 320);
    }
  };

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 border border-slate-200/80 shadow-xs mb-4 sm:mb-6">
      <div className="flex flex-col md:flex-row items-center md:items-center justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-6 border-b border-slate-100 text-center md:text-left">
        <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3 min-w-0">
          <span className="p-2 bg-pink-50 text-pink-600 rounded-xl shrink-0">
            <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-black text-slate-800 tracking-tight break-words">
              {t('cms_builder_page_title') || 'Homepage & CMS Content Builder'}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium break-words mt-0.5">
              {t('cms_builder_page_sub') || 'Customize store text, banners, and layout content across languages.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 sm:gap-3 w-full md:w-auto">
          {onViewStorefront && (
            <button
              type="button"
              onClick={onViewStorefront}
              className="flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] sm:text-xs font-bold transition border-0 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> {t('preview_live_store') || 'Preview Live Store'}
            </button>
          )}

          <button
            type="button"
            onClick={onTranslateAll}
            disabled={isTranslatingAll}
            className="flex items-center justify-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-[11px] sm:text-xs font-bold transition shadow-xs border-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            {isTranslatingAll ? 'Translating...' : 'Auto-Localize All CMS Text'}
          </button>
        </div>
      </div>

      {/* Accessible horizontal scroll controls on sm+ and wrapping tab strip on mobile */}
      <div className="relative mt-4 sm:mt-6 flex items-center">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => handleScroll('left')}
            className="hidden sm:block absolute left-0 z-10 p-1.5 rounded-xl bg-white/95 border border-slate-200 text-slate-700 shadow-md hover:bg-slate-100 transition cursor-pointer -translate-x-2"
            aria-label="Scroll tabs left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div
          ref={scrollContainerRef}
          onScroll={checkScroll}
          className="flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2 sm:overflow-x-auto pb-1 sm:pb-2 w-full tabs-scrollable-bar scroll-smooth"
        >
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCmsTab(t.id)}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-normal sm:whitespace-nowrap text-center sm:text-left sm:shrink-0 border-0 cursor-pointer ${
                cmsTab === t.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {canScrollRight && (
          <button
            type="button"
            onClick={() => handleScroll('right')}
            className="hidden sm:block absolute right-0 z-10 p-1.5 rounded-xl bg-white/95 border border-slate-200 text-slate-700 shadow-md hover:bg-slate-100 transition cursor-pointer translate-x-2"
            aria-label="Scroll tabs right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
