import React from 'react';
import { Search, Image as ImageIcon, Copy, Check } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../utils/lowBandwidthHelper';

interface CmsImagesSectionProps {
  db: StoreDatabase;
  imageCategoryFilter: 'all' | 'branding' | 'banners' | 'story' | 'products' | 'categories';
  setImageCategoryFilter: (val: 'all' | 'branding' | 'banners' | 'story' | 'products' | 'categories') => void;
  imageSearch: string;
  setImageSearch: (val: string) => void;
  triggerStatus: (msg: string, type: 'success' | 'error') => void;
}

export function CmsImagesSection({
  db,
  imageCategoryFilter,
  setImageCategoryFilter,
  imageSearch,
  setImageSearch,
  triggerStatus
}: CmsImagesSectionProps) {
  const [copiedUrl, setCopiedUrl] = React.useState<string | null>(null);

  const images = (db.config.uploadedImages || []).filter(img => {
    if (imageSearch) {
      const q = imageSearch.toLowerCase();
      const name = typeof img.name === 'string' ? img.name : img.name?.en || '';
      if (!name.toLowerCase().includes(q) && !img.url.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const handleCopy = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    triggerStatus('URL copied to clipboard!', 'success');
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h3 className="text-base font-black text-slate-800">CMS Image Media Library</h3>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={imageSearch}
            onChange={(e) => setImageSearch(e.target.value)}
            placeholder="Search CMS media assets..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {images.map(img => {
          const title = typeof img.name === 'string' ? img.name : img.name?.en || 'Untitled';
          return (
            <div key={img.id} className="group bg-slate-50 border border-slate-200/80 rounded-2xl overflow-hidden hover:shadow-md transition p-2">
              <div className="aspect-square rounded-xl bg-slate-100 overflow-hidden relative">
                <img
                  src={sanitizeImageUrl(img.url) || LOCAL_PRODUCT_PLACEHOLDER_PATH}
                  alt={title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(img.url)}
                  className="absolute bottom-2 right-2 p-1.5 bg-white text-slate-800 rounded-lg hover:bg-emerald-50 hover:text-emerald-700 transition cursor-pointer border-0 shadow-xs"
                >
                  {copiedUrl === img.url ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-[11px] font-bold text-slate-800 mt-2 break-words">{title}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
