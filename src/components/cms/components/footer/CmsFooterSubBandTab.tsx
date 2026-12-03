import React, { useState, useEffect } from 'react';
import { Sparkles, Eye, EyeOff, Save, Loader2, CheckCircle2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { getLoc, setLoc } from './cmsFooterHelpers';
import { getIndustryFooterDefaults } from '../../../../utils/industry/industryFooterDefaults';

interface CmsFooterSubBandTabProps {
  db: StoreDatabase;
  editLang: 'en' | 'si' | 'ta';
  onSave: (updatedConfig: any) => Promise<void> | void;
  isSaving?: boolean;
}

export const CmsFooterSubBandTab: React.FC<CmsFooterSubBandTabProps> = ({
  db,
  editLang,
  onSave,
  isSaving = false
}) => {
  const defaults = getIndustryFooterDefaults(db.config?.industry, db.config?.title, db.config?.trustPillars);
  const initialSubBand = db.config.footerSubBand || defaults.footerSubBand;

  const [subBand, setSubBand] = useState<any>(initialSubBand);
  const [hasChanges, setHasChanges] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const curDefaults = getIndustryFooterDefaults(db.config?.industry, db.config?.title, db.config?.trustPillars);
    if (db.config.footerSubBand) {
      setSubBand(db.config.footerSubBand);
    } else {
      setSubBand(curDefaults.footerSubBand);
    }
    setHasChanges(false);
  }, [db.config.footerSubBand, db.config.industry, db.config.title]);

  const handleFieldChange = (field: string, val: any) => {
    setSubBand((prev: any) => ({
      ...prev,
      [field]: val
    }));
    setHasChanges(true);
  };

  const handleExplicitSave = async () => {
    await onSave({ footerSubBand: subBand });
    setHasChanges(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const isEnabled = subBand.enabled !== false;

  return (
    <div className="space-y-5 animate-fade-in text-left">
      {/* Top Banner explaining Upper Sub-Footer Band & Save action */}
      <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-4.5 h-4.5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Upper Sub-Footer Band System
            </h4>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
              Dynamically renders an authoritative value proposition highlight banner immediately above the main footer columns across all templates.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleFieldChange('enabled', !isEnabled)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border disabled:opacity-50 disabled:cursor-not-allowed ${
              isEnabled 
                ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs hover:bg-emerald-700' 
                : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
            }`}
          >
            {isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{isEnabled ? 'Active / Visible' : 'Hidden'}</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleExplicitSave}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer border-0 shadow-xs disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving...' : hasChanges ? 'Save Changes' : 'Save Band'}</span>
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Sub-footer band configuration successfully persisted to database!</span>
        </div>
      )}

      {/* Main Headline */}
      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-2">
        <label className="block text-xs font-bold text-slate-700">
          Headline Text ({editLang.toUpperCase()})
        </label>
        <input
          type="text"
          disabled={isSaving}
          value={getLoc(subBand.headline, editLang)}
          onChange={(e) => handleFieldChange('headline', setLoc(subBand.headline, e.target.value, editLang))}
          placeholder={getLoc(defaults.footerSubBand.headline, editLang)}
          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:bg-slate-100"
        />
        <p className="text-[10px] text-slate-400">Prominent headline displayed in the highlight band.</p>
      </div>

      {/* Subtext description */}
      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-2">
        <label className="block text-xs font-bold text-slate-700">
          Description Subtext ({editLang.toUpperCase()})
        </label>
        <textarea
          rows={2}
          disabled={isSaving}
          value={getLoc(subBand.subtext, editLang)}
          onChange={(e) => handleFieldChange('subtext', setLoc(subBand.subtext, e.target.value, editLang))}
          placeholder={getLoc(defaults.footerSubBand.subtext, editLang)}
          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:bg-slate-100"
        />
        <p className="text-[10px] text-slate-400">Detailed trust assurance or origin dispatch message.</p>
      </div>

      {/* Action Button Label & Target Route */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            Action Button Label ({editLang.toUpperCase()})
          </label>
          <input
            type="text"
            disabled={isSaving}
            value={getLoc(subBand.buttonText, editLang)}
            onChange={(e) => handleFieldChange('buttonText', setLoc(subBand.buttonText, e.target.value, editLang))}
            placeholder={getLoc(defaults.footerSubBand.buttonText, editLang)}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:bg-slate-100"
          />
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            Target Page / Link
          </label>
          <select
            disabled={isSaving}
            value={subBand.buttonLink || 'shop'}
            onChange={(e) => handleFieldChange('buttonLink', e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:bg-slate-100 cursor-pointer"
          >
            <option value="shop">Shop Catalog (shop)</option>
            <option value="home">Home Page (home)</option>
            <option value="about">About Brand (about)</option>
            <option value="contact">Contact & Inquiries (contact)</option>
          </select>
        </div>
      </div>

      {/* Bottom Save Button */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          disabled={isSaving}
          onClick={handleExplicitSave}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{isSaving ? 'Saving...' : 'Save Sub-Footer Band'}</span>
        </button>
      </div>
    </div>
  );
};
