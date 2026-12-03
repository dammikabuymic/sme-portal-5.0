import { StoreDatabase, Product, Category, LocalizedString } from '../../../types';

export interface ProductsTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  externalSearchQuery?: string;
  quickProductIntent?: { key: number; product: Partial<Product> } | null;
  initialSubTab?: ProductSubTab;
}

export type ProductSubTab = 'products' | 'categories';
export type BulkMode = 'csv' | 'json';

export interface ProductFormState {
  editingProduct: Partial<Product> | null;
  viewingProduct: Product | null;
  productImages: (string | null)[];
  productImageIds: (string | null)[];
  showAllTranslations: boolean;
  isTranslating: boolean;
  isUploading: number | null;
}

export interface CategoryFormState {
  editingCategory: Partial<Category> | null;
  categoryImage: string;
}

export interface BulkUploadState {
  showBulkModal: boolean;
  bulkInputText: string;
  bulkMode: BulkMode;
}
