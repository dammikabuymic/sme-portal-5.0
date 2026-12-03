import { IndustryProfile } from "../../types";

export const coconut_productsProfile: IndustryProfile = {
  "id": "coconut_products",
  "group": "FOOD & AGRICULTURE",
  "groupName": {
    "en": "Food & Agriculture",
    "si": "ආහාර සහ කෘෂිකර්මාන්තය",
    "ta": "உணவு & விவசாயம்"
  },
  "name": {
    "en": "Coconut & Coconut Products",
    "si": "පොල් සහ ආශ්‍රිත නිෂ්පාදන (Coconut Products)",
    "ta": "தேங்காய் மற்றும் தேங்காய் பொருட்கள்"
  },
  "description": {
    "en": "Extra virgin coconut oil, rich coconut milk, flour, toasted chips and organic desiccated coconut.",
    "si": "වර්ජින් පොල්තෙල්, පොල් කිරි, පොල් පිටි, කර කළ පොල් පෙති සහ ඩෙසිකේටඩ් කොකනට්.",
    "ta": "கன்னி தேங்காய் எண்ணெய், தேங்காய் பால், தேங்காய் மாவு மற்றும் தின்பண்டங்கள்."
  },
  "iconName": "Sprout",
  "defaultUnit": "bottles",
  "workflowType": "ecommerce",
  "pricingModel": "Weight and Volume Based",
  "inventoryModel": "Direct Warehouse Stock Sync",
  "shippingOrBookingWorkflow": "Standard Courier & Export Carton",
  "attributes": [
    {
      "key": "grade",
      "label": {
        "en": "Quality Grade",
        "si": "තත්ත්ව ශ්‍රේණිය",
        "ta": "தரம்"
      },
      "type": "select",
      "options": [
        "Cold-Pressed Extra Virgin",
        "Organic Food Grade",
        "Export Fine Desiccated",
        "Pure Unrefined"
      ]
    },
    {
      "key": "volume",
      "label": {
        "en": "Volume / Net Weight",
        "si": "පරිමාව / බර",
        "ta": "அளவு / எடை"
      },
      "type": "select",
      "options": [
        "250ml",
        "500ml",
        "1000ml",
        "500g",
        "1kg"
      ]
    },
    {
      "key": "origin",
      "label": {
        "en": "Coconut Triangle Origin",
        "si": "පොල් ත්‍රිකෝණ කලාපය",
        "ta": "தேங்காய் முக்கோண பகுதி"
      },
      "type": "select",
      "options": [
        "Kurunegala Estate",
        "Chilaw Coastal Grove",
        "Gampaha Organic Farm"
      ]
    },
    {
      "key": "packaging",
      "label": {
        "en": "Packaging",
        "si": "ඇසුරුම",
        "ta": "பேக்கேஜிங்"
      },
      "type": "select",
      "options": [
        "Glass Bottle",
        "Aseptic Brick Pack",
        "Food-Grade Tin",
        "Resealable Foil Pouch"
      ]
    }
  ],
  "heroBadge": {
    "en": "Golden Coconut Triangle Certified Sustainable Harvests",
    "si": "ශ්‍රී ලංකා පොල් ත්‍රිකෝණයේ ඉහළම තත්ත්වයේ නිෂ්පාදන",
    "ta": "இலங்கையின் தேங்காய் முக்கோணத்தின் உயர்தர தயாரிப்புகள்"
  },
  "heroSlogan": {
    "en": "Cold-Pressed Extra Virgin Coconut Oil & Organic Island Pantry Staples",
    "si": "නැවුම් පොල් මදයෙන් ලබාගත් පිරිසිදු වර්ජින් පොල්තෙල් සහ කිරි",
    "ta": "பாரம்பரிய முறையில் பிழியப்பட்ட கன்னி தேங்காய் எண்ணெய்"
  },
  "heroSubtext": {
    "en": "Sourced from organic certified groves in Chilaw and Kurunegala, cold-centrifuged to protect healthy MCTs and natural coconut aroma.",
    "si": "හලාවත සහ කුරුණෑගල කාබනික පොල් වතුවලින් නෙළාගත් නැවුම් පොල්.",
    "ta": "சிலாபம் மற்றும் குருநாகல் தென்னந்தோப்புகளில் இருந்து இயற்கை முறையில் பெறப்பட்டது."
  },
  "sampleCategories": [
    {
      "id": "cat-virgin-oil",
      "name": {
        "en": "Extra Virgin Coconut Oils",
        "si": "වර්ජින් පොල්තෙල් (Virgin Coconut Oil)",
        "ta": "கன்னி தேங்காய் எண்ணெய்"
      },
      "description": {
        "en": "Cold centrifuged raw oils with rich lauric acid for culinary and wellness.",
        "si": "සෞඛ්‍ය සම්පන්න ලෝරික් අම්ලය සහිත අමුවෙන්ම නිස්සාරණය කළ තෙල්.",
        "ta": "ஆரோக்கியம் மற்றும் சமையலுக்கு ஏற்ற தூய கன்னி எண்ணெய்."
      },
      "image": "https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-coconut-milk-flour",
      "name": {
        "en": "Coconut Milk, Cream & Flour",
        "si": "පොල් කිරි, ක්‍රීම් සහ පොල් පිටි",
        "ta": "தேங்காய் பால் மற்றும் மாவு"
      },
      "description": {
        "en": "Dairy-free culinary milks and keto-friendly grain-free baking flour.",
        "si": "කිරි නොවන ආහාර සඳහා සහ කීටෝ බේකින් සඳහා යෝග්‍ය නිෂ්පාදන.",
        "ta": "இயற்கையான தேங்காய் பால் மற்றும் பேக்கிங் செய்ய மாவு."
      },
      "image": "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-desiccated-chips",
      "name": {
        "en": "Desiccated Coconut & Toasted Chips",
        "si": "පොල් පෙති සහ ඩෙසිකේටඩ් කොකනට්",
        "ta": "தேங்காய் சிப்ஸ் மற்றும் உலர் தேங்காய்"
      },
      "description": {
        "en": "Export grade desiccated coconut powder and crunchy toasted snack curls.",
        "si": "බේකින් සහ රසවත් කෑම සඳහා යොදාගන්නා වියළි පොල් කුඩු.",
        "ta": "உலர் தேங்காய் மற்றும் சுவையான தேங்காய் தின்பண்டங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1549488344-1f9b8d2bd1f3?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Cold-Pressed Extra Virgin Coconut Oil (500ml)",
        "si": "අමුවෙන් නිස්සාරිත වර්ජින් පොල්තෙල් (මිලි 500)",
        "ta": "குளிர் அழுத்தப்பட்ட கன்னி தேங்காய் எண்ணெய் (500ml)"
      },
      "description": {
        "en": "Raw centrifuge-extracted virgin coconut oil with crystal clarity and mild aroma.",
        "si": "පළමු මිරිකුමෙන් ලබාගත් පිරිසිදු 100% කාබනික වර්ජින් පොල්තෙල්.",
        "ta": "இயற்கையான வாசனை மற்றும் சத்துக்கள் நிறைந்த தூய தேங்காய் எண்ணெய்."
      },
      "price": 1550,
      "discountPrice": 1350,
      "stock": 70,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=800&q=80",
      "attributes": "Grade: Cold Pressed Extra Virgin | Volume: 500ml | Lauric Acid: >50% | Packaging: Dark Amber Glass Bottle",
      "badges": "100% Raw",
      "weight": 0.65,
      "variants": [
        {
          "sku": "COC-VCO-250ML",
          "name": "250ml Glass Bottle",
          "price": 750,
          "stock": 35
        },
        {
          "sku": "COC-VCO-500ML",
          "name": "500ml Glass Bottle",
          "price": 1350,
          "stock": 45
        },
        {
          "sku": "COC-VCO-1000ML",
          "name": "1000ml Economy Bottle",
          "price": 2450,
          "stock": 20
        }
      ]
    },
    {
      "name": {
        "en": "Organic Coconut Milk 22% Fat (400ml Tin)",
        "si": "කාබනික පොල් කිරි 22% මේදය (මිලි 400)",
        "ta": "ஆர்கானிக் தேங்காய் பால் (400ml)"
      },
      "description": {
        "en": "Creamy high-fat coconut milk pressed from freshly cracked nuts without gums or emulsifiers.",
        "si": "කල්තබාගන්නා ද්‍රව්‍ය රහිත නැවුම් පොල් කිරි.",
        "ta": "எந்தவித இரசாயனமும் சேர்க்கப்படாத கிரீமியான தேங்காய் பால்."
      },
      "price": 520,
      "discountPrice": 480,
      "stock": 120,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80",
      "attributes": "Fat Content: 22% | Volume: 400ml | Certification: EU & USDA Organic | Packaging: BPA-Free Can",
      "badges": "Pantry Essential",
      "weight": 0.48,
      "variants": [
        {
          "sku": "COC-MLK-400ML",
          "name": "Single 400ml Can",
          "price": 480,
          "stock": 80
        },
        {
          "sku": "COC-MLK-6PACK",
          "name": "Pack of 6 Cans",
          "price": 2700,
          "stock": 25
        },
        {
          "sku": "COC-MLK-1L",
          "name": "1000ml Tetra Brick",
          "price": 1100,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Gluten-Free Organic Coconut Flour (500g)",
        "si": "ග්ලූටන් රහිත කාබනික පොල් පිටි (ග්‍රෑම් 500)",
        "ta": "பசையம் இல்லாத ஆர்கானிக் தேங்காய் மாவு (500g)"
      },
      "description": {
        "en": "Fine defatted coconut flour high in dietary fiber and protein. Ideal for keto and gluten-free baking.",
        "si": "තන්තු බහුල කීටෝ සහ සෞඛ්‍ය සම්පන්න බේකින් සඳහා සුදුසු පොල් පිටි.",
        "ta": "நார்ச்சத்து நிறைந்த கேக்குகள் மற்றும் பேக்கிங் செய்ய உகந்த மாவு."
      },
      "price": 720,
      "discountPrice": 650,
      "stock": 80,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
      "attributes": "Grade: Fine Milled | Fiber: >35% | Gluten-Free: Yes | Weight: 500g Resealable Kraft Pouch",
      "badges": "Keto Friendly",
      "weight": 0.52,
      "variants": [
        {
          "sku": "COC-FLR-500G",
          "name": "500g Kraft Pouch",
          "price": 650,
          "stock": 50
        },
        {
          "sku": "COC-FLR-1KG",
          "name": "1kg Value Pack",
          "price": 1200,
          "stock": 30
        }
      ]
    },
    {
      "name": {
        "en": "Golden Toasted Coconut Chips with Sea Salt (150g)",
        "si": "කර කළ පොල් පෙති (ග්‍රෑම් 150)",
        "ta": "வறுத்த தேங்காய் சிப்ஸ் (150g)"
      },
      "description": {
        "en": "Crunchy golden coconut curls lightly tossed with unrefined mineral sea salt.",
        "si": "ලුණු මිශ්‍ර කර උඳුනෙන් රන්වන් පැහැයට කර කරගත් පොල් පෙති.",
        "ta": "உப்புடன் வறுக்கப்பட்ட மொறுமொறுப்பான தேங்காய் தின்பண்டம்."
      },
      "price": 620,
      "discountPrice": 550,
      "stock": 65,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1549488344-1f9b8d2bd1f3?auto=format&fit=crop&w=800&q=80",
      "attributes": "Processing: Oven Baked Crisp | Ingredients: Coconut Flakes, Sea Salt | Weight: 150g",
      "badges": "Healthy Crunch",
      "weight": 0.18,
      "variants": [
        {
          "sku": "COC-CHP-150G",
          "name": "150g Zip Pouch",
          "price": 550,
          "stock": 45
        },
        {
          "sku": "COC-CHP-300G",
          "name": "300g Duo Pack",
          "price": 1000,
          "stock": 20
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "COCO10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 2000,
      "description": "10% off pure coconut products"
    }
  ]
};
