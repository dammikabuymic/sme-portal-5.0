import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Save, Loader2, CheckCircle2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { getLoc, setLoc } from './cmsFooterHelpers';
import { generateCmsId } from '../../../../utils/idGenerator';

interface CmsFooterNavTabProps {
  db: StoreDatabase;
  editLang: 'en' | 'si' | 'ta';
  onSave: (updatedConfig: any) => Promise<void> | void;
  isSaving?: boolean;
}

export const CmsFooterNavTab: React.FC<CmsFooterNavTabProps> = ({
  db,
  editLang,
  onSave,
  isSaving = false
}) => {
  const initialLinks = db.config.footerQuickLinks || [
    { id: 'home', title: { en: 'Store Home', si: 'මුල් පිටුව', ta: 'முகப்பு' }, page: 'home' as const, enabled: true },
    { id: 'shop', title: { en: 'All Products', si: 'සියලු නිෂ්පාදන', ta: 'அனைத்து தயாரிப்புகள்' }, page: 'shop' as const, enabled: true },
    { id: 'about', title: { en: 'About Our Story', si: 'අපේ කතාව', ta: 'எங்கள் கதை' }, page: 'about' as const, enabled: true },
    { id: 'contact', title: { en: 'Contact Office', si: 'කාර්යාලය අමතන්න', ta: 'அலுவலக தொடர்பு' }, page: 'contact' as const, enabled: true }
  ];

  const [quickLinks, setQuickLinks] = useState<any[]>(initialLinks);
  const [quickLinksTitle, setQuickLinksTitle] = useState<any>(db.config.footerQuickLinksTitle || { en: 'Quick Navigation', si: '', ta: '' });
  const [categoriesTitle, setCategoriesTitle] = useState<any>(db.config.footerCategoriesTitle || { en: 'Product Categories', si: '', ta: '' });
  const [hasChanges, setHasChanges] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (db.config.footerQuickLinks) setQuickLinks(db.config.footerQuickLinks);
    if (db.config.footerQuickLinksTitle) setQuickLinksTitle(db.config.footerQuickLinksTitle);
    if (db.config.footerCategoriesTitle) setCategoriesTitle(db.config.footerCategoriesTitle);
    setHasChanges(false);
  }, [db.config.footerQuickLinks, db.config.footerQuickLinksTitle, db.config.footerCategoriesTitle]);

  const handleAddQuickLink = () => {
    const newLink = {
      id: generateCmsId(),
      title: { en: 'Custom Page Link', si: '', ta: '' },
      page: 'shop' as const,
      enabled: true
    };
    setQuickLinks(prev => [...prev, newLink]);
    setHasChanges(true);
  };

  const handleUpdateQuickLink = (index: number, updatedItem: any) => {
    setQuickLinks(prev => {
      const next = [...prev];
      next[index] = updatedItem;
      return next;
    });
    setHasChanges(true);
  };

  const handleDeleteQuickLink = (index: number) => {
    setQuickLinks(prev => prev.filter((_, i) => i !== index));
    setHasChanges(true);
  };

  const handleSaveNav = async () => {
    await onSave({
      footerQuickLinks: quickLinks,
      footerQuickLinksTitle: quickLinksTitle,
      footerCategoriesTitle: categoriesTitle
    });
    setHasChanges(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-5 text-left">
      {/* Top Header & Save Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
        <div>
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Quick Links & Category Navigation (Footer Columns 1 & 2)
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Configure quick navigation menu titles and page shortcuts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedSuccess && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved
            </span>
          )}
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveNav}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving...' : hasChanges ? 'Save Changes' : 'Save Navigation Links'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Navigation Heading ({editLang.toUpperCase()})
          </label>
          <input
            type="text"
            disabled={isSaving}
            value={getLoc(quickLinksTitle, editLang)}
            onChange={(e) => {
              setQuickLinksTitle(setLoc(quickLinksTitle, e.target.value, editLang));
              setHasChanges(true);
            }}
            placeholder="Quick Navigation"
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none"
          />
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Categories Section Heading ({editLang.toUpperCase()})
          </label>
          <input
            type="text"
            disabled={isSaving}
            value={getLoc(categoriesTitle, editLang)}
            onChange={(e) => {
              setCategoriesTitle(setLoc(categoriesTitle, e.target.value, editLang));
              setHasChanges(true);
            }}
            placeholder="Product Categories"
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <span className="text-xs font-bold text-slate-800">Custom Quick Links List</span>
        <button
          type="button"
          disabled={isSaving}
          onClick={handleAddQuickLink}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 border-0 shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Link</span>
        </button>
      </div>

      <div className="space-y-2">
        {quickLinks.map((link, idx) => (
          <div key={link.id || idx} className="p-3 bg-slate-50 border border-slate-200/70 rounded-xl flex flex-col sm:flex-row items-center gap-3">
            <input
              type="text"
              disabled={isSaving}
              value={getLoc(link.title, editLang)}
              onChange={(e) => {
                handleUpdateQuickLink(idx, { ...link, title: setLoc(link.title, e.target.value, editLang) });
              }}
              placeholder="Link label"
              className="w-full sm:w-1/2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
            />

            <select
              disabled={isSaving}
              value={link.page || 'home'}
              onChange={(e) => handleUpdateQuickLink(idx, { ...link, page: e.target.value as any })}
              className="w-full sm:w-1/3 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none cursor-pointer"
            >
              <option value="home">Home Page</option>
              <option value="shop">Shop / All Spices</option>
              <option value="about">About Us Story</option>
              <option value="contact">Contact Office</option>
            </select>

            <div className="flex items-center gap-2 ml-auto">
              <label className="flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isSaving}
                  checked={link.enabled !== false}
                  onChange={(e) => handleUpdateQuickLink(idx, { ...link, enabled: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-0"
                />
                <span>Active</span>
              </label>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleDeleteQuickLink(idx)}
                className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg transition cursor-pointer border-0 bg-transparent disabled:opacity-50"
                title="Delete link"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {quickLinks.length > 2 && (
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveNav}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving...' : 'Save Navigation Links'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
