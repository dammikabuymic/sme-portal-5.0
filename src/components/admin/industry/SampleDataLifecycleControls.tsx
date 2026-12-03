import React, { useState } from 'react';
import { Trash2, RefreshCw, Sparkles, ShieldCheck, AlertTriangle, Layers, CheckCircle2 } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { IndustryProfile } from '../../../data/industryProfiles';
import { syncIndustryData } from '../../../utils/industrySync';

interface SampleDataLifecycleControlsProps {
  db: StoreDatabase;
  selectedProfile: IndustryProfile;
  currentIndustryKey: string;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  renderLocal: (val: any) => string;
  t?: (key: string) => string;
}

export function SampleDataLifecycleControls({
  db,
  selectedProfile,
  currentIndustryKey,
  onSaveDb,
  triggerStatus,
  renderLocal,
  t = (k: string) => k
}: SampleDataLifecycleControlsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmRemove, setShowConfirmRemove] = useState(false);

  // Derive counts from current authoritative db
  const allProducts = Array.isArray(db.products) ? db.products : [];
  const allCategories = Array.isArray(db.categories) ? db.categories : [];

  const sampleProducts = allProducts.filter(p => p.isSampleSeed && !p.isCustomized);
  const merchantProducts = allProducts.filter(p => !p.isSampleSeed || p.isCustomized);

  const sampleCategories = allCategories.filter(c => c.isSampleSeed && !c.isCustomized);
  const merchantCategories = allCategories.filter(c => !c.isSampleSeed || c.isCustomized);

  const getHeaders = () => {
    const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const reloadDatabase = async () => {
    try {
      const res = await fetch(`/api/db?_t=${Date.now()}`, {
        headers: getHeaders(),
        cache: 'no-store',
        credentials: 'include'
      });
      if (res.ok) {
        const freshDb = await res.json();
        onSaveDb(freshDb);
      }
    } catch (e) {
      console.error('Failed to reload db after sample action:', e);
    }
  };

  // Action A: Remove all sample seed products
  const handleRemoveSampleProducts = async () => {
    setShowConfirmRemove(false);
    setIsLoading(true);

    try {
      let removedFromBackend = false;
      try {
        const res = await fetch('/api/industries/sample-data/remove', {
          method: 'POST',
          headers: getHeaders(),
          credentials: 'include',
          body: JSON.stringify({ tenantId: 'default-tenant' })
        });

        if (res.ok) {
          const result = await res.json();
          removedFromBackend = true;
          await reloadDatabase();
          triggerStatus(
            result.message || t('ind_removed_toast') || `Removed ${result.productsRemoved} sample products. Real merchant data preserved.`,
            'success'
          );
        }
      } catch (netErr) {}

      if (!removedFromBackend) {
        const remainingProducts = (db.products || []).filter(p => !p.isSampleSeed || p.isCustomized);
        const remainingCatIds = new Set(remainingProducts.map(p => p.categoryId));
        const remainingCategories = (db.categories || []).filter(c => !c.isSampleSeed || remainingCatIds.has(c.id));
        const newDb = { ...db, products: remainingProducts, categories: remainingCategories };
        onSaveDb(newDb);
        triggerStatus(t('ind_removed_toast') || 'Removed sample products. Real merchant data preserved.', 'success');
      }
    } catch (err: any) {
      triggerStatus(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Action B: Generate or restore sample seed products (3-5 products)
  const handleRestoreSampleProducts = async () => {
    setIsLoading(true);

    try {
      let restoredFromBackend = false;
      try {
        const res = await fetch('/api/industries/sample-data/restore', {
          method: 'POST',
          headers: getHeaders(),
          credentials: 'include',
          body: JSON.stringify({
            industryId: selectedProfile.id,
            tenantId: 'default-tenant'
          })
        });

        if (res.ok) {
          const result = await res.json();
          restoredFromBackend = true;
          await reloadDatabase();
          triggerStatus(
            result.message || t('ind_restored_toast') || 'Sample catalog restored successfully!',
            'success'
          );
        }
      } catch (netErr) {}

      if (!restoredFromBackend) {
        const syncedDb = syncIndustryData(db, selectedProfile.id, { forceRegenerate: true });
        onSaveDb(syncedDb);
        triggerStatus(t('ind_restored_toast') || 'Sample catalog restored successfully!', 'success');
      }
    } catch (err: any) {
      triggerStatus(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Action C: Sweep duplicates and test artifacts
  const handleSweepDuplicates = async () => {
    setIsLoading(true);

    try {
      const res = await fetch('/api/industries/sample-data/sweep', {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({ tenantId: 'default-tenant' })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `HTTP ${res.status}`);
      }

      const result = await res.json();
      await reloadDatabase();
      triggerStatus(result.message || t('ind_swept_toast') || 'Database sweep and deduplication completed!', 'success');
    } catch (err: any) {
      triggerStatus(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-50/70 rounded-2xl border border-slate-200 p-5 space-y-4 text-left font-sans">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-700" />
            {t('ind_lifecycle_title') || 'Sample Data Lifecycle & Duplicate Controls'}
          </h5>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {t('ind_lifecycle_desc') || 'Manage industry demo products, prevent duplicate loading, and protect real merchant catalog records.'}
          </p>
        </div>

        {/* Live inventory indicator */}
        <div className="flex items-center gap-2 text-[11px] bg-white px-3 py-1.5 rounded-xl border border-slate-200 shrink-0">
          <span className="text-slate-400 font-medium">{t('ind_catalog_breakdown') || 'Catalog Breakdown:'}</span>
          <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
            {sampleProducts.length} {t('ind_sample_seed_badge') || 'Sample Seed'}
          </span>
          <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
            {merchantProducts.length} {t('ind_real_merchant_badge') || 'Real Merchant'}
          </span>
        </div>
      </div>

      {/* Verification status pill */}
      <div className="flex items-center gap-2 text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-150">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          <strong>{t('ind_dup_prevention_active') || 'Duplicate Prevention Active:'}</strong> {t('ind_dup_prevention_desc') || 'Stable seed identifiers, normalized name uniqueness, and SKU constraints are enforced authoritatively in the database.'}
        </span>
      </div>

      {/* Control Actions Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        {/* Action A: Remove sample data */}
        <button
          type="button"
          onClick={() => setShowConfirmRemove(true)}
          disabled={isLoading || sampleProducts.length === 0}
          className="bg-white hover:bg-rose-50 text-rose-700 hover:text-rose-800 border border-rose-200 hover:border-rose-300 disabled:opacity-50 disabled:pointer-events-none rounded-xl p-3 text-left transition flex flex-col justify-between cursor-pointer"
        >
          <div className="flex items-center justify-between w-full mb-1">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              {t('ind_remove_sample_btn') || 'Remove Sample Products'}
            </span>
            <span className="text-[10px] bg-rose-100 text-rose-800 font-mono font-bold px-1.5 py-0.5 rounded">
              {sampleProducts.length}
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            {t('ind_remove_sample_desc') || 'Purges only sample seed items. Real merchant data is preserved.'}
          </p>
        </button>

        {/* Action B: Generate or restore sample data */}
        <button
          type="button"
          onClick={handleRestoreSampleProducts}
          disabled={isLoading}
          className="bg-white hover:bg-emerald-50 text-emerald-800 hover:text-emerald-900 border border-emerald-200 hover:border-emerald-300 disabled:opacity-50 disabled:pointer-events-none rounded-xl p-3 text-left transition flex flex-col justify-between cursor-pointer"
        >
          <div className="flex items-center justify-between w-full mb-1">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              {t('ind_restore_sample_btn') || 'Restore Sample Catalog'}
            </span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-mono font-bold px-1.5 py-0.5 rounded">
              3–5 SKUs
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            {t('ind_restore_sample_desc') || 'Restores eligible sample products cleanly.'} ({renderLocal(selectedProfile.name)})
          </p>
        </button>

        {/* Action C: Sweep duplicates & test fixtures */}
        <button
          type="button"
          onClick={handleSweepDuplicates}
          disabled={isLoading}
          className="bg-white hover:bg-sky-50 text-sky-800 hover:text-sky-900 border border-sky-200 hover:border-sky-300 disabled:opacity-50 disabled:pointer-events-none rounded-xl p-3 text-left transition flex flex-col justify-between cursor-pointer"
        >
          <div className="flex items-center justify-between w-full mb-1">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <RefreshCw className={`w-3.5 h-3.5 text-sky-600 ${isLoading ? 'animate-spin' : ''}`} />
              {t('ind_sweep_dups_btn') || 'Sweep Duplicates & Artifacts'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            {t('ind_sweep_dups_desc') || 'Sweeps orphaned test records, duplicates, and previous cross-industry artifacts.'}
          </p>
        </button>
      </div>

      {/* Confirmation Modal for Removing Sample Products */}
      {showConfirmRemove && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 text-left space-y-4">
            <div className="flex items-center gap-3 text-rose-700">
              <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">{t('ind_confirm_remove_title') || 'Confirm Removal of Sample Data'}</h4>
                <p className="text-xs text-slate-500">{t('ind_confirm_remove_sub') || 'This action cannot be undone automatically.'}</p>
              </div>
            </div>

            <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3.5 text-xs text-rose-900 space-y-1">
              <p className="font-semibold">
                {t('ind_remove_sample_desc') || 'Purges only sample seed items. Real merchant data is preserved.'} ({sampleProducts.length} / {merchantProducts.length})
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmRemove(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                {t('cancel') || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleRemoveSampleProducts}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition cursor-pointer shadow-xs"
              >
                {t('ind_confirm_remove_yes') || 'Yes, Remove Sample Products'} ({sampleProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
