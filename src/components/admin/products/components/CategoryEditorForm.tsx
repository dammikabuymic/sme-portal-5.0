import React from 'react';
import { Lock, Globe, Sparkles, Upload, Save, Crop, Image as ImageIcon, Shapes } from 'lucide-react';
import { Category, StoreDatabase, LocalizedString } from '../../../../types';
import { LOCAL_PRODUCT_PLACEHOLDER_PATH, sanitizeImageUrl } from '../../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../../utils/lowBandwidthHelper';
import { CATEGORY_ICON_OPTIONS, resolveCategoryVisual } from '../../../../utils/categoryIconHelper';

interface CategoryEditorFormProps {
  db: StoreDatabase;
  t: (key: string) => string;
  editingCategory: Partial<Category>;
  setEditingCategory: React.Dispatch<React.SetStateAction<Partial<Category> | null>>;
  categoryImage: string;
  setCategoryImage?: (url: string) => void;
  categoryFileInputRef: React.RefObject<HTMLInputElement | null>;
  saveCategoryForm: () => void;
  handleImageFileChange: (e: React.ChangeEvent<HTMLInputElement>, idx: number, folder: 'web-1-sample-product' | 'web-1-sample-content') => void;
  openCropForExistingSlot?: (src: string, idx: number, folder: 'web-1-sample-product' | 'web-1-sample-content') => void;
  isTranslating: boolean;
  setIsTranslating: (val: boolean) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
}

