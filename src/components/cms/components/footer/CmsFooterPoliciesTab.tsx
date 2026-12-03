import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Save, Loader2, CheckCircle2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { getLoc, setLoc } from './cmsFooterHelpers';
import { getIndustryFooterDefaults } from '../../../../utils/industry/industryFooterDefaults';
import { generateCmsId } from '../../../../utils/idGenerator';

interface CmsFooterPoliciesTabProps {
  db: StoreDatabase;
  editLang: 'en' | 'si' | 'ta';
  onSave: (updatedConfig: any) => Promise<void> | void;
  isSaving?: boolean;
}

export const CmsFooterPoliciesTab: React.FC<CmsFooterPoliciesTabProps> = ({
  db,
  editLang,
  onSave,
  isSaving = false
}) => {
  const defaults = getIndustryFooterDefaults(db.config?.industry, db.config?.title, db.config?.trustPillars);
  const [policies, setPolicies] = useState<any[]>(() => 
    db.config.footerPolicies && db.config.footerPolicies.length > 0 ? db.config.footerPolicies : defaults.footerPolicies
  );
  const [title, setTitle] = useState<any>(() => db.config.footerPoliciesTitle || defaults.footerPoliciesTitle);
  const [hasChanges, setHasChanges] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const cur = getIndustryFooterDefaults(db.config?.industry, db.config?.title, db.config?.trustPillars);
    setPolicies(db.config.footerPolicies && db.config.footerPolicies.length > 0 ? db.config.footerPolicies : cur.footerPolicies);
    setTitle(db.config.footerPoliciesTitle || cur.footerPoliciesTitle);
    setHasChanges(false);
  }, [db.config.footerPolicies, db.config.footerPoliciesTitle, db.config.industry, db.config.title]);

  const handleAddPolicy = () => {
    const sample = defaults.footerPolicies?.[0] || {
      title: { en: 'Authenticity Guarantee', si: '', ta: '' },
      text: { en: 'Verified authenticity and certified standard.', si: '', ta: '' }
    };
    const newPolicy = {
      id: generateCmsId(),
      title: sample.title,
      text: sample.text,
      icon: sample.icon || 'ShieldCheck'
    };
    setPolicies(prev => [...prev, newPolicy]);
    setHasChanges(true);
  };

  const handleUpdatePolicy = (index: number, updatedItem: any) => {
    setPolicies(prev => {
      const next = [...prev];
      next[index] = updatedItem;
      return next;
    });
    setHasChanges(true);
  };

  const handleDeletePolicy = (index: number) => {
    setPolicies(prev => prev.filter((_, i) => i !== index));
    setHasChanges(true);
  };

  const handleExplicitSave = async () => {
    await onSave({
      footerPoliciesTitle: title,
      footerPolicies: policies
    });
    setHasChanges(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="space-y-5 text-left">
      {/* Top action bar with explicit save */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
        <div>
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Store Policies & Assurances (Footer Column 3)
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Changes are edited locally. Click "Save Policies" to synchronize to live database.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {saveSuccess && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved
            </span>
          )}
          <button
            type="button"
            disabled={isSaving}
            onClick={handleExplicitSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving...' : hasChanges ? 'Save Changes' : 'Save Policies'}</span>
          </button>
        </div>
      </div>

      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
        <label className="block text-xs font-bold text-slate-700">
          Section Heading ({editLang.toUpperCase()})
        </label>
        <input
          type="text"
          disabled={isSaving}
          value={getLoc(title, editLang)}
          onChange={(e) => {
            setTitle(setLoc(title, e.target.value, editLang));
            setHasChanges(true);
          }}
          placeholder={getLoc(defaults.footerPoliciesTitle, editLang)}
          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none disabled:opacity-50"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <span className="text-xs font-bold text-slate-800">Policy Cards (Column 3)</span>
        <button
          type="button"
          disabled={isSaving}
          onClick={handleAddPolicy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border-0 shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Policy Card</span>
        </button>
      </div>

      <div className="space-y-3">
        {policies.map((pol, idx) => (
          <div key={pol.id || idx} className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                disabled={isSaving}
                value={getLoc(pol.title, editLang)}
                onChange={(e) => handleUpdatePolicy(idx, { ...pol, title: setLoc(pol.title, e.target.value, editLang) })}
                placeholder="Policy Title (e.g. Authenticity Guarantee)"
                className="flex-1 min-w-0 w-full sm:w-auto bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold focus:outline-none disabled:opacity-50"
              />

              <select
                disabled={isSaving}
                value={pol.icon || 'ShieldCheck'}
                onChange={(e) => handleUpdatePolicy(idx, { ...pol, icon: e.target.value })}
                className="w-full sm:w-auto bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none disabled:opacity-50 cursor-pointer"
              >
                <option value="Leaf">Leaf Icon</option>
                <option value="ShieldCheck">Shield Check</option>
                <option value="Heart">Heart / Pledge</option>
                <option value="Truck">Truck / Shipping</option>
                <option value="Award">Award / Quality</option>
              </select>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleDeletePolicy(idx)}
                className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg transition cursor-pointer border-0 bg-transparent disabled:opacity-50"
                title="Delete policy"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={2}
              disabled={isSaving}
              value={getLoc(pol.text, editLang)}
              onChange={(e) => handleUpdatePolicy(idx, { ...pol, text: setLoc(pol.text, e.target.value, editLang) })}
              placeholder="Detailed policy text or customer assurance description."
              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none disabled:opacity-50"
            />
          </div>
        ))}
      </div>

      {policies.length > 2 && (
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            disabled={isSaving}
            onClick={handleExplicitSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving...' : 'Save Policies (Column 3)'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
