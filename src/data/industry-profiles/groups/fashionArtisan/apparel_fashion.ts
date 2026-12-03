import { IndustryProfile } from "../../types";

export const apparel_fashionProfile: IndustryProfile = {
  "id": "apparel_fashion",
  "group": "FASHION & ARTISAN",
  "groupName": {
    "en": "Fashion & Artisan",
    "si": "විලාසිතා සහ අත්කම් භාණ්ඩ",
    "ta": "ஆடை & கைவினை"
  },
  "name": {
    "en": "Apparel & Fashion",
    "si": "ඇඟලුම් සහ විලාසිතා (Apparel & Fashion)",
    "ta": "ஆடை மற்றும் பேஷன்"
  },
  "description": {
    "en": "Men's and women's clothing, breathable linen shirts, handcrafted silk batik dresses and resort wear.",
    "si": "කාන්තා හා පිරිමි ඇඟලුම්, ලිනන් කමිස, සිල්ක් බතික් ඇඳුම් සහ නිවාඩු නිකේතන විලාසිතා.",
    "ta": "ஆண்கள் மற்றும் பெண்களுக்கான ஆடைகள், லினன் சட்டைகள், சில்க் பாடிக் உடைகள்."
  },
  "iconName": "Shirt",
  "defaultUnit": "pcs",
  "workflowType": "ecommerce",
  "pricingModel": "Size / Fabric Tiered Variants",
  "inventoryModel": "SKU Matrix (Color x Size Combination)",
  "shippingOrBookingWorkflow": "Standard Garment Courier Pouch",
  "attributes": [
    {
      "key": "size",
      "label": {
        "en": "Size Options",
        "si": "ප්‍රමාණය",
        "ta": "அளவு"
      },
      "type": "select",
      "options": [
        "XS",
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ]
    },
    {
      "key": "color",
      "label": {
        "en": "Colorway",
        "si": "වර්ණය",
        "ta": "நிறம்"
      },
      "type": "select",
      "options": [
        "Natural Oatmeal",
        "Indigo Blue",
        "Sage Green",
        "Terracotta Red",
        "Classic White",
        "Midnight Black"
      ]
    },
    {
      "key": "fabric",
      "label": {
        "en": "Fabric Material",
        "si": "රෙදි වර්ගය",
        "ta": "துணி வகை"
      },
      "type": "select",
      "options": [
        "100% Pure French Linen",
        "Handloom Cotton",
        "Pure Silk Batik",
        "Breathable Modal Blend"
      ]
    },
    {
      "key": "measurements",
      "label": {
        "en": "Fit / Cut",
        "si": "මෝස්තරය",
        "ta": "பொருத்தம்"
      },
      "type": "select",
      "options": [
        "Relaxed Resort Fit",
        "Tailored Slim Fit",
        "Oversized Drape",
        "Regular Fit"
      ]
    }
  ],
  "heroBadge": {
    "en": "Sustainable Island Resort Silhouettes & Artisan Handloom",
    "si": "ස්වාභාවික ලිනන් සහ අත්යන්ත්‍ර රෙදිපිළි විලාසිතා",
    "ta": "இயற்கை லினன் மற்றும் கைத்தறி ஆடைகள்"
  },
  "heroSlogan": {
    "en": "Pure French Linen Shirts, Hand-Waxed Silk Batik & Tailored Resort Wear",
    "si": "පිරිසිදු ලිනන් කමිස, සේද බතික් ගවුම් සහ නවීන විලාසිතා",
    "ta": "தூய லினன் சட்டைகள் மற்றும் கையால் செய்யப்பட்ட பாடிக் ஆடைகள்"
  },
  "heroSubtext": {
    "en": "Ethically stitched in Sri Lanka with breathable natural fibers tailored for tropical and temperate comfort.",
    "si": "සුවපහසු නිමාවකින් යුතුව ශ්‍රී ලංකාවේදී උසස් තත්ත්වයෙන් මසා නිමවන ලදී.",
    "ta": "இலங்கையில் தரமான முறையில் தயாரிக்கப்படும் சௌகரியமான ஆடைகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-linen-shirts",
      "name": {
        "en": "Linen Shirts & Tops",
        "si": "ලිනන් කමිස සහ ටොප්ස්",
        "ta": "லினன் சட்டைகள்"
      },
      "description": {
        "en": "Cuban collar and mandarin band shirts crafted from pure pre-washed linen.",
        "si": "පිරිසිදු ලිනන් රෙද්දෙන් මැසූ සැහැල්ලු කමිස.",
        "ta": "கோடைகாலத்திற்கு ஏற்ற தூய லினன் சட்டைகள்."
      },
      "image": "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-batik-dresses",
      "name": {
        "en": "Handcrafted Silk Batik Dresses",
        "si": "සේද බතික් ගවුම්",
        "ta": "பாடிக் உடைகள்"
      },
      "description": {
        "en": "Traditional wax-resist dyed resort maxi dresses and flowing wraps.",
        "si": "සාම්ප්‍රදායික බතික් ක්‍රමයට අතින් සායම් කළ සිල්ක් ගවුම්.",
        "ta": "கையால் வண்ணம் தீட்டப்பட்ட பாரம்பரிய பாடிக் உடைகள்."
      },
      "image": "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-trousers-sarongs",
      "name": {
        "en": "Tailored Chinos & Handloom Sarongs",
        "si": "චිනෝ කලිසම් සහ සරම්",
        "ta": "கால்சட்டைகள் மற்றும் சாரங்கள்"
      },
      "description": {
        "en": "Relaxed cotton chino trousers and artisan handloom woven sarongs.",
        "si": "සුවපහසු කපු කලිසම් සහ අත්යන්ත්‍ර සරම්.",
        "ta": "ஆண்கள் மற்றும் பெண்களுக்கான சௌகரியமான ஆடைகள்."
      },
      "image": "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Pure French Linen Relaxed Cuban Collar Shirt",
        "si": "පිරිසිදු ප්‍රංශ ලිනන් කියුබන් කොලර් කමිසය",
        "ta": "தூய லினன் கியூபன் காலர் சட்டை"
      },
      "description": {
        "en": "Pre-washed soft breathable linen with mother-of-pearl buttons. Perfect for coastal and smart-casual wear.",
        "si": "මුතු බෙලි බොත්තම් සහිත මෘදු ප්‍රංශ ලිනන් රෙද්දෙන් මැසූ කමිසය.",
        "ta": "முத்து சிப்பி பொத்தான்களுடன் கூடிய சௌகரியமான லினன் சட்டை."
      },
      "price": 5200,
      "discountPrice": 4800,
      "stock": 50,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80",
      "attributes": "Fabric: 100% French Flax Linen | Fit: Relaxed Fit | Buttons: Natural Mother of Pearl",
      "badges": "Summer Essential",
      "weight": 0.35,
      "variants": [
        {
          "sku": "APP-LIN-S-NVY",
          "name": "Size S / Navy Blue",
          "price": 4800,
          "stock": 15
        },
        {
          "sku": "APP-LIN-M-NVY",
          "name": "Size M / Navy Blue",
          "price": 4800,
          "stock": 20
        },
        {
          "sku": "APP-LIN-L-WHT",
          "name": "Size L / Classic White",
          "price": 4800,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Hand-Waxed Silk Batik Maxi Wrap Dress",
        "si": "අතින් සැකසූ සේද බතික් මැක්සි ගවුම",
        "ta": "கையால் செய்யப்பட்ட சில்க் பாடிக் மேக்ஸி ஆடை"
      },
      "description": {
        "en": "Individually hand-drawn floral motifs on pure habitai silk. Features an adjustable wrap waistline.",
        "si": "පිරිසිදු සිල්ක් රෙදි මත අතින් මෝස්තර ඇඳ සකස් කළ ගවුම.",
        "ta": "அழகிய பூ வேலைப்பாடுகள் கொண்ட நேர்த்தியான பட்டு பாடிக் ஆடை."
      },
      "price": 9800,
      "discountPrice": 8900,
      "stock": 25,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=800&q=80",
      "attributes": "Fabric: 100% Habotai Silk | Technique: Canting Wax Batik | Fit: Wrap Maxi Adjust",
      "badges": "Artisan Made",
      "weight": 0.45,
      "variants": [
        {
          "sku": "APP-BTK-S-EMR",
          "name": "Size S / Emerald Green",
          "price": 8900,
          "stock": 10
        },
        {
          "sku": "APP-BTK-M-EMR",
          "name": "Size M / Emerald Green",
          "price": 8900,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Tailored Cotton Chino Trousers (Comfort Stretch)",
        "si": "සුවපහසු කපු චිනෝ කලිසම",
        "ta": "சௌகரியமான காட்டன் சினோ பேண்ட்"
      },
      "description": {
        "en": "Premium 98% cotton twill with 2% elastane for daily mobility and timeless silhouette.",
        "si": "දිනපතා ඇඳීමට සුදුසු උසස් තත්ත්වයේ කපු රෙද්දෙන් මැසූ කලිසම.",
        "ta": "தினசரி பயன்பாட்டிற்கு ஏற்ற சௌகரியமான காட்டன் கால்சட்டை."
      },
      "price": 4500,
      "discountPrice": 4200,
      "stock": 40,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80",
      "attributes": "Material: 98% Cotton 2% Elastane | Fit: Slim-Straight | Pockets: 4 Welt Pockets",
      "badges": "Classic Style",
      "weight": 0.48,
      "variants": [
        {
          "sku": "APP-CHN-32-KHK",
          "name": "Waist 32 / Khaki",
          "price": 4200,
          "stock": 20
        },
        {
          "sku": "APP-CHN-34-NVY",
          "name": "Waist 34 / Navy Blue",
          "price": 4200,
          "stock": 20
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "FASHION15",
      "discountType": "percentage",
      "discountValue": 15,
      "minOrderValue": 5000,
      "description": "15% off linen & handcrafted apparel"
    }
  ]
};
