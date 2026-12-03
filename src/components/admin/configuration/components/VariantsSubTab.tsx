import React from 'react';
import { Sparkles, RefreshCw, Plus, Lock, Layers, ChevronUp, ChevronDown } from 'lucide-react';
import { VariantCategoryConfig } from '../../../../types';
import { DEFAULT_VARIANT_CATEGORIES } from '../../config/defaultVariantCategories';
import { VariantsSubTabProps, getIndustryLabel, matchesVariantIndustry } from '../variants/types';
import { VariantCard } from '../variants/VariantCard';
import { EditVariantModal } from '../variants/EditVariantModal';
import { AddVariantModal } from '../variants/AddVariantModal';
import { generateAuditLogId } from '../../../../utils/idGenerator';

export function VariantsSubTab(props: VariantsSubTabProps) {
  const {
    db,
    onSaveDb,
    triggerStatus,
    setConfigSubTab,
    editingVariantCategory,
    setEditingVariantCategory,
    editVariantOptionsText,
    setEditVariantOptionsText,
    showAddVariantModal,
    setShowAddVariantModal,
    setNewVariantName,
    setNewVariantIndustries,
    setNewVariantOptionsText,
    showOtherVariants,
    setShowOtherVariants
  } = props;

  const merchantIndustry = db.config.industry || db.config.industrySector || 'spices_condiments';
  const allCategories = db.config.variantCategories || DEFAULT_VARIANT_CATEGORIES;

  const isCategoryForIndustry = (c: VariantCategoryConfig, merchantInd: string) => {
    const cInds = c.industries && c.industries.length > 0 ? c.industries : [c.industry || 'all'];
    return matchesVariantIndustry(cInds, merchantInd);
  };

  const relevantCategories = allCategories.filter((c: VariantCategoryConfig) => isCategoryForIndustry(c, merchantIndustry));
  const otherCategories = allCategories.filter((c: VariantCategoryConfig) => !isCategoryForIndustry(c, merchantIndustry));

  const handleSyncVariantsWithDb = () => {
    onSaveDb({
      ...db,
      config: {
        ...db.config,
        variantCategories: allCategories
      },
      auditLogs: [
        {
          id: generateAuditLogId(),
          user: 'Merchant Admin',
          action: 'Variant Matrix Synchronized',
          details: `Synchronized ${allCategories.length} variant category attributes directly to database`,
          timestamp: new Date().toISOString()
        },
        ...(db.auditLogs || [])
      ]
    });
    triggerStatus('Variant Category Matrix successfully synchronized with database engine!', 'success');
  };

  const renderCard = (vcat: VariantCategoryConfig) => (
    <VariantCard
      key={vcat.id}
      vcat={vcat}
      allCategories={allCategories}
      db={db}
      onSaveDb={onSaveDb}
      triggerStatus={triggerStatus}
      setEditingVariantCategory={setEditingVariantCategory}
      setEditVariantOptionsText={setEditVariantOptionsText}
    />
  );

  return (
    <div className="space-y-5 sm:space-y-6 text-left animate-fade-in font-sans">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-3.5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-center sm:items-center gap-3 sm:gap-4 border-b border-slate-100 pb-4 text-center sm:text-left">
          <div className="min-w-0">
            <h4 className="text-sm font-bold text-slate-900 flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <Sparkles className="w-4.5 h-4.5 text-emerald-700 shrink-0" />
              <span>Product Variant Attributes & Multi-Industry Matrix</span>
            </h4>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 leading-relaxed">
              Configure active variant attributes tailored to your industry. Admin can assign multiple industries per category.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={handleSyncVariantsWithDb}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs border-0"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" /> Synchronize Matrix
            </button>
            <button
              type="button"
              onClick={() => {
                setNewVariantName('');
                setNewVariantIndustries(['all']);
                setNewVariantOptionsText('');
                setShowAddVariantModal(true);
              }}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs border-0"
            >
              <Plus className="w-4 h-4 shrink-0" /> Add Custom Variant Category
            </button>
          </div>
        </div>

        {db.config.limitsActive !== false && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2 min-w-0 flex-1">
              <Lock className="w-4 h-4 text-amber-600 animate-pulse shrink-0 sm:mt-0.5" />
              <div className="min-w-0">
                <p className="font-bold text-slate-800">Free Tier License Limit: 2 Variant Categories Enabled</p>
                <p className="text-[11px] text-amber-700 mt-0.5 leading-relaxed">
                  Under your active free tier license, 2 product variant categories are enabled by default. Super Admin can adjust limit caps anytime.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfigSubTab('limits')}
              className="bg-amber-200 hover:bg-amber-300 text-amber-950 font-black px-3 py-1.5 rounded-lg text-[10px] uppercase tracking-wider transition shrink-0 cursor-pointer border-0"
            >
              View Licensing Limits
            </button>
          </div>
        )}

        {editingVariantCategory && (
          <EditVariantModal
            editingVariantCategory={editingVariantCategory}
            setEditingVariantCategory={setEditingVariantCategory}
            editVariantOptionsText={editVariantOptionsText}
            setEditVariantOptionsText={setEditVariantOptionsText}
            allCategories={allCategories}
            db={db}
            onSaveDb={onSaveDb}
            triggerStatus={triggerStatus}
          />
        )}

        {showAddVariantModal && (
          <AddVariantModal
            {...props}
            allCategories={allCategories}
          />
        )}

        <div className="space-y-3 pt-2">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-b border-slate-150 pb-2 text-center sm:text-left">
            <h5 className="text-[11px] sm:text-xs font-bold text-slate-800 uppercase tracking-wider flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Industry Recommended Variant Attributes ({getIndustryLabel(merchantIndustry)})</span>
            </h5>
            <span className="text-[10px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-md border border-emerald-200 shrink-0">
              Auto-Prioritized for Store Industry
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {relevantCategories.length === 0 ? (
              <p className="p-6 text-xs text-slate-400 italic text-center col-span-2">No recommended variants for this industry. Click Add Custom Variant Category above.</p>
            ) : (
              relevantCategories.map(renderCard)
            )}
          </div>
        </div>

        {otherCategories.length > 0 && (
          <div className="pt-4 border-t border-slate-150 space-y-4">
            <button
              type="button"
              onClick={() => setShowOtherVariants(!showOtherVariants)}
              className="w-full py-2.5 sm:py-3 px-3 sm:px-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700 transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-slate-500 shrink-0" />
                <span>{showOtherVariants ? 'Hide Other Industry Variant Attributes' : 'See Other Variants'}</span>
              </span>
              <div className="flex items-center gap-2 text-slate-500 shrink-0">
                <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">{otherCategories.length} Categories</span>
                {showOtherVariants ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {showOtherVariants && (
              <div className="space-y-3 p-4 bg-slate-50/70 border border-slate-200 rounded-2xl animate-fade-in">
                <div className="pb-2">
                  <h6 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Other Industry Variant Attributes</h6>
                  <p className="text-[11px] text-slate-500">
                    These variant categories belong to other product domain industries. You can edit, enable, or adapt them for your store catalog.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {otherCategories.map(renderCard)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
