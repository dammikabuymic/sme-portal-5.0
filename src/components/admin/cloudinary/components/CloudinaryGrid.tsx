import React from 'react';
import { Search, Filter, Trash2, Edit2, Copy, ExternalLink, Check, Image as ImageIcon } from 'lucide-react';
import { UploadedImage } from '../../../../types';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../../utils/lowBandwidthHelper';

interface CloudinaryGridProps {
  images: UploadedImage[];
  activeMediaFolder: string;
  imageSearchQuery: string;
  setImageSearchQuery: (val: string) => void;
  imageFilterStatus: 'all' | 'in_use' | 'unused';
  setImageFilterStatus: (val: 'all' | 'in_use' | 'unused') => void;
  imageSortBy: 'newest' | 'oldest' | 'name';
  setImageSortBy: (val: 'newest' | 'oldest' | 'name') => void;
  onEditImage: (img: UploadedImage) => void;
  onDeleteImage: (img: UploadedImage) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  renderLocal: (val: any) => string;
  t?: (key: string) => string;
}

export function CloudinaryGrid({
  images,
  activeMediaFolder,
  imageSearchQuery,
  setImageSearchQuery,
  imageFilterStatus,
  setImageFilterStatus,
  imageSortBy,
  setImageSortBy,
  onEditImage,
  onDeleteImage,
  triggerStatus,
  renderLocal,
  t = (k: string) => k
}: CloudinaryGridProps) {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const filteredImages = images.filter(img => {
    if (activeMediaFolder !== 'All Assets') {
      if ((img.folder || 'web-1-sample-content') !== activeMediaFolder) return false;
    }
    if (imageSearchQuery) {
      const q = imageSearchQuery.toLowerCase();
      const nameStr = typeof img.name === 'string' ? img.name : `${img.name?.en || ''} ${img.name?.si || ''} ${img.name?.ta || ''}`;
      if (!nameStr.toLowerCase().includes(q) && !img.url.toLowerCase().includes(q)) return false;
    }
    return true;
  }).sort((a, b) => {
    if (imageSortBy === 'oldest') return (a.uploadedAt || '').localeCompare(b.uploadedAt || '');
    if (imageSortBy === 'name') {
      const nameA = typeof a.name === 'string' ? a.name : a.name?.en || '';
      const nameB = typeof b.name === 'string' ? b.name : b.name?.en || '';
      return nameA.localeCompare(nameB);
    }
    return (b.uploadedAt || '').localeCompare(a.uploadedAt || '');
  });

  const handleCopyUrl = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    triggerStatus(t('cld_url_copied'), 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
      {/* Search and filter toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={imageSearchQuery}
            onChange={(e) => setImageSearchQuery(e.target.value)}
            placeholder={t('cld_search_placeholder')}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={imageSortBy}
            onChange={(e) => setImageSortBy(e.target.value as any)}
            aria-label={t('cld_sort_aria')}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none"
          >
            <option value="newest">{t('cld_sort_newest')}</option>
            <option value="oldest">{t('cld_sort_oldest')}</option>
            <option value="name">{t('cld_sort_name')}</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {filteredImages.length === 0 ? (
        <div className="py-16 text-center">
          <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-600">{t('cld_no_assets_title')}</p>
          <p className="text-xs text-slate-400 mt-1">{t('cld_no_assets_desc')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredImages.map(img => {
            const title = renderLocal(img.name);
            return (
              <div key={img.id} className="group bg-slate-50 border border-slate-200/80 rounded-2xl overflow-hidden hover:shadow-md transition flex flex-col">
                <div className="relative aspect-square bg-slate-100 overflow-hidden">
                  <img
                    src={sanitizeImageUrl(img.url) || LOCAL_PRODUCT_PLACEHOLDER_PATH}
                    alt={title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={handleImageFallbackError}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(img.url, img.id)}
                      className="p-2 bg-white text-slate-800 rounded-xl hover:bg-emerald-50 hover:text-emerald-700 transition cursor-pointer border-0 shadow-xs"
                      title={t('cld_copy_url')}
                    >
                      {copiedId === img.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditImage(img)}
                      className="p-2 bg-white text-slate-800 rounded-xl hover:bg-emerald-50 hover:text-emerald-700 transition cursor-pointer border-0 shadow-xs"
                      title={t('cld_edit_metadata')}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteImage(img)}
                      className="p-2 bg-white text-rose-600 rounded-xl hover:bg-rose-50 transition cursor-pointer border-0 shadow-xs"
                      title={t('cld_delete_asset')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-3 flex-1 flex flex-col justify-between min-w-0">
                  <p className="text-xs font-bold text-slate-800 break-words" title={title}>{title || t('cld_untitled_image')}</p>
                  <p className="text-[10px] font-medium text-slate-400 mt-1 break-all">{img.folder || 'web-1-sample-content'}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
