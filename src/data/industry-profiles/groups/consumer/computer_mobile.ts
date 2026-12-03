import { IndustryProfile } from "../../types";

export const computer_mobileProfile: IndustryProfile = {
  "id": "computer_mobile",
  "group": "CONSUMER PRODUCTS",
  "groupName": {
    "en": "Consumer Products",
    "si": "පාරිභෝගික නිෂ්පාදන",
    "ta": "நுகர்வோர் பொருட்கள்"
  },
  "name": {
    "en": "Computer & Mobile Retail",
    "si": "පරිගණක සහ ජංගම දුරකථන (Computer & Mobile)",
    "ta": "கணினி மற்றும் மொபைல் விற்பனை"
  },
  "description": {
    "en": "Productivity laptops, smartphones, 65W GaN fast chargers, mechanical keyboards and wireless peripherals.",
    "si": "ලැප්ටොප් පරිගණක, ස්මාර්ට් ජංගම දුරකථන, චාජර්, කීබෝඩ් සහ උපාංග.",
    "ta": "மடிக்கணினிகள், ஸ்மார்ட்போன்கள், சார்ஜர்கள் மற்றும் விசைப்பலகைகள்."
  },
  "iconName": "Smartphone",
  "defaultUnit": "units",
  "workflowType": "ecommerce",
  "pricingModel": "RAM/SSD Specification Matrix & Manufacturer Warranty",
  "inventoryModel": "IMEI / Serial Number Mandatory Barcoding",
  "shippingOrBookingWorkflow": "High-Value Insured Armored Parcel",
  "attributes": [
    {
      "key": "brand",
      "label": {
        "en": "Hardware Brand",
        "si": "නිෂ්පාදක සන්නාමය",
        "ta": "பிராண்ட்"
      },
      "type": "select",
      "options": [
        "Apple",
        "Dell",
        "Lenovo",
        "Asus",
        "Samsung",
        "Anker",
        "Baseus"
      ]
    },
    {
      "key": "model",
      "label": {
        "en": "Model / Variant",
        "si": "මොඩලය",
        "ta": "மாடல்"
      },
      "type": "text",
      "placeholder": "e.g. ThinkPad T14 / Galaxy S24"
    },
    {
      "key": "specification",
      "label": {
        "en": "Specs (CPU / RAM / Storage)",
        "si": "පිරිවිතර (CPU/RAM/SSD)",
        "ta": "விபரம்"
      },
      "type": "text",
      "placeholder": "e.g. Core i7, 16GB RAM, 512GB NVMe SSD"
    },
    {
      "key": "warranty",
      "label": {
        "en": "Authorized Warranty",
        "si": "වගකීම් කාලය",
        "ta": "உத்தரவாதம்"
      },
      "type": "select",
      "options": [
        "2 Years Company Direct Warranty",
        "1 Year Apple International Warranty",
        "6 Months Replacement Warranty"
      ]
    }
  ],
  "heroBadge": {
    "en": "Authorized Hardware Retail & Genuine Serial Verified",
    "si": "අලෙවියෙන් පසු පූර්ණ වගකීම සහිත පරිගණක සහ ජංගම උපාංග",
    "ta": "உத்தரவாதத்துடன் கூடிய கணினி மற்றும் மொபைல் சாதனங்கள்"
  },
  "heroSlogan": {
    "en": "Ultraslim Productivity Laptops, GaN Fast Chargers & Mechanical Keyboards",
    "si": "ලැප්ටොප් පරිගණක, වේගවත් චාජර් සහ උසස් තත්ත්වයේ කීබෝඩ්",
    "ta": "மடிக்கணினிகள், வேகமான சார்ஜர்கள் மற்றும் விசைப்பலகைகள்"
  },
  "heroSubtext": {
    "en": "Factory-sealed retail packaging with official TRCSL mobile approval and local service center backing.",
    "si": "TRCSL අනුමැතිය සහිතව නිල වගකීමක් යටතේ බෙදාහරිනු ලබයි.",
    "ta": "அரசாங்க அனுமதி பெற்ற தரமான கணினி மற்றும் மொபைல் சாதனங்கள்."
  },
  "sampleCategories": [
    {
      "id": "cat-laptops-pc",
      "name": {
        "en": "Business Laptops & Ultrabooks",
        "si": "ලැප්ටොප් පරිගණක",
        "ta": "மடிக்கணினிகள்"
      },
      "description": {
        "en": "Intel Core & AMD Ryzen thin-and-light business notebooks.",
        "si": "කාර්යාලීය සහ අධ්‍යාපනික කටයුතු සඳහා සැහැල්ලු ලැප්ටොප්.",
        "ta": "அலுவலக பயன்பாட்டிற்கு ஏற்ற இலகுரக மடிக்கணினிகள்."
      },
      "image": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-chargers-cables",
      "name": {
        "en": "GaN Chargers & Fast Hubs",
        "si": "චාජර් සහ කේබල් වර්ග",
        "ta": "சார்ஜர்கள் மற்றும் கேபிள்கள்"
      },
      "description": {
        "en": "Multi-port USB-C fast power delivery chargers for phones and laptops.",
        "si": "ලැප්ටොප් සහ දුරකථන ඉක්මනින් ආරෝපණය කරන චාජර්.",
        "ta": "வேகமாக சார்ஜ் செய்யும் நவீன சார்ஜர்கள்."
      },
      "image": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-keyboards-mice",
      "name": {
        "en": "Mechanical Keyboards & Mice",
        "si": "කීබෝඩ් සහ මවුස්",
        "ta": "விசைப்பலகை மற்றும் மவுஸ்"
      },
      "description": {
        "en": "Wireless hot-swappable mechanical keyboards and ergonomic mice.",
        "si": "සුවපහසු ටයිප් කළ හැකි මැකැනිකල් කීබෝඩ්.",
        "ta": "தட்டச்சு செய்ய சௌகரியமான விசைப்பலகைகள்."
      },
      "image": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Ultraslim 15.6-inch Productivity Laptop (16GB / 512GB SSD)",
        "si": "අඟල් 15.6 ලැප්ටොප් පරිගණකය (16GB / 512GB)",
        "ta": "15.6 அங்குல மடிக்கணினி (16GB / 512GB)"
      },
      "description": {
        "en": "Full HD anti-glare IPS display, Intel Core i5 10-Core CPU, backlit keyboard, and 9-hour battery life.",
        "si": "පැය 9ක බැටරි ආයු කාලයක් සහිත වේගවත් ලැප්ටොප් පරිගණකය.",
        "ta": "வேகமாக இயங்கும் 9 மணிநேர பேட்டரி கொண்ட மடிக்கணினி."
      },
      "price": 195000,
      "discountPrice": 185000,
      "stock": 8,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
      "attributes": "CPU: Intel Core i5 13th Gen | RAM: 16GB DDR5 | SSD: 512GB NVMe M.2 | Screen: 15.6\" FHD IPS",
      "badges": "Top Workhorse",
      "weight": 1.65,
      "variants": [
        {
          "sku": "CMP-LP-I5-16",
          "name": "Core i5 / 16GB / 512GB SSD",
          "price": 185000,
          "stock": 5
        },
        {
          "sku": "CMP-LP-I7-32",
          "name": "Core i7 / 32GB / 1TB SSD",
          "price": 245000,
          "stock": 3
        }
      ]
    },
    {
      "name": {
        "en": "65W GaN III Fast Travel Charger (2x USB-C + 1x USB-A)",
        "si": "65W GaN සුපිරි වේගවත් චාජරය",
        "ta": "65W வேகமான பயண சார்ஜர்"
      },
      "description": {
        "en": "Charge your laptop, phone, and tablet simultaneously from a single compact palm-sized adapter.",
        "si": "එකවර උපාංග 3ක් ආරෝපණය කළ හැකි කුඩා ප්‍රමාණයේ චාජරය.",
        "ta": "ஒரே நேரத்தில் 3 சாதனங்களை சார்ஜ் செய்ய உதவும் நவீன சார்ஜர்."
      },
      "price": 6800,
      "discountPrice": 6200,
      "stock": 40,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80",
      "attributes": "Wattage: 65W Max | Ports: 2x Type-C (PD 3.0), 1x Type-A (QC 4.0) | Technology: GaN III Gallium Nitride",
      "badges": "Pocket Power",
      "weight": 0.18,
      "variants": [
        {
          "sku": "CMP-GAN-BLK",
          "name": "Charcoal Black",
          "price": 6200,
          "stock": 25
        },
        {
          "sku": "CMP-GAN-WHT",
          "name": "Alpine White",
          "price": 6200,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "Wireless Dual-Mode Hot-Swappable Mechanical Keyboard",
        "si": "වයර්ලස් මැකැනිකල් කීබෝඩ් එක",
        "ta": "வயர்லெஸ் மெக்கானிக்கல் விசைப்பலகை"
      },
      "description": {
        "en": "75% compact layout with pre-lubed linear switches, sound dampening foam, and multi-device Bluetooth switching.",
        "si": "පරිගණක කිහිපයකට එකවර සම්බන්ධ කළ හැකි මැකැනිකල් කීබෝඩ් එක.",
        "ta": "பல சாதனங்களுடன் இணைக்கக்கூடிய தட்டச்சு விசைப்பலகை."
      },
      "price": 18500,
      "discountPrice": 16500,
      "stock": 20,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
      "attributes": "Layout: 75% 82-Keys | Connectivity: Bluetooth 5.0 / 2.4GHz / USB-C | Battery: 4000mAh",
      "badges": "Pro Typist",
      "weight": 0.95,
      "variants": [
        {
          "sku": "CMP-KB-RED",
          "name": "Gateron Red Linear (Quiet)",
          "price": 16500,
          "stock": 12
        },
        {
          "sku": "CMP-KB-BRN",
          "name": "Gateron Brown Tactile",
          "price": 16500,
          "stock": 8
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "TECHBOOST",
      "discountType": "fixed",
      "discountValue": 1500,
      "minOrderValue": 15000,
      "description": "LKR 1,500 off laptops and computing hardware"
    }
  ]
};
