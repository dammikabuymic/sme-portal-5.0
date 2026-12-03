import React from 'react';
import { Layers, Plus, Trash2, Check, Sparkles } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { INDUSTRY_TEMPLATES } from '../constants';

interface InventoryMatrixViewProps {
  db: StoreDatabase;
  selectedParentProduct: string;
  setSelectedParentProduct: (id: string) => void;
  selectedTemplate: string;
  setSelectedTemplate: (id: string) => void;
  customAttributes: { name: string; values: string[] }[];
  setCustomAttributes: React.Dispatch<React.SetStateAction<{ name: string; values: string[] }[]>>;
  newAttrName: string;
  setNewAttrName: (name: string) => void;
  newAttrValue: string;
  setNewAttrValue: (val: string) => void;
  activeAttrIndexForValue: number | null;
  setActiveAttrIndexForValue: (idx: number | null) => void;
  generatedSkus: any[];
  setGeneratedSkus: React.Dispatch<React.SetStateAction<any[]>>;
  skuPatternPrefix: string;
  setSkuPatternPrefix: (pref: string) => void;
  handleGenerateMatrix: () => void;
  handleCommitMatrix: () => void;
  renderLocal: (val: any) => string;
  t?: (key: string) => string;
}

export function InventoryMatrixView({
  db,
  selectedParentProduct,
  setSelectedParentProduct,
  selectedTemplate,
  setSelectedTemplate,
  customAttributes,
  setCustomAttributes,
  newAttrName,
  setNewAttrName,
  newAttrValue,
  setNewAttrValue,
  activeAttrIndexForValue,
  setActiveAttrIndexForValue,
  generatedSkus,
  setGeneratedSkus,
  skuPatternPrefix,
  setSkuPatternPrefix,
  handleGenerateMatrix,
  handleCommitMatrix,
  renderLocal,
  t = (k: string) => k
}: InventoryMatrixViewProps) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6 text-left">
      <div className="border-b border-slate-200 pb-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-600" />
          {t('inv_matrix_title') || 'Product Matrix & Combinatorial SKU Generator'}
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          {t('inv_matrix_desc') || 'Automate multi-variant inventory creation by defining attribute combinations (Grades, Sizes, Formats).'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('inv_matrix_step1') || '1. Parent Master Product'}</label>
            <select
              value={selectedParentProduct}
              onChange={(e) => setSelectedParentProduct(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">{t('inv_matrix_choose_parent') || '-- Choose Product Master --'}</option>
              {db.products.map(p => (
                <option key={p.id} value={p.id}>{renderLocal(p.name)} ({p.sku || 'No SKU'})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t('inv_matrix_step2') || '2. Preset Industry Attribute Template'}</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {INDUSTRY_TEMPLATES.map(tmpl => (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => setSelectedTemplate(tmpl.id)}
                  className={`p-3 text-left rounded-xl border text-xs transition ${
                    selectedTemplate === tmpl.id
                      ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 font-bold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {tmpl.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold text-slate-700">{t('inv_matrix_step3') || '3. Attribute Specifications'}</label>
            </div>
            <div className="space-y-3">
              {customAttributes.map((attr, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-900">{attr.name}</span>
                    <button
                      type="button"
                      onClick={() => setCustomAttributes(customAttributes.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {attr.values.map((val, vIdx) => (
                      <span key={vIdx} className="bg-white border border-slate-200 text-slate-800 text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1">
                        {val}
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...customAttributes];
                            updated[idx].values = updated[idx].values.filter((_, i) => i !== vIdx);
                            setCustomAttributes(updated);
                          }}
                          className="hover:text-rose-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  {activeAttrIndexForValue === idx ? (
                    <div className="flex flex-wrap gap-2 mt-2">
                      <input
                        type="text"
                        placeholder="Value (e.g. 500g)"
                        value={newAttrValue}
                        onChange={(e) => setNewAttrValue(e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs grow"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newAttrValue.trim()) return;
                          const updated = [...customAttributes];
                          updated[idx].values.push(newAttrValue.trim());
                          setCustomAttributes(updated);
                          setNewAttrValue('');
                          setActiveAttrIndexForValue(null);
                        }}
                        className="bg-indigo-600 text-white px-3 py-1 rounded-lg text-xs font-bold"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveAttrIndexForValue(idx)}
                      className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-1 mt-1"
                    >
                      <Plus className="w-3 h-3" /> Add Value Choice
                    </button>
                  )}
                </div>
              ))}

              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="New Attribute Name (e.g. Color)"
                  value={newAttrName}
                  onChange={(e) => setNewAttrName(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs grow"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newAttrName.trim()) return;
                    setCustomAttributes([...customAttributes, { name: newAttrName.trim(), values: [] }]);
                    setNewAttrName('');
                  }}
                  className="bg-slate-900 text-white px-4 py-1.5 rounded-xl text-xs font-bold"
                >
                  Add Attr
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleGenerateMatrix}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> {t('inv_matrix_compute_btn') || 'Compute Combinatorial Matrix'}
            </button>
          </div>
        </div>

        <div className="space-y-4 border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0 lg:pl-6">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">{t('inv_matrix_generated_title') || 'Generated Prospective SKUs'} ({generatedSkus.length})</h4>
            {generatedSkus.length > 0 && (
              <button
                type="button"
                onClick={handleCommitMatrix}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> {t('inv_matrix_commit_btn') || 'Commit All to Catalog'}
              </button>
            )}
          </div>

          <div className="max-h-[450px] overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
            {generatedSkus.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs italic">
                {t('inv_matrix_empty') || 'Select parent product & parameters, then click "Compute Combinatorial Matrix".'}
              </div>
            ) : (
              generatedSkus.map((item, idx) => (
                <div key={idx} className="p-3 bg-white flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50">
                  <div>
                    <span className="font-mono font-bold text-indigo-900">{item.sku_code}</span>
                    <p className="text-slate-600 text-[11px] font-medium">{item.variant_name}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-900">Rs. {item.price}</span>
                    <span className="text-[10px] text-slate-400 block">{item.stock} initial stock</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
