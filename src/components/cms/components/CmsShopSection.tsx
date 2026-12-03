import React, { useState } from 'react';
import { StoreDatabase } from '../../../types';
import { ConfigService } from '../../../services/configService';
import { Layers, CheckCircle2, Save, Image, Sparkles, AlertCircle, Loader2 } from 'lucide-react';

interface CmsShopSectionProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
}

export function CmsShopSection({ db, onSaveDb }: CmsShopSectionProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Shop menu manager item
  const currentMenus = db.config.menuManager || [
    { id: 'home', name: { en: 'Home', si: 'මුල් පිටුව', ta: 'முகப்பு' }, enabled: true },
    { id: 'shop', name: { en: 'Shop', si: 'කඩය', ta: 'கடை' }, enabled: true, showCategories: true },
    { id: 'about', name: { en: 'About Us', si: 'අප ගැන', ta: 'எங்களைப் பற்றி' }, enabled: true },
    { id: 'contact', name: { en: 'Contact', si: 'සම්බන්ධ වන්න', ta: 'தொடர்பு கொள்ள' }, enabled: true }
  ];

  const shopMenuItem = currentMenus.find(m => m.id === 'shop') || {
    id: 'shop',
    name: { en: 'Shop', si: 'කඩය', ta: 'கடை' },
    enabled: true,
    showCategories: true,
    selectedCategories: []
  };

  const isSubmenuEnabled = (
    db.config.shopSubmenuEnabled !== false &&
    shopMenuItem.showCategories !== false
  );

  const selectedCategories = shopMenuItem.selectedCategories || [];

  const handleToggleSubmenu = async (enable: boolean) => {
    setSaveError(null);
    setSavedSuccess(false);

    const updatedMenus = currentMenus.map(m => {
      if (m.id === 'shop') {
        return {
          ...m,
          showCategories: enable
        };
      }
      return m;
    });

    const updatedConfig = {
      ...db.config,
      shopSubmenuEnabled: enable,
      menuManager: updatedMenus
    };

    setIsSaving(true);
    try {
      await ConfigService.saveStoreConfig(updatedConfig);
      onSaveDb({
        ...db,
        config: updatedConfig
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update shop submenu setting.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCategoryFilterToggle = async (catId: string) => {
    setSaveError(null);
    setSavedSuccess(false);

    const isCurrentlySelected = selectedCategories.includes(catId);
    let nextSelected: string[];

    if (isCurrentlySelected) {
      nextSelected = selectedCategories.filter(id => id !== catId);
    } else {
      nextSelected = [...selectedCategories, catId];
    }

    const updatedMenus = currentMenus.map(m => {
      if (m.id === 'shop') {
        return {
          ...m,
          selectedCategories: nextSelected
        };
      }
      return m;
    });

    const updatedConfig = {
      ...db.config,
      menuManager: updatedMenus
    };

    setIsSaving(true);
    try {
      await ConfigService.saveStoreConfig(updatedConfig);
      onSaveDb({
        ...db,
        config: updatedConfig
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update category selection.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectAllCategories = async () => {
    setSaveError(null);
    setSavedSuccess(false);

    const updatedMenus = currentMenus.map(m => {
      if (m.id === 'shop') {
        return {
          ...m,
          selectedCategories: [] // Empty array signifies all categories dynamically
        };
      }
      return m;
    });

    const updatedConfig = {
      ...db.config,
      menuManager: updatedMenus
    };

    setIsSaving(true);
    try {
      await ConfigService.saveStoreConfig(updatedConfig);
      onSaveDb({
        ...db,
        config: updatedConfig
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update category selection.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAll = async () => {
    setSaveError(null);
    setSavedSuccess(false);
    setIsSaving(true);
    try {
      await ConfigService.saveStoreConfig(db.config);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to persist shop configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 max-w-3xl text-left font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-600" />
            <span>Shop Page & Top Navigation Submenu CMS</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure the Shop menu behavior, banner presentation, and dynamic category mega-dropdown.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedSuccess && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Saved & Live</span>
            </span>
          )}

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer shadow-xs disabled:opacity-60 disabled:cursor-not-allowed border-0"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {saveError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-rose-800 text-xs font-bold animate-fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {/* 1. DYNAMIC CATEGORIES SUBMENU CONFIGURATION (ADMIN FUNCTION) */}
      <div className="p-5 bg-gradient-to-br from-slate-50 to-emerald-50/30 rounded-2xl border border-slate-200/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                Product Categories Submenu
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Dynamic Sync
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-lg">
              When enabled, customers hovering or clicking the "Shop" menu see a trending, high-converting visual submenu displaying your active product categories.
            </p>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleToggleSubmenu(!isSubmenuEnabled)}
            className={`px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-2xs sm:shrink-0 flex items-center gap-2 whitespace-normal sm:whitespace-nowrap text-left disabled:opacity-60 disabled:cursor-not-allowed ${
              isSubmenuEnabled
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
            }`}
          >
            <span className={`w-2 h-2 rounded-full shrink-0 ${isSubmenuEnabled ? 'bg-white animate-pulse' : 'bg-slate-400'}`} />
            <span>{isSubmenuEnabled ? 'Submenu Enabled' : 'Submenu Disabled'}</span>
          </button>
        </div>

        {/* Detailed Category Selection Scope */}
        {isSubmenuEnabled && (
          <div className="pt-4 border-t border-slate-200/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                Active Categories from Backend ({db.categories.length} total)
              </span>

              <button
                type="button"
                disabled={isSaving}
                onClick={handleSelectAllCategories}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer disabled:opacity-60"
              >
                {selectedCategories.length === 0 ? '✓ Showing All Categories' : 'Show All Categories'}
              </button>
            </div>

            <p className="text-[11px] text-slate-500">
              Any category created or updated in <strong>Admin &gt; Products &gt; Categories</strong> will dynamically update this menu in real-time.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
              {db.categories.map(cat => {
                const catName = typeof cat.name === 'string' ? cat.name : cat.name?.en || 'Category';
                const isSelected = selectedCategories.length === 0 || selectedCategories.includes(cat.id);
                const count = db.products.filter(p => p.categoryId === cat.id).length;

                return (
                  <label
                    key={cat.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition cursor-pointer select-none ${
                      isSelected
                        ? 'bg-white border-emerald-500 text-emerald-900 shadow-3xs'
                        : 'bg-white/60 border-slate-200 text-slate-400 hover:bg-white'
                    } ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <input
                        type="checkbox"
                        disabled={isSaving}
                        checked={isSelected}
                        onChange={() => handleCategoryFilterToggle(cat.id)}
                        className="rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 shrink-0"
                      />
                      <span className="break-words">{catName}</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-400 shrink-0">
                      {count} items
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 2. SHOP BANNER IMAGE CONFIGURATION */}
      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-3">
        <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <Image className="w-4 h-4 text-slate-500" />
          <span>Shop Hero Banner Image URL</span>
        </label>
        <input
          type="url"
          value={db.config.shopBannerUrl || ''}
          onChange={(e) => {
            const updatedConfig = { ...db.config, shopBannerUrl: e.target.value };
            onSaveDb({ ...db, config: updatedConfig });
          }}
          placeholder="https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=1200"
          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        <p className="text-[10px] text-slate-500">
          Displayed across the top of the Shop catalog page. Click "Save Changes" to commit all changes.
        </p>
      </div>

      {/* Save Status Footer */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span>Persistent changes are saved to the authoritative database.</span>
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition cursor-pointer shadow-xs disabled:opacity-60 disabled:cursor-not-allowed border-0"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{isSaving ? 'Saving Changes...' : 'Save Changes'}</span>
        </button>
      </div>
    </div>
  );
}
