import React from 'react';
import { Check, Plus } from 'lucide-react';
import { VariantCategoryConfig, StoreDatabase } from '../../../../types';
import { MULTI_INDUSTRY_OPTIONS } from './types';
import { generateVariantCategoryId } from '../../../../utils/idGenerator';

interface AddVariantModalProps {
  showAddVariantModal: boolean;
  setShowAddVariantModal: (show: boolean) => void;
  newVariantName: string;
  setNewVariantName: (val: string) => void;
  newVariantIndustry: string;
  setNewVariantIndustry: (val: string) => void;
  newVariantIndustries: string[];
  setNewVariantIndustries: (vals: string[]) => void;
  newVariantOptionsText: string;
  setNewVariantOptionsText: (val: string) => void;
  allCategories: VariantCategoryConfig[];
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
}

export const AddVariantModal: React.FC<AddVariantModalProps> = ({
  setShowAddVariantModal,
  newVariantName,
  setNewVariantName,
  setNewVariantIndustry,
  newVariantIndustries,
  setNewVariantIndustries,
  newVariantOptionsText,
  setNewVariantOptionsText,
  allCategories,
  db,
  onSaveDb,
  triggerStatus
}) => {
  return (
    <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
      <div className="flex justify-between items-center border-b border-slate-200 pb-3">
        <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Create Custom Variant Category (Multi-Industry Enabled)</h5>
        <button onClick={() => setShowAddVariantModal(false)} className="text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer border-0 bg-transparent">Close</button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Variant Category Name</label>
          <input
            type="text"
            value={newVariantName}
            onChange={(e) => setNewVariantName(e.target.value)}
            placeholder="e.g. Waist Size, Tea Leaf Grade, Voltage"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none font-medium"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Predefined Options (Comma Separated)</label>
          <input
            type="text"
            value={newVariantOptionsText}
            onChange={(e) => setNewVariantOptionsText(e.target.value)}
            placeholder="e.g. 28, 30, 32, 34, 36"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none font-mono"
          />
        </div>
      </div>

      <div className="space-y-1.5 pt-1">
        <label className="block text-[10px] font-bold text-slate-600 uppercase">
          Target Industries (Multi-Industry Facility)
        </label>
        <div className="flex flex-wrap gap-2 pt-1">
          {MULTI_INDUSTRY_OPTIONS.map(ind => {
            const isSelected = newVariantIndustries.includes(ind.id);

            return (
              <button
                key={ind.id}
                type="button"
                onClick={() => {
                  if (ind.id === 'all') {
                    setNewVariantIndustries(['all']);
                    setNewVariantIndustry('all');
                  } else {
                    const sansAll = newVariantIndustries.filter(i => i !== 'all');
                    let next: string[];
                    if (isSelected) {
                      next = sansAll.filter(i => i !== ind.id);
                      if (next.length === 0) next = ['all'];
                    } else {
                      next = [...sansAll, ind.id];
                    }
                    setNewVariantIndustries(next);
                    setNewVariantIndustry(next[0] || 'all');
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                  isSelected
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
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

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
        <button
          onClick={() => setShowAddVariantModal(false)}
          className="px-4 py-1.5 text-xs text-slate-600 border border-slate-200 rounded-xl bg-white hover:bg-slate-100 transition cursor-pointer"
        >
          Cancel
        </button>
        <button
          onClick={() => {
            if (!newVariantName || !newVariantOptionsText) {
              triggerStatus('Please provide category name and at least one option.', 'error');
              return;
            }
            const opts = newVariantOptionsText.split(',').map((s: string) => s.trim()).filter(Boolean);
            const finalInds = newVariantIndustries.length > 0 ? newVariantIndustries : ['all'];

            const newCat: VariantCategoryConfig = {
              id: generateVariantCategoryId(),
              name: newVariantName,
              industry: finalInds[0] || 'all',
              industries: finalInds,
              enabled: true,
              options: opts,
              isCustom: true
            };
            onSaveDb({
              ...db,
              config: {
                ...db.config,
                variantCategories: [...allCategories, newCat]
              }
            });
            setNewVariantName('');
            setNewVariantIndustries(['all']);
            setNewVariantOptionsText('');
            setShowAddVariantModal(false);
            triggerStatus(`Custom variant category "${newVariantName}" created with ${finalInds.length} assigned industries!`, 'success');
          }}
          className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-4 py-1.5 rounded-xl transition cursor-pointer border-0"
        >
          Save & Enable Category
        </button>
      </div>
    </div>
  );
};
