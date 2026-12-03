import React, { useState } from 'react';
import { ChevronDown, Package, ArrowRight, ExternalLink } from 'lucide-react';
import { StoreDatabase, Product } from '../../types';
import { getOptimizedImageUrl, handleImageFallbackError } from '../../utils/lowBandwidthHelper';
import { usePublicTranslation } from '../../utils/translations';
import { resolveProductImage, sanitizeImageUrl } from '../../utils/image/imagePlaceholder';

interface MobileNavigationDrawerProps {
  db: StoreDatabase;
  menus: any[];
  activePage: string;
  safeRenderLocal: (str: any) => string;
  isLowBandwidth: boolean;
  onNavigateMenu: (page: any, catId?: string) => void;
  onSelectSubmenuProduct: (prod: Product) => void;
}

export function MobileNavigationDrawer({
  db,
  menus,
  activePage,
  safeRenderLocal,
  isLowBandwidth,
  onNavigateMenu,
  onSelectSubmenuProduct
}: MobileNavigationDrawerProps) {
  const [mobileCatsExpanded, setMobileCatsExpanded] = useState(true);
  const [expandedMobileProdCatId, setExpandedMobileProdCatId] = useState<string | null>(null);
  const [failedMobileCatIds, setFailedMobileCatIds] = useState<Record<string, boolean>>({});
  const { t } = usePublicTranslation(undefined, safeRenderLocal);

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden border-t border-slate-200/80 dark:border-slate-800 bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl px-4 py-4 space-y-2 shadow-xl max-h-[80vh] overflow-y-auto text-left"
    >
      {menus.filter(m => m.enabled).map(page => {
        const isActive = activePage === page.id;
        const menuName = safeRenderLocal(page.name);
        const rawPageUrl = typeof (page as any).url === 'string' ? (page as any).url.trim() : '';
        const hasUrl = Boolean(rawPageUrl && (rawPageUrl.startsWith('http://') || rawPageUrl.startsWith('https://')));
        const isShopSubmenuActive = (
          page.id === 'shop' &&
          db?.config?.shopSubmenuEnabled !== false &&
          page.showCategories !== false
        );

        if (isShopSubmenuActive) {
          const allCats = db.categories || [];
          const selectedCatIds = page.selectedCategories || [];
          const matchedCats = selectedCatIds.length === 0
            ? allCats
            : allCats.filter(c => selectedCatIds.includes(c.id));
          const categoriesToShow = matchedCats.length > 0 ? matchedCats : allCats;

          return (
            <div key={page.id} className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden">
              <div className="flex items-center justify-between p-1">
                <button
                  type="button"
                  onClick={() => onNavigateMenu(page, 'all')}
                  className={`flex-1 text-left px-3 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                    isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {menuName} ({db.products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMobileCatsExpanded(prev => !prev)}
                  aria-expanded={mobileCatsExpanded}
                  aria-label="Toggle shop category submenu"
                  className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileCatsExpanded ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {mobileCatsExpanded && (
                <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onNavigateMenu(page, 'all')}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 text-xs font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer"
                  >
                    <span>{t('all_products')}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono">
                      {db.products.length} <ArrowRight className="w-3 h-3" />
                    </span>
                  </button>

                  <div className="space-y-1.5">
                    {categoriesToShow.map(cat => {
                      const catName = safeRenderLocal(cat.name);
                      const catProducts = db.products.filter(p => p.categoryId === cat.id);
                      const rawCatImg = sanitizeImageUrl(cat.image) || sanitizeImageUrl(catProducts.find(p => sanitizeImageUrl(p.images?.[0] || (p as any).image))?.images?.[0]) || sanitizeImageUrl((catProducts[0] as any)?.image);
                      const hasValidImg = Boolean(rawCatImg) && !failedMobileCatIds[cat.id];
                      const thumbSrc = hasValidImg ? getOptimizedImageUrl(rawCatImg!, catName, isLowBandwidth, 96, 'fill') : '';
                      const isProdListOpen = expandedMobileProdCatId === cat.id;

                      return (
                        <div key={cat.id} className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 overflow-hidden">
                          <div className="flex items-center justify-between gap-1 p-1.5">
                            <button
                              type="button"
                              onClick={() => onNavigateMenu(page, cat.id)}
                              className="flex-1 flex items-center gap-2 p-1 text-left cursor-pointer hover:text-emerald-700 transition min-w-0 bg-transparent border-0"
                            >
                              <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
                                {hasValidImg ? (
                                  <img
                                    src={thumbSrc}
                                    alt={catName}
                                    loading="lazy"
                                    decoding="async"
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                    onError={() => setFailedMobileCatIds(prev => ({ ...prev, [cat.id]: true }))}
                                  />
                                ) : (
                                  <Package className="w-4 h-4 text-slate-400" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="block text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">{catName}</span>
                                <span className="block text-[10px] text-slate-400">{catProducts.length} {t('items_suffix')}</span>
                              </div>
                            </button>

                            {catProducts.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setExpandedMobileProdCatId(isProdListOpen ? null : cat.id)}
                                aria-label={`${t('products_in_prefix')} ${catName}`}
                                aria-expanded={isProdListOpen}
                                className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 cursor-pointer border border-slate-200/70 dark:border-slate-700 shrink-0"
                              >
                                <span>{t('items_short')}</span>
                                <ChevronDown className={`w-3 h-3 transition-transform ${isProdListOpen ? 'rotate-180' : ''}`} />
                              </button>
                            )}
                          </div>

                          {isProdListOpen && catProducts.length > 0 && (
                            <div className="px-2 pb-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-1">
                              {catProducts.slice(0, 6).map(prod => {
                                const pName = safeRenderLocal(prod.name);
                                const pImg = resolveProductImage(prod, db);
                                const pPrice = prod.discountPrice || prod.price;
                                return (
                                  <button
                                    key={prod.id}
                                    type="button"
                                    onClick={() => onSelectSubmenuProduct(prod)}
                                    className="w-full flex items-center gap-2 p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-left cursor-pointer hover:border-emerald-500 transition"
                                  >
                                    <div className="w-7 h-7 rounded-md overflow-hidden bg-slate-100 shrink-0">
                                      <img
                                        src={getOptimizedImageUrl(pImg, pName, isLowBandwidth, 80, 'fill')}
                                        alt={pName}
                                        loading="lazy"
                                        decoding="async"
                                        referrerPolicy="no-referrer"
                                        onError={handleImageFallbackError}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                    <span className="flex-1 text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                                      {pName}
                                    </span>
                                    <span className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                                      Rs. {Number(pPrice || 0).toLocaleString()}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        }

        return (
          <button
            key={page.id}
            type="button"
            onClick={() => onNavigateMenu(page)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer ${
              isActive
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>{menuName}</span>
            {hasUrl && <ExternalLink className="w-3.5 h-3.5 opacity-70" />}
          </button>
        );
      })}
    </nav>
  );
}
