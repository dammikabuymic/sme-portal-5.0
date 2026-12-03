import React, { useState, useEffect } from 'react';
import { Package, CheckCircle2, Save } from 'lucide-react';
import { StoreDatabase } from '../../../../../types';
import { getLocal, handleTextChange } from '../cmsHomeHelpers';
import { ConfigService } from '../../../../../services/configService';
import { getIndustryContentDefaults } from '../../../../../data/industry-profiles/industryContentDefaults';
import { resolveProductImage } from '../../../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../../../utils/lowBandwidthHelper';

interface CmsLatestProductsEditorProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
}

export const CmsLatestProductsEditor: React.FC<CmsLatestProductsEditorProps> = ({
  db,
  onSaveDb
}) => {
  const industryDefaults = getIndustryContentDefaults(db.config?.industry || db.config?.industrySector);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(() => db.config.featuredProductIds || []);
  const [isSectionEnabled, setIsSectionEnabled] = useState<boolean>(() => db.config.latestProductsEnabled !== false);
  const [sortOrder, setSortOrder] = useState<'manual' | 'latest' | 'sales'>(() => (db.config.featuredProductSortOrder as any) || 'manual');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSavingFeatured, setIsSavingFeatured] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setSelectedProductIds(db.config.featuredProductIds || []);
    setIsSectionEnabled(db.config.latestProductsEnabled !== false);
    setSortOrder((db.config.featuredProductSortOrder as any) || 'manual');
  }, [db.config.featuredProductIds, db.config.latestProductsEnabled, db.config.featuredProductSortOrder]);

  const handleToggleProduct = (prodId: string) => {
    setSelectedProductIds(prev => (
      prev.includes(prodId) ? prev.filter(id => id !== prodId) : [...prev, prodId]
    ));
  };

  const handleSelectAll = () => {
    if (selectedProductIds.length === db.products.length) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(db.products.map(p => p.id));
    }
  };

  const handleSaveFeatured = async () => {
    setIsSavingFeatured(true);
    setSavedSuccess(false);
    try {
      await ConfigService.saveStoreConfig({
        featuredProductIds: selectedProductIds,
        latestProductsEnabled: isSectionEnabled,
        featuredProductSortOrder: sortOrder
      });
      const updatedDb = {
        ...db,
        config: {
          ...db.config,
          featuredProductIds: selectedProductIds,
          latestProductsEnabled: isSectionEnabled,
          featuredProductSortOrder: sortOrder
        }
      };
      onSaveDb(updatedDb);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      alert('Failed to save featured products: ' + err.message);
    } finally {
      setIsSavingFeatured(false);
    }
  };

  const filteredProducts = db.products.filter(p => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const name = typeof p.name === 'string' ? p.name : p.name?.en || '';
    return name.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q);
  });

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
            <Package className="w-4 h-4 text-emerald-600" />
            <span>Featured Showcase & Carousel Curation</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Choose curated inventory items featured in the homepage carousel scroller.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedSuccess && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200 animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Saved & Synced</span>
            </span>
          )}

          <button
            type="button"
            disabled={isSavingFeatured}
            onClick={handleSaveFeatured}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer shadow-xs disabled:opacity-60 border-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSavingFeatured ? 'Saving...' : 'Save Featured Selection'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200/60 items-center">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold text-slate-800 block">Featured Section Visibility</span>
            <span className="text-[11px] text-slate-500">Enable or disable this section on the storefront</span>
          </div>
          <button
            type="button"
            onClick={() => setIsSectionEnabled(!isSectionEnabled)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
              isSectionEnabled ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-200 text-slate-600 border-slate-300'
            }`}
          >
            {isSectionEnabled ? '✓ Enabled' : '✕ Disabled'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-slate-800 block">Product Sorting Mode</span>
            <span className="text-[11px] text-slate-500">Manual, latest arrivals, or sales volume</span>
          </div>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as any)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none"
          >
            <option value="manual">Manual Selection</option>
            <option value="latest">Latest Arrivals (Newest)</option>
            <option value="sales">Highest Sales / Popularity</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <label className="text-xs font-bold text-slate-700">Eyebrow Tagline</label>
          <input
            type="text"
            value={getLocal(db.config.latestProductsTagline, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'latestProductsTagline', 'en', e.target.value)}
            placeholder={`e.g. ${industryDefaults.heroBadge?.en || 'NEW & FEATURED ARRIVALS'}`}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
          />
        </div>

        <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
          <label className="text-xs font-bold text-slate-700">Shelf Title</label>
          <input
            type="text"
            value={getLocal(db.config.latestProductsTitle, 'en')}
            onChange={(e) => handleTextChange(db, onSaveDb, 'latestProductsTitle', 'en', e.target.value)}
            placeholder="e.g. Featured & Fast-Moving Arrivals"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-extrabold focus:outline-none"
          />
        </div>
      </div>

      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Select Featured Products ({selectedProductIds.length} Selected)
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Items checked below will be highlighted across homepage carousel showcases.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none w-full sm:w-44"
            />
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 cursor-pointer"
            >
              {selectedProductIds.length === db.products.length ? 'Clear Selection' : 'Select All'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
          {filteredProducts.map(prod => {
            const isSelected = selectedProductIds.includes(prod.id);
            const name = typeof prod.name === 'string' ? prod.name : prod.name?.en || prod.sku;
            const img = resolveProductImage(prod, db, industryDefaults.heroBannerImage);

            return (
              <label
                key={prod.id}
                className={`p-2.5 rounded-xl border flex items-center gap-3 transition cursor-pointer select-none ${
                  isSelected
                    ? 'bg-emerald-50/70 border-emerald-500 text-emerald-950 shadow-2xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/70'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => handleToggleProduct(prod.id)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 shrink-0"
                />
                <img
                  src={img}
                  alt={name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold break-words leading-tight">{name}</p>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5 break-all">LKR {prod.price?.toLocaleString()} • {prod.sku}</p>
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};
