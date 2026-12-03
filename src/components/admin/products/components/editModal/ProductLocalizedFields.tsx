import React from 'react';
import { Globe, Sparkles, Tag, Plus } from 'lucide-react';
import { Product, StoreDatabase } from '../../../../../types';
import { getIndustryProfile } from '../../../../../data/industry-profiles/storefrontProfiles';
import { isAutoTranslationEnabled } from '../../../../../utils/adminViewMode';

interface ProductLocalizedFieldsProps {
  activeLanguage: 'en' | 'si' | 'ta';
  editingProduct: Partial<Product>;
  setEditingProduct: React.Dispatch<React.SetStateAction<Partial<Product> | null>>;
  showAllTranslations: boolean;
  setShowAllTranslations: (val: boolean) => void;
  isTranslating: boolean;
  setIsTranslating: (val: boolean) => void;
  getLocalVal: (field: any, lang: string) => string;
  updateLocalVal: (fieldKey: 'name' | 'description' | 'attributes' | 'notes' | 'additionalInfo', lang: string, val: string) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  db?: StoreDatabase;
}

export const ProductLocalizedFields: React.FC<ProductLocalizedFieldsProps> = ({
  activeLanguage,
  editingProduct,
  setEditingProduct,
  showAllTranslations,
  setShowAllTranslations,
  isTranslating,
  setIsTranslating,
  getLocalVal,
  updateLocalVal,
  triggerStatus,
  db
}) => {
  const profile = getIndustryProfile(db?.config?.industry);
  const autoTranslateAllowed = isAutoTranslationEnabled(db?.config);
  const resolveLocalizedText = (val: any): string => {
    if (!val) return '';
    if (typeof val === 'object') {
      return String(val[activeLanguage] || val.en || Object.values(val).find((v) => typeof v === 'string' && v.trim()) || '');
    }
    return String(val);
  };

  const handleAppendAttribute = (key: string, val: string) => {
    const current = getLocalVal(editingProduct.attributes, activeLanguage) || '';
    const newEntry = `${key}: ${val}`;
    if (!current) {
      updateLocalVal('attributes', activeLanguage, newEntry);
    } else if (!current.includes(newEntry)) {
      updateLocalVal('attributes', activeLanguage, `${current} | ${newEntry}`);
    }
  };
  return (
    <>
      <div className="bg-slate-50 p-3.5 sm:p-5 rounded-2xl border border-slate-200 space-y-4 text-left font-sans">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wide flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-emerald-600" />
              Primary Content ({activeLanguage === 'en' ? 'English' : activeLanguage === 'si' ? 'Sinhala (සිංහල)' : 'Tamil (தமிழ்)'})
            </h4>
            <p className="text-[10px] text-slate-400">Edit product fields in active language or auto-translate.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isTranslating || !autoTranslateAllowed}
              title={!autoTranslateAllowed ? 'Auto-translation is disabled by your subscription feature settings' : undefined}
              onClick={async () => {
                if (!autoTranslateAllowed) {
                  triggerStatus('Auto-translation is disabled under your subscription feature settings.', 'error');
                  return;
                }
                const sourceName = getLocalVal(editingProduct.name, 'en') || getLocalVal(editingProduct.name, activeLanguage);
                if (!sourceName) {
                  triggerStatus('Please write an English Name first to translate!', 'error');
                  return;
                }
                setIsTranslating(true);
                triggerStatus('Translating product details using Ceylon 4-step translator...', 'success');
                try {
                  const resSiName = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceName, targetLang: 'si' }) });
                  const dSiName = await resSiName.json();
                  const resTaName = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceName, targetLang: 'ta' }) });
                  const dTaName = await resTaName.json();

                  let nameObj = { en: sourceName, si: dSiName.translation || '', ta: dTaName.translation || '' };
                  const sourceDesc = getLocalVal(editingProduct.description, 'en') || getLocalVal(editingProduct.description, activeLanguage);
                  let descObj = { en: sourceDesc, si: '', ta: '' };
                  if (sourceDesc) {
                    const resSiDesc = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceDesc, targetLang: 'si' }) });
                    const dSiDesc = await resSiDesc.json();
                    const resTaDesc = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceDesc, targetLang: 'ta' }) });
                    const dTaDesc = await resTaDesc.json();
                    descObj = { en: sourceDesc, si: dSiDesc.translation || '', ta: dTaDesc.translation || '' };
                  }

                  setEditingProduct({ ...editingProduct, name: nameObj, description: descObj });
                  triggerStatus('Fields auto-translated successfully!', 'success');
                } catch (err) {
                  triggerStatus('Translation failed. Storing manual edits.', 'error');
                } finally {
                  setIsTranslating(false);
                }
              }}
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1 cursor-pointer font-sans disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" /> Translate Automatically
            </button>

            <button
              type="button"
              onClick={() => setShowAllTranslations(!showAllTranslations)}
              className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 px-3 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1 cursor-pointer font-sans"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500" /> 
              {showAllTranslations ? 'Hide Translation Fields' : 'Show & Edit Translated Content'}
            </button>
          </div>
        </div>

        <div className="space-y-4 text-left">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase">Product Name</label>
            <input 
              type="text" 
              value={getLocalVal(editingProduct.name, activeLanguage)}
              onChange={(e) => updateLocalVal('name', activeLanguage, e.target.value)}
              placeholder="e.g. Alba Ceylon Cinnamon"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 transition font-sans mt-1"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase">Product Description</label>
            <textarea 
              rows={3}
              value={getLocalVal(editingProduct.description, activeLanguage)}
              onChange={(e) => updateLocalVal('description', activeLanguage, e.target.value)}
              placeholder="Type organic content or summary..."
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 transition font-sans mt-1"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-left">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">
                  Key Attributes {profile ? `(${resolveLocalizedText(profile.name)})` : ''}
                </label>
                {profile && (
                  <span className="text-[9px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-100">
                    {resolveLocalizedText(profile.groupName) || profile.group}
                  </span>
                )}
              </div>
              <input 
                type="text" 
                value={getLocalVal(editingProduct.attributes, activeLanguage)}
                onChange={(e) => updateLocalVal('attributes', activeLanguage, e.target.value)}
                placeholder={profile?.attributes ? profile.attributes.map(a => `${resolveLocalizedText(a.label)}: ...`).slice(0, 3).join(' | ') : "e.g. 100% Pure, Hand-rolled"}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 transition font-sans mt-1"
              />
              {/* Dynamic industry attribute quick-chips */}
              {profile?.attributes && profile.attributes.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                  {profile.attributes.slice(0, 5).map((attr, ai) => {
                    const labelStr = resolveLocalizedText(attr.label);
                    if (attr.options && attr.options.length > 0) {
                      return (
                        <div key={ai} className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-[9px]">
                          <span className="font-bold text-slate-500">{labelStr}:</span>
                          {attr.options.slice(0, 3).map((opt, oi) => (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => handleAppendAttribute(labelStr, opt)}
                              className="text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer bg-transparent border-0 p-0 font-medium"
                            >
                              +{opt}
                            </button>
                          ))}
                        </div>
                      );
                    }
                    return (
                      <button
                        key={ai}
                        type="button"
                        onClick={() => handleAppendAttribute(labelStr, attr.placeholder || 'Standard')}
                        className="bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded px-1.5 py-0.5 text-[9px] cursor-pointer"
                      >
                        +{labelStr}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Usage Notes</label>
              <input 
                type="text" 
                value={getLocalVal(editingProduct.notes, activeLanguage)}
                onChange={(e) => updateLocalVal('notes', activeLanguage, e.target.value)}
                placeholder="e.g. Store in air-tight glass container"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 transition font-sans mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Additional Info</label>
              <input 
                type="text" 
                value={getLocalVal(editingProduct.additionalInfo, activeLanguage)}
                onChange={(e) => updateLocalVal('additionalInfo', activeLanguage, e.target.value)}
                placeholder="e.g. Certified organic by Control Union"
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 transition font-sans mt-1"
              />
            </div>
          </div>
        </div>
      </div>

      {showAllTranslations && (
        <div className="bg-emerald-50/30 p-5 rounded-2xl border border-emerald-100 space-y-4 text-left font-sans">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5 border-b border-slate-200 pb-2">
            <Globe className="w-4 h-4 text-emerald-700" /> Multilingual Override Matrix (Sinhala & Tamil)
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Sinhala Name Override</label>
              <input 
                type="text" 
                value={getLocalVal(editingProduct.name, 'si')}
                onChange={(e) => updateLocalVal('name', 'si', e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Sinhala Description Override</label>
              <input 
                type="text" 
                value={getLocalVal(editingProduct.description, 'si')}
                onChange={(e) => updateLocalVal('description', 'si', e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-200/50 pt-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Tamil Name Override</label>
              <input 
                type="text" 
                value={getLocalVal(editingProduct.name, 'ta')}
                onChange={(e) => updateLocalVal('name', 'ta', e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Tamil Description Override</label>
              <input 
                type="text" 
                value={getLocalVal(editingProduct.description, 'ta')}
                onChange={(e) => updateLocalVal('description', 'ta', e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none mt-1"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
