import React from 'react';
import { Lock } from 'lucide-react';
import { Product, StoreDatabase } from '../../../../../types';
import { getIndustryProfile } from '../../../../../data/industry-profiles/storefrontProfiles';

interface ProductBasicInfoFieldsProps {
  db: StoreDatabase;
  t: (key: string) => string;
  renderLocal?: (val: any) => string;
  editingProduct: Partial<Product>;
  setEditingProduct: React.Dispatch<React.SetStateAction<Partial<Product> | null>>;
}

export const ProductBasicHeaderFields: React.FC<ProductBasicInfoFieldsProps> = ({
  db,
  t,
  renderLocal = (val: any) => typeof val === 'object' ? val.en : String(val || ''),
  editingProduct,
  setEditingProduct
}) => {
  return (
    <div className="space-y-4 text-left font-sans">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
            <Lock className="w-3 h-3 text-slate-400" /> System Generated ID (Immutable Primary Key)
          </label>
          <input
            type="text"
            readOnly
            disabled
            value={editingProduct.id || 'Auto-assigned PRD-<uuid> upon save'}
            className="w-full bg-slate-100/80 text-slate-600 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono cursor-not-allowed select-all"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1">
            Custom Business ID (Admin Editable)
          </label>
          <input
            type="text"
            value={editingProduct.customId || ''}
            onChange={(e) => setEditingProduct({ ...editingProduct, customId: e.target.value })}
            placeholder="e.g. CINNAMON-EXPORT-01 (Optional unique strategy code)"
            className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">{t('product_sku')} *</label>
          <input 
            type="text" 
            value={editingProduct.sku || ''}
            onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
            placeholder="e.g. CO-SP-CIN-01"
            className="w-full bg-slate-50/40 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition font-sans"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">{t('store_category')} *</label>
          <select 
            value={db.categories.some(c => c.id === editingProduct.categoryId) ? (editingProduct.categoryId || '') : (db.categories[0]?.id || '')}
            onChange={(e) => setEditingProduct({ ...editingProduct, categoryId: e.target.value })}
            className="w-full bg-slate-50/40 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition cursor-pointer font-sans"
          >
            {db.categories.map(c => (
              <option key={c.id} value={c.id}>{renderLocal(c.name)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5 font-sans">{t('product_badge_highlight') || 'Product Badge / Highlight'}</label>
          <input 
            type="text" 
            value={editingProduct.badges || ''}
            onChange={(e) => setEditingProduct({ ...editingProduct, badges: e.target.value })}
            placeholder="e.g. Featured, Bestseller"
            className="w-full bg-slate-50/40 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition font-sans"
          />
          <div className="flex flex-wrap gap-1 mt-1.5">
            {['Featured', 'Bestseller', 'Organic 100%', 'New Harvest', 'Estate Reserve'].map(b => (
              <button
                key={b}
                type="button"
                onClick={() => setEditingProduct({ ...editingProduct, badges: b })}
                className={`text-[9px] px-2 py-0.5 rounded-md font-bold transition cursor-pointer border ${
                  editingProduct.badges === b 
                    ? 'bg-emerald-600 text-white border-emerald-600' 
                    : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                }`}
              >
                + {b}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProductPriceStockFields: React.FC<ProductBasicInfoFieldsProps> = ({
  db,
  t,
  editingProduct,
  setEditingProduct
}) => {
  const profile = getIndustryProfile(db?.config?.industry);
  const defaultUnit = profile?.defaultUnit || 'kg';

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-left font-sans">
      <div>
        <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">{t('regular_price_lkr')} *</label>
        <input 
          type="number" 
          value={editingProduct.price || ''}
          onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
          placeholder="e.g. 1850"
          className="w-full bg-slate-50/40 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition font-sans"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">{t('discount_price_lkr')}</label>
        <input 
          type="number" 
          value={editingProduct.discountPrice || ''}
          onChange={(e) => setEditingProduct({ ...editingProduct, discountPrice: e.target.value ? Number(e.target.value) : undefined })}
          placeholder="e.g. 1650"
          className="w-full bg-slate-50/40 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition font-sans"
        />
      </div>
      <div>
        <label className="text-xs font-semibold text-slate-500 uppercase mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
          <span>{t('stock_quantity')}</span>
          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
            <Lock className="w-3 h-3 inline mr-1" />
            {editingProduct.id ? (t('inventory_managed') || 'Inventory Managed') : (t('disabled_for_new') || 'Disabled for New')}
          </span>
        </label>
        <input 
          type="number" 
          value={editingProduct.id ? (editingProduct.stock ?? 0) : 0}
          disabled={true}
          readOnly={true}
          placeholder="0"
          className="w-full bg-slate-100/80 text-slate-700 border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-bold cursor-not-allowed select-none font-sans"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">
          Unit / Weight ({defaultUnit}) *
        </label>
        <input 
          type="number" 
          step="0.01"
          value={editingProduct.weight || ''}
          onChange={(e) => setEditingProduct({ ...editingProduct, weight: Number(e.target.value) })}
          placeholder={`e.g. 1 (${defaultUnit})`}
          className="w-full bg-slate-50/40 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition font-sans"
        />
      </div>
    </div>
  );
};
