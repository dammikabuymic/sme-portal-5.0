import { IndustryProfile } from "../../types";

export const hardware_buildingProfile: IndustryProfile = {
  "id": "hardware_building",
  "group": "TRADE & INDUSTRIAL",
  "groupName": {
    "en": "Trade & Industrial",
    "si": "වෙළඳ සහ කාර්මික",
    "ta": "வர்த்தகம் & தொழில்துறை"
  },
  "name": {
    "en": "Hardware & Building Materials",
    "si": "දෘඩාංග සහ ගොඩනැගිලි ද්‍රව්‍ය (Hardware & Building Materials)",
    "ta": "வன்பொருள் மற்றும் கட்டுமானப் பொருட்கள்"
  },
  "description": {
    "en": "Heavy-duty power tools, cordless impact drills, solar panels, high-tensile fasteners and construction supplies.",
    "si": "විදුලි මෙවලම්, ඩ්‍රිල් මැෂින්, සූර්ය පැනල, ඉස්කුරුප්පු සහ ඉදිකිරීම් ද්‍රව්‍ය.",
    "ta": "மின்சார கருவிகள், டிரில் மெஷின், சோலார் பேனல்கள் மற்றும் நட்டுகள்."
  },
  "iconName": "Wrench",
  "defaultUnit": "units",
  "workflowType": "quote",
  "pricingModel": "Unit Retail & Tiered Contractor Bulk MOQ Pricing",
  "inventoryModel": "Heavy Warehouse Pallet & Barcode Bin Location",
  "shippingOrBookingWorkflow": "Flatbed Lorry or Heavy Freight Pallet",
  "attributes": [
    {
      "key": "dimensions",
      "label": {
        "en": "Gauge / Dimensions",
        "si": "මිණුම් සහ ප්‍රමාණය",
        "ta": "அளவு"
      },
      "type": "text",
      "placeholder": "e.g. 2278 x 1134 x 30 mm / M12 x 100mm"
    },
    {
      "key": "material",
      "label": {
        "en": "Industrial Grade / Alloy",
        "si": "ද්‍රව්‍ය මිශ්‍රණය",
        "ta": "பொருள்"
      },
      "type": "select",
      "options": [
        "Tier-1 Monocrystalline Silicon",
        "Hardened Chrome Vanadium Steel",
        "Hot-Dip Galvanized Marine Grade",
        "High Impact Composite"
      ]
    },
    {
      "key": "unit",
      "label": {
        "en": "Packaging Unit",
        "si": "ඇසුරුම් ඒකකය",
        "ta": "அலகு"
      },
      "type": "select",
      "options": [
        "Individual Tool Kit in Case",
        "Pallet of 31 Panels",
        "Box of 100 Bolts",
        "Commercial Bulk Drum"
      ]
    },
    {
      "key": "moq",
      "label": {
        "en": "Minimum Order Quantity (MOQ)",
        "si": "අවම ඇණවුම් ප්‍රමාණය",
        "ta": "குறைந்தபட்ச அளவு"
      },
      "type": "text",
      "placeholder": "e.g. MOQ 1 Unit (Retail) / MOQ 10 Units (Contractor)"
    }
  ],
  "heroBadge": {
    "en": "Industrial Grade Contractor Tools & Solar Energy Hardware",
    "si": "උසස් ප්‍රමිතියේ කාර්මික මෙවලම් සහ සූර්ය බලශක්ති උපකරණ",
    "ta": "தரமான தொழில்துறை கருவிகள் மற்றும் சோலார் சாதனங்கள்"
  },
  "heroSlogan": {
    "en": "20V Brushless Cordless Impact Drills, 580W Tier-1 Solar Panels & Fasteners",
    "si": "බ්‍රෂ්ලස් ඩ්‍රිල් මැෂින්, සූර්ය පැනල සහ ගොඩනැගිලි ද්‍රව්‍ය",
    "ta": "டிரில் மெஷின்கள், சோலார் பேனல்கள் மற்றும் கட்டுமான பொருட்கள்"
  },
  "heroSubtext": {
    "en": "Heavy-duty certified engineering equipment engineered for demanding site conditions and industrial longevity.",
    "si": "ඉදිකිරීම් ක්ෂේත්‍රයේ විශ්වාසදායී කල්පවතින උසස් මෙවලම්.",
    "ta": "கட்டுமான பணிகளுக்கு ஏற்ற நீடித்து உழைக்கும் தொழில்துறை கருவிகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-power-tools",
      "name": {
        "en": "Power Tools & Cordless Kits",
        "si": "විදුලි සහ බැටරි මෙවලම්",
        "ta": "மின்சார கருவிகள்"
      },
      "description": {
        "en": "Brushless impact drills, angle grinders and rotary hammer kits.",
        "si": "බැටරි මගින් ක්‍රියාකරන ඩ්‍රිල් සහ ග්‍රයින්ඩර් මෙවලම්.",
        "ta": "டிரில் மெஷின் மற்றும் கட்டிங் கருவிகள்."
      },
      "image": "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-solar-hardware",
      "name": {
        "en": "Solar PV Panels & Inverters",
        "si": "සූර්ය පැනල සහ ඉන්වර්ටර්",
        "ta": "சோலார் பேனல்கள்"
      },
      "description": {
        "en": "Bifacial monocrystalline solar modules with 25-year linear power warranty.",
        "si": "අවුරුදු 25ක වගකීමක් සහිත උසස් සූර්ය පැනල.",
        "ta": "25 ஆண்டுகள் உழைக்கும் தரமான சோலார் பேனல்கள்."
      },
      "image": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-fasteners-supplies",
      "name": {
        "en": "Fasteners & Structural Hardware",
        "si": "ඉස්කුරුප්පු සහ ඇණ වර්ග",
        "ta": "நட்டுகள் மற்றும் போல்ட்டுகள்"
      },
      "description": {
        "en": "Galvanized anchor bolts, drill screws and masonry fasteners.",
        "si": "මලනොකඩන ඇණ සහ ඉස්කුරුප්පු තොග වශයෙන්.",
        "ta": "கட்டுமானத்திற்கு தேவையான போல்ட் நட்டுகள்."
      },
      "image": "https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "20V Brushless Heavy-Duty Cordless Impact Drill Kit (2x 4.0Ah)",
        "si": "20V බ්‍රෂ්ලස් බැටරි ඩ්‍රිල් කට්ටලය (බැටරි 2)",
        "ta": "20V பிரஷ்லெஸ் டிரில் கிட் (2 பேட்டரிகள்)"
      },
      "description": {
        "en": "85Nm torque brushless motor with all-metal 13mm ratcheting chuck, 2x 4.0Ah lithium batteries, and rapid charger.",
        "si": "ලෝහ සහ කොන්ක්‍රීට් විදීමට හැකි බලසම්පන්න බැටරි ඩ්‍රිල් යන්ත්‍රය.",
        "ta": "கான்கிரீட் மற்றும் இரும்பை துளையிடும் திறன் கொண்ட நவீன டிரில்."
      },
      "price": 36500,
      "discountPrice": 34500,
      "stock": 15,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80",
      "attributes": "Voltage: 20V Max | Motor: Brushless | Chuck: 13mm All-Metal | Torque: 85Nm | Warranty: 1 Year",
      "badges": "Contractor Grade",
      "weight": 3.8,
      "variants": [
        {
          "sku": "HW-DRL-1BAT",
          "name": "Kit with 1x 2.0Ah Battery",
          "price": 24500,
          "stock": 7
        },
        {
          "sku": "HW-DRL-2BAT",
          "name": "Kit with 2x 4.0Ah Batteries",
          "price": 34500,
          "stock": 8
        }
      ]
    },
    {
      "name": {
        "en": "Tier-1 Monocrystalline Bifacial Solar Panel 580W",
        "si": "580W මොනොක්‍රිස්ටලයින් සූර්ය පැනලය",
        "ta": "580W மோனோகிரிஸ்டலின் சோலார் பேனல்"
      },
      "description": {
        "en": "Dual-glass bifacial technology captures up to 25% extra rear energy yield with 22.4% cell efficiency.",
        "si": "දෙපැත්තෙන්ම විදුලිය නිපදවන කාර්යක්ෂමතාව ඉහළ සූර්ය පැනලය.",
        "ta": "இருபுறமும் மின்சாரம் தயாரிக்கும் நவீன சோலார் பேனல்."
      },
      "price": 34500,
      "discountPrice": 32500,
      "stock": 62,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
      "attributes": "Power: 580W Peak | Cell Type: N-Type TOPCon | Efficiency: 22.4% | Warranty: 15Y Product / 30Y Linear",
      "badges": "Tier 1 Rated",
      "weight": 31,
      "variants": [
        {
          "sku": "HW-SOL-1PNL",
          "name": "Single Panel 580W",
          "price": 32500,
          "stock": 31
        },
        {
          "sku": "HW-SOL-PLT",
          "name": "Pallet of 31 Panels",
          "price": 945000,
          "stock": 31
        }
      ]
    },
    {
      "name": {
        "en": "High-Precision 60m Professional Laser Distance Measurer",
        "si": "මීටර් 60 ලේසර් දුර මනින උපකරණය",
        "ta": "60m லேசர் தொலைவு அளக்கும் கருவி"
      },
      "description": {
        "en": "Accurate to ±1.5mm. Calculates area, volume, and indirect Pythagoras height with backlit LCD.",
        "si": "මිලිමීටර් 1.5ක නිරවද්‍යතාවයකින් දුර මනින ලේසර් මීටරය.",
        "ta": "துல்லியமாக தூரத்தை அளக்க உதவும் லேசர் மீட்டர்."
      },
      "price": 8500,
      "discountPrice": 7800,
      "stock": 30,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1581783342308-f792dbdd27c5?auto=format&fit=crop&w=800&q=80",
      "attributes": "Range: 0.05m to 60m | Accuracy: ±1.5mm | Laser: Class II 635nm | IP: IP54 Dust & Splash",
      "badges": "Site Essential",
      "weight": 0.35,
      "variants": [
        {
          "sku": "HW-LSR-60M",
          "name": "60m Standard Measurer",
          "price": 7800,
          "stock": 18
        },
        {
          "sku": "HW-LSR-100M",
          "name": "100m Outdoor Bluetooth",
          "price": 12400,
          "stock": 12
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "BUILD5",
      "discountType": "percentage",
      "discountValue": 5,
      "minOrderValue": 20000,
      "description": "5% off site tools and renewable energy hardware"
    }
  ]
};
