import { IndustryProfile } from "../../types";

export const footwear_leatherProfile: IndustryProfile = {
  "id": "footwear_leather",
  "group": "FASHION & ARTISAN",
  "groupName": {
    "en": "Fashion & Artisan",
    "si": "විලාසිතා සහ අත්කම් භාණ්ඩ",
    "ta": "ஆடை & கைவினை"
  },
  "name": {
    "en": "Footwear & Leather Goods",
    "si": "පාවහන් සහ සම් භාණ්ඩ (Footwear & Leather)",
    "ta": "காலணிகள் மற்றும் தோல் பொருட்கள்"
  },
  "description": {
    "en": "Handcrafted full-grain leather shoes, weekender duffle bags, wallets, belts and formal footwear.",
    "si": "අතින් නිමවූ සම් පාවහන්, සංචාරක සම් බෑග්, පසුම්බි සහ සම් පටි.",
    "ta": "கைவினை தோல் காலணிகள், தோல்பைகள், பர்ஸ் மற்றும் பெல்ட்கள்."
  },
  "iconName": "Shirt",
  "defaultUnit": "pairs",
  "workflowType": "ecommerce",
  "pricingModel": "Material Grade & Size Matrix",
  "inventoryModel": "Serialized Pair & Hardware Inventory",
  "shippingOrBookingWorkflow": "Structured Protective Shoe Box Courier",
  "attributes": [
    {
      "key": "size",
      "label": {
        "en": "Shoe Size (UK/EU)",
        "si": "ප්‍රමාණය",
        "ta": "அளவு"
      },
      "type": "select",
      "options": [
        "UK 6 / EU 40",
        "UK 7 / EU 41",
        "UK 8 / EU 42",
        "UK 9 / EU 43",
        "UK 10 / EU 44",
        "UK 11 / EU 45"
      ]
    },
    {
      "key": "color",
      "label": {
        "en": "Leather Shade",
        "si": "සම් වර්ණය",
        "ta": "தோல் நிறம்"
      },
      "type": "select",
      "options": [
        "Burnished Cognac",
        "Midnight Onyx Black",
        "Vintage Saddle Tan",
        "Dark Espresso"
      ]
    },
    {
      "key": "material",
      "label": {
        "en": "Leather Classification",
        "si": "සම් වර්ගය",
        "ta": "தோல் வகை"
      },
      "type": "select",
      "options": [
        "Full Grain Vegetable Tanned Bovine",
        "Nubuck Suede",
        "Top Grain Nappa Leather"
      ]
    }
  ],
  "heroBadge": {
    "en": "Master Cobbler Bench-Crafted & Full Grain Leathers",
    "si": "ප්‍රවීණ ශිල්පීන් අතින් නිමවූ උසස් සම් පාවහන් සහ බෑග්",
    "ta": "கைவினைஞர்களால் செய்யப்பட்ட உயர்தர தோல் காலணிகள் மற்றும் பைகள்"
  },
  "heroSlogan": {
    "en": "Hand-Burnished Oxford Shoes, Vegetable-Tanned Duffles & Heirloom Belts",
    "si": "අතින් ඔපදැමූ ඔක්ස්ෆර්ඩ් පාවහන් සහ සවිමත් සම් බෑග්",
    "ta": "பாரம்பரிய முறையில் தயாரிக்கப்பட்ட தோல் காலணிகள் மற்றும் தோல்பைகள்"
  },
  "heroSubtext": {
    "en": "Built on orthopedic lasts with Goodyear-welted construction and brass hardware designed to patina gracefully for decades.",
    "si": "කල්පවතින උසස් නිමාවකින් සහ නියම සම් භාවිතයෙන් නිපදවා ඇත.",
    "ta": "நீண்ட காலம் உழைக்கக்கூடிய மிக உயர்ந்த தரமான இயற்கை தோல் தயாரிப்புகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-dress-shoes",
      "name": {
        "en": "Handcrafted Dress & Casual Shoes",
        "si": "සම් සපත්තු වර්ග",
        "ta": "தோல் காலணிகள்"
      },
      "description": {
        "en": "Oxford, Derby, and penny loafer dress shoes built with genuine leather soles.",
        "si": "උසස් සම්වලින් නිමවූ විධිමත් සහ එදිනෙදා සපත්තු.",
        "ta": "அலுவலக மற்றும் விசேட நிகழ்வுகளுக்கான நேர்த்தியான காலணிகள்."
      },
      "image": "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-leather-bags",
      "name": {
        "en": "Weekender Duffles & Briefcases",
        "si": "සම් සංචාරක බෑග් සහ බ්‍රීෆ්කේස්",
        "ta": "தோல் பைகள் மற்றும் சூட்கேஸ்"
      },
      "description": {
        "en": "Heavy-duty vegetable tanned travel duffles with solid brass zippers.",
        "si": "සවිමත් පිත්තල සිපර් සහිත විශාල සංචාරක සම් බෑග්.",
        "ta": "பயணத்திற்கு ஏற்ற வலுவான மற்றும் அழகான தோல்பைகள்."
      },
      "image": "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-belts-wallets",
      "name": {
        "en": "Belts & Leather Accessories",
        "si": "සම් පටි සහ පසුම්බි",
        "ta": "பெல்ட் மற்றும் பர்ஸ்"
      },
      "description": {
        "en": "Full-grain leather dress belts and RFID blocking minimalist wallets.",
        "si": "නියම සම් පටි සහ ආරක්ෂිත කාඩ්පත් පසුම්බි.",
        "ta": "நீண்ட காலம் உழைக்கக்கூடிய தோல் பெல்ட்கள் மற்றும் பர்ஸ்கள்."
      },
      "image": "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Hand-Burnished Full Grain Leather Oxford Shoes",
        "si": "අතින් ඔපදැමූ සම් ඔක්ස්ෆර්ඩ් පාවහන්",
        "ta": "கையால் பளபளக்கப்பட்ட தோல் ஆக்ஸ்போர்டு காலணி"
      },
      "description": {
        "en": "Classic closed-lace cap-toe Oxford crafted from hand-stained Italian full grain calfskin.",
        "si": "අත්කම් සම් භාවිතයෙන් සුවපහසුව නිමවූ අලංකාර ඔක්ස්ෆර්ඩ් සපත්තු.",
        "ta": "அலுவலகத்திற்கு ஏற்ற நேர்த்தியான முழு தோல் காலணி."
      },
      "price": 16800,
      "discountPrice": 15500,
      "stock": 30,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=80",
      "attributes": "Upper: Full Grain Calfskin | Sole: Hand-Stitched Leather Sole | Lining: Breathable Pigskin",
      "badges": "Bench Crafted",
      "weight": 1.4,
      "variants": [
        {
          "sku": "FW-OXF-UK8-COG",
          "name": "Size UK 8 / Cognac Brown",
          "price": 15500,
          "stock": 10
        },
        {
          "sku": "FW-OXF-UK9-COG",
          "name": "Size UK 9 / Cognac Brown",
          "price": 15500,
          "stock": 12
        },
        {
          "sku": "FW-OXF-UK10-BLK",
          "name": "Size UK 10 / Midnight Black",
          "price": 15500,
          "stock": 8
        }
      ]
    },
    {
      "name": {
        "en": "Vegetable-Tanned Heritage Leather Weekender Duffle",
        "si": "සම් සංචාරක ඩෆල් බෑගය",
        "ta": "தோல் வார இறுதி பயண பை"
      },
      "description": {
        "en": "Roomy 45-liter carry-on compliant travel duffle with YKK antique brass zippers and canvas lining.",
        "si": "කල්පවතින සම් සහ පිත්තල උපාංග සහිත ලීටර් 45 සංචාරක බෑගය.",
        "ta": "விமான பயணங்களுக்கு ஏற்ற 45 லிட்டர் கொள்ளளவு கொண்ட தோல்பை."
      },
      "price": 24500,
      "discountPrice": 22500,
      "stock": 15,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80",
      "attributes": "Capacity: 45 Liters | Hardware: Solid Antiqued Brass | Strap: Padded Detachable Shoulder",
      "badges": "Travel Essential",
      "weight": 2.1,
      "variants": [
        {
          "sku": "FW-DUF-TAN",
          "name": "Vintage Saddle Tan",
          "price": 22500,
          "stock": 8
        },
        {
          "sku": "FW-DUF-BLK",
          "name": "Midnight Onyx Black",
          "price": 22500,
          "stock": 7
        }
      ]
    },
    {
      "name": {
        "en": "Heavy-Duty Full Grain Leather Belt with Solid Brass Buckle",
        "si": "පිත්තල බකල් සහිත සම් පටිය",
        "ta": "பித்தளை கொக்கியுடன் கூடிய தோல் பெல்ட்"
      },
      "description": {
        "en": "Single thick strip of 3.8mm vegetable-tanned bridle leather that will never crack or peel.",
        "si": "පළුදු නොවන ඝනකම සවිමත් නියම සම්වලින් කළ පටිය.",
        "ta": "என்றும் உடையாத அல்லது உரிக்கப்படாத உறுதியான தோல் பெல்ட்."
      },
      "price": 4200,
      "discountPrice": 3800,
      "stock": 50,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80",
      "attributes": "Thickness: 3.8mm Solid Leather | Buckle: Solid Cast Brass | Width: 1.5 inches",
      "badges": "Lifetime Durability",
      "weight": 0.35,
      "variants": [
        {
          "sku": "FW-BLT-34-BRN",
          "name": "Size 34 / Saddle Brown",
          "price": 3800,
          "stock": 25
        },
        {
          "sku": "FW-BLT-36-BLK",
          "name": "Size 36 / Classic Black",
          "price": 3800,
          "stock": 25
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "LEATHER10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 8000,
      "description": "10% off full-grain handcrafted leather footwear and bags"
    }
  ]
};
