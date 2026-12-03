import { IndustryProfile } from "../../types";

export const construction_homeProfile: IndustryProfile = {
  "id": "construction_home",
  "group": "PROFESSIONAL & LOCAL SERVICES",
  "groupName": {
    "en": "Professional & Local Services",
    "si": "වෘත්තීය සහ දේශීය සේවා",
    "ta": "தொழில்முறை & உள்ளூர் சேவைகள்"
  },
  "name": {
    "en": "Construction & Home Services",
    "si": "ඉදිකිරීම් සහ නිවාස සේවා (Construction & Home)",
    "ta": "கட்டுமானம் மற்றும் வீட்டு சேவைகள்"
  },
  "description": {
    "en": "Architectural blueprints, modular kitchen installations, solar rooftop turnkey packages and bathroom renovations.",
    "si": "ගෘහ නිර්මාණ සැලසුම්, නවීන පැන්ට්‍රි කබඩ්, සූර්ය බලශක්ති පද්ධති සහ නානකාමර ප්‍රතිසංස්කරණ.",
    "ta": "கட்டட வரைபடங்கள், மாடுலர் சமையலறை, சோலார் மற்றும் புதுப்பித்தல்."
  },
  "iconName": "Wrench",
  "defaultUnit": "projects",
  "workflowType": "quote",
  "pricingModel": "Square Footage Scope & Milestone Construction Contract",
  "inventoryModel": "Project Milestone Materials Procurement Schedule",
  "shippingOrBookingWorkflow": "On-Site Engineering Consultation & 3D Walkthrough Presentation",
  "attributes": [
    {
      "key": "service_area",
      "label": {
        "en": "Service Area / District",
        "si": "ප්‍රදේශය",
        "ta": "பிரதேசம்"
      },
      "type": "select",
      "options": [
        "Western Province (Colombo, Gampaha, Kalutara)",
        "Central Province (Kandy, Matale)",
        "Southern Province (Galle, Matara)"
      ]
    },
    {
      "key": "project_scope",
      "label": {
        "en": "Scope / Construction Category",
        "si": "ව්‍යාපෘති විෂය පථය",
        "ta": "திட்ட அளவு"
      },
      "type": "select",
      "options": [
        "Turnkey Residential House Construction",
        "Modern Modular Kitchen & Pantry Island",
        "Rooftop Solar PV Installation (5kW - 10kW)",
        "Complete Bathroom Waterproofing & Retiling"
      ]
    },
    {
      "key": "dimensions",
      "label": {
        "en": "Floor Area / Capacity",
        "si": "වර්ග අඩි ප්‍රමාණය",
        "ta": "சதுர அடி"
      },
      "type": "text",
      "placeholder": "e.g. 2,200 sq ft Floor Area / 10ft Linear Pantry"
    },
    {
      "key": "quotation",
      "label": {
        "en": "Quotation Mode",
        "si": "මිල ගණන් ලබාදීම",
        "ta": "விலைப்புள்ளி"
      },
      "type": "select",
      "options": [
        "Request Free On-Site Measurement & BOQ Estimate",
        "Standard Turnkey Package Booking"
      ]
    }
  ],
  "heroBadge": {
    "en": "Licensed Structural Engineers & Modular Cabinetry Specialists",
    "si": "සහතික කළ ඉංජිනේරුවන්ගේ උසස් නිවාස ඉදිකිරීම් සහ ප්‍රතිසංස්කරණ",
    "ta": "சான்றளிக்கப்பட்ட கட்டட பொறியாளர்களின் நம்பகமான சேவை"
  },
  "heroSlogan": {
    "en": "Architectural Blueprints, Marine-Grade Modular Pantries & Rooftop Solar",
    "si": "ගෘහ නිර්මාණ සැලසුම්, මැරීන් ග්‍රේඩ් පැන්ට්‍රි සහ සූර්ය බලශක්ති පද්ධති",
    "ta": "வீட்டு வரைபடங்கள், மாடுலர் கிச்சன் மற்றும் சோலார் அமைப்புகள்"
  },
  "heroSubtext": {
    "en": "Fixed-price construction contracts with zero hidden surprises, photorealistic 3D renders, and certified building materials.",
    "si": "නියමිත කාලයට, නියමිත පිරිවැයට උසස් ප්‍රමිතියෙන් ඔබේ සිහින නිවස නිමවා ගන්න.",
    "ta": "உங்கள் கனவு இல்லத்தை நேர்த்தியாக கட்டித் தரும் கட்டுமான சேவை."
  },
  "sampleCategories": [
    {
      "id": "cat-blueprints-design",
      "name": {
        "en": "Architectural Blueprints & 3D Renders",
        "si": "ගෘහ නිර්මාණ සැලසුම්",
        "ta": "கட்டட வரைபடங்கள்"
      },
      "description": {
        "en": "Council approval blueprints, structural drawings and VR 3D walkthroughs.",
        "si": "නගර සභා අනුමැතිය සහිත නිවාස සැලසුම්.",
        "ta": "அரசாங்க அனுமதி பெறும் வரைபடங்கள் மற்றும் 3D வடிவமைப்பு."
      },
      "image": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-modular-kitchens",
      "name": {
        "en": "Modular Kitchen Islands & Pantries",
        "si": "නවීන පැන්ට්‍රි කබඩ් සහ කිචන්",
        "ta": "மாடுலர் சமையலறை"
      },
      "description": {
        "en": "Marine-grade waterproof plywood cabinets with quartz stone countertops.",
        "si": "ජලයෙන් හානි නොවන උසස් ක්වාර්ට්ස් ගල් සහිත පැන්ට්‍රි පද්ධති.",
        "ta": "நீடித்த உழைக்கும் அழகான சமையலறை கேபினட்கள்."
      },
      "image": "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-solar-installations",
      "name": {
        "en": "Turnkey Rooftop Solar PV Systems",
        "si": "සූර්ය බලශක්ති පද්ධති (Solar PV)",
        "ta": "வீட்டு சோலார் அமைப்புகள்"
      },
      "description": {
        "en": "On-grid net metering solar installations with CEB/LECO utility connection.",
        "si": "විදුලි බිල බිංදුව කරන සූර්ය බලශක්ති සවි කිරීම්.",
        "ta": "மின் கட்டணத்தை குறைக்கும் வீட்டு சோலார் அமைப்புகள்."
      },
      "image": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Comprehensive Architectural Blueprint & 3D Walkthrough Package",
        "si": "සම්පූර්ණ නිවාස සැලසුම් පැකේජය",
        "ta": "முழுமையான கட்டட வரைபடம் & 3D வடிவமைப்பு"
      },
      "description": {
        "en": "Complete architectural working drawings, structural engineer certification, municipal council submission sets, and realistic 3D exterior renders.",
        "si": "ඉංජිනේරු අත්සන සහ නගර සභා අනුමැතිය සහිත සම්පූර්ණ සැලසුම.",
        "ta": "பொறியாளர் கையொப்பம் மற்றும் அனுமதிக்கு ஏற்ற வரைபடங்கள்."
      },
      "price": 85000,
      "discountPrice": 75000,
      "stock": 20,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80",
      "attributes": "Includes: Floor Plans, Elevations, Structural BOQ, 3D Render | Turnaround: 14 Days | Revisions: Up to 3 Rounds",
      "badges": "Council Approved",
      "weight": 1,
      "variants": [
        {
          "sku": "CON-BLU-1500",
          "name": "Single-Storey House (up to 1500 sq ft)",
          "price": 75000,
          "stock": 12
        },
        {
          "sku": "CON-BLU-2500",
          "name": "Two-Storey Luxury Villa (up to 2500 sq ft)",
          "price": 135000,
          "stock": 8
        }
      ]
    },
    {
      "name": {
        "en": "Modern Marine-Grade Modular Kitchen Island & Pantry (Base 10ft)",
        "si": "මැරීන් ග්‍රේඩ් පැන්ට්‍රි කබඩ් පද්ධතිය (අඩි 10)",
        "ta": "மாடுலர் சமையலறை கேபினட் (10 அடி)"
      },
      "description": {
        "en": "100% boiling-water resistant marine plywood with soft-close Blum hinges and 20mm premium engineered quartz countertop.",
        "si": "ජලයට සහ වේයන්ට ඔරොත්තු දෙන ක්වාර්ට්ස් ගල් සහිත පැන්ට්‍රිය.",
        "ta": "நீரினால் பாழாகாத நவீன சமையலறை அலமாரி."
      },
      "price": 265000,
      "discountPrice": 245000,
      "stock": 10,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80",
      "attributes": "Carcass: 18mm Marine Plywood | Countertop: 20mm Quartz Stone | Hardware: Soft-Close Telescopic | Warranty: 10 Years",
      "badges": "Marine Grade",
      "weight": 85,
      "variants": [
        {
          "sku": "CON-KT-10FT",
          "name": "Base 10ft Linear Pantry",
          "price": 245000,
          "stock": 6
        },
        {
          "sku": "CON-KT-16FT",
          "name": "Grand 16ft Island with Quartz Top",
          "price": 420000,
          "stock": 4
        }
      ]
    },
    {
      "name": {
        "en": "Turnkey On-Grid Solar PV Rooftop Installation Package (5kW)",
        "si": "5kW සූර්ය බලශක්ති පද්ධතිය",
        "ta": "5kW வீட்டு சோலார் அமைப்பு"
      },
      "description": {
        "en": "Includes Tier-1 bifacial solar panels, high-efficiency inverter, lightning surge arrestor, and complete CEB net-metering grid connection.",
        "si": "විදුලි බිල අවම කරන උසස් සූර්ය පැනල පද්ධතිය.",
        "ta": "மின்சார கட்டணத்தை முழுமையாக பூஜ்ஜியமாக்கும் சோலார் அமைப்பு."
      },
      "price": 950000,
      "discountPrice": 880000,
      "stock": 12,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80",
      "attributes": "System Capacity: 5kW On-Grid | Panels: Tier-1 580W N-Type | Inverter: Growatt / Huawei 5kW | CEB Connection: Included",
      "badges": "Zero Power Bills",
      "weight": 180,
      "variants": [
        {
          "sku": "CON-SOL-5KW",
          "name": "5kW Residential Package",
          "price": 880000,
          "stock": 7
        },
        {
          "sku": "CON-SOL-10KW",
          "name": "10kW Commercial Three-Phase",
          "price": 1650000,
          "stock": 5
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "SOLAR2026",
      "discountType": "fixed",
      "discountValue": 25000,
      "minOrderValue": 500000,
      "description": "LKR 25,000 off turnkey rooftop solar systems"
    }
  ]
};
