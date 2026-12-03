import React, { useState, useMemo } from 'react';
import { X, Layers, Sparkles, CheckCircle2, Zap } from 'lucide-react';
import { Product, ProductVariant, StoreDatabase } from '../../../../types';
import { getIndustryProfile } from '../../../../data/industry-profiles/storefrontProfiles';
import { VariantDimensionSelector, AttributeDimension } from './matrix/VariantDimensionSelector';
import { VariantPricingConfig } from './matrix/VariantPricingConfig';
import { VariantMatrixTablePreview } from './matrix/VariantMatrixTablePreview';
import { generateAttributeId, generateVariantId } from '../../../../utils/idGenerator';

interface VariantMatrixModalProps {
  db: StoreDatabase;
  editingProduct: Partial<Product>;
  onClose: () => void;
  onApplyVariants: (variants: ProductVariant[], variantAttributes: { name: string; options: string[] }[]) => void;
  onRequestUpgrade: () => void;
  maxVariantsLimit: number;
}

export const VariantMatrixModal: React.FC<VariantMatrixModalProps> = ({
  db,
  editingProduct,
  onClose,
  onApplyVariants,
  onRequestUpgrade,
  maxVariantsLimit
}) => {
  const profile = getIndustryProfile(db.config?.industry);

  // Derive Industry-specific Attribute Dimensions
  const initialDimensions: AttributeDimension[] = useMemo(() => {
    const dims: AttributeDimension[] = [];
    if (profile?.attributes && Array.isArray(profile.attributes)) {
      for (const attr of profile.attributes) {
        if (attr.options && attr.options.length > 0) {
          const name = typeof attr.label === 'object' ? (attr.label.en || Object.values(attr.label)[0]) : String(attr.label);
          dims.push({
            id: attr.key,
            name,
            options: [...attr.options]
          });
        }
      }
    }
    if (dims.length > 0) {
      return dims.slice(0, 3);
    }
    return [
      {
        id: 'weight',
        name: `Size / Unit (${profile?.defaultUnit || 'Weight'})`,
        options: ['100g', '250g', '500g', '1kg']
      },
      {
        id: 'flavor',
        name: 'Flavor / Type',
        options: ['Standard', 'Special', 'Premium']
      }
    ];
  }, [db.config?.industry]);

  const [attributes, setAttributes] = useState<AttributeDimension[]>(initialDimensions);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    for (const dim of initialDimensions) {
      init[dim.id] = dim.options.slice(0, 2);
    }
    return init;
  });

  const [skuPattern, setSkuPattern] = useState('{BASE}-{ATTR1}-{ATTR2}');
  const [defaultListPrice, setDefaultListPrice] = useState<number>(editingProduct.price ? Math.round(editingProduct.price * 1.2) : 1500);
  const [defaultSalePrice, setDefaultSalePrice] = useState<number>(editingProduct.price || 1250);
  const [defaultStock, setDefaultStock] = useState<number>(editingProduct.stock || 20);

  // Toggle option selection
  const toggleOption = (dimId: string, option: string) => {
    setSelectedOptions(prev => {
      const current = prev[dimId] || [];
      if (current.includes(option)) {
        return { ...prev, [dimId]: current.filter(o => o !== option) };
      } else {
        return { ...prev, [dimId]: [...current, option] };
      }
    });
  };

  // Add new option to dimension
  const addOptionToDimension = (dimId: string, optionInput: string) => {
    const trimmed = optionInput.trim();
    if (!trimmed) return;
    setAttributes(prev => prev.map(dim => {
      if (dim.id === dimId && !dim.options.includes(trimmed)) {
        return { ...dim, options: [...dim.options, trimmed] };
      }
      return dim;
    }));
    setSelectedOptions(prev => ({
      ...prev,
      [dimId]: [...(prev[dimId] || []), trimmed]
    }));
  };

  // Add custom attribute dimension
  const handleAddAttributeDimension = (name: string) => {
    const newId = generateAttributeId();
    setAttributes(prev => [...prev, { id: newId, name, options: ['Standard'] }]);
    setSelectedOptions(prev => ({ ...prev, [newId]: ['Standard'] }));
  };

  // Compute Cartesian product matrix
  const generatedMatrixVariants = useMemo(() => {
    const activeDims = attributes.filter(dim => (selectedOptions[dim.id] || []).length > 0);
    if (activeDims.length === 0) return [];

    const baseSku = (editingProduct.sku || 'SKU').toUpperCase().replace(/[^A-Z0-9-]/g, '');

    const cartesian = (arrs: string[][]): string[][] => {
      return arrs.reduce<string[][]>((acc, curr) => {
        const res: string[][] = [];
        acc.forEach(a => {
          curr.forEach(c => {
            res.push([...a, c]);
          });
        });
        return res;
      }, [[]]);
    };

    const dimOptionArrays = activeDims.map(dim => selectedOptions[dim.id]);
    const rawCombinations = cartesian(dimOptionArrays);

    return rawCombinations.map((combo, idx) => {
      const attrMap: Record<string, string> = {};
      activeDims.forEach((dim, i) => {
        attrMap[dim.name] = combo[i];
      });

      const name = combo.join(' / ');
      
      let formattedSku = skuPattern
        .replace('{BASE}', baseSku)
        .replace('{NAME}', (editingProduct.name ? (typeof editingProduct.name === 'string' ? editingProduct.name : editingProduct.name.en || 'PROD') : 'PROD').substring(0, 4).toUpperCase())
        .replace('{ATTR1}', (combo[0] || 'V1').toUpperCase().replace(/[^A-Z0-9]/g, ''))
        .replace('{ATTR2}', (combo[1] || 'V2').toUpperCase().replace(/[^A-Z0-9]/g, ''))
        .replace('{ATTR3}', (combo[2] || 'V3').toUpperCase().replace(/[^A-Z0-9]/g, ''));

      if (!skuPattern.includes('{ATTR1}')) {
        formattedSku = `${baseSku}-V${idx + 1}`;
      }

      const variant: ProductVariant = {
        id: generateVariantId(),
        sku: formattedSku,
        name: name,
        originalPrice: defaultListPrice,
        price: defaultSalePrice,
        stock: defaultStock,
        attributes: attrMap,
        status: 'active'
      };

      return variant;
    });
  }, [attributes, selectedOptions, skuPattern, defaultListPrice, defaultSalePrice, defaultStock, editingProduct]);

  // Handle Save Matrix
  const handleSaveMatrix = () => {
    const activeDims = attributes
      .filter(dim => (selectedOptions[dim.id] || []).length > 0)
      .map(dim => ({
        name: dim.name,
        options: selectedOptions[dim.id]
      }));

    const finalVariants = generatedMatrixVariants.slice(0, maxVariantsLimit);
    onApplyVariants(finalVariants, activeDims);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 font-sans text-left">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 animate-scale-up flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-6 bg-slate-950 text-white flex items-start justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="min-w-0">
            <span className="bg-emerald-500 text-slate-950 font-black text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1 mb-1">
              <Sparkles className="w-3 h-3 fill-slate-950 shrink-0" /> Combinatorial Matrix Engine
            </span>
            <h3 className="text-base sm:text-lg font-black text-white">Automated Variant Matrix Generator</h3>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-relaxed">
              Select attribute dimensions to automatically compute all sub-SKUs, list prices, and discounted prices.
            </p>
          </div>
          <button
            onClick={onClose}
            className="bg-white/10 hover:bg-white/20 text-white rounded-full p-2 transition cursor-pointer border-0 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 flex-grow overflow-y-auto">
          {/* Capacity Banner */}
          <div className="bg-slate-50 border border-slate-200 p-3.5 sm:p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl font-bold shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-extrabold text-slate-900">
                  Current Variant Capacity: <span className="text-emerald-700">{maxVariantsLimit} Variants Max</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  {maxVariantsLimit <= 2
                    ? 'Running SME Free Version (Max 2 variants per parent product).'
                    : `Upgraded Workspace Tier (Max ${maxVariantsLimit} variants allowed).`}
                </p>
              </div>
            </div>

            {maxVariantsLimit <= 2 && (
              <button
                type="button"
                onClick={onRequestUpgrade}
                className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs px-4 py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs border-0 shrink-0"
              >
                <Zap className="w-4 h-4 fill-slate-950 shrink-0" />
                <span>Upgrade to 20 Variants</span>
              </button>
            )}
          </div>

          {/* Section 1: Attribute Dimensions */}
          <VariantDimensionSelector
            attributes={attributes}
            selectedOptions={selectedOptions}
            onToggleOption={toggleOption}
            onAddOptionToDimension={addOptionToDimension}
            onAddAttributeDimension={handleAddAttributeDimension}
          />

          {/* Section 2: SKU Pattern & Default Prices */}
          <VariantPricingConfig
            skuPattern={skuPattern}
            setSkuPattern={setSkuPattern}
            defaultListPrice={defaultListPrice}
            setDefaultListPrice={setDefaultListPrice}
            defaultSalePrice={defaultSalePrice}
            setDefaultSalePrice={setDefaultSalePrice}
            defaultStock={defaultStock}
            setDefaultStock={setDefaultStock}
          />

          {/* Section 3: Generated Combinatorial Matrix Preview */}
          <VariantMatrixTablePreview
            generatedMatrixVariants={generatedMatrixVariants}
            maxVariantsLimit={maxVariantsLimit}
            onRequestUpgrade={onRequestUpgrade}
          />
        </div>

        {/* Footer Actions */}
        <div className="p-3.5 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 shrink-0 text-center sm:text-left">
          <p className="text-[11px] sm:text-xs text-slate-500 font-sans">
            Ready to generate <strong className="text-slate-900 font-bold">{Math.min(generatedMatrixVariants.length, maxVariantsLimit)} sub-SKUs</strong> onto product.
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 sm:px-4 py-2 sm:py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveMatrix}
              disabled={generatedMatrixVariants.length === 0}
              className="px-4 sm:px-5 py-2 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer border-0 disabled:opacity-40"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Apply Combinatorial Matrix ({Math.min(generatedMatrixVariants.length, maxVariantsLimit)} SKUs)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
