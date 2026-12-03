import React from 'react';
import { Save } from 'lucide-react';
import { Product, StoreDatabase, LocalizedString } from '../../../../types';
import { ProductVariantsManager } from './editModal/ProductVariantsManager';
import { CatalogService } from '../../../../services/catalogService';
import { ProductImagesUploader } from './editModal/ProductImagesUploader';
import { ProductLocalizedFields } from './editModal/ProductLocalizedFields';
import { ProductBasicHeaderFields, ProductPriceStockFields } from './editModal/ProductBasicInfoFields';
import { generateProductId, generateRawUuid, normalizeCustomId, isDuplicateCustomId } from '../../../../utils/idGenerator';

interface ProductEditModalProps {
  db: StoreDatabase;
  t: (key: string) => string;
  renderLocal: (val: any) => string;
  activeLanguage: 'en' | 'si' | 'ta';
  editingProduct: Partial<Product>;
  setEditingProduct: React.Dispatch<React.SetStateAction<Partial<Product> | null>>;
  showAllTranslations: boolean;
  setShowAllTranslations: (val: boolean) => void;
  isTranslating: boolean;
  setIsTranslating: (val: boolean) => void;
  productImages: (string | null)[];
  setProductImages: React.Dispatch<React.SetStateAction<(string | null)[]>>;
  productImageIds: (string | null)[];
  setProductImageIds: React.Dispatch<React.SetStateAction<(string | null)[]>>;
  isUploading: number | null;
  isAdminCameraEnabled?: boolean;
  onToggleAdminCamera?: (enabled: boolean) => void;
  isCameraActive: boolean;
  isCameraStreamActive: boolean;
  activeCameraIndex: number | null;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  fileInputRefs: React.RefObject<HTMLInputElement | null>[];
  startCamera: (idx: number) => void;
  activateCameraStream: () => void;
  stopCamera: () => void;
  capturePhoto: () => void;
  handleImageFileChange: (e: React.ChangeEvent<HTMLInputElement>, idx: number, folder: 'web-1-sample-product' | 'web-1-sample-content') => void;
  openCropForExistingSlot?: (src: string, idx: number, folder: 'web-1-sample-product' | 'web-1-sample-content') => void;
  removeProductImageSlot: (idx: number) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  getLocalVal: (field: any, lang: string) => string;
  updateLocalVal: (fieldKey: 'name' | 'description' | 'attributes' | 'notes' | 'additionalInfo', lang: string, val: string) => void;
  onSaveDb: (newDb: StoreDatabase) => void;
}

