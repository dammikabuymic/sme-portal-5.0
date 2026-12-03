import { IndustryProfile } from "../../types";

export const pet_productsProfile: IndustryProfile = {
  "id": "pet_products",
  "group": "RETAIL & OCCASION",
  "groupName": {
    "en": "Retail & Occasion",
    "si": "සිල්ලර සහ උත්සව අවස්ථා",
    "ta": "சில்லறை & நிகழ்வுகள்"
  },
  "name": {
    "en": "Pet Products & Services",
    "si": "සුරතල් සතුන්ගේ නිෂ්පාදන සහ සේවා (Pet Products)",
    "ta": "செல்லப்பிராணி பொருட்கள் மற்றும் சேவைகள்"
  },
  "description": {
    "en": "Grain-free pet food, herbal tick and flea shampoos, orthopedic beds, collars and professional pet grooming.",
    "si": "සුරතල් සතුන්ගේ ආහාර, මැක්කන් නාශක ෂැම්පු, සුවපහසු මෙට්ට සහ ගෲමින් සත්කාර.",
    "ta": "நாய் பூனை உணவுகள், ஷாம்பு, படுக்கைகள் மற்றும் அழகு பராமரிப்பு."
  },
  "iconName": "HeartHandshake",
  "defaultUnit": "packs",
  "workflowType": "subscription",
  "pricingModel": "Weight / Bag Volume & Appointment Duration Tier",
  "inventoryModel": "Pet Food Batch Expiry & Grooming Salon Slot Booking",
  "shippingOrBookingWorkflow": "Heavy Parcel Home Delivery & Salon Check-in",
  "attributes": [
    {
      "key": "pet_type",
      "label": {
        "en": "Target Pet Species",
        "si": "සුරතලා වර්ගය",
        "ta": "செல்லப்பிராணி வகை"
      },
      "type": "select",
      "options": [
        "Dog (All Breeds)",
        "Cat (Feline Formula)",
        "Puppy / Kitten Junior",
        "Senior Pet Care"
      ]
    },
    {
      "key": "size",
      "label": {
        "en": "Pet Size / Breed Category",
        "si": "ශරීර ප්‍රමාණය",
        "ta": "உடல் அளவு"
      },
      "type": "select",
      "options": [
        "Toy / Small Breed (< 10kg)",
        "Medium Breed (10 - 25kg)",
        "Large Breed (> 25kg)"
      ]
    },
    {
      "key": "weight",
      "label": {
        "en": "Bag Weight / Container Volume",
        "si": "බර / පරිමාව",
        "ta": "எடை / அளவு"
      },
      "type": "select",
      "options": [
        "1.5kg Bag",
        "3kg Daily Pack",
        "12kg Breeder Economy Sack",
        "250ml Bottle",
        "500ml Bottle"
      ]
    },
    {
      "key": "workflow",
      "label": {
        "en": "Purchase Mode",
        "si": "මිලදී ගැනීමේ ක්‍රමය",
        "ta": "வாங்கும் முறை"
      },
      "type": "select",
      "options": [
        "One-Time Purchase",
        "Monthly Recurring Auto-Ship (10% Off)",
        "Book Salon Grooming Appointment"
      ]
    }
  ],
  "heroBadge": {
    "en": "Veterinarian Approved Natural Nutrition & Grooming Care",
    "si": "පශු වෛද්‍ය අනුමත උසස් සුරතල් සතුන්ගේ ආහාර සහ සත්කාර",
    "ta": "மருத்துவ ரீதியாக அங்கீகரிக்கப்பட்ட செல்லப்பிராணி உணவுகள்"
  },
  "heroSlogan": {
    "en": "Grain-Free Wild Salmon Dog Food, Herbal Neem Tick Shampoos & Spa Grooming",
    "si": "ගුණදායී සුරතල් සතුන්ගේ ආහාර, ඖෂධීය ෂැම්පු සහ සුවපහසු සත්කාර",
    "ta": "இயற்கை நாய் உணவுகள் மற்றும் மூலிகை ஷாம்புகள்"
  },
  "heroSubtext": {
    "en": "Real meat first ingredients with zero meat by-products, artificial food dyes, or toxic parabens.",
    "si": "සුරතලුන්ගේ නීරෝගී බව සහ ලොම් පැහැපත් කරන ස්වාභාවික පෝෂණය.",
    "ta": "உங்கள் செல்லப்பிராணிகளை ஆரோக்கியமாக வைத்திருக்க உதவும் தரமான உணவுகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-pet-food",
      "name": {
        "en": "Grain-Free Nutrition & Kibble",
        "si": "සුරතල් සතුන්ගේ වියළි ආහාර",
        "ta": "செல்லப்பிராணி உணவுகள்"
      },
      "description": {
        "en": "Omega-rich salmon, lamb and chicken dry foods for vibrant coat health.",
        "si": "ඔමේගා පෝෂණය සහිත සැමන් සහ කුකුළු මස් ආහාර.",
        "ta": "ரோமங்களை பளபளப்பாக மாற்றும் ஒமேகா நிறைந்த உணவுகள்."
      },
      "image": "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-pet-hygiene",
      "name": {
        "en": "Herbal Shampoos & Tick Care",
        "si": "මැක්කන් නාශක ෂැම්පු සහ සත්කාර",
        "ta": "மூலிகை ஷாம்புகள்"
      },
      "description": {
        "en": "Organic neem, citronella and aloe vera soothing skin shampoos.",
        "si": "කොහොඹ සහ පැඟිරි සාරය අඩංගු ස්වාභාවික ෂැම්පු.",
        "ta": "வேப்பிலை கலந்த உண்ணி நீக்கும் இயற்கை ஷாம்பு."
      },
      "image": "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-pet-beds",
      "name": {
        "en": "Orthopedic Beds & Accessories",
        "si": "මෙට්ට සහ උපාංග",
        "ta": "படுக்கைகள் மற்றும் பெல்ட்"
      },
      "description": {
        "en": "Memory foam joint-relief dog beds and durable padded harnesses.",
        "si": "සුවපහසු ලෙස නිදාගත හැකි මෙට්ට සහ කරපටි.",
        "ta": "மூட்டு வலியை போக்கும் பஞ்சு மெத்தைகள்."
      },
      "image": "https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Grain-Free Wild Salmon & Sweet Potato Dry Dog Food (3kg)",
        "si": "ධාන්‍ය රහිත සැමන් සුනඛ ආහාර (කිලෝ 3)",
        "ta": "தானியமில்லாத சால்மன் நாய் உணவு (3kg)"
      },
      "description": {
        "en": "Hypoallergenic real salmon recipe with glucosamine for joint health and flaxseed for a radiant glossy coat.",
        "si": "සම කැසීම් පාලනය කරන සන්ධි ශක්තිමත් කරන පෝෂණීය සැමන් ආහාර.",
        "ta": "தோல் அலர்ஜியை தடுத்து மூட்டுகளை பலப்படுத்தும் சத்தான உணவு."
      },
      "price": 6400,
      "discountPrice": 5800,
      "stock": 35,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=80",
      "attributes": "Protein: 32% Crude Protein | Grain-Free: Yes | Weight: 3kg Bag | Target: Adult Dogs",
      "badges": "Vet Recommended",
      "weight": 3.1,
      "variants": [
        {
          "sku": "PET-SAL-15KG",
          "name": "1.5kg Trial Bag",
          "price": 3200,
          "stock": 15
        },
        {
          "sku": "PET-SAL-3KG",
          "name": "3kg Standard Bag",
          "price": 5800,
          "stock": 20
        },
        {
          "sku": "PET-SAL-12KG",
          "name": "12kg Breeder Sack",
          "price": 19500,
          "stock": 8
        }
      ]
    },
    {
      "name": {
        "en": "Organic Neem & Aloe Anti-Tick Herbal Pet Shampoo (500ml)",
        "si": "කොහොඹ ඖෂධීය මැක්කන් නාශක ෂැම්පු (මිලි 500)",
        "ta": "வேப்பிலை இயற்கை உண்ணி நீக்கும் ஷாம்பு (500ml)"
      },
      "description": {
        "en": "Repels ticks, fleas and mites naturally with pure cold-pressed neem and citronella oils while conditioning the skin.",
        "si": "මැක්කන් සහ කිනිතුල්ලන් පලවා හරින ස්වාභාවික කොහොඹ ෂැම්පු.",
        "ta": "இயற்கையான முறையில் உண்ணிகளை அகற்றும் மூலிகை ஷாம்பு."
      },
      "price": 2350,
      "discountPrice": 2100,
      "stock": 45,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=800&q=80",
      "attributes": "Volume: 500ml | Botanicals: Pure Neem Oil, Citronella, Aloe Vera | pH: Balanced for Canines",
      "badges": "100% Herbal",
      "weight": 0.58,
      "variants": [
        {
          "sku": "PET-SHM-250ML",
          "name": "250ml Bottle",
          "price": 1250,
          "stock": 20
        },
        {
          "sku": "PET-SHM-500ML",
          "name": "500ml Pump Bottle",
          "price": 2100,
          "stock": 25
        }
      ]
    },
    {
      "name": {
        "en": "Orthopedic Memory Foam Washable Dog Bed (Large 40x28\")",
        "si": "සුවපහසු සුනඛ මෙට්ටය (අඟල් 40x28)",
        "ta": "செல்லப்பிராணி பஞ்சு மெத்தை (40x28 அங்குலம்)"
      },
      "description": {
        "en": "High-density memory foam base relieves aching joints and hip dysplasia. Removable water-resistant washable cover.",
        "si": "සන්ධි වේදනා සමනය කරන සේදිය හැකි ආවරණයක් සහිත සුනඛ මෙට්ටය.",
        "ta": "மூட்டு வலியை போக்கும் பஞ்சு போன்ற சுகமான நாய் படுக்கை."
      },
      "price": 12500,
      "discountPrice": 11500,
      "stock": 15,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?auto=format&fit=crop&w=800&q=80",
      "attributes": "Dimensions: 40 x 28 x 4 inches | Foam: 3-inch Orthopedic Foam | Cover: Machine Washable Canvas",
      "badges": "Joint Relief",
      "weight": 3.2,
      "variants": [
        {
          "sku": "PET-BED-MED",
          "name": "Medium 30x20 inch",
          "price": 7500,
          "stock": 8
        },
        {
          "sku": "PET-BED-LRG",
          "name": "Large 40x28 inch",
          "price": 11500,
          "stock": 7
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "PETLOVER10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 4000,
      "description": "10% off premium pet food and grooming supplies"
    }
  ]
};
