import React from 'react';
import { Search, Sparkles, Plus, Check, ExternalLink } from 'lucide-react';
import { PRELOADED_IMAGES } from '../../../../sampleImages';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../../utils/lowBandwidthHelper';

interface UnsplashSectionProps {
  unsplashSearchQuery: string;
  setUnsplashSearchQuery: (val: string) => void;
  unsplashFilterCategory: string;
  setUnsplashFilterCategory: (val: string) => void;
  onImportUnsplash: (url: string, title: string) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  renderLocal?: (val: any) => string;
  t?: (key: string) => string;
}

export function UnsplashSection({
  unsplashSearchQuery,
  setUnsplashSearchQuery,
  unsplashFilterCategory,
  setUnsplashFilterCategory,
  onImportUnsplash,
  triggerStatus,
  renderLocal,
  t = (k: string) => k
}: UnsplashSectionProps) {
  const stockImages = PRELOADED_IMAGES || [];

  const filtered = stockImages.filter(img => {
    if (unsplashFilterCategory !== 'all' && img.category !== unsplashFilterCategory) return false;
    if (unsplashSearchQuery) {
      const q = unsplashSearchQuery.toLowerCase();
      const titleStr = typeof img.name === 'string'
        ? img.name
        : `${img.name?.en || ''} ${img.name?.si || ''} ${img.name?.ta || ''}`;
      return titleStr.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-base font-black text-slate-800">{t('cld_unsplash_title')}</h3>
          <p className="text-xs text-slate-500">{t('cld_unsplash_desc')}</p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={unsplashSearchQuery}
              onChange={(e) => setUnsplashSearchQuery(e.target.value)}
              placeholder={t('cld_unsplash_search_ph')}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {filtered.map((stock, idx) => {
          const titleStr = renderLocal
            ? (renderLocal(stock.name) || t('cld_stock_image_fallback'))
            : (typeof stock.name === 'string' ? stock.name : (stock.name?.en || t('cld_stock_image_fallback')));
          return (
            <div key={idx} className="group bg-slate-50 border border-slate-200/80 rounded-2xl overflow-hidden hover:shadow-md transition">
              <div className="relative aspect-square bg-slate-100 overflow-hidden">
                <img
                  src={sanitizeImageUrl(stock.url) || LOCAL_PRODUCT_PLACEHOLDER_PATH}
                  alt={titleStr}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
              </div>
              <div className="p-3 min-w-0">
                <p className="text-xs font-bold text-slate-800 break-words">{titleStr}</p>
                <button
                  type="button"
                  onClick={() => onImportUnsplash(stock.url, titleStr)}
                  className="mt-2 w-full flex items-center justify-center gap-1 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-xl text-xs font-bold transition border-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> {t('cld_import_asset')}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
