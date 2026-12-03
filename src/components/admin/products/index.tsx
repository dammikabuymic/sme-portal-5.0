import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { ProductsTabProps } from './types';
import { useProductsTabState } from './useProductsTabState';
import { ProductTable } from './components/ProductTable';
import { ProductEditModal } from './components/ProductEditModal';
import { ProductViewModal } from './components/ProductViewModal';
import { CategoryList } from './components/CategoryList';
import { BulkImportModal } from './components/BulkImportModal';
import { ProductImageCropResizeModal } from './components/editModal/ProductImageCropResizeModal';

export function ProductsTab(props: ProductsTabProps) {
  const state = useProductsTabState(props);

  return (
    <div className="space-y-6">
      {/* Top sub-tabs header */}
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-xs border border-slate-200/85 p-3.5 sm:p-6 space-y-3 sm:space-y-4 text-center md:text-left font-sans">
        <div className="flex flex-col md:flex-row justify-between items-center gap-3 sm:gap-4">
          <div className="w-full">
            <h3 className="text-sm sm:text-base font-bold text-slate-950 flex items-center justify-center md:justify-start gap-2">
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-700 shrink-0" />
              <span>{state.t('product_category_hub_title')}</span>
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              {state.t('product_category_hub_desc')}
            </p>
          </div>
        </div>

        {/* Sub-tab Switcher */}
        <div className="flex flex-wrap justify-center md:justify-start gap-1.5 bg-slate-100 p-1 rounded-xl w-full max-w-full">
          <button
            type="button"
            onClick={() => { state.setProductSubTab('products'); state.setEditingProduct(null); state.setEditingCategory(null); }}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-lg transition cursor-pointer ${state.productSubTab === 'products' ? 'bg-white text-emerald-900 shadow-3xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {state.t('product_catalog_subtab')}
          </button>
          <button
            type="button"
            onClick={() => { state.setProductSubTab('categories'); state.setEditingProduct(null); state.setEditingCategory(null); }}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-lg transition cursor-pointer ${state.productSubTab === 'categories' ? 'bg-white text-emerald-900 shadow-3xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {state.t('categories_classification_subtab')}
          </button>
        </div>
      </div>

      {/* PRODUCTS SUBTAB */}
      {state.productSubTab === 'products' && (
        <div className="space-y-6">
          {!state.editingProduct ? (
            <ProductTable
              db={props.db}
              t={state.t}
              renderLocal={state.renderLocal}
              searchQuery={state.searchQuery}
              setSearchQuery={state.setSearchQuery}
              categoryFilter={state.categoryFilter}
              setCategoryFilter={state.setCategoryFilter}
              productPage={state.productPage}
              setProductPage={state.setProductPage}
              productPageSize={state.productPageSize}
              filteredProducts={state.filteredProducts}
              handleExportCSV={state.handleExportCSV}
              setShowBulkModal={state.setShowBulkModal}
              startNewProduct={state.startNewProduct}
              setViewingProduct={state.setViewingProduct}
              setEditingProduct={state.setEditingProduct}
              setProductImages={state.setProductImages}
              deleteProduct={state.deleteProduct}
            />
          ) : (
            <ProductEditModal
              db={props.db}
              t={state.t}
              renderLocal={state.renderLocal}
              activeLanguage={props.activeLanguage}
              editingProduct={state.editingProduct}
              setEditingProduct={state.setEditingProduct}
              showAllTranslations={state.showAllTranslations}
              setShowAllTranslations={state.setShowAllTranslations}
              isTranslating={state.isTranslating}
              setIsTranslating={state.setIsTranslating}
              productImages={state.productImages}
              setProductImages={state.setProductImages}
              productImageIds={state.productImageIds}
              setProductImageIds={state.setProductImageIds}
              isUploading={state.isUploading}
              isAdminCameraEnabled={state.isAdminCameraEnabled}
              onToggleAdminCamera={state.toggleAdminCamera}
              isCameraActive={state.isCameraActive}
              isCameraStreamActive={state.isCameraStreamActive}
              activeCameraIndex={state.activeCameraIndex}
              videoRef={state.videoRef}
              canvasRef={state.canvasRef}
              fileInputRefs={state.fileInputRefs}
              startCamera={state.startCamera}
              activateCameraStream={state.activateCameraStream}
              stopCamera={state.stopCamera}
              capturePhoto={state.capturePhoto}
              handleImageFileChange={state.handleImageFileChange}
              openCropForExistingSlot={state.openCropForExistingSlot}
              removeProductImageSlot={state.removeProductImageSlot}
              triggerStatus={props.triggerStatus}
              getLocalVal={state.getLocalVal}
              updateLocalVal={state.updateLocalVal}
              onSaveDb={props.onSaveDb}
            />
          )}
        </div>
      )}

      {/* CATEGORIES SUBTAB */}
      {state.productSubTab === 'categories' && (
        <CategoryList
          db={props.db}
          t={state.t}
          renderLocal={state.renderLocal}
          editingCategory={state.editingCategory}
          setEditingCategory={state.setEditingCategory}
          categoryImage={state.categoryImage}
          categoryFileInputRef={state.categoryFileInputRef}
          startNewCategory={state.startNewCategory}
          startEditCategory={state.startEditCategory}
          deleteCategory={state.deleteCategory}
          saveCategoryForm={state.saveCategoryForm}
          handleImageFileChange={state.handleImageFileChange}
          openCropForExistingSlot={state.openCropForExistingSlot}
          isTranslating={state.isTranslating}
          setIsTranslating={state.setIsTranslating}
          triggerStatus={props.triggerStatus}
          setCategoryImage={state.setCategoryImage}
        />
      )}

      {/* BULK MODAL */}
      <BulkImportModal
        showBulkModal={state.showBulkModal}
        setShowBulkModal={state.setShowBulkModal}
        bulkMode={state.bulkMode}
        setBulkMode={state.setBulkMode}
        bulkInputText={state.bulkInputText}
        setBulkInputText={state.setBulkInputText}
        handleDownloadTemplate={state.handleDownloadTemplate}
        handleProcessBulkUpload={state.handleProcessBulkUpload}
      />

      {/* READ-ONLY VIEW MODAL */}
      {state.viewingProduct && (
        <ProductViewModal
          viewingProduct={state.viewingProduct}
          setViewingProduct={state.setViewingProduct}
          renderLocal={state.renderLocal}
        />
      )}

      {/* IMAGE CROP & TEMPLATE RESIZE STUDIO */}
      {state.pendingCropSession && (
        <ProductImageCropResizeModal
          isOpen={true}
          imageSrc={state.pendingCropSession.src}
          activeLayout={props.db.config?.layoutTemplate || props.db.config?.activeThemeLayout}
          mode={state.pendingCropSession.mode}
          slotLabel={state.pendingCropSession.slotLabel}
          onCancel={state.cancelCropSession}
          onConfirm={state.confirmCroppedUpload}
        />
      )}
    </div>
  );
}
