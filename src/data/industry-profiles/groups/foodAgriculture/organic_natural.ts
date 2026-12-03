import { IndustryProfile } from "../../types";

export const organic_naturalProfile: IndustryProfile = {
  "id": "organic_natural",
  "group": "FOOD & AGRICULTURE",
  "groupName": {
    "en": "Food & Agriculture",
    "si": "ආහාර සහ කෘෂිකර්මාන්තය",
    "ta": "உணவு & விவசாயம்"
  },
  "name": {
    "en": "Organic & Natural Products",
    "si": "කාබනික සහ ස්වාභාවික නිෂ්පාදන (Organic & Natural)",
    "ta": "இயற்கை மற்றும் ஆர்கானிக் பொருட்கள்"
  },
  "description": {
    "en": "Certified organic superfoods, wild bee honey, moringa powder, herbal infusions and raw extracts.",
    "si": "කාබනික සුපිරි ආහාර, වනගත මී පැණි, මුරුංගා කුඩු සහ ස්වාභාවික සාරය.",
    "ta": "ஆர்கானிக் மூலிகை பொடிகள், காட்டுத் தேன் மற்றும் இயற்கை தயாரிப்புகள்."
  },
  "iconName": "Sprout",
  "defaultUnit": "units",
  "workflowType": "ecommerce",
  "pricingModel": "Quality & Certification Driven",
  "inventoryModel": "Controlled Storage & Batch Serialization",
  "shippingOrBookingWorkflow": "Eco-Friendly Kraft Courier Box",
  "attributes": [
    {
      "key": "certification",
      "label": {
        "en": "Organic Certification",
        "si": "කාබනික සහතිකය",
        "ta": "சான்றிதழ்"
      },
      "type": "select",
      "options": [
        "USDA Organic Certified",
        "EU Organic Certified",
        "JAS Organic",
        "100% Forest Garden Wild"
      ]
    },
    {
      "key": "origin",
      "label": {
        "en": "Botanical Origin",
        "si": "ප්‍රභව කලාපය",
        "ta": "தோற்றம்"
      },
      "type": "select",
      "options": [
        "Dry Zone Forest Edge",
        "Wet Zone Rain Forest Garden",
        "Hill Country Organic Estate"
      ]
    },
    {
      "key": "ingredients",
      "label": {
        "en": "Purity & Ingredients",
        "si": "අමුද්‍රව්‍ය පාරිශුද්ධත්වය",
        "ta": "பொருட்கள்"
      },
      "type": "text",
      "placeholder": "e.g. 100% Pure Raw Organic Moringa Oleifera"
    },
    {
      "key": "expiry",
      "label": {
        "en": "Best Before / Shelf Life",
        "si": "කල්ඉකුත්වීම",
        "ta": "காலாவதி"
      },
      "type": "text",
      "placeholder": "e.g. 24 Months in cool dark pantry"
    }
  ],
  "heroBadge": {
    "en": "Certified Sustainable & Pure Botanical Superfoods",
    "si": "100% රසායනික ද්‍රව්‍ය රහිත සහතික කළ කාබනික නිෂ්පාදන",
    "ta": "100% இரசாயனமற்ற சான்றளிக்கப்பட்ட இயற்கை தயாரிப்புகள்"
  },
  "heroSlogan": {
    "en": "Raw Forest Bee Honey, Pure Moringa Powder & Certified Superfoods",
    "si": "ශ්‍රී ලංකාවේ වනාන්තරවලින් ලබාගත් අමු මී පැණි සහ ඖෂධීය ශාකසාර",
    "ta": "காட்டுத்தேன், முருங்கை பொடி மற்றும் மூலிகை உணவுகள்"
  },
  "heroSubtext": {
    "en": "Non-GMO, non-irradiated and chemical-free botanical solutions honoring traditional Ayurvedic pharmacology.",
    "si": "ආයුර්වේද වට්ටෝරු අනුව සැකසූ පිරිසිදු ස්වාභාවික සුවතා නිෂ්පාදන.",
    "ta": "ஆயுர்வேத முறைப்படி தயாரிக்கப்பட்ட தூய ஆரோக்கிய தயாரிப்புகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-wild-honey",
      "name": {
        "en": "Raw Forest Bee Honey",
        "si": "වනගත අමු මී පැණි",
        "ta": "தூய காட்டுத் தேன்"
      },
      "description": {
        "en": "Unheated, unfiltered wild honey harvested from indigenous flora.",
        "si": "පෙරීමක් හෝ රත් කිරීමක් නොකළ පිරිසිදු මී පැණි.",
        "ta": "பதப்படுத்தப்படாத தூய காட்டு தேன்."
      },
      "image": "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-botanical-powders",
      "name": {
        "en": "Botanical Superfood Powders",
        "si": "ඖෂධීය ශාකසාර කුඩු වර්ග",
        "ta": "மூலிகை பொடி வகைகள்"
      },
      "description": {
        "en": "Cold shade-dried moringa, gotukola, and curry leaf super-powders.",
        "si": "පෝෂණය නොනැසී සෙවණේ වේළා කුඩු කළ මුරුංගා සහ ගොටුකොළ.",
        "ta": "நிழலில் உலர்த்தி அரைக்கப்பட்ட முருங்கை மற்றும் மூலிகைகள்."
      },
      "image": "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-organic-sweeteners",
      "name": {
        "en": "Natural Organic Sweeteners",
        "si": "ස්වාභාවික පැණි සහ හකුරු",
        "ta": "இயற்கை வெல்லம் & தேன்"
      },
      "description": {
        "en": "Pure unrefined coconut blossom sugar and wild kithul treacle.",
        "si": "පිරිසිදු කිතුල් පැණි සහ පොල් සීනි.",
        "ta": "தூய கித்துள் தேன் மற்றும் இயற்கை தென்னை சர்க்கரை."
      },
      "image": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Raw Indigenous Forest Bee Honey (375g Glass Jar)",
        "si": "ස්වාභාවික වනගත මී පැණි (ග්‍රෑම් 375)",
        "ta": "தூய காட்டு தேன் (375g கண்ணாடி பாட்டில்)"
      },
      "description": {
        "en": "Multi-floral wild honey harvested from the virgin canopies of Wasgamuwa.",
        "si": "වන මලින් රොන් ගත් පිරිසිදු නොඉඳුල් මී පැණි.",
        "ta": "காட்டு மலர்களில் இருந்து சேகரிக்கப்பட்ட தூய தேன்."
      },
      "price": 2600,
      "discountPrice": 2350,
      "stock": 55,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80",
      "attributes": "Certification: 100% Raw Wild Harvest | Weight: 375g | Moisture: <18% | Bottle: Glass",
      "badges": "Raw & Unheated",
      "weight": 0.55,
      "variants": [
        {
          "sku": "ORG-HNY-375G",
          "name": "375g Glass Jar",
          "price": 2350,
          "stock": 35
        },
        {
          "sku": "ORG-HNY-750G",
          "name": "750g Family Jar",
          "price": 4400,
          "stock": 20
        }
      ]
    },
    {
      "name": {
        "en": "Certified Organic Moringa Leaf Powder (200g)",
        "si": "කාබනික මුරුංගා කොළ කුඩු (ග්‍රෑම් 200)",
        "ta": "ஆர்கானிக் முருங்கை இலை பொடி (200g)"
      },
      "description": {
        "en": "Packed with 90+ nutrients and 46 antioxidants. Shade-dried under 35°C to preserve vitamin C.",
        "si": "පෝෂ්‍ය පදාර්ථ සහ විටමින් බහුල පිරිසිදු මුරුංගා කොළ කුඩු.",
        "ta": "வைட்டமின்கள் மற்றும் ஊட்டச்சத்துக்கள் நிறைந்த முருங்கை பொடி."
      },
      "price": 1250,
      "discountPrice": 1100,
      "stock": 60,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=800&q=80",
      "attributes": "Cert: USDA Organic | Weight: 200g | 100% Pure Leaf | Packaging: Foil Zip Pouch",
      "badges": "Superfood",
      "weight": 0.22,
      "variants": [
        {
          "sku": "ORG-MOR-100G",
          "name": "100g Trial Pouch",
          "price": 650,
          "stock": 25
        },
        {
          "sku": "ORG-MOR-200G",
          "name": "200g Standard Pouch",
          "price": 1100,
          "stock": 35
        }
      ]
    },
    {
      "name": {
        "en": "Organic Unrefined Coconut Blossom Sugar (500g)",
        "si": "කාබනික පොල් මල් සීනි (ග්‍රෑම් 500)",
        "ta": "ஆர்கானிக் தென்னை பூ சர்க்கரை (500g)"
      },
      "description": {
        "en": "Low-glycemic natural brown sweetener evaporated from fresh coconut blossom nectar.",
        "si": "අඩු ග්ලයිසීමික් අගයක් සහිත පිරිසිදු පොල් මල් සීනි.",
        "ta": "குறைந்த சர்க்கரை அளவு கொண்ட இயற்கை தென்னை சர்க்கரை."
      },
      "price": 1150,
      "discountPrice": 1050,
      "stock": 70,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
      "attributes": "GI Index: Low (35) | Origin: Coconut Triangle | Weight: 500g",
      "badges": "Zero Refined",
      "weight": 0.52,
      "variants": [
        {
          "sku": "ORG-SUG-500G",
          "name": "500g Kraft Pouch",
          "price": 1050,
          "stock": 45
        },
        {
          "sku": "ORG-SUG-1KG",
          "name": "1kg Master Pack",
          "price": 1950,
          "stock": 25
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "ORGANIC10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 2000,
      "description": "10% off organic & natural wellness"
    }
  ]
};
