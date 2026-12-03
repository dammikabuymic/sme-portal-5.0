import React from 'react';
import { Menu, X } from 'lucide-react';
import { StoreDatabase } from '../../types';
import { getIndustryCategoryIcon } from '../home/homeIndustryHelpers';
import { getIndustryProfile } from '../../data/industry-profiles/storefrontProfiles';
import { getOptimizedImageUrl } from '../../utils/lowBandwidthHelper';
import { sanitizeImageUrl } from '../../utils/image/imagePlaceholder';
import { usePublicTranslation } from '../../utils/translations';

export function resolveHeaderBgClass(normLayout: string): string {
  switch (normLayout) {
    case 'minimalist':
      return 'bg-white/95 dark:bg-[#09090B]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800';
    case 'sage':
      return 'bg-[#F7F9F7]/95 dark:bg-[#0D1512]/95 backdrop-blur-md border-b border-[#D8E4DD] dark:border-[#1E3028]';
    case 'spice':
      return 'bg-[#FDFBF7]/95 dark:bg-[#15100D]/95 backdrop-blur-md border-b border-[#EAE0D2] dark:border-[#35271E]';
    case 'gold':
      return 'bg-[#FAF8F5]/95 dark:bg-[#11100E]/95 backdrop-blur-md border-b border-stone-200 dark:border-amber-500/20';
    case 'amber':
      return 'bg-[#FCFBF7]/95 dark:bg-[#0D0C0A]/95 backdrop-blur-md border-b border-[#E7E2D8] dark:border-amber-500/20';
    case 'royal':
      return 'bg-[#FDFBF7]/95 dark:bg-[#140F0C]/95 backdrop-blur-md border-b border-[#E9DFD3] dark:border-amber-500/25';
    case 'ocean':
      return 'bg-[#F5F9FC]/95 dark:bg-[#08131B]/95 backdrop-blur-md border-b border-[#DCE8F2] dark:border-[#1B3345]';
    case 'nordic':
      return 'bg-[#F7F5F0]/95 dark:bg-[#111613]/95 backdrop-blur-md border-b border-[#E2DFD7] dark:border-[#26342C]';
    case 'vintage':
      return 'bg-[#FAF6EE]/95 dark:bg-[#16110D]/95 backdrop-blur-md border-b border-[#E2D9C8] dark:border-[#33281F]';
    default:
      return 'bg-white/95 dark:bg-[#0B1110]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-[#1E2D29]';
  }
}

interface HeaderBrandLogoProps {
  db: StoreDatabase;
  lang: 'en' | 'si' | 'ta';
  isAdminMode: boolean;
  isGold: boolean;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setActivePage: (page: 'home' | 'shop' | 'about' | 'contact' | 'dashboard') => void;
  logoFailed: boolean;
  setLogoFailed: (val: boolean) => void;
  isLowBandwidth: boolean;
  primaryColor: string;
  safeRenderLocal: (str: any) => string;
}

export const HeaderBrandLogo: React.FC<HeaderBrandLogoProps> = ({
  db,
  lang,
  isAdminMode,
  isGold,
  mobileMenuOpen,
  setMobileMenuOpen,
  setActivePage,
  logoFailed,
  setLogoFailed,
  isLowBandwidth,
  primaryColor,
  safeRenderLocal
}) => {
  const { t } = usePublicTranslation(lang);
  const safeLogoUrl = sanitizeImageUrl(db?.config?.logoUrl);
  const showLogoImg = Boolean(safeLogoUrl) && !logoFailed;

  return (
    <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
      {!isAdminMode && (
        <button
          type="button"
          onClick={() => setMobileMenuOpen(prev => !prev)}
          aria-label={mobileMenuOpen ? t('close_nav_menu') : t('open_nav_menu')}
          aria-expanded={mobileMenuOpen}
          className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 transition cursor-pointer shrink-0"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          setActivePage('home');
          setMobileMenuOpen(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="flex items-center gap-2 sm:gap-2.5 text-left cursor-pointer group min-w-0"
      >
        {showLogoImg && safeLogoUrl ? (
          <img
            src={getOptimizedImageUrl(safeLogoUrl, safeRenderLocal(db?.config?.title) || 'Store Logo', isLowBandwidth, 240)}
            alt={safeRenderLocal(db.config.title) || 'Store Logo'}
            referrerPolicy="no-referrer"
            onError={() => setLogoFailed(true)}
            className="h-7 sm:h-8 w-auto max-w-[100px] sm:max-w-[120px] object-contain rounded shrink-0"
          />
        ) : (() => {
          const HeaderIcon = getIndustryCategoryIcon(db.config?.industry);
          return (
            <div
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-white shadow-xs transition-transform group-hover:scale-105 shrink-0"
              style={{ backgroundColor: primaryColor || '#047857' }}
            >
              <HeaderIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          );
        })()}
        <div className="min-w-0">
          <span className={`font-bold text-[13px] sm:text-base tracking-tight block leading-tight truncate max-w-[125px] sm:max-w-xs ${
            isGold ? 'text-stone-900 dark:text-white font-serif' : 'text-slate-900 dark:text-slate-100'
          }`}>
            {safeRenderLocal(db?.config?.title) || safeRenderLocal(getIndustryProfile(db?.config?.industry)?.name) || t('storefront_fallback')}
          </span>
          <span className={`text-[9px] sm:text-[10px] font-medium block mt-0.5 tracking-wider uppercase truncate max-w-[125px] sm:max-w-xs ${
            isGold ? 'text-amber-700 dark:text-amber-400/85' : 'text-slate-500 dark:text-slate-400'
          }`}>
            {safeRenderLocal(db?.config?.tagline) || safeRenderLocal(getIndustryProfile(db?.config?.industry)?.description) || t('premium_products_fallback')}
          </span>
        </div>
      </button>
    </div>
  );
};
