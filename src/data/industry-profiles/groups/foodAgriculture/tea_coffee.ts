import { IndustryProfile } from "../../types";

export const tea_coffeeProfile: IndustryProfile = {
  "id": "tea_coffee",
  "group": "FOOD & AGRICULTURE",
  "groupName": {
    "en": "Food & Agriculture",
    "si": "ආහාර සහ කෘෂිකර්මාන්තය",
    "ta": "உணவு & விவசாயம்"
  },
  "name": {
    "en": "Tea, Coffee & Specialty Beverages",
    "si": "තේ, කෝපි සහ විශේෂිත පාන (Tea & Coffee)",
    "ta": "தேயிலை, காபி மற்றும் சிறப்பு பானங்கள்"
  },
  "description": {
    "en": "Single origin Ceylon black tea, hand-crafted green tea, artisan highland roasted coffee and herbal infusions.",
    "si": "සිලෝන් කළු තේ, හරිත තේ, උඩරට කෝපි සහ ඖෂධීය පාන වර්ග.",
    "ta": "சிலோன் பிளாக் டீ, கிரீன் டீ, உயர்தர காபி மற்றும் மூலிகை பானங்கள்."
  },
  "iconName": "Utensils",
  "defaultUnit": "tins",
  "workflowType": "ecommerce",
  "pricingModel": "Grade & Weight Based Tiered Pricing",
  "inventoryModel": "Elevation & Estate Lot Tracking",
  "shippingOrBookingWorkflow": "Aroma-Sealed Express Courier",
  "attributes": [
    {
      "key": "grade",
      "label": {
        "en": "Tea / Coffee Grade",
        "si": "තේ / කෝපි ශ්‍රේණිය",
        "ta": "தரம்"
      },
      "type": "select",
      "options": [
        "OP (Orange Pekoe)",
        "BOP (Broken Orange Pekoe)",
        "Silver Tips (White Tea)",
        "Arabica Peaberry Whole Beans",
        "Medium Roast Ground"
      ]
    },
    {
      "key": "origin",
      "label": {
        "en": "Growing Region / Elevation",
        "si": "වගා කළ කලාපය",
        "ta": "வளர்ந்த இடம்"
      },
      "type": "select",
      "options": [
        "Nuwara Eliya (6,000+ ft High Grown)",
        "Dimbula (Valley Mist)",
        "Uva (High Elevation)",
        "Kandy (Mid Grown)",
        "Kotmale Highland Valley"
      ]
    },
    {
      "key": "weight",
      "label": {
        "en": "Weight / Pack Size",
        "si": "ශුද්ධ බර",
        "ta": "நிகர எடை"
      },
      "type": "select",
      "options": [
        "100g Airtight Tin",
        "250g Foil Pouch",
        "500g Master Caddy",
        "1kg Wholesale Bag"
      ]
    },
    {
      "key": "blend",
      "label": {
        "en": "Blend Type",
        "si": "මිශ්‍රණ වර්ගය",
        "ta": "கலவை"
      },
      "type": "text",
      "placeholder": "e.g. 100% Pure Single Estate Unblended"
    },
    {
      "key": "packaging",
      "label": {
        "en": "Packaging Style",
        "si": "ඇසුරුම් විලාසය",
        "ta": "பேக்கேஜிங் முறை"
      },
      "type": "select",
      "options": [
        "Tin Caddy with Inner Foil",
        "Eco Kraft Foil Zipper",
        "Luxury Wooden Gift Chest"
      ]
    }
  ],
  "heroBadge": {
    "en": "Pure Single-Origin Ceylon Highlands & Mountain Terroirs",
    "si": "උඩරට කඳුකරයේ පිරිසිදු සිලෝන් තේ සහ කෝපි",
    "ta": "இலங்கை மலைப்பகுதிகளின் தூய தேயிலை மற்றும் காபி"
  },
  "heroSlogan": {
    "en": "Hand-Picked High Grown Broken Orange Pekoe & Artisan Ceylon Arabica",
    "si": "නුවරඑළියේ අතින් නෙළූ උසස්ම තත්ත්වයේ තේ දළු සහ බැදපු කෝපි",
    "ta": "கையால் பறிக்கப்பட்ட மிக உயர்ந்த தரமான சிலோன் தேயிலை"
  },
  "heroSubtext": {
    "en": "Grown above 6,000 feet in cloud forests, capturing subtle floral notes, amber liquor, and antioxidant catechins.",
    "si": "පිරිසිදු කඳුකර පරිසරයේ වැවෙන ඉහළම ගුණාත්මක තේ සහ කෝපි අත්දැකීම.",
    "ta": "இயற்கையான மலைப்பகுதியில் விளையும் பிரீமியம் தர பானங்கள்."
  },
  "sampleCategories": [
    {
      "id": "cat-single-estate-tea",
      "name": {
        "en": "Single Estate Ceylon Teas",
        "si": "තනි වතු සිලෝන් තේ",
        "ta": "சிலோன் தேயிலை வகைகள்"
      },
      "description": {
        "en": "High grown black, green, and rare white teas from legendary estates.",
        "si": "පැරණි තේ වතුවලින් නෙළාගත් කළු, කොළ සහ සුදු තේ.",
        "ta": "பாரம்பரிய தோட்டங்களின் பிளாக், கிரீன் மற்றும் ஒயிட் டீ."
      },
      "image": "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-highland-coffee",
      "name": {
        "en": "Highland Specialty Coffees",
        "si": "උඩරට විශේෂිත කෝපි",
        "ta": "மலைப்பகுதி காபி வகைகள்"
      },
      "description": {
        "en": "Small-batch shade-grown Arabica roasted to medium perfection.",
        "si": "සෙවණේ වැවුණු අරාබිකා කෝපි ඇට මධ්‍යම ප්‍රමාණයට බැද සකස් කළ.",
        "ta": "நிழலில் வளர்ந்த அரபிகா காபி கொட்டைகள்."
      },
      "image": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-botanical-infusions",
      "name": {
        "en": "Herbal & Botanical Infusions",
        "si": "ඖෂධීය පාන වර්ග",
        "ta": "மூலிகை தேநீர்"
      },
      "description": {
        "en": "Caffeine-free lemongrass, ginger, and blue lotus wellness blends.",
        "si": "කැෆේන් රහිත සේර, ඉඟුරු සහ නිල් මානෙල් පාන.",
        "ta": "எலுமிச்சம்பில் மற்றும் இஞ்சி கலந்த ஆரோக்கிய மூலிகை டீ."
      },
      "image": "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Nuwara Eliya Broken Orange Pekoe (250g)",
        "si": "නුවරඑළිය බ්‍රෝකන් ඔරේන්ජ් පෙකෝ (ග්‍රෑම් 250)",
        "ta": "நுவரெலியா புரோக்கன் ஆரஞ்ச் பெக்கோ (250g)"
      },
      "description": {
        "en": "Brisk golden cup known as the Champagne of Ceylon teas. Grown at 6,200ft above sea level.",
        "si": "සිලෝන් තේ අතරින් ඉහළම පැසසුම් ලත් රන්වන් පැහැති රසවත් නුවරඑළිය තේ.",
        "ta": "தங்க நிறத்தில் சுவை தரும் பிரசித்தி பெற்ற நுவரெலியா தேயிலை."
      },
      "price": 1850,
      "discountPrice": 1650,
      "stock": 80,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
      "attributes": "Grade: BOP | Elevation: 6,200ft | Origin: Nuwara Eliya | Weight: 250g | Tasting Notes: Jasmine, Citrus",
      "badges": "High Grown Premium",
      "weight": 0.35,
      "variants": [
        {
          "sku": "TC-NE-BOP-100G",
          "name": "100g Airtight Tin",
          "price": 850,
          "stock": 40
        },
        {
          "sku": "TC-NE-BOP-250G",
          "name": "250g Foil Zipper Caddy",
          "price": 1650,
          "stock": 50
        },
        {
          "sku": "TC-NE-BOP-500G",
          "name": "500g Master Caddy",
          "price": 3100,
          "stock": 20
        }
      ]
    },
    {
      "name": {
        "en": "Royal Handunugoda Silver Tips White Tea (50g)",
        "si": "සිල්වර් ටිප්ස් සුදු තේ (ග්‍රෑම් 50)",
        "ta": "சில்வர் டிப்ஸ் வெள்ளை தேயிலை (50g)"
      },
      "description": {
        "en": "Untouched by human hands. Sun-cured velvet buds rich in polyphenols and delicate sweetness.",
        "si": "අතින් නොඅල්ලා සූර්යාලෝකයෙන් වේළාගන්නා අතිශය දුර්ලභ සුදු තේ.",
        "ta": "கைகளால் தொடப்படாமல் சூரிய ஒளியில் உலர்த்தப்பட்ட மிக அரிய வெள்ளை தேநீர்."
      },
      "price": 5200,
      "discountPrice": 4800,
      "stock": 35,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1597481499750-3e6b22637e12?auto=format&fit=crop&w=800&q=80",
      "attributes": "Grade: 100% Silver Tips | Processing: Sun Air Dried | Caffeine: Low | Weight: 50g Glass Canister",
      "badges": "Ultra Rare",
      "weight": 0.2,
      "variants": [
        {
          "sku": "TC-ST-30G",
          "name": "30g Miniature Tin",
          "price": 3200,
          "stock": 20
        },
        {
          "sku": "TC-ST-50G",
          "name": "50g Luxury Wooden Box",
          "price": 4800,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Kotmale Highland Arabica Whole Beans (500g)",
        "si": "කොත්මලේ උඩරට අරාබිකා කෝපි ඇට (ග්‍රෑම් 500)",
        "ta": "கொத்மலை அரபிகா காபி கொட்டைகள் (500g)"
      },
      "description": {
        "en": "Slow-roasted mountain coffee beans with rich dark cocoa aroma and nutty caramel finish.",
        "si": "කොත්මලා නිම්නයේ උසස් කෝපි ඇට මධ්‍යම ප්‍රමාණයට බැදගත් ප්‍රණීත කෝපි.",
        "ta": "கொக்கோ மற்றும் கேரமல் சுவையுடன் வறுத்த மலைப்பகுதி அரபிகா காபி."
      },
      "price": 3200,
      "discountPrice": 2950,
      "stock": 45,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
      "attributes": "Variety: 100% Arabica | Roast: Medium Dark | Weight: 500g | Valve: Degassing Valve Pack",
      "badges": "Artisan Roast",
      "weight": 0.55,
      "variants": [
        {
          "sku": "TC-KT-BEAN-250G",
          "name": "250g Whole Beans",
          "price": 1600,
          "stock": 25
        },
        {
          "sku": "TC-KT-BEAN-500G",
          "name": "500g Whole Beans",
          "price": 2950,
          "stock": 20
        },
        {
          "sku": "TC-KT-GRND-500G",
          "name": "500g Medium Drip Ground",
          "price": 2950,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Ceylon Organic Lemongrass & Ginger Infusion (20 Bags)",
        "si": "කාබනික සේර සහ ඉඟුරු පානය (බෑග් 20)",
        "ta": "ஆர்கானிக் எலுமிச்சம்பில் & இஞ்சி மூலிகை தேநீர் (20 பைகள்)"
      },
      "description": {
        "en": "Zesty lemongrass blended with fiery hot country ginger. Pure refreshing digestive herbal elixir.",
        "si": "නැවුම් සේර සහ දේශීය ඉඟුරු එකතුවෙන් සැකසූ සුවදායී පානය.",
        "ta": "செரிமானத்தை தூண்டும் புத்துணர்ச்சியூட்டும் இஞ்சி மூலிகை தேநீர்."
      },
      "price": 850,
      "discountPrice": 750,
      "stock": 90,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80",
      "attributes": "Form: Pyramid Teabags | Ingredients: Organic Lemongrass, Sun-Dried Ginger | Count: 20 Bags",
      "badges": "Digestive Health",
      "weight": 0.15,
      "variants": [
        {
          "sku": "TC-LMG-20TB",
          "name": "Box of 20 Pyramid Bags",
          "price": 750,
          "stock": 60
        },
        {
          "sku": "TC-LMG-50TB",
          "name": "Economy Pack of 50 Bags",
          "price": 1600,
          "stock": 30
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "TEALOVER",
      "discountType": "percentage",
      "discountValue": 15,
      "minOrderValue": 3000,
      "description": "15% off authentic highland Ceylon teas & coffees"
    }
  ]
};