export function ProductEditModal({
  db,
  t,
  renderLocal,
  activeLanguage,
  editingProduct,
  setEditingProduct,
  showAllTranslations,
  setShowAllTranslations,
  isTranslating,
  setIsTranslating,
  productImages,
  setProductImages,
  productImageIds,
  setProductImageIds,
  isUploading,
  isAdminCameraEnabled,
  onToggleAdminCamera,
  isCameraActive,
  isCameraStreamActive,
  activeCameraIndex,
  videoRef,
  canvasRef,
  fileInputRefs,
  startCamera,
  activateCameraStream,
  stopCamera,
  capturePhoto,
  handleImageFileChange,
  openCropForExistingSlot,
  removeProductImageSlot,
  triggerStatus,
  getLocalVal,
  updateLocalVal,
  onSaveDb
}: ProductEditModalProps) {
  const handleSave = async () => {
    const sourceName = getLocalVal(editingProduct.name, 'en') || getLocalVal(editingProduct.name, activeLanguage);
    if (!sourceName) {
      triggerStatus('Product Name (English or Active) is required!', 'error');
      return;
    }

    const normalizedCustomId = normalizeCustomId(editingProduct.customId);
    const tenantId = editingProduct.tenantId || 'default-tenant';
    if (normalizedCustomId && isDuplicateCustomId(db.products, normalizedCustomId, editingProduct.id, tenantId)) {
      triggerStatus(`Duplicate Custom Business ID! "${normalizedCustomId}" is already assigned to another product.`, 'error');
      return;
    }

    const testSku = editingProduct.sku || '';
    if (testSku) {
      const isDuplicate = db.products.some(p => p.sku === testSku && p.id !== editingProduct.id);
      if (isDuplicate) {
        triggerStatus(`Duplicate Main SKU error! The SKU "${testSku}" is already assigned to another product.`, 'error');
        return;
      }
    }

    if (editingProduct.variants && editingProduct.variants.length > 0) {
      const skus = new Set<string>();
      for (const v of editingProduct.variants) {
        if (!v.sku || !v.name) {
          triggerStatus('Please fill Name and SKU for all variants!', 'error');
          return;
        }
        if (v.sku === testSku) {
          triggerStatus(`Variant SKU error! Variant "${v.sku}" cannot use the identical Main Product SKU.`, 'error');
          return;
        }
        if (skus.has(v.sku)) {
          triggerStatus(`Duplicate Variant SKU error! "${v.sku}" is duplicated.`, 'error');
          return;
        }
        skus.add(v.sku);

        const existsElsewhere = db.products.some(p => {
          if (p.id === editingProduct.id) return false;
          if (p.sku === v.sku) return true;
          if (p.variants && p.variants.some(pv => pv.sku === v.sku)) return true;
          return false;
        });
        if (existsElsewhere) {
          triggerStatus(`Duplicate SKU error! Variant SKU "${v.sku}" is already assigned to another product or variant.`, 'error');
          return;
        }
      }
    }

    let nameObj = typeof editingProduct.name === 'object' ? { ...editingProduct.name } : { en: editingProduct.name || '', si: '', ta: '' };
    let descObj = typeof editingProduct.description === 'object' ? { ...editingProduct.description } : { en: editingProduct.description || '', si: '', ta: '' };

    if (!nameObj.si || !nameObj.ta) {
      triggerStatus('Auto-translating fields to other languages...', 'success');
      try {
        const resSi = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceName, targetLang: 'si' }) });
        const dSi = await resSi.json();
        const resTa = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceName, targetLang: 'ta' }) });
        const dTa = await resTa.json();
        if (dSi.translation) nameObj.si = dSi.translation;
        if (dTa.translation) nameObj.ta = dTa.translation;
      } catch(e) {}
    }

    const sourceDesc = getLocalVal(editingProduct.description, 'en') || getLocalVal(editingProduct.description, activeLanguage);
    if (sourceDesc && (!descObj.si || !descObj.ta)) {
      try {
        const resSi = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceDesc, targetLang: 'si' }) });
        const dSi = await resSi.json();
        const resTa = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sourceDesc, targetLang: 'ta' }) });
        const dTa = await resTa.json();
        if (dSi.translation) descObj.si = dSi.translation;
        if (dTa.translation) descObj.ta = dTa.translation;
      } catch(e) {}
    }

    const filteredImages = productImages.filter((img): img is string => img !== null);
    const systemId = editingProduct.id || generateProductId();
    const finalProduct: Product = {
      id: systemId,
      customId: normalizedCustomId,
      name: nameObj as LocalizedString,
      description: descObj as LocalizedString,
      categoryId: (editingProduct.categoryId && db.categories.some(c => c.id === editingProduct.categoryId)) 
        ? editingProduct.categoryId 
        : (db.categories[0]?.id || `CAT-${generateRawUuid().split('-')[0].toUpperCase()}`),
      price: Number(editingProduct.price) || 0,
      discountPrice: editingProduct.discountPrice ? Number(editingProduct.discountPrice) : undefined,
      stock: Number(editingProduct.stock) || 0,
      isFeatured: editingProduct.isFeatured || false,
      rating: editingProduct.rating || 4.5,
      images: filteredImages,
      sku: editingProduct.sku || `CO-PROD-${systemId.slice(-6).toUpperCase()}`,
      weight: Number(editingProduct.weight) || 0.1,
      reviews: editingProduct.reviews || [],
      variants: editingProduct.variants || [],
      attributes: editingProduct.attributes,
      notes: editingProduct.notes,
      additionalInfo: editingProduct.additionalInfo,
      badges: editingProduct.badges,
      isCustomized: true,
      isSampleSeed: false,
      tenantId
    };

    let savedProduct = finalProduct;
    try {
      const apiSaved = await CatalogService.saveProduct(finalProduct, Boolean(editingProduct.id));
      if (apiSaved && apiSaved.id) {
        savedProduct = { ...finalProduct, ...apiSaved };
      }
    } catch (apiErr: any) {
      const msg = String(apiErr?.message || '');
      if (
        msg.includes('DUPLICATE_CUSTOM_ID') ||
        msg.includes('409') ||
        msg.includes('already assigned') ||
        msg.includes('SKU_LIMIT_EXCEEDED')
      ) {
        triggerStatus(msg, 'error');
        return;
      }
      console.warn('[CatalogService] Fallback to local store save:', msg);
    }

    let updatedProducts = [...db.products];
    if (editingProduct.id) {
      updatedProducts = updatedProducts.map(p => p.id === editingProduct.id ? savedProduct : p);
    } else {
      updatedProducts.push(savedProduct);
    }

    onSaveDb({
      ...db,
      products: updatedProducts
    });

    setEditingProduct(null);
    setProductImages([null, null, null, null]);
    triggerStatus('Product details saved successfully with automated translations.', 'success');
  };

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 overflow-hidden animate-fade-in font-sans">
      <div className="p-3.5 sm:p-5 border-b border-slate-100 flex justify-between items-center gap-3 bg-slate-50/80">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            {editingProduct.id ? t('edit_product') : t('add_new_ceylon')}
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-500">{t('descriptors_desc')}</p>
        </div>
        <button 
          onClick={() => setEditingProduct(null)}
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer font-sans bg-transparent border-0 shrink-0"
        >
          {t('cancel')}
        </button>
      </div>

      <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6">
        <ProductBasicHeaderFields
          db={db}
          t={t}
          renderLocal={renderLocal}
          editingProduct={editingProduct}
          setEditingProduct={setEditingProduct}
        />

        <ProductLocalizedFields
          activeLanguage={activeLanguage}
          editingProduct={editingProduct}
          setEditingProduct={setEditingProduct}
          showAllTranslations={showAllTranslations}
          setShowAllTranslations={setShowAllTranslations}
          isTranslating={isTranslating}
          setIsTranslating={setIsTranslating}
          getLocalVal={getLocalVal}
          updateLocalVal={updateLocalVal}
          triggerStatus={triggerStatus}
          db={db}
        />

        <ProductPriceStockFields
          db={db}
          t={t}
          renderLocal={renderLocal}
          editingProduct={editingProduct}
          setEditingProduct={setEditingProduct}
        />

        <ProductVariantsManager
          db={db}
          editingProduct={editingProduct}
          setEditingProduct={setEditingProduct}
          triggerStatus={triggerStatus}
          onSaveDb={onSaveDb}
          t={t}
        />

        <ProductImagesUploader
          t={t}
          activeLayout={db.config?.layoutTemplate || db.config?.activeThemeLayout}
          productImages={productImages}
          isUploading={isUploading}
          isAdminCameraEnabled={isAdminCameraEnabled}
          onToggleAdminCamera={onToggleAdminCamera}
          isCameraActive={isCameraActive}
          isCameraStreamActive={isCameraStreamActive}
          activeCameraIndex={activeCameraIndex}
          videoRef={videoRef}
          canvasRef={canvasRef}
          fileInputRefs={fileInputRefs}
          startCamera={startCamera}
          activateCameraStream={activateCameraStream}
          stopCamera={stopCamera}
          capturePhoto={capturePhoto}
          handleImageFileChange={handleImageFileChange}
          openCropForExistingSlot={openCropForExistingSlot}
          removeProductImageSlot={removeProductImageSlot}
        />

        <div className="flex items-center gap-2.5 pt-2 text-left">
          <input 
            type="checkbox" 
            id="featured-check"
            checked={editingProduct.isFeatured || false}
            onChange={(e) => setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })}
            className="w-4.5 h-4.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
          />
          <label htmlFor="featured-check" className="text-xs font-bold text-slate-600 uppercase cursor-pointer select-none font-sans">{t('feature_homepage_label')}</label>
        </div>
      </div>

      <div className="p-3.5 sm:p-5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-center sm:justify-end gap-2.5 sm:gap-3">
        <button 
          onClick={() => setEditingProduct(null)}
          className="px-4 py-2 border border-slate-200 text-slate-600 text-xs sm:text-sm font-medium rounded-xl hover:bg-slate-100 transition cursor-pointer font-sans"
        >
          {t('cancel')}
        </button>
        <button 
          onClick={handleSave}
          className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 sm:px-5 py-2 text-xs font-bold rounded-xl font-medium transition flex items-center gap-1.5 cursor-pointer font-sans border-0"
        >
          <Save className="w-4 h-4 shrink-0" /> {t('save_translate_product') || 'Save & Translate Product'}
        </button>
      </div>
    </div>
  );
}
