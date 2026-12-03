import React, { useState } from 'react';
import { Layers, Plus, Trash2, Sparkles, Zap, AlertCircle, ArrowUpRight } from 'lucide-react';
import { Product, ProductVariant, StoreDatabase } from '../../../../../types';
import { VariantMatrixModal } from '../VariantMatrixModal';
import { UpgradePlanRequestModal } from '../UpgradePlanRequestModal';
import { generateVariantId } from '../../../../../utils/idGenerator';

interface ProductVariantsManagerProps {
  db: StoreDatabase;
  editingProduct: Partial<Product>;
  setEditingProduct: React.Dispatch<React.SetStateAction<Partial<Product> | null>>;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  onSaveDb?: (updatedDb: StoreDatabase) => void;
  t?: (key: string) => string;
}

export const ProductVariantsManager: React.FC<ProductVariantsManagerProps> = ({
  db,
  editingProduct,
  setEditingProduct,
  triggerStatus,
  onSaveDb,
  t = (k: string) => k
}) => {
  const [showMatrixModal, setShowMatrixModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const isUpgraded = db.config?.limitsActive === false || (db.config?.featureLimits?.variantsPerProduct ?? 2) > 2;
  const maxVariants = db.config?.featureLimits?.variantsPerProduct ?? (isUpgraded ? 20 : 2);

  const currentVariants = editingProduct.variants || [];

  const handleApplyMatrix = (newVariants: ProductVariant[], variantAttributes: { name: string; options: string[] }[]) => {
    setEditingProduct({
      ...editingProduct,
      isVariableProduct: true,
      variantAttributes,
      variants: newVariants
    });
    triggerStatus(`Successfully generated ${newVariants.length} variable product variants with sub-SKUs!`, 'success');
  };

  const handleAddSingleVariant = () => {
    if (currentVariants.length >= maxVariants) {
      if (!isUpgraded) {
        setShowUpgradeModal(true);
      } else {
        triggerStatus(`Maximum limit of ${maxVariants} variants reached for this workspace.`, 'error');
      }
      return;
    }

    const baseSku = editingProduct.sku || 'SKU';
    const suffix = `V${currentVariants.length + 1}`;
    const newVariant: ProductVariant = {
      id: generateVariantId(),
      sku: `${baseSku}-${suffix}`,
      name: `250g / Standard`,
      price: editingProduct.price || 1000,
      originalPrice: editingProduct.price ? Math.round(editingProduct.price * 1.2) : 1200,
      stock: 10,
      status: 'active'
    };

    setEditingProduct({
      ...editingProduct,
      isVariableProduct: true,
      variants: [...currentVariants, newVariant]
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-5 space-y-4 text-left font-sans">
      {/* Top Header & Free Version Support Banner */}
      <div className="bg-slate-50 border border-slate-200 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl space-y-3">
        <div className="flex flex-col sm:flex-row items-center sm:items-center justify-between gap-3 text-center sm:text-left">
          <div className="min-w-0 w-full sm:w-auto">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
              <span className="bg-indigo-100 text-indigo-800 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1">
                <Layers className="w-3 h-3 text-indigo-600 shrink-0" /> {t('variable_engine') || 'Parent-Child Variable Engine'}
              </span>
              {!isUpgraded && (
                <span className="bg-amber-100 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                  {t('free_tier_max_variants') || 'Free Tier (Max 2 Variants)'}
                </span>
              )}
            </div>
            <h4 className="text-sm font-extrabold text-slate-900 mt-1.5">
              {t('variable_variants_heading') || 'Variable Product Variants & Attribute Matrix'}
            </h4>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 leading-relaxed">
              {t('variable_variants_desc') || 'Set parent product attributes (Weight, Size, Flavor, Pack) to create sub-SKUs with list prices & discounted sale prices.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 w-full sm:w-auto shrink-0">
            {!isUpgraded && (
              <button
                type="button"
                onClick={() => setShowUpgradeModal(true)}
                className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-[11px] sm:text-xs px-3 sm:px-3.5 py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs border-0 shrink-0"
              >
                <Zap className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
                <span>{t('request_plan_upgrade') || 'Request Plan Upgrade'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowMatrixModal(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] sm:text-xs px-3 sm:px-3.5 py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs border-0 shrink-0"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{t('variant_matrix_generator') || 'Variant Matrix Generator'}</span>
            </button>
          </div>
        </div>

        {/* Free Tier Limitation Message */}
        {!isUpgraded && (
          <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 text-[11px] sm:text-xs text-amber-950 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-1.5 sm:gap-2 min-w-0 flex-1">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 sm:mt-0.5" />
              <span className="leading-relaxed break-words">
                <strong>Free Version Note:</strong> You are currently allowed <strong>up to 2 product variants</strong> in this free edition. Upgrade your plan to support up to 20 variant SKUs!
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowUpgradeModal(true)}
              className="text-amber-900 underline font-bold hover:text-amber-950 text-[11px] shrink-0 px-2.5 py-1 bg-amber-100/80 hover:bg-amber-200/80 sm:bg-transparent sm:p-0 rounded-lg sm:rounded-none border-0 cursor-pointer inline-flex items-center gap-0.5"
            >
              {t('request_plan_upgrade') || 'Upgrade Request'} <ArrowUpRight className="w-3 h-3 shrink-0" />
            </button>
          </div>
        )}
      </div>

      {/* Manual Action Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1 text-center sm:text-left">
        <span className="text-[11px] sm:text-xs font-bold text-slate-700 uppercase tracking-wider">
          {t('configured_variants') || 'Configured Variants'} ({currentVariants.length} of {maxVariants})
        </span>

        <button
          type="button"
          onClick={handleAddSingleVariant}
          className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 text-[11px] sm:text-xs font-bold rounded-xl transition inline-flex items-center justify-center gap-1 cursor-pointer border-0 shrink-0"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" /> {t('add_single_variant') || 'Add Single Variant'}
        </button>
      </div>

      {/* Variants List */}
      {currentVariants.length === 0 ? (
        <div className="p-6 sm:p-8 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs italic bg-slate-50">
          No variable product variants defined. Click "Variant Matrix Generator" to automatically compute attribute SKUs, list prices, and discounted sale prices.
        </div>
      ) : (
        <div className="space-y-3">
          {currentVariants.map((v, index) => (
            <div key={index} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-2.5 sm:gap-3 bg-slate-50 p-3 sm:p-3.5 rounded-2xl border border-slate-200 items-end shadow-3xs">
              <div className="md:col-span-3">
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  Variant Name / Attributes
                </label>
                <input
                  type="text"
                  placeholder="e.g. 250g / Organic Honey"
                  value={v.name}
                  onChange={(e) => {
                    const updated = [...currentVariants];
                    updated[index] = { ...updated[index], name: e.target.value };
                    setEditingProduct({ ...editingProduct, variants: updated });
                  }}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  Sub-SKU Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. ORG-HON-250G"
                  value={v.sku}
                  onChange={(e) => {
                    const updated = [...currentVariants];
                    updated[index] = { ...updated[index], sku: e.target.value };
                    setEditingProduct({ ...editingProduct, variants: updated });
                  }}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-indigo-700 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  List Price (MSRP)
                </label>
                <input
                  type="number"
                  placeholder="Regular MSRP"
                  value={v.originalPrice || ''}
                  onChange={(e) => {
                    const updated = [...currentVariants];
                    updated[index] = { ...updated[index], originalPrice: Number(e.target.value) };
                    setEditingProduct({ ...editingProduct, variants: updated });
                  }}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  Sale Price (LKR)
                </label>
                <input
                  type="number"
                  placeholder="Effective Price"
                  value={v.price === undefined ? '' : v.price}
                  onChange={(e) => {
                    const updated = [...currentVariants];
                    updated[index] = { ...updated[index], price: Number(e.target.value) };
                    setEditingProduct({ ...editingProduct, variants: updated });
                  }}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono font-extrabold text-emerald-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  Stock Qty
                </label>
                <input
                  type="number"
                  value={v.stock}
                  onChange={(e) => {
                    const updated = [...currentVariants];
                    updated[index] = { ...updated[index], stock: Number(e.target.value) };
                    setEditingProduct({ ...editingProduct, variants: updated });
                  }}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="md:col-span-1 flex justify-end pb-1">
                <button
                  type="button"
                  onClick={() => {
                    const updated = currentVariants.filter((_, i) => i !== index);
                    setEditingProduct({ ...editingProduct, variants: updated });
                  }}
                  className="text-rose-600 hover:text-rose-800 hover:bg-rose-50 p-2 rounded-xl transition cursor-pointer border-0 bg-transparent"
                  title="Remove Variant"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {showMatrixModal && (
        <VariantMatrixModal
          db={db}
          editingProduct={editingProduct}
          onClose={() => setShowMatrixModal(false)}
          onApplyVariants={handleApplyMatrix}
          onRequestUpgrade={() => {
            setShowMatrixModal(false);
            setShowUpgradeModal(true);
          }}
          maxVariantsLimit={maxVariants}
        />
      )}

      {showUpgradeModal && (
        <UpgradePlanRequestModal
          db={db}
          onClose={() => setShowUpgradeModal(false)}
          onSaveDb={onSaveDb || (() => {})}
          triggerStatus={triggerStatus}
          currentVariantCount={currentVariants.length}
        />
      )}
    </div>
  );
};
