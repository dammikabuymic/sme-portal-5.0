import { IndustryProfile } from "../../types";

export const agricultural_productsProfile: IndustryProfile = {
  "id": "agricultural_products",
  "group": "FOOD & AGRICULTURE",
  "groupName": {
    "en": "Food & Agriculture",
    "si": "ආහාර සහ කෘෂිකර්මාන්තය",
    "ta": "உணவு & விவசாயம்"
  },
  "name": {
    "en": "Agricultural Products",
    "si": "කෘෂිකාර්මික නිෂ්පාදන (Agricultural Products)",
    "ta": "விவசாய விளைபொருட்கள்"
  },
  "description": {
    "en": "Farm-fresh fruits, organic vegetables, heirloom grains, legumes and harvested root crops.",
    "si": "නැවුම් එළවළු, පලතුරු, පාරම්පරික සහල්, ධාන්‍ය වර්ග සහ අල බෝග.",
    "ta": "புதிய பழங்கள், காய்கறிகள், பாரம்பரிய அரிசி மற்றும் தானியங்கள்."
  },
  "iconName": "Sprout",
  "defaultUnit": "kg",
  "workflowType": "ecommerce",
  "pricingModel": "Unit Weight / Crate Pricing",
  "inventoryModel": "Daily Harvest Batch Tracking",
  "shippingOrBookingWorkflow": "Daily Cold-Chain Logistics",
  "attributes": [
    {
      "key": "grade",
      "label": {
        "en": "Crop Grade",
        "si": "බෝග ශ්‍රේණිය",
        "ta": "தரம்"
      },
      "type": "select",
      "options": [
        "Grade A Fresh Pick",
        "Farm Direct Standard",
        "Heirloom Seed Certified"
      ]
    },
    {
      "key": "unit",
      "label": {
        "en": "Sales Measure",
        "si": "මිණුම් ඒකකය",
        "ta": "விற்பனை அலகு"
      },
      "type": "select",
      "options": [
        "1kg Pack",
        "2.5kg Family Pack",
        "5kg Farm Crate",
        "10kg Bulk Sube"
      ]
    },
    {
      "key": "weight",
      "label": {
        "en": "Approx Weight",
        "si": "දළ බර",
        "ta": "தோராய எடை"
      },
      "type": "number",
      "placeholder": "1"
    },
    {
      "key": "harvest",
      "label": {
        "en": "Production / Sourcing Date",
        "si": "නිෂ්පාදන / මූලාශ්‍ර දිනය",
        "ta": "உற்பத்தி / மூலத் தேதி"
      },
      "type": "text",
      "placeholder": "e.g. Harvested Daily at 5:00 AM"
    },
    {
      "key": "availability",
      "label": {
        "en": "Seasonal Status",
        "si": "සෘතුමය බව",
        "ta": "பருவகாலம்"
      },
      "type": "select",
      "options": [
        "In Peak Season",
        "Year-Round Harvest",
        "Limited Season Special"
      ]
    }
  ],
  "heroBadge": {
    "en": "Farm Direct Harvests & Ancient Heirloom Varieties",
    "si": "ගොවිපොළෙන් කෙලින්ම නිවසටම එන නැවුම් එළවළු සහ පලතුරු",
    "ta": "பண்ணையிலிருந்து நேரடியாக புதிய விளைபொருட்கள்"
  },
  "heroSlogan": {
    "en": "Fresh Organic Produce, Traditional Rice & Nutrient-Rich Island Grains",
    "si": "වස විස නැති නැවුම් ගොවිපොළ එළවළු සහ පාරම්පරික සුවඳැල් සහල්",
    "ta": "இயற்கை காய்கறிகள் மற்றும் பாரம்பரிய அரிசி வகைகள்"
  },
  "heroSubtext": {
    "en": "Empowering smallholder regenerative growers with fair farm-gate prices and providing chemical-free harvest straight to your table.",
    "si": "සාධාරණ මිලකට ගොවීන්ගෙන් සෘජුවම ලබාගන්නා උසස් තත්ත්වයේ අස්වැන්න.",
    "ta": "விவசாயிகளிடமிருந்து நேரடியாக பெறப்படும் தரமான விளைபொருட்கள்."
  },
  "sampleCategories": [
    {
      "id": "cat-heirloom-rice",
      "name": {
        "en": "Heirloom Traditional Rice",
        "si": "පාරම්පරික දේශීය සහල්",
        "ta": "பாரம்பரிய அரிசி வகைகள்"
      },
      "description": {
        "en": "Suwandel, Kalu Heenati, and Kuruluthuda nutrient-dense heritage grains.",
        "si": "සුවඳැල්, කළු හීනටි සහ කුරුලුතුඩ ඖෂධීය සහල්.",
        "ta": "சுவந்தெல் மற்றும் பாரம்பரிய சத்து நிறைந்த அரிசி."
      },
      "image": "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-fresh-produce",
      "name": {
        "en": "Farm-Fresh Harvest Crates",
        "si": "නැවුම් එළවළු සහ පලතුරු පෙට්ටි",
        "ta": "புதிய காய்கறி பழங்கள்"
      },
      "description": {
        "en": "Same-day harvested seasonal root vegetables and tropical fruits.",
        "si": "දිනපතා උදෑසන නෙළාගන්නා නැවුම් පලතුරු සහ එළවළු.",
        "ta": "அன்றாடம் அறுவடை செய்யப்படும் புதிய காய்கறிகள்."
      },
      "image": "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-tropical-fruits",
      "name": {
        "en": "Tropical Papaya & Passion Fruits",
        "si": "නිවර්තන පළතුරු පෙට්ටි",
        "ta": "இயற்கை பழ வகைகள்"
      },
      "description": {
        "en": "Tree-ripened red lady papaya, golden passion fruit and pineapple.",
        "si": "ගසේම ඉදුණු පැණි රසැති රෙඩ් ලේඩි පැපොල් සහ පැෂන්.",
        "ta": "மரத்திலேயே பழுத்த இயற்கை சுவை கொண்ட பப்பாளி மற்றும் பழங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Heirloom Suwandel Fragrant Rice (1kg Vacuum Pack)",
        "si": "සුවඳැල් පාරම්පරික සුවඳ සහල් (කිලෝ 1)",
        "ta": "சுவந்தெல் பாரம்பரிய நறுமண அரிசி (1kg)"
      },
      "description": {
        "en": "Legendary white grain praised for its delicate aroma, smooth milky flavor, and low glycemic index.",
        "si": "සුවඳැති, රසවත් සහ සෞඛ්‍ය සම්පන්න පාරම්පරික සුදු සහල්.",
        "ta": "அற்புதமான மணம் மற்றும் குறைந்த சர்க்கரை அளவு கொண்ட பாரம்பரிய அரிசி."
      },
      "price": 850,
      "discountPrice": 780,
      "stock": 100,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",
      "attributes": "Variety: Suwandel | Weight: 1kg | Low GI: Yes | Packaging: Vacuum Brick Pack",
      "badges": "Ancient Grain",
      "weight": 1,
      "variants": [
        {
          "sku": "AG-SWD-1KG",
          "name": "1kg Vacuum Pack",
          "price": 780,
          "stock": 70
        },
        {
          "sku": "AG-SWD-5KG",
          "name": "5kg Value Bag",
          "price": 3600,
          "stock": 30
        }
      ]
    },
    {
      "name": {
        "en": "Weekly Organic Vegetable Harvest Crate (5kg)",
        "si": "සතිපතා කාබනික එළවළු පෙට්ටිය (කිලෝ 5)",
        "ta": "வாராந்திர ஆர்கானிக் காய்கறி பெட்டி (5kg)"
      },
      "description": {
        "en": "Curated mix of green beans, carrots, beetroot, leafy greens, and cooking bananas picked that morning.",
        "si": "එදිනෙදා නැවුම්ව තෝරාගත් විවිධ එළවළු වර්ග 6ක එකතුවක්.",
        "ta": "பண்ணையிலிருந்து நேரடியாக பெறப்பட்ட 6 வகை காய்கறிகள்."
      },
      "price": 3200,
      "discountPrice": 2850,
      "stock": 30,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80",
      "attributes": "Weight: 5kg Box | Contents: 6 Seasonal Varieties | Harvest: Same-Day Picked",
      "badges": "Farm to Door",
      "weight": 5,
      "variants": [
        {
          "sku": "AG-VEG-5KG",
          "name": "5kg Family Crate",
          "price": 2850,
          "stock": 20
        },
        {
          "sku": "AG-VEG-10KG",
          "name": "10kg Jumbo Crate",
          "price": 5400,
          "stock": 10
        }
      ]
    },
    {
      "name": {
        "en": "Fresh Tropical Papaya & Passion Fruit Crate (4kg)",
        "si": "නැවුම් පැපොල් සහ පැෂන් පළතුරු පෙට්ටිය (කිලෝ 4)",
        "ta": "புதிய பப்பாளி & பழங்கள் பெட்டி (4kg)"
      },
      "description": {
        "en": "Tree-ripened organic red lady papayas and sweet yellow passion fruit harvested at dawn.",
        "si": "උදෑසන නෙළාගත් ගසේම ඉදුණු රෙඩ් ලේඩි පැපොල් සහ පැෂන් පළතුරු.",
        "ta": "மரத்திலேயே பழுத்த இயற்கை சுவை கொண்ட பப்பாளி மற்றும் பழங்கள்."
      },
      "price": 2200,
      "discountPrice": 1950,
      "stock": 40,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=800&q=80",
      "attributes": "Weight: 4kg Box | Sweetness: Tree Ripened | Origin: Polonnaruwa Farm",
      "badges": "Seasonal Sweet",
      "weight": 4,
      "variants": [
        {
          "sku": "AG-FRT-4KG",
          "name": "4kg Standard Fruit Box",
          "price": 1950,
          "stock": 25
        },
        {
          "sku": "AG-FRT-8KG",
          "name": "8kg Commercial Box",
          "price": 3700,
          "stock": 15
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "HARVEST10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 2500,
      "description": "10% off farm-fresh harvests"
    }
  ]
};
