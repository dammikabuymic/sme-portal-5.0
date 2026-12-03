import React from 'react';
import { RefreshCw } from 'lucide-react';

interface VariantPricingConfigProps {
  skuPattern: string;
  setSkuPattern: (val: string) => void;
  defaultListPrice: number;
  setDefaultListPrice: (val: number) => void;
  defaultSalePrice: number;
  setDefaultSalePrice: (val: number) => void;
  defaultStock: number;
  setDefaultStock: (val: number) => void;
}

export const VariantPricingConfig: React.FC<VariantPricingConfigProps> = ({
  skuPattern,
  setSkuPattern,
  defaultListPrice,
  setDefaultListPrice,
  defaultSalePrice,
  setDefaultSalePrice,
  defaultStock,
  setDefaultStock,
}) => {
  return (
    <div className="space-y-4 pt-2 border-t border-slate-100">
      <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
        <RefreshCw className="w-4 h-4 text-indigo-600" /> 2. Configure SKU Pattern & Default Matrix Pricing
      </h4>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
            SKU Format Template
          </label>
          <input
            type="text"
            value={skuPattern}
            onChange={(e) => setSkuPattern(e.target.value)}
            placeholder="{BASE}-{ATTR1}-{ATTR2}"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
          <span className="text-[9px] text-slate-400 block mt-1">Tags: {'{BASE}'}, {'{ATTR1}'}, {'{ATTR2}'}</span>
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
            List Price (Regular MSRP)
          </label>
          <input
            type="number"
            value={defaultListPrice}
            onChange={(e) => setDefaultListPrice(Number(e.target.value))}
            placeholder="1500"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
            Discounted Sale Price
          </label>
          <input
            type="number"
            value={defaultSalePrice}
            onChange={(e) => setDefaultSalePrice(Number(e.target.value))}
            placeholder="1250"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
            Default Stock Qty
          </label>
          <input
            type="number"
            value={defaultStock}
            onChange={(e) => setDefaultStock(Number(e.target.value))}
            placeholder="20"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>
      </div>
    </div>
  );
};
