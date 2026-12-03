import React from 'react';
import { StoreDatabase } from '../../../types';
import { ShoppingBag, Leaf, Search, X } from 'lucide-react';
import { usePublicTranslation } from '../../../utils/translations';

interface GroceryCategorySidebarProps {
  db: StoreDatabase;
  renderLocal: (str: any) => string;
  selectedCategory: string;
  setSelectedCategory: (catId: string) => void;
  onlyInStock: boolean;
  setOnlyInStock: (val: boolean) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
}

export const GroceryCategorySidebar: React.FC<GroceryCategorySidebarProps> = ({
  db,
  renderLocal,
  selectedCategory,
  setSelectedCategory,
  onlyInStock,
  setOnlyInStock,
  searchQuery,
  setSearchQuery,
}) => {
  const { t } = usePublicTranslation(undefined, renderLocal);
  return (
    <div className="hidden lg:block lg:col-span-1">
      <div className="sticky top-24 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-6 shadow-xs text-left">
        <div>
          <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">{t('product_categories_label')}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">{t('filter_by_collection')}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer border-0 ${
              selectedCategory === 'all'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-l-4 border-emerald-600 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-emerald-600" />
              {t('all_catalog')}
            </span>
            <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full font-mono font-bold">
              {db.products.length}
            </span>
          </button>

          {db.categories.map(cat => {
            const count = db.products.filter(p => p.categoryId === cat.id).length;
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer border-0 ${
                  isActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-l-4 border-emerald-600 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2 truncate pr-2">
                  <Leaf className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">{renderLocal(cat.name)}</span>
                </span>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full font-mono font-bold shrink-0">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* In-stock Only Toggle */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={onlyInStock}
              onChange={(e) => setOnlyInStock(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-600"
            />
            <span>{t('in_stock_only')}</span>
          </label>
        </div>

        {/* Search Box */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">{t('search_catalog')}</label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={t('type_product_sku')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl pl-9 pr-8 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border-0 bg-transparent cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
