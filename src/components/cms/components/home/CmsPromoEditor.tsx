import React, { useState } from 'react';
import { Tag, Save, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { getLocal, handleTextChange, updateConfigValue } from './cmsHomeHelpers';
import { ConfigService } from '../../../../services/configService';
import { getIndustryContentDefaults } from '../../../../data/industry-profiles/industryContentDefaults';

interface CmsPromoEditorProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
}

export const CmsPromoEditor: React.FC<CmsPromoEditorProps> = ({
  db,
  onSaveDb
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);

  const handleSavePromo = async () => {
    setIsSaving(true);
    setSaveStatus(null);
    try {
      const updateData = {
        homePromoBannerEnabled: db.config.homePromoBannerEnabled,
        homePromoBannerTag: db.config.homePromoBannerTag,
        homePromoBannerTitle: db.config.homePromoBannerTitle,
        homePromoBannerSubtitle: db.config.homePromoBannerSubtitle,
        homePromoBannerBtnText: db.config.homePromoBannerBtnText,
        homePromoBannerBtnLink: db.config.homePromoBannerBtnLink,
        homePromoBannerCouponCode: db.config.homePromoBannerCouponCode,
        homePromoBannerDiscountPct: db.config.homePromoBannerDiscountPct,
        homePromoBannerImg: db.config.homePromoBannerImg,
        homePromoBannerBg: db.config.homePromoBannerBg,
        homePromoBannerTextColor: db.config.homePromoBannerTextColor
      };
      await ConfigService.saveStoreConfig(updateData);
      setSaveStatus({ message: 'Changes saved successfully!', type: 'success' });
      setTimeout(() => setSaveStatus(null), 3500);
    } catch {
      setSaveStatus({ message: 'Error saving changes. Please retry.', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
            <Tag className="w-4 h-4 text-amber-600" />
            Mid-Page Interactive Promotional Callout Banner
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            A high-conversion showcase banner with dynamic discount codes and direct call-to-actions. When active banners exist in <strong className="text-emerald-800">Marketing &gt; Promotions &gt; Scheduled Banners</strong>, they dynamically populate this section.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => updateConfigValue(db, onSaveDb, 'homePromoBannerEnabled', db.config.homePromoBannerEnabled === false)}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
              db.config.homePromoBannerEnabled !== false
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
          >
            <span>{db.config.homePromoBannerEnabled !== false ? '✓ Banner Enabled' : '✕ Banner Disabled'}</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleSavePromo}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving changes... Please wait.' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {saveStatus && (
        <div className={`p-3.5 rounded-2xl flex items-center gap-2 text-xs font-bold animate-fade-in ${
          saveStatus.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          {saveStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />}
          <span>{saveStatus.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <label className="text-xs font-bold text-slate-700">Promo Pill / Eyebrow Tag</label>
          <input
            type="text"
            value={getLocal(db.config.homePromoBannerTag, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'homePromoBannerTag', 'en', e.target.value)}
            placeholder={`e.g. ${industryDefaults.homePromoBannerTag?.en || 'SEASONAL OFFER'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <label className="text-xs font-bold text-slate-700">Auto-Apply Coupon Code</label>
          <input
            type="text"
            value={db.config.homePromoBannerCouponCode || ''}
            onChange={(e) => updateConfigValue(db, onSaveDb, 'homePromoBannerCouponCode', e.target.value.toUpperCase())}
            placeholder="e.g. WELCOME10"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60 md:col-span-2">
          <label className="text-xs font-bold text-slate-700">Main Offer Headline</label>
          <input
            type="text"
            value={getLocal(db.config.homePromoBannerTitle, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'homePromoBannerTitle', 'en', e.target.value)}
            placeholder={`e.g. ${industryDefaults.homePromoBannerTitle?.en || 'Special Member Offer'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-extrabold focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60 md:col-span-2">
          <label className="text-xs font-bold text-slate-700">Offer Subtext / Conditions</label>
          <textarea
            rows={2}
            value={getLocal(db.config.homePromoBannerSubtitle, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'homePromoBannerSubtitle', 'en', e.target.value)}
            placeholder={`e.g. ${industryDefaults.homePromoBannerSubtitle?.en || 'Enjoy exclusive seasonal benefits on eligible catalog orders.'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <label className="text-xs font-bold text-slate-700">Button CTA Label</label>
          <input
            type="text"
            value={getLocal(db.config.homePromoBannerBtnText, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'homePromoBannerBtnText', 'en', e.target.value)}
            placeholder={`e.g. ${industryDefaults.homePromoBannerBtnText?.en || 'Claim Offer'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <label className="text-xs font-bold text-slate-700">Banner Background Image URL</label>
          <input
            type="url"
            value={db.config.homePromoBannerImg || ''}
            onChange={(e) => updateConfigValue(db, onSaveDb, 'homePromoBannerImg', e.target.value)}
            placeholder="https://images.unsplash.com/photo-..."
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
