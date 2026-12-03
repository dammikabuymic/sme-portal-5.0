import React from 'react';
import { Edit2 } from 'lucide-react';
import { VariantCategoryConfig, StoreDatabase } from '../../../../types';
import { getIndustryLabel } from './types';

interface VariantCardProps {
  vcat: VariantCategoryConfig;
  allCategories: VariantCategoryConfig[];
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  setEditingVariantCategory: (cat: VariantCategoryConfig | null) => void;
  setEditVariantOptionsText: (text: string) => void;
}

export const VariantCard: React.FC<VariantCardProps> = ({
  vcat,
  allCategories,
  db,
  onSaveDb,
  triggerStatus,
  setEditingVariantCategory,
  setEditVariantOptionsText
}) => {
  const assignedIndustries = vcat.industries && vcat.industries.length > 0
    ? vcat.industries
    : [vcat.industry || 'all'];

  return (
    <div key={vcat.id} className={`p-4 border rounded-2xl bg-white shadow-3xs space-y-3 transition-all ${vcat.enabled ? 'border-slate-200' : 'border-slate-200/60 opacity-75 bg-slate-50/50'}`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <h5 className="text-xs font-bold text-slate-900 mr-1">{vcat.name}</h5>
            {vcat.isCustom && (
              <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">Custom</span>
            )}
            {assignedIndustries.map((indKey) => (
              <span key={indKey} className="bg-slate-100 text-slate-600 border border-slate-200 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
                {getIndustryLabel(indKey)}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingVariantCategory(vcat);
              setEditVariantOptionsText(vcat.options.join(', '));
            }}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition border-0 bg-transparent cursor-pointer"
            title="Edit Variant Category & Target Industries"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] text-slate-500 font-medium">{vcat.enabled ? 'Enabled' : 'Disabled'}</span>
          <button
            type="button"
            onClick={() => {
              const updated = allCategories.map((c: VariantCategoryConfig) => c.id === vcat.id ? { ...c, enabled: !c.enabled } : c);
              onSaveDb({
                ...db,
                config: {
                  ...db.config,
                  variantCategories: updated
                }
              });
              triggerStatus(`Category "${vcat.name}" status updated!`, 'success');
            }}
            className={`w-10 h-5 rounded-full transition-colors relative border-0 cursor-pointer ${vcat.enabled ? 'bg-emerald-600' : 'bg-slate-300'}`}
          >
            <span className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full transition-transform ${vcat.enabled ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-slate-50 p-3 rounded-xl border border-slate-100">
        {vcat.options.map((opt, i) => (
          <span key={i} className="bg-white border border-slate-200 text-slate-700 font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg">
            {opt}
          </span>
        ))}
      </div>
    </div>
  );
};
