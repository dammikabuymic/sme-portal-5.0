import { LocalizedString } from '../../types';

export type IndustryType =
  // 1. FOOD & AGRICULTURE
  | 'food_beverage'            // Food & Beverage Manufacturing
  | 'tea_coffee'                // Tea, Coffee & Specialty Beverages
  | 'spices_condiments'         // Spices & Condiments
  | 'coconut_products'          // Coconut & Coconut Products
  | 'agricultural_products'     // Agricultural Products
  | 'organic_natural'           // Organic & Natural Products
  | 'bakery_confectionery'      // Bakery & Confectionery
  // 2. FASHION & ARTISAN
  | 'apparel_fashion'           // Apparel & Fashion
  | 'footwear_leather'          // Footwear & Leather Goods
  | 'jewellery_accessories'     // Jewellery & Accessories
  | 'handicrafts_artisan'       // Handicrafts & Artisan Products
  // 3. CONSUMER PRODUCTS
  | 'beauty_cosmetics'          // Beauty & Cosmetics
  | 'health_wellness'           // Health & Wellness Products
  | 'home_kitchen'              // Home & Kitchen
  | 'furniture_interior'        // Furniture & Interior Products
  | 'electronics_appliances'    // Electronics & Appliances
  | 'computer_mobile'           // Computer & Mobile Retail
  // 4. TRADE & INDUSTRIAL
  | 'hardware_building'         // Hardware & Building Materials
  | 'automotive_parts'          // Automotive Parts & Accessories
  | 'wholesale_distribution'    // Wholesale & Distribution
  | 'industrial_machinery'      // Industrial Machinery & Equipment Manufacturing
  // 5. CUSTOM & COMMERCIAL PRODUCTION
  | 'printing_promotional'      // Printing & Promotional Products
  // 6. RETAIL & OCCASION
  | 'flowers_gifts'             // Flowers & Gifts
  | 'pet_products'              // Pet Products & Services
  // 7. PROFESSIONAL & LOCAL SERVICES
  | 'education_training'        // Education & Training
  | 'professional_services'     // Professional Services
  | 'repair_technical'          // Repair & Technical Services
  | 'construction_home'         // Construction & Home Services
  // 8. EXPERIENCE & RENTAL
  | 'salon_personal_care'       // Beauty, Salon & Personal Care Services
  | 'tourism_travel'            // Tourism, Accommodation & Travel
  | 'rental_equipment'          // Rental & Equipment Hire
  // Backward compatibility alias keys
  | 'agri_organic'
  | 'fashion_apparel'
  | 'handicraft_arts'
  | 'health_beauty'
  | 'electronics_home'
  | 'hardware_industry'
  | 'services_pro'
  | 'printing_packaging'
  | 'automotive_industrial';

export type MasterIndustryGroupId =
  | 'FOOD & AGRICULTURE'
  | 'FASHION & ARTISAN'
  | 'CONSUMER PRODUCTS'
  | 'TRADE & INDUSTRIAL'
  | 'CUSTOM & COMMERCIAL PRODUCTION'
  | 'RETAIL & OCCASION'
  | 'PROFESSIONAL & LOCAL SERVICES'
  | 'EXPERIENCE & RENTAL';

export interface MasterIndustryGroup {
  id: MasterIndustryGroupId;
  name: LocalizedString;
  description: LocalizedString;
  iconName: string;
  industryIds: IndustryType[];
}

export interface IndustryAttributeSpec {
  key: string;
  label: LocalizedString;
  type: 'select' | 'text' | 'number' | 'boolean';
  options?: string[];
  placeholder?: string;
  unit?: string;
}

export interface IndustryProfile {
  id: IndustryType;
  group: MasterIndustryGroupId;
  groupName: LocalizedString;
  name: LocalizedString;
  description: LocalizedString;
  iconName: string;
  defaultUnit: string;
  workflowType?: 'ecommerce' | 'quote' | 'booking' | 'subscription' | 'b2b_wholesale' | 'rental_booking';
  pricingModel?: string;
  inventoryModel?: string;
  shippingOrBookingWorkflow?: string;
  attributes: IndustryAttributeSpec[];
  heroBadge: LocalizedString;
  heroSlogan: LocalizedString;
  heroSubtext: LocalizedString;
  sampleCategories: {
    id: string;
    name: LocalizedString;
    description: LocalizedString;
    image: string;
  }[];
  sampleProducts: {
    name: LocalizedString;
    description: LocalizedString;
    price: number;
    discountPrice?: number;
    stock: number;
    categoryIdx: number;
    image: string;
    attributes: string;
    badges?: string;
    weight?: number;
    variants?: {
      sku: string;
      name: string;
      price: number;
      stock: number;
      specifications?: Record<string, string>;
      attributes?: Record<string, string>;
    }[];
  }[];
  sampleCoupons?: {
    code: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    minOrderValue?: number;
    description: string;
  }[];
}
