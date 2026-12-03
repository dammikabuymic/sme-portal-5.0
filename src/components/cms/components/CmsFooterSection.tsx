import React, { useState } from 'react';
import { StoreDatabase } from '../../../types';
import { ConfigService } from '../../../services/configService';
import { 
  FileText, 
  Share2, 
  Navigation, 
  ShieldCheck, 
  Mail, 
  Save, 
  CheckCircle2, 
  Award, 
  Globe,
  Sparkles,
  Loader2
} from 'lucide-react';
import { CmsFooterGeneralSocialTab } from './footer/CmsFooterGeneralSocialTab';
import { CmsFooterNavTab } from './footer/CmsFooterNavTab';
import { CmsFooterPoliciesTab } from './footer/CmsFooterPoliciesTab';
import { CmsFooterBadgesContactTab } from './footer/CmsFooterBadgesContactTab';
import { CmsFooterSubBandTab } from './footer/CmsFooterSubBandTab';

interface CmsFooterSectionProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus?: (msg: string, type: 'success' | 'error') => void;
  activeLanguage?: 'en' | 'si' | 'ta';
}

export function CmsFooterSection({ db, onSaveDb, triggerStatus }: CmsFooterSectionProps) {
  const [subTab, setSubTab] = useState<'general' | 'social' | 'navigation' | 'policies' | 'badges' | 'contact' | 'subfooter'>('general');
  const [editLang, setEditLang] = useState<'en' | 'si' | 'ta'>('en');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Generic Save Handler with ConfigService persistence
  const handleSave = async (updatedConfig: any) => {
    const updatedDb = {
      ...db,
      config: {
        ...db.config,
        ...updatedConfig
      }
    };
    onSaveDb(updatedDb);

    setIsSaving(true);
    try {
      await ConfigService.saveStoreConfig(updatedConfig);
      onSaveDb(updatedDb);
      setSavedSuccess(true);
      if (triggerStatus) {
        triggerStatus('Footer configuration saved and synchronized to database!', 'success');
      }
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      if (triggerStatus) {
        triggerStatus(`Failed to save footer configuration: ${err.message || 'Server error'}`, 'error');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 max-w-4xl text-left">
      {/* Header with Title and Language Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
            <span>Footer & Content Management System</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure every link, menu, trust badge, and policy card displayed in the storefront footer.
          </p>
        </div>

        {/* Language Selector */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
          <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
          {(['en', 'si', 'ta'] as const).map(l => (
            <button
              key={l}
              type="button"
              onClick={() => setEditLang(l)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition cursor-pointer border-0 ${
                editLang === l 
                  ? 'bg-white text-emerald-700 shadow-2xs' 
                  : 'text-slate-600 hover:text-slate-900 bg-transparent'
              }`}
            >
              {l === 'en' ? 'English' : l === 'si' ? 'සිංහල' : 'தமிழ்'}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('general')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border whitespace-normal sm:whitespace-nowrap text-left ${
            subTab === 'general' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100'
          }`}
        >
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>Brand & Copyright</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('social')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border whitespace-normal sm:whitespace-nowrap text-left ${
            subTab === 'social' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100'
          }`}
        >
          <Share2 className="w-3.5 h-3.5 shrink-0" />
          <span>Social Media</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('navigation')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border whitespace-normal sm:whitespace-nowrap text-left ${
            subTab === 'navigation' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100'
          }`}
        >
          <Navigation className="w-3.5 h-3.5 shrink-0" />
          <span>Quick Links & Menus</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('policies')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border whitespace-normal sm:whitespace-nowrap text-left ${
            subTab === 'policies' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Store Policies</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('badges')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border whitespace-normal sm:whitespace-nowrap text-left ${
            subTab === 'badges' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100'
          }`}
        >
          <Award className="w-3.5 h-3.5 shrink-0" />
          <span>Trust Badges</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('contact')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border whitespace-normal sm:whitespace-nowrap text-left ${
            subTab === 'contact' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100'
          }`}
        >
          <Mail className="w-3.5 h-3.5 shrink-0" />
          <span>Newsletter & Office</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('subfooter')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border whitespace-normal sm:whitespace-nowrap text-left ${
            subTab === 'subfooter' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Upper Sub-Footer Band</span>
        </button>
      </div>

      {/* SUBTAB 1 & 2: BRAND INTRO, COPYRIGHT & SOCIAL */}
      {(subTab === 'general' || subTab === 'social') && (
        <CmsFooterGeneralSocialTab
          db={db}
          editLang={editLang}
          subTab={subTab}
          onSave={handleSave}
        />
      )}

      {/* SUBTAB 3: QUICK LINKS & MENUS */}
      {subTab === 'navigation' && (
        <CmsFooterNavTab
          db={db}
          editLang={editLang}
          onSave={handleSave}
        />
      )}

      {/* SUBTAB 4: STORE POLICIES & GUARANTEE CARDS */}
      {subTab === 'policies' && (
        <CmsFooterPoliciesTab
          db={db}
          editLang={editLang}
          onSave={handleSave}
          isSaving={isSaving}
        />
      )}

      {/* SUBTAB 5 & 6: TRUST BADGES & OFFICE CONTACT */}
      {(subTab === 'badges' || subTab === 'contact') && (
        <CmsFooterBadgesContactTab
          db={db}
          editLang={editLang}
          subTab={subTab}
          onSave={handleSave}
          isSaving={isSaving}
        />
      )}

      {/* SUBTAB 7: UPPER SUB-FOOTER HIGHLIGHT BAND */}
      {subTab === 'subfooter' && (
        <CmsFooterSubBandTab
          db={db}
          editLang={editLang}
          onSave={handleSave}
          isSaving={isSaving}
        />
      )}

      {/* Save Notification Status */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {savedSuccess && (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 font-bold animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Saved & Synchronized</span>
            </span>
          )}
          {isSaving && (
            <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
              <span>Saving to database...</span>
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={isSaving}
          onClick={() => handleSave({})}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold transition shadow-2xs cursor-pointer border-0"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{isSaving ? 'Saving Changes...' : 'Save Changes'}</span>
        </button>
      </div>
    </div>
  );
}
