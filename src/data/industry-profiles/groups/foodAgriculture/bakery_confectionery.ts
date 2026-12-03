import { IndustryProfile } from "../../types";

export const bakery_confectioneryProfile: IndustryProfile = {
  "id": "bakery_confectionery",
  "group": "FOOD & AGRICULTURE",
  "groupName": {
    "en": "Food & Agriculture",
    "si": "ආහාර සහ කෘෂිකර්මාන්තය",
    "ta": "உணவு & விவசாயம்"
  },
  "name": {
    "en": "Bakery & Confectionery",
    "si": "බේකරි සහ රසකැවිලි (Bakery & Confectionery)",
    "ta": "பேக்கரி மற்றும் இனிப்புகள்"
  },
  "description": {
    "en": "Artisan celebration cakes, rustic sourdough bread, pastries, cookies and handcrafted chocolates.",
    "si": "කේක්, පාන්, පේස්ට්‍රි, කුකීස් සහ චොකලට් වර්ග.",
    "ta": "கேக்குகள், ரொட்டிகள், இனிப்புகள் மற்றும் கைவினை சாக்லேட்டுகள்."
  },
  "iconName": "Utensils",
  "defaultUnit": "items",
  "workflowType": "ecommerce",
  "pricingModel": "Size, Weight & Custom Decor Addons",
  "inventoryModel": "Daily Oven Batch & Preorder Slot Scheduling",
  "shippingOrBookingWorkflow": "Same-Day Insulated Chilled Dispatch",
  "attributes": [
    {
      "key": "size",
      "label": {
        "en": "Cake Size / Weight",
        "si": "ප්‍රමාණය / බර",
        "ta": "அளவு / எடை"
      },
      "type": "select",
      "options": [
        "500g (Serves 4-6)",
        "1kg (Serves 8-12)",
        "1.5kg (Serves 14-18)",
        "2kg (Serves 20-25)"
      ]
    },
    {
      "key": "flavor",
      "label": {
        "en": "Flavor Profile",
        "si": "රස වර්ගය",
        "ta": "சுவை"
      },
      "type": "select",
      "options": [
        "Belgian Dark Chocolate Ganache",
        "Red Velvet Cream Cheese",
        "Passion Fruit & White Chocolate",
        "Classic Ceylon Ribbon with Butter Icing",
        "Artisan Sourdough Plain"
      ]
    },
    {
      "key": "customization",
      "label": {
        "en": "Piped Message / Inscription",
        "si": "කේක් එක මත ලියන සුබපැතුම",
        "ta": "வாழ்த்து செய்தி"
      },
      "type": "text",
      "placeholder": "e.g. Happy 30th Birthday Kasun!"
    },
    {
      "key": "preorder",
      "label": {
        "en": "Lead Time / Delivery Slot",
        "si": "කල්තියා ඇණවුම් කිරීම",
        "ta": "முன்பதிவு நேரம்"
      },
      "type": "select",
      "options": [
        "Baked Daily (Same Day Dispatch)",
        "24 Hours Advance Notice",
        "48 Hours Bespoke Custom Decor"
      ]
    }
  ],
  "heroBadge": {
    "en": "Fresh Daily Oven Bakes & Artisan Island Chocolates",
    "si": "දිනපතා නැවුම්ව පිළිස්සූ බේකරි නිෂ්පාදන සහ චොකලට්",
    "ta": "அன்றாடம் சுடப்பட்ட புதிய கேக்குகள் மற்றும் இனிப்புகள்"
  },
  "heroSlogan": {
    "en": "Artisan Belgian Chocolate Cakes, Slow-Fermented Sourdough & Island Sweets",
    "si": "රසවත් චොකලට් කේක්, සෝඩෝ පාන් සහ අතුරුපස වර්ග",
    "ta": "சுவையான சாக்லேட் கேக்குகள் மற்றும் இயற்கை ரொட்டிகள்"
  },
  "heroSubtext": {
    "en": "Crafted with premium European butter, real Belgian cocoa, and 36-hour wild yeast fermentations. No artificial preservatives.",
    "si": "පිරිසිදු බටර් සහ ස්වාභාවික අමුද්‍රව්‍ය පමණක් යොදාගනිමින් නිපදවනු ලබයි.",
    "ta": "இயற்கையான முறையில் சுடப்படும் ஆரோக்கியமான பேக்கரி உணவுகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-celebration-cakes",
      "name": {
        "en": "Celebration Cakes & Gateaux",
        "si": "උත්සව කේක් සහ ගෙටෝ",
        "ta": "கேக் வகைகள்"
      },
      "description": {
        "en": "Handcrafted layered birthday cakes, cheesecakes and chocolate gateaux.",
        "si": "උපන්දින සහ විශේෂ උත්සව සඳහා විශේෂ කේක්.",
        "ta": "பிறந்தநாள் மற்றும் விசேட கொண்டாட்டங்களுக்கான கேக்குகள்."
      },
      "image": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-artisan-breads",
      "name": {
        "en": "Rustic Sourdough & Hearth Breads",
        "si": "සෝඩෝ සහ නැවුම් පාන් වර්ග",
        "ta": "ரொட்டி வகைகள்"
      },
      "description": {
        "en": "Wild-yeast fermented crusty batards, baguettes and brioche buns.",
        "si": "ස්වාභාවික ඊස්ට් මගින් පැය 36ක් පැසවා පිලිස්සූ සෝඩෝ පාන්.",
        "ta": "பாரம்பரிய முறையில் சுடப்பட்ட மொறுமொறுப்பான ரொட்டிகள்."
      },
      "image": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-truffles-sweets",
      "name": {
        "en": "Artisan Chocolates & Truffles",
        "si": "චොකලට් සහ ට්‍රෆල් වර්ග",
        "ta": "சாக்லேட்டுகள்"
      },
      "description": {
        "en": "Single-origin dark chocolate bonbons and Ceylon kithul pralines.",
        "si": "සිලෝන් කිතුල් රසැති අත්කම් චොකලට් සහ ට්‍රෆල්ස්.",
        "ta": "சுவையான கைவினை சாக்லேட்டுகள் மற்றும் இனிப்புகள்."
      },
      "image": "https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Belgian Dark Chocolate Decadence Gateau (1kg)",
        "si": "බෙල්ජියන් ඩාර්ක් චොකලට් කේක් (කිලෝ 1)",
        "ta": "பெல்ஜியன் டார்க் சாக்லேட் கேக் (1kg)"
      },
      "description": {
        "en": "Three layers of moist chocolate sponge infused with rich 70% dark Belgian ganache.",
        "si": "70% ඩාර්ක් චොකලට් ගානෑෂ් තවරා සැකසූ රසවත් චොකලට් කේක්.",
        "ta": "மூன்று அடுக்குகள் கொண்ட சுவையான டார்க் சாக்லேட் கேக்."
      },
      "price": 4800,
      "discountPrice": 4500,
      "stock": 20,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80",
      "attributes": "Size: 1kg (Serves 8-10) | Cocoa: 70% Belgian Callebaut | Lead Time: 24h Notice",
      "badges": "Signature Cake",
      "weight": 1.2,
      "variants": [
        {
          "sku": "BAK-CHO-500G",
          "name": "500g Petit Gateau",
          "price": 2400,
          "stock": 10
        },
        {
          "sku": "BAK-CHO-1KG",
          "name": "1kg Full Gateau",
          "price": 4500,
          "stock": 15
        },
        {
          "sku": "BAK-CHO-15KG",
          "name": "1.5kg Party Gateau",
          "price": 6400,
          "stock": 8
        }
      ]
    },
    {
      "name": {
        "en": "Country Artisan Rustic Sourdough Loaf (750g)",
        "si": "ගම්බද සෝඩෝ පාන් ගෙඩිය (ග්‍රෑම් 750)",
        "ta": "பாரம்பரிய சவடோ ரொட்டி (750g)"
      },
      "description": {
        "en": "36-hour cold fermented sourdough with a blistered crunchy crust and open custardy crumb.",
        "si": "පැය 36ක් පැසවා දැව උඳුනෙන් පිලිස්සූ සෞඛ්‍ය සම්පන්න සෝඩෝ පාන්.",
        "ta": "36 மணிநேரம் புளிக்க வைக்கப்பட்டு சுடப்பட்ட ஆரோக்கியமான ரொட்டி."
      },
      "price": 1150,
      "discountPrice": 1050,
      "stock": 35,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
      "attributes": "Fermentation: 36 Hours Wild Yeast | Weight: 750g | Flour: Stoneground Wholewheat",
      "badges": "Fresh Daily",
      "weight": 0.8,
      "variants": [
        {
          "sku": "BAK-SD-500G",
          "name": "500g Regular Loaf",
          "price": 750,
          "stock": 20
        },
        {
          "sku": "BAK-SD-750G",
          "name": "750g Large Boule",
          "price": 1050,
          "stock": 25
        }
      ]
    },
    {
      "name": {
        "en": "Single-Origin Ceylon Dark Chocolate Truffles (Box of 12)",
        "si": "ලංකා ඩාර්ක් චොකලට් ට්‍රෆල්ස් (12 පෙට්ටිය)",
        "ta": "டார்க் சாக்லேட் டிரஃபிள்ஸ் (12 பெட்டி)"
      },
      "description": {
        "en": "Hand-rolled ganache truffles coated in raw cocoa nibs and toasted coconut flakes.",
        "si": "පිරිසිදු කොකෝවා කුඩු සහ කර කළ පොල් තැවරූ රසවත් චොකලට් ට්‍රෆල්ස්.",
        "ta": "கையால் செய்யப்பட்ட மிக உயர்ந்த தரமான சாக்லேட் டிரஃபிள்ஸ்."
      },
      "price": 2850,
      "discountPrice": 2650,
      "stock": 40,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=800&q=80",
      "attributes": "Box Count: 12 Truffles | Cocoa: 65% Single Origin | Packaging: Gold Foil Gift Box",
      "badges": "Artisan Confection",
      "weight": 0.35,
      "variants": [
        {
          "sku": "BAK-TRF-6",
          "name": "Box of 6 Truffles",
          "price": 1400,
          "stock": 20
        },
        {
          "sku": "BAK-TRF-12",
          "name": "Box of 12 Truffles",
          "price": 2650,
          "stock": 30
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "SWEETTOOTH",
      "discountType": "fixed",
      "discountValue": 500,
      "minOrderValue": 3500,
      "description": "LKR 500 off artisan celebration cakes"
    }
  ]
};
