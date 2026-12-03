import { IndustryProfile } from "../../types";

export const salon_personal_careProfile: IndustryProfile = {
  "id": "salon_personal_care",
  "group": "EXPERIENCE & RENTAL",
  "groupName": {
    "en": "Experience & Rental",
    "si": "අත්දැකීම් සහ කුලියට දීම්",
    "ta": "அனுபவம் & வாடகை"
  },
  "name": {
    "en": "Beauty, Salon & Personal Care Services",
    "si": "රූපලාවන්‍ය සහ රූපලාවන්‍යාගාර සේවා (Beauty & Salon)",
    "ta": "அழகு நிலையம் மற்றும் சேவைகள்"
  },
  "description": {
    "en": "Keratin hair smoothing, 24K gold facials, bridal dressing packages and Ayurvedic body spa rituals.",
    "si": "කෙරටින් හෙයාර් ට්‍රීට්මන්ට්, රත්තරන් ෆේෂල්, මනාලියන් හැඩගැන්වීම සහ ආයුර්වේද ස්පා.",
    "ta": "கேரட்டின் கூந்தல் சிகிச்சை, தங்கம் பேசியல் மற்றும் மணப்பெண் அலங்காரம்."
  },
  "iconName": "Palette",
  "defaultUnit": "appointments",
  "workflowType": "booking",
  "pricingModel": "Hair Length / Session Duration & Stylist Seniority Tier",
  "inventoryModel": "Stylist Chair Calendar & Product Consumable Depletion",
  "shippingOrBookingWorkflow": "In-Salon Luxury Appointment Check-in with SMS Reminder",
  "attributes": [
    {
      "key": "service",
      "label": {
        "en": "Salon Ritual Title",
        "si": "රූපලාවන්‍ය සේවාව",
        "ta": "சேவை தலைப்பு"
      },
      "type": "select",
      "options": [
        "Royal Brazilian Keratin Smoothing",
        "24K Pure Gold Luxury Facial",
        "Ayurvedic Full Body Abhyanga & Shirodhara",
        "Bridal Makeover VIP Package"
      ]
    },
    {
      "key": "staff",
      "label": {
        "en": "Specialist Stylist / Therapist",
        "si": "විශේෂඥ ශිල්පියා",
        "ta": "நிபுணர்"
      },
      "type": "select",
      "options": [
        "Senior Master Stylist",
        "Director Stylist",
        "Ayurvedic Certified Therapist"
      ]
    },
    {
      "key": "duration",
      "label": {
        "en": "Appointment Duration",
        "si": "ගතවන කාලය",
        "ta": "நேரம்"
      },
      "type": "select",
      "options": [
        "60 Minutes Session",
        "90 Minutes Deluxe Ritual",
        "3.5 Hours Full Keratin Transformation",
        "Full Day VIP Bridal Suite"
      ]
    },
    {
      "key": "packages",
      "label": {
        "en": "Add-on Wellness Treatments",
        "si": "අමතර සත්කාර",
        "ta": "கூடுதல் சேவைகள்"
      },
      "type": "text",
      "placeholder": "e.g. Includes scalp massage, blow dry and hair serum"
    }
  ],
  "heroBadge": {
    "en": "Master Hair Artists & Award-Winning Island Day Spa",
    "si": "ප්‍රවීණ රූපලාවන්‍ය ශිල්පීන්ගේ උසස් රූපලාවන්‍යාගාර සත්කාර",
    "ta": "விருது பெற்ற நிபுணர்களின் அழகு மற்றும் ஸ்பா சேவைகள்"
  },
  "heroSlogan": {
    "en": "Brazilian Keratin Smoothing, 24K Pure Gold Facials & Ayurvedic Shirodhara",
    "si": "කෙරටින් සත්කාර, රන් ආලේපිත ෆේෂල් සහ පාරම්පරික ස්පා සත්කාර",
    "ta": "கேரட்டின் கூந்தல் பராமரிப்பு மற்றும் சொகுசு பேசியல்"
  },
  "heroSubtext": {
    "en": "Formaldehyde-free smoothing solutions, organic botanical scrubs, and dedicated private VIP treatment suites.",
    "si": "සමට සහ හිසකෙස්වලට හානි නොවන ප්‍රමිතියෙන් උසස් රූපලාවන්‍ය අත්දැකීමක්.",
    "ta": "உங்கள் அழகை பாதுகாக்கும் நவீன மற்றும் இயற்கை அழகு சிகிச்சைகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-hair-treatments",
      "name": {
        "en": "Hair Smoothing & Keratin Therapies",
        "si": "හිසකෙස් සත්කාර සහ කෙරටින්",
        "ta": "கூந்தல் சிகிச்சைகள்"
      },
      "description": {
        "en": "Frizz-free mirror shine smoothing and deep moisture hair Botox.",
        "si": "හිසකෙස් සිනිඳු කර නිරෝගී දීප්තියක් ලබාදෙන සත්කාර.",
        "ta": "கூந்தலை பளபளப்பாக மாற்றும் கேரட்டின் சிகிச்சை."
      },
      "image": "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-facials-spa",
      "name": {
        "en": "Luxury Facials & Massages",
        "si": "ෆේෂල් සහ ස්පා සත්කාර",
        "ta": "பேசியல் மற்றும் ஸ்பா"
      },
      "description": {
        "en": "Lymphatic drainage sculpting facials and warm herbal oil massages.",
        "si": "සමේ තරුණ බව රැකදෙන රත්තරන් ෆේෂල්.",
        "ta": "முகத்தை பொலிவாக்கும் சொகுசு பேசியல்."
      },
      "image": "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-bridal-packages",
      "name": {
        "en": "Bridal Makeover Packages",
        "si": "මනාලියන් හැඩගැන්වීම්",
        "ta": "மணப்பெண் அலங்காரம்"
      },
      "description": {
        "en": "Kandyan, Indian, and Western bridal styling with complete entourage care.",
        "si": "මංගල දිනය සඳහා පූර්ණ මනාලියන් හැඩගැන්වීම්.",
        "ta": "திருமணத்திற்கான முழுமையான மணப்பெண் ஒப்பனை."
      },
      "image": "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Royal Brazilian Keratin Smoothing & Intensive Repair Treatment",
        "si": "රෝයල් බ්‍රසීලියන් කෙරටින් සත්කාරය",
        "ta": "ராயல் பிரேசிலியன் கேரட்டின் சிகிச்சை"
      },
      "description": {
        "en": "Eliminates 95% of tropical frizz, seals split ends, and delivers glass-like mirror shine that lasts up to 5 months.",
        "si": "කෙස් කළඹ සිනිඳු කර නිරෝගී දීප්තියක් ලබා දෙන කෙරටින් සත්කාරය.",
        "ta": "கூந்தலை பளபளப்பாகவும் மென்மையாகவும் மாற்றும் 5 மாதங்கள் நீடிக்கும் சிகிச்சை."
      },
      "price": 18500,
      "discountPrice": 16500,
      "stock": 30,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80",
      "attributes": "Formula: 0% Formaldehyde | Duration: 3 Hours | Longevity: Up to 5 Months | Includes: Take-Home Serum",
      "badges": "Top Salon Pick",
      "weight": 0.5,
      "variants": [
        {
          "sku": "SAL-KRT-MED",
          "name": "Shoulder Length Hair",
          "price": 16500,
          "stock": 18
        },
        {
          "sku": "SAL-KRT-LNG",
          "name": "Waist Length Hair",
          "price": 22500,
          "stock": 12
        }
      ]
    },
    {
      "name": {
        "en": "24K Pure Gold Luxury Illuminating & Lymphatic Facial",
        "si": "24K රත්තරන් මුහුණු සත්කාරය (ෆේෂල්)",
        "ta": "24K கோல்ட் ஃபேஷியல் மற்றும் மசாஜ்"
      },
      "description": {
        "en": "Deep ultrasonic pore cleansing followed by 24K gold leaf sheet application and cold jade stone contour sculpting.",
        "si": "සමට දීප්තිමත් රන්වන් පැහැයක් සහ තරුණ බවක් ගෙනෙන සත්කාරය.",
        "ta": "தங்க இலைகள் கொண்டு முகத்தை பிரகாசமாக்கும் சொகுசு ஃபேஷியல்."
      },
      "price": 9500,
      "discountPrice": 8500,
      "stock": 25,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80",
      "attributes": "Duration: 75 Minutes | Skin Type: Dull, Mature, Pigmented | Treatment: 24K Gold Foil Mask + Collagen Ampoule",
      "badges": "Radiance Glow",
      "weight": 0.3,
      "variants": [
        {
          "sku": "SAL-FCL-STD",
          "name": "60-Min Classic Glow",
          "price": 8500,
          "stock": 15
        },
        {
          "sku": "SAL-FCL-DLX",
          "name": "90-Min Deluxe with Neck & Décolleté",
          "price": 12500,
          "stock": 10
        }
      ]
    },
    {
      "name": {
        "en": "Traditional Ayurvedic Full Body Abhyanga & Shirodhara",
        "si": "සාම්ප්‍රදායික ආයුර්වේද අභ්‍යංග සහ ශිරෝධාරා",
        "ta": "பாரம்பரிய ஆயுர்வேத மசாஜ் & சிரோதாரா"
      },
      "description": {
        "en": "Warm medicated herbal oil full body synchronization massage followed by 30 minutes of continuous warm oil forehead flow for mental calm.",
        "si": "මානසික සුවය සහ ශරීරයේ වෙහෙස නිවන සාම්ප්‍රදායික ශිරෝධාරා සත්කාරය.",
        "ta": "மன அமைதி மற்றும் உடல் சோர்வை நீக்கும் பாரம்பரிய ஆயுர்வேத சிகிச்சை."
      },
      "price": 8500,
      "discountPrice": 7200,
      "stock": 20,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=800&q=80",
      "attributes": "Duration: 90 Minutes Total | Oils: Medicated Mahanarayana Oil | Therapist: Certified Ayurvedic Therapist",
      "badges": "Stress Relief",
      "weight": 0.5,
      "variants": [
        {
          "sku": "SAL-AYU-75",
          "name": "75-Min Relaxing Abhyanga",
          "price": 7200,
          "stock": 12
        },
        {
          "sku": "SAL-AYU-120",
          "name": "120-Min Royal Rejuvenation (Abhyanga + Shirodhara)",
          "price": 12800,
          "stock": 8
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "GLOWSALON",
      "discountType": "fixed",
      "discountValue": 1000,
      "minOrderValue": 8000,
      "description": "LKR 1,000 off luxury salon facials and keratin smoothing"
    }
  ]
};
