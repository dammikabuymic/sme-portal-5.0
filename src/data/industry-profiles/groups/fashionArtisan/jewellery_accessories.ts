import { IndustryProfile } from "../../types";

export const jewellery_accessoriesProfile: IndustryProfile = {
  "id": "jewellery_accessories",
  "group": "FASHION & ARTISAN",
  "groupName": {
    "en": "Fashion & Artisan",
    "si": "විලාසිතා සහ අත්කම් භාණ්ඩ",
    "ta": "ஆடை & கைவினை"
  },
  "name": {
    "en": "Jewellery & Accessories",
    "si": "ස්වර්ණාභරණ සහ උපාංග (Jewellery & Accessories)",
    "ta": "நகைகள் மற்றும் பாகங்கள்"
  },
  "description": {
    "en": "Certified Ceylon royal blue sapphires, rubies, 925 sterling silver bracelets, gold necklaces and luxury watches.",
    "si": "සහතික ලත් නිල් මැණික්, රූබි, 925 රිදී ආභරණ, රන් මාල සහ අත්ඔරලෝසු.",
    "ta": "நீல மாணிக்கங்கள், ரூபி, 925 வெள்ளி நகைகள் மற்றும் தங்க மாலைகள்."
  },
  "iconName": "Shirt",
  "defaultUnit": "pieces",
  "workflowType": "ecommerce",
  "pricingModel": "Gemstone Carat, Metal Karat & Craftsmanship Fee",
  "inventoryModel": "Individual Certificate & Vault Security Serialization",
  "shippingOrBookingWorkflow": "Insured Armored Courier & Tamper-Proof Seal Box",
  "attributes": [
    {
      "key": "material",
      "label": {
        "en": "Precious Metal",
        "si": "ලෝහ වර්ගය",
        "ta": "உலோகம்"
      },
      "type": "select",
      "options": [
        "18K Yellow Gold",
        "18K White Gold",
        "14K Rose Gold",
        "925 Solid Sterling Silver",
        "Pure Platinum 950"
      ]
    },
    {
      "key": "gemstone",
      "label": {
        "en": "Gemstone Verification",
        "si": "මැණික් වර්ගය",
        "ta": "இரத்தின கல்"
      },
      "type": "select",
      "options": [
        "Natural Ceylon Blue Sapphire (Cornflower)",
        "Ceylon Royal Blue Sapphire",
        "Natural Star Ruby",
        "Rainbow Moonstone (Meetiyagoda)",
        "Conflict-Free Lab Grown Diamond"
      ]
    },
    {
      "key": "carat",
      "label": {
        "en": "Gemstone Carat Weight",
        "si": "කැරට් බර",
        "ta": "கேரட் எடை"
      },
      "type": "text",
      "placeholder": "e.g. 1.25 Carats Certified"
    },
    {
      "key": "size",
      "label": {
        "en": "Ring Size / Chain Length",
        "si": "මුදු ප්‍රමාණය / මාල දිග",
        "ta": "மோதிர அளவு / சங்கிலி நீளம்"
      },
      "type": "select",
      "options": [
        "Ring Size US 5",
        "Ring Size US 6",
        "Ring Size US 7",
        "Ring Size US 8",
        "18-inch Cable Chain",
        "20-inch Rope Chain"
      ]
    }
  ],
  "heroBadge": {
    "en": "Certified Natural Ceylon Gemstones & Hallmarked Gold",
    "si": "සහතික කළ ස්වාභාවික ලංකා මැණික් සහ රන් ආභරණ",
    "ta": "சான்றளிக்கப்பட்ட இயற்கை இலங்கை இரத்தின கற்கள்"
  },
  "heroSlogan": {
    "en": "Royal Blue Ceylon Sapphires, Handcrafted 925 Silver & Luxury Heirloom Rings",
    "si": "ප්‍රමිතියෙන් උසස් නිල් මැණික් මුදු සහ පාරම්පරික රිදී ආභරණ",
    "ta": "பாரம்பரிய நீல மாணிக்க மோதிரங்கள் மற்றும் வெள்ளி நகைகள்"
  },
  "heroSubtext": {
    "en": "Mined ethically from Ratnapura and gem-certified by government licensed laboratories with lifetime authenticity guarantees.",
    "si": "රත්නපුර මැණික් පතල්වලින් ලබාගත් ස්වාභාවික මැණික් ආභරණ.",
    "ta": "இரத்தினபுரியில் இருந்து பெறப்பட்ட உலகத்தரம் வாய்ந்த தூய இரத்தின கற்கள்."
  },
  "sampleCategories": [
    {
      "id": "cat-sapphires-gemstones",
      "name": {
        "en": "Ceylon Sapphires & Rings",
        "si": "ලංකා නිල් මැණික් සහ මුදු",
        "ta": "நீல மாணிக்க மோதிரங்கள்"
      },
      "description": {
        "en": "Natural unheated royal blue and cornflower Ceylon sapphire solitaires.",
        "si": "පිරිසිදු ස්වාභාවික නිල් මැණික් ඔබ්බවන ලද රන් මුදු.",
        "ta": "அழகிய நீல மாணிக்க கற்கள் பதிக்கப்பட்ட தங்க மோதிரங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-silver-jewellery",
      "name": {
        "en": "Handcrafted 925 Sterling Silver",
        "si": "925 ස්ටර්ලින් රිදී ආභරණ",
        "ta": "925 வெள்ளி நகைகள்"
      },
      "description": {
        "en": "Artisan moonstone filigree pendants, cuffs and delicate earrings.",
        "si": "මීටියාගොඩ සඳකැන් මැණික් ඔබ්බවූ රිදී ආභරණ.",
        "ta": "சந்திரகாந்த கல் பதிக்கப்பட்ட அழகிய வெள்ளி நகைகள்."
      },
      "image": "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-luxury-watches",
      "name": {
        "en": "Minimalist Automatic Timepieces",
        "si": "ස්වයංක්‍රීය අත්ඔරලෝසු",
        "ta": "கைக்கடிகாரங்கள்"
      },
      "description": {
        "en": "Sapphire glass mechanical automatic watches with genuine leather straps.",
        "si": "සැෆයර් වීදුරු සහිත ස්වයංක්‍රීය මැකැනිකල් ඔරලෝසු.",
        "ta": "தோல் பட்டையுடன் கூடிய நேர்த்தியான கைக்கடிகாரங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Royal Blue Ceylon Sapphire Pendant in 18K White Gold",
        "si": "18K සුදු රත්තරන් නිල් මැණික් පෙන්ඩනය",
        "ta": "18K வெள்ளை தங்கம் நீல மாணிக்க பதக்கம்"
      },
      "description": {
        "en": "1.20 carat certified oval Ceylon blue sapphire surrounded by a halo of brilliant natural diamonds.",
        "si": "කැරට් 1.20ක සහතික ලත් ස්වාභාවික නිල් මැණික් පෙන්ඩනය.",
        "ta": "வைரங்கள் சூழப்பட்ட 1.20 கேரட் நீல மாணிக்க பதக்கம்."
      },
      "price": 85000,
      "discountPrice": 78000,
      "stock": 8,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80",
      "attributes": "Metal: 18K White Gold | Gemstone: 1.20ct Natural Ceylon Sapphire | Certificate: NGJA Certified",
      "badges": "Certified Gem",
      "weight": 0.05,
      "variants": [
        {
          "sku": "JWL-SPH-08CT",
          "name": "0.80 Carat Sapphire",
          "price": 78000,
          "stock": 5
        },
        {
          "sku": "JWL-SPH-15CT",
          "name": "1.50 Carat Cushion Cut",
          "price": 145000,
          "stock": 3
        }
      ]
    },
    {
      "name": {
        "en": "Handcrafted 925 Sterling Silver Moonstone Cuff",
        "si": "සඳකැන් මැණික් ඔබ්බවූ 925 රිදී වළල්ල",
        "ta": "சந்திரகாந்த கல் பதிக்கப்பட்ட 925 வெள்ளி காப்பு"
      },
      "description": {
        "en": "Featuring an ethereal blue-flash Meetiyagoda moonstone set into an open filigree silver cuff.",
        "si": "මීටියාගොඩ නිල් පැහැති සඳකැන් මැණික් ඔබ්බවූ අලංකාර රිදී වළල්ල.",
        "ta": "நீல நிறத்தில் ஒளிரும் சந்திரகாந்த கல் பதிக்கப்பட்ட வெள்ளி காப்பு."
      },
      "price": 9500,
      "discountPrice": 8500,
      "stock": 20,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80",
      "attributes": "Metal: Solid 925 Sterling Silver | Stone: Meetiyagoda Moonstone | Finish: Anti-Tarnish Rhodium Plated",
      "badges": "Handcrafted Silver",
      "weight": 0.08,
      "variants": [
        {
          "sku": "JWL-MS-SM",
          "name": "Small (6.0-inch)",
          "price": 8500,
          "stock": 8
        },
        {
          "sku": "JWL-MS-MD",
          "name": "Medium (6.5-inch)",
          "price": 8900,
          "stock": 12
        }
      ]
    },
    {
      "name": {
        "en": "Classic Sapphire Crystal Automatic Mechanical Watch",
        "si": "මැකැනිකල් ස්වයංක්‍රීය අත්ඔරලෝසුව",
        "ta": "தானியங்கி மெக்கானிக்கல் கைக்கடிகாரம்"
      },
      "description": {
        "en": "Scratch-resistant sapphire crystal glass, 41-hour power reserve, and exhibition caseback.",
        "si": "සීරීම් රහිත සැෆයර් වීදුරුවක් සහිත උසස් ස්වයංක්‍රීය ඔරලෝසුව.",
        "ta": "கண்ணாடி கீறல் படாத நவீன தானியங்கி கைக்கடிகாரம்."
      },
      "price": 32000,
      "discountPrice": 28500,
      "stock": 12,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80",
      "attributes": "Movement: Japanese 24-Jewel Automatic | Glass: Sapphire Crystal | Strap: Italian Leather",
      "badges": "Precision Timepiece",
      "weight": 0.18,
      "variants": [
        {
          "sku": "JWL-WTC-LEA",
          "name": "Italian Leather Strap",
          "price": 28500,
          "stock": 7
        },
        {
          "sku": "JWL-WTC-MSH",
          "name": "Steel Mesh Bracelet",
          "price": 31500,
          "stock": 5
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "SPARKLE5",
      "discountType": "percentage",
      "discountValue": 5,
      "minOrderValue": 20000,
      "description": "5% off certified gemstones and luxury jewellery"
    }
  ]
};
