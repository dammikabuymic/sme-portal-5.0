import React, { useState } from 'react';
import { ProductsTabProps, ProductSubTab, BulkMode } from './types';
import { Product } from '../../../types';
import { getT, getRenderLocal } from '../adminHelpers';
import { useProductBulkImport } from './hooks/useProductBulkImport';
import { useProductImageMedia } from './hooks/useProductImageMedia';
import { useCategoryCrudState } from './hooks/useCategoryCrudState';
import { CatalogService } from '../../../services/catalogService';
import { generateAuditLogId } from '../../../utils/idGenerator';

export function useProductsTabState({
  db,
  onSaveDb,
  activeLanguage,
  triggerStatus,
  externalSearchQuery,
  quickProductIntent,
  initialSubTab
}: ProductsTabProps) {
  const t = getT(activeLanguage);
  const renderLocal = getRenderLocal(activeLanguage);

  const [productSubTab, setProductSubTab] = useState<ProductSubTab>(initialSubTab || 'products');
  const [searchQuery, setSearchQuery] = useState(externalSearchQuery || '');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [productPage, setProductPage] = useState(1);
  const productPageSize = 8;
  const lastExtSearchRef = React.useRef(externalSearchQuery || '');
  const handledQuickKeyRef = React.useRef<number>(0);

  React.useEffect(() => {
    if (externalSearchQuery !== undefined && externalSearchQuery !== lastExtSearchRef.current) {
      lastExtSearchRef.current = externalSearchQuery;
      setSearchQuery(externalSearchQuery);
      setProductPage(1);
    }
  }, [externalSearchQuery]);

  React.useEffect(() => {
    if (initialSubTab) {
      setProductSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  React.useEffect(() => {
    setCategoryFilter('all');
  }, [db?.config?.industry]);

  React.useEffect(() => {
    if (categoryFilter !== 'all' && !db?.categories?.some(c => c.id === categoryFilter)) {
      setCategoryFilter('all');
    }
  }, [db?.categories, categoryFilter]);

  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [productImages, setProductImages] = useState<(string | null)[]>([null, null, null, null]);
  const [productImageIds, setProductImageIds] = useState<(string | null)[]>([null, null, null, null]);
  const [showAllTranslations, setShowAllTranslations] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkInputText, setBulkInputText] = useState('');
  const [bulkMode, setBulkMode] = useState<BulkMode>('csv');

  const categoryState = useCategoryCrudState({
    db,
    onSaveDb,
    triggerStatus,
    renderLocal
  });

  const mediaState = useProductImageMedia({
    db,
    onSaveDb,
    triggerStatus,
    productImages,
    setProductImages,
    productImageIds,
    setProductImageIds,
    setCategoryImage: categoryState.setCategoryImage
  });

  const {
    handleExportCSV,
    handleDownloadTemplate,
    handleProcessBulkUpload
  } = useProductBulkImport({
    db,
    onSaveDb,
    triggerStatus,
    bulkInputText,
    bulkMode,
    setShowBulkModal,
    setBulkInputText
  });

  const startNewProduct = () => {
    const limit = db.config.featureLimits?.products ?? 15;
    if (db.config.limitsActive !== false && db.products.length >= limit) {
      triggerStatus(`Product limit of ${limit} reached (Managed dynamically by Central CMS). Contact Admin to expand or upgrade license in settings!`, 'error');
      return;
    }

    const nextSkuNum = db.products.length + 1;
    setEditingProduct({
      id: '',
      customId: '',
      name: { en: '', si: '', ta: '' },
      description: { en: '', si: '', ta: '' },
      sku: `CO-ORG-${nextSkuNum.toString().padStart(3, '0')}`,
      categoryId: db.categories[0]?.id || '',
      price: 1500,
      stock: 0,
      weight: 0.1,
      isFeatured: false,
      variants: []
    });
    setProductImages(Array(db.config.limitsActive === false ? 10 : 4).fill(null));
  };

  React.useEffect(() => {
    if (quickProductIntent && quickProductIntent.key !== handledQuickKeyRef.current) {
      handledQuickKeyRef.current = quickProductIntent.key;
      setProductSubTab('products');
      startNewProduct();
    }
  }, [quickProductIntent]);

  const deleteProduct = async (productId: string) => {
    const prod = db.products.find(p => p.id === productId);
    if (!prod) return;

    if (window.confirm(`Are you sure you want to permanently delete "${renderLocal(prod.name)}"?`)) {
      try {
        await CatalogService.deleteProduct(productId);
      } catch (e: any) {
        console.warn('[CatalogService] Fallback to local deletion:', e.message);
      }

      const updatedProducts = db.products.filter(p => p.id !== productId);
      const updatedDb = { ...db, products: updatedProducts };
      if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
      updatedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: 'Admin Ceylon',
        action: 'Product Deleted',
        details: `Deleted product "${typeof prod.name === 'string' ? prod.name : prod.name.en}" (${prod.sku}) permanently.`,
        timestamp: new Date().toISOString()
      });
      onSaveDb(updatedDb);
      triggerStatus('Product deleted successfully.', 'success');
    }
  };

  const filteredProducts = db.products.filter(p => {
    const matchesSearch =
      (p.sku || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.customId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      renderLocal(p.name).toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && renderLocal(p.description).toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === 'all' || p.categoryId === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const getLocalVal = (field: any, lang: string) => {
    if (!field) return '';
    if (typeof field === 'string') return lang === 'en' ? field : '';
    return field[lang] || '';
  };

  const updateLocalVal = (fieldKey: 'name' | 'description' | 'attributes' | 'notes' | 'additionalInfo', lang: string, val: string) => {
    if (!editingProduct) return;
    const current = editingProduct[fieldKey];
    const currentObj = typeof current === 'string' ? { en: current, si: '', ta: '' } : { en: current?.en || '', si: current?.si || '', ta: current?.ta || '' };
    setEditingProduct({
      ...editingProduct,
      [fieldKey]: { ...currentObj, [lang]: val }
    });
  };

  return {
    t,
    renderLocal,
    productSubTab,
    setProductSubTab,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    productPage,
    setProductPage,
    productPageSize,
    editingProduct,
    setEditingProduct,
    viewingProduct,
    setViewingProduct,
    productImages,
    setProductImages,
    productImageIds,
    setProductImageIds,
    showAllTranslations,
    setShowAllTranslations,
    isTranslating,
    setIsTranslating,
    ...mediaState,
    showBulkModal,
    setShowBulkModal,
    bulkInputText,
    setBulkInputText,
    bulkMode,
    setBulkMode,
    ...categoryState,
    handleExportCSV,
    handleDownloadTemplate,
    handleProcessBulkUpload,
    startNewProduct,
    deleteProduct,
    filteredProducts,
    getLocalVal,
    updateLocalVal
  };
}
