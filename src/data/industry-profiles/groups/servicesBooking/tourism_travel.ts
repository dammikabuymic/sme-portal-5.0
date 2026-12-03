import { IndustryProfile } from "../../types";

export const tourism_travelProfile: IndustryProfile = {
  "id": "tourism_travel",
  "group": "EXPERIENCE & RENTAL",
  "groupName": {
    "en": "Experience & Rental",
    "si": "අත්දැකීම් සහ කුලියට දීම්",
    "ta": "அனுபவம் & வாடகை"
  },
  "name": {
    "en": "Tourism, Accommodation & Travel",
    "si": "සංචාරක, නවාතැන් සහ විනෝද චාරිකා (Tourism & Travel)",
    "ta": "சுற்றுலா மற்றும் தங்குமிடங்கள்"
  },
  "description": {
    "en": "Private mountain villas, Yala leopard safari expeditions, whale watching cruises and historic heritage tours.",
    "si": "කඳුකර විලා, වනජීවී සෆාරි, තල්මසුන් නැරඹීම සහ සංචාරක පැකේජ.",
    "ta": "சொகுசு வில்லாக்கள், சஃபாரி பயணங்கள் மற்றும் திமிங்கல பார்வை படகுகள்."
  },
  "iconName": "Palette",
  "defaultUnit": "nights",
  "workflowType": "rental_booking",
  "pricingModel": "Per Night / Expedition Rate with Seasonal Peak Multiplier",
  "inventoryModel": "Real-Time Villa Room Calendar & Safari Seat Availability",
  "shippingOrBookingWorkflow": "Instant Booking Voucher & Dedicated Guest Butler Concierge",
  "attributes": [
    {
      "key": "guests",
      "label": {
        "en": "Guest Occupancy Capacity",
        "si": "නවාතැන් ගන්නා පිරිස",
        "ta": "விருந்தினர் எண்ணிக்கை"
      },
      "type": "select",
      "options": [
        "2 Adults (Couple Villa)",
        "4 Guests (Family Suite)",
        "Up to 8 Guests (Exclusive Villa Buyout)",
        "Single Explorer"
      ]
    },
    {
      "key": "dates",
      "label": {
        "en": "Check-In & Check-Out Dates",
        "si": "දිනයන්",
        "ta": "தேதிகள்"
      },
      "type": "text",
      "placeholder": "e.g. 2026-11-10 to 2026-11-13"
    },
    {
      "key": "season",
      "label": {
        "en": "Travel Season Tier",
        "si": "සංචාරක සමය",
        "ta": "பருவம்"
      },
      "type": "select",
      "options": [
        "Regular Season",
        "Peak Holiday Season (Dec - Feb)",
        "Low Season Special Offer"
      ]
    },
    {
      "key": "addons",
      "label": {
        "en": "Curated Experiences & Dining",
        "si": "අමතර අත්දැකීම්",
        "ta": "கூடுதல் வசதிகள்"
      },
      "type": "text",
      "placeholder": "e.g. Includes organic estate breakfast and private pool"
    }
  ],
  "heroBadge": {
    "en": "Handpicked Boutique Hideaways & Certified Naturalist Guides",
    "si": "සුන්දර ලංකාවේ අමතක නොවන සංචාරක නවාතැන් සහ සෆාරි අත්දැකීම්",
    "ta": "மறக்க முடியாத இலங்கை சுற்றுலா மற்றும் தங்குமிட அனுபவங்கள்"
  },
  "heroSlogan": {
    "en": "Ella Cliffside Plunge Pool Villas, Yala Private 4x4 Safaris & Whale Watching",
    "si": "ඇල්ල කඳුකර විලා, යාල දිවියන් බලන සෆාරි සහ තල්මසුන් නැරඹීම",
    "ta": "மலை உச்சியில் அமைந்த வில்லாக்கள் மற்றும் சஃபாரி பயணங்கள்"
  },
  "heroSubtext": {
    "en": "Immersive luxury stays honoring local communities and Sri Lanka's breathtaking biodiversity.",
    "si": "ස්වාභාවික සෞන්දර්යය විඳිමින් විවේකය ගතකිරීමට සුපිරි නවාතැන් පහසුකම්.",
    "ta": "இயற்கை எழில் கொஞ்சும் சூழலில் சொகுசான தங்குமிட வசதிகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-boutique-villas",
      "name": {
        "en": "Private Boutique Villas & Suites",
        "si": "සුඛෝපභෝගී විලා සහ නවාතැන්",
        "ta": "சொகுசு வில்லாக்கள்"
      },
      "description": {
        "en": "Ella mountain rim plunge pools and Galle Fort colonial mansions.",
        "si": "පෞද්ගලික පිහිනුම් තටාක සහිත නිස්කලංක නවාතැන්.",
        "ta": "தனியார் நீச்சல் குளம் கொண்ட மலை மற்றும் கடற்கரை வில்லாக்கள்."
      },
      "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-wildlife-safaris",
      "name": {
        "en": "Wildlife Safaris & Sea Cruises",
        "si": "වනජීවී සෆාරි සහ මුහුදු චාරිකා",
        "ta": "சஃபாரி மற்றும் படகு சவாரி"
      },
      "description": {
        "en": "Private 4x4 leopard expeditions and Mirissa blue whale excursions.",
        "si": "යාල දිවියන් නැරඹීම සහ මිරිස්සේ තල්මසුන් සෙවීම.",
        "ta": "யாழ சிறுத்தை சஃபாரி மற்றும் திமிங்கல பார்வை படகு பயணம்."
      },
      "image": "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-heritage-tours",
      "name": {
        "en": "Cultural & Heritage Excursions",
        "si": "ඓතිහාසික සංචාරක ස්ථාන",
        "ta": "கலாச்சார சுற்றுலா"
      },
      "description": {
        "en": "Galle Fort ramparts walking tours and Sigiriya sunrise climbs.",
        "si": "ගාලු කොටුව සහ සීගිරිය නැරඹීමේ චාරිකා.",
        "ta": "காலி கோட்டை மற்றும் சிகிரியா வரலாற்று சிறப்புமிக்க இடங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Ella Cloud Forest Panoramic Villa Suite (Per Night / 2 Guests)",
        "si": "ඇල්ල ක්ලවුඩ් ෆොරස්ට් සුපිරි විලා (රාත්‍රියකට)",
        "ta": "எல்லா கிளவுட் பாரஸ்ட் சொகுசு வில்லா (ஒரு இரவுக்கு)"
      },
      "description": {
        "en": "Perched on the cliff edge with heated infinity plunge pool, floor-to-ceiling mountain views, and private butler gourmet breakfast.",
        "si": "කඳු පන්තියට මුහුණලා පිහිටි පෞද්ගලික පූල් සහිත සුඛෝපභෝගී විලාව.",
        "ta": "மலை உச்சியில் அமைந்த நீச்சல் குளம் கொண்ட இயற்கை எழில் கொஞ்சும் அறை."
      },
      "price": 28500,
      "discountPrice": 24500,
      "stock": 5,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
      "attributes": "Occupancy: 2 Guests | Pool: Heated Private Plunge Pool | Meals: Gourmet Breakfast Included | Check-in: 2:00 PM",
      "badges": "Mountain Luxury",
      "weight": 1,
      "variants": [
        {
          "sku": "TRV-VIL-WKDAY",
          "name": "Weekday Bed & Breakfast (2 Guests)",
          "price": 24500,
          "stock": 3
        },
        {
          "sku": "TRV-VIL-WKEND",
          "name": "Weekend Half-Board with Dinner",
          "price": 32500,
          "stock": 2
        }
      ]
    },
    {
      "name": {
        "en": "Yala National Park Private 4x4 Leopard Safari Expedition",
        "si": "යාල ජාතික වනෝද්‍යානයේ පෞද්ගලික 4x4 සෆාරි චාරිකාව",
        "ta": "யாழ தேசிய பூங்கா தனிப்பட்ட 4x4 சஃபாரி பயணம்"
      },
      "description": {
        "en": "Exclusive customized modified Toyota Land Cruiser with senior wildlife naturalist guide. Early park entry for leopard and elephant sightings.",
        "si": "පළපුරුදු වනජීවී මගපෙන්වන්නෙකු සමඟ යාල වන මැදට යන සෆාරිය.",
        "ta": "சிறுத்தை மற்றும் யானைகளை பார்க்க உதவும் சிறப்பு சஃபாரி ஜீப் பயணம்."
      },
      "price": 26000,
      "discountPrice": 22000,
      "stock": 8,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=800&q=80",
      "attributes": "Vehicle: Modified High-Stance 4x4 Jeep | Duration: 4 Hours (Morning 6am - 10am) | Guide: Certified Naturalist",
      "badges": "Wild Leopard",
      "weight": 1,
      "variants": [
        {
          "sku": "TRV-SAF-HALF",
          "name": "Half-Day 4-Hour Morning Safari",
          "price": 22000,
          "stock": 5
        },
        {
          "sku": "TRV-SAF-FULL",
          "name": "Full-Day 10-Hour Deep Trek with Lunch",
          "price": 36000,
          "stock": 3
        }
      ]
    },
    {
      "name": {
        "en": "Galle Fort Historic Ramparts Walking Tour & High Tea",
        "si": "ගාලු කොටුව ඓතිහාසික චාරිකාව සහ හයි ටී",
        "ta": "காலி கோட்டை வரலாற்று நடைபயணம்"
      },
      "description": {
        "en": "2.5 hour guided heritage walk through Dutch colonial ramparts followed by Ceylon spiced high tea at a historic merchant villa.",
        "si": "ලන්දේසි බලකොටුව සහ පැරණි නගරය ගවේෂණය කරමින් තේ පානය විඳගැනීම.",
        "ta": "டச்சு கோட்டையை சுற்றி பார்த்து சுவையான தேநீர் அருந்தும் பயணம்."
      },
      "price": 9500,
      "discountPrice": 8500,
      "stock": 15,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80",
      "attributes": "Duration: 2.5 Hours | Group: Private up to 4 Guests | Refreshment: High Tea Included",
      "badges": "Cultural Walk",
      "weight": 1,
      "variants": [
        {
          "sku": "TRV-GAL-CPL",
          "name": "Couple Private Walk (2 Pax)",
          "price": 8500,
          "stock": 10
        },
        {
          "sku": "TRV-GAL-FAM",
          "name": "Family / Group (up to 6 Pax)",
          "price": 16500,
          "stock": 5
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "WANDERLUST",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 20000,
      "description": "10% off boutique villa reservations and wildlife safaris"
    }
  ]
};
