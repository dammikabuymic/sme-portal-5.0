import { IndustryProfile } from "../../types";

export const handicrafts_artisanProfile: IndustryProfile = {
  "id": "handicrafts_artisan",
  "group": "FASHION & ARTISAN",
  "groupName": {
    "en": "Fashion & Artisan",
    "si": "විලාසිතා සහ අත්කම් භාණ්ඩ",
    "ta": "ஆடை & கைவினை"
  },
  "name": {
    "en": "Handicrafts & Artisan Products",
    "si": "අත්කම් සහ නිර්මාණශීලී භාණ්ඩ (Handicrafts & Artisan)",
    "ta": "கைவினைப் பொருட்கள்"
  },
  "description": {
    "en": "Handloom textiles, Ambalangoda wooden masks, cast brass oil lamps, rush reed baskets and lacquerware.",
    "si": "අත්යන්ත්‍ර රෙදිපිළි, ලී වෙස්මුහුණු, පිත්තල පහන්, පන් පැදුරු සහ ලාක්ෂා නිර්මාණ.",
    "ta": "கைத்தறி துணிகள், மர முகமூடிகள், பித்தளை விளக்குகள் மற்றும் பாய் வகைகள்."
  },
  "iconName": "Palette",
  "defaultUnit": "pieces",
  "workflowType": "ecommerce",
  "pricingModel": "Artisan Labor Hours & Dimension Scale",
  "inventoryModel": "Unique Guild Piece Batch Tracking",
  "shippingOrBookingWorkflow": "Cushioned Fragile Artifact Packaging",
  "attributes": [
    {
      "key": "material",
      "label": {
        "en": "Primary Craft Material",
        "si": "ප්‍රධාන අමුද්‍රව්‍ය",
        "ta": "பொருள்"
      },
      "type": "select",
      "options": [
        "Solid Cast Brass",
        "Native Kaduru Wood (Lightweight Timber)",
        "Seasoned Plantation Teak",
        "Dumbara Handloom Cotton",
        "Natural Wetakeiya / Rush Reed"
      ]
    },
    {
      "key": "dimensions",
      "label": {
        "en": "Dimensions / Dimensions",
        "si": "මානයන්",
        "ta": "அளவு"
      },
      "type": "text",
      "placeholder": "e.g. 24\" Height x 10\" Diameter"
    },
    {
      "key": "artisan",
      "label": {
        "en": "Craft Village / Guild",
        "si": "ශිල්පී ගම්මානය",
        "ta": "கைவினை கிராமம்"
      },
      "type": "select",
      "options": [
        "Ambalangoda Woodcarving Guild",
        "Pilimathalawa Brass Craftsmen",
        "Dumbara Weavers Heritage Guild",
        "Mirigama Pottery & Clay"
      ]
    },
    {
      "key": "production",
      "label": {
        "en": "Crafting Duration",
        "si": "නිමවීමට ගතවූ කාලය",
        "ta": "தயாரிப்பு நேரம்"
      },
      "type": "text",
      "placeholder": "e.g. 14 Days Hand-Carved"
    }
  ],
  "heroBadge": {
    "en": "Living Cultural Heritage & Master Artisan Guilds",
    "si": "පාරම්පරික ලාංකේය කලා ශිල්පීන්ගේ විශිෂ්ට නිර්මාණ",
    "ta": "இலங்கையின் பாரம்பரிய கைவினைஞர்களின் கலைப்படைப்புகள்"
  },
  "heroSlogan": {
    "en": "Hand-Carved Teak Sculptures, Cast Brass Lamps & Authentic Cultural Masks",
    "si": "ලී කැටයම්, පිත්තල පහන් සහ සාම්ප්‍රදායික වෙස්මුහුණු",
    "ta": "மரச் சிற்பங்கள், பித்தளை விளக்குகள் மற்றும் பாரம்பரிய முகமூடிகள்"
  },
  "heroSubtext": {
    "en": "Direct customerage for master generational craftsmen preserving ancient Dumbara weaving, brass casting, and Ambalangoda woodcraft traditions.",
    "si": "දේශීය අත්කම් ශිල්පීන් සුරකින උසස් තත්ත්වයේ නිර්මාණ.",
    "ta": "பாரம்பரிய கைவினைஞர்களின் கலைத்திறனை வெளிப்படுத்தும் தயாரிப்புகள்."
  },
  "sampleCategories": [
    {
      "id": "cat-brass-carvings",
      "name": {
        "en": "Brass Lamps & Wood Carvings",
        "si": "පිත්තල පහන් සහ ලී කැටයම්",
        "ta": "பித்தளை விளக்குகள் மற்றும் மரச் சிற்பங்கள்"
      },
      "description": {
        "en": "Kandyan solid cast brass oil lamps and seasoned teak statues.",
        "si": "මහනුවර පිත්තල පහන් සහ තේක්ක ලීයෙන් කළ පිළිම.",
        "ta": "கண்டி பாரம்பரிய பித்தளை விளக்குகள் மற்றும் தேக்கு மரச் சிற்பங்கள்."
      },
      "image": "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-cultural-masks",
      "name": {
        "en": "Traditional Masks & Wall Hangings",
        "si": "වෙස්මුහුණු සහ බිතු සැරසිලි",
        "ta": "பாரம்பரிய முகமூடிகள்"
      },
      "description": {
        "en": "Vibrant Ambalangoda Raksha masks carved from soft Kaduru wood.",
        "si": "අම්බලන්ගොඩ පාරම්පරික රාක්ෂ සහ ගුරුළු වෙස්මුහුණු.",
        "ta": "அம்பலாங்கொடை பாரம்பரிய மர முகமூடிகள்."
      },
      "image": "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80"
    },
    {
      "id": "cat-handloom-textiles",
      "name": {
        "en": "Dumbara Handloom & Reed Crafts",
        "si": "දුම්බර රටා රෙදිපිළි සහ පන් භාණ්ඩ",
        "ta": "கைத்தறி மற்றும் பாய் பொருட்கள்"
      },
      "description": {
        "en": "Handwoven cotton table runners, cushion covers and woven storage totes.",
        "si": "අතින් වියූ දුම්බර මෝස්තර රෙදි සහ පන් බෑග්.",
        "ta": "கையால் நெய்யப்பட்ட மேஜை விரிப்புகள் மற்றும் பைகள்."
      },
      "image": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80"
    }
  ],
  "sampleProducts": [
    {
      "name": {
        "en": "Hand-Engraved Heavy Solid Brass Oil Lamp (24-inch)",
        "si": "කැටයම් කළ පිත්තල පහන (අඟල් 24)",
        "ta": "கையால் செதுக்கப்பட்ட பித்தளை விளக்கு (24 அங்குலம்)"
      },
      "description": {
        "en": "Majestic Kandyan cast brass peacock oil lamp with hand-chiseled lotus floral engravings. Five wicks.",
        "si": "ප්‍රධාන උත්සව සඳහා යොදාගන්නා පස්තිරිඟු සහිත අලංකාර පිත්තල පහන.",
        "ta": "விழாக்களுக்கு ஏற்ற மயிலின் உருவம் பொறிக்கப்பட்ட பித்தளை விளக்கு."
      },
      "price": 19500,
      "discountPrice": 17500,
      "stock": 12,
      "categoryIdx": 0,
      "image": "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80",
      "attributes": "Material: Heavy Cast Brass | Height: 24 inches | Weight: 4.8kg | Region: Kandy Guild | Style: Traditional Peacock",
      "badges": "Heirloom Brass",
      "weight": 5.2,
      "variants": [
        {
          "sku": "HC-LMP-18IN",
          "name": "18-inch Height",
          "price": 12500,
          "stock": 6
        },
        {
          "sku": "HC-LMP-24IN",
          "name": "24-inch Height",
          "price": 17500,
          "stock": 6
        }
      ]
    },
    {
      "name": {
        "en": "Authentic Hand-Carved Ambalangoda Fire Raksha Mask",
        "si": "අම්බලන්ගොඩ ගිනි රාක්ෂ වෙස්මුහුණ",
        "ta": "அம்பலாங்கொடை பாரம்பரிய தீ முகமூடி"
      },
      "description": {
        "en": "Symbolizes protection and wards off negative energies. Carved from native Kaduru wood and painted in natural mineral pigments.",
        "si": "නපුරෙන් ආරක්ෂා කරන සාම්ප්‍රදායික ගිනි රාක්ෂ වෙස්මුහුණ.",
        "ta": "பாதுகாப்பின் அடையாளமாக கருதப்படும் பாரம்பரிய மர முகமூடி."
      },
      "price": 8500,
      "discountPrice": 7800,
      "stock": 18,
      "categoryIdx": 1,
      "image": "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80",
      "attributes": "Material: Kaduru Timber | Height: 14 inches | Finish: Natural Pigment Enamel | Artisan: Ambalangoda Masters",
      "badges": "Cultural Artifact",
      "weight": 0.95,
      "variants": [
        {
          "sku": "HC-MSK-10IN",
          "name": "10-inch Medium",
          "price": 4800,
          "stock": 10
        },
        {
          "sku": "HC-MSK-14IN",
          "name": "14-inch Large",
          "price": 7800,
          "stock": 8
        }
      ]
    },
    {
      "name": {
        "en": "Handloom Dumbara Geometric Cotton Bed Throw",
        "si": "දුම්බර රටා අත්යන්ත්‍ර ඇඳ ඇතිරිල්ල",
        "ta": "தும்பரா பாரம்பரிய கைத்தறி போர்வை"
      },
      "description": {
        "en": "Woven on wooden pit looms with traditional UNESCO-recognized Dumbara geometric motifs in black, terracotta and ivory.",
        "si": "යුනෙස්කෝ පිළිගත් දුම්බර සාම්ප්‍රදායික මෝස්තර සහිත කපු ඇඳ ඇතිරිල්ල.",
        "ta": "பாரம்பரிய தும்பரா முறைப்படி நெய்யப்பட்ட தூய பருத்தி போர்வை."
      },
      "price": 7200,
      "discountPrice": 6800,
      "stock": 22,
      "categoryIdx": 2,
      "image": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80",
      "attributes": "Technique: Handloom Pit Loom | Material: 100% Ring Spun Cotton | Dimensions: 60x80 inches",
      "badges": "UNESCO Heritage Craft",
      "weight": 1.1,
      "variants": [
        {
          "sku": "HC-DMB-SGL",
          "name": "Single Bed Throw (50x70\")",
          "price": 4200,
          "stock": 12
        },
        {
          "sku": "HC-DMB-QUN",
          "name": "Queen Size Throw (60x80\")",
          "price": 6800,
          "stock": 10
        }
      ]
    }
  ],
  "sampleCoupons": [
    {
      "code": "HERITAGE10",
      "discountType": "percentage",
      "discountValue": 10,
      "minOrderValue": 5000,
      "description": "10% off traditional Sri Lankan handicrafts"
    }
  ]
};
