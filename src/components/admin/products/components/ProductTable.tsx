import React, { useState } from 'react';
import { ShoppingBag, AlertTriangle, Download, UploadCloud, Lock, Plus, Search, Filter, Layers, Eye, Edit2, Trash2, ChevronDown, ChevronRight, Sparkles } from 'lucide-react';
import { Product, StoreDatabase } from '../../../../types';
import { ProductImage } from '../../../common/ProductImage';

interface ProductTableProps {
  db: StoreDatabase;
  t: (key: string) => string;
  renderLocal: (val: any) => string;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
  productPage: number;
  setProductPage: React.Dispatch<React.SetStateAction<number>>;
  productPageSize: number;
  filteredProducts: Product[];
  handleExportCSV: () => void;
  setShowBulkModal: (val: boolean) => void;
  startNewProduct: () => void;
  setViewingProduct: (p: Product) => void;
  setEditingProduct: (p: Partial<Product> | null) => void;
  setProductImages: (imgs: (string | null)[]) => void;
  deleteProduct: (id: string) => void;
}

export function ProductTable({
  db,
  t,
  renderLocal,
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
  productPage,
  setProductPage,
  productPageSize,
  filteredProducts,
  handleExportCSV,
  setShowBulkModal,
  startNewProduct,
  setViewingProduct,
  setEditingProduct,
  setProductImages,
  deleteProduct
}: ProductTableProps) {
  const [expandedProductIds, setExpandedProductIds] = useState<string[]>([]);

  const toggleExpandProduct = (id: string) => {
    setExpandedProductIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const totalProductItems = filteredProducts.length;
  const displayedProducts = filteredProducts.slice((productPage - 1) * productPageSize, productPage * productPageSize);

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 overflow-hidden text-left font-sans">
      {/* Central Management System Limits Warning Banner */}
      {db.config.limitsActive !== false && db.products.length >= (db.config.featureLimits?.products ?? 15) && (
        <div className="bg-rose-50 border-b border-rose-100 p-4 flex items-start gap-3 text-rose-900 text-xs font-medium animate-fade-in">
          <span className="flex-shrink-0 bg-rose-100 text-rose-700 p-1.5 rounded-lg mt-0.5">
            <AlertTriangle className="w-4 h-4" />
          </span>
          <div>
            <p className="font-bold">{t('central_limit_warning') || 'Central CMS Limit Warning'}</p>
            <p className="text-[11px] text-rose-700 mt-0.5 leading-normal">
              You have reached the dynamic product capacity limit of <span className="font-bold">{db.config.featureLimits?.products ?? 15} items</span> managed by the Central Management System. Contact Admin to expand this or upgrade from the Settings &gt; Licensing panel!
            </p>
          </div>
        </div>
      )}

      <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-950">{t('ceylon_organic_products')}</h3>
          <p className="text-xs text-slate-500">{t('publish_desc')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button 
            onClick={handleExportCSV}
            className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition flex items-center gap-1.5 shadow-2xs cursor-pointer font-sans"
            title="Export Catalog to CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            {t('export_csv') || 'Export CSV'}
          </button>

          <button 
            onClick={() => setShowBulkModal(true)}
            className="px-3.5 py-2 text-xs font-bold rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition flex items-center gap-1.5 shadow-2xs cursor-pointer font-sans"
            title="Bulk Product Import (CSV/JSON)"
          >
            <UploadCloud className="w-4 h-4 text-emerald-700" />
            {t('bulk_upload') || 'Bulk Upload'}
          </button>

          <button 
            onClick={startNewProduct}
            disabled={db.config.limitsActive !== false && db.products.length >= (db.config.featureLimits?.products ?? 15)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 font-sans border-0 cursor-pointer ${
              db.config.limitsActive !== false && db.products.length >= (db.config.featureLimits?.products ?? 15)
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {db.config.limitsActive !== false && db.products.length >= (db.config.featureLimits?.products ?? 15) ? (
              <>
                <Lock className="w-4 h-4 text-slate-400" />
                {t('locked_by_central_cms') || 'Locked by Central CMS'}
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                {t('add_new_product')}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Search/Filter Controls */}
      <div className="p-4 bg-slate-50/50 border-b border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input 
            type="text"
            placeholder={t('search_placeholder')}
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setProductPage(1); }}
            className="w-full bg-white border border-slate-200 pl-10 pr-4 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition font-sans"
          />
        </div>
        <div className="relative">
          <Filter className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <select 
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setProductPage(1); }}
            className="w-full bg-white border border-slate-200 pl-10 pr-4 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition appearance-none cursor-pointer font-sans"
          >
            <option value="all">{t('all_categories')}</option>
            {db.categories.map(c => (
              <option key={c.id} value={c.id}>{renderLocal(c.name)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Grid with Pagination */}
      <div className="divide-y divide-slate-100">
        {displayedProducts.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs italic font-sans">
            {t('no_products_found')}
          </div>
        ) : (
          displayedProducts.map(p => {
            const hasVariants = Boolean(p.variants && p.variants.length > 0);
            const isExpanded = expandedProductIds.includes(p.id);

            return (
              <div key={p.id} className="border-b border-slate-100 last:border-b-0">
                {/* Main Parent Product Row */}
                <div className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50/40 transition">
                  <div className="flex items-center gap-4 min-w-0 flex-1 w-full">
                    <ProductImage 
                      src={p.images?.[0]} 
                      alt={renderLocal(p.name) || 'Product'} 
                      containerClassName="w-14 h-14 rounded-xl shrink-0"
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200/60 shadow-2xs"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {p.customId && (
                          <span className="bg-emerald-700 text-white font-mono text-[9px] px-2 py-0.5 rounded-md font-bold" title="Custom Business ID">
                            {p.customId}
                          </span>
                        )}
                        <span className="bg-slate-100 text-slate-600 font-mono text-[9px] px-2 py-0.5 rounded-md font-semibold">{p.sku}</span>
                        <span className="bg-slate-50 text-slate-400 border border-slate-200/70 font-mono text-[9px] px-2 py-0.5 rounded-md" title={`System ID: ${p.id}`}>
                          ID: {p.id.length > 16 ? `${p.id.slice(0, 12)}…` : p.id}
                        </span>
                        <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-medium">
                          {renderLocal(db.categories.find(c => c.id === p.categoryId)?.name) || 'Spices'}
                        </span>
                        {hasVariants && (
                          <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase flex items-center gap-1">
                            <Layers className="w-3 h-3 text-indigo-600" /> {t('parent_variable_product') || 'Parent Variable Product'} ({p.variants!.length} {t('skus') || 'SKUs'})
                          </span>
                        )}
                        {p.badges && (
                          <span className="bg-amber-100 text-amber-800 text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase">
                            {p.badges}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-slate-900 mt-1 text-sm">{renderLocal(p.name)}</h4>
                      <div className="text-xs text-slate-500 mt-0.5 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-800">Rs. {p.price.toLocaleString()}</span>
                          {p.discountPrice && <span className="line-through text-slate-300">Rs. {p.discountPrice.toLocaleString()}</span>}
                          <span className="text-slate-300">|</span>
                          <span className={p.stock > 0 ? 'text-slate-500 font-sans' : 'text-rose-500 font-semibold font-sans'}>
                            {t('total_stock') || 'Total Stock'}: {p.stock} {t('units') || 'units'}
                          </span>
                        </div>

                        {/* Expand / Collapse Button for Parent Products */}
                        {hasVariants && (
                          <button
                            type="button"
                            onClick={() => toggleExpandProduct(p.id)}
                            className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-extrabold text-[11px] transition cursor-pointer border border-indigo-200/80 shadow-3xs"
                          >
                            {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-indigo-700" /> : <ChevronRight className="w-3.5 h-3.5 text-indigo-700" />}
                            <span>{isExpanded ? (t('hide_variable_products') || 'Hide Variable Products') : `${t('expand_variable_products') || 'Expand Variable Products'} (${p.variants!.length} ${t('sub_skus') || 'Sub-SKUs'})`}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-end sm:self-center">
                    <button 
                      onClick={() => setViewingProduct(p)}
                      className="p-2 hover:bg-emerald-50 text-emerald-700 rounded-lg transition cursor-pointer border-0 bg-transparent"
                      title="View Product Specifications (Read-Only)"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => {
                        setEditingProduct(p);
                        const maxSlots = db.config.limitsActive === false ? 10 : 4;
                        const slots = Array(maxSlots).fill(null);
                        p.images.forEach((img, i) => { if (i < maxSlots) slots[i] = img; });
                        setProductImages(slots);
                      }}
                      className="p-2 hover:bg-slate-100 text-slate-600 rounded-lg transition cursor-pointer border-0 bg-transparent"
                      title={t('edit_product')}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => deleteProduct(p.id)}
                      className="p-2 hover:bg-rose-50 text-rose-600 rounded-lg transition cursor-pointer border-0 bg-transparent"
                      title="Delete product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Expanded Variable Products Subsection */}
                {hasVariants && isExpanded && (
                  <div className="bg-slate-50/80 border-t border-slate-200/80 p-4 sm:pl-12 space-y-3 animate-fade-in">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-600" />
                        {t('child_variable_products') || 'Child Variable Products Under Parent'} "{renderLocal(p.name)}" ({p.variants!.length} {t('skus') || 'SKUs'})
                      </p>
                      <button
                        onClick={() => {
                          setEditingProduct(p);
                          const maxSlots = db.config.limitsActive === false ? 10 : 4;
                          const slots = Array(maxSlots).fill(null);
                          p.images.forEach((img, i) => { if (i < maxSlots) slots[i] = img; });
                          setProductImages(slots);
                        }}
                        className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 underline border-0 bg-transparent cursor-pointer"
                      >
                        {t('manage_variant_matrix') || 'Manage Variant Matrix'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {p.variants!.map((v, vIdx) => {
                        const effectivePrice = v.price ?? p.price;
                        const listPrice = v.originalPrice;

                        return (
                          <div key={vIdx} className="bg-white p-3.5 rounded-2xl border border-slate-200/90 flex flex-wrap items-center justify-between gap-3 shadow-3xs hover:border-slate-300 transition">
                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[10px] font-extrabold bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-md border border-indigo-100 break-words">
                                  {v.sku || `${p.sku}-V${vIdx + 1}`}
                                </span>
                                <span className="font-bold text-slate-900 text-xs break-words">{v.name}</span>
                              </div>

                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-extrabold text-emerald-800 font-mono">
                                  Rs. {effectivePrice.toLocaleString()}
                                </span>
                                {listPrice && (
                                  <span className="text-[11px] text-slate-400 line-through font-mono">
                                    Rs. {listPrice.toLocaleString()}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black ${v.stock > 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                                {v.stock > 0 ? `${v.stock} ${t('in_stock') || 'in stock'}` : (t('out_of_stock') || 'Out of stock')}
                              </span>

                              <button
                                onClick={() => {
                                  setEditingProduct(p);
                                  const maxSlots = db.config.limitsActive === false ? 10 : 4;
                                  const slots = Array(maxSlots).fill(null);
                                  p.images.forEach((img, i) => { if (i < maxSlots) slots[i] = img; });
                                  setProductImages(slots);
                                }}
                                className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition cursor-pointer border-0 bg-transparent"
                                title="Edit Variant"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Pagination Controls */}
        {totalProductItems > productPageSize && (
          <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p>{t('showing_label') || 'Showing'} <strong>{Math.min(totalProductItems, (productPage - 1) * productPageSize + 1)}-{Math.min(totalProductItems, productPage * productPageSize)}</strong> {t('of_label') || 'of'} <strong>{totalProductItems}</strong> {t('products_label') || 'products'}</p>
            <div className="flex flex-wrap justify-center items-center gap-1">
              <button
                type="button"
                disabled={productPage === 1}
                onClick={() => setProductPage(p => p - 1)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition text-[11px] font-bold cursor-pointer"
              >
                {t('prev_page') || 'Prev'}
              </button>
              {Array.from({ length: Math.ceil(totalProductItems / productPageSize) }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setProductPage(idx + 1)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${productPage === idx + 1 ? 'bg-emerald-700 text-white border-0' : 'bg-white border border-slate-200 hover:bg-slate-100'}`}
                >
                  {idx + 1}
                </button>
              ))}
              <button
                type="button"
                disabled={productPage >= Math.ceil(totalProductItems / productPageSize)}
                onClick={() => setProductPage(p => p + 1)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition text-[11px] font-bold cursor-pointer"
              >
                {t('next_page') || 'Next'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
