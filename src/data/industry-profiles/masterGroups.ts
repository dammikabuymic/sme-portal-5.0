import { MasterIndustryGroup, IndustryType } from './types';

export const MASTER_INDUSTRY_GROUPS: MasterIndustryGroup[] = [
  {
    id: 'FOOD & AGRICULTURE',
    name: {
      en: 'Food & Agriculture',
      si: 'ආහාර සහ කෘෂිකර්මාන්තය',
      ta: 'உணவு மற்றும் விவசாயம்'
    },
    description: {
      en: 'Processed foods, tea, spices, coconut, fresh harvest, organic goods & bakeries',
      si: 'සැකසූ ආහාර, තේ, කුළුබඩු, පොල්, නැවුම් අස්වැන්න, කාබනික සහ බේකරි නිෂ්පාදන',
      ta: 'பதப்படுத்தப்பட்ட உணவு, தேயிலை, மசாலா, தேங்காய், விவசாயம்'
    },
    iconName: 'Sprout',
    industryIds: [
      'food_beverage',
      'tea_coffee',
      'spices_condiments',
      'coconut_products',
      'agricultural_products',
      'organic_natural',
      'bakery_confectionery'
    ]
  },
  {
    id: 'FASHION & ARTISAN',
    name: {
      en: 'Fashion & Artisan',
      si: 'විලාසිතා සහ අත්කම් භාණ්ඩ',
      ta: 'ஆடை மற்றும் கைவினை'
    },
    description: {
      en: 'Apparel, footwear, leather goods, gems & jewellery, and handcrafted goods',
      si: 'ඇඟලුම්, පාවහන්, සම් භාණ්ඩ, මැණික් හා ස්වර්ණාභරණ, අත්කම් භාණ්ඩ',
      ta: 'ஆடை, காலணிகள், தோல் பொருட்கள், நகைகள், கைவினைப்பொருட்கள்'
    },
    iconName: 'Shirt',
    industryIds: [
      'apparel_fashion',
      'footwear_leather',
      'jewellery_accessories',
      'handicrafts_artisan'
    ]
  },
  {
    id: 'CONSUMER PRODUCTS',
    name: {
      en: 'Consumer Products',
      si: 'පාරිභෝගික නිෂ්පාදන',
      ta: 'நுகர்வோர் பொருட்கள்'
    },
    description: {
      en: 'Cosmetics, wellness, home & kitchen, furniture, electronics & mobile computing',
      si: 'රූපලාවන්‍ය, සුවතාව, නිවාස හා මුළුතැන්ගෙය, ගෘහභාණ්ඩ, ඉලෙක්ට්‍රොනික සහ පරිගණක',
      ta: 'அழகுசாதனம், நல்வாழ்வு, வீடு, தளபாடங்கள், மின்னணு சாதனங்கள்'
    },
    iconName: 'Smartphone',
    industryIds: [
      'beauty_cosmetics',
      'health_wellness',
      'home_kitchen',
      'furniture_interior',
      'electronics_appliances',
      'computer_mobile'
    ]
  },
  {
    id: 'TRADE & INDUSTRIAL',
    name: {
      en: 'Trade & Industrial',
      si: 'වෙළඳ සහ කාර්මික',
      ta: 'வர்த்தகம் மற்றும் தொழில்துறை'
    },
    description: {
      en: 'Hardware, building materials, automotive parts, industrial machinery, metal fabrication & wholesale distribution',
      si: 'දෘඩාංග, ගොඩනැගිලි ද්‍රව්‍ය, මෝටර් රථ අමතර කොටස්, කාර්මික යන්ත්‍රෝපකරණ, ලෝහ නිමැවුම් සහ තොග බෙදාහැරීම්',
      ta: 'வன்பொருள், கட்டுமானப் பொருட்கள், வாகன பாகங்கள், தொழில்துறை இயந்திரங்கள் மற்றும் மொத்த விநியோகம்'
    },
    iconName: 'Wrench',
    industryIds: [
      'hardware_building',
      'automotive_parts',
      'wholesale_distribution',
      'industrial_machinery'
    ]
  },
  {
    id: 'CUSTOM & COMMERCIAL PRODUCTION',
    name: {
      en: 'Custom & Commercial Production',
      si: 'අභිරුචි සහ වාණිජ නිෂ්පාදන',
      ta: 'தனிப்பயன் மற்றும் வணிக உற்பத்தி'
    },
    description: {
      en: 'Printing, banners, commercial packaging and promotional merchandise',
      si: 'මුද්‍රණය, බැනර්, වාණිජ ඇසුරුම් සහ ප්‍රවර්ධන ද්‍රව්‍ය',
      ta: 'அச்சிடுதல், விளம்பர பதாகைகள், பேக்கேஜிங் மற்றும் பொருட்கள்'
    },
    iconName: 'Printer',
    industryIds: [
      'printing_promotional'
    ]
  },
  {
    id: 'RETAIL & OCCASION',
    name: {
      en: 'Retail & Occasion',
      si: 'සිල්ලර සහ උත්සව අවස්ථා',
      ta: 'சில்லறை மற்றும் விசேட நிகழ்வுகள்'
    },
    description: {
      en: 'Flowers, gift hampers, personalized gifts, pet foods and accessories',
      si: 'මල්, තෑගි කූඩ, පුද්ගලීකරණය කළ තෑගි, සුරතල් සතුන්ගේ ආහාර හා ද්‍රව්‍ය',
      ta: 'பூக்கள், பரிசுப் பொருட்கள், செல்லப்பிராணி பொருட்கள்'
    },
    iconName: 'HeartHandshake',
    industryIds: [
      'flowers_gifts',
      'pet_products'
    ]
  },
  {
    id: 'PROFESSIONAL & LOCAL SERVICES',
    name: {
      en: 'Professional & Local Services',
      si: 'වෘත්තීය සහ දේශීය සේවා',
      ta: 'தொழில்முறை மற்றும் உள்ளூர் சேவைகள்'
    },
    description: {
      en: 'Education, tuition, legal/accounting consulting, technical repair & construction',
      si: 'අධ්‍යාපනය, උපකාරක පන්ති, උපදේශන, තාක්ෂණික අලුත්වැඩියා සහ ඉදිකිරීම්',
      ta: 'கல்வி, பயிற்சி, ஆலோசனை, தொழில்நுட்ப பழுதுபார்ப்பு, கட்டுமானம்'
    },
    iconName: 'Briefcase',
    industryIds: [
      'education_training',
      'professional_services',
      'repair_technical',
      'construction_home'
    ]
  },
  {
    id: 'EXPERIENCE & RENTAL',
    name: {
      en: 'Experience & Rental',
      si: 'අත්දැකීම් සහ කුලියට දීම්',
      ta: 'அனுபவம் மற்றும் வாடகை'
    },
    description: {
      en: 'Salons, spas, tourism, villa/hotel stays, excursions, vehicles & equipment hire',
      si: 'රූපලාවන්‍යාගාර, සංචාරක හෝටල්, විනෝද චාරිකා, වාහන සහ උපකරණ කුලියට දීම',
      ta: 'அழகு நிலையங்கள், சுற்றுலா, தங்குமிடங்கள், வாகன வாடகை'
    },
    iconName: 'Palette',
    industryIds: [
      'salon_personal_care',
      'tourism_travel',
      'rental_equipment'
    ]
  }
];

export const CANONICAL_INDUSTRY_TYPES: IndustryType[] = [
  // 1. Food & Agriculture
  'food_beverage',
  'tea_coffee',
  'spices_condiments',
  'coconut_products',
  'agricultural_products',
  'organic_natural',
  'bakery_confectionery',
  // 2. Fashion & Artisan
  'apparel_fashion',
  'footwear_leather',
  'jewellery_accessories',
  'handicrafts_artisan',
  // 3. Consumer Products
  'beauty_cosmetics',
  'health_wellness',
  'home_kitchen',
  'furniture_interior',
  'electronics_appliances',
  'computer_mobile',
  // 4. Trade & Industrial
  'hardware_building',
  'automotive_parts',
  'wholesale_distribution',
  'industrial_machinery',
  // 5. Custom & Commercial Production
  'printing_promotional',
  // 6. Retail & Occasion
  'flowers_gifts',
  'pet_products',
  // 7. Professional & Local Services
  'education_training',
  'professional_services',
  'repair_technical',
  'construction_home',
  // 8. Experience & Rental
  'salon_personal_care',
  'tourism_travel',
  'rental_equipment'
];
