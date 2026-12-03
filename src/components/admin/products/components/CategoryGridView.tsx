import React from 'react';
import { AlertTriangle, Lock, Plus, Edit2, Trash2 } from 'lucide-react';
import { Category, StoreDatabase } from '../../../../types';
import { LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../../utils/lowBandwidthHelper';
import { resolveCategoryVisual } from '../../../../utils/categoryIconHelper';

interface CategoryGridViewProps {
  db: StoreDatabase;
  t: (key: string) => string;
  renderLocal: (val: any) => string;
  startNewCategory: () => void;
  startEditCategory: (cat: Category) => void;
  deleteCategory: (id: string) => void;
}

export const CategoryGridView: React.FC<CategoryGridViewProps> = ({
  db,
  t,
  renderLocal,
  startNewCategory,
  startEditCategory,
  deleteCategory
}) => {
  const [expandedCatId, setExpandedCatId] = React.useState<string | null>(null);
  const limitReached = db.config.limitsActive !== false && db.categories.length >= (db.config.featureLimits?.categories ?? 4);

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 overflow-hidden font-sans">
      {limitReached && (
        <div className="bg-rose-50 border-b border-rose-100 p-4 flex items-start gap-3 text-rose-900 text-xs font-medium animate-fade-in">
          <span className="flex-shrink-0 bg-rose-100 text-rose-700 p-1.5 rounded-lg mt-0.5">
            <AlertTriangle className="w-4 h-4" />
          </span>
          <div>
            <p className="font-bold">{t('central_limit_warning') || 'Central CMS Limit Warning'}</p>
            <p className="text-[11px] text-rose-700 mt-0.5 leading-normal">
              You have reached the dynamic category capacity limit of <span className="font-bold">{db.config.featureLimits?.categories ?? 4} categories</span> managed by the Central Management System. Creating new categories is locked.
            </p>
          </div>
        </div>
      )}

      <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
        <div className="text-left">
          <h3 className="text-sm font-bold text-slate-950">{t('store_categories')}</h3>
          <p className="text-xs text-slate-500">{t('configure_organic_categories')}</p>
        </div>
        <button
          onClick={startNewCategory}
          disabled={limitReached}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 font-sans border-0 cursor-pointer ${
            limitReached ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
          }`}
        >
          {limitReached ? (
            <>
              <Lock className="w-4 h-4 text-slate-400" />
              {t('locked_by_central_cms') || 'Locked by Central CMS'}
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              {t('create_category')}
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 text-left">
        {db.categories.map(c => {
          const catName = renderLocal(c.name);
          const catDesc = renderLocal(c.description);
          const isExpanded = expandedCatId === c.id;
          const visual = resolveCategoryVisual(c, db.config.industry, catName);
          const CatIcon = visual.IconComponent;

          return (
            <div key={c.id} className="border border-slate-200/80 rounded-xl p-4 flex gap-4 bg-slate-50/20 group">
              {visual.mode === 'image' ? (
                <img
                  src={visual.imageUrl || LOCAL_PRODUCT_PLACEHOLDER_PATH}
                  alt={catName || 'cat-cover'}
                  className="w-16 h-16 rounded-lg object-cover border border-slate-200/60 shadow-3xs shrink-0"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                />
              ) : (
                <div className="w-16 h-16 rounded-lg bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-700 shrink-0 shadow-3xs">
                  <CatIcon className="w-7 h-7" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  {c.customId && (
                    <span className="bg-emerald-700 text-white font-mono text-[9px] px-2 py-0.5 rounded-md font-bold">
                      {c.customId}
                    </span>
                  )}
                  <span className="bg-slate-100 text-slate-400 font-mono text-[9px] px-1.5 py-0.5 rounded-md" title={`System ID: ${c.id}`}>
                    {c.id.length > 16 ? `${c.id.slice(0, 12)}…` : c.id}
                  </span>
                  <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase ${
                    visual.mode === 'image' ? 'bg-sky-50 text-sky-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {visual.mode === 'image' ? 'Image' : `Icon${c.icon ? `: ${c.icon}` : ''}`}
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm leading-snug" title={catName}>{catName}</h4>
                <p className={`text-xs text-slate-500 mt-1 leading-relaxed transition-all ${isExpanded ? '' : 'line-clamp-2'}`} title={catDesc}>
                  {catDesc}
                </p>
                {catDesc && catDesc.length > 70 && (
                  <button
                    type="button"
                    onClick={() => setExpandedCatId(isExpanded ? null : c.id)}
                    className="text-[10px] font-bold text-slate-400 hover:text-emerald-700 mt-0.5 border-0 bg-transparent p-0 cursor-pointer"
                  >
                    {isExpanded ? 'Show less' : 'Read full description'}
                  </button>
                )}
                <div className="flex gap-2 mt-3 font-sans items-center">
                  <button
                    onClick={() => startEditCategory(c)}
                    className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-0.5 cursor-pointer font-sans bg-transparent border-0"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> {t('edit_btn')}
                  </button>
                  <button
                    onClick={() => deleteCategory(c.id)}
                    className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-0.5 ml-2 cursor-pointer font-sans bg-transparent border-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> {t('delete_btn')}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
