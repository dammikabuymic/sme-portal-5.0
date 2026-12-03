import React, { useState } from 'react';
import { Search, ChevronLeft, ChevronRight, Edit2, ChevronDown, Layers, Box } from 'lucide-react';
import { StockItem } from '../types';
import { StoreDatabase } from '../../../../types';

interface InventoryStockTableProps {
  db: StoreDatabase;
  filteredItems: StockItem[];
  paginatedItems: StockItem[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  stockCurrentPage: number;
  setStockCurrentPage: (page: number | ((prev: number) => number)) => void;
  totalPages: number;
  setSelectedSkuToAdjust: (sku: string) => void;
  renderLocal: (val: any) => string;
  t?: (key: string) => string;
}

export function InventoryStockTable({
  db,
  filteredItems,
  paginatedItems,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  stockCurrentPage,
  setStockCurrentPage,
  totalPages,
  setSelectedSkuToAdjust,
  renderLocal,
  t = (k: string) => k
}: InventoryStockTableProps) {
  // Local state to track which parent product rows are expanded
  const [expandedProductIds, setExpandedProductIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (productId: string) => {
    setExpandedProductIds(prev => ({
      ...prev,
      [productId]: !prev[productId]
    }));
  };

  // Group items on current page by product_id
  const productGroupsMap = new Map<string, StockItem[]>();
  paginatedItems.forEach(item => {
    if (!productGroupsMap.has(item.product_id)) {
      productGroupsMap.set(item.product_id, []);
    }
    productGroupsMap.get(item.product_id)!.push(item);
  });

  const productGroups = Array.from(productGroupsMap.entries());

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden text-left">
      <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Box className="w-4 h-4 text-emerald-600" />
            {t('inv_table_title') || 'Current Warehouse Stock Snapshots & Variant Stock Controls'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('inv_table_desc') || 'Filter, search, or expand parent products to adjust stock levels for specific variable product SKUs.'}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap w-full sm:w-auto">
          <div className="relative w-full sm:w-44">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={t('inv_search_placeholder') || 'Search SKU or Name...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs w-full focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs w-full sm:w-auto focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer"
          >
            <option value="all">{t('inv_all_categories') || 'All Categories'}</option>
            {db.categories.map(cat => (
              <option key={cat.id} value={cat.id}>{renderLocal(cat.name)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile Stacked Stock Cards */}
      <div className="md:hidden divide-y divide-slate-100">
        {productGroups.map(([productId, items]) => {
          const parentProd = db.products.find(p => p.id === productId);
          const prodName = parentProd ? renderLocal(parentProd.name) : 'Unknown Product';
          const isVariable = parentProd?.isVariableProduct || items.length > 1;
          const isExpanded = expandedProductIds[productId] ?? false;

          const totalOnHand = items.reduce((sum, i) => sum + i.quantity_on_hand, 0);
          const totalReserved = items.reduce((sum, i) => sum + i.quantity_reserved, 0);
          const totalAvailable = items.reduce((sum, i) => sum + i.quantity_available, 0);

          return (
            <div key={productId} className="p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-slate-600">
                      {parentProd?.sku || items[0]?.sku_code || 'N/A'}
                    </span>
                    {isVariable && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-black uppercase inline-flex items-center gap-1">
                        <Layers className="w-2.5 h-2.5" /> Variable ({items.length})
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-slate-900 text-xs">{prodName}</h4>
                </div>

                <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] font-mono ${
                  totalAvailable < 10 ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}>
                  {totalAvailable} {t('inv_total_avail_suffix') || 'total avail'}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 rounded-xl p-2.5 border border-slate-100 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-slate-500">
                    {t('inv_col_on_hand') || 'On Hand'}: <strong className="font-mono text-slate-900">{totalOnHand}</strong>
                  </span>
                  <span className="text-slate-500">
                    {t('inv_col_reserved') || 'Reserved'}: <strong className="font-mono text-amber-600">{totalReserved}</strong>
                  </span>
                </div>

                {!isVariable ? (
                  <button
                    type="button"
                    onClick={() => setSelectedSkuToAdjust(items[0].sku_code)}
                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] rounded-lg transition border border-indigo-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" /> {t('inv_adjust_btn') || 'Adjust'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleExpand(productId)}
                    className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-[11px] rounded-lg transition border border-slate-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    {isExpanded ? (t('inv_collapse') || 'Collapse') : (t('inv_expand_skus') || 'Expand SKUs')}
                  </button>
                )}
              </div>

              {isVariable && isExpanded && (
                <div className="space-y-2 pl-2.5 border-l-2 border-indigo-400">
                  {items.map((item) => (
                    <div key={item.sku_code} className="p-3 rounded-xl bg-indigo-50/40 border border-indigo-100 space-y-2 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-[11px] font-bold text-indigo-900 block">{item.sku_code}</span>
                          <span className="font-bold text-slate-800 text-[11px]">{item.variant_name}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] font-mono ${
                          item.quantity_available < 10 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {item.quantity_available} {t('inv_avail_suffix') || 'avail'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex flex-wrap gap-3 text-slate-600">
                          <span>On Hand: <strong className="font-mono text-slate-900">{item.quantity_on_hand}</strong></span>
                          <span>Reserved: <strong className="font-mono text-amber-600">{item.quantity_reserved}</strong></span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedSkuToAdjust(item.sku_code)}
                          className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] rounded-lg transition border border-indigo-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" /> {t('inv_adjust_variant_btn') || 'Adjust Variant'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
            <tr>
              <th className="p-3 w-10"></th>
              <th className="p-3">{t('inv_col_sku') || 'SKU Code'}</th>
              <th className="p-3">{t('inv_col_product_variant') || 'Product Name / Variant'}</th>
              <th className="p-3">{t('inv_col_on_hand') || 'On Hand'}</th>
              <th className="p-3">{t('inv_col_reserved') || 'Reserved'}</th>
              <th className="p-3">{t('inv_col_available') || 'Available'}</th>
              <th className="p-3 text-right">{t('inv_col_action') || 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {productGroups.map(([productId, items]) => {
              const parentProd = db.products.find(p => p.id === productId);
              const prodName = parentProd ? renderLocal(parentProd.name) : 'Unknown Product';
              const isVariable = parentProd?.isVariableProduct || items.length > 1;
              const isExpanded = expandedProductIds[productId] ?? false;

              // Aggregate parent metrics
              const totalOnHand = items.reduce((sum, i) => sum + i.quantity_on_hand, 0);
              const totalReserved = items.reduce((sum, i) => sum + i.quantity_reserved, 0);
              const totalAvailable = items.reduce((sum, i) => sum + i.quantity_available, 0);

              return (
                <React.Fragment key={productId}>
                  {/* PARENT PRODUCT HEADER ROW */}
                  <tr className={`transition-colors ${isVariable ? 'bg-slate-50/90 hover:bg-slate-100/80 font-bold' : 'hover:bg-slate-50'}`}>
                    <td className="p-3 text-center">
                      {isVariable ? (
                        <button
                          type="button"
                          onClick={() => toggleExpand(productId)}
                          className="p-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition border border-emerald-200 cursor-pointer flex items-center justify-center"
                          title={isExpanded ? "Collapse variants" : "Expand variants"}
                        >
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-slate-300 inline-block"></span>
                      )}
                    </td>

                    <td className="p-3 font-mono text-[11px] font-bold text-slate-900">
                      {parentProd?.sku || items[0]?.sku_code || 'N/A'}
                    </td>

                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">{prodName}</span>
                        {isVariable && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-black uppercase flex items-center gap-1">
                            <Layers className="w-2.5 h-2.5" /> Variable ({items.length} SKUs)
                          </span>
                        )}
                      </div>
                      {isVariable && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(productId)}
                          className="text-[10px] text-emerald-700 hover:text-emerald-800 font-bold underline mt-0.5 cursor-pointer block"
                        >
                          {isExpanded ? 'Hide Variable Product SKUs' : `Expand ${items.length} Variable Product SKUs`}
                        </button>
                      )}
                    </td>

                    <td className="p-3 font-mono font-black text-slate-900">{totalOnHand}</td>
                    <td className="p-3 font-mono font-bold text-amber-600">{totalReserved}</td>
                    <td className="p-3 font-mono">
                      <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] ${
                        totalAvailable < 10 ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}>
                        {totalAvailable} {t('inv_total_avail_suffix') || 'total avail'}
                      </span>
                    </td>

                    <td className="p-3 text-right">
                      {!isVariable ? (
                        <button
                          type="button"
                          onClick={() => setSelectedSkuToAdjust(items[0].sku_code)}
                          className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] rounded-lg transition border border-indigo-200 flex items-center gap-1 ml-auto cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" /> {t('inv_adjust_btn') || 'Adjust'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleExpand(productId)}
                          className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-[11px] rounded-lg transition border border-slate-300 flex items-center gap-1 ml-auto cursor-pointer"
                        >
                          {isExpanded ? (t('inv_collapse') || 'Collapse') : (t('inv_expand_skus') || 'Expand SKUs')}
                        </button>
                      )}
                    </td>
                  </tr>

                  {/* CHILD VARIABLE PRODUCT VARIANT ROWS */}
                  {(isExpanded || !isVariable) && items.map((item) => {
                    if (!isVariable) return null; // Already rendered in single row
                    return (
                      <tr key={item.sku_code} className="bg-indigo-50/20 hover:bg-indigo-50/50 transition-colors">
                        <td className="p-3 text-center border-l-2 border-indigo-500">
                          <span className="text-indigo-400 font-mono text-[10px]">└─</span>
                        </td>

                        <td className="p-3 font-mono text-[11px] font-bold text-indigo-900">
                          {item.sku_code}
                        </td>

                        <td className="p-3 pl-4">
                          <p className="font-bold text-slate-800 text-[11px]">
                            {item.variant_name}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {prodName}
                          </p>
                        </td>

                        <td className="p-3 font-mono text-slate-900 font-bold">{item.quantity_on_hand}</td>
                        <td className="p-3 font-mono text-amber-600 font-bold">{item.quantity_reserved}</td>
                        <td className="p-3 font-mono">
                          <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                            item.quantity_available < 10 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {item.quantity_available} {t('inv_avail_suffix') || 'avail'}
                          </span>
                        </td>

                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedSkuToAdjust(item.sku_code)}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] rounded-lg transition border border-indigo-700 shadow-xs flex items-center gap-1 ml-auto cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" /> {t('inv_adjust_variant_btn') || 'Adjust Variant'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="p-3 border-t border-slate-200 bg-slate-50 flex flex-wrap justify-between items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Page {stockCurrentPage} of {totalPages} ({filteredItems.length} total SKUs)</span>
          <div className="flex gap-1">
            <button
              disabled={stockCurrentPage === 1}
              onClick={() => setStockCurrentPage(p => Math.max(1, p - 1))}
              className="p-1 border border-slate-200 rounded hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={stockCurrentPage === totalPages}
              onClick={() => setStockCurrentPage(p => Math.min(totalPages, p + 1))}
              className="p-1 border border-slate-200 rounded hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
