import React, { useState, useEffect } from 'react';
import { Save, Sparkles, Upload, CheckCircle2, AlertCircle, ShieldCheck, Leaf, Globe } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { ConfigService } from '../../../services/configService';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../utils/lowBandwidthHelper';

interface CmsAboutSectionProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  onTranslateField?: (field: string) => void;
  translatingFields?: Record<string, boolean>;
}

export function CmsAboutSection({ db, onSaveDb, onTranslateField, translatingFields = {} }: CmsAboutSectionProps) {
  const getInitialVal = (val: any) => {
    if (!val) return { en: '', si: '', ta: '' };
    if (typeof val === 'string') return { en: val, si: '', ta: '' };
    return { en: val.en || '', si: val.si || '', ta: val.ta || '' };
  };

  const [activeLang, setActiveLang] = useState<'en' | 'si' | 'ta'>('en');
  const [draftTag, setDraftTag] = useState(getInitialVal(db.config.aboutPageTag));
  const [draftTitle, setDraftTitle] = useState(getInitialVal(db.config.aboutTitle));
  const [draftFocusDesc, setDraftFocusDesc] = useState(getInitialVal(db.config.aboutFocusDesc));
  const [draftText, setDraftText] = useState(getInitialVal(db.config.aboutText));
  const [draftAward1Title, setDraftAward1Title] = useState(getInitialVal(db.config.aboutAward1Title));
  const [draftAward1Desc, setDraftAward1Desc] = useState(getInitialVal(db.config.aboutAward1Desc));
  const [draftAward2Title, setDraftAward2Title] = useState(getInitialVal(db.config.aboutAward2Title));
  const [draftAward2Desc, setDraftAward2Desc] = useState(getInitialVal(db.config.aboutAward2Desc));
  const [draftImage, setDraftImage] = useState(db.config.aboutImage || '');

  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    setDraftTag(getInitialVal(db.config.aboutPageTag));
    setDraftTitle(getInitialVal(db.config.aboutTitle));
    setDraftFocusDesc(getInitialVal(db.config.aboutFocusDesc));
    setDraftText(getInitialVal(db.config.aboutText));
    setDraftAward1Title(getInitialVal(db.config.aboutAward1Title));
    setDraftAward1Desc(getInitialVal(db.config.aboutAward1Desc));
    setDraftAward2Title(getInitialVal(db.config.aboutAward2Title));
    setDraftAward2Desc(getInitialVal(db.config.aboutAward2Desc));
    setDraftImage(db.config.aboutImage || '');
  }, [
    db.config.aboutImage,
    db.config.aboutTitle,
    db.config.aboutText,
    db.config.aboutFocusDesc,
    db.config.aboutAward1Title,
    db.config.aboutAward2Title,
    db.config.industry
  ]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError('');
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPEG, PNG, WebP, SVG).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Image size exceeds maximum limit of 10MB.');
      return;
    }

    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64Data = reader.result as string;
          const token = sessionStorage.getItem('csrlmpToken');
          const res = await fetch('/api/v1/upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            credentials: 'include',
            body: JSON.stringify({ image: base64Data, folder: 'store-branding' })
          });
          const data = await res.json();
          if (res.ok && data.url) {
            setDraftImage(data.url);
          } else {
            setUploadError(data.message || data.error || 'Cloudinary upload failed.');
          }
        } catch (err: any) {
          setUploadError('Failed to upload image: ' + err.message);
        } finally {
          setIsUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setUploadError('File read error: ' + err.message);
      setIsUploading(false);
    }
  };

  const handleSaveChanges = async () => {
    setSaveStatus(null);
    if (!draftTitle.en.trim()) {
      setSaveStatus({ message: 'About Us page title (English) is required.', type: 'error' });
      return;
    }

    setIsSaving(true);
    try {
      const updatedConfig = {
        aboutPageTag: draftTag,
        aboutTitle: draftTitle,
        aboutFocusDesc: draftFocusDesc,
        aboutText: draftText,
        aboutAward1Title: draftAward1Title,
        aboutAward1Desc: draftAward1Desc,
        aboutAward2Title: draftAward2Title,
        aboutAward2Desc: draftAward2Desc,
        aboutImage: draftImage.trim()
      };

      await ConfigService.saveStoreConfig(updatedConfig);

      const updatedDb = {
        ...db,
        config: {
          ...db.config,
          ...updatedConfig
        }
      };
      onSaveDb(updatedDb);

      setSaveStatus({ message: 'Changes saved successfully!', type: 'success' });
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err: any) {
      setSaveStatus({
        message: 'Error saving changes. Please retry.',
        type: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 max-w-4xl text-left font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-black text-slate-800">About Us & Brand Story CMS</h3>
          <p className="text-xs text-slate-500 mt-0.5">Edit company background, brand pillars, quality certifications, and facility photos.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Language Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
            {(['en', 'si', 'ta'] as const).map(l => (
              <button
                key={l}
                type="button"
                onClick={() => setActiveLang(l)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition cursor-pointer border-0 ${
                  activeLang === l ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900 bg-transparent'
                }`}
              >
                {l === 'en' ? 'EN' : l === 'si' ? 'සිං' : 'த'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveChanges}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer disabled:opacity-50 shadow-xs"
          >
            {isSaving ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{isSaving ? 'Saving changes... Please wait.' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {saveStatus && (
        <div className={`p-3 rounded-xl flex items-center gap-2 text-xs font-medium ${
          saveStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          {saveStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
          <span>{saveStatus.message}</span>
        </div>
      )}

      {/* Main Story Fields */}
      <div className="space-y-4">
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            About Us Eyebrow Tag ({activeLang.toUpperCase()})
          </label>
          <input
            type="text"
            value={draftTag[activeLang] || ''}
            onChange={(e) => setDraftTag({ ...draftTag, [activeLang]: e.target.value })}
            placeholder="e.g. AUTHENTIC HERITAGE & INDUSTRY EXCELLENCE"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
          />
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Headline / Main Title ({activeLang.toUpperCase()}) <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={draftTitle[activeLang] || ''}
            onChange={(e) => setDraftTitle({ ...draftTitle, [activeLang]: e.target.value })}
            placeholder="e.g. Authentic Origin & Pure Quality Crafting"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-extrabold focus:outline-none"
          />
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Highlight / Focus Statement ({activeLang.toUpperCase()})
          </label>
          <input
            type="text"
            value={draftFocusDesc[activeLang] || ''}
            onChange={(e) => setDraftFocusDesc({ ...draftFocusDesc, [activeLang]: e.target.value })}
            placeholder="e.g. Bridging ancestral craftsmanship with modern quality standards."
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
          />
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Full Story & Mission Narrative ({activeLang.toUpperCase()})
          </label>
          <textarea
            rows={4}
            value={draftText[activeLang] || ''}
            onChange={(e) => setDraftText({ ...draftText, [activeLang]: e.target.value })}
            placeholder="Describe your company background, origin, verified farmer partnerships, and processing standards..."
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
          />
        </div>
      </div>

      {/* Trust & Quality Pillars */}
      <div className="border-t border-slate-100 pt-4 space-y-4">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Key Quality Pillars (Display Cards)</h4>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-3">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
              <ShieldCheck className="w-4 h-4" />
              <span>Pillar 1 Quality Standard</span>
            </div>
            <input
              type="text"
              value={draftAward1Title[activeLang] || ''}
              onChange={(e) => setDraftAward1Title({ ...draftAward1Title, [activeLang]: e.target.value })}
              placeholder="Title (e.g. 100% Quality Standard)"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
            />
            <textarea
              rows={2}
              value={draftAward1Desc[activeLang] || ''}
              onChange={(e) => setDraftAward1Desc({ ...draftAward1Desc, [activeLang]: e.target.value })}
              placeholder="Description (e.g. Certified production adhering to strict quality protocols.)"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
            />
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-3">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
              <Leaf className="w-4 h-4" />
              <span>Pillar 2 Authentic Origin</span>
            </div>
            <input
              type="text"
              value={draftAward2Title[activeLang] || ''}
              onChange={(e) => setDraftAward2Title({ ...draftAward2Title, [activeLang]: e.target.value })}
              placeholder="Title (e.g. Authentic Origin)"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
            />
            <textarea
              rows={2}
              value={draftAward2Desc[activeLang] || ''}
              onChange={(e) => setDraftAward2Desc({ ...draftAward2Desc, [activeLang]: e.target.value })}
              placeholder="Description (e.g. Sourced directly with ethical fair-trade compensation.)"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Featured Photo Section */}
      <div className="border-t border-slate-100 pt-4 space-y-3">
        <label className="block text-xs font-bold text-slate-700">About Story Featured Photo</label>
        
        {uploadError && (
          <div className="p-2.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 items-start">
          <div className="flex-1 w-full space-y-2">
            <input
              type="url"
              value={draftImage}
              onChange={(e) => setDraftImage(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer transition">
                {isUploading ? (
                  <div className="w-3.5 h-3.5 border-2 border-slate-700 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>Upload via Cloudinary</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="hidden"
                />
              </label>
              <span className="text-[11px] text-slate-400">JPG, PNG, WebP up to 10MB</span>
            </div>
          </div>

          {draftImage && (
            <div className="w-24 h-24 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
              <img
                src={sanitizeImageUrl(draftImage) || LOCAL_PRODUCT_PLACEHOLDER_PATH}
                alt="About preview"
                referrerPolicy="no-referrer"
                onError={handleImageFallbackError}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
