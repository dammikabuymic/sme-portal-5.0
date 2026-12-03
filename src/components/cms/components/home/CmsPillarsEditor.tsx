import React, { useState, useEffect } from 'react';
import { ShieldCheck, Save, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { getLocal } from './cmsHomeHelpers';
import { ConfigService } from '../../../../services/configService';
import { getIndustryContentDefaults } from '../../../../data/industry-profiles/industryContentDefaults';

interface CmsPillarsEditorProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
}

export const CmsPillarsEditor: React.FC<CmsPillarsEditorProps> = ({
  db,
  onSaveDb
}) => {
  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  const defaultPillars = industryDefaults.trustPillars || [];

  const [pillars, setPillars] = useState(() => (
    db.config.trustPillars && db.config.trustPillars.length > 0 ? db.config.trustPillars : defaultPillars
  ));
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    const cur = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
    setPillars(db.config.trustPillars && db.config.trustPillars.length > 0 ? db.config.trustPillars : (cur.trustPillars || []));
  }, [db.config.trustPillars, db.config.industry, db.config.industrySector]);

  const handleUpdatePillar = (idx: number, field: string, val: any) => {
    const updated = [...pillars];
    updated[idx] = { ...updated[idx], [field]: val };
    setPillars(updated);
    onSaveDb({ ...db, config: { ...db.config, trustPillars: updated } });
  };

  const handleSavePillars = async () => {
    setIsSaving(true);
    setSaveStatus(null);
    try {
      await ConfigService.saveStoreConfig({ trustPillars: pillars });
      onSaveDb({ ...db, config: { ...db.config, trustPillars: pillars } });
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
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Storefront Value Trust Pillars (The 4 Quality Guarantees)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Appears below the hero banner on all templates to build immediate consumer buyer trust.</p>
        </div>

        <button
          type="button"
          disabled={isSaving}
          onClick={handleSavePillars}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 self-start sm:self-auto"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pillars.map((pillar, idx) => (
          <div key={pillar.id || idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-black uppercase text-slate-400">Pillar #{idx + 1}</span>
              <div className="flex items-center gap-1.5">
                <label className="text-[10px] font-bold text-slate-500">Icon:</label>
                <select
                  value={pillar.icon || 'Leaf'}
                  onChange={(e) => handleUpdatePillar(idx, 'icon', e.target.value)}
                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[10px] font-bold"
                >
                  <option value="Leaf">Leaf / Signature Badge</option>
                  <option value="Truck">Truck (Delivery)</option>
                  <option value="Award">Award (Direct/Quality)</option>
                  <option value="ShieldCheck">Shield (Security)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Title</label>
              <input
                type="text"
                value={getLocal(pillar.title, 'en')}
                onChange={(e) => {
                  const updatedTitle = typeof pillar.title === 'object' ? { ...pillar.title, en: e.target.value } : { en: e.target.value, si: '', ta: '' };
                  handleUpdatePillar(idx, 'title', updatedTitle);
                }}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none mt-1"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Subtitle / Description</label>
              <input
                type="text"
                value={getLocal(pillar.desc, 'en')}
                onChange={(e) => {
                  const updatedDesc = typeof pillar.desc === 'object' ? { ...pillar.desc, en: e.target.value } : { en: e.target.value, si: '', ta: '' };
                  handleUpdatePillar(idx, 'desc', updatedDesc);
                }}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none mt-1"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
