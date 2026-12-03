import { IndustryProfile } from "../../types";

export const health_wellnessProfile: IndustryProfile = {
  "id": "health_wellness",
  "group": "CONSUMER PRODUCTS",
  "groupName": {
    "en": "Consumer Products",
    "si": "පාරිභෝගික නිෂ්පාදන",
    "ta": "நுகர்வோர் பொருட்கள்"
  },
  "name": {
    "en": "Health & Wellness Products",
    "si": "සෞඛ්‍ය සහ සුවතා නිෂ්පාදන (Health & Wellness)",
    "ta": "சுகாதாரம் மற்றும் நல்வாழ்வு"
  },
  "description": {
    "en": "Ayurvedic herbal vitality capsules, pain relief liniments, immune defence teas and wellness tonics.",
    "si": "ආයුර්වේද සුවතා කරල්, වේදනා නාශක තෙල්, ප්‍රතිශක්තිකරණ පාන සහ සුවතා සත්කාර.",
    "ta": "ஆயுர்வேத மாத்திரைகள், வலி நிவாரண தைலங்கள் மற்றும் ஆரோக்கிய பானங்கள்."
  },
  "iconName": "HeartHandshake",
  "defaultUnit": "packs",
  "workflowType": "ecommerce",
  "pricingModel": "Formulation Potency & Capsule Count",
  "inventoryModel": "Ayurvedic Formulary Registration Batch Control",
  "shippingOrBookingWorkflow": "Sealed Pharmaceutical Pouch Delivery",
  "attributes": [
    {
      "key": "ingredients",
      "label": {
        "en": "Herbal Actives / Standardized Extract",
        "si": "ශාකසාර අමුද්‍රව්‍ය",
        "ta": "செயலில் உள்ள பொருட்கள்"
      },
      "type": "text",
      "placeholder": "e.g. Ashwagandha (Withania Somnifera) 500mg (5% Withanolides)"
    },
    {
      "key": "usage",
      "label": {
        "en": "Recommended Usage / Dosage",
        "si": "භාවිතය සහ මාත්‍රාව",
        "ta": "பயன்பாட்டு முறை"
      },
      "type": "text",
      "placeholder": "e.g. Take 1-2 capsules daily after meals"
    },
    {
      "key": "quantity",
      "label": {
        "en": "Pack Quantity / Count",
        "si": "ප්‍රමාණය",
        "ta": "அளவு"
      },
      "type": "select",
      "options": [
        "60 Veg Capsules Bottle",
        "120 Capsules Economy",
        "100ml Glass Bottle",
        "30 Sachets Pack"
      ]
    },
    {
      "key": "warnings",
      "label": {
        "en": "Safety / Precautions",
        "si": "අනතුරු ඇඟවීම්",
        "ta": "எச்சரிக்கைகள்"
      },
      "type": "text",
      "placeholder": "e.g. Consult physician if pregnant or on medication"
    }
  ],
  "heroBadge": {
    "en": "Ancient Ceylon Hela Veda Formularies & Clinical Purity",
    "si": "හෙළ වෙද රහස් අනුව සැකසූ පිරිසිදු ඖෂධීය සුවතා නිෂ්පාදන",
    "ta": "பாரம்பரிய ஆயுர்வேத முறைப்படி தயாரிக்கப்பட்ட ஆரோக்கிய பொருட்கள்"
  },
  "heroSlogan": {
    "en": "Pure Ceylon Ashwagandha Vitality, Herbal Joint Balms & Immune Defence",
    "si": "ශක්තිය සහ ප්‍රාණවත් බව රැකදෙන අස්වැගන්ද සහ ස්වාභාවික සුවතා සත්කාර",
    "ta": "உடல் பலம் தரும் அஸ்வகந்தா மற்றும் இயற்கை மூலிகை தயாரிப்புகள்"
  },
  "heroSubtext": {
    "en": "Standardized natural plant extracts formulated according to classical pharmacopoeias with zero synthetic binders or artificial additives.",
    "si": "ස්වාභාවික ශාකසාර පදනම් කරගත් විශ්වාසදායී සෞඛ්‍ය විසඳුම්.",
    "ta": "இரசாயனமற்ற தூய தாவர சாறுகளால் தயாரிக்கப்பட்ட மூலிகை மருந்துகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-herbal-supplements",
      "name": {
        "en": "Herbal Supplements & Adaptogens",
        "si": "ශාකසාර අතිරේක ආහාර",
        "ta": "மூலிகை சத்து மாத்திரைகள்"
      },
      "description": {
        "en": "Standardized extract capsules for stress relief, vitality and restorative sleep.",
        "si": "මානසික ආතතිය දුරුකර ශක්තිය වඩවන ස්වාභාවික කරල් වර්ග.",
        "ta": "மன அமைதி மற்றும் உடல் பலம் தரும் இயற்கை மாத்திரைகள்."
      },
      "image": "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-pain-relief-oils",
      "name": {
        "en": "Ayurvedic Liniments & Joint Balms",
        "si": "වේදනා නාශක තෙල් සහ ආලේපන",
        "ta": "வலி நிவாரண தைலங்கள்"
      },
      "description": {
        "en": "Traditional herbal warm oil infusions for joint stiffness and muscle recovery.",
        "si": "සන්ධි වේදනා සහ මාංශපේශී තදගතිය සමනය කරන තෙල්.",
        "ta": "மூட்டு வலி மற்றும் தசை வலியை போக்கும் பாரம்பரிய தைலங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-immune-care",
      "name": {
        "en": "Immune Defence & Herbal Teas",
        "si": "ප්‍රතිශක්තිකරණ පාන වර්ග",
        "ta": "நோய் எதிர்ப்பு பானங்கள்"
      },
      "description": {
        "en": "Traditional Pas Panguwa and herbal decoction instant sachets.",
        "si": "පස්පංගුව සහ ප්‍රතිශක්තිය වඩවන දේශීය ඖෂධීය පාන.",
        "ta": "பாரம்பரிய முறைப்படி நோய் எதிர்ப்பு சக்தியை அதிகரிக்கும் மூலிகைகள்."
      },
      "image": "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Pure Ceylon Ashwagandha Stress & Vitality (60 Capsules)",
        "si": "පිරිසිදු අස්වැගන්ද සුවතා කරල් (කරල් 60)",
        "ta": "தூய அஸ்வகந்தா மாத்திரைகள் (60 மாத்திரைகள்)"
      },
      "description": {
        "en": "Standardized to 5% withanolides. Helps lower cortisol, enhance physical stamina, and restore vitality.",
        "si": "මානසික වෙහෙස දුරුකර ප්‍රතිශක්තිය සහ සිරුරේ ශක්තිය වඩවන අස්වැගන්ද කරල්.",
        "ta": "மன அழுத்தத்தை குறைத்து உடல் உற்சாகத்தை அதிகரிக்கும் அஸ்வகந்தா."
      },
      "price": 1980,
      "discountPrice": 1850,
      "stock": 75,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80",
      "attributes": "Standardized: 500mg Extract (5% Withanolides) | Count: 60 Veg Capsules | Capsule: 100% Plant Cellulose",
      "badges": "Adaptogen Daily",
      "weight": 0.12,
      "variants": [
        {
          "sku": "HW-ASH-60C",
          "name": "60 Capsules Bottle",
          "price": 1850,
          "stock": 45
        },
        {
          "sku": "HW-ASH-120C",
          "name": "120 Capsules Economy",
          "price": 3200,
          "stock": 30
        }
      ]
    },
    {
      "name": {
        "en": "Fast-Acting Herbal Joint & Muscle Relief Liniment (100ml)",
        "si": "ක්ෂණික සුවය දෙන ඖෂධීය තෙල් (මිලි 100)",
        "ta": "மூட்டு மற்றும் தசை வலி நிவாரண தைலம் (100ml)"
      },
      "description": {
        "en": "Infused with camphor, wintergreen, clove, and black seed oil for deep penetrating warmth.",
        "si": "සන්ධි සහ කොන්දේ වේදනාවන්ට ක්ෂණික සුවය දෙන සාම්ප්‍රදායික තෙල්.",
        "ta": "மூட்டு மற்றும் இடுப்பு வலியை போக்கும் பாரம்பரிய மூலிகை தைலம்."
      },
      "price": 1650,
      "discountPrice": 1550,
      "stock": 60,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80",
      "attributes": "Actives: Wintergreen, Camphor, Eucalyptus, Black Seed | Volume: 100ml | Application: Topical Roll-on / Massage",
      "badges": "Fast Relief",
      "weight": 0.22,
      "variants": [
        {
          "sku": "HW-LIN-50ML",
          "name": "50ml Roll-on Bottle",
          "price": 850,
          "stock": 25
        },
        {
          "sku": "HW-LIN-100ML",
          "name": "100ml Spray Bottle",
          "price": 1550,
          "stock": 35
        }
      ]
    },
    {
      "name": {
        "en": "Traditional Pas Panguwa Herbal Immune Decoction (Box of 20)",
        "si": "සාම්ප්‍රදායික පස්පංගුව ඖෂධීය පානය (පැකට් 20)",
        "ta": "பாரம்பரிய மூலிகை கஷாயம் (20 பாக்கெட்டுகள்)"
      },
      "description": {
        "en": "Ancient blend of coriander, ginger, koththamalli, thippili and vishnukranthi for seasonal immune defence.",
        "si": "හෙම්බිරිස්සාව සහ උණ සමනයට උපකාරී වන සාම්ප්‍රදායික පස්පංගුව මිශ්‍රණය.",
        "ta": "சளி மற்றும் காய்ச்சலுக்கு உடனடி நிவாரணம் தரும் மூலிகை கஷாயம்."
      },
      "price": 950,
      "discountPrice": 850,
      "stock": 90,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80",
      "attributes": "Form: Instant Filter Bags | Count: 20 Sachets | Ingredients: 5 Classic Botanical Roots",
      "badges": "Time Tested",
      "weight": 0.25,
      "variants": [
        {
          "sku": "HW-PAS-20PK",
          "name": "Box of 20 Sachets",
          "price": 850,
          "stock": 60
        },
        {
          "sku": "HW-PAS-50PK",
          "name": "Family Pack of 50 Sachets",
          "price": 1800,
          "stock": 30
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "WELLNESS10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 2500,
      "description": "10% off pure Ayurvedic health supplements"
    }
  ]
};
