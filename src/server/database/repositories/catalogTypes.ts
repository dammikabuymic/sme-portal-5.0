export interface LocalizedString {
  en: string;
  si?: string;
  ta?: string;
}

export interface ProductEntity {
  id: string;
  customId?: string;
  name: LocalizedString | string;
  description?: LocalizedString | string;
  categoryId: string;
  price: number;
  discountPrice?: number;
  images: string[];
  stock: number;
  isFeatured?: boolean;
  rating?: number;
  reviews?: any[];
  sku?: string;
  weight?: number;
  variants?: any[];
  attributes?: any;
  notes?: any;
  additionalInfo?: any;
  badges?: string[];
  tenantId?: string;
  createdAt?: string;
  isSampleSeed?: boolean;
  seedIdentifier?: string;
  seedIndustryId?: string;
  seedBatchId?: string;
  templateVersion?: string;
  isCustomized?: boolean;
}

export interface CategoryEntity {
  id: string;
  customId?: string;
  name: LocalizedString | string;
  description?: LocalizedString | string;
  image?: string;
  icon?: string;
  visualType?: 'icon' | 'image';
  tenantId?: string;
  createdAt?: string;
  isSampleSeed?: boolean;
  seedIdentifier?: string;
  seedIndustryId?: string;
  seedBatchId?: string;
  templateVersion?: string;
  isCustomized?: boolean;
}
