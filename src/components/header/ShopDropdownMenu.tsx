import React, { useState, useRef, useEffect } from 'react';
import {
  Leaf,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Package,
  Sparkles
} from 'lucide-react';
import { Product, StoreDatabase } from '../../types';
import { Tooltip } from '../common/Tooltip';
import { getOptimizedImageUrl, getIsLowBandwidthMode } from '../../utils/lowBandwidthHelper';
import { usePublicTranslation } from '../../utils/translations';
import { ShopDropdownProductPane } from './ShopDropdownProductPane';

interface ShopDropdownMenuProps {
  isActive: boolean;
  menuName: string;
  db: StoreDatabase;
  selectedCategories?: string[];
  renderLocal: (str: any) => string;
  setActivePage: (page: any) => void;
  setSelectedCategory?: (catId: string) => void;
  setSearchQuery?: (q: string) => void;
  onSelectProduct?: (product: Product) => void;
  primaryColor: string;
}

export function ShopDropdownMenu({
  isActive,
  menuName,
  db,
  selectedCategories,
  renderLocal,
  setActivePage,
  setSelectedCategory,
  setSearchQuery,
  onSelectProduct,
}: ShopDropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [failedImgCatIds, setFailedImgCatIds] = useState<Record<string, boolean>>({});
  const leaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isLowBandwidth = getIsLowBandwidthMode();
  const { t } = usePublicTranslation(undefined, renderLocal);

  // Dynamic Categories from Backend with stale-ID fallback so submenu is never stranded empty
  const categoriesToShow = React.useMemo(() => {
    const allCats = db.categories || [];
    if (!selectedCategories || selectedCategories.length === 0) return allCats;
    const matched = allCats.filter(c => selectedCategories.includes(c.id));
    return matched.length > 0 ? matched : allCats;
  }, [db.categories, selectedCategories]);

  const [hoveredCatId, setHoveredCatId] = useState<string>(() => categoriesToShow[0]?.id || 'all');

  useEffect(() => {
    if (hoveredCatId !== 'all' && !categoriesToShow.some(c => c.id === hoveredCatId)) {
      setHoveredCatId(categoriesToShow[0]?.id || 'all');
    }
  }, [categoriesToShow, hoveredCatId]);

  const totalProducts = (db.products || []).length;

  const activeCategoryObj = categoriesToShow.find(c => c.id === hoveredCatId);
  const previewProducts = React.useMemo(() => {
    const prods = db.products || [];
    if (hoveredCatId === 'all' || !activeCategoryObj) {
      return prods.slice(0, 6);
    }
    return prods.filter(p => p.categoryId === hoveredCatId).slice(0, 6);
  }, [db.products, hoveredCatId, activeCategoryObj]);

  const activeCategoryTotalCount = hoveredCatId === 'all' || !activeCategoryObj
    ? totalProducts
    : (db.products || []).filter(p => p.categoryId === hoveredCatId).length;

  const handleMouseEnter = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    leaveTimerRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 180);
  };

  const syncShopUrl = (catId: string, productId?: string) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('page', 'shop');
      url.searchParams.set('category', catId || 'all');
      if (productId) {
        url.searchParams.set('product', productId);
      } else {
        url.searchParams.delete('product');
      }
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {}
  };

  const handleSelectCategory = (catId: string) => {
    setSearchQuery?.('');
    setSelectedCategory?.(catId);
    setActivePage('shop');
    syncShopUrl(catId);
    (window as any).__activeCategory = catId;
    window.dispatchEvent(new CustomEvent('categorySelected', { detail: catId }));
    setIsOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSubmenuProduct = (prod: Product) => {
    const targetCat = prod.categoryId || 'all';
    setSearchQuery?.('');
    setSelectedCategory?.(targetCat);
    setActivePage('shop');
    syncShopUrl(targetCat, prod.id);
    if (onSelectProduct) {
      onSelectProduct(prod);
    }
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside, { passive: true });
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => {
          if (!isOpen) {
            setIsOpen(true);
          } else {
            handleSelectCategory('all');
          }
        }}
        className={`px-3.5 py-1.5 text-xs font-bold transition-all rounded-lg flex items-center gap-1.5 cursor-pointer select-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${
          isActive || isOpen
            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-3xs'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
        }`}
      >
        <span>{menuName}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-emerald-600' : 'opacity-60'
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute left-0 mt-1.5 w-[min(92vw,660px)] bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 p-4 z-50 text-left animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Top Banner / Quick "All Products" link */}
          <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                {t('shop_categories_header')}
              </span>
            </div>

            <a
              href="?page=shop&category=all"
              role="menuitem"
              onClick={(e) => {
                e.preventDefault();
                handleSelectCategory('all');
              }}
              className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition cursor-pointer no-underline"
            >
              <span>{t('all_products')}</span>
              <span className="bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
                {totalProducts}
              </span>
              <ArrowRight className="w-3 h-3" />
            </a>
          </div>

          {/* Two-Pane Mega Menu: Categories (Left) -> Relevant Product Pages (Right) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            {/* Categories Column */}
            <div className="md:col-span-5 space-y-1 max-h-[360px] overflow-y-auto pr-1 border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800 pb-2 md:pb-0 md:pr-2">
              {categoriesToShow.map(cat => {
                const catName = renderLocal(cat.name);
                const catProducts = (db.products || []).filter(p => p.categoryId === cat.id);
                const productCount = catProducts.length;
                const rawCatImg = cat.image || catProducts.find(p => p.images && p.images[0])?.images?.[0] || (catProducts[0] as any)?.image;
                const hasValidImg = Boolean(rawCatImg) && !failedImgCatIds[cat.id];
                const thumbSrc = hasValidImg ? getOptimizedImageUrl(rawCatImg, catName, isLowBandwidth, 120, 'fill') : '';
                const isSelectedRow = hoveredCatId === cat.id;

                return (
                  <a
                    key={cat.id}
                    href={`?page=shop&category=${encodeURIComponent(cat.id)}`}
                    role="menuitem"
                    onMouseEnter={() => setHoveredCatId(cat.id)}
                    onFocus={() => setHoveredCatId(cat.id)}
                    onClick={(e) => {
                      e.preventDefault();
                      handleSelectCategory(cat.id);
                    }}
                    className={`group flex items-center gap-2.5 p-2 rounded-xl border transition-all text-left cursor-pointer no-underline ${
                      isSelectedRow
                        ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800'
                        : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-200/80 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 shrink-0 flex items-center justify-center relative">
                      {hasValidImg ? (
                        <img
                          src={thumbSrc}
                          alt={catName}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                          onError={() => {
                            setFailedImgCatIds(prev => ({ ...prev, [cat.id]: true }));
                          }}
                        />
                      ) : (
                        <Package className="w-5 h-5 text-slate-400 group-hover:text-emerald-600 transition" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <Tooltip content={catName} position="top">
                        <span className={`font-bold text-xs transition block truncate ${
                          isSelectedRow
                            ? 'text-emerald-800 dark:text-emerald-300'
                            : 'text-slate-800 dark:text-slate-200 group-hover:text-emerald-700 dark:group-hover:text-emerald-400'
                        }`}>
                          {catName}
                        </span>
                      </Tooltip>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium block">
                        {productCount} {productCount === 1 ? t('product_singular') : t('products_plural')}
                      </span>
                    </div>

                    <ChevronRight className={`w-3.5 h-3.5 transition-all shrink-0 ${
                      isSelectedRow
                        ? 'text-emerald-600 translate-x-0.5'
                        : 'text-slate-300 dark:text-slate-600 group-hover:text-emerald-600 group-hover:translate-x-0.5'
                    }`} />
                  </a>
                );
              })}
            </div>

            <ShopDropdownProductPane
              db={db}
              activeCategoryObj={activeCategoryObj}
              activeCategoryTotalCount={activeCategoryTotalCount}
              previewProducts={previewProducts}
              isLowBandwidth={isLowBandwidth}
              renderLocal={renderLocal}
              onSelectCategory={handleSelectCategory}
              onSelectSubmenuProduct={handleSelectSubmenuProduct}
              labels={{
                productsInPrefix: t('products_in_prefix'),
                featuredStoreProducts: t('featured_store_products'),
                clickItemHint: t('click_item_hint'),
                noCategoryProducts: t('no_category_products'),
                browseAllProducts: t('browse_all_products'),
                viewAllCount: activeCategoryObj
                  ? t('view_all_count', { count: activeCategoryTotalCount, category: renderLocal(activeCategoryObj.name) })
                  : ''
              }}
            />
          </div>

          {/* Bottom Trending Micro-Bar */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500">
            <span className="flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
              <Leaf className="w-3 h-3 text-emerald-500" />
              {t('direct_filtered_links')}
            </span>
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-bold transition cursor-pointer bg-transparent border-0"
            >
              {t('browse_full_catalog')} →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
