import { IndustryProfile } from "../../types";

export const electronics_appliancesProfile: IndustryProfile = {
  "id": "electronics_appliances",
  "group": "CONSUMER PRODUCTS",
  "groupName": {
    "en": "Consumer Products",
    "si": "පාරිභෝගික නිෂ්පාදන",
    "ta": "நுகர்வோர் பொருட்கள்"
  },
  "name": {
    "en": "Electronics & Appliances",
    "si": "ඉලෙක්ට්‍රොනික සහ ගෘහ උපකරණ (Electronics & Appliances)",
    "ta": "மின்னணுவியல் மற்றும் உபகரணங்கள்"
  },
  "description": {
    "en": "Smart inverter air fryers, wireless noise cancelling headphones, robot vacuum cleaners and induction cooktops.",
    "si": "එයාර් ෆ්‍රයර්, හෙඩ්ෆෝන්, රොබෝ වැකියුම් ක්ලීනර් සහ ඉන්ඩක්ෂන් කුකර්.",
    "ta": "ஏர் பிரையர், ஹெட்போன், ரோபோ வாக்யூம் கிளீனர் மற்றும் மின்சார அடுப்புகள்."
  },
  "iconName": "Smartphone",
  "defaultUnit": "units",
  "workflowType": "ecommerce",
  "pricingModel": "Model Spec, Wattage & Extended Warranty Tier",
  "inventoryModel": "Serial Number Tracking with QR Barcode Warranty",
  "shippingOrBookingWorkflow": "Insured Fragile Electronics Foam Courier Pack",
  "attributes": [
    {
      "key": "model",
      "label": {
        "en": "Model Identifier / Series",
        "si": "මොඩල් අංකය",
        "ta": "மாடல் எண்"
      },
      "type": "text",
      "placeholder": "e.g. AF-550-PRO / NC-900X"
    },
    {
      "key": "specifications",
      "label": {
        "en": "Key Technical Specs",
        "si": "තාක්ෂණික පිරිවිතර",
        "ta": "தொழில்நுட்ப விபரம்"
      },
      "type": "text",
      "placeholder": "e.g. 5.5L Capacity, 1800W Inverter, 8 Presets"
    },
    {
      "key": "warranty",
      "label": {
        "en": "Warranty Coverage",
        "si": "වගකීම් කාලය",
        "ta": "உத்தரவாதம்"
      },
      "type": "select",
      "options": [
        "1 Year Comprehensive Warranty",
        "2 Years Extended Motor/Magnetron Warranty",
        "6 Months Agent Warranty"
      ]
    },
    {
      "key": "power",
      "label": {
        "en": "Power Consumption / Voltage",
        "si": "විදුලි පරිභෝජනය",
        "ta": "மின்னழுத்தம்"
      },
      "type": "select",
      "options": [
        "220V - 240V / 50Hz (Sri Lanka Compatible)",
        "Low Power 45W DC Motor",
        "High Power 2000W Turbo Induction"
      ]
    }
  ],
  "heroBadge": {
    "en": "Certified Energy Efficient Smart Inverter Appliances",
    "si": "විදුලිය ඉතිරි කරන නවීන ස්මාර්ට් ඉලෙක්ට්‍රොනික උපකරණ",
    "ta": "மின்சாரத்தை சேமிக்கும் நவீன உபகரணங்கள்"
  },
  "heroSlogan": {
    "en": "Touch Screen Inverter Air Fryers, Hybrid ANC Headphones & Smart Induction",
    "si": "ස්මාර්ට් එයාර් ෆ්‍රයර්, වයර්ලස් හෙඩ්ෆෝන් සහ නවීන කුකර්",
    "ta": "நவீன ஏர் பிரையர் மற்றும் வயர்லெஸ் ஹெட்போன்கள்"
  },
  "heroSubtext": {
    "en": "Sri Lanka voltage compliant (230V/50Hz) with certified local agent warranty and spare parts availability.",
    "si": "වගකීමක් සහිතව ලංකාවේ විදුලි පද්ධතියට ගැලපෙන විශ්වාසදායී උපකරණ.",
    "ta": "உத்தரவாதத்துடன் கூடிய நம்பகமான மின்னணு சாதனங்கள்."
  },
  "sampleCategories": [
    {
      "id": "cat-kitchen-appliances",
      "name": {
        "en": "Smart Kitchen Appliances",
        "si": "මුළුතැන්ගෙයි විදුලි උපකරණ",
        "ta": "சமையலறை உபகரணங்கள்"
      },
      "description": {
        "en": "Digital air fryers, induction stoves and high-torque blenders.",
        "si": "එයාර් ෆ්‍රයර්, ඉන්ඩක්ෂන් කුකර් සහ බ්ලෙන්ඩර්.",
        "ta": "ஏர் பிரையர் மற்றும் நவீன சமையலறை சாதனங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-audio-headphones",
      "name": {
        "en": "Audio & Wireless Headphones",
        "si": "ශ්‍රව්‍ය උපකරණ සහ හෙඩ්ෆෝන්",
        "ta": "ஹெட்போன்கள் மற்றும் ஸ்பீக்கர்கள்"
      },
      "description": {
        "en": "Active noise cancelling wireless headphones and Bluetooth soundbars.",
        "si": "ශබ්දය පාලනය කළ හැකි උසස් හෙඩ්ෆෝන්.",
        "ta": "சத்தத்தை குறைக்கும் நவீன வயர்லெஸ் ஹெட்போன்கள்."
      },
      "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-smart-home",
      "name": {
        "en": "Smart Home & Cleaning Bots",
        "si": "රොබෝ වැකියුම් ක්ලීනර්",
        "ta": "ரோபோ வாக்யூம் கிளீனர்"
      },
      "description": {
        "en": "Lidar navigation robotic vacuums and automated smart home sensors.",
        "si": "ස්වයංක්‍රීයව පිරිසිදු කරන රොබෝ වැකියුම්.",
        "ta": "தானாகவே வீட்டை சுத்தம் செய்யும் ரோபோ சாதனங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Digital Inverter Touch Screen Air Fryer (5.5L / 1800W)",
        "si": "ස්මාර්ට් ඩිජිටල් එයාර් ෆ්‍රයර් (ලීටර් 5.5)",
        "ta": "டிஜிட்டல் ஏர் பிரையர் (5.5 லிட்டர்)"
      },
      "description": {
        "en": "360° rapid hot air circulation reduces oil usage by 85%. Features 8 one-touch preset culinary menus.",
        "si": "තෙල් 85%ක් අඩුවෙන් ආහාර පිසින ස්මාර්ට් ඩිජිටල් එයාර් ෆ්‍රයර්.",
        "ta": "குறைந்த எண்ணெயில் சுவையாக சமைக்க உதவும் ஏர் பிரையர்."
      },
      "price": 24500,
      "discountPrice": 22500,
      "stock": 25,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=800&q=80",
      "attributes": "Capacity: 5.5L Basket | Power: 1800W Inverter | Voltage: 230V 50Hz | Warranty: 2 Years",
      "badges": "Energy Saver",
      "weight": 4.8,
      "variants": [
        {
          "sku": "ELC-AF-45L",
          "name": "4.5L Compact Touch",
          "price": 18500,
          "stock": 10
        },
        {
          "sku": "ELC-AF-55L",
          "name": "5.5L Family Digital",
          "price": 22500,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Wireless Hybrid Active Noise Cancelling Headphones",
        "si": "වයර්ලස් නෝයිස් කැන්සලින් හෙඩ්ෆෝන්",
        "ta": "வயர்லெஸ் நாய்ஸ் கேன்சலிங் ஹெட்போன்"
      },
      "description": {
        "en": "-35dB hybrid ANC technology, 40mm titanium drivers, and 60 hours playback on a single USB-C charge.",
        "si": "බාහිර ශබ්ද අවම කරන පැය 60ක් බැටරි බලය රඳන හෙඩ්ෆෝන්.",
        "ta": "வெளிப்புற சத்தத்தை குறைத்து 60 மணிநேரம் பாடல்கள் கேட்க உதவும் ஹெட்போன்."
      },
      "price": 16500,
      "discountPrice": 14500,
      "stock": 35,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
      "attributes": "Driver: 40mm Titanium Dynamic | ANC: -35dB Active | Battery: 60 Hours Playback | Bluetooth: v5.3",
      "badges": "Studio Sound",
      "weight": 0.38,
      "variants": [
        {
          "sku": "ELC-HP-BLK",
          "name": "Matte Midnight Black",
          "price": 14500,
          "stock": 20
        },
        {
          "sku": "ELC-HP-SLV",
          "name": "Pearl Silver White",
          "price": 14500,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Smart Robotic Vacuum Cleaner with Laser Lidar & Mopping",
        "si": "රොබෝ වැකියුම් ක්ලීනර්",
        "ta": "ரோபோ வாக்யூம் கிளீனர்"
      },
      "description": {
        "en": "3000Pa cyclone suction with LDS laser floor mapping and automatic water tank mopping control.",
        "si": "නිවස ස්වයංක්‍රීයව අතුගා පිසදමන රොබෝ වැකියුම් යන්ත්‍රය.",
        "ta": "தானாகவே வீட்டை கூட்டி துடைக்கும் ரோபோ சாதனம்."
      },
      "price": 52000,
      "discountPrice": 48000,
      "stock": 10,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
      "attributes": "Suction: 3000Pa | Navigation: LDS Lidar Mapping | Battery: 5200mAh (150 min run) | Warranty: 1 Year",
      "badges": "Smart Home",
      "weight": 5.5,
      "variants": [
        {
          "sku": "ELC-ROB-STD",
          "name": "Standard Auto-Dock",
          "price": 48000,
          "stock": 6
        },
        {
          "sku": "ELC-ROB-EMP",
          "name": "Pro Auto-Empty Station",
          "price": 68000,
          "stock": 4
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "SMARTTECH",
      "discountType": "fixed",
      "discountValue": 2000,
      "minOrderValue": 20000,
      "description": "LKR 2,000 off smart home appliances"
    }
  ]
};
