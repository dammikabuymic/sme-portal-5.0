import { StoreDatabase, VariantCategoryConfig } from '../../../../types';
import { getIndustryProfile } from '../../../../data/industry-profiles/index';

export interface VariantsSubTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  setConfigSubTab: (tab: any) => void;
  editingVariantCategory: VariantCategoryConfig | null;
  setEditingVariantCategory: (cat: VariantCategoryConfig | null) => void;
  editVariantOptionsText: string;
  setEditVariantOptionsText: (text: string) => void;
  showAddVariantModal: boolean;
  setShowAddVariantModal: (show: boolean) => void;
  newVariantName: string;
  setNewVariantName: (val: string) => void;
  newVariantIndustry: string;
  setNewVariantIndustry: (val: string) => void;
  newVariantIndustries: string[];
  setNewVariantIndustries: (vals: string[]) => void;
  newVariantOptionsText: string;
  setNewVariantOptionsText: (val: string) => void;
  showOtherVariants: boolean;
  setShowOtherVariants: (show: boolean) => void;
}

export const MULTI_INDUSTRY_OPTIONS = [
  { id: 'all', label: 'All SME Industries' },
  { id: 'spices_condiments', label: 'Spices, Herbs & Condiments' },
  { id: 'food_beverage', label: 'Food, Tea & Beverages' },
  { id: 'fashion_apparel', label: 'Fashion, Apparel & Footwear' },
  { id: 'health_beauty', label: 'Health, Beauty & Wellness' },
  { id: 'hardware_industry', label: 'Hardware, Electronics & Home' },
];

export const resolveVariantBucket = (industryId?: string): string => {
  if (!industryId || industryId === 'all') return 'all';
  if (industryId === 'agri_organic' || industryId === 'spices_condiments') return 'spices_condiments';
  const profile = getIndustryProfile(industryId);
  const group = profile?.group;
  const canonicalId = profile?.id || industryId;
  if (canonicalId === 'spices_condiments') return 'spices_condiments';
  if (group === 'FOOD & AGRICULTURE') return 'food_beverage';
  if (group === 'FASHION & ARTISAN') return 'fashion_apparel';
  if (group === 'CONSUMER PRODUCTS') {
    if (canonicalId === 'beauty_cosmetics' || canonicalId === 'health_wellness') {
      return 'health_beauty';
    }
    return 'hardware_industry';
  }
  if (group === 'TRADE & INDUSTRIAL') return 'hardware_industry';
  return canonicalId;
};

export const matchesVariantIndustry = (categoryIndustries: string[], merchantIndustry?: string): boolean => {
  if (!categoryIndustries || categoryIndustries.length === 0) return true;
  if (categoryIndustries.includes('all')) return true;
  const target = merchantIndustry || 'spices_condiments';
  const profile = getIndustryProfile(target);
  const bucket = resolveVariantBucket(target);
  return (
    categoryIndustries.includes(target) ||
    (profile?.id ? categoryIndustries.includes(profile.id) : false) ||
    categoryIndustries.includes(bucket)
  );
};

export const getIndustryLabel = (ind?: string) => {
  if (!ind) return 'General';
  if (ind === 'all') return 'All SME Industries';
  const profile = getIndustryProfile(ind);
  if (profile?.id === ind || (ind !== 'food_beverage' && ind !== 'fashion_apparel' && ind !== 'health_beauty' && ind !== 'hardware_industry' && profile?.name?.en)) {
    return profile.name.en;
  }
  switch (ind) {
    case 'agri_organic':
    case 'spices_condiments': return 'Spices, Herbs & Organic';
    case 'food_beverage': return 'Food & Beverages';
    case 'fashion_apparel': return 'Fashion & Apparel';
    case 'health_beauty': return 'Health & Cosmetics';
    case 'hardware_industry': return 'Hardware & Electronics';
    default: return profile?.name?.en || ind;
  }
};
