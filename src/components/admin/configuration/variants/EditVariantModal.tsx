import React from 'react';
import { Edit2, Check, Plus } from 'lucide-react';
import { VariantCategoryConfig, StoreDatabase } from '../../../../types';
import { MULTI_INDUSTRY_OPTIONS } from './types';

interface EditVariantModalProps {
  editingVariantCategory: VariantCategoryConfig;
  setEditingVariantCategory: (cat: VariantCategoryConfig | null) => void;
  editVariantOptionsText: string;
  setEditVariantOptionsText: (text: string) => void;
  allCategories: VariantCategoryConfig[];
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
}

export const EditVariantModal: React.FC<EditVariantModalProps> = ({
  editingVariantCategory,
  setEditingVariantCategory,
  editVariantOptionsText,
  setEditVariantOptionsText,
  allCategories,
  db,
  onSaveDb,
  triggerStatus
}) => {
  return (
    <div className="p-5 bg-indigo-50/60 border border-indigo-200 rounded-2xl space-y-4 animate-fade-in">
      <div className="flex justify-between items-center border-b border-indigo-200/80 pb-3">
        <h5 className="text-xs font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-2">
          <Edit2 className="w-4 h-4 text-indigo-600" /> Edit Variant Category: {editingVariantCategory.name}
        </h5>
        <button onClick={() => setEditingVariantCategory(null)} className="text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer border-0 bg-transparent">Cancel</button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Variant Category Name</label>
          <input
            type="text"
            value={editingVariantCategory.name}
            onChange={(e) => setEditingVariantCategory({ ...editingVariantCategory, name: e.target.value })}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none font-semibold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Predefined Option Values (Comma Separated)</label>
          <input
            type="text"
            value={editVariantOptionsText}
            onChange={(e) => setEditVariantOptionsText(e.target.value)}
            placeholder="e.g. 50g, 100g, 250g, 500g, 1kg"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none font-mono"
          />
        </div>
      </div>

      <div className="space-y-1.5 pt-1">
        <label className="block text-[10px] font-bold text-slate-600 uppercase">
          Target Industries (Multi-Industry Assignment)
        </label>
        <p className="text-[11px] text-slate-500">
          Select one or multiple industries to assign this variant attribute to. Choose "All SME Industries" to enable universally.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {MULTI_INDUSTRY_OPTIONS.map(ind => {
            const activeList = editingVariantCategory.industries && editingVariantCategory.industries.length > 0
              ? editingVariantCategory.industries
              : [editingVariantCategory.industry || 'all'];
            const isSelected = activeList.includes(ind.id);

            return (
              <button
                key={ind.id}
                type="button"
                onClick={() => {
                  let nextList: string[];
                  if (ind.id === 'all') {
                    nextList = ['all'];
                  } else {
                    const sansAll = activeList.filter(i => i !== 'all');
                    if (isSelected) {
                      nextList = sansAll.filter(i => i !== ind.id);
                      if (nextList.length === 0) nextList = ['all'];
                    } else {
                      nextList = [...sansAll, ind.id];
                    }
                  }
                  setEditingVariantCategory({
                    ...editingVariantCategory,
                    industries: nextList,
                    industry: nextList[0] || 'all'
                  });
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {isSelected ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Plus className="w-3.5 h-3.5 shrink-0 text-slate-400" />}
                {ind.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-indigo-200/60">
        <button
          type="button"
          onClick={() => setEditingVariantCategory(null)}
          className="px-4 py-1.5 text-xs text-slate-600 border border-slate-200 rounded-xl bg-white hover:bg-slate-100 transition cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            const opts = editVariantOptionsText.split(',').map(s => s.trim()).filter(Boolean);
            if (!editingVariantCategory.name || opts.length === 0) {
              alert('Please enter category name and at least one option value.');
              return;
            }
            const finalIndustries = editingVariantCategory.industries && editingVariantCategory.industries.length > 0
              ? editingVariantCategory.industries
              : [editingVariantCategory.industry || 'all'];

            const updatedCat: VariantCategoryConfig = {
              ...editingVariantCategory,
              industries: finalIndustries,
              industry: finalIndustries[0] || 'all',
              options: opts
            };
            const updatedCats = allCategories.map((c: VariantCategoryConfig) => c.id === updatedCat.id ? updatedCat : c);
            onSaveDb({
              ...db,
              config: {
                ...db.config,
                variantCategories: updatedCats
              }
            });
            setEditingVariantCategory(null);
            setEditVariantOptionsText('');
            triggerStatus(`Variant Category "${updatedCat.name}" updated with ${finalIndustries.length} assigned industries & saved!`, 'success');
          }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-1.5 rounded-xl transition cursor-pointer border-0"
        >
          Save & Synchronize to Database
        </button>
      </div>
    </div>
  );
};
