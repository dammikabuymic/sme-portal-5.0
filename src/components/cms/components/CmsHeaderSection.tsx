import React, { useState, useEffect } from 'react';
import { Save, Sparkles, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { ConfigService } from '../../../services/configService';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../utils/lowBandwidthHelper';

interface CmsHeaderSectionProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  getLocalVal?: (field: any, lang: string) => string;
  cmsExpandOtherLangs: boolean;
  onTranslateField: (field: string) => void;
  translatingFields: Record<string, boolean>;
}

export function CmsHeaderSection({
  db,
  onSaveDb,
  cmsExpandOtherLangs,
  onTranslateField,
  translatingFields
}: CmsHeaderSectionProps) {
  const getInitialVal = (val: any) => {
    if (!val) return { en: '', si: '', ta: '' };
    if (typeof val === 'string') return { en: val, si: '', ta: '' };
    return { en: val.en || '', si: val.si || '', ta: val.ta || '' };
  };

  const [draftTitle, setDraftTitle] = useState(getInitialVal(db.config.title));
  const [draftTagline, setDraftTagline] = useState(getInitialVal(db.config.tagline));
  const [draftLogoUrl, setDraftLogoUrl] = useState(db.config.logoUrl || '');
  
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Keep drafts in sync if db.config changes externally and no unsaved changes
  useEffect(() => {
    setDraftTitle(getInitialVal(db.config.title));
    setDraftTagline(getInitialVal(db.config.tagline));
    setDraftLogoUrl(db.config.logoUrl || '');
  }, [db.config.title, db.config.tagline, db.config.logoUrl, db.config.industry]);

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
            setDraftLogoUrl(data.url);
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
      setSaveStatus({ message: 'Store Title (English) is required.', type: 'error' });
      return;
    }

    setIsSaving(true);
    try {
      const updatedConfig = {
        title: draftTitle,
        tagline: draftTagline,
        logoUrl: draftLogoUrl.trim()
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
      // Preserve unsaved draft after error
      setSaveStatus({
        message: 'Error saving changes. Please retry.',
        type: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 max-w-3xl text-left font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-black text-slate-800">Store Header & Branding CMS</h3>
          <p className="text-xs text-slate-500 mt-0.5">Configure store brand name, tagline across languages, and company logo.</p>
        </div>
        <button
          type="button"
          onClick={handleSaveChanges}
          disabled={isSaving}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0"
        >
          {isSaving ? (
            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>{isSaving ? 'Saving changes... Please wait.' : 'Save Changes'}</span>
        </button>
      </div>

      {saveStatus && (
        <div className={`p-3.5 rounded-2xl flex items-center gap-2 text-xs font-bold animate-fade-in ${
          saveStatus.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          {saveStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />}
          <span>{saveStatus.message}</span>
        </div>
      )}

      {/* Store Title */}
      <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-700">Store Title (English) *</label>
          <button
            type="button"
            onClick={() => onTranslateField('title')}
            disabled={translatingFields['title']}
            className="flex items-center gap-1 text-[11px] font-bold text-pink-600 hover:text-pink-700 border-0 bg-transparent cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Auto-Localize (SI / TA)
          </button>
        </div>
        <input
          type="text"
          required
          value={draftTitle.en}
          onChange={(e) => setDraftTitle({ ...draftTitle, en: e.target.value })}
          placeholder="e.g. Storefront Title"
          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
        />

        {cmsExpandOtherLangs && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/60">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Sinhala Title</label>
              <input
                type="text"
                value={draftTitle.si}
                onChange={(e) => setDraftTitle({ ...draftTitle, si: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Tamil Title</label>
              <input
                type="text"
                value={draftTitle.ta}
                onChange={(e) => setDraftTitle({ ...draftTitle, ta: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Tagline */}
      <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-700">Tagline / Mission (English)</label>
          <button
            type="button"
            onClick={() => onTranslateField('tagline')}
            disabled={translatingFields['tagline']}
            className="flex items-center gap-1 text-[11px] font-bold text-pink-600 hover:text-pink-700 border-0 bg-transparent cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Auto-Localize (SI / TA)
          </button>
        </div>
        <input
          type="text"
          value={draftTagline.en}
          onChange={(e) => setDraftTagline({ ...draftTagline, en: e.target.value })}
          placeholder="e.g. Premium handcrafted collections & direct client delivery"
          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
        />

        {cmsExpandOtherLangs && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/60">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Sinhala Tagline</label>
              <input
                type="text"
                value={draftTagline.si}
                onChange={(e) => setDraftTagline({ ...draftTagline, si: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Tamil Tagline</label>
              <input
                type="text"
                value={draftTagline.ta}
                onChange={(e) => setDraftTagline({ ...draftTagline, ta: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Logo Upload & URL */}
      <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
        <label className="block text-xs font-bold text-slate-700">Brand Logo Asset</label>
        
        <div className="flex flex-col sm:flex-row items-center gap-4">
          {draftLogoUrl ? (
            <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 p-2 flex items-center justify-center shrink-0">
              <img
                src={sanitizeImageUrl(draftLogoUrl) || LOCAL_PRODUCT_PLACEHOLDER_PATH}
                alt="Store Logo Preview"
                referrerPolicy="no-referrer"
                onError={handleImageFallbackError}
                className="max-h-full max-w-full object-contain"
              />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-xl bg-slate-200/60 border border-slate-300 flex items-center justify-center text-slate-400 text-[10px] font-bold shrink-0">
              No Logo
            </div>
          )}

          <div className="flex-1 w-full min-w-0 space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={draftLogoUrl}
                onChange={(e) => setDraftLogoUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/... or paste image URL"
                className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
              />
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-slate-200 hover:bg-slate-300 rounded-xl text-xs font-bold text-slate-700 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploading ? 'Uploading...' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="hidden"
                />
              </label>
            </div>
            {uploadError && (
              <p className="text-[11px] text-rose-600 font-semibold">{uploadError}</p>
            )}
            <p className="text-[10px] text-slate-400">Supported formats: PNG, SVG, WebP, JPG. Transparent background recommended (max 10MB).</p>
          </div>
        </div>
      </div>
    </div>
  );
}
