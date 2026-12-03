import { VariantCategoryConfig } from '../../../types';

export const DEFAULT_VARIANT_CATEGORIES: VariantCategoryConfig[] = [
  {
    id: 'weight',
    name: 'Weight / Package Size',
    industry: 'spices_condiments',
    industries: ['food_beverage', 'spices_condiments', 'tea_coffee', 'coconut_products', 'food_beverages', 'bakery_confectionery'],
    enabled: true,
    options: ['50g', '100g', '250g', '500g', '1kg', '2kg', '5kg']
  },
  {
    id: 'packaging',
    name: 'Packaging Type',
    industry: 'spices_condiments',
    industries: ['spices_condiments', 'food_beverage', 'health_beauty', 'beauty_cosmetics', 'health_wellness'],
    enabled: true,
    options: ['Glass Jar', 'Resealable Pouch', 'Metal Craft Tin', 'Paper Box', 'Bulk Bag']
  },
  {
    id: 'apparel_size',
    name: 'Clothing / Apparel Size',
    industry: 'apparel_fashion',
    industries: ['fashion_apparel', 'apparel_fashion', 'footwear_leather', 'sports_fitness'],
    enabled: true,
    options: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']
  },
  {
    id: 'color',
    name: 'Color / Finish',
    industry: 'apparel_fashion',
    industries: ['fashion_apparel', 'apparel_fashion', 'hardware_industry', 'health_beauty', 'electronics_appliances', 'jewellery_accessories'],
    enabled: true,
    options: ['Red', 'Emerald Green', 'Royal Blue', 'Black', 'White', 'Beige', 'Gold']
  },
  {
    id: 'form',
    name: 'Cut / Form / Style',
    industry: 'spices_condiments',
    industries: ['spices_condiments', 'tea_coffee', 'food_beverage'],
    enabled: true,
    options: ['Whole Seeds', 'Coarse Ground', 'Fine Powder', 'Broken Leaf', 'Flakes']
  },
  {
    id: 'grade',
    name: 'Product Grade / Tier',
    industry: 'all',
    industries: ['all'],
    enabled: true,
    options: ['Signature Grade', 'Premium Tier', 'Commercial Standard', 'Certified Authentic', 'Edition A']
  },
  {
    id: 'scent',
    name: 'Scent / Fragrance',
    industry: 'beauty_cosmetics',
    industries: ['health_beauty', 'beauty_cosmetics', 'health_wellness'],
    enabled: true,
    options: ['Unscented', 'Lemongrass', 'Citrus Blossom', 'Jasmine', 'Sandalwood', 'Eucalyptus']
  },
  {
    id: 'material',
    name: 'Material / Build',
    industry: 'apparel_fashion',
    industries: ['fashion_apparel', 'apparel_fashion', 'hardware_industry', 'furniture_decor', 'jewellery_accessories'],
    enabled: true,
    options: ['100% Organic Cotton', 'Linen', 'Handloom Silk', 'Stainless Steel', 'Solid Brass']
  }
];
