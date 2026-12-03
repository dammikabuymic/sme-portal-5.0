import { LocalizedString, Review } from './common.types';

export interface VariantCategoryConfig {
  id: string;
  name: string;
  industry?: string;
  industries?: string[];
  enabled: boolean;
  options: string[];
  isCustom?: boolean;
}

export interface ProductVariant {
  id?: string;
  sku: string;
  name: string;
  price?: number;          // Discounted sale price
  originalPrice?: number;  // List price / MSRP regular price
  stock: number;
  attributes?: Record<string, string>; // e.g. { "Size": "250g", "Flavor": "Organic Honey" }
  specifications?: Record<string, string>; // e.g. { "Case Pack": "24 x 100g", "MOQ": "5 Cases", "Grade": "Organic Ceylon OP1" }
  image?: string;
  status?: 'active' | 'inactive';
  parentId?: string;
}

export interface Product {
  id: string;
  customId?: string;
  name: LocalizedString | string;
  description: LocalizedString | string;
  categoryId: string;
  price: number;
  discountPrice?: number;
  images: string[];
  stock: number;
  isFeatured: boolean;
  rating: number;
  reviews?: Review[];
  sku?: string;
  weight?: number;
  isVariableProduct?: boolean;
  variantAttributes?: { name: string; options: string[] }[];
  variants?: ProductVariant[];
  attributes?: LocalizedString | Record<string, any> | string;
  notes?: LocalizedString | Record<string, any> | string;
  additionalInfo?: LocalizedString | Record<string, any> | string;
  badges?: string | string[];
  status?: 'active' | 'inactive';
  isSampleSeed?: boolean;
  seedIdentifier?: string;
  seedIndustryId?: string;
  seedBatchId?: string;
  templateVersion?: string;
  isCustomized?: boolean;
  tenantId?: string;
}

export interface Category {
  id: string;
  customId?: string;
  name: LocalizedString | string;
  description: LocalizedString | string;
  image: string;
  icon?: string;
  visualType?: 'icon' | 'image';
  isSampleSeed?: boolean;
  seedIdentifier?: string;
  seedIndustryId?: string;
  seedBatchId?: string;
  templateVersion?: string;
  isCustomized?: boolean;
  tenantId?: string;
}
