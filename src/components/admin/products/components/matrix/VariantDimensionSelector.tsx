import React, { useState } from 'react';
import { Layers, Plus, CheckCircle2 } from 'lucide-react';

export interface AttributeDimension {
  id: string;
  name: string;
  options: string[];
}

interface VariantDimensionSelectorProps {
  attributes: AttributeDimension[];
  selectedOptions: Record<string, string[]>;
  onToggleOption: (dimId: string, option: string) => void;
  onAddOptionToDimension: (dimId: string, optionInput: string) => void;
  onAddAttributeDimension: (name: string) => void;
}

export const VariantDimensionSelector: React.FC<VariantDimensionSelectorProps> = ({
  attributes,
  selectedOptions,
  onToggleOption,
  onAddOptionToDimension,
  onAddAttributeDimension,
}) => {
  const [newAttrName, setNewAttrName] = useState('');

  const handleAdd = () => {
    const trimmed = newAttrName.trim();
    if (!trimmed) return;
    onAddAttributeDimension(trimmed);
    setNewAttrName('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <Layers className="w-4 h-4 text-emerald-600" /> 1. Select Attribute Dimensions & Options
        </h4>
        <span className="text-[10px] text-slate-400 font-bold">Pick options to build matrix</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {attributes.map(dim => {
          const selectedList = selectedOptions[dim.id] || [];

          return (
            <div key={dim.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-xs text-slate-800">{dim.name}</span>
                <span className="text-[10px] font-mono font-bold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  {selectedList.length} Selected
                </span>
              </div>

              {/* Option Pill Buttons */}
              <div className="flex flex-wrap gap-1.5">
                {dim.options.map(opt => {
                  const isSelected = selectedList.includes(opt);

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onToggleOption(dim.id, opt)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                        isSelected
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      <span>{opt}</span>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Custom Option Input */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Add option (e.g. 2kg)..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onAddOptionToDimension(dim.id, (e.target as HTMLInputElement).value);
                      (e.target as HTMLInputElement).value = '';
                    }
                  }}
                  className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 flex-1 font-sans"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Add New Attribute Dimension */}
      <div className="flex items-center gap-2 bg-slate-100/70 p-3 rounded-2xl border border-slate-200">
        <input
          type="text"
          placeholder="Add custom attribute dimension (e.g. Grade, Pack Type, Color)..."
          value={newAttrName}
          onChange={(e) => setNewAttrName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 flex-1 font-sans"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition flex items-center gap-1 cursor-pointer border-0 shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Attribute
        </button>
      </div>
    </div>
  );
};
