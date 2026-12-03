import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { getOptimizedImageUrl, handleImageFallbackError } from '../../utils/lowBandwidthHelper';
import { getTemplateRecommendedProductSpec } from '../../utils/image/templateImageSpecs';
import { Product } from '../../types';

interface ProductDetailGalleryProps {
  product: Product;
  productImagesList: string[];
  activeImageIdx: number;
  setActiveImageIdx: (idx: number) => void;
  primaryImageSrc: string;
  primaryImageSrcSet?: string;
  discountPercent: number;
  isLowBandwidth: boolean;
  isSharpCorner: boolean;
  layout: string;
  renderLocal: (str: any) => string;
  dataSaverLabel: string;
}

export const ProductDetailGallery: React.FC<ProductDetailGalleryProps> = ({
  product,
  productImagesList,
  activeImageIdx,
  setActiveImageIdx,
  primaryImageSrc,
  primaryImageSrcSet,
  discountPercent,
  isLowBandwidth,
  isSharpCorner,
  layout,
  renderLocal,
  dataSaverLabel
}) => {
  return (
    <div className="md:col-span-5 p-4 sm:p-6 bg-slate-50/90 dark:bg-slate-950/70 flex flex-col justify-between gap-4 border-b md:border-b-0 md:border-r border-slate-200/80 dark:border-slate-800">
      <div
        className={`${getTemplateRecommendedProductSpec(layout).detailModalAspectClass} ${
          isSharpCorner ? 'rounded-none' : 'rounded-2xl'
        } overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 relative`}
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={activeImageIdx}
            src={primaryImageSrc}
            srcSet={primaryImageSrcSet}
            sizes="(max-width: 768px) 92vw, 420px"
            alt={renderLocal(product.name)}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={handleImageFallbackError}
            className="w-full h-full object-cover"
            initial={{ opacity: 0.7, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.7 }}
            transition={{ duration: 0.18 }}
          />
        </AnimatePresence>

        {discountPercent > 0 && (
          <span className="absolute top-3 left-3 bg-rose-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-md shadow-xs tabular-nums">
            -{discountPercent}%
          </span>
        )}

        {isLowBandwidth && (
          <span className="absolute bottom-2.5 left-2.5 bg-amber-950/90 text-amber-200 text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded backdrop-blur-xs">
            {dataSaverLabel}
          </span>
        )}
      </div>

      {productImagesList.length > 1 && (
        <div className="grid grid-cols-4 gap-2.5">
          {productImagesList.slice(0, 8).map((img, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`View product image ${idx + 1}`}
              onClick={() => setActiveImageIdx(idx)}
              className={`aspect-square ${
                isSharpCorner ? 'rounded-none' : 'rounded-xl'
              } overflow-hidden border-2 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                activeImageIdx === idx
                  ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100'
              }`}
            >
              <img
                src={getOptimizedImageUrl(img, renderLocal(product.name), isLowBandwidth, 160, 'fill')}
                alt={`${renderLocal(product.name)} thumbnail ${idx + 1}`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={handleImageFallbackError}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
