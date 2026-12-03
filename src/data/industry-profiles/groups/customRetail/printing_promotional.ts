import { IndustryProfile } from "../../types";

export const printing_promotionalProfile: IndustryProfile = {
  "id": "printing_promotional",
  "group": "CUSTOM & COMMERCIAL PRODUCTION",
  "groupName": {
    "en": "Custom & Commercial Production",
    "si": "අභිරුචි සහ වාණිජ නිෂ්පාදන",
    "ta": "தனிப்பயன் & வணிக உற்பத்தி"
  },
  "name": {
    "en": "Printing & Promotional Products",
    "si": "මුද්‍රණ සහ ප්‍රවර්ධන නිෂ්පාදන (Printing & Promotional)",
    "ta": "அச்சிடுதல் மற்றும் விளம்பர தயாரிப்புகள்"
  },
  "description": {
    "en": "Foil stamped business cards, outdoor vinyl banners, custom product packaging boxes and branded eco tote bags.",
    "si": "ව්‍යාපාරික කාඩ්පත්, බැනර්, නිෂ්පාදන ඇසුරුම් සහ සන්නාමගත රෙදි බෑග්.",
    "ta": "விசிட்டிங் கார்டுகள், பதாகைகள், பேக்கிங் பெட்டிகள் மற்றும் பைகள்."
  },
  "iconName": "Printer",
  "defaultUnit": "units",
  "workflowType": "quote",
  "pricingModel": "Quantity Tier (250 / 500 / 1000 Pcs) & Finishing Finishes",
  "inventoryModel": "Stock Substrate (GSM Paper / Vinyl Roll) & Press Queue",
  "shippingOrBookingWorkflow": "Waterproof Rigid Board Courier Box",
  "attributes": [
    {
      "key": "size",
      "label": {
        "en": "Dimensions / Standard Size",
        "si": "ප්‍රමාණය",
        "ta": "அளவு"
      },
      "type": "select",
      "options": [
        "Standard Business Card (3.5\" x 2\")",
        "Vinyl Banner 6ft x 3ft",
        "Vinyl Banner 8ft x 4ft",
        "A4 Letterhead",
        "Cotton Tote 15\" x 16\""
      ]
    },
    {
      "key": "material",
      "label": {
        "en": "Paper GSM / Substrate",
        "si": "කඩදාසි ඝනකම / ද්‍රව්‍ය",
        "ta": "காகித தரம்"
      },
      "type": "select",
      "options": [
        "400 GSM Velvet Soft Touch Board",
        "450 GSM Heavy Textured Linen",
        "510 GSM Heavyweight PVC Banner",
        "100% Unbleached 8oz Cotton"
      ]
    },
    {
      "key": "quantity",
      "label": {
        "en": "Print Batch Volume",
        "si": "මුද්‍රණ ප්‍රමාණය",
        "ta": "அச்சு எண்ணிக்கை"
      },
      "type": "select",
      "options": [
        "Box of 250 Cards",
        "Box of 500 Cards",
        "Box of 1000 Cards",
        "Pack of 100 Totes",
        "Single Large Banner"
      ]
    },
    {
      "key": "artwork",
      "label": {
        "en": "Artwork Submission Status",
        "si": "නිර්මාණ ගොනුව (Artwork)",
        "ta": "வடிவமைப்பு கோப்பு"
      },
      "type": "select",
      "options": [
        "Print-Ready PDF File Uploaded",
        "Request Graphic Design Assistance",
        "Template Customizer Online"
      ]
    },
    {
      "key": "production",
      "label": {
        "en": "Turnaround Time",
        "si": "නිමවීමට ගතවන කාලය",
        "ta": "தயாரிப்பு காலம்"
      },
      "type": "select",
      "options": [
        "Standard 3-4 Working Days",
        "Express 24-Hour Rush Turnaround"
      ]
    }
  ],
  "heroBadge": {
    "en": "High-Definition Offset Printing & Luxury Finishes",
    "si": "උසස් තත්ත්වයේ වර්ණ මුද්‍රණ සහ ප්‍රවර්ධන සේවා",
    "ta": "உயர்தர வண்ண அச்சிடுதல் மற்றும் விளம்பர சேவைகள்"
  },
  "heroSlogan": {
    "en": "Velvet Gold Foil Business Cards, Outdoor Vinyl Banners & Custom Branded Packaging",
    "si": "ව්‍යාපාරික කාඩ්පත්, බැනර් සහ ඇසුරුම් පෙට්ටි මුද්‍රණය",
    "ta": "விசிட்டிங் கார்டுகள், பதாகைகள் மற்றும் பேக்கிங் பெட்டிகள்"
  },
  "heroSubtext": {
    "en": "State-of-the-art Japanese Heidelberg presses delivering ultra-crisp vector typography and true Pantone color accuracy.",
    "si": "පැහැදිලි වර්ණ සංකලනයෙන් යුත් පරිගණකගත උසස් මුද්‍රණ අත්දැකීම.",
    "ta": "துல்லியமான வண்ணங்களுடன் உங்கள் வர்த்தகத்திற்கான அச்சு சேவைகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-business-cards",
      "name": {
        "en": "Luxury Business Cards",
        "si": "ව්‍යාපාරික කාඩ්පත්",
        "ta": "விசிட்டிங் கார்டுகள்"
      },
      "description": {
        "en": "Gold foil, spot UV and velvet matte laminated corporate identity cards.",
        "si": "රන්වන් අකුරු සහ මැට් නිමාව සහිත ව්‍යාපාරික කාඩ්පත්.",
        "ta": "தங்க எழுத்துக்கள் பொறிக்கப்பட்ட அழகான விசிட்டிங் கார்டுகள்."
      },
      "image": "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-banners-signage",
      "name": {
        "en": "Outdoor Banners & Signage",
        "si": "බැනර් සහ ප්‍රදර්ශන පුවරු",
        "ta": "விளம்பர பதாகைகள்"
      },
      "description": {
        "en": "UV-resistant weatherproof vinyl mesh banners with brass eyelets.",
        "si": "වැස්සට සහ අව්වට ඔරොත්තු දෙන බැනර්.",
        "ta": "மழை மற்றும் வெயிலை தாங்கக்கூடிய விளம்பர பதாகைகள்."
      },
      "image": "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-branded-merch",
      "name": {
        "en": "Custom Packaging & Cotton Totes",
        "si": "සන්නාමගත රෙදි බෑග් සහ පෙට්ටි",
        "ta": "பேக்கிங் பெட்டிகள் மற்றும் பைகள்"
      },
      "description": {
        "en": "Silkscreen printed natural canvas tote bags and custom rigid gift boxes.",
        "si": "සමාගමේ නම මුද්‍රණය කළ කපු බෑග් සහ තෑගි පෙට්ටි.",
        "ta": "லோகோ பொறிக்கப்பட்ட துணி பைகள் மற்றும் பெட்டிகள்."
      },
      "image": "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Velvet Soft-Touch Gold Foil Business Cards (500 Cards)",
        "si": "රන් අකුරු සහිත ව්‍යාපාරික කාඩ්පත් (කාඩ් 500)",
        "ta": "தங்க எழுத்து பொறித்த விசிட்டிங் கார்டுகள் (500 கார்டுகள்)"
      },
      "description": {
        "en": "400 GSM heavy silk board with double-sided velvet lamination and metallic gold hot foil stamping.",
        "si": "ඝනකම කාඩ්බෝඩ් මත රන්වන් පැහැති අකුරින් නිමවූ කාඩ්පත් 500ක්.",
        "ta": "தொட்டால் மென்மையாக உணரக்கூடிய தங்க எழுத்துக்கள் கொண்ட 500 விசிட்டிங் கார்டுகள்."
      },
      "price": 8500,
      "discountPrice": 7800,
      "stock": 50,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80",
      "attributes": "Paper: 400 GSM Velvet Silk | Finishing: Metallic Gold Hot Foil | Quantity: Box of 500 | Edges: Clean Precision Cut",
      "badges": "Corporate Elite",
      "weight": 1.2,
      "variants": [
        {
          "sku": "PRN-CRD-250",
          "name": "Pack of 250 Cards",
          "price": 4800,
          "stock": 25
        },
        {
          "sku": "PRN-CRD-500",
          "name": "Pack of 500 Cards",
          "price": 7800,
          "stock": 25
        },
        {
          "sku": "PRN-CRD-1000",
          "name": "Pack of 1000 Cards",
          "price": 13200,
          "stock": 15
        }
      ]
    },
    {
      "name": {
        "en": "High-Durability Outdoor Vinyl Mesh Banner (8ft x 4ft)",
        "si": "එළිමහන් බැනර් මුද්‍රණය (අඩි 8x4)",
        "ta": "நீடித்த வெளிப்புற பிளக்ஸ் பதாகை (8x4 அடி)"
      },
      "description": {
        "en": "510 GSM tear-resistant vinyl with hemmed reinforced edges and brass grommets every 2 feet.",
        "si": "සුළඟට නොකැඩෙන පිත්තල ඇණ සහිත සවිමත් එළිමහන් බැනරය.",
        "ta": "காற்று மற்றும் மழையை தாங்கக்கூடிய பித்தளை வளையங்களுடன் கூடிய பதாகை."
      },
      "price": 7500,
      "discountPrice": 6800,
      "stock": 30,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80",
      "attributes": "Dimensions: 8ft x 4ft | Material: 510 GSM Heavyweight PVC | Eyelets: Rust-Proof Brass | Ink: Eco-Solvent UV",
      "badges": "Weatherproof",
      "weight": 1.8,
      "variants": [
        {
          "sku": "PRN-BNR-6X3",
          "name": "6ft x 3ft Banner",
          "price": 4200,
          "stock": 15
        },
        {
          "sku": "PRN-BNR-8X4",
          "name": "8ft x 4ft Banner",
          "price": 6800,
          "stock": 15
        },
        {
          "sku": "PRN-BNR-12X6",
          "name": "12ft x 6ft Banner",
          "price": 13500,
          "stock": 10
        }
      ]
    },
    {
      "name": {
        "en": "Custom Screen-Printed Organic Cotton Tote Bags (MOQ 100)",
        "si": "මුද්‍රිත කපු රෙදි බෑග් 100 (Tote Bags)",
        "ta": "லோகோ பொறித்த காட்டன் துணி பைகள் (100 பைகள்)"
      },
      "description": {
        "en": "Reusable 8oz natural unbleached cotton with long reinforced shoulder handles and crisp 2-color screen print.",
        "si": "පරිසර හිතකාමී නැවත භාවිත කළ හැකි මුද්‍රිත කපු බෑග් 100ක්.",
        "ta": "மறுசுழற்சி செய்யக்கூடிய 100 இயற்கை பருத்தி துணி பைகள்."
      },
      "price": 35000,
      "discountPrice": 32000,
      "stock": 20,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80",
      "attributes": "Fabric: 100% Cotton Canvas (8oz) | Dimensions: 15 x 16 inches | Printing: Screen Print 2 Colors | Count: 100 Bags",
      "badges": "Eco Promo",
      "weight": 9.5,
      "variants": [
        {
          "sku": "PRN-TOT-100",
          "name": "100 Cotton Totes",
          "price": 32000,
          "stock": 10
        },
        {
          "sku": "PRN-TOT-250",
          "name": "250 Cotton Totes",
          "price": 68000,
          "stock": 8
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "PRINTPROMO",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 10000,
      "description": "10% off custom commercial printing and promotional merchandise"
    }
  ]
};
