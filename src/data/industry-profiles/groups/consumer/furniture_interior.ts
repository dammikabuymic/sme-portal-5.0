import { IndustryProfile } from "../../types";

export const furniture_interiorProfile: IndustryProfile = {
  "id": "furniture_interior",
  "group": "CONSUMER PRODUCTS",
  "groupName": {
    "en": "Consumer Products",
    "si": "පාරිභෝගික නිෂ්පාදන",
    "ta": "நுகர்வோர் பொருட்கள்"
  },
  "name": {
    "en": "Furniture & Interior Products",
    "si": "ගෘහභාණ්ඩ සහ අභ්‍යන්තර අලංකරණය (Furniture & Interior)",
    "ta": "தளபாடங்கள் மற்றும் உட்புற அலங்காரம்"
  },
  "description": {
    "en": "Solid teak armchairs, cane rattan seating, antique brass pendant lighting, dining tables and natural fiber rugs.",
    "si": "තේක්ක පුටු, වේවැල් පුටු, පිත්තල ලාම්පු, කෑම මේස සහ බිම් ඇතිරිලි.",
    "ta": "தேக்கு நாற்காலிகள், பிரம்பு தளபாடங்கள், பித்தளை விளக்குகள் மற்றும் மேஜைகள்."
  },
  "iconName": "Smartphone",
  "defaultUnit": "units",
  "workflowType": "ecommerce",
  "pricingModel": "Dimensions, Timber Grade & Custom Upholstery Addon",
  "inventoryModel": "Build-To-Order & Showroom Floor Batching",
  "shippingOrBookingWorkflow": "White-Glove Flatbed Logistics Dispatch",
  "attributes": [
    {
      "key": "dimensions",
      "label": {
        "en": "Overall Dimensions (W x D x H)",
        "si": "මානයන් (දිග x පළල x උස)",
        "ta": "அளவு (அகலம் x ஆழம் x உயரம்)"
      },
      "type": "text",
      "placeholder": "e.g. 72cm W x 78cm D x 82cm H"
    },
    {
      "key": "material",
      "label": {
        "en": "Timber & Accent Material",
        "si": "දැව වර්ගය",
        "ta": "மரம் மற்றும் பொருள்"
      },
      "type": "select",
      "options": [
        "Kiln-Dried Plantation Teak",
        "Solid Mahogany",
        "Natural Hand-Woven Cane Rattan",
        "Hand-Hammered Antique Brass"
      ]
    },
    {
      "key": "finish",
      "label": {
        "en": "Wood Finish Tone",
        "si": "නිමාව සහ වර්ණය",
        "ta": "மரத்தின் நிறம்"
      },
      "type": "select",
      "options": [
        "Natural Honey Teak Wax",
        "Smoked Walnut Stain",
        "Matte Clear PU Shield",
        "Distressed Ebony"
      ]
    },
    {
      "key": "assembly",
      "label": {
        "en": "Assembly Requirement",
        "si": "එකලස් කිරීමේ අවශ්‍යතාව",
        "ta": "பொருத்துதல் தேவை"
      },
      "type": "select",
      "options": [
        "Fully Assembled (No Assembly Needed)",
        "Minimal Leg Screwing (Tools Included)",
        "Free In-Home White Glove Assembly"
      ]
    }
  ],
  "heroBadge": {
    "en": "Generational Ceylon Teak Craft & Natural Tropical Living",
    "si": "පාරම්පරික ලංකා තේක්ක දැවයෙන් නිමවූ උසස් ගෘහභාණ්ඩ",
    "ta": "பாரம்பரிய இலங்கை தேக்கு மர தளபாடங்கள்"
  },
  "heroSlogan": {
    "en": "Mid-Century Teak & Cane Armchairs, Hand-Hammered Brass Lamps & Teak Dining",
    "si": "වේවැල් සහ තේක්ක කැටයම් පුටු, පිත්තල ලාම්පු සහ අලංකාර ගෘහභාණ්ඩ",
    "ta": "நேர்த்தியான தேக்கு நாற்காலிகள் மற்றும் விளக்குகள்"
  },
  "heroSubtext": {
    "en": "Built from certified sustainable kiln-dried plantation teak with mortise-and-tenon joinery designed to last for generations.",
    "si": "කල්පවතින උසස් නිමාවකින් සහ නියම තේක්ක ලීයෙන් සකසන ලද ගෘහභාණ්ඩ.",
    "ta": "தலைமுறை தலைமுறையாக நிலைத்து நிற்கும் தரமான மரத் தளபாடங்கள்."
  },
  "sampleCategories": [
    {
      "id": "cat-chairs-seating",
      "name": {
        "en": "Mid-Century Armchairs & Seating",
        "si": "පුටු සහ සෝෆා",
        "ta": "நாற்காலிகள் மற்றும் சோபா"
      },
      "description": {
        "en": "Classic Colombo mid-century lounge chairs with hand-woven rattan backrests.",
        "si": "වේවැල් සහ තේක්ක ලීයෙන් කළ සුවපහසු පුටු.",
        "ta": "பிரம்பு வேலைப்பாடுகள் கொண்ட நேர்த்தியான நாற்காலிகள்."
      },
      "image": "https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-lighting-decor",
      "name": {
        "en": "Pendant Lamps & Brass Decor",
        "si": "විසිතුරු ආලෝක පහන්",
        "ta": "விளக்குகள் மற்றும் அலங்காரங்கள்"
      },
      "description": {
        "en": "Hammered brass pendant domes and ambient warm interior lighting.",
        "si": "පිත්තලින් කළ අලංකාර සිවිලිම් පහන්.",
        "ta": "வீட்டை அழகாக்கும் பித்தளை விளக்குகள்."
      },
      "image": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-tables-rugs",
      "name": {
        "en": "Coffee Tables & Natural Fiber Rugs",
        "si": "මේස සහ බිම් ඇතිරිලි",
        "ta": "மேஜைகள் மற்றும் பாய்கள்"
      },
      "description": {
        "en": "Solid teak organic coffee tables and braided natural jute floor rugs.",
        "si": "තේක්ක කොෆී මේස සහ ජූට් බිම් ඇතිරිලි.",
        "ta": "இயற்கை நாரினால் செய்யப்பட்ட தரை விரிப்புகள்."
      },
      "image": "https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Solid Teak & Cane Rattan Mid-Century Armchair",
        "si": "තේක්ක සහ වේවැල් විලාසිතා පුටුව",
        "ta": "தேக்கு மற்றும் பிரம்பு நாற்காலி"
      },
      "description": {
        "en": "Iconic tropical modernist silhouette with breathable hand-woven cane webbing and ergonomic angled backrest.",
        "si": "පිරිසිදු තේක්ක ලී සහ අතින් වියූ වේවැල් මෝස්තර සහිත පුටුව.",
        "ta": "சௌகரியமாக அமரக்கூடிய நவீன தேக்கு மர நாற்காலி."
      },
      "price": 32000,
      "discountPrice": 28500,
      "stock": 12,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=800&q=80",
      "attributes": "Timber: 100% Plantation Teak | Inlay: Natural Cane Webbing | Finish: Clear Matte Wax",
      "badges": "Modernist Classic",
      "weight": 9.5,
      "variants": [
        {
          "sku": "FURN-CHR-TEAK",
          "name": "Natural Teak Frame",
          "price": 28500,
          "stock": 7
        },
        {
          "sku": "FURN-CHR-WAL",
          "name": "Smoked Walnut Finish",
          "price": 29500,
          "stock": 5
        }
      ]
    },
    {
      "name": {
        "en": "Hand-Hammered Antique Brass Pendant Ceiling Lamp (14-inch)",
        "si": "කැටයම් කළ පිත්තල සිවිලිම් පහන",
        "ta": "பித்தளை கூரை தொங்கும் விளக்கு"
      },
      "description": {
        "en": "Spun solid brass dome hand-dimpled by master metal smiths. Emits a rich golden ambient glow.",
        "si": "අතින් නිමවූ පිත්තල සිවිලිම් පහන.",
        "ta": "வீட்டிற்கு தங்க நிற ஒளியை தரும் பித்தளை விளக்கு."
      },
      "price": 13500,
      "discountPrice": 11500,
      "stock": 18,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
      "attributes": "Material: Solid Spun Brass | Diameter: 14 inches | Cord: Braided Fabric 1.5m | Socket: E27 Brass",
      "badges": "Artisan Metal",
      "weight": 2.2,
      "variants": [
        {
          "sku": "FURN-LMP-12IN",
          "name": "12-inch Diameter",
          "price": 9500,
          "stock": 8
        },
        {
          "sku": "FURN-LMP-16IN",
          "name": "16-inch Diameter",
          "price": 13500,
          "stock": 10
        }
      ]
    },
    {
      "name": {
        "en": "Minimalist Solid Plantation Teak Coffee Table",
        "si": "තේක්ක කොෆී මේසය",
        "ta": "தேக்கு காபி மேஜை"
      },
      "description": {
        "en": "Beveled edge round coffee table on flared tapered teak legs with water-repellent finish.",
        "si": "කල්පවතින ජල ආරක්ෂිත නිමාවක් සහිත තේක්ක මේසය.",
        "ta": "நேர்த்தியான வட்ட வடிவ தேக்கு மர மேஜை."
      },
      "price": 21000,
      "discountPrice": 18500,
      "stock": 10,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=800&q=80",
      "attributes": "Diameter: 32 inches | Height: 16 inches | Material: Solid Plantation Teak",
      "badges": "Living Essential",
      "weight": 8.5,
      "variants": [
        {
          "sku": "FURN-TBL-RND",
          "name": "Round 32-inch",
          "price": 18500,
          "stock": 6
        },
        {
          "sku": "FURN-TBL-OVL",
          "name": "Oval 42-inch",
          "price": 24000,
          "stock": 4
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "INTERIOR10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 25000,
      "description": "10% off solid teak furniture and ambient lighting"
    }
  ]
};
