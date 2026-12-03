import React from 'react';
import {
  Shirt, Utensils, Palette,
  Smartphone, Wrench, Briefcase, Package, ShoppingBag,
  Leaf, Sparkles, Gift, Heart, Home, GraduationCap, Compass, Printer, Hammer, Factory
} from 'lucide-react';
import { StoreDatabase, Product } from '../../types';
import { getIndustryProfile } from '../../data/industry-profiles/storefrontProfiles';
import { detectLangFromRenderLocal, tPublic } from '../../utils/translations';
import { isDefaultTenantIdentifier } from '../../utils/idGenerator';
import { isArchivedProductBadge, normalizeProductBadgeText } from '../../utils/productBadgeHelper';
import { resolveProductImage, sanitizeImageUrl } from '../../utils/image/imagePlaceholder';

export function getIndustryCategoryIcon(industryKey?: string, categoryName?: string): React.ElementType {
  const key = (industryKey || '').toLowerCase();
  const cat = (categoryName || '').toLowerCase();

  if (cat.includes('spice') || cat.includes('tea') || cat.includes('herb') || cat.includes('botanic') || cat.includes('plant') || cat.includes('organic') || cat.includes('coconut') || cat.includes('produce') || cat.includes('farm')) return Leaf;
  if (cat.includes('shirt') || cat.includes('dress') || cat.includes('wear') || cat.includes('apparel') || cat.includes('cloth') || cat.includes('fashion') || cat.includes('footwear') || cat.includes('shoe') || cat.includes('leather')) return Shirt;
  if (cat.includes('food') || cat.includes('bakery') || cat.includes('sweet') || cat.includes('culinary') || cat.includes('beverage') || cat.includes('coffee') || cat.includes('pastry')) return Utensils;
  if (cat.includes('tech') || cat.includes('phone') || cat.includes('laptop') || cat.includes('gadget') || cat.includes('electronic') || cat.includes('computer') || cat.includes('appliance') || cat.includes('mobile')) return Smartphone;
  if (cat.includes('machin') || cat.includes('fabricated') || cat.includes('cnc') || cat.includes('engineering') || cat.includes('cad')) return Factory;
  if (cat.includes('part') || cat.includes('tool') || cat.includes('hardware') || cat.includes('repair') || cat.includes('auto') || cat.includes('build')) return Wrench;
  if (cat.includes('box') || cat.includes('pack') || cat.includes('carton') || cat.includes('bale') || cat.includes('film') || cat.includes('wholesale')) return Package;
  if (cat.includes('gem') || cat.includes('jewel') || cat.includes('beauty') || cat.includes('cosmetic') || cat.includes('salon')) return Sparkles;
  if (cat.includes('gift') || cat.includes('flower') || cat.includes('bouquet')) return Gift;
  if (cat.includes('health') || cat.includes('wellness') || cat.includes('pet')) return Heart;
  if (cat.includes('home') || cat.includes('kitchen') || cat.includes('furniture') || cat.includes('interior')) return Home;
  if (cat.includes('edu') || cat.includes('course') || cat.includes('train')) return GraduationCap;
  if (cat.includes('tour') || cat.includes('travel') || cat.includes('hotel')) return Compass;
  if (cat.includes('print') || cat.includes('promo')) return Printer;

  if (['spices_condiments', 'tea_coffee', 'coconut_products', 'agricultural_products', 'organic_natural', 'ayurveda_herbal', 'fruits_vegetables', 'coconut_oil', 'agri_organic'].includes(key)) return Leaf;
  if (['apparel_fashion', 'fashion_apparel', 'footwear_leather', 'batik_handloom', 'textile_garments'].includes(key)) return Shirt;
  if (['food_beverage', 'bakery_confectionery', 'confectionery_bakery', 'bakery_pastry', 'restaurant_cafe'].includes(key)) return Utensils;
  if (['computer_mobile', 'electronics_appliances', 'electronics_home', 'electronics', 'computers_it', 'mobile_phones'].includes(key)) return Smartphone;
  if (['industrial_machinery'].includes(key)) return Factory;
  if (['hardware_building', 'hardware_industry', 'automotive_parts', 'automotive_industrial', 'repair_technical', 'hardware_tools', 'industrial_engineering'].includes(key)) return Wrench;
  if (['construction_home', 'construction_materials'].includes(key)) return Hammer;
  if (['wholesale_distribution', 'freight_logistics', 'packaging_supplies', 'rental_equipment'].includes(key)) return Package;
  if (['jewellery_accessories', 'gems_jewellery', 'gemstones_jewelry', 'beauty_cosmetics', 'health_beauty', 'salon_personal_care'].includes(key)) return Sparkles;
  if (['handicrafts_artisan', 'handicraft_arts', 'arts_crafts'].includes(key)) return Palette;
  if (['home_kitchen', 'furniture_interior', 'home_decor', 'furniture_woodwork'].includes(key)) return Home;
  if (['health_wellness', 'pet_products'].includes(key)) return Heart;
  if (['flowers_gifts'].includes(key)) return Gift;
  if (['education_training'].includes(key)) return GraduationCap;
  if (['tourism_travel'].includes(key)) return Compass;
  if (['printing_promotional', 'printing_publishing', 'printing_packaging'].includes(key)) return Printer;
  if (['professional_services', 'services_pro', 'stationery_books'].includes(key)) return Briefcase;

  const profile = getIndustryProfile(industryKey);
  const iconName = (profile?.iconName || '').toLowerCase();
  if (iconName.includes('leaf') || iconName.includes('plant') || iconName.includes('sprout')) return Leaf;
  if (iconName.includes('shirt') || iconName.includes('apparel')) return Shirt;
  if (iconName.includes('utensil') || iconName.includes('coffee') || iconName.includes('cake')) return Utensils;
  if (iconName.includes('laptop') || iconName.includes('cpu') || iconName.includes('phone')) return Smartphone;
  if (iconName.includes('wrench') || iconName.includes('car') || iconName.includes('tool')) return Wrench;
  if (iconName.includes('gem') || iconName.includes('sparkle') || iconName.includes('scissor')) return Sparkles;
  if (iconName.includes('palette') || iconName.includes('brush')) return Palette;
  if (iconName.includes('home') || iconName.includes('sofa') || iconName.includes('armchair')) return Home;
  if (iconName.includes('gift') || iconName.includes('flower')) return Gift;
  if (iconName.includes('heart')) return Heart;
  if (iconName.includes('book') || iconName.includes('grad')) return GraduationCap;
  if (iconName.includes('plane') || iconName.includes('compass') || iconName.includes('map')) return Compass;
  if (iconName.includes('print')) return Printer;
  if (iconName.includes('package') || iconName.includes('box') || iconName.includes('truck')) return Package;
  if (iconName.includes('factory') || iconName.includes('cog')) return Factory;
  if (iconName.includes('briefcase') || iconName.includes('building')) return Briefcase;

  return ShoppingBag;
}

