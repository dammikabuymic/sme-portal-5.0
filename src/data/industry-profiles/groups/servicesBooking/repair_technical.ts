import { IndustryProfile } from "../../types";

export const repair_technicalProfile: IndustryProfile = {
  "id": "repair_technical",
  "group": "PROFESSIONAL & LOCAL SERVICES",
  "groupName": {
    "en": "Professional & Local Services",
    "si": "වෘත්තීය සහ දේශීය සේවා",
    "ta": "தொழில்முறை & உள்ளூர் சேவைகள்"
  },
  "name": {
    "en": "Repair & Technical Services",
    "si": "අලුත්වැඩියා සහ තාක්ෂණික සේවා (Repair & Technical)",
    "ta": "பழுதுபார்த்தல் மற்றும் தொழில்நுட்ப சேவைகள்"
  },
  "description": {
    "en": "Inverter split AC deep chemical cleaning, electrical safety audits, CCTV camera servicing and plumbing repairs.",
    "si": "වායු සමීකරණ යන්ත්‍ර සේදීම, විදුලි කාර්මික සේවා, සීසීටීවී සහ නළ අලුත්වැඩියාව.",
    "ta": "ஏசி சர்வீஸ், மின்சார பழுதுபார்த்தல், சிசிடிவி மற்றும் பிளம்பிங் சேவைகள்."
  },
  "iconName": "Wrench",
  "defaultUnit": "services",
  "workflowType": "booking",
  "pricingModel": "Unit Inspection Fee & Multi-Unit Volume Discounts",
  "inventoryModel": "Technician Vehicle Van Schedule & On-Demand Dispatch",
  "shippingOrBookingWorkflow": "On-Site Doorstep Service Appointment with GPS Tech Tracking",
  "attributes": [
    {
      "key": "service_type",
      "label": {
        "en": "Technical Service Discipline",
        "si": "සේවා වර්ගය",
        "ta": "சேவை வகை"
      },
      "type": "select",
      "options": [
        "Inverter Split AC Full Chemical Wash",
        "Electrical Short Circuit & Safety Audit",
        "CCTV System Fault Inspection & Rewiring",
        "Water Pump & Plumbing Diagnostics"
      ]
    },
    {
      "key": "location",
      "label": {
        "en": "Service District / Area",
        "si": "සේවාව අවශ්‍ය ප්‍රදේශය",
        "ta": "இடம்"
      },
      "type": "select",
      "options": [
        "Colombo & Suburbs (Zone 1)",
        "Gampaha District (Zone 2)",
        "Kalutara Coastal Belt (Zone 3)"
      ]
    },
    {
      "key": "appointment",
      "label": {
        "en": "Preferred Service Slot",
        "si": "දිනය සහ වේලාව",
        "ta": "நேரம்"
      },
      "type": "text",
      "placeholder": "e.g. Tomorrow 10:00 AM - 12:00 PM"
    },
    {
      "key": "quotation",
      "label": {
        "en": "Service Warranty",
        "si": "වගකීම",
        "ta": "உத்தரவாதம்"
      },
      "type": "select",
      "options": [
        "90 Days Workmanship Guarantee",
        "30 Days Leak-Free Guarantee",
        "Parts Replacement Manufacturer Warranty"
      ]
    }
  ],
  "heroBadge": {
    "en": "Certified HVAC Technicians & Licensed Electricians",
    "si": "පුහුණු කාර්මික ශිල්පීන්ගේ විශ්වාසදායී අලුත්වැඩියා සේවා",
    "ta": "சான்றளிக்கப்பட்ட தொழில் வல்லுநர்களின் பழுதுபார்க்கும் சேவை"
  },
  "heroSlogan": {
    "en": "Complete Inverter AC Chemical Cleaning, Electrical Fault Diagnostics & CCTV Fixes",
    "si": "වායු සමීකරණ යන්ත්‍ර සේවා, විදුලි කාර්මික සහ සීසීටීවී නඩත්තු සේවා",
    "ta": "ஏசி சர்வீஸ் மற்றும் மின்சார பழுதுபார்க்கும் சேவைகள்"
  },
  "heroSubtext": {
    "en": "Equipped with digital manifold pressure gauges, coil foam cleaners, and thermal cameras. Guaranteed on-time arrival.",
    "si": "නිවසටම පැමිණ ක්ෂණිකව සහ පිළිවෙළකට සේවා සපයනු ලැබේ.",
    "ta": "உங்கள் இல்லத்திற்கே வந்து தரமாக பழுதுபார்த்து தரும் தொழில்நுட்ப சேவை."
  },
  "sampleCategories": [
    {
      "id": "cat-ac-services",
      "name": {
        "en": "Air Conditioner Servicing & Repairs",
        "si": "වායු සමීකරණ සේවා (AC)",
        "ta": "ஏசி பழுதுபார்த்தல்"
      },
      "description": {
        "en": "High-pressure chemical coil washes, gas leak diagnostics and PCB repairs.",
        "si": "පූර්ණ කෙමිකල් වොෂ් සහ ගෑස් කාන්දු පරීක්ෂාවන්.",
        "ta": "ஏசி முழுமையான சுத்தம் மற்றும் கேஸ் நிரப்பும் சேவை."
      },
      "image": "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-electrical-repairs",
      "name": {
        "en": "Electrical Audits & Diagnostics",
        "si": "විදුලි කාර්මික සේවා",
        "ta": "மின்சார வேலைகள்"
      },
      "description": {
        "en": "Trip switch RCCB testing, power surge protection and concealed wiring repairs.",
        "si": "විදුලි කාන්දුවීම් සහ ත්‍රිප් ස්විච පරීක්ෂා කිරීම.",
        "ta": "மின்சார கசிவு மற்றும் வயரிங் பழுதுபார்க்கும் வேலைகள்."
      },
      "image": "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-cctv-networking",
      "name": {
        "en": "CCTV Security & Network Repair",
        "si": "සීසීටීවී සහ ජාලගත කිරීම්",
        "ta": "சிசிடிவி பழுதுபார்த்தல்"
      },
      "description": {
        "en": "Camera video loss troubleshooting, mobile view configuration and DVR recovery.",
        "si": "සීසීටීවී කැමරා පද්ධති අලුත්වැඩියාව.",
        "ta": "சிசிடிவி கேமரா மற்றும் நெட்வொர்க் சரிசெய்தல்."
      },
      "image": "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Complete Inverter Split AC Deep Chemical Wash & Pressure Clean",
        "si": "ඉන්වර්ටර් AC කෙමිකල් වොෂ් සේවාව",
        "ta": "இன்வெர்ட்டர் ஏசி முழுமையான கெமிக்கல் வாஷ்"
      },
      "description": {
        "en": "Comprehensive disassembly of blower wheel, evaporator coil foam pressure clean, drain tray unclogging, and gas pressure check.",
        "si": "බ්ලෝවර් වීල් ගලවා පිරිසිදු කරන පූර්ණ වායු සමීකරණ සේවාව.",
        "ta": "ஏசியை முழுமையாக கழற்றி தூய்மைப்படுத்தும் கெமிக்கல் வாஷ்."
      },
      "price": 5200,
      "discountPrice": 4500,
      "stock": 40,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80",
      "attributes": "Scope: Indoor & Outdoor Units | Pressure: Hydro Coil Foam Clean | Gas Check: R32 / R410A Check Included",
      "badges": "Popular Service",
      "weight": 1,
      "variants": [
        {
          "sku": "REP-AC-1UNIT",
          "name": "Single AC (9000-12000 BTU)",
          "price": 4500,
          "stock": 25
        },
        {
          "sku": "REP-AC-2UNIT",
          "name": "Dual AC Home Bundle (2 Units)",
          "price": 8200,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Residential Electrical Safety Audit & Short-Circuit Diagnostic",
        "si": "නිවසේ විදුලි ආරක්ෂණ පරීක්ෂාව",
        "ta": "வீட்டு மின்சார பாதுகாப்பு சோதனை"
      },
      "description": {
        "en": "Megger insulation resistance testing, earthing electrode ohm verification, and circuit breaker trip testing.",
        "si": "අකුණු සහ විදුලි අනතුරු වළක්වන පූර්ණ තාක්ෂණික පරීක්ෂාව.",
        "ta": "மின்சார அதிர்ச்சி மற்றும் தீ விபத்துகளை தடுக்கும் பாதுகாப்பு ஆய்வு."
      },
      "price": 7500,
      "discountPrice": 6500,
      "stock": 30,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
      "attributes": "Equipment: Megger Insulation Tester, Thermal Clamp Meter | Report: Official Safety Compliance Certificate",
      "badges": "Certified Electrician",
      "weight": 0.5,
      "variants": [
        {
          "sku": "REP-ELE-SGL",
          "name": "Single Floor Home Audit",
          "price": 6500,
          "stock": 20
        },
        {
          "sku": "REP-ELE-MLT",
          "name": "Multi-Story House Comprehensive",
          "price": 11000,
          "stock": 10
        }
      ]
    },
    {
      "name": {
        "en": "CCTV Camera System Fault Finding & DVR Reconfiguration",
        "si": "සීසීටීවී කැමරා නඩත්තු සේවාව",
        "ta": "சிசிடிவி கேமரா பழுதுபார்த்தல்"
      },
      "description": {
        "en": "Fix video loss issues, replace failed baluns and power supplies, and restore smartphone remote monitoring.",
        "si": "දුරකථනයෙන් කැමරා නැරඹිය හැකි පරිදි යළි සකස් කිරීම සහ අලුත්වැඩියාව.",
        "ta": "கேமரா வேலை செய்யாத சிக்கல்களை தீர்த்து மொபைலில் இணைக்கும் சேவை."
      },
      "price": 6500,
      "discountPrice": 5500,
      "stock": 25,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=800&q=80",
      "attributes": "Scope: Up to 8 Cameras Diagnostic | Includes: Cable Continuity & Remote App Setup",
      "badges": "Security Tech",
      "weight": 0.5,
      "variants": [
        {
          "sku": "REP-CCTV-4CAM",
          "name": "4-Camera System Inspection",
          "price": 5500,
          "stock": 15
        },
        {
          "sku": "REP-CCTV-8CAM",
          "name": "8-16 Camera System Diagnostic",
          "price": 9500,
          "stock": 10
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "FIXMYAC",
      "discountType": "fixed",
      "discountValue": 500,
      "minOrderValue": 4000,
      "description": "LKR 500 off split AC chemical wash services"
    }
  ]
};
