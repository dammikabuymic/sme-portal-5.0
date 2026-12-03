export interface IndustrySeedTemplateRecord {
  id: string;
  group_id: string;
  name: any;
  description: any;
  icon_name?: string;
  default_unit?: string;
  workflow_type?: string;
  pricing_model?: string;
  inventory_model?: string;
  shipping_workflow?: string;
  hero_badge?: any;
  hero_slogan?: any;
  hero_subtext?: any;
  sample_categories: any[];
  sample_products: any[];
  sample_coupons?: any[];
  attributes?: any[];
  content_defaults?: any;
  version: string;
}

export interface IndustrySwitchPreview {
  targetIndustryId: string;
  targetIndustryName: any;
  masterGroup: string;
  templateVersion: string;
  categoriesToInsert: number;
  productsToInsert: number;
  existingMerchantProductsPreserved: number;
  previousSampleProductsToDeactivate: number;
  sampleCategoriesPreview: Array<{ id: string; name: any }>;
  sampleProductsPreview: Array<{ id: string; name: any; price: number; sku: string }>;
  validation: {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  };
}

export interface IndustrySwitchOptions {
  tenantId?: string;
  industryId: string;
  shouldSeedSampleData?: boolean;
  shouldAdaptContent?: boolean;
  adminUser?: string;
  authorizedBySuperAdmin?: boolean;
}

export interface IndustrySwitchResult {
  success: boolean;
  message: string;
  activeIndustryId: string;
  seedBatchId: string;
  counts: {
    categoriesInserted: number;
    categoriesUpdated: number;
    productsInserted: number;
    productsUpdated: number;
    productsDeactivated: number;
    merchantProductsPreserved: number;
  };
  activeIndustryProfile: any;
  config: any;
}

export function parseJsonField(val: any, fallback: any = val) {
  if (typeof val !== 'string') return val ?? fallback;
  try {
    return JSON.parse(val);
  } catch {
    return val;
  }
}