export const CategoryEditorForm: React.FC<CategoryEditorFormProps> = ({
  db,
  t,
  editingCategory,
  setEditingCategory,
  categoryImage,
  setCategoryImage,
  categoryFileInputRef,
  saveCategoryForm,
  handleImageFileChange,
  openCropForExistingSlot,
  isTranslating,
  setIsTranslating,
  triggerStatus
}) => {
  const [aspectRatio, setAspectRatio] = React.useState<'1:1' | '4:3' | '16:9'>('4:3');

  const getLocalizedNameObj = () =>
    typeof editingCategory.name === 'string'
      ? { en: editingCategory.name, si: '', ta: '' }
      : { en: (editingCategory.name as any)?.en || '', si: (editingCategory.name as any)?.si || '', ta: (editingCategory.name as any)?.ta || '' };

  const handleAutoTranslate = async () => {
    const sourceName = typeof editingCategory.name === 'string' ? editingCategory.name : (editingCategory.name as any)?.en || '';
    if (!sourceName) {
      triggerStatus('Please write an English Name first to translate!', 'error');
      return;
    }
    setIsTranslating(true);
    try {
      const resSi = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceName, targetLang: 'si' }) });
      const dSi = await resSi.json();
      const resTa = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceName, targetLang: 'ta' }) });
      const dTa = await resTa.json();
      setEditingCategory({
        ...editingCategory,
        name: { en: sourceName, si: dSi.translation || '', ta: dTa.translation || '' }
      });
      triggerStatus('Category names translated!', 'success');
    } catch {} finally {
      setIsTranslating(false);
    }
  };

  const currentCatName = typeof editingCategory.name === 'string' ? editingCategory.name : (editingCategory.name as any)?.en || '';
  const previewVisual = resolveCategoryVisual({ ...editingCategory, visualType: 'icon' }, db.config.industry, currentCatName);
  const PreviewIcon = previewVisual.IconComponent;

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 overflow-hidden font-sans">
      <div className="p-5 border-b border-slate-100 bg-slate-50 flex flex-wrap justify-between items-center gap-2 text-left">
        <h3 className="text-base font-bold text-slate-900">
          {editingCategory.id ? t('edit_category_details') : t('create_new_category')}
        </h3>
        <button onClick={() => setEditingCategory(null)} className="text-xs font-semibold text-slate-400 hover:text-slate-800 cursor-pointer font-sans bg-transparent border-0">
          {t('cancel')}
        </button>
      </div>

      <div className="p-6 space-y-6 text-left">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
              <Lock className="w-3 h-3 text-slate-400" /> System Generated ID (Immutable)
            </label>
            <input
              type="text"
              readOnly
              disabled
              value={editingCategory.id || 'Auto-assigned CAT-<uuid> upon save'}
              className="w-full bg-slate-100/80 text-slate-600 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono cursor-not-allowed select-all"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1">
              Custom Business ID (Admin Editable)
            </label>
            <input
              type="text"
              value={editingCategory.customId || ''}
              onChange={(e) => setEditingCategory({ ...editingCategory, customId: e.target.value })}
              placeholder="e.g. CAT-SPICES (Optional unique code)"
              className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition"
            />
          </div>
        </div>

        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 space-y-3">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-1">
            <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-emerald-600" /> {t('category_local_names')}
            </span>
            <button
              type="button"
              onClick={handleAutoTranslate}
              disabled={isTranslating}
              className="text-xs font-bold text-emerald-700 bg-white border border-emerald-100 hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition disabled:opacity-50 flex items-center gap-1 cursor-pointer font-sans"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isTranslating ? t('translating_status') : t('auto_translate_btn')}
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase">{t('english_category_name')}</label>
              <input
                type="text"
                value={currentCatName}
                onChange={(e) => setEditingCategory({ ...editingCategory, name: { ...getLocalizedNameObj(), en: e.target.value } as LocalizedString })}
                placeholder="e.g. Organic Wellness"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-600 transition font-sans mt-1"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase">{t('sinhala_name_label')}</label>
                <input
                  type="text"
                  value={typeof editingCategory.name === 'string' ? '' : (editingCategory.name as any)?.si || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: { ...getLocalizedNameObj(), si: e.target.value } as LocalizedString })}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none font-sans mt-1"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase">{t('tamil_name_label')}</label>
                <input
                  type="text"
                  value={typeof editingCategory.name === 'string' ? '' : (editingCategory.name as any)?.ta || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: { ...getLocalizedNameObj(), ta: e.target.value } as LocalizedString })}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none font-sans mt-1"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-500 uppercase">Category Description</label>
          <textarea
            rows={2}
            value={typeof editingCategory.description === 'string' ? editingCategory.description : (editingCategory.description as any)?.en || ''}
            onChange={(e) => {
              const currDesc = typeof editingCategory.description === 'string'
                ? { en: editingCategory.description, si: '', ta: '' }
                : { en: (editingCategory.description as any)?.en || '', si: (editingCategory.description as any)?.si || '', ta: (editingCategory.description as any)?.ta || '' };
              setEditingCategory({ ...editingCategory, description: { ...currDesc, en: e.target.value } as LocalizedString });
            }}
            placeholder="Comprehensive description of items within this category."
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Home Page Category Display Visual</label>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Choose whether this category box on the Home Page displays a vector icon or a custom category image.
              </p>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 max-w-full">
              <button
                type="button"
                onClick={() => setEditingCategory({ ...editingCategory, visualType: 'icon' })}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition cursor-pointer border-0 ${
                  editingCategory.visualType !== 'image' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100 bg-transparent'
                }`}
              >
                <Shapes className="w-3.5 h-3.5" />
                <span>Category Icon</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingCategory({ ...editingCategory, visualType: 'image' })}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition cursor-pointer border-0 ${
                  editingCategory.visualType === 'image' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100 bg-transparent'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Category Image</span>
              </button>
            </div>
          </div>

          {editingCategory.visualType !== 'image' && (
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                    <PreviewIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      {editingCategory.icon ? `Selected Icon: ${editingCategory.icon}` : 'Auto Industry Icon (Default)'}
                    </span>
                    <span className="text-[11px] text-slate-500">Pick a custom icon below or keep Auto to match the store industry.</span>
                  </div>
                </div>
                {editingCategory.icon && (
                  <button
                    type="button"
                    onClick={() => setEditingCategory({ ...editingCategory, icon: '' })}
                    className="text-[11px] font-bold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg border-0 cursor-pointer transition"
                  >
                    Reset to Auto
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 min-[400px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-8 gap-2">
                {CATEGORY_ICON_OPTIONS.map(opt => {
                  const IconComp = opt.icon;
                  const isSelected = editingCategory.icon === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setEditingCategory({ ...editingCategory, icon: opt.key, visualType: 'icon' })}
                      title={opt.label}
                      className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                        isSelected ? 'bg-emerald-50 border-emerald-600 text-emerald-800 ring-1 ring-emerald-500/40' : 'bg-slate-50/60 border-slate-200/80 text-slate-600 hover:bg-white hover:border-emerald-300'
                      }`}
                    >
                      <IconComp className="w-4 h-4 shrink-0" />
                      <span className="text-[9px] font-medium break-words w-full text-center leading-tight">{opt.key}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className={`space-y-3 ${editingCategory.visualType !== 'image' ? 'pt-2 border-t border-slate-200/70 opacity-75' : ''}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Category Banner Image &amp; Aspect Ratio</label>
              <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold px-1.5">Ratio:</span>
                {(['1:1', '4:3', '16:9'] as const).map(ratio => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded cursor-pointer border-0 transition ${
                      aspectRatio === ratio ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-4">
              <div className={`overflow-hidden rounded-xl border-2 border-slate-200 shadow-3xs shrink-0 bg-slate-100 ${
                aspectRatio === '1:1' ? 'w-24 h-24' : aspectRatio === '4:3' ? 'w-28 h-21' : 'w-32 h-18'
              }`}>
                <img
                  src={sanitizeImageUrl(categoryImage) || LOCAL_PRODUCT_PLACEHOLDER_PATH}
                  alt="Category banner preview"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                />
              </div>

              <div className="space-y-2 flex-1 w-full">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Image Asset URL</label>
                  <input
                    type="url"
                    value={categoryImage || ''}
                    onChange={(e) => {
                      if (setCategoryImage) setCategoryImage(e.target.value);
                      setEditingCategory(prev => prev ? { ...prev, visualType: 'image' } : prev);
                    }}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategory(prev => prev ? { ...prev, visualType: 'image' } : prev);
                      categoryFileInputRef.current?.click();
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition cursor-pointer border-0 shadow-3xs"
                  >
                    <Upload className="w-3.5 h-3.5" /> {t('upload_category_banner') || 'Upload Category Image'}
                  </button>
                  {openCropForExistingSlot && categoryImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategory(prev => prev ? { ...prev, visualType: 'image' } : prev);
                        openCropForExistingSlot(categoryImage, 0, 'web-1-sample-content');
                      }}
                      className="bg-slate-900 hover:bg-slate-800 text-white text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition cursor-pointer border-0 shadow-3xs"
                    >
                      <Crop className="w-3.5 h-3.5" /> Crop &amp; Resize
                    </button>
                  )}
                  <span className="text-[10px] text-slate-400 font-mono">PNG, JPG, WebP, SVG</span>
                  <input
                    type="file"
                    ref={categoryFileInputRef}
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={(e) => handleImageFileChange(e, 0, 'web-1-sample-content')}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-5 bg-slate-50 border-t border-slate-100 flex flex-wrap justify-end gap-3">
        <button onClick={() => setEditingCategory(null)} className="px-4 py-2 border border-slate-200 text-slate-600 text-sm rounded-xl hover:bg-slate-100 transition cursor-pointer font-sans">
          {t('cancel')}
        </button>
        <button onClick={saveCategoryForm} className="bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2 text-sm rounded-xl font-medium transition flex items-center gap-1.5 cursor-pointer font-sans border-0">
          <Save className="w-4 h-4" /> {t('save_category')}
        </button>
      </div>
    </div>
  );
};
