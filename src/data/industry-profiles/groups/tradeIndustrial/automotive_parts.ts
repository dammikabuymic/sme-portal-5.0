import { IndustryProfile } from "../../types";

export const automotive_partsProfile: IndustryProfile = {
  "id": "automotive_parts",
  "group": "TRADE & INDUSTRIAL",
  "groupName": {
    "en": "Trade & Industrial",
    "si": "වෙළඳ සහ කාර්මික",
    "ta": "வர்த்தகம் & தொழில்துறை"
  },
  "name": {
    "en": "Automotive Parts & Accessories",
    "si": "මෝටර් රථ අමතර කොටස් සහ උපාංග (Automotive Parts)",
    "ta": "வாகன உதிரிபாகங்கள்"
  },
  "description": {
    "en": "Ceramic brake pads, synthetic engine lubricants, cabin filters, all-weather floor mats and automotive accessories.",
    "si": "බ්‍රේක් පෑඩ්, එන්ජින් ඔයිල්, වායු පෙරහන් සහ මෝටර් රථ අමතර කොටස්.",
    "ta": "பிரேக் பேட், என்ஜின் ஆயில், ஏர் பில்டர்கள் மற்றும் வாகன பாகங்கள்."
  },
  "iconName": "Wrench",
  "defaultUnit": "sets",
  "workflowType": "ecommerce",
  "pricingModel": "Vehicle Compatibility & OEM/Aftermarket Tier",
  "inventoryModel": "OEM Part Number Cross-Reference Database Tracking",
  "shippingOrBookingWorkflow": "Standard Parcel Courier with Fluid Leak Proofing",
  "attributes": [
    {
      "key": "compatibility",
      "label": {
        "en": "Vehicle Make & Model Compatibility",
        "si": "ගැලපෙන වාහන මොඩල",
        "ta": "பொருந்தும் வாகனம்"
      },
      "type": "text",
      "placeholder": "e.g. Toyota Prius NHW20/ZVW30, Aqua NHP10"
    },
    {
      "key": "part_number",
      "label": {
        "en": "OEM Part Number",
        "si": "කොටස් අංකය (Part No)",
        "ta": "பாக எண்"
      },
      "type": "text",
      "placeholder": "e.g. 04465-47070 / AN-715WK"
    },
    {
      "key": "brand",
      "label": {
        "en": "Parts Manufacturer",
        "si": "නිෂ්පාදකයා",
        "ta": "பிராண்ட்"
      },
      "type": "select",
      "options": [
        "Akebono Japan OEM",
        "Denso Corporation",
        "Mobil 1 / Castrol Synthetic",
        "Bosch Automotive"
      ]
    },
    {
      "key": "warranty",
      "label": {
        "en": "Performance Warranty",
        "si": "වගකීම් කාලය",
        "ta": "உத்தரவாதம்"
      },
      "type": "select",
      "options": [
        "12 Months / 20,000 km Guarantee",
        "6 Months Replacement Guarantee",
        "Original Sealed Factory Guarantee"
      ]
    }
  ],
  "heroBadge": {
    "en": "Original Certified Replacement Parts & Japanese Imports",
    "si": "ජපානයෙන් ගෙන්වන ලද ප්‍රමිතියෙන් උසස් මෝටර් රථ අමතර කොටස්",
    "ta": "ஜப்பானிலிருந்து இறக்குமதி செய்யப்படும் அசல் வாகன உதிரிபாகங்கள்"
  },
  "heroSlogan": {
    "en": "Japanese Ceramic Brake Pads, 5W-30 Full Synthetic Oil & Cabin Filters",
    "si": "ජපන් බ්‍රේක් පෑඩ්, එන්ජින් ඔයිල් සහ මෝටර් රථ උපාංග",
    "ta": "ஜப்பான் பிரேக் பேட், என்ஜின் ஆயில் மற்றும் பில்டர்கள்"
  },
  "heroSubtext": {
    "en": "Guaranteed fitment for Japanese hybrids and European vehicles with zero counterfeit risk.",
    "si": "ඔබේ වාහනයට නිවැරදිව ගැලපෙන විශ්වාසදායී අමතර කොටස්.",
    "ta": "உங்கள் வாகனத்திற்கு சரியாக பொருந்தக்கூடிய அசல் உதிரிபாகங்கள்."
  },
  "sampleCategories": [
    {
      "id": "cat-brake-pads",
      "name": {
        "en": "Braking Systems & Pads",
        "si": "බ්‍රේක් පද්ධති සහ පෑඩ්",
        "ta": "பிரேக் சிஸ்டம்"
      },
      "description": {
        "en": "Low-dust silent ceramic brake pad sets made in Japan.",
        "si": "ශබ්දය සහ දූවිලි අවම ජපන් බ්‍රේක් පෑඩ්.",
        "ta": "நீண்ட தூரம் உழைக்கும் சத்தமில்லாத பிரேக் பேட்."
      },
      "image": "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-lubricants-fluids",
      "name": {
        "en": "Synthetic Engine Oils & Fluids",
        "si": "එන්ජින් ඔයිල් සහ ලිහිසි තෙල්",
        "ta": "என்ஜின் ஆயில்"
      },
      "description": {
        "en": "Fully synthetic 0W-20 and 5W-30 motor oils formulated for tropical stop-and-go traffic.",
        "si": "ඉන්ධන කාර්යක්ෂමතාව ඉහළ නංවන කෘතිම එන්ජින් ඔයිල්.",
        "ta": "மைலேஜ் அதிகரிக்கும் சிந்தடிக் என்ஜின் ஆயில்."
      },
      "image": "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-car-accessories",
      "name": {
        "en": "Car Comfort & Floor Mats",
        "si": "මෝටර් රථ මැට් සහ උපාංග",
        "ta": "கார் பாய்கள் மற்றும் பாகங்கள்"
      },
      "description": {
        "en": "Deep dish rubber mats and antimicrobial air filters.",
        "si": "පිරිසිදු කිරීමට පහසු රබර් මැට් කට්ටල.",
        "ta": "நீடித்த உழைக்கும் ரப்பர் கார் மேட்கள்."
      },
      "image": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Akebono Japan Pro-Ceramic Front Brake Pad Set",
        "si": "අකෙබොනෝ ජපන් බ්‍රේක් පෑඩ් කට්ටලය",
        "ta": "ஜப்பான் அசல் பிரேக் பேட் செட்"
      },
      "description": {
        "en": "Zero brake dust, squeal-free ceramic friction formula providing ultimate stopping power and rotor longevity.",
        "si": "ශබ්ද රහිතව ක්ෂණිකව වාහනය නවත්වාගත හැකි උසස් ජපන් බ්‍රේක් පෑඩ්.",
        "ta": "சத்தமில்லாமல் வாகனத்தை நிறுத்த உதவும் அசல் ஜப்பான் பிரேக் பேட்."
      },
      "price": 12500,
      "discountPrice": 11500,
      "stock": 30,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80",
      "attributes": "Origin: Made in Japan | Material: Pro-Ceramic Compound | Fitment: Toyota Prius, Aqua, Axio, Fielder",
      "badges": "OEM Japan",
      "weight": 1.85,
      "variants": [
        {
          "sku": "AUTO-BRK-PRIUS",
          "name": "Toyota Prius / Aqua Fitment",
          "price": 11500,
          "stock": 18
        },
        {
          "sku": "AUTO-BRK-VEZEL",
          "name": "Honda Vezel / Fit Fitment",
          "price": 12200,
          "stock": 12
        }
      ]
    },
    {
      "name": {
        "en": "Fully Synthetic Advanced Engine Oil 5W-30 (4 Liters)",
        "si": "කෘතිම එන්ජින් ඔයිල් 5W-30 (ලීටර් 4)",
        "ta": "சிந்தடிக் என்ஜின் ஆயில் 5W-30 (4 லிட்டர்)"
      },
      "description": {
        "en": "Protects critical engine components from sludge in high-temperature city stop-and-go driving conditions.",
        "si": "එන්ජිම අධික රස්නයෙන් සහ ගෙවී යාමෙන් ආරක්ෂා කරන උසස් තෙල්.",
        "ta": "என்ஜினை தேய்மானத்திலிருந்து பாதுகாக்கும் சிந்தடிக் ஆயில்."
      },
      "price": 13800,
      "discountPrice": 12800,
      "stock": 25,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80",
      "attributes": "Viscosity: 5W-30 | API Standard: SP / ILSAC GF-6A | Volume: 4 Liters Tin Can",
      "badges": "Maximum Protection",
      "weight": 3.9,
      "variants": [
        {
          "sku": "AUTO-OIL-1L",
          "name": "1 Liter Top-Up Can",
          "price": 3400,
          "stock": 10
        },
        {
          "sku": "AUTO-OIL-4L",
          "name": "4 Liter Service Can",
          "price": 12800,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Universal Heavy Duty All-Weather Rubber Floor Mat Set",
        "si": "රබර් කාර් මැට් කට්ටලය (කෑලි 4)",
        "ta": "ரப்பர் கார் மேட் செட் (4 துண்டுகள்)"
      },
      "description": {
        "en": "Deep sculpted channels trap mud, sand and water. Easily washable high-density polymer.",
        "si": "මඩ සහ වැලි රඳවා ගන්නා සේදිය හැකි සවිමත් රබර් මැට් කට්ටලය.",
        "ta": "மழைக்காலத்திற்கு ஏற்ற சேறு மற்றும் தூசியை தாங்கும் கார் மேட்கள்."
      },
      "price": 8200,
      "discountPrice": 7500,
      "stock": 40,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80",
      "attributes": "Set Count: 4-Piece Complete Set | Material: All-Weather Odorless Polymer",
      "badges": "Interior Guard",
      "weight": 4.2,
      "variants": [
        {
          "sku": "AUTO-MAT-4PC",
          "name": "4-Piece Passenger Set",
          "price": 7500,
          "stock": 25
        },
        {
          "sku": "AUTO-MAT-5PC",
          "name": "5-Piece with Trunk Liner",
          "price": 11500,
          "stock": 15
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "AUTOCARE10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 8000,
      "description": "10% off original Japanese automotive spare parts"
    }
  ]
};
