import React from 'react';
import { Product, ProductVariant } from '../../types';
import { usePublicTranslation } from '../../utils/translations';

interface ProductDetailSpecsProps {
  product: Product;
  selectedVariant: ProductVariant | null;
  profileName?: any;
  renderLocal: (str: any) => string;
}

export const ProductDetailSpecs: React.FC<ProductDetailSpecsProps> = ({
  product,
  selectedVariant,
  profileName,
  renderLocal
}) => {
  const { t } = usePublicTranslation(undefined, renderLocal);
  const hasSpecs = Boolean(
    (selectedVariant && (selectedVariant.specifications || selectedVariant.attributes)) || product.attributes
  );
  if (!hasSpecs) return null;

  return (
    <div className="p-4 bg-slate-50/90 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {selectedVariant
            ? t('specifications_with_prefix', { name: selectedVariant.name })
            : profileName
            ? t('specifications_with_prefix', { name: renderLocal(profileName) })
            : t('product_specifications')}
        </span>
      </div>

      {selectedVariant?.specifications && Object.keys(selectedVariant.specifications).length > 0 && (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
          {Object.entries(selectedVariant.specifications).map(([key, val]) => (
            <div key={key} className="flex items-baseline justify-between gap-2 py-1 border-b border-slate-200/60 dark:border-slate-700/60">
              <dt className="text-slate-500 dark:text-slate-400 font-medium">{key}</dt>
              <dd className="text-slate-900 dark:text-slate-100 font-semibold text-right">{val}</dd>
            </div>
          ))}
        </dl>
      )}

      {selectedVariant?.attributes && Object.keys(selectedVariant.attributes).length > 0 && (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
          {Object.entries(selectedVariant.attributes).map(([key, val]) => (
            <div key={key} className="flex items-baseline justify-between gap-2 py-1 border-b border-slate-200/60 dark:border-slate-700/60">
              <dt className="text-slate-500 dark:text-slate-400 font-medium">{key}</dt>
              <dd className="text-slate-900 dark:text-slate-100 font-semibold text-right">{val}</dd>
            </div>
          ))}
        </dl>
      )}

      {product.attributes && (!selectedVariant || (!selectedVariant.specifications && !selectedVariant.attributes)) && (
        <div className="text-xs text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
          {typeof product.attributes === 'string' && product.attributes.includes('|')
            ? product.attributes.split('|').map((item) => item.trim()).filter(Boolean).join(' · ')
            : renderLocal(product.attributes)}
        </div>
      )}
    </div>
  );
};
