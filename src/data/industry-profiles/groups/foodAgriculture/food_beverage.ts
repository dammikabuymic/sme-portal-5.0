import { IndustryProfile } from "../../types";

export const food_beverageProfile: IndustryProfile = {
  "id": "food_beverage",
  "group": "FOOD & AGRICULTURE",
  "groupName": {
    "en": "Food & Agriculture",
    "si": "ආහාර සහ කෘෂිකර්මාන්තය",
    "ta": "உணவு & விவசாயம்"
  },
  "name": {
    "en": "Food & Beverage Manufacturing",
    "si": "ආහාර සහ පාන නිෂ්පාදනය (Food & Beverage)",
    "ta": "உணவு மற்றும் பான உற்பத்தி"
  },
  "description": {
    "en": "Processed foods, snacks, beverages, sauces, juices and packaged culinary pantry goods.",
    "si": "සකස් කළ ආහාර, කෙටි ආහාර, පාන වර්ග, සෝස්, යුෂ සහ ඇසුරුම් කළ කෑම වර්ග.",
    "ta": "பதப்படுத்தப்பட்ட உணவுகள், தின்பண்டங்கள், பானங்கள் மற்றும் உணவு பொருட்கள்."
  },
  "iconName": "Utensils",
  "defaultUnit": "packs",
  "workflowType": "ecommerce",
  "pricingModel": "Fixed Unit Price & Volume Discounts",
  "inventoryModel": "Stock Batch & Expiry Tracking",
  "shippingOrBookingWorkflow": "Ambient & Temperature-Controlled Courier",
  "attributes": [
    {
      "key": "ingredients",
      "label": {
        "en": "Key Ingredients",
        "si": "ප්‍රධාන අමුද්‍රව්‍ය",
        "ta": "முக்கிய பொருட்கள்"
      },
      "type": "text",
      "placeholder": "e.g. Pure cane sugar, mango pulp, pectin"
    },
    {
      "key": "weight",
      "label": {
        "en": "Net Weight / Volume",
        "si": "ශුද්ධ බර / පරිමාව",
        "ta": "நிகர எடை / அளவு"
      },
      "type": "text",
      "placeholder": "e.g. 350ml, 500g, 1L"
    },
    {
      "key": "expiry",
      "label": {
        "en": "Shelf Life / Expiry",
        "si": "කල්ඉකුත්වීමේ කාලය",
        "ta": "காலாவதி காலம்"
      },
      "type": "text",
      "placeholder": "e.g. 12 Months from MFG"
    },
    {
      "key": "batch",
      "label": {
        "en": "Batch / Lot No",
        "si": "කාණ්ඩ අංකය",
        "ta": "தொகுதி எண்"
      },
      "type": "text",
      "placeholder": "e.g. LOT-FB-2026-08"
    },
    {
      "key": "nutrition",
      "label": {
        "en": "Nutritional Info",
        "si": "පෝෂණ තොරතුරු",
        "ta": "ஊட்டச்சத்து விபரம்"
      },
      "type": "text",
      "placeholder": "e.g. Energy: 120kcal, Sugars: 12g"
    },
    {
      "key": "variants",
      "label": {
        "en": "Packaging Variant",
        "si": "ඇසුරුම් ප්‍රභේදය",
        "ta": "பேக்கேஜிங் வகை"
      },
      "type": "select",
      "options": [
        "Glass Bottle",
        "Tetra Pak",
        "Tin Can",
        "Pouch Pack"
      ]
    }
  ],
  "heroBadge": {
    "en": "Fresh Artisan Culinary & Island Gourmet Delicacies",
    "si": "නැවුම් බේකරි නිෂ්පාදන සහ රසවත් ලාංකේය ආහාර",
    "ta": "புதிய பேக்கரி மற்றும் சுவையான இலங்கை உணவுகள்"
  },
  "heroSlogan": {
    "en": "Authentic Sri Lankan Culinary Treats, Savory Snacks & Pure Tropical Drinks",
    "si": "දිවයින පුරා නැවුම්ව බෙදාහරින රසවත් ආහාර සහ පාන වර්ග",
    "ta": "இலங்கையின் பாரம்பரிய சுவையான உணவுகள் மற்றும் பானங்கள்"
  },
  "heroSubtext": {
    "en": "Manufactured with strict food-grade hygiene standards, pure natural ingredients, and certified quality controls.",
    "si": "ස්වාභාවික දේශීය අමුද්‍රව්‍ය භාවිතයෙන් දිනපතා සනීපාරක්‍ෂිතව පිළියෙල කරනු ලබයි.",
    "ta": "இயற்கையான உள்ளூர் பொருட்களைக் கொண்டு சுகாதார தரத்துடன் தயாரிக்கப்படுகிறது."
  },
  "sampleCategories": [
    {
      "id": "cat-tropical-beverages",
      "name": {
        "en": "Tropical Juices & Fruit Nectars",
        "si": "නිවර්තන පළතුරු යුෂ සහ පාන",
        "ta": "பழச்சாறுகள் மற்றும் பானங்கள்"
      },
      "description": {
        "en": "Cold pressed passion fruit, woodapple, and mango nectars with zero artificial flavors.",
        "si": "පැෂන්, දිවුල් සහ අඹ ස්වාභාවික පළතුරු බීම.",
        "ta": "இயற்கையான மாம்பழம் மற்றும் பழச்சாறுகள்."
      },
      "image": "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-chutneys-sauces",
      "name": {
        "en": "Gourmet Sauces & Island Chutneys",
        "si": "රසවත් සෝස් සහ අච්චාරු වර්ග",
        "ta": "சுவையான சாஸ் மற்றும் ஊறுகாய்கள்"
      },
      "description": {
        "en": "Traditional date lime chutneys, chili garlic crisps, and spiced preserves.",
        "si": "දෙහි අච්චාරු, මිරිස් සම්බෝල සහ රසවත් චට්නි වර්ග.",
        "ta": "பாரம்பரிய எலுமிச்சை ஊறுகாய் மற்றும் சட்னிகள்."
      },
      "image": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-artisan-snacks",
      "name": {
        "en": "Artisan Crisps & Savory Snacks",
        "si": "සුවිශේෂී කෙටි ආහාර සහ බයිට්ස්",
        "ta": "சுவையான தின்பண்டங்கள்"
      },
      "description": {
        "en": "Handcrafted cassava chips, roasted spiced cashews and traditional savory treats.",
        "si": "අල පෙති, බැදපු කජු සහ රසවත් මුරුක්කු.",
        "ta": "மரவள்ளிக்கிழங்கு மற்றும் வறுத்த முந்திரி."
      },
      "image": "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Artisan Woodapple & Honey Cordial (750ml)",
        "si": "දිවුල් සහ මී පැණි කෝඩියල් (මිලි 750)",
        "ta": "விளம்பழ தேன் பானம் (750 மி.லி)"
      },
      "description": {
        "en": "Natural ripe woodapple pulp blended with forest bee honey. Refreshing, digestive and 100% natural.",
        "si": "ස්වාභාවික ඉදුණු දිවුල් සහ මී පැණි එකතුවෙන් සකසන ලද ප්‍රණීත පානය.",
        "ta": "இயற்கையான விளம்பழம் மற்றும் தேன் கலந்த ஆரோக்கிய பானம்."
      },
      "price": 950,
      "discountPrice": 850,
      "stock": 60,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80",
      "attributes": "Volume: 750ml | Ingredients: Woodapple, Bee Honey, Cane Sugar | Shelf Life: 12 Months",
      "badges": "Best Seller",
      "weight": 0.85,
      "variants": [
        {
          "sku": "FB-WA-750ML",
          "name": "750ml Glass Bottle",
          "price": 850,
          "stock": 40
        },
        {
          "sku": "FB-WA-1000ML",
          "name": "1000ml Family Bottle",
          "price": 1100,
          "stock": 20
        }
      ]
    },
    {
      "name": {
        "en": "Fiery Ceylon Chili Garlic Crisp (250g)",
        "si": "සැර මිරිස් සුදුළූණු ක්‍රිස්ප් (ග්‍රෑම් 250)",
        "ta": "காரமான மிளகாய் பூண்டு மொறுமொறுப்பு (250g)"
      },
      "description": {
        "en": "Slow-fried shallots, crunchy garlic flakes, and bird's eye chili steeped in aromatic sesame oil.",
        "si": "රන්වන් පැහැයට බැදපු සුදුළූණු සහ කොච්චි මිරිස් අඩංගු රසවත් මිශ්‍රණය.",
        "ta": "வறுத்த பூண்டு மற்றும் மிளகாய் கலந்த சுவை மிகுந்த சாஸ்."
      },
      "price": 1250,
      "discountPrice": 1100,
      "stock": 45,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
      "attributes": "Weight: 250g | Heat Level: Extra Hot | Packaging: Sealed Glass Jar | Expiry: 9 Months",
      "badges": "Chef Special",
      "weight": 0.35,
      "variants": [
        {
          "sku": "FB-CGC-250G",
          "name": "250g Glass Jar",
          "price": 1100,
          "stock": 30
        },
        {
          "sku": "FB-CGC-500G",
          "name": "500g Value Tub",
          "price": 2050,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Roasted Coconut & Salted Spiced Cashews (150g)",
        "si": "බැදපු කජු සහ පොල් කැබලි (ග්‍රෑම් 150)",
        "ta": "வறுத்த முந்திரி மற்றும் தேங்காய் (150g)"
      },
      "description": {
        "en": "Jumbo local cashews oven roasted with toasted coconut curls, sea salt, and curry leaves.",
        "si": "කරපිංචා සහ මුහුදු ලුණු මිශ්‍ර කර උඳුනෙන් බැදගත් රසවත් කජු.",
        "ta": "கறிவேப்பிலை மற்றும் உப்புடன் வறுத்த சுவையான முந்திரி."
      },
      "price": 1450,
      "discountPrice": 1300,
      "stock": 50,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=800&q=80",
      "attributes": "Weight: 150g | Processing: Oven Roasted | Expiry: 6 Months | Packaging: Nitrogen Flushed Zip Pouch",
      "badges": "Gourmet Snack",
      "weight": 0.2,
      "variants": [
        {
          "sku": "FB-CSH-150G",
          "name": "150g Zip Pouch",
          "price": 1300,
          "stock": 30
        },
        {
          "sku": "FB-CSH-300G",
          "name": "300g Gift Tin",
          "price": 2450,
          "stock": 20
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "GOURMET10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 2000,
      "description": "10% off artisanal island delicacies"
    }
  ]
};
