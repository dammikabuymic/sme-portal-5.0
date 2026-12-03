import React from 'react';
import { Layers, Sparkles, ExternalLink, Save } from 'lucide-react';
import { StoreDatabase } from '../../../../../types';
import { getLocal, handleTextChange } from '../cmsHomeHelpers';
import { getIndustryContentDefaults } from '../../../../../data/industry-profiles/industryContentDefaults';

interface StaticHeroBannerFormProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  cmsExpandOtherLangs: boolean;
  onTranslateField: (field: string) => void;
  translatingFields: Record<string, boolean>;
  isSavingStaticHero: boolean;
  onSaveStaticHero: () => void;
}

export const StaticHeroBannerForm: React.FC<StaticHeroBannerFormProps> = ({
  db,
  onSaveDb,
  cmsExpandOtherLangs,
  onTranslateField,
  translatingFields,
  isSavingStaticHero,
  onSaveStaticHero
}) => {
  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600" />
            <span>Standard Storefront Hero Banner (Base Configuration)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Always active across all storefront layouts as standard hero presentation or fallback.</p>
        </div>

        <button
          type="button"
          onClick={onSaveStaticHero}
          disabled={isSavingStaticHero}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer disabled:opacity-50 shadow-xs self-start sm:self-auto"
        >
          {isSavingStaticHero ? (
            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>Save Banner Copy</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700">Eyebrow Badge (English)</label>
            <button
              type="button"
              onClick={() => onTranslateField('heroBadge')}
              disabled={translatingFields['heroBadge']}
              className="flex items-center gap-1 text-[11px] font-bold text-pink-600 hover:text-pink-700 border-0 bg-transparent cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> Auto-Localize
            </button>
          </div>
          <input
            type="text"
            value={getLocal(db.config.heroBadge, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'heroBadge', 'en', e.target.value)}
            placeholder={`e.g. ${industryDefaults.heroBadge?.en || 'FEATURED COLLECTION'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
          />
          {cmsExpandOtherLangs && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <input
                type="text"
                placeholder="Sinhala badge"
                value={getLocal(db.config.heroBadge, 'si')}
                onChange={(e) => handleTextChange(db, onSaveDb, 'heroBadge', 'si', e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Tamil badge"
                value={getLocal(db.config.heroBadge, 'ta')}
                onChange={(e) => handleTextChange(db, onSaveDb, 'heroBadge', 'ta', e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>
          )}
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700">Primary Headline (English)</label>
            <button
              type="button"
              onClick={() => onTranslateField('title')}
              disabled={translatingFields['title']}
              className="flex items-center gap-1 text-[11px] font-bold text-pink-600 hover:text-pink-700 border-0 bg-transparent cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> Auto-Localize
            </button>
          </div>
          <input
            type="text"
            value={getLocal(db.config.title, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'title', 'en', e.target.value)}
            placeholder={`e.g. ${industryDefaults.title?.en || 'Your Store Name'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-extrabold focus:outline-none"
          />
          {cmsExpandOtherLangs && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <input
                type="text"
                placeholder="Sinhala title"
                value={getLocal(db.config.title, 'si')}
                onChange={(e) => handleTextChange(db, onSaveDb, 'title', 'si', e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Tamil title"
                value={getLocal(db.config.title, 'ta')}
                onChange={(e) => handleTextChange(db, onSaveDb, 'title', 'ta', e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>
          )}
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60 md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700">Hero Subtitle / Value Proposition (English)</label>
            <button
              type="button"
              onClick={() => onTranslateField('description')}
              disabled={translatingFields['description']}
              className="flex items-center gap-1 text-[11px] font-bold text-pink-600 hover:text-pink-700 border-0 bg-transparent cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> Auto-Localize
            </button>
          </div>
          <textarea
            rows={2}
            value={getLocal(db.config.description, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'description', 'en', e.target.value)}
            placeholder={industryDefaults.heroSubtext?.en || 'Describe your brand story, quality standards, and core product specialties...'}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
          />
          {cmsExpandOtherLangs && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <textarea
                rows={2}
                placeholder="Sinhala description"
                value={getLocal(db.config.description, 'si')}
                onChange={(e) => handleTextChange(db, onSaveDb, 'description', 'si', e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Tamil description"
                value={getLocal(db.config.description, 'ta')}
                onChange={(e) => handleTextChange(db, onSaveDb, 'description', 'ta', e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>
          )}
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <label className="text-xs font-bold text-slate-700">Primary CTA Button Text</label>
          <input
            type="text"
            value={getLocal(db.config.heroBtnPrimary, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'heroBtnPrimary', 'en', e.target.value)}
            placeholder="e.g. Explore Catalog"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <label className="text-xs font-bold text-slate-700">Secondary CTA Button Text</label>
          <input
            type="text"
            value={getLocal(db.config.heroBtnSecondary, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'heroBtnSecondary', 'en', e.target.value)}
            placeholder={`e.g. ${industryDefaults.heroBtnSecondary?.en || 'Our Story'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60 md:col-span-2">
          <label className="block text-xs font-bold text-slate-700">Hero Background / Featured Image URL</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={db.config.heroBannerImage || ''}
              onChange={(e) => handleTextChange(db, onSaveDb, 'heroBannerImage', 'en', e.target.value)}
              placeholder="https://images.unsplash.com/photo-..."
              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
            />
            {db.config.heroBannerImage && (
              <a
                href={db.config.heroBannerImage}
                target="_blank"
                rel="noreferrer"
                className="p-2 bg-slate-200 hover:bg-slate-300 rounded-xl text-slate-700 flex items-center justify-center text-xs"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
          <p className="text-[10px] text-slate-400">High-resolution horizontal aspect ratio (1920x1080 or 1200x800) recommended for optimal layout rendering.</p>
        </div>
      </div>
    </div>
  );
};
