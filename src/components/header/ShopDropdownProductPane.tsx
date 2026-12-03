import React from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { Category, Product, StoreDatabase } from '../../types';
import { getOptimizedImageUrl, handleImageFallbackError } from '../../utils/lowBandwidthHelper';
import { resolveProductImage } from '../../utils/image/imagePlaceholder';

interface ShopDropdownProductPaneProps {
  db: StoreDatabase;
  activeCategoryObj?: Category;
  activeCategoryTotalCount: number;
  previewProducts: Product[];
  isLowBandwidth: boolean;
  renderLocal: (str: any) => string;
  onSelectCategory: (catId: string) => void;
  onSelectSubmenuProduct: (prod: Product) => void;
  labels: {
    productsInPrefix: string;
    featuredStoreProducts: string;
    clickItemHint: string;
    noCategoryProducts: string;
    browseAllProducts: string;
    viewAllCount: string;
  };
}

export const ShopDropdownProductPane: React.FC<ShopDropdownProductPaneProps> = ({
  db,
  activeCategoryObj,
  activeCategoryTotalCount,
  previewProducts,
  isLowBandwidth,
  renderLocal,
  onSelectCategory,
  onSelectSubmenuProduct,
  labels
}) => (
  <div className="md:col-span-7 flex flex-col justify-between space-y-2">
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
          {activeCategoryObj
            ? `${labels.productsInPrefix} ${renderLocal(activeCategoryObj.name)}`
            : labels.featuredStoreProducts}
        </span>
        <span className="text-[10px] font-mono text-slate-400 shrink-0">
          {labels.clickItemHint}
        </span>
      </div>

      {previewProducts.length === 0 ? (
        <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 text-center space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {labels.noCategoryProducts}
          </p>
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer bg-transparent border-0"
          >
            {labels.browseAllProducts} →
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[300px] overflow-y-auto pr-0.5">
          {previewProducts.map(prod => {
            const prodTitle = renderLocal(prod.name);
            const prodImg = resolveProductImage(prod, db);
            const activePrice = prod.discountPrice || prod.price;

            return (
              <a
                key={prod.id}
                href={`?page=shop&category=${encodeURIComponent(prod.categoryId || 'all')}&product=${encodeURIComponent(prod.id)}`}
                role="menuitem"
                onClick={(e) => {
                  e.preventDefault();
                  onSelectSubmenuProduct(prod);
                }}
                className="group flex items-center gap-2.5 p-2 rounded-xl bg-slate-50/70 dark:bg-slate-800/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200/60 dark:border-slate-700/70 hover:border-emerald-300 dark:hover:border-emerald-700 transition text-left cursor-pointer no-underline"
              >
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0 border border-slate-200/70 dark:border-slate-700">
                  <img
                    src={getOptimizedImageUrl(prodImg, prodTitle, isLowBandwidth, 120, 'fill')}
                    alt={prodTitle}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={handleImageFallbackError}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 truncate block">
                    {prodTitle}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400 block">
                    Rs. {Number(activePrice || 0).toLocaleString()}
                  </span>
                </div>
                <ExternalLink className="w-3 h-3 text-slate-300 group-hover:text-emerald-600 shrink-0 transition" />
              </a>
            );
          })}
        </div>
      )}
    </div>

    {activeCategoryObj && activeCategoryTotalCount > 0 && (
      <a
        href={`?page=shop&category=${encodeURIComponent(activeCategoryObj.id)}`}
        onClick={(e) => {
          e.preventDefault();
          onSelectCategory(activeCategoryObj.id);
        }}
        className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-between transition cursor-pointer no-underline"
      >
        <span>{labels.viewAllCount}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </a>
    )}
  </div>
);
