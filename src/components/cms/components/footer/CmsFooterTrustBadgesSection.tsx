import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, Save, Loader2, CheckCircle2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { getLoc, setLoc } from './cmsFooterHelpers';
import { getIndustryFooterDefaults } from '../../../../utils/industry/industryFooterDefaults';
import { generateCmsId } from '../../../../utils/idGenerator';

interface CmsFooterTrustBadgesSectionProps {
  db: StoreDatabase;
  editLang: 'en' | 'si' | 'ta';
  onSave: (updatedConfig: any) => Promise<void> | void;
  isSaving?: boolean;
}

export const CmsFooterTrustBadgesSection: React.FC<CmsFooterTrustBadgesSectionProps> = ({
  db,
  editLang,
  onSave,
  isSaving = false
}) => {
  const defaults = getIndustryFooterDefaults(db.config?.industry, db.config?.title, db.config?.trustPillars);
  const [badges, setBadges] = useState<any[]>(() =>
    db.config.footerTrustBadges && db.config.footerTrustBadges.length > 0 ? db.config.footerTrustBadges : defaults.footerTrustBadges
  );
  const [badgesChanged, setBadgesChanged] = useState(false);
  const [badgesSaved, setBadgesSaved] = useState(false);

  useEffect(() => {
    const cur = getIndustryFooterDefaults(db.config?.industry, db.config?.title, db.config?.trustPillars);
    setBadges(db.config.footerTrustBadges && db.config.footerTrustBadges.length > 0 ? db.config.footerTrustBadges : cur.footerTrustBadges);
    setBadgesChanged(false);
  }, [db.config.footerTrustBadges, db.config.industry, db.config.title]);

  const handleAddBadge = () => {
    const sample = defaults.footerTrustBadges?.[0] || {
      title: { en: 'Authentic Guarantee', si: '', ta: '' },
      desc: { en: 'Strict quality control across all collections.', si: '', ta: '' },
      icon: 'ShieldCheck'
    };
    setBadges(prev => [
      ...prev,
      { id: generateCmsId(), title: sample.title, desc: sample.desc, icon: sample.icon || 'ShieldCheck', enabled: true }
    ]);
    setBadgesChanged(true);
  };

  const handleUpdateBadge = (index: number, updatedItem: any) => {
    setBadges(prev => {
      const next = [...prev];
      next[index] = updatedItem;
      return next;
    });
    setBadgesChanged(true);
  };

  const handleMoveBadge = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= badges.length) return;
    const next = [...badges];
    const [moved] = next.splice(index, 1);
    next.splice(newIndex, 0, moved);
    setBadges(next);
    setBadgesChanged(true);
  };

  const handleToggleBadge = (index: number) => {
    setBadges(prev => {
      const next = [...prev];
      next[index] = { ...next[index], enabled: next[index].enabled === false };
      return next;
    });
    setBadgesChanged(true);
  };

  const handleDeleteBadge = (index: number) => {
    setBadges(prev => prev.filter((_, i) => i !== index));
    setBadgesChanged(true);
  };

  const handleSaveBadges = async () => {
    await onSave({ footerTrustBadges: badges });
    setBadgesChanged(false);
    setBadgesSaved(true);
    setTimeout(() => setBadgesSaved(false), 3000);
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
        <div>
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Footer Trust Badges &amp; Guarantee Seals</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Manage trust badges displayed in the footer. Save changes when ready.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {badgesSaved && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved
            </span>
          )}
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveBadges}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving...' : badgesChanged ? 'Save Changes' : 'Save Badges'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-xs font-bold text-slate-800">Trust Badges ({badges.length})</span>
        <button
          type="button"
          disabled={isSaving}
          onClick={handleAddBadge}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 border-0 shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Trust Badge</span>
        </button>
      </div>

      <div className="space-y-3">
        {badges.map((b, idx) => {
          const isEnabled = b.enabled !== false;
          return (
            <div key={b.id || idx} className={`p-4 border rounded-2xl space-y-3 transition ${isEnabled ? 'bg-slate-50 border-slate-200/80' : 'bg-slate-100/60 border-slate-200 opacity-60'}`}>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-1 w-full sm:w-auto sm:min-w-[200px]">
                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    disabled={isSaving}
                    value={getLoc(b.title, editLang)}
                    onChange={(e) => handleUpdateBadge(idx, { ...b, title: setLoc(b.title, e.target.value, editLang) })}
                    placeholder="Badge Title (e.g. Verified Authentic Quality)"
                    className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    disabled={isSaving}
                    value={b.icon || 'Leaf'}
                    onChange={(e) => handleUpdateBadge(idx, { ...b, icon: e.target.value })}
                    className="w-full sm:w-auto bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="Leaf">Leaf Icon</option>
                    <option value="ShieldCheck">Shield Check</option>
                    <option value="Heart">Heart Icon</option>
                    <option value="Truck">Truck Delivery</option>
                    <option value="Sparkles">Sparkles</option>
                    <option value="Award">Award Ribbon</option>
                  </select>

                  <button
                    type="button"
                    disabled={isSaving || idx === 0}
                    onClick={() => handleMoveBadge(idx, 'up')}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg border-0 bg-transparent disabled:opacity-30 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isSaving || idx === badges.length - 1}
                    onClick={() => handleMoveBadge(idx, 'down')}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg border-0 bg-transparent disabled:opacity-30 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleToggleBadge(idx)}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border cursor-pointer ${
                      isEnabled ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-200 text-slate-600 border-slate-300'
                    }`}
                  >
                    {isEnabled ? 'Active' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleDeleteBadge(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg border-0 bg-transparent cursor-pointer"
                    title="Delete Badge"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                disabled={isSaving}
                value={getLoc(b.desc, editLang)}
                onChange={(e) => handleUpdateBadge(idx, { ...b, desc: setLoc(b.desc, e.target.value, editLang) })}
                placeholder="Detailed badge assurance description."
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
              />
            </div>
          );
        })}
      </div>

      {badges.length > 2 && (
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveBadges}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving...' : 'Save Trust Badges'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
