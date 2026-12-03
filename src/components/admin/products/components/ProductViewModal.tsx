import React, { useEffect } from 'react';
import { Eye, X } from 'lucide-react';
import { Product } from '../../../../types';
import { ProductImage } from '../../../common/ProductImage';

interface ProductViewModalProps {
  viewingProduct: Product;
  setViewingProduct: (p: Product | null) => void;
  renderLocal: (val: any) => string;
}

export function ProductViewModal({
  viewingProduct,
  setViewingProduct,
  renderLocal
}: ProductViewModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewingProduct(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = origOverflow;
    };
  }, [setViewingProduct]);

  return (
    <div 
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-view-modal-title"
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-fade-in font-sans"
    >
      <div className="modal-container bg-white rounded-2xl max-w-2xl w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(90dvh,calc(100dvh-3rem))] overflow-y-auto shadow-2xl border border-slate-200 text-left">
        <div className="p-5 border-b border-slate-100 flex justify-between items-start sm:items-center gap-3 bg-slate-50 sticky top-0 z-10">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl shrink-0">
              <Eye className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="product-view-modal-title" className="font-bold text-slate-900 text-base break-words">{renderLocal(viewingProduct.name)}</h3>
              <p className="text-xs text-slate-500 font-mono break-all">SKU: {viewingProduct.sku} | Read-Only Catalog View</p>
            </div>
          </div>
          <button
            onClick={() => setViewingProduct(null)}
            aria-label="Close product view dialog"
            className="p-1.5 hover:bg-slate-200 text-slate-500 rounded-lg transition border-0 bg-transparent cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Image Preview Gallery */}
          {viewingProduct.images && viewingProduct.images.length > 0 && (
            <div>
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-2">Product Assets</span>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {viewingProduct.images.map((img, idx) => (
                  <ProductImage 
                    key={idx}
                    src={img} 
                    alt={`Asset ${idx + 1}`} 
                    containerClassName="w-20 h-20 rounded-xl border border-slate-200 shadow-2xs shrink-0"
                    className="w-20 h-20 rounded-xl object-cover"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Core Attributes Table */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase block">Regular Price</span>
              <span className="text-sm font-extrabold text-slate-900 font-mono mt-0.5 block">LKR {viewingProduct.price.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase block">Discount Price</span>
              <span className="text-sm font-extrabold text-emerald-700 font-mono mt-0.5 block">
                {viewingProduct.discountPrice ? `LKR ${viewingProduct.discountPrice.toLocaleString()}` : 'None'}
              </span>
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase block">Physical Stock</span>
              <span className={`text-sm font-extrabold font-mono mt-0.5 block ${viewingProduct.stock > 0 ? 'text-slate-900' : 'text-rose-600'}`}>
                {viewingProduct.stock} units
              </span>
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase block">Unit Weight / Measure</span>
              <span className="text-sm font-extrabold text-slate-900 font-mono mt-0.5 block">{viewingProduct.weight || 1}</span>
            </div>
          </div>

          {/* Industry Attributes / Specifications */}
          {viewingProduct.attributes && (
            <div className="space-y-2">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                Industry Specifications & Key Attributes
              </span>
              <div className="p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-100 flex flex-wrap gap-2 text-xs">
                {typeof viewingProduct.attributes === 'string' && viewingProduct.attributes.includes('|') ? (
                  viewingProduct.attributes.split('|').map((item, idx) => (
                    <span key={idx} className="bg-white px-2.5 py-1 rounded-lg border border-emerald-200 text-emerald-950 font-medium text-xs shadow-2xs">
                      {item.trim()}
                    </span>
                  ))
                ) : (
                  <span className="bg-white px-2.5 py-1 rounded-lg border border-emerald-200 text-emerald-950 font-medium text-xs shadow-2xs">
                    {renderLocal(viewingProduct.attributes)}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Description & Multilingual Text */}
          <div className="space-y-3">
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Description Overview</span>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
              {renderLocal(viewingProduct.description) || 'No detailed description provided.'}
            </div>
          </div>

          {/* Defined Variants List */}
          {viewingProduct.variants && viewingProduct.variants.length > 0 && (
            <div>
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-2">Variant Registry ({viewingProduct.variants.length})</span>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {viewingProduct.variants.map((v, i) => (
                  <div key={i} className="p-3 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 break-words">{v.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono ml-2 break-all">SKU: {v.sku}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <span className="font-mono text-slate-600 font-semibold">LKR {(v.price || viewingProduct.price || 0).toLocaleString()}</span>
                      <span className="bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded text-[10px]">{v.stock} in stock</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-wrap justify-between items-center gap-2 rounded-b-2xl">
          <span className="text-[10px] text-slate-400 font-medium">Read-Only View Mode (Staff Security Protocol Active)</span>
          <button
            onClick={() => setViewingProduct(null)}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer border-0"
          >
            Close Specification
          </button>
        </div>
      </div>
    </div>
  );
}
