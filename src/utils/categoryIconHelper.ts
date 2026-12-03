import React from 'react';
import {
  Leaf,
  ShoppingBag,
  Package,
  Sparkles,
  Utensils,
  Coffee,
  Flame,
  Shirt,
  Smartphone,
  Wrench,
  Palette,
  Briefcase,
  Crown,
  Waves,
  Award,
  Heart,
  Star,
  Tag,
  Layers,
  Gift,
  Home,
  ShieldCheck,
  Sun,
  Truck
} from 'lucide-react';
import { Category } from '../types';
import { getIndustryCategoryIcon } from '../components/home/homeIndustryHelpers';
import { sanitizeImageUrl } from './image/imagePlaceholder';

export interface CategoryIconOption {
  key: string;
  label: string;
  icon: React.ElementType;
}

export const CATEGORY_ICON_MAP: Record<string, React.ElementType> = {
  Leaf,
  ShoppingBag,
  Package,
  Sparkles,
  Utensils,
  Coffee,
  Flame,
  Shirt,
  Smartphone,
  Wrench,
  Palette,
  Briefcase,
  Crown,
  Waves,
  Award,
  Heart,
  Star,
  Tag,
  Layers,
  Gift,
  Home,
  ShieldCheck,
  Sun,
  Truck
};

export const CATEGORY_ICON_OPTIONS: CategoryIconOption[] = [
  { key: 'Leaf', label: 'Botanical / Herb', icon: Leaf },
  { key: 'ShoppingBag', label: 'Retail Bag', icon: ShoppingBag },
  { key: 'Package', label: 'Packaged Goods', icon: Package },
  { key: 'Sparkles', label: 'Specialty / Luxury', icon: Sparkles },
  { key: 'Utensils', label: 'Food & Culinary', icon: Utensils },
  { key: 'Coffee', label: 'Tea & Coffee', icon: Coffee },
  { key: 'Flame', label: 'Spices & Heat', icon: Flame },
  { key: 'Shirt', label: 'Apparel & Textile', icon: Shirt },
  { key: 'Smartphone', label: 'Electronics', icon: Smartphone },
  { key: 'Wrench', label: 'Tools & Hardware', icon: Wrench },
  { key: 'Palette', label: 'Arts & Crafts', icon: Palette },
  { key: 'Briefcase', label: 'Office & B2B', icon: Briefcase },
  { key: 'Crown', label: 'Royal Reserve', icon: Crown },
  { key: 'Waves', label: 'Coastal / Wellness', icon: Waves },
  { key: 'Award', label: 'Certified Best', icon: Award },
  { key: 'Heart', label: 'Health & Care', icon: Heart },
  { key: 'Star', label: 'Featured Pick', icon: Star },
  { key: 'Tag', label: 'Promotions', icon: Tag },
  { key: 'Layers', label: 'Collections', icon: Layers },
  { key: 'Gift', label: 'Gift Boxes', icon: Gift },
  { key: 'Home', label: 'Home & Living', icon: Home },
  { key: 'ShieldCheck', label: 'Quality Tested', icon: ShieldCheck },
  { key: 'Sun', label: 'Harvest & Natural', icon: Sun },
  { key: 'Truck', label: 'Wholesale / Bulk', icon: Truck }
];

export function getCategoryIconByKey(iconKey?: string): React.ElementType | null {
  if (!iconKey) return null;
  if (CATEGORY_ICON_MAP[iconKey]) return CATEGORY_ICON_MAP[iconKey];
  const normalized = iconKey.trim().toLowerCase();
  const matchedKey = Object.keys(CATEGORY_ICON_MAP).find(k => k.toLowerCase() === normalized);
  return matchedKey ? CATEGORY_ICON_MAP[matchedKey] : null;
}

export interface ResolvedCategoryVisual {
  mode: 'image' | 'icon';
  imageUrl: string;
  IconComponent: React.ElementType;
  iconKey: string;
}

/**
 * Authoritatively resolves whether a category card should render an uploaded/linked
 * category image or a Lucide icon (explicit admin-selected icon or industry fallback).
 */
export function resolveCategoryVisual(
  category: Partial<Category> | undefined | null,
  industryKey?: string,
  categoryName?: string
): ResolvedCategoryVisual {
  const sanitizedImage = sanitizeImageUrl(category?.image);
  const explicitIcon = getCategoryIconByKey(category?.icon);
  const fallbackIcon = getIndustryCategoryIcon(industryKey, categoryName);
  const IconComponent = explicitIcon || fallbackIcon;
  const mode: 'image' | 'icon' = category?.visualType === 'image' && Boolean(sanitizedImage) ? 'image' : 'icon';

  return {
    mode,
    imageUrl: sanitizedImage || '',
    IconComponent,
    iconKey: category?.icon || ''
  };
}
