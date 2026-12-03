import React from 'react';
import { Edit2, X, Save } from 'lucide-react';
import { UploadedImage } from '../../../../types';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../../utils/lowBandwidthHelper';

interface EditImageModalProps {
  editingImage: UploadedImage | null;
  setEditingImage: (img: UploadedImage | null) => void;
  mediaFolders: string[];
  onSave: () => void;
  onClose: () => void;
  renderLocal: (val: any) => string;
  t?: (key: string) => string;
}

export function EditImageModal({
  editingImage,
  setEditingImage,
  mediaFolders,
  onSave,
  onClose,
  renderLocal,
  t = (k: string) => k
}: EditImageModalProps) {
  if (!editingImage) return null;

  const titleEn = typeof editingImage.name === 'string' ? editingImage.name : editingImage.name?.en || '';
  const titleSi = typeof editingImage.name === 'string' ? '' : editingImage.name?.si || '';
  const titleTa = typeof editingImage.name === 'string' ? '' : editingImage.name?.ta || '';

  const updateName = (lang: 'en' | 'si' | 'ta', val: string) => {
    const currentName = typeof editingImage.name === 'string'
      ? { en: editingImage.name, si: '', ta: '' }
      : { ...editingImage.name };
    currentName[lang] = val;
    setEditingImage({ ...editingImage, name: currentName });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl relative space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Edit2 className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-black text-slate-800">{t('cld_edit_title')}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
          <img
            src={sanitizeImageUrl(editingImage.url) || LOCAL_PRODUCT_PLACEHOLDER_PATH}
            alt={t('cld_edit_preview_alt')}
            referrerPolicy="no-referrer"
            onError={handleImageFallbackError}
            className="w-16 h-16 object-cover rounded-xl shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-800 break-words">{renderLocal(editingImage.name)}</p>
            <p className="text-[10px] text-slate-400 break-all">{editingImage.url}</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">{t('cld_edit_title_en')}</label>
          <input
            type="text"
            value={titleEn}
            onChange={(e) => updateName('en', e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('cld_edit_title_si')}</label>
            <input
              type="text"
              value={titleSi}
              onChange={(e) => updateName('si', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('cld_edit_title_ta')}</label>
            <input
              type="text"
              value={titleTa}
              onChange={(e) => updateName('ta', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">{t('cld_edit_target_folder')}</label>
          <select
            value={editingImage.folder || 'web-1-sample-content'}
            onChange={(e) => setEditingImage({ ...editingImage, folder: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
          >
            {mediaFolders.map(f => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 border-0 cursor-pointer"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 border-0 cursor-pointer flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" /> {t('cld_edit_save_btn')}
          </button>
        </div>
      </div>
    </div>
  );
}
