import { IndustryProfile } from "../../types";

export const home_kitchenProfile: IndustryProfile = {
  "id": "home_kitchen",
  "group": "CONSUMER PRODUCTS",
  "groupName": {
    "en": "Consumer Products",
    "si": "පාරිභෝගික නිෂ්පාදන",
    "ta": "நுகர்வோர் பொருட்கள்"
  },
  "name": {
    "en": "Home & Kitchen",
    "si": "නිවාස සහ මුළුතැන්ගෙයි උපකරණ (Home & Kitchen)",
    "ta": "வீடு மற்றும் சமையலறை"
  },
  "description": {
    "en": "Pre-seasoned cast iron skillets, plantation teak chopping boards, stoneware dinner sets and insulated drinkware.",
    "si": "කාස්ට් අයන් තාච්චි, තේක්ක කැපුම් ලෑලි, පිඟන් භාණ්ඩ සහ බීම බෝතල්.",
    "ta": "காஸ்ட் அயர்ன் பாத்திரங்கள், தேக்கு மர பலகைகள் மற்றும் பீங்கான் பாத்திரங்கள்."
  },
  "iconName": "Smartphone",
  "defaultUnit": "units",
  "workflowType": "ecommerce",
  "pricingModel": "Dimensions, Material Weight & Set Count",
  "inventoryModel": "Warehouse Bin & Fragile Pallet Monitoring",
  "shippingOrBookingWorkflow": "Reinforced Corrugated Box Courier",
  "attributes": [
    {
      "key": "material",
      "label": {
        "en": "Cookware / Utensil Material",
        "si": "ද්‍රව්‍ය වර්ගය",
        "ta": "பொருள்"
      },
      "type": "select",
      "options": [
        "Heavy Pre-Seasoned Cast Iron",
        "Solid Plantation Teak (End-Grain)",
        "Stoneware High-Fired Ceramic",
        "18/8 Food Grade Stainless Steel"
      ]
    },
    {
      "key": "dimensions",
      "label": {
        "en": "Diameter / Dimensions",
        "si": "විෂ්කම්භය / දිග පළල",
        "ta": "அளவு / விட்டம்"
      },
      "type": "select",
      "options": [
        "8-inch (Compact Fry Pan)",
        "10.5-inch (Daily Skillet)",
        "12-inch (Family Braiser)",
        "Medium 14\"x10\" Board",
        "Large 18\"x12\" Master Board"
      ]
    },
    {
      "key": "capacity",
      "label": {
        "en": "Volume / Fluid Capacity",
        "si": "ධාරිතාව",
        "ta": "கொள்ளளவு"
      },
      "type": "select",
      "options": [
        "500ml Flask",
        "750ml Flask",
        "1000ml Bottle",
        "2.5 Liter Dutch Oven",
        "4.5 Liter Pot"
      ]
    },
    {
      "key": "color",
      "label": {
        "en": "Glaze / Finish Color",
        "si": "වර්ණය / නිමාව",
        "ta": "நிறம்"
      },
      "type": "select",
      "options": [
        "Natural Seasoned Black",
        "Matte Sage Green Ceramic",
        "Earthy Ochre Stoneware",
        "Brushed Stainless Silver"
      ]
    }
  ],
  "heroBadge": {
    "en": "Heirloom Culinary Durability & Non-Toxic Island Kitchenware",
    "si": "වස විස නැති කල්පවතින මුළුතැන්ගෙයි උපකරණ",
    "ta": "நச்சுத்தன்மையற்ற நீடித்து உழைக்கும் சமையலறை பாத்திரங்கள்"
  },
  "heroSlogan": {
    "en": "Pre-Seasoned Cast Iron Skillets, Teak End-Grain Cutting Blocks & Stoneware",
    "si": "කාස්ට් අයන් තාච්චි, තේක්ක කැපුම් පුවරු සහ කල්පවතින පිඟන් භාණ්ඩ",
    "ta": "பாரம்பரிய காஸ்ட் அயர்ன் பாத்திரங்கள் மற்றும் தேக்கு மர பலகைகள்"
  },
  "heroSubtext": {
    "en": "Free of Teflon, PTFE, and microplastics. Designed to withstand high heat searing, everyday home cooking, and generational kitchen legacy.",
    "si": "රසායනික ආලේපන රහිත සෞඛ්‍ය සම්පන්න ආහාර පිසීම සඳහා නිපදවා ඇත.",
    "ta": "இரசாயனமற்ற ஆரோக்கியமான சமையலுக்கு ஏற்ற பாத்திரங்கள்."
  },
  "sampleCategories": [
    {
      "id": "cat-cast-iron",
      "name": {
        "en": "Pre-Seasoned Cast Iron Cookware",
        "si": "කාස්ට් අයන් මුළුතැන්ගෙයි උපකරණ",
        "ta": "காஸ்ட் அயர்ன் பாத்திரங்கள்"
      },
      "description": {
        "en": "Naturally non-stick skillets, Dutch ovens and grill pans seasoned with organic flaxseed oil.",
        "si": "ස්වාභාවික තෙල් ආලේපනයෙන් නිමවූ කල්පවතින කාස්ට් අයන් තාච්චි.",
        "ta": "ஆரோக்கியமான மற்றும் நீடித்து உழைக்கும் இரும்பு பாத்திரங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-teak-boards",
      "name": {
        "en": "Plantation Teak Cutting Blocks",
        "si": "තේක්ක කැපුම් පුවරු",
        "ta": "தேக்கு மர பலகைகள்"
      },
      "description": {
        "en": "End-grain durable butcher blocks treated with food-grade beeswax.",
        "si": "පිහිය නොගෙවෙන ස්වාභාවික තේක්ක ලීයෙන් කළ කැපුම් ලෑලි.",
        "ta": "காய்கறி வெட்ட உதவும் நேர்த்தியான தேக்கு மர பலகைகள்."
      },
      "image": "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-stoneware-ceramics",
      "name": {
        "en": "Artisan Stoneware & Insulated Flasks",
        "si": "පිඟන් භාණ්ඩ සහ තාප බෝතල්",
        "ta": "பீங்கான் பாத்திரங்கள் மற்றும் பிளாஸ்க்"
      },
      "description": {
        "en": "High-fired ceramic dinner sets and triple-wall vacuum insulated flasks.",
        "si": "අතින් නිමවූ සෙරමික් පිඟන් සහ පැය 24ක් උණුසුම රකින බෝතල්.",
        "ta": "உயர்தர பீங்கான் தட்டுகள் மற்றும் தண்ணீர் பாட்டில்கள்."
      },
      "image": "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Pre-Seasoned Heavy Cast Iron Skillet (10.5-inch)",
        "si": "කාස්ට් අයන් තාච්චිය (අඟල් 10.5)",
        "ta": "காஸ்ட் அயர்ன் வறுக்கக்கூடிய பாத்திரம் (10.5 அங்குலம்)"
      },
      "description": {
        "en": "Ready to cook out of the box. Exceptional heat retention for searing steaks, baking corn bread, and roasting.",
        "si": "රස්නය රඳවා ගන්නා ස්වාභාවික නොඇලෙන කාස්ට් අයන් තාච්චිය.",
        "ta": "அதிக வெப்பத்தை தாங்கக்கூடிய சமையல் பாத்திரம்."
      },
      "price": 5600,
      "discountPrice": 5200,
      "stock": 35,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80",
      "attributes": "Material: Heavy Cast Iron | Diameter: 10.5 inches | Depth: 2.2 inches | Weight: 2.4kg",
      "badges": "Chef Staple",
      "weight": 2.5,
      "variants": [
        {
          "sku": "HK-CI-8IN",
          "name": "8-inch Compact Skillet",
          "price": 3800,
          "stock": 15
        },
        {
          "sku": "HK-CI-10IN",
          "name": "10.5-inch Everyday Skillet",
          "price": 5200,
          "stock": 20
        },
        {
          "sku": "HK-CI-12IN",
          "name": "12-inch Family Skillet",
          "price": 6800,
          "stock": 10
        }
      ]
    },
    {
      "name": {
        "en": "Solid Plantation Teak End-Grain Cutting Block",
        "si": "තේක්ක කැපුම් පුවරුව (අඟල් 14x10)",
        "ta": "தேக்கு மர கட்டிங் போர்டு (14x10 அங்குலம்)"
      },
      "description": {
        "en": "Gentle on knife edges with deep juice groove and non-slip recessed finger handles. Conditioned in pure mineral oil.",
        "si": "යුෂ එකතුවන කානුවක් සහිත සවිමත් තේක්ක කැපුම් පුවරුව.",
        "ta": "கத்திகள் மழுங்காமல் வெட்ட உதவும் தேக்கு மர பலகை."
      },
      "price": 5200,
      "discountPrice": 4800,
      "stock": 25,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80",
      "attributes": "Wood: 100% Plantation Teak | Dimensions: 14 x 10 x 1.5 inches | Finish: Food-Safe Beeswax",
      "badges": "Knife Friendly",
      "weight": 2.1,
      "variants": [
        {
          "sku": "HK-TK-MED",
          "name": "Medium 14x10 inch",
          "price": 4800,
          "stock": 15
        },
        {
          "sku": "HK-TK-LRG",
          "name": "Large 18x12 inch Master",
          "price": 7500,
          "stock": 10
        }
      ]
    },
    {
      "name": {
        "en": "Triple-Insulated Stainless Steel Thermal Flask (750ml)",
        "si": "තාපය රකින වානේ බෝතලය (මිලි 750)",
        "ta": "வெப்பம் காக்கும் எஃகு பிளாஸ்க் (750ml)"
      },
      "description": {
        "en": "Keeps drinks ice cold for 24 hours or piping hot for 12 hours. Sweat-free powder coat finish.",
        "si": "පැය 24ක් සිසිලස සහ පැය 12ක් උණුසුම රකින උසස් වානේ බෝතලය.",
        "ta": "24 மணிநேரம் குளிர்ச்சியாகவும் 12 மணிநேரம் சூடாகவும் வைத்திருக்க உதவும் பிளாஸ்க்."
      },
      "price": 3200,
      "discountPrice": 2950,
      "stock": 45,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80",
      "attributes": "Capacity: 750ml | Insulation: Triple-Wall Vacuum | Steel: 18/8 Pro-Grade | Cap: Leakproof Loop Cap",
      "badges": "Everyday Carry",
      "weight": 0.45,
      "variants": [
        {
          "sku": "HK-FLK-500ML",
          "name": "500ml Compact",
          "price": 2400,
          "stock": 20
        },
        {
          "sku": "HK-FLK-750ML",
          "name": "750ml Daily Standard",
          "price": 2950,
          "stock": 25
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "KITCHEN10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 5000,
      "description": "10% off premium heirloom cookware and kitchenware"
    }
  ]
};
