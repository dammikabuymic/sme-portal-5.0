import { IndustryProfile } from "../../types";

export const beauty_cosmeticsProfile: IndustryProfile = {
  "id": "beauty_cosmetics",
  "group": "CONSUMER PRODUCTS",
  "groupName": {
    "en": "Consumer Products",
    "si": "පාරිභෝගික නිෂ්පාදන",
    "ta": "நுகர்வோர் பொருட்கள்"
  },
  "name": {
    "en": "Beauty & Cosmetics",
    "si": "රූපලාවන්‍ය සහ ආලේපන (Beauty & Cosmetics)",
    "ta": "அழகுசாதனப் பொருட்கள்"
  },
  "description": {
    "en": "Herbal skincare serums, cold-pressed face oils, botanical shampoos, body scrubs and organic lip balms.",
    "si": "සම රැකවරණ ආලේපන, මුහුණු සීරම්, ස්වාභාවික ෂැම්පු සහ ශරීර ස්ක්‍රබ්.",
    "ta": "இயற்கை தோல் பராமரிப்பு, சீரம், ஷாம்பு மற்றும் அழகு பொருட்கள்."
  },
  "iconName": "Smartphone",
  "defaultUnit": "bottles",
  "workflowType": "ecommerce",
  "pricingModel": "Unit Pricing & Beauty Bundles",
  "inventoryModel": "Batch, MFG & Expiry Monitored",
  "shippingOrBookingWorkflow": "Cushioned Fragile Parcel Courier",
  "attributes": [
    {
      "key": "ingredients",
      "label": {
        "en": "Active Botanicals",
        "si": "ක්‍රියාකාරී ශාකසාර",
        "ta": "மூலிகைகள்"
      },
      "type": "text",
      "placeholder": "e.g. Gotu Kola, Niacinamide, Pure Rosewater"
    },
    {
      "key": "volume",
      "label": {
        "en": "Net Volume / Weight",
        "si": "ශුද්ධ පරිමාව",
        "ta": "அளவு"
      },
      "type": "select",
      "options": [
        "30ml Glass Dropper",
        "50ml Pump Bottle",
        "100ml Spray",
        "200ml Jar"
      ]
    },
    {
      "key": "skin_type",
      "label": {
        "en": "Target Skin/Hair Type",
        "si": "ගැලපෙන සම වර්ගය",
        "ta": "தோல் வகை"
      },
      "type": "select",
      "options": [
        "All Skin Types",
        "Dry & Sensitive Skin",
        "Oily & Blemish-Prone",
        "Anti-Aging Mature Skin"
      ]
    },
    {
      "key": "expiry",
      "label": {
        "en": "Shelf Life after Opening (PAO)",
        "si": "කල්ඉකුත්වීම",
        "ta": "காலாவதி"
      },
      "type": "text",
      "placeholder": "e.g. 12M PAO / 24 Months Unopened"
    }
  ],
  "heroBadge": {
    "en": "Clean Island Botanical Beauty & Cruelty-Free Skincare",
    "si": "පිරිසිදු ස්වාභාවික අමුද්‍රව්‍ය සහිත උසස් රූපලාවන්‍ය නිෂ්පාදන",
    "ta": "தூய இயற்கை மூலிகைகளால் செய்யப்பட்ட அழகுசாதனங்கள்"
  },
  "heroSlogan": {
    "en": "Botanical Vitamin C Serums, Ceylon Herbal Face Oils & Clean Glow Care",
    "si": "සමට දීප්තිය සහ පෝෂණය දෙන ස්වාභාවික සීරම් සහ ආලේපන",
    "ta": "இயற்கையான முறையில் பளபளப்பை தரும் தோல் பராமரிப்பு"
  },
  "heroSubtext": {
    "en": "Zero sulfates, zero synthetic parabens, and dermatologist tested clean formulas infused with Sri Lankan Gotu Kola and Virgin Coconut Oil.",
    "si": "සමට හිතකර ස්වාභාවික ශාකසාර එකතුවෙන් නිපදවා ඇත.",
    "ta": "இரசாயனமற்ற இயற்கை மூலிகைகளால் தயாரிக்கப்பட்டது."
  },
  "sampleCategories": [
    {
      "id": "cat-facial-skincare",
      "name": {
        "en": "Facial Serums & Moisturizers",
        "si": "මුහුණු සීරම් සහ මොයිස්චරයිසර්",
        "ta": "முக சீரம் மற்றும் கிரீம்கள்"
      },
      "description": {
        "en": "High-potency botanical active serums and barrier restorative moisturizers.",
        "si": "සම පෝෂණය කරන මුහුණු සත්කාර.",
        "ta": "முகத்தை பொலிவாக்கும் சீரம் மற்றும் கிரீம்கள்."
      },
      "image": "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-hair-body",
      "name": {
        "en": "Botanical Hair & Body Care",
        "si": "හිසකෙස් සහ ශරීර සත්කාර",
        "ta": "கூந்தல் மற்றும் உடல் பராமரிப்பு"
      },
      "description": {
        "en": "Rosemary scalp tonics and exfoliating coconut sea salt body polishes.",
        "si": "කෙස් වර්ධනයට සහ සමේ පැහැපත් බවට සත්කාර.",
        "ta": "கூந்தல் வளர்ச்சி மற்றும் உடல் அழகு பொருட்கள்."
      },
      "image": "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-clean-lip-care",
      "name": {
        "en": "Natural Lip Butters & Balms",
        "si": "ස්වාභාවික තොල් ආලේපන",
        "ta": "இயற்கை லிப் பாம் வகைகள்"
      },
      "description": {
        "en": "Beeswax and virgin coconut hydrating tinted lip butters.",
        "si": "මී ඉටි සහ පොල්තෙල් සාරය සහිත තොල් ආලේපන.",
        "ta": "இயற்கையான முறையில் ஈரப்பதமூட்டும் லிப் பாம்."
      },
      "image": "https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Ceylon Gotu Kola & 15% Vitamin C Glow Serum (30ml)",
        "si": "ගොටුකොළ සහ විටමින් C සීරම් (මිලි 30)",
        "ta": "வல்லாரை & வைட்டமின் C சீரம் (30ml)"
      },
      "description": {
        "en": "Triple botanical antioxidant complex with wild Gotu Kola extract, Kakadu Plum vitamin C, and hyaluronic acid.",
        "si": "සමේ ලප කැළැල් මකා දීප්තිමත් බවක් ගෙනෙන ස්වාභාවික සීරම්.",
        "ta": "முகப்பரு தழும்புகளை நீக்கி சருமத்திற்கு பொலிவு தரும் சீரம்."
      },
      "price": 2450,
      "discountPrice": 2250,
      "stock": 65,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80",
      "attributes": "Actives: 15% Ethyl Ascorbic Acid + Centella Asiatica | Volume: 30ml | Skin: All Skin Types",
      "badges": "Best Seller",
      "weight": 0.15,
      "variants": [
        {
          "sku": "BC-SER-30ML",
          "name": "30ml Glass Dropper",
          "price": 2250,
          "stock": 40
        },
        {
          "sku": "BC-SER-50ML",
          "name": "50ml Value Dropper",
          "price": 3400,
          "stock": 25
        }
      ]
    },
    {
      "name": {
        "en": "Rosemary & Neelibhringadi Herbal Hair Strengthening Elixir (100ml)",
        "si": "රෝස්මරී සහ නීලීභෘංගාදී හිසකෙස් තෙල් (මිලි 100)",
        "ta": "ரோஸ்மேரி மூலிகை கூந்தல் எண்ணெய் (100ml)"
      },
      "description": {
        "en": "Ayurvedic cold-pressed sesame oil slow-simmered with organic rosemary sprigs, amla and eclipta alba.",
        "si": "කෙස් ගැලවී යාම පාලනය කර හිසකෙස් වර්ධනය වේගවත් කරන තෙල්.",
        "ta": "கூந்தல் உதிர்வை தடுத்து அடர்த்தியாக வளர உதவும் பாரம்பரிய எண்ணெய்."
      },
      "price": 1980,
      "discountPrice": 1850,
      "stock": 50,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80",
      "attributes": "Key Botanicals: Rosemary Oil, Bhringraj, Amla | Volume: 100ml | Type: Scalp & Root Tonic",
      "badges": "Hair Revival",
      "weight": 0.22,
      "variants": [
        {
          "sku": "BC-OIL-100ML",
          "name": "100ml Dropper Bottle",
          "price": 1850,
          "stock": 30
        },
        {
          "sku": "BC-OIL-200ML",
          "name": "200ml Family Pump",
          "price": 3200,
          "stock": 20
        }
      ]
    },
    {
      "name": {
        "en": "Wild Rosehip & Virgin Coconut Hydrating Lip Butter (15g)",
        "si": "ස්වාභාවික රෝස්හිප් තොල් ආලේපනය (ග්‍රෑම් 15)",
        "ta": "ரோஸ்ஹிப் இயற்கை லிப் பாம் (15g)"
      },
      "description": {
        "en": "Soothing raw forest beeswax and unrefined coconut butter for chapped dry lips.",
        "si": "වියළි තොල් සිනිඳු කරන ස්වාභාවික රෝස සහ මී ඉටි ආලේපනය.",
        "ta": "உதடுகளுக்கு இயற்கை நிறம் மற்றும் ஈரப்பதம் தரும் லிப் பாம்."
      },
      "price": 720,
      "discountPrice": 650,
      "stock": 80,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=800&q=80",
      "attributes": "Formula: Forest Beeswax, Rosehip Oil | Weight: 15g Aluminium Tin",
      "badges": "Clean Beauty",
      "weight": 0.05,
      "variants": [
        {
          "sku": "BC-LIP-ROSE",
          "name": "15g Rose Bloom Tint",
          "price": 650,
          "stock": 45
        },
        {
          "sku": "BC-LIP-VAN",
          "name": "15g Spiced Vanilla Clear",
          "price": 650,
          "stock": 35
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "GLOW10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 3000,
      "description": "10% off pure botanical cosmetics"
    }
  ]
};
