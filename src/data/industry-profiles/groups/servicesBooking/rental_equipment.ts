import { IndustryProfile } from "../../types";

export const rental_equipmentProfile: IndustryProfile = {
  "id": "rental_equipment",
  "group": "EXPERIENCE & RENTAL",
  "groupName": {
    "en": "Experience & Rental",
    "si": "අත්දැකීම් සහ කුලියට දීම්",
    "ta": "அனுபவம் & வாடகை"
  },
  "name": {
    "en": "Rental & Equipment Hire",
    "si": "උපකරණ සහ වාහන කුලියට දීම (Rental & Equipment)",
    "ta": "உபகரணங்கள் மற்றும் வாகன வாடகை"
  },
  "description": {
    "en": "Super silent diesel generators, concert pro audio sound packages, 4WD safari SUVs and scaffolding towers.",
    "si": "ශබ්දය රහිත ජෙනරේටර්, ප්‍රසංග සවුන්ඩ් සිස්ටම්, 4WD වාහන සහ ඉදිකිරීම් උපකරණ.",
    "ta": "ஜெனரேட்டர்கள், ஒலிபெருக்கி செட், 4WD வாகனங்கள் மற்றும் கட்டுமான சாரங்கள்."
  },
  "iconName": "Wrench",
  "defaultUnit": "days",
  "workflowType": "rental_booking",
  "pricingModel": "Daily / Weekly Rental Duration Tier & Refundable Security Deposit",
  "inventoryModel": "Asset Serial Tracking & Rental Calendar Availability",
  "shippingOrBookingWorkflow": "Heavy Equipment Lorry Delivery & Site Operational Setup",
  "attributes": [
    {
      "key": "duration",
      "label": {
        "en": "Rental Duration Unit",
        "si": "කුලියට ගන්නා කාලය",
        "ta": "வாடகை காலம்"
      },
      "type": "select",
      "options": [
        "24 Hours (Daily Hire)",
        "3 Days Event Special",
        "7 Days Weekly Package (15% Off)",
        "30 Days Monthly Construction Contract"
      ]
    },
    {
      "key": "condition",
      "label": {
        "en": "Equipment Test & Inspection",
        "si": "යන්ත්‍රයේ තත්ත්වය",
        "ta": "இயந்திர நிலை"
      },
      "type": "select",
      "options": [
        "Fully Serviced & Load Bank Tested",
        "Brand New 2026 Fleet Condition",
        "Includes Operator / Sound Engineer"
      ]
    },
    {
      "key": "deposit",
      "label": {
        "en": "Security Deposit Required",
        "si": "ඇප තැන්පතුව",
        "ta": "முன்பணம்"
      },
      "type": "text",
      "placeholder": "e.g. LKR 20,000 Refundable Deposit"
    },
    {
      "key": "availability",
      "label": {
        "en": "Site Location Delivery",
        "si": "ප්‍රවාහනය සහ සවි කිරීම",
        "ta": "டெலிவரி"
      },
      "type": "select",
      "options": [
        "Delivery & Setup Included within 30km",
        "Customer Self-Pickup from Depot"
      ]
    }
  ],
  "heroBadge": {
    "en": "Commercial Certified Machinery & Event Sound Production",
    "si": "විශ්වාසදායී ප්‍රමිතියේ ජෙනරේටර් සහ උත්සව ශබ්ද උපකරණ කුලියට දීම",
    "ta": "நிகழ்வுகளுக்கான ஜெனரேட்டர்கள் மற்றும் ஒலி அமைப்புகள்"
  },
  "heroSlogan": {
    "en": "10kVA Soundproof Diesel Generators, Concert Pro Audio Packages & Safari SUVs",
    "si": "ශබ්දය පිටනොවන ඩීසල් ජෙනරේටර් සහ සම්පූර්ණ ප්‍රසංග සවුන්ඩ් සිස්ටම්",
    "ta": "சத்தமில்லாத ஜெனரேட்டர்கள் மற்றும் ஆடியோ சிஸ்டம்கள்"
  },
  "heroSubtext": {
    "en": "Factory-maintained generator and audio fleet with 24/7 breakdown replacement guarantee and on-site engineering crew.",
    "si": "ඕනෑම උත්සවයකට හෝ ඉදිකිරීම් කටයුත්තකට පැය 24 පුරා ක්‍රියාත්මක විශ්වාසදායී සේවාව.",
    "ta": "24 மணிநேரமும் செயல்படும் உத்தரவாதத்துடன் கூடிய வாடகை சேவைகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-power-generators",
      "name": {
        "en": "Power Generation & Industrial",
        "si": "විදුලි ජනක යන්ත්‍ර (Generators)",
        "ta": "ஜெனரேட்டர்கள்"
      },
      "description": {
        "en": "Silent 5kVA to 25kVA soundproof diesel generators for events and projects.",
        "si": "උත්සව සඳහා ශබ්දය පිටනොවන ජෙනරේටර්.",
        "ta": "விழாக்களுக்கு ஏற்ற சத்தமில்லாத டீசல் ஜெனரேட்டர்கள்."
      },
      "image": "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-pro-audio-sound",
      "name": {
        "en": "Concert Sound & Event Staging",
        "si": "ප්‍රසංග ශබ්ද සහ ආලෝක පද්ධති",
        "ta": "மேடை மற்றும் ஒலி அமைப்புகள்"
      },
      "description": {
        "en": "Line array tops, dual subwoofers, wireless mics, and ambient lighting.",
        "si": "ප්‍රසංග සහ මංගල උත්සව සඳහා සවුන්ඩ් සිස්ටම්.",
        "ta": "திருமணம் மற்றும் இசை நிகழ்ச்சிகளுக்கான ஒலி அமைப்புகள்."
      },
      "image": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-vehicle-rental",
      "name": {
        "en": "Chauffeur Safari 4WD & Vans",
        "si": "සෆාරි ජීප් සහ වෑන් රථ",
        "ta": "4WD வாகனங்கள்"
      },
      "description": {
        "en": "Toyota Land Cruisers and high-roof commuter vans for island touring.",
        "si": "දිවයින පුරා සංචාරය සඳහා සුඛෝපභෝගී වාහන.",
        "ta": "சுற்றுலா பயணங்களுக்கு ஏற்ற வசதியான வாகனங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "10kVA Super Silent Diesel Generator (Daily 24-Hour Hire)",
        "si": "10kVA සද්ද නැති ඩීසල් ජෙනරේටරය (දිනකට)",
        "ta": "10kVA சைலண்ட் டீசல் ஜெனரேட்டர் (24 மணிநேரம்)"
      },
      "description": {
        "en": "Whisper-quiet canopy (<65dB at 7m). Features automatic voltage regulation (AVR), electric start, and clean sine wave output.",
        "si": "මංගල උත්සව සහ කාර්යාල සඳහා ශබ්ද රහිත පිරිසිදු විදුලිය ලබාදෙන ජෙනරේටරය.",
        "ta": "குறைந்த சத்தம் மற்றும் நிலையான மின்சாரம் தரும் டீசல் ஜெனரேட்டர்."
      },
      "price": 16500,
      "discountPrice": 14500,
      "stock": 8,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=800&q=80",
      "attributes": "Output: 10kVA / 8kW | Sound Level: <65dB at 7m | Fuel: Diesel with 8h tank | Voltage: 230V Single Phase AVR",
      "badges": "Super Silent",
      "weight": 290,
      "variants": [
        {
          "sku": "RNT-GEN-24H",
          "name": "24-Hour Event Rental",
          "price": 14500,
          "stock": 5
        },
        {
          "sku": "RNT-GEN-7DAY",
          "name": "7-Day Project Package",
          "price": 82000,
          "stock": 3
        }
      ]
    },
    {
      "name": {
        "en": "Complete Wedding & Corporate Event Pro Audio Sound Package",
        "si": "මංගල උත්සව සඳහා සම්පූර්ණ ප්‍රෝ සවුන්ඩ් පැකේජය",
        "ta": "திருமண மற்றும் நிகழ்வுகளுக்கான முழுமையான ஒலி அமைப்பு"
      },
      "description": {
        "en": "Includes 2x active 15-inch line tops, 2x 18-inch subwoofers, 4x UHF wireless mics, digital mixer, and dedicated audio engineer.",
        "si": "පැහැදිලි ශබ්දයක් ලබාදෙන ස්පීකර්, මයික්‍රෆෝන් සහ ශබ්ද පරිපාලක සහිත පැකේජය.",
        "ta": "ஸ்பீக்கர்கள், வயர்லெஸ் மைக்குகள் மற்றும் தொழில்நுட்ப வல்லுநருடன் கூடிய ஆடியோ செட்."
      },
      "price": 22000,
      "discountPrice": 18500,
      "stock": 5,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80",
      "attributes": "Speakers: 2x 15\" Active Tops, 2x 18\" Subs (4000W Peak) | Mics: 4x UHF Wireless Mics | Operator: Sound Engineer Included",
      "badges": "Turnkey Sound",
      "weight": 120,
      "variants": [
        {
          "sku": "RNT-SND-2SPK",
          "name": "2-Speaker Acoustic Setup",
          "price": 18500,
          "stock": 3
        },
        {
          "sku": "RNT-SND-4SUB",
          "name": "Concert Line Array with 4 Subwoofers",
          "price": 42000,
          "stock": 2
        }
      ]
    },
    {
      "name": {
        "en": "Luxury 4WD Toyota Land Cruiser Safari SUV with Chauffeur",
        "si": "සෆාරි 4WD ලෑන්ඩ් කෲසර් රථය (රියදුරු සමඟ)",
        "ta": "சொகுசு 4WD லேண்ட் குரூஸர் வாகனம்"
      },
      "description": {
        "en": "Modified high-stance expedition 4WD with pop-up photography roof, cooler box, and English-speaking wildlife chauffeur.",
        "si": "ඡායාරූප ගැනීමට පහසු උඩ අරින වහලයක් සහිත සුවපහසු ජීප් රථය.",
        "ta": "புகைப்படம் எடுக்க உதவும் திறக்கும் கூரையுடன் கூடிய சஃபாரி ஜீப்."
      },
      "price": 25000,
      "discountPrice": 22000,
      "stock": 6,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80",
      "attributes": "Vehicle: Toyota Land Cruiser 4x4 | Seating: 6 Window Passenger Seats | Includes: Chauffeur & 100km Fuel Allowance",
      "badges": "Expedition Ready",
      "weight": 2200,
      "variants": [
        {
          "sku": "RNT-CAR-1DAY",
          "name": "Daily 100km Allowance",
          "price": 22000,
          "stock": 4
        },
        {
          "sku": "RNT-CAR-3DAY",
          "name": "3-Day Island Expedition Package",
          "price": 58000,
          "stock": 2
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "HIRE10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 20000,
      "description": "10% off generator and event sound equipment rentals"
    }
  ]
};
