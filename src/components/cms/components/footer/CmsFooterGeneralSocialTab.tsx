import React, { useState, useEffect } from 'react';
import { Sparkles, Globe, Save, Loader2, CheckCircle2, FileText } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { getLoc, setLoc } from './cmsFooterHelpers';
import { getIndustryProfile } from '../../../../data/industryProfiles';
import { getIndustryFooterDefaults } from '../../../../utils/industry/industryFooterDefaults';
import { CmsFooterSocialLinksSection } from './CmsFooterSocialLinksSection';

interface CmsFooterGeneralSocialTabProps {
  db: StoreDatabase;
  editLang: 'en' | 'si' | 'ta';
  subTab: 'general' | 'social';
  onSave: (updatedConfig: any) => Promise<void> | void;
  isSaving?: boolean;
}

export const CmsFooterGeneralSocialTab: React.FC<CmsFooterGeneralSocialTabProps> = ({
  db,
  editLang,
  subTab,
  onSave,
  isSaving = false
}) => {
  const footerDefaults = getIndustryFooterDefaults(db.config?.industry, db.config?.title);

  // Brand Copy State
  const [brandBio, setBrandBio] = useState(() => getLoc(db.config.footerDescription, editLang));
  const [copyrightText, setCopyrightText] = useState(() => getLoc(db.config.footerText, editLang));
  const [brandSaved, setBrandSaved] = useState(false);

  // SEO Metadata State
  const [seoTitle, setSeoTitle] = useState(() => getLoc(db.config.seoTitle, editLang));
  const [seoDesc, setSeoDesc] = useState(() => getLoc(db.config.seoDescription, editLang));
  const [ogImageUrl, setOgImageUrl] = useState(() => db.config.ogImage || db.config.heroBannerImage || '');
  const [seoKeywords, setSeoKeywords] = useState(() => db.config.seoKeywords || '');
  const [seoSaved, setSeoSaved] = useState(false);

  useEffect(() => {
    setBrandBio(getLoc(db.config.footerDescription, editLang));
    setCopyrightText(getLoc(db.config.footerText, editLang));
  }, [db.config.footerDescription, db.config.footerText, editLang]);

  useEffect(() => {
    setSeoTitle(getLoc(db.config.seoTitle, editLang));
    setSeoDesc(getLoc(db.config.seoDescription, editLang));
    setOgImageUrl(db.config.ogImage || db.config.heroBannerImage || '');
    setSeoKeywords(db.config.seoKeywords || '');
  }, [db.config.seoTitle, db.config.seoDescription, db.config.ogImage, db.config.heroBannerImage, db.config.seoKeywords, editLang]);

  // Extract from About Us (Requirement I2)
  const handleExtractFromAboutUs = () => {
    const storeTitle = getLoc(db.config.title, editLang) || 'Storefront';
    const aboutTitle = getLoc(db.config.aboutTitle, editLang) || getLoc(db.config.storyTitle, editLang) || '';
    const rawAboutText = getLoc(db.config.aboutText, editLang) || '';

    const cleanedAboutText = rawAboutText
      .replace(/<[^>]*>?/gm, '')
      .replace(/\s+/g, ' ')
      .trim();

    const suggestedTitle = aboutTitle ? `${storeTitle} — ${aboutTitle}` : `${storeTitle} — Official Online Store`;
    const suggestedDesc = cleanedAboutText.length > 155
      ? `${cleanedAboutText.substring(0, 152)}...`
      : (cleanedAboutText || `Explore authentic direct collections from ${storeTitle}.`);

    if (seoTitle && seoDesc) {
      if (!window.confirm('SEO metadata already has values. Do you want to replace them with text extracted from your About Us page?')) {
        return;
      }
    }

    setSeoTitle(suggestedTitle);
    setSeoDesc(suggestedDesc);
    if (!ogImageUrl && db.config.aboutImage) {
      setOgImageUrl(db.config.aboutImage);
    }
  };

  const handleDeriveSeoSuggestions = () => {
    const currentIndustry = db.config.industry || 'spices_condiments';
    const profile = getIndustryProfile(currentIndustry);
    const storeTitle = getLoc(db.config.title, editLang) || 'Storefront';

    const industryName = typeof profile?.name === 'object' ? (profile?.name?.[editLang] || profile?.name?.en) : profile?.name || 'Direct';
    const suggestedTitle = `${storeTitle} — Official Store | ${industryName}`;
    const suggestedDesc = typeof profile?.description === 'object' ? (profile?.description?.[editLang] || profile?.description?.en) : profile?.description || 'Authentic direct-sourced products and premium collections.';
    const suggestedKeywords = `${storeTitle}, Sri Lanka, direct, verified, authentic`;

    if (seoTitle && seoDesc) {
      if (!window.confirm('SEO metadata is already configured. Do you want to update it with active industry suggestions?')) {
        return;
      }
    }

    setSeoTitle(suggestedTitle);
    setSeoDesc(suggestedDesc);
    setSeoKeywords(suggestedKeywords);
  };

  const handleSaveBrandCopy = async () => {
    await onSave({
      footerDescription: setLoc(db.config.footerDescription, brandBio, editLang),
      footerText: setLoc(db.config.footerText, copyrightText, editLang)
    });
    setBrandSaved(true);
    setTimeout(() => setBrandSaved(false), 3000);
  };

  const handleSaveSeoMetadata = async () => {
    await onSave({
      seoTitle: setLoc(db.config.seoTitle, seoTitle, editLang),
      seoDescription: setLoc(db.config.seoDescription, seoDesc, editLang),
      ogImage: ogImageUrl.trim(),
      seoKeywords: seoKeywords.trim()
    });
    setSeoSaved(true);
    setTimeout(() => setSeoSaved(false), 3000);
  };

  if (subTab === 'social') {
    return <CmsFooterSocialLinksSection db={db} onSave={onSave} isSaving={isSaving} />;
  }

  return (
    <div className="space-y-6 text-left">
      {/* Brand & Copyright */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Footer Brand Copy</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Edit bio text and copyright notice shown in the footer.</p>
          </div>
          <div className="flex items-center gap-2">
            {brandSaved && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> Saved
              </span>
            )}
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveBrandCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Brand Details</span>
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            Footer Brand Story / Bio ({editLang.toUpperCase()})
          </label>
          <textarea
            rows={3}
            value={brandBio}
            onChange={(e) => setBrandBio(e.target.value)}
            placeholder={getLoc(footerDefaults.footerDescription, editLang)}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-900"
          />
          <p className="text-[10px] text-slate-500">Displayed beneath the brand logo in the first column of the footer.</p>
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            Footer Copyright Notice ({editLang.toUpperCase()})
          </label>
          <input
            type="text"
            value={copyrightText}
            onChange={(e) => setCopyrightText(e.target.value)}
            placeholder={getLoc(footerDefaults.footerText, editLang)}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-900"
          />
          <p className="text-[10px] text-slate-500">Appears in the very bottom bar of the storefront.</p>
        </div>
      </div>

      {/* SEO & Social Sharing Metadata */}
      <div className="border-t border-slate-100 pt-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              <span>SEO & Social Sharing Metadata</span>
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Controls browser title tags, Google search snippets, and OpenGraph social preview cards.</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExtractFromAboutUs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition cursor-pointer"
              title="Extract meta title and description suggestions from your About Us content"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              <span>Extract from About Us</span>
            </button>

            <button
              type="button"
              onClick={handleDeriveSeoSuggestions}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span>Suggest from Industry</span>
            </button>

            {seoSaved && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> Saved
              </span>
            )}
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveSeoMetadata}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save SEO Metadata</span>
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-3">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-700">
                SEO Meta Title ({editLang.toUpperCase()})
              </label>
              <span className={`text-[10px] font-mono font-bold ${seoTitle.length > 60 ? 'text-amber-600' : 'text-slate-400'}`}>
                {seoTitle.length}/60 chars
              </span>
            </div>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder={`${getLoc(db.config.title, editLang) || 'Storefront'} — Official Online Store`}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500 mt-1 text-slate-900"
            />
            <p className="text-[10px] text-slate-400 mt-0.5">Recommended length: 50-60 characters for search engine title tags.</p>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-700">
                SEO Meta Description ({editLang.toUpperCase()})
              </label>
              <span className={`text-[10px] font-mono font-bold ${seoDesc.length > 160 ? 'text-amber-600' : 'text-slate-400'}`}>
                {seoDesc.length}/160 chars
              </span>
            </div>
            <textarea
              rows={2}
              value={seoDesc}
              onChange={(e) => setSeoDesc(e.target.value)}
              placeholder={getLoc(footerDefaults.footerDescription, editLang)}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 mt-1 text-slate-900"
            />
            <p className="text-[10px] text-slate-400 mt-0.5">Recommended length: 120-160 characters for search snippet previews.</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              SEO Keywords (Comma Separated)
            </label>
            <input
              type="text"
              value={seoKeywords}
              onChange={(e) => setSeoKeywords(e.target.value)}
              placeholder="direct, authentic, verified, islandwide delivery"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 mt-1 text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Social Share Preview Image URL (og:image)
            </label>
            <input
              type="url"
              value={ogImageUrl}
              onChange={(e) => setOgImageUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/... or https://images.unsplash.com/..."
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 mt-1 text-slate-900"
            />
            <p className="text-[10px] text-slate-400 mt-0.5">Image shown when sharing the store link on WhatsApp, Facebook, iMessage, and Twitter (1200x630px recommended).</p>
          </div>
        </div>
      </div>
    </div>
  );
};
