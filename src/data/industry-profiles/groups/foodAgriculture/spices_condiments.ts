import { IndustryProfile } from "../../types";

export const spices_condimentsProfile: IndustryProfile = {
  "id": "spices_condiments",
  "group": "FOOD & AGRICULTURE",
  "groupName": {
    "en": "Food & Agriculture",
    "si": "ආහාර සහ කෘෂිකර්මාන්තය",
    "ta": "உணவு & விவசாயம்"
  },
  "name": {
    "en": "Spices & Condiments",
    "si": "කුළුබඩු සහ රසකාරක (Spices & Condiments)",
    "ta": "மசாலா மற்றும் நறுமணப் பொருட்கள்"
  },
  "description": {
    "en": "Ceylon true cinnamon quills, black pepper, cloves, nutmeg, cardamom and traditional curry spice blends.",
    "si": "සැබෑ ලංකා කුරුඳු, කළු ගම්මිරිස්, කරාබුනැටි, සාදික්කා, එනසාල් සහ තුනපහ මිශ්‍රණ.",
    "ta": "இலங்கை கறுவாப்பட்டை, கருப்பு மிளகு, கிராம்பு மற்றும் பாரம்பரிய மசாலா தூள்."
  },
  "iconName": "Sprout",
  "defaultUnit": "g",
  "workflowType": "ecommerce",
  "pricingModel": "Weight & Grade Specification Matrix",
  "inventoryModel": "Batch Quarantine & Essential Oil Certification",
  "shippingOrBookingWorkflow": "Desiccant-Protected Vacuum Courier Pack",
  "attributes": [
    {
      "key": "grade",
      "label": {
        "en": "Product Grade / Category Option",
        "si": "භාණ්ඩ ශ්‍රේණිය / ප්‍රභේද විකල්පය",
        "ta": "பொருள் தரம் / வகை விருப்பம்"
      },
      "type": "select",
      "options": [
        "Alba True Cinnamon (Finest Pencil)",
        "C5 Special True Cinnamon",
        "Tellicherry Bold Black Pepper (>4.5mm)",
        "Hand-Picked Hand-Sorted Cloves",
        "Jaffna Dark Roasted Blend"
      ]
    },
    {
      "key": "origin",
      "label": {
        "en": "Terroir / Valley Origin",
        "si": "වගා බිම් කලාපය",
        "ta": "வளர்ந்த பிரதேசம்"
      },
      "type": "select",
      "options": [
        "Matale Spice Valley",
        "Mirissa Southern Belt",
        "Kandy Forest Gardens",
        "Kurunegala Lowlands"
      ]
    },
    {
      "key": "weight",
      "label": {
        "en": "Net Weight",
        "si": "ශුද්ධ බර",
        "ta": "நிகர எடை"
      },
      "type": "select",
      "options": [
        "50g Glass Jar",
        "100g Pouch",
        "200g Pouch",
        "500g Master Pack",
        "1kg Bulk Bag"
      ]
    },
    {
      "key": "processing",
      "label": {
        "en": "Processing Method",
        "si": "සැකසූ ක්‍රමය",
        "ta": "செயல்முறை"
      },
      "type": "select",
      "options": [
        "Traditional Sun Dried",
        "Clay Oven Wood-Fired Roast",
        "Unroasted Raw Milled",
        "Hand-Scraped Layered Quill"
      ]
    },
    {
      "key": "packaging",
      "label": {
        "en": "Packaging Type",
        "si": "ඇසුරුම් වර්ගය",
        "ta": "பேக்கேஜிங்"
      },
      "type": "select",
      "options": [
        "Air-Tight Glass Grinder",
        "Triple-Layer Foil Zip Bag",
        "Export Hard Carton"
      ]
    }
  ],
  "heroBadge": {
    "en": "Geographical Indication (GI) Certified Ceylon Spices",
    "si": "භූගෝලීය දර්ශක (GI) සහතික ලත් සැබෑ ලාංකේය කුළුබඩු",
    "ta": "சான்றளிக்கப்பட்ட உண்மையான இலங்கை பாரம்பரிய மசாலா"
  },
  "heroSlogan": {
    "en": "Alba Grade Ceylon Cinnamon, Hand-Harvested Peppercorns & Heritage Curry Blends",
    "si": "සුවඳැති සැබෑ ලංකා කුරුඳු සහ ප්‍රමිතියෙන් උසස් කුළුබඩු",
    "ta": "உலகப் புகழ்பெற்ற இலங்கை கறுவா மற்றும் வாசனை திரவியங்கள்"
  },
  "heroSubtext": {
    "en": "Direct from smallholder regenerative forest gardens in Matale and Kandy with ultra-low coumarin and maximum essential oils.",
    "si": "මාතලේ සහ මහනුවර වතුවලින් සෘජුවම ලබාගන්නා උසස්ම ප්‍රමිතියේ කුළුබඩු.",
    "ta": "மாத்தளை மற்றும் கண்டி தோட்டங்களில் இருந்து பெறப்பட்ட மிக உயர்ந்த தரமான பொருட்கள்."
  },
  "sampleCategories": [
    {
      "id": "cat-ceylon-cinnamon",
      "name": {
        "en": "Pure Ceylon True Cinnamon",
        "si": "සැබෑ ලංකා කුරුඳු (True Cinnamon)",
        "ta": "உண்மையான இலங்கை கறுவா"
      },
      "description": {
        "en": "Ultra-thin sweet Alba quills with ultra-low coumarin.",
        "si": "පැණි රසැති සිහින් ඇල්බා කුරුඳු කූරු.",
        "ta": "மெல்லிய மற்றும் இனிமையான வாசனையுள்ள கறுவா."
      },
      "image": "https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-peppercorns-cardamom",
      "name": {
        "en": "Black Pepper & Green Cardamom",
        "si": "ගම්මිරිස් සහ එනසාල්",
        "ta": "மிளகு மற்றும் ஏலக்காய்"
      },
      "description": {
        "en": "Sun-dried high piperine peppercorns and aromatic green pods.",
        "si": "අව්වේ වේළාගත් සැර ගම්මිරිස් ඇට සහ සුවඳ එනසාල් කරල්.",
        "ta": "சூரிய ஒளியில் உலர்த்தப்பட்ட காரமான மிளகு மற்றும் ஏலக்காய்."
      },
      "image": "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-heritage-blends",
      "name": {
        "en": "Traditional Curry Powders & Blends",
        "si": "සාම්ප්‍රදායික තුනපහ සහ කරි කුඩු",
        "ta": "பாரம்பரிய கறித்தூள்"
      },
      "description": {
        "en": "Wood-fired roasted curry powders and raw unroasted blends.",
        "si": "පැරණි වට්ටෝරුවලට අනුව බැදපු සහ අමු තුනපහ කුඩු.",
        "ta": "வறுத்த மற்றும் வறுக்கப்படாத நறுமண கறி மசாலா தூள்."
      },
      "image": "https://images.unsplash.com/photo-1506368249639-73a05d6f6488?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Alba Grade Pure Ceylon Cinnamon Quills (100g)",
        "si": "ඇල්බා ශ්‍රේණියේ සැබෑ ලංකා කුරුඳු (ග්‍රෑම් 100)",
        "ta": "அல்பா ரக தூய இலங்கை கறுவாப்பட்டை (100g)"
      },
      "description": {
        "en": "The pinnacle of Ceylon Cinnamon. Paper-thin hand-scraped pencil quills with sweet delicate fragrance.",
        "si": "පැන්සලක් මෙන් ඉතා සිහින්ව අතින් සීරූ ඉහළම තත්ත්වයේ කුරුඳු.",
        "ta": "மிகவும் மெல்லியதாக கையால் சுருட்டப்பட்ட மிக உயர்ந்த தரமான கறுவாப்பட்டை."
      },
      "price": 2150,
      "discountPrice": 1850,
      "stock": 90,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=800&q=80",
      "attributes": "Grade: Alba | Origin: Matale Valley | Weight: 100g | Coumarin: <0.004% | Packaging: Glass Jar",
      "badges": "Export Grade",
      "weight": 0.25,
      "variants": [
        {
          "sku": "CIN-ALBA-100G",
          "name": "100g Glass Jar",
          "price": 1850,
          "stock": 50
        },
        {
          "sku": "CIN-ALBA-250G",
          "name": "250g Foil Zip Pouch",
          "price": 4200,
          "stock": 40
        }
      ]
    },
    {
      "name": {
        "en": "Tellicherry Bold Organic Black Peppercorns (200g)",
        "si": "තෙලිචෙරි බෝල්ඩ් කාබනික කළු ගම්මිරිස් (ග්‍රෑම් 200)",
        "ta": "பெரிய அளவிலான கருப்பு மிளகு (200g)"
      },
      "description": {
        "en": "Jumbo sun-dried black peppercorns delivering fierce heat, citrus notes, and rich essential oil.",
        "si": "තද සැරකින් සහ සුවඳකින් යුත් ලොකු ගම්මිරිස් ඇට.",
        "ta": "அதிக காரம் மற்றும் மணம் நிறைந்த பெரிய கருப்பு மிளகு."
      },
      "price": 1350,
      "discountPrice": 1150,
      "stock": 75,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80",
      "attributes": "Grade: Bold (>4.5mm) | Piperine: >6.5% | Origin: Matale | Weight: 200g",
      "badges": "High Potency",
      "weight": 0.22,
      "variants": [
        {
          "sku": "PEP-BLD-100G",
          "name": "100g Grinder Jar",
          "price": 650,
          "stock": 35
        },
        {
          "sku": "PEP-BLD-200G",
          "name": "200g Refill Pouch",
          "price": 1150,
          "stock": 40
        }
      ]
    },
    {
      "name": {
        "en": "Jaffna Heritage Dark Roasted Curry Powder (250g)",
        "si": "යාපනේ සාම්ප්‍රදායික බැදපු තුනපහ කුඩු (ග්‍රෑම් 250)",
        "ta": "யாழ்ப்பாண பாரம்பரிய வறுத்த கறித்தூள் (250g)"
      },
      "description": {
        "en": "Ancestral formula slow-roasted with coriander, cumin, fennel, and dried curry leaves.",
        "si": "පරම්පරාගත ක්‍රමයට රන්වන් පැහැයට බැද සකස් කළ කරි කුඩු.",
        "ta": "பாரம்பரிய முறைப்படி வறுத்து அரைக்கப்பட்ட யாழ்ப்பாண கறித்தூள்."
      },
      "price": 950,
      "discountPrice": 850,
      "stock": 65,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1506368249639-73a05d6f6488?auto=format&fit=crop&w=800&q=80",
      "attributes": "Style: Jaffna Dark Roast | Weight: 250g | Spiciness: Medium-High | Packaging: Foil Zip Bag",
      "badges": "Heritage Recipe",
      "weight": 0.28,
      "variants": [
        {
          "sku": "CP-JAF-250G",
          "name": "250g Foil Zip Bag",
          "price": 850,
          "stock": 45
        },
        {
          "sku": "CP-JAF-500G",
          "name": "500g Chef Pack",
          "price": 1600,
          "stock": 20
        }
      ]
    },
    {
      "name": {
        "en": "Hand-Picked Organic Ceylon Cloves (100g)",
        "si": "අතින් තෝරාගත් කාබනික කරාබුනැටි (ග්‍රෑම් 100)",
        "ta": "கையால் தேர்ந்தெடுக்கப்பட்ட ஆர்கானிக் கிராம்பு (100g)"
      },
      "description": {
        "en": "Large headless sun-dried clove buds with high eugenol oil content and pungent warmth.",
        "si": "ඉහළ තෙල් ප්‍රතිශතයක් සහිත තෝරාගත් විශාල කරාබුනැටි.",
        "ta": "அதிக நறுமணம் மற்றும் மருத்துவ குணம் கொண்ட பெரிய கிராம்பு."
      },
      "price": 920,
      "discountPrice": 820,
      "stock": 55,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1599940824399-b87987ceb72a?auto=format&fit=crop&w=800&q=80",
      "attributes": "Grade: Hand Picked Hand Selected | Origin: Kandy | Weight: 100g | Packaging: Glass Jar",
      "badges": "Rich Essential Oils",
      "weight": 0.15,
      "variants": [
        {
          "sku": "CLV-HP-100G",
          "name": "100g Glass Jar",
          "price": 820,
          "stock": 35
        },
        {
          "sku": "CLV-HP-250G",
          "name": "250g Pouch",
          "price": 1900,
          "stock": 20
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "SPICES10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 2000,
      "description": "10% off pure Ceylon spices"
    }
  ]
};
