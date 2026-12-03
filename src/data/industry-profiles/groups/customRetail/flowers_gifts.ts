import { IndustryProfile } from "../../types";

export const flowers_giftsProfile: IndustryProfile = {
  "id": "flowers_gifts",
  "group": "RETAIL & OCCASION",
  "groupName": {
    "en": "Retail & Occasion",
    "si": "සිල්ලර සහ උත්සව අවස්ථා",
    "ta": "சில்லறை & நிகழ்வுகள்"
  },
  "name": {
    "en": "Flowers & Gifts",
    "si": "මල් සහ තෑගි භාණ්ඩ (Flowers & Gifts)",
    "ta": "மலர்கள் மற்றும் பரிசுகள்"
  },
  "description": {
    "en": "Fresh rose bouquets, exotic orchids, luxury fruit hampers, personalized gift domes and celebration crates.",
    "si": "නැවුම් රෝස මල් පොකුරු, ඕකිඩ්, සුබපැතුම් තෑගි කූඩ සහ විසිතුරු මල් බඳුන්.",
    "ta": "ரோஜா பூங்கொத்துகள், ஆர்க்கிட், பரிசு கூடைகள் மற்றும் நினைவு பரிசுகள்."
  },
  "iconName": "HeartHandshake",
  "defaultUnit": "arrangements",
  "workflowType": "booking",
  "pricingModel": "Stem Count, Floral Rarity & Gift Basket Addons",
  "inventoryModel": "Daily Cold-Room Stem Count & Time-Window Scheduling",
  "shippingOrBookingWorkflow": "Hand-Delivered Chilled Van with Signature Gift Card",
  "attributes": [
    {
      "key": "occasion",
      "label": {
        "en": "Celebration Occasion",
        "si": "උත්සව අවස්ථාව",
        "ta": "நிகழ்வு"
      },
      "type": "select",
      "options": [
        "Birthday Celebration",
        "Romantic Anniversary",
        "Wedding Congratulations",
        "Sympathy & Condolences",
        "Corporate Client Gift"
      ]
    },
    {
      "key": "size",
      "label": {
        "en": "Bouquet / Hamper Volume",
        "si": "ප්‍රමාණය",
        "ta": "அளவு"
      },
      "type": "select",
      "options": [
        "Classic (12 Stems)",
        "Grand Deluxe (24 Stems)",
        "Regal Splendor (50 Stems)",
        "Standard Gourmet Basket",
        "Executive VIP Hamper"
      ]
    },
    {
      "key": "customization",
      "label": {
        "en": "Personalized Greeting Card Message",
        "si": "සුබපැතුම් පතේ සටහන",
        "ta": "வாழ்த்து அட்டை செய்தி"
      },
      "type": "text",
      "placeholder": "e.g. Wishing you endless joy and happiness on your special day!"
    },
    {
      "key": "delivery_date",
      "label": {
        "en": "Guaranteed Delivery Date / Slot",
        "si": "බෙදාහැරිය යුතු දිනය",
        "ta": "டெலிவரி தேதி"
      },
      "type": "text",
      "placeholder": "e.g. 2026-10-15 Morning Slot (8am - 12pm)"
    }
  ],
  "heroBadge": {
    "en": "Fresh Hand-Tied Blooms & Curated Gourmet Gift Hampers",
    "si": "උදෑසන නෙළූ නැවුම් මල් සහ ආකර්ෂණීය තෑගි කූඩ",
    "ta": "புதிய மலர்கள் மற்றும் நேர்த்தியான பரிசு கூடைகள்"
  },
  "heroSlogan": {
    "en": "Crimson Rose Bouquets, Preserved Floral Domes & Luxury Celebration Hampers",
    "si": "රතු රෝස මල් පොකුරු, පළතුරු තෑගි කූඩ සහ විශේෂ සමරු තිළිණ",
    "ta": "சிவப்பு ரோஜாக்கள் மற்றும் சொகுசு பரிசு கூடைகள்"
  },
  "heroSubtext": {
    "en": "Arranged with premium Nuwara Eliya highland roses and exotic orchids hand-delivered in temperature-controlled vans.",
    "si": "ආදරණීයයන්ගේ විශේෂ අවස්ථා වඩාත් අලංකාර කරන නැවුම් මල් සත්කාරය.",
    "ta": "உங்கள் அன்பிற்குரியவர்களின் விசேட தினங்களை சிறப்பாக்கும் மலர் சேவைகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-fresh-bouquets",
      "name": {
        "en": "Fresh Flower Bouquets",
        "si": "නැවුම් මල් කළඹ",
        "ta": "ரோஜா பூங்கொத்துகள்"
      },
      "description": {
        "en": "Hand-tied red roses, liliums, and tropical orchids with satin ribbon.",
        "si": "නුවරඑළියේ රෝස සහ ඕකිඩ් මලින් කළ මල් කළඹ.",
        "ta": "அழகிய ரிப்பன் கட்டப்பட்ட நறுமண ரோஜா பூங்கொத்துகள்."
      },
      "image": "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-gourmet-hampers",
      "name": {
        "en": "Luxury Celebration Hampers",
        "si": "සුබපැතුම් තෑගි කූඩ",
        "ta": "பரிசு கூடைகள்"
      },
      "description": {
        "en": "Artisan chocolates, Ceylon teas, honeycomb jars and sparkling ciders.",
        "si": "චොකලට්, තේ සහ මී පැණි අඩංගු සුඛෝපභෝගී තෑගි කූඩ.",
        "ta": "சாக்லேட் மற்றும் இயற்கை பொருட்கள் நிறைந்த பரிசு கூடை."
      },
      "image": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-preserved-domes",
      "name": {
        "en": "Everlasting Preserved Flowers",
        "si": "කල්පවතින මල් බඳුන්",
        "ta": "நீண்ட நாள் மலர் அலங்காரம்"
      },
      "description": {
        "en": "Real preserved roses encased in glass bell jars that last up to 3 years.",
        "si": "වසර 3ක් නොමැලවී පවතින වීදුරු මල් බඳුන්.",
        "ta": "3 ஆண்டுகள் வாடாமல் இருக்கும் கண்ணாடி கூண்டு மலர்கள்."
      },
      "image": "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Crimson Romance Luxury Rose Bouquet (24 Stems)",
        "si": "රතු රෝස මල් 24 කළඹ",
        "ta": "24 சிவப்பு ரோஜா மலர் கொத்து"
      },
      "description": {
        "en": "Two dozen long-stemmed highland crimson roses arranged with baby's breath and imported foliage in luxury matte wrapping.",
        "si": "නුවරඑළියේ නැවුම් රතු රෝස මල් 24කින් සකසන ලද අලංකාර මල් කළඹ.",
        "ta": "காதல் மற்றும் விசேட தினங்களுக்கான 24 சிவப்பு ரோஜா மலர் கொத்து."
      },
      "price": 12500,
      "discountPrice": 11500,
      "stock": 25,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80",
      "attributes": "Stem Count: 24 Roses | Flower: Nuwara Eliya Long-Stem Rose | Foliage: Gypsophila & Eucalyptus",
      "badges": "Top Romantic",
      "weight": 1.5,
      "variants": [
        {
          "sku": "FLW-ROS-12",
          "name": "12 Stems Classic",
          "price": 6500,
          "stock": 15
        },
        {
          "sku": "FLW-ROS-24",
          "name": "24 Stems Grand",
          "price": 11500,
          "stock": 15
        },
        {
          "sku": "FLW-ROS-50",
          "name": "50 Stems Regal Splendor",
          "price": 22000,
          "stock": 5
        }
      ]
    },
    {
      "name": {
        "en": "Ceylon Heritage Gourmet Celebration Gift Hamper",
        "si": "සිලෝන් රසමුසු තෑගි කූඩය",
        "ta": "இலங்கை பாரம்பரிய பரிசு கூடை"
      },
      "description": {
        "en": "Woven rush basket loaded with single estate BOP tea, raw bee honey, spiced cashews, and artisan chocolate truffles.",
        "si": "සිලෝන් තේ, මී පැණි, කජු සහ චොකලට් පිරි අලංකාර තෑගි කූඩය.",
        "ta": "தேயிலை, தேன், முந்திரி மற்றும் சாக்லேட் அடங்கிய சுவையான பரிசு கூடை."
      },
      "price": 15800,
      "discountPrice": 14500,
      "stock": 20,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80",
      "attributes": "Basket: Handwoven Natural Reed | Contents: 5 Artisan Items | Packaging: Cellophane Ribbon Wrap",
      "badges": "VIP Gift",
      "weight": 3.2,
      "variants": [
        {
          "sku": "FLW-HMP-STD",
          "name": "Standard Gourmet Crate",
          "price": 14500,
          "stock": 12
        },
        {
          "sku": "FLW-HMP-VIP",
          "name": "Executive Luxury Hamper",
          "price": 24500,
          "stock": 8
        }
      ]
    },
    {
      "name": {
        "en": "Preserved Everlasting Rose Glass Bell Dome",
        "si": "නොමියෙන රෝස මල් වීදුරු බඳුන",
        "ta": "கண்ணாடி கூண்டு ரோஜா மலர்"
      },
      "description": {
        "en": "100% natural preserved rose that maintains fresh bloom texture for up to 3 years without water or sunlight.",
        "si": "වසර 3ක් නොමැලවී පවතින වීදුරු මල් බඳුන.",
        "ta": "தண்ணீர் தேவையின்றி 3 ஆண்டுகள் வாடாமல் இருக்கும் ரோஜா."
      },
      "price": 9200,
      "discountPrice": 8500,
      "stock": 18,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=800&q=80",
      "attributes": "Dome: Borosilicate Glass & Wooden Base | Lifespan: 3-5 Years | Height: 22cm",
      "badges": "Everlasting",
      "weight": 0.95,
      "variants": [
        {
          "sku": "FLW-DOM-RED",
          "name": "Royal Crimson Rose",
          "price": 8500,
          "stock": 10
        },
        {
          "sku": "FLW-DOM-BLU",
          "name": "Midnight Blue Rose",
          "price": 8500,
          "stock": 8
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "CELEBRATE",
      "discountType": "fixed",
      "discountValue": 1000,
      "minOrderValue": 8000,
      "description": "LKR 1,000 off fresh flower bouquets & celebration hampers"
    }
  ]
};
