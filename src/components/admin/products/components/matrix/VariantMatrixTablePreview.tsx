import React from 'react';
import { Sparkles, AlertCircle, Zap } from 'lucide-react';
import { ProductVariant } from '../../../../../types';

interface VariantMatrixTablePreviewProps {
  generatedMatrixVariants: ProductVariant[];
  maxVariantsLimit: number;
  onRequestUpgrade: () => void;
}

export const VariantMatrixTablePreview: React.FC<VariantMatrixTablePreviewProps> = ({
  generatedMatrixVariants,
  maxVariantsLimit,
  onRequestUpgrade,
}) => {
  const isExceedingLimit = generatedMatrixVariants.length > maxVariantsLimit;

  return (
    <div className="space-y-3 pt-2 border-t border-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500" /> 3. Combinatorial Matrix Preview ({generatedMatrixVariants.length} Variants)
        </h4>
        {isExceedingLimit && (
          <span className="bg-amber-100 text-amber-900 text-[10px] font-extrabold px-2.5 py-1 rounded-lg border border-amber-300 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            Exceeds Free Limit ({generatedMatrixVariants.length} generated, {maxVariantsLimit} allowed)
          </span>
        )}
      </div>

      {/* Warning callout if exceeding free limit */}
      {isExceedingLimit && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-950">
          <div>
            <p className="font-extrabold text-amber-900">
              Notice: Free version is limited to {maxVariantsLimit} variants.
            </p>
            <p className="text-[11px] text-amber-800 mt-0.5">
              Applying matrix now will save the top {maxVariantsLimit} variants. Upgrade your SME workspace plan to unlock up to 20 sub-SKUs per product!
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestUpgrade}
            className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs px-3.5 py-2 rounded-xl transition cursor-pointer border-0 shrink-0 flex items-center gap-1 shadow-2xs"
          >
            <Zap className="w-3.5 h-3.5 fill-slate-950" /> Request Upgrade
          </button>
        </div>
      )}

      {generatedMatrixVariants.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-xs italic bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          Select attribute options above to automatically build the combinatorial product matrix.
        </div>
      ) : (
        <>
          {/* Mobile Stacked Card List */}
          <div className="md:hidden space-y-2.5">
            {generatedMatrixVariants.map((v, idx) => {
              const isIncluded = idx < maxVariantsLimit;
              return (
                <div
                  key={idx}
                  className={`p-3.5 rounded-2xl border border-slate-200 bg-white space-y-2 text-xs shadow-3xs ${
                    !isIncluded ? 'opacity-60 bg-slate-50' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-100">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-400">#{idx + 1}</span>
                        <span className="font-bold text-slate-900 break-words">{v.name}</span>
                      </div>
                      <span className="block font-mono font-bold text-[11px] text-indigo-700 break-words mt-0.5">
                        {v.sku}
                      </span>
                    </div>
                    {!isIncluded && (
                      <span className="text-[9px] bg-rose-100 text-rose-700 font-extrabold px-2 py-0.5 rounded uppercase shrink-0">
                        Truncated
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400">MSRP</span>
                      <span className="font-mono text-slate-400 line-through">
                        LKR {(v.originalPrice || 0).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400">Sale Price</span>
                      <span className="font-mono font-extrabold text-emerald-800">
                        LKR {(v.price || 0).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400">Stock</span>
                      <span className="font-mono font-bold text-slate-700">{v.stock} pcs</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-3xs">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase text-[10px]">
                  <th className="p-3">#</th>
                  <th className="p-3">Variant Combination</th>
                  <th className="p-3">Auto Sub-SKU</th>
                  <th className="p-3">List Price (MSRP)</th>
                  <th className="p-3">Sale Price</th>
                  <th className="p-3">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {generatedMatrixVariants.map((v, idx) => {
                  const isIncluded = idx < maxVariantsLimit;

                  return (
                    <tr key={idx} className={isIncluded ? 'hover:bg-slate-50/80 transition' : 'bg-slate-100/50 opacity-50'}>
                      <td className="p-3 font-bold text-slate-400">{idx + 1}</td>
                      <td className="p-3 font-bold text-slate-900">
                        {v.name}
                        {!isIncluded && (
                          <span className="ml-2 text-[9px] bg-rose-100 text-rose-700 font-extrabold px-2 py-0.5 rounded uppercase">
                            Truncated (Tier Limit)
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-mono font-bold text-indigo-700">{v.sku}</td>
                      <td className="p-3 font-mono text-slate-400 line-through">
                        LKR {(v.originalPrice || 0).toLocaleString()}
                      </td>
                      <td className="p-3 font-mono font-extrabold text-emerald-800">
                        LKR {(v.price || 0).toLocaleString()}
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-700">{v.stock} pcs</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