export function getCategoryIcon(categoryName?: any, industryKey?: string): React.ElementType {
  const catStr = typeof categoryName === 'string' ? categoryName : (categoryName?.en || '');
  return getIndustryCategoryIcon(industryKey, catStr);
}

export interface HeroFeaturedProductResult {
  featuredProducts: Product[];
  primaryProduct: Product | null;
  hasFeaturedProducts: boolean;
  featuredProductName: string;
  featuredBadge: string;
  featuredImage: string;
}

export function getHeroFeaturedProducts(
  db: StoreDatabase,
  renderLocal: (val: any) => string
): HeroFeaturedProductResult {
  const lang = detectLangFromRenderLocal(renderLocal);
  const industryKey = db.config?.industry || 'spices_condiments';
  const profile = getIndustryProfile(industryKey);
  const isAgricultural = ['spices_condiments', 'tea_coffee', 'coconut_products', 'agricultural_products', 'organic_natural', 'ayurveda_herbal', 'fruits_vegetables', 'coconut_oil', 'agri_organic'].includes(industryKey);
  const industryName = renderLocal(profile?.name) || tPublic('storefront_fallback', lang);

  const defaultBadge = isAgricultural
    ? (lang === 'ta' ? 'சிறப்பு அறுவடை' : lang === 'si' ? 'විශේෂ අස්වැන්න' : 'Featured Harvest')
    : ((profile?.workflowType === 'quote' || profile?.workflowType === 'booking')
      ? (lang === 'ta' ? 'சிறப்பு சேவை' : lang === 'si' ? 'විශේෂ සේවාව' : 'Featured Service')
      : tPublic('featured_highlight', lang));

  const products = (db.products || []).filter(p => {
    if (!p || !p.id) return false;
    if (isArchivedProductBadge(p.badges) || (p as any).status === 'archived') return false;
    const pTenant = (p as any).tenantId || (p as any).tenant_id;
    if (pTenant && !isDefaultTenantIdentifier(pTenant)) return false;
    if (pTenant?.startsWith('test-') || pTenant?.startsWith('tenant-')) return false;
    return true;
  });

  const explicitIds: string[] = (db.config as any)?.heroFeaturedProductIds ||
    ((db.config as any)?.heroFeaturedProductId ? [(db.config as any)?.heroFeaturedProductId] : []);

  const seenIds = new Set<string>();
  const explicitProducts: Product[] = [];
  for (const id of explicitIds) {
    const match = products.find(p => p.id === id);
    if (match && !seenIds.has(match.id)) {
      seenIds.add(match.id);
      explicitProducts.push(match);
    }
  }

  const flagProducts = products.filter(p => Boolean(p.isFeatured) && !seenIds.has(p.id));
  flagProducts.forEach(p => seenIds.add(p.id));

  const allFeatured = [...explicitProducts, ...flagProducts];

  if (allFeatured.length === 0) {
    return {
      featuredProducts: [],
      primaryProduct: null,
      hasFeaturedProducts: false,
      featuredProductName: `${industryName} Signature Collection`,
      featuredBadge: defaultBadge,
      featuredImage: sanitizeImageUrl(db.config?.heroBannerImage) || sanitizeImageUrl(profile?.sampleProducts?.[0]?.image) || '/images/placeholder-product.svg'
    };
  }

  const primary = allFeatured[0];
  const primaryName = renderLocal(primary.name) || `${industryName} Signature Item`;
  const primaryImage = resolveProductImage(primary, db);

  return {
    featuredProducts: allFeatured,
    primaryProduct: primary,
    hasFeaturedProducts: true,
    featuredProductName: primaryName,
    featuredBadge: normalizeProductBadgeText(primary.badges) || defaultBadge,
    featuredImage: primaryImage
  };
}
