const fs = require('fs');

const profiles2Data = `import { IndustryProfile, IndustryType } from './types';

export const profiles2: Partial<Record<IndustryType, IndustryProfile>> = {
  // 12. Beauty & Cosmetics
  beauty_cosmetics: {
    id: 'beauty_cosmetics',
    group: 'CONSUMER PRODUCTS',
    groupName: { en: 'Consumer Products', si: 'පාරිභෝගික නිෂ්පාදන', ta: 'நுகர்வோர் பொருட்கள்' },
    name: {
      en: 'Beauty & Cosmetics',
      si: 'රූපලාවන්‍ය සහ ආලේපන (Beauty & Cosmetics)',
      ta: 'அழகுசாதனப் பொருட்கள்'
    },
    description: {
      en: 'Herbal skincare serums, cold-pressed face oils, botanical shampoos, body scrubs and organic lip balms.',
      si: 'සම රැකවරණ ආලේපන, මුහුණු සීරම්, ස්වාභාවික ෂැම්පු සහ ශරීර ස්ක්‍රබ්.',
      ta: 'இயற்கை தோல் பராமரிப்பு, சீரம், ஷாம்பு மற்றும் அழகு பொருட்கள்.'
    },
    iconName: 'Smartphone',
    defaultUnit: 'bottles',
    workflowType: 'ecommerce',
    pricingModel: 'Unit Pricing & Beauty Bundles',
    inventoryModel: 'Batch, MFG & Expiry Monitored',
    shippingOrBookingWorkflow: 'Cushioned Fragile Parcel Courier',
    attributes: [
      { key: 'ingredients', label: { en: 'Active Botanicals', si: 'ක්‍රියාකාරී ශාකසාර', ta: 'மூலிகைகள்' }, type: 'text', placeholder: 'e.g. Gotu Kola, Niacinamide, Pure Rosewater' },
      { key: 'volume', label: { en: 'Net Volume / Weight', si: 'ශුද්ධ පරිමාව', ta: 'அளவு' }, type: 'select', options: ['30ml Glass Dropper', '50ml Pump Bottle', '100ml Spray', '200ml Jar'] },
      { key: 'skin_type', label: { en: 'Target Skin/Hair Type', si: 'ගැලපෙන සම වර්ගය', ta: 'தோல் வகை' }, type: 'select', options: ['All Skin Types', 'Dry & Sensitive Skin', 'Oily & Blemish-Prone', 'Anti-Aging Mature Skin'] },
      { key: 'expiry', label: { en: 'Shelf Life after Opening (PAO)', si: 'කල්ඉකුත්වීම', ta: 'காலாவதி' }, type: 'text', placeholder: 'e.g. 12M PAO / 24 Months Unopened' }
    ],
    heroBadge: {
      en: 'Clean Island Botanical Beauty & Cruelty-Free Skincare',
      si: 'පිරිසිදු ස්වාභාවික අමුද්‍රව්‍ය සහිත උසස් රූපලාවන්‍ය නිෂ්පාදන',
      ta: 'தூய இயற்கை மூலிகைகளால் செய்யப்பட்ட அழகுசாதனங்கள்'
    },
    heroSlogan: {
      en: 'Botanical Vitamin C Serums, Ceylon Herbal Face Oils & Clean Glow Care',
      si: 'සමට දීප්තිය සහ පෝෂණය දෙන ස්වාභාවික සීරම් සහ ආලේපන',
      ta: 'இயற்கையான முறையில் பளபளப்பை தரும் தோல் பராமரிப்பு'
    },
    heroSubtext: {
      en: 'Zero sulfates, zero synthetic parabens, and dermatologist tested clean formulas infused with Sri Lankan Gotu Kola and Virgin Coconut Oil.',
      si: 'සමට හිතකර ස්වාභාවික ශාකසාර එකතුවෙන් නිපදවා ඇත.',
      ta: 'இரசாயனமற்ற இயற்கை மூலிகைகளால் தயாரிக்கப்பட்டது.'
    },
    sampleCategories: [
      {
        id: 'cat-facial-skincare',
        name: { en: 'Facial Serums & Moisturizers', si: 'මුහුණු සීරම් සහ මොයිස්චරයිසර්', ta: 'முக சீரம் மற்றும் கிரீம்கள்' },
        description: { en: 'High-potency botanical active serums and barrier restorative moisturizers.', si: 'සම පෝෂණය කරන මුහුණු සත්කාර.', ta: 'முகத்தை பொலிவாக்கும் சீரம் மற்றும் கிரீம்கள்.' },
        image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-hair-body',
        name: { en: 'Botanical Hair & Body Care', si: 'හිසකෙස් සහ ශරීර සත්කාර', ta: 'கூந்தல் மற்றும் உடல் பராமரிப்பு' },
        description: { en: 'Rosemary scalp tonics and exfoliating coconut sea salt body polishes.', si: 'කෙස් වර්ධනයට සහ සමේ පැහැපත් බවට සත්කාර.', ta: 'கூந்தல் வளர்ச்சி மற்றும் உடல் அழகு பொருட்கள்.' },
        image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Ceylon Gotu Kola & 15% Vitamin C Glow Serum (30ml)', si: 'ගොටුකොළ සහ විටමින් සී මුහුණු සීරම් (මිලි 30)', ta: 'வல்லாரை மற்றும் வைட்டமின் சி சீரம் (30ml)' },
        description: { en: 'Fades hyperpigmentation, stimulates collagen synthesis, and protects against environmental free radicals.', si: 'සමේ ලප කැළැල් මකා දීප්තිමත් පැහැයක් ලබා දෙන සීරම්.', ta: 'முகத்தின் கரும்புள்ளிகளை நீக்கி பிரகாசம் தரும் இயற்கை சீரம்.' },
        price: 3400,
        discountPrice: 2950,
        stock: 65,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80',
        attributes: 'Active: 15% Ethyl Ascorbic Acid + Centella Asiatica | Volume: 30ml | Skin: All Types | pH: 5.5 Balanced',
        badges: 'Clean Beauty',
        weight: 0.12
      },
      {
        name: { en: 'Rosemary & Neelibhringadi Herbal Hair Strengthening Elixir (100ml)', si: 'රෝස්මරී සහ නීලීභෘංගාදී හිසකෙස් තෙල් (මිලි 100)', ta: 'ரோஸ்மேரி மற்றும் மூலிகை கூந்தல் எண்ணெய் (100ml)' },
        description: { en: 'Ancestral cold-infused hair oil proven to reduce shedding, nourish dormant follicles, and impart luster.', si: 'කෙස් වැටීම වළක්වා නව කෙස් වර්ධනය කරන ආයුර්වේද තෙල්.', ta: 'முடி உதிர்வை தடுத்து அடர்த்தியாக வளர உதவும் மூலிகை எண்ணெய்.' },
        price: 2650,
        discountPrice: 2350,
        stock: 55,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80',
        attributes: 'Volume: 100ml | Base: Virgin Coconut & Sesame | Herbs: Rosemary, Bhringraj, Amla | 100% Natural',
        badges: 'Scalp Remedy',
        weight: 0.22
      }
    ],
    sampleCoupons: [
      { code: 'GLOW15', discountType: 'percentage', discountValue: 15, minOrderValue: 3500, description: '15% off botanical skincare' }
    ]
  },

  // 13. Health & Wellness Products
  health_wellness: {
    id: 'health_wellness',
    group: 'CONSUMER PRODUCTS',
    groupName: { en: 'Consumer Products', si: 'පාරිභෝගික නිෂ්පාදන', ta: 'நுகர்வோர் பொருட்கள்' },
    name: {
      en: 'Health & Wellness Products',
      si: 'සෞඛ්‍ය සහ සුවතා නිෂ්පාදන (Health & Wellness)',
      ta: 'சுகாதாரம் மற்றும் நல்வாழ்வு பொருட்கள்'
    },
    description: {
      en: 'Authentic Ayurvedic supplements, herbal inhalers, wellness teas, joint relief balms and daily vitamins.',
      si: 'ආයුර්වේද ඖෂධ, හර්බල් ඉන්හේලර්, සුවතා තේ, සන්ධි වේදනා තෙල් සහ විටමින්.',
      ta: 'ஆயுர்வேத மருந்துகள், மூலிகை தேநீர், வலி நிவாரண தைலங்கள்.'
    },
    iconName: 'HeartHandshake',
    defaultUnit: 'packs',
    workflowType: 'ecommerce',
    pricingModel: 'Fixed Pack & Multi-Pack Savings',
    inventoryModel: 'Direct Pharmacy Grade Stock Management',
    shippingOrBookingWorkflow: 'Standard Courier with Discreet Packaging',
    attributes: [
      { key: 'ingredients', label: { en: 'Medicinal Herbs / Compounds', si: 'ඖෂධීය අමුද්‍රව්‍ය', ta: 'மருத்துவ மூலிகைகள்' }, type: 'text', placeholder: 'e.g. Ashwagandha Root, Triphala, Camphor' },
      { key: 'usage', label: { en: 'Dosage / Directions', si: 'භාවිතය', ta: 'பயன்படுத்தும் முறை' }, type: 'text', placeholder: 'e.g. Take 1 capsule twice daily with warm water' },
      { key: 'quantity', label: { en: 'Pack Quantity', si: 'පැකට්ටුවේ ප්‍රමාණය', ta: 'அளவு' }, type: 'select', options: ['30 Capsules', '60 Capsules', '90 Capsules', '50g Balm Tin', '100ml Tincture'] },
      { key: 'warnings', label: { en: 'Contraindications', si: 'අවවාද', ta: 'முன்னெச்சரிக்கைகள்' }, type: 'text', placeholder: 'e.g. Consult physician if pregnant' }
    ],
    heroBadge: {
      en: 'Authentic 3,000-Year Ancient Ceylon Hela Veda & Ayurveda',
      si: 'වසර දහස් ගණනක් පැරණි දේශීය හෙළ වෙදකමේ අගනා සුවතා රහස්',
      ta: 'பாரம்பரிய ஆயுர்வேத மற்றும் இயற்கை நல்வாழ்வு தீர்வுகள்'
    },
    heroSlogan: {
      en: 'Ancient Ashwagandha Elixirs, Herbal Relief Balms & Immune Botanical Tonics',
      si: 'නිරෝගී දිවියක් සඳහා දේශීය ඖෂධීය ශාකසාර සහ වේදනා නාශක',
      ta: 'ஆரோக்கியமான வாழ்விற்கு பாரம்பரிய மூலிகை தயாரிப்புகள்'
    },
    heroSubtext: {
      en: 'Formulated in compliance with the Department of Ayurveda Sri Lanka using wild-harvested herbs from protected indigenous reserves.',
      si: 'ආයුර්වේද දෙපාර්තමේන්තුවේ අනුමැතිය ලත් සුරක්ෂිත ඖෂධ.',
      ta: 'அரசாங்க அனுமதி பெற்ற நம்பகமான ஆயுர்வேத மருந்துகள்.'
    },
    sampleCategories: [
      {
        id: 'cat-ayurvedic-supplements',
        name: { en: 'Ayurvedic Capsules & Tonics', si: 'ආයුර්වේද කරල් සහ ටොනික්', ta: 'ஆயுர்வேத மாத்திரைகள்' },
        description: { en: 'Pure Ashwagandha, Triphala, and Brahmi cognitive & vitality extracts.', si: 'ප්‍රතිශක්තිය සහ සිරුරේ ක්‍රියාකාරීත්වය වඩවන ඖෂධ.', ta: 'நினைவாற்றல் மற்றும் உடல்திறன் கூட்டும் மூலிகைகள்.' },
        image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-balms-oils',
        name: { en: 'Relief Balms & Medicinal Oils', si: 'වේදනා නාශක ආලේපන සහ තෙල්', ta: 'வலி நிவாரண தைலங்கள்' },
        description: { en: 'Herbal joint liniments, clove balms, and decongestant aromatic inhalers.', si: 'සන්ධි වේදනා, සෙම්ප්‍රතිශ්‍යාව සඳහා සහන සලසන තෙල් සහ බාම්.', ta: 'மூட்டு வலி மற்றும் சளி நிவாரண தைலங்கள்.' },
        image: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Pure Ceylon Ashwagandha Stress & Vitality (60 Capsules)', si: 'අශ්වගන්ධ කාබනික කරල් 60', ta: 'அஸ்வகந்தா மாத்திரைகள் (60)' },
        description: { en: 'Organic Withania Somnifera root extract standardized to 5% withanolides for deep restorative sleep and adrenal balance.', si: 'මානසික ආතතිය දුරු කර සුවදායී නින්දක් සහ කාය ශක්තියක් ලබා දෙන ඖෂධයකි.', ta: 'மன அமைதி மற்றும் உடல் வலிமை தரும் உயர்தர அஸ்வகந்தா மாத்திரைகள்.' },
        price: 2500,
        discountPrice: 2200,
        stock: 50,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80',
        attributes: 'Strength: 500mg Standardized | Quantity: 60 Vegan Caps | Herb: Ashwagandha | Approval: Dept of Ayurveda',
        badges: 'Immunity & Stress',
        weight: 0.15
      },
      {
        name: { en: 'Fast-Acting Herbal Joint & Muscle Relief Liniment (100ml)', si: 'ක්ෂණික සන්ධි වේදනා නාශක තෙල් (මිලි 100)', ta: 'மூட்டு வலி நிவாரண எண்ணெய் (100ml)' },
        description: { en: 'Deeply penetrating Ayurvedic formulation of wintergreen, camphor, eucalyptus, and Mahanarayana oil.', si: 'සන්ධි සහ මාංශ පේශි වේදනාවන්ට ඉක්මන් සහනය සලසන ආයුර්වේද තෙල්.', ta: 'மூட்டு மற்றும் தசை வலிகளுக்கு உடனடி நிவாரணம் தரும் எண்ணெய்.' },
        price: 1450,
        discountPrice: 1250,
        stock: 70,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80',
        attributes: 'Volume: 100ml | Herbs: Wintergreen, Clove, Mahanarayana | Packaging: Glass Dropper Bottle',
        badges: 'Pain Relief',
        weight: 0.25
      }
    ],
    sampleCoupons: [
      { code: 'WELLNESS10', discountType: 'percentage', discountValue: 10, minOrderValue: 2500, description: '10% off health & wellness remedies' }
    ]
  },

  // 14. Home & Kitchen
  home_kitchen: {
    id: 'home_kitchen',
    group: 'CONSUMER PRODUCTS',
    groupName: { en: 'Consumer Products', si: 'පාරිභෝගික නිෂ්පාදන', ta: 'நுகர்வோர் பொருட்கள்' },
    name: {
      en: 'Home & Kitchen',
      si: 'නිවාස සහ මුළුතැන්ගෙය (Home & Kitchen)',
      ta: 'வீடு மற்றும் சமையலறை'
    },
    description: {
      en: 'Cast iron cookware, seasoned hardwood cutting boards, artisanal ceramics, stainless cutlery and organizers.',
      si: 'යකඩ තාච්චි, තේක්ක කැපුම් ලෑලි, පිඟන් මැටි භාණ්ඩ, මුළුතැන්ගෙයි උපකරණ.',
      ta: 'இரும்பு சமையல் பாத்திரங்கள், மர பலகைகள், பீங்கான் பொருட்கள்.'
    },
    iconName: 'Utensils',
    defaultUnit: 'units',
    workflowType: 'ecommerce',
    pricingModel: 'Fixed Unit Price & Kitchen Bundles',
    inventoryModel: 'Physical Warehoused Unit Tracking',
    shippingOrBookingWorkflow: 'Heavy Boxed Carrier Delivery',
    attributes: [
      { key: 'material', label: { en: 'Primary Material', si: 'ද්‍රව්‍ය', ta: 'பொருள்' }, type: 'select', options: ['Pre-Seasoned Cast Iron', 'Seasoned Teak Hardwood', 'High-Fire Stoneware Ceramic', 'Food-Grade SS304 Stainless'] },
      { key: 'dimensions', label: { en: 'Diameter / Dimensions', si: 'ප්‍රමාණය / මාන', ta: 'அளவு' }, type: 'text', placeholder: 'e.g. 10.5 inch (26cm), 16 x 12 x 1.5 in' },
      { key: 'capacity', label: { en: 'Volume Capacity', si: 'ධාරිතාව', ta: 'கொள்ளளவு' }, type: 'text', placeholder: 'e.g. 3.5 Liters, 4 Quarts' },
      { key: 'color', label: { en: 'Finish / Color', si: 'වර්ණය', ta: 'நிறம்' }, type: 'select', options: ['Matte Black Enamel', 'Natural Oiled Timber', 'Glazed Terracotta', 'Brushed Steel'] }
    ],
    heroBadge: {
      en: 'Heirloom Culinary Tools & Sustainable Kitchen Craft',
      si: 'පරම්පරා ගණනාවක් පවතින උසස් මුළුතැන්ගෙයි උපකරණ',
      ta: 'ஆயுள் முழுவதும் உழைக்கும் சமையலறை பாத்திரங்கள்'
    },
    heroSlogan: {
      en: 'Heavy-Duty Cast Iron Skillets, Teak End-Grain Boards & Stoneware Ceramics',
      si: 'යකඩ භාණ්ඩ, අලංකාර කැපුම් ලෑලි සහ පිඟන් මැටි උපකරණ',
      ta: 'இரும்பு சட்டிகள், மர பலகைகள் மற்றும் பீங்கான் பாத்திரங்கள்'
    },
    heroSubtext: {
      en: 'Engineered for exceptional heat retention and natural non-stick performance without toxic Teflon or PFAS chemical coatings.',
      si: 'විෂ රසායනික ආලේපනවලින් තොර සෞඛ්‍ය සම්පන්න සූපවේදී මෙවලම්.',
      ta: 'நச்சுத்தன்மையற்ற இயற்கை முறையில் தயாரிக்கப்பட்ட சமையல் பாத்திரங்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-cast-iron',
        name: { en: 'Cast Iron & Dutch Ovens', si: 'යකඩ තාච්චි සහ බඳුන්', ta: 'இரும்பு சமையல் பாத்திரங்கள்' },
        description: { en: 'Pre-seasoned heavy iron skillets, woks, and deep Dutch ovens.', si: 'පදම් කළ යකඩ තාච්චි සහ බඳුන්.', ta: 'முன்கூட்டியே பதப்படுத்தப்பட்ட இரும்பு சட்டிகள்.' },
        image: 'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-wooden-boards',
        name: { en: 'End-Grain Hardwood Boards', si: 'තේක්ක කැපුම් ලෑලි', ta: 'மர வெட்டுப் பலகைகள்' },
        description: { en: 'Knife-friendly plantation teak and mahogany cutting blocks.', si: 'පිහි තලයට හානි නොවන තේක්ක කැපුම් පුවරු.', ta: 'கத்திகளுக்கு உகந்த தேக்கு மர பலகைகள்.' },
        image: 'https://images.unsplash.com/photo-1594998893017-36147cbcae05?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Pre-Seasoned Heavy Cast Iron Skillet (10.5-inch)', si: 'පදම් කළ යකඩ තාච්චිය (අඟල් 10.5)', ta: 'பதப்படுத்தப்பட்ட இரும்பு சட்டி (10.5 அங்குலம்)' },
        description: { en: 'Flawless heat retention seasoned with 100% natural flaxseed oil. Safe for stovetop, oven, and campfires.', si: 'සමානව රස්නය බෙදී යන කල්පවතින යකඩ තාච්චිය.', ta: 'அடுப்பு மற்றும் அவனில் பயன்படுத்தக்கூடிய வலுவான இரும்பு சட்டி.' },
        price: 7400,
        discountPrice: 6800,
        stock: 35,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80',
        attributes: 'Material: Cast Iron | Diameter: 10.5 in (26.5cm) | Seasoning: Organic Flaxseed Oil | Weight: 2.8kg',
        badges: 'Lifetime Warranty',
        weight: 3.1
      },
      {
        name: { en: 'Solid Plantation Teak End-Grain Cutting Block', si: 'තේක්ක කැපුම් පුවරුව (අඟල් 16x12)', ta: 'தேக்கு மர வெட்டுப் பலகை (16x12 அங்குலம்)' },
        description: { en: 'Hand-assembled end-grain block with deep juice groove and finger grips. Self-healing wood grain.', si: 'දියර කාන්දු නොවන පරිදි සකසන ලද ශක්තිමත් තේක්ක කැපුම් ලෑල්ල.', ta: 'நீண்ட காலம் உழைக்கும் தடிமனான தேக்கு மர பலகை.' },
        price: 5800,
        discountPrice: 5200,
        stock: 25,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1594998893017-36147cbcae05?auto=format&fit=crop&w=800&q=80',
        attributes: 'Timber: Seasoned Teak | Dimensions: 16 x 12 x 1.5 inches | Finish: Food-grade Mineral Oil & Beeswax',
        badges: 'Artisan Woodcraft',
        weight: 2.4
      }
    ],
    sampleCoupons: [
      { code: 'KITCHEN10', discountType: 'percentage', discountValue: 10, minOrderValue: 5000, description: '10% off heirloom cookware & kitchenware' }
    ]
  },

  // 15. Furniture & Interior Products
  furniture_interior: {
    id: 'furniture_interior',
    group: 'CONSUMER PRODUCTS',
    groupName: { en: 'Consumer Products', si: 'පාරිභෝගික නිෂ්පාදන', ta: 'நுகர்வோர் பொருட்கள்' },
    name: {
      en: 'Furniture & Interior Products',
      si: 'ගෘහභාණ්ඩ සහ අභ්‍යන්තර අලංකරණය (Furniture & Interior)',
      ta: 'தளபாடங்கள் மற்றும் உள்துறை அலங்காரம்'
    },
    description: {
      en: 'Solid teak dining tables, mid-century lounge chairs, natural rattan cabinets and artisan lighting.',
      si: 'තේක්ක කෑම මේස, විසිත්ත කාමර පුටු, වේවැල් කැබිනට් සහ ලයිටින්.',
      ta: 'தேக்கு மர மேசைகள், நாற்காலிகள், பிரம்பு பொருட்கள் மற்றும் விளக்குகள்.'
    },
    iconName: 'Smartphone',
    defaultUnit: 'pieces',
    workflowType: 'ecommerce',
    pricingModel: 'Direct Price / Custom Specification Quote',
    inventoryModel: 'Stock Available + Custom Made-to-Order Queue',
    shippingOrBookingWorkflow: 'White-Glove Flatbed Logistics with Assembly',
    attributes: [
      { key: 'dimensions', label: { en: 'Furniture Dimensions', si: 'මාන / ප්‍රමාණය', ta: 'அளவு' }, type: 'text', placeholder: 'e.g. 72"L x 36"W x 30"H (Dining Table)' },
      { key: 'material', label: { en: 'Wood & Upholstery Material', si: 'ලී සහ රෙදි වර්ගය', ta: 'மரம் மற்றும் துணி' }, type: 'select', options: ['Solid Plantation Teak', 'Solid Mara (Rain Tree)', 'Natural Hand-Woven Rattan', 'Kiln-Dried Mahogany', 'Velvet Fabric Upholstery'] },
      { key: 'finish', label: { en: 'Wood Staining Finish', si: 'පොලිෂ් / නිමාව', ta: 'வண்ண பூச்சு' }, type: 'select', options: ['Natural Matte Hardwax Oil', 'Warm Teak Stain', 'Dark Espresso Walnut', 'Bleached Scandinavian Ash'] },
      { key: 'assembly', label: { en: 'Delivery & Setup', si: 'සවිකිරීම් තොරතුරු', ta: 'பொருத்துதல்' }, type: 'select', options: ['Pre-Assembled Solid', 'Free In-Home Technician Assembly', 'Flat-Pack Easy Screws'] }
    ],
    heroBadge: {
      en: 'Generational Craftsmanship & Kiln-Dried Solid Hardwood',
      si: 'කල්පවතින සවිමත් තේක්ක සහ මාර ගෘහභාණ්ඩ',
      ta: 'ஆயுள் முழுவதும் உழைக்கும் தேக்கு மர தளபாடங்கள்'
    },
    heroSlogan: {
      en: 'Solid Teak Dining Sets, Mid-Century Cane Armchairs & Handcrafted Interiors',
      si: 'අලංකාර නිවසක් සඳහා ප්‍රමුඛ පෙළේ ගෘහභාණ්ඩ සහ සැරසිලි',
      ta: 'வீட்டை அழகாக்கும் பிரீமியம் தளபாடங்கள் மற்றும் அலங்காரங்கள்'
    },
    heroSubtext: {
      en: 'Sustainably sourced timber dried to 8-12% equilibrium moisture content to guarantee zero warping or termite vulnerability in tropical heat.',
      si: 'තෙතමනය ඉවත් කර නිසි ප්‍රමිතියට නිපදවූ ශක්තිමත් ගෘහභාණ්ඩ.',
      ta: 'முறையாக பதப்படுத்தப்பட்ட மரத்தினால் செய்யப்பட்ட தரமான தளபாடங்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-seating-tables',
        name: { en: 'Living & Dining Furniture', si: 'විසිත්ත කාමර සහ කෑම මේස', ta: 'சாப்பாட்டு மேசைகள் மற்றும் நாற்காலிகள்' },
        description: { en: 'Solid timber 6-seater dining sets and rattan-accented armchairs.', si: 'තේක්ක කෑම මේස සහ වේවැල් පුටු.', ta: 'தேக்கு சாப்பாட்டு மேசைகள் மற்றும் நாற்காலிகள்.' },
        image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-lighting-decor',
        name: { en: 'Designer Lighting & Décor', si: 'අලංකාර විදුලි පහන් සහ සැරසිලි', ta: 'வடிவமைப்பு விளக்குகள் மற்றும் அலங்காரம்' },
        description: { en: 'Hand-hammered brass pendant lamps and woven jute area rugs.', si: 'පිත්තල සිවිලිම් ලාම්පු සහ ජූට් පලස්.', ta: 'பித்தளை விளக்குகள் மற்றும் தரை விரிப்புகள்.' },
        image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Solid Teak & Cane Rattan Mid-Century Armchair', si: 'තේක්ක සහ වේවැල් සහිත විසිත්ත කාමර පුටුව', ta: 'தேக்கு மற்றும் பிரம்பு நாற்காலி' },
        description: { en: 'Iconic cantilever silhouette with handwoven natural cane backrest and high-density linen foam cushion.', si: 'පැරණි සහ නවීන මෝස්තර එකමුතුවෙන් කළ සුවපහසු තේක්ක පුටුව.', ta: 'பிரம்பு பின்னல் மற்றும் மெத்தை கொண்ட சொகுசு நாற்காலி.' },
        price: 42000,
        discountPrice: 38500,
        stock: 12,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
        attributes: 'Timber: 100% Kiln-Dried Solid Teak | Back: Natural Cane Weave | Finish: Matte Hardwax | Cushion: Removable Linen',
        badges: 'Signature Piece',
        weight: 14.5
      },
      {
        name: { en: 'Hand-Hammered Antique Brass Pendant Ceiling Lamp', si: 'පිත්තල සිවිලිම් පෙන්ඩන්ට් පහන', ta: 'பித்தளை கூரை தொங்கும் விளக்கு' },
        description: { en: 'Spun solid brass dome with hammered dimpled texture reflecting a warm golden ambient illumination.', si: 'අතින් තළා හැඩ ගැන්වූ අලංකාර පිත්තල විදුලි පහන.', ta: 'கையால் செய்யப்பட்ட அழகான பித்தளை அலங்கார விளக்கு.' },
        price: 16500,
        discountPrice: 14800,
        stock: 20,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80',
        attributes: 'Diameter: 36cm (14 in) | Material: Solid Cast Brass | Holder: Standard E27 (LED Included) | Cable: 1.5m Braided Cord',
        badges: 'Ambient Warmth',
        weight: 2.8
      }
    ],
    sampleCoupons: [
      { code: 'INTERIOR5', discountType: 'percentage', discountValue: 5, minOrderValue: 25000, description: '5% off bespoke furniture & lighting' }
    ]
  },

  // 16. Electronics & Appliances
  electronics_appliances: {
    id: 'electronics_appliances',
    group: 'CONSUMER PRODUCTS',
    groupName: { en: 'Consumer Products', si: 'පාරිභෝගික නිෂ්පාදන', ta: 'நுகர்வோர் பொருட்கள்' },
    name: {
      en: 'Electronics & Appliances',
      si: 'ඉලෙක්ට්‍රොනික සහ ගෘහ විදුලි උපකරණ (Electronics & Appliances)',
      ta: 'மின்னணுவியல் மற்றும் வீட்டு உபயோக பொருட்கள்'
    },
    description: {
      en: 'Smart inverter air fryers, blenders, audio headphones, robot vacuums and home appliances.',
      si: 'ස්මාර්ට් එයාර් ෆ්‍රයර්, බ්ලෙන්ඩර්, හෙඩ්ෆෝන්, රොබෝ වැකියුම් සහ උපකරණ.',
      ta: 'ஏர் பிரையர், பிளெண்டர், ஹெட்ஃபோன்கள், ரோபோ வாக்யூம் மற்றும் சாதனங்கள்.'
    },
    iconName: 'Smartphone',
    defaultUnit: 'units',
    workflowType: 'ecommerce',
    pricingModel: 'Fixed Unit Price & Warranty Protection',
    inventoryModel: 'Serialized Unit / Warranty Code Tracking',
    shippingOrBookingWorkflow: 'Insured Boxed Courier with Tracking',
    attributes: [
      { key: 'model', label: { en: 'Model / SKU Number', si: 'මාදිලි අංකය', ta: 'மாதிரி எண்' }, type: 'text', placeholder: 'e.g. AF-PRO-5500X' },
      { key: 'specifications', label: { en: 'Power & Voltage Specs', si: 'බල ශ්‍රේණිය', ta: 'மின்னழுத்த விவரங்கள்' }, type: 'text', placeholder: 'e.g. 1800W / 220-240V 50Hz, 5.5L Capacity' },
      { key: 'warranty', label: { en: 'Manufacturer Warranty', si: 'වගකීම් සහතිකය', ta: 'உத்தரவாதம்' }, type: 'select', options: ['1 Year Comprehensive', '2 Years Full Replacement', '3 Years Motor Warranty'] },
      { key: 'power', label: { en: 'Energy Efficiency Class', si: 'විදුලි කාර්යක්ෂමතාව', ta: 'ஆற்றல் திறன்' }, type: 'select', options: ['Inverter 5-Star Eco', 'A++ Energy Rated', 'Standard Consumption'] }
    ],
    heroBadge: {
      en: 'Official Authorized Warranty & Smart Energy Inverter Technology',
      si: 'නිල වගකීම් සහතිකය සහිත ස්මාර්ට් ඉලෙක්ට්‍රොනික උපකරණ',
      ta: 'அங்கீகரிக்கப்பட்ட உத்தரவாதத்துடன் கூடிய நவீன சாதனங்கள்'
    },
    heroSlogan: {
      en: 'Energy-Saving Digital Air Fryers, Pro Audio & Smart Home Innovations',
      si: 'විදුලිය ඉතිරි කරන ස්මාර්ට් එයාර් ෆ්‍රයර් සහ නවීන විදුලි උපකරණ',
      ta: 'மின்சாரத்தை சேமிக்கும் ஸ்மார்ட் வீட்டு உபயோக பொருட்கள்'
    },
    heroSubtext: {
      en: 'Fully certified for Sri Lankan electrical safety voltage (230V 50Hz). Comes with dedicated agent repair service guarantees.',
      si: 'ලංකාවේ විදුලි පද්ධතියට ගැලපෙන සහතික ලත් උසස් උපකරණ.',
      ta: 'இலங்கை மின்சார தரத்திற்கு ஏற்ற பாதுகாப்பான சாதனங்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-kitchen-appliances',
        name: { en: 'Smart Kitchen Appliances', si: 'ස්මාර්ට් මුළුතැන්ගෙයි උපකරණ', ta: 'சமையலறை மின்னணு சாதனங்கள்' },
        description: { en: 'Digital touch air fryers, commercial blenders, and induction hobs.', si: 'නවීන එයාර් ෆ්‍රයර් සහ බ්ලෙන්ඩර්.', ta: 'டிஜிட்டல் ஏர் பிரையர் மற்றும் மிக்ஸி வகைகள்.' },
        image: 'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-audio-gadgets',
        name: { en: 'Audio & Smart Home Gadgets', si: 'ශ්‍රව්‍ය සහ ස්මාර්ට් ගැජට්', ta: 'ஆடியோ மற்றும் ஸ்மார்ட் சாதனங்கள்' },
        description: { en: 'Noise-cancelling headphones and automated laser vacuum cleaners.', si: 'බ්ලූටූත් හෙඩ්ෆෝන් සහ රොබෝ වැකියුම් ක්ලීනර්.', ta: 'ஹெட்ஃபோன்கள் மற்றும் ரோபோ வாக்யூம் கிளீனர்கள்.' },
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Digital Inverter Touch Screen Air Fryer (5.5L / 1800W)', si: 'ස්මාර්ට් ඩිජිටල් එයාර් ෆ්‍රයර් (ලීටර් 5.5)', ta: 'டிஜிட்டல் டச் ஸ்கிரீன் ஏர் பிரையர் (5.5L)' },
        description: { en: '360° rapid thermal air circulation cuts fat by up to 85%. Features 8 one-touch preset cooking modes.', si: 'තෙල් රහිතව රසවත් ආහාර කඩිනමින් පිළියෙල කරන එයාර් ෆ්‍රයර්.', ta: '85% வரை எண்ணெய் பயன்பாட்டை குறைக்கும் டிஜிட்டல் ஏர் பிரையர்.' },
        price: 26500,
        discountPrice: 23900,
        stock: 40,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=800&q=80',
        attributes: 'Capacity: 5.5 Liters | Power: 1800W / 230V | Modes: 8 Presets | Warranty: 2 Years Official Agent',
        badges: 'Energy Saver',
        weight: 5.4
      },
      {
        name: { en: 'Wireless Hybrid Active Noise Cancelling Headphones', si: 'රැහැන් රහිත ANC හෙඩ්ෆෝන්', ta: 'வயர்லெஸ் நாய்ஸ் கேன்சலிங் ஹெட்ஃபோன்' },
        description: { en: 'Dual mic hybrid active noise reduction (-35dB), 45-hour battery life, and high-fidelity 40mm titanium drivers.', si: 'පිටත ශබ්ද සම්පූර්ණයෙන්ම පාලනය කරන බැටරි පැය 45ක් පවතින හෙඩ්ෆෝන්.', ta: '45 மணிநேர பேட்டரி மற்றும் சிறந்த ஒலித்திறன் கொண்ட ஹெட்ஃபோன்.' },
        price: 18500,
        discountPrice: 16200,
        stock: 35,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        attributes: 'Battery: 45 Hours Playback | ANC: -35dB Active | Bluetooth: 5.3 Low Latency | Warranty: 1 Year',
        badges: 'Hi-Fi Audio',
        weight: 0.45
      }
    ],
    sampleCoupons: [
      { code: 'TECH10', discountType: 'percentage', discountValue: 10, minOrderValue: 10000, description: '10% off consumer electronics & appliances' }
    ]
  },

  // 17. Computer & Mobile Retail
  computer_mobile: {
    id: 'computer_mobile',
    group: 'CONSUMER PRODUCTS',
    groupName: { en: 'Consumer Products', si: 'පාරිභෝගික නිෂ්පාදන', ta: 'நுகர்வோர் பொருட்கள்' },
    name: {
      en: 'Computer & Mobile Retail',
      si: 'පරිගණක සහ ජංගම දුරකථන (Computer & Mobile)',
      ta: 'கணினி மற்றும் மொபைல் சில்லறை'
    },
    description: {
      en: 'Business laptops, 5G smartphones, mechanical keyboards, fast chargers, monitors and IT hardware.',
      si: 'ලැප්ටොප්, ස්මාර්ට්ෆෝන්, කීබෝඩ්, චාජර්, මොනිටර් සහ උපාංග.',
      ta: 'மடிக்கணினிகள், ஸ்மார்ட்போன்கள், விசைப்பலகைகள் மற்றும் கணினி பாகங்கள்.'
    },
    iconName: 'Smartphone',
    defaultUnit: 'units',
    workflowType: 'ecommerce',
    pricingModel: 'Direct Price with Extended Warranty Upsells',
    inventoryModel: 'IMEI / Serial Number Authoritative Tracking',
    shippingOrBookingWorkflow: 'Insured Armored Courier with Security OTP',
    attributes: [
      { key: 'brand', label: { en: 'Brand / Manufacturer', si: 'වෙළඳ නාමය', ta: 'பிராண்ட்' }, type: 'select', options: ['Apple', 'Dell', 'Lenovo', 'Samsung', 'ASUS', 'Anker'] },
      { key: 'model', label: { en: 'Exact Model Series', si: 'මාදිලිය', ta: 'மாதிரி' }, type: 'text', placeholder: 'e.g. ThinkPad E16 Gen 2, Galaxy S25' },
      { key: 'specification', label: { en: 'RAM / Storage / Chip', si: 'තාක්ෂණික පිරිවිතර', ta: 'விவரக்குறிப்பு' }, type: 'text', placeholder: 'e.g. 16GB DDR5, 512GB NVMe Gen4, Core i5' },
      { key: 'warranty', label: { en: 'Company Warranty Support', si: 'වගකීම් කාලය', ta: 'உத்தரவாதம்' }, type: 'select', options: ['1 Year Comprehensive', '2 Years Authorized Distributor', '3 Years Hardware On-Site'] }
    ],
    heroBadge: {
      en: 'Authorized Brand Partner & TRCSL Approved Hardware',
      si: 'TRCSL අනුමැතිය සහ සමාගම් වගකීම සහිත පරිගණක සහ දුරකථන',
      ta: 'அங்கீகரிக்கப்பட்ட உத்தரவாதம் கொண்ட கணினி மற்றும் மொபைல்கள்'
    },
    heroSlogan: {
      en: 'High-Performance Business Laptops, 5G Smartphones & Pro Workstations',
      si: 'ව්‍යාපාරික ලැප්ටොප්, 5G ස්මාර්ට්ෆෝන් සහ උසස් පරිගණක උපාංග',
      ta: 'வேலைக்கான மடிக்கணினிகள், ஸ்மார்ட்போன்கள் மற்றும் பாகங்கள்'
    },
    heroSubtext: {
      en: '100% genuine factory-sealed inventory backed by verified company distributor warranties and authorized service centers.',
      si: '100% අව්‍යාජ ආයතනික වගකීම් සහතික සහිත නවතම උපාංග.',
      ta: 'நம்பகமான உத்தரவாதத்துடன் கூடிய 100% அசல் சாதனங்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-laptops-pc',
        name: { en: 'Laptops & Workstations', si: 'ලැප්ටොප් සහ පරිගණක', ta: 'மடிக்கணினிகள்' },
        description: { en: 'Slim ultrabooks, creator laptops, and corporate desktop workstations.', si: 'කාර්යාලීය සහ අධ්‍යාපනික ලැප්ටොප්.', ta: 'வணிக பயன்பாட்டிற்கான மடிக்கணினிகள்.' },
        image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-mobile-accessories',
        name: { en: 'Smartphones & Mobile Gear', si: 'ස්මාර්ට්ෆෝන් සහ මොබයිල් ගියර්', ta: 'ஸ்மார்ட்போன்கள் மற்றும் பாகங்கள்' },
        description: { en: 'TRCSL approved 5G smartphones and GaN fast charging accessories.', si: 'නවතම 5G දුරකථන සහ වේගවත් චාජර්.', ta: '5G ஸ்மார்ட்போன்கள் மற்றும் வேகமான சார்ஜர்கள்.' },
        image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Ultraslim 15.6-inch Productivity Laptop (16GB / 512GB SSD)', si: 'අඟල් 15.6 අල්ට්‍රාස්ලිම් ලැප්ටොප් පරිගණකය', ta: '15.6 அங்குல மடிக்கணினி (16GB/512GB)' },
        description: { en: 'Powered by 13th Gen Intel Core processor, 16GB high-speed DDR5 RAM, and crisp anti-glare IPS display.', si: 'ඉහළ වේගයකින් ක්‍රියාත්මක වන ප්‍රබල ව්‍යාපාරික ලැප්ටොප් පරිගණකය.', ta: 'வேகமான செயல்திறன் கொண்ட அலுவலக மற்றும் படிப்புக்கான மடிக்கணினி.' },
        price: 195000,
        discountPrice: 182000,
        stock: 18,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80',
        attributes: 'Specs: Core i5 13th Gen | RAM: 16GB DDR5 | Storage: 512GB PCIe 4.0 NVMe | Warranty: 2 Years Distributor',
        badges: 'Corporate Choice',
        weight: 1.7
      },
      {
        name: { en: '65W GaN III Fast Travel Charger (2x USB-C + 1x USB-A)', si: '65W GaN වේගවත් චාජරය', ta: '65W வேகமான டிராவல் சார்ஜர்' },
        description: { en: 'Charges a laptop and two phones simultaneously with intelligent power allocation and surge protection.', si: 'ලැප්ටොප් සහ දුරකථන එකවර ඉතා වේගයෙන් චාජ් කළ හැකි කුඩා චාජරය.', ta: 'மடிக்கணினி மற்றும் போன்களை ஒரே நேரத்தில் வேகமாக சார்ஜ் செய்யும் சாதனம்.' },
        price: 6500,
        discountPrice: 5800,
        stock: 60,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
        attributes: 'Power: 65W Max | Ports: 2x Type-C, 1x USB-A | Tech: GaN III Fast Charge | Warranty: 18 Months',
        badges: 'Top Rated',
        weight: 0.18
      }
    ],
    sampleCoupons: [
      { code: 'BYTE5', discountType: 'percentage', discountValue: 5, minOrderValue: 20000, description: '5% off laptops & IT accessories' }
    ]
  },

  // 18. Hardware & Building Materials
  hardware_building: {
    id: 'hardware_building',
    group: 'TRADE & INDUSTRIAL',
    groupName: { en: 'Trade & Industrial', si: 'වෙළඳ සහ කාර්මික', ta: 'வர்த்தகம் & தொழிற்துறை' },
    name: {
      en: 'Hardware & Building Materials',
      si: 'දෘඩාංග සහ ගොඩනැගිලි ද්‍රව්‍ය (Hardware & Building)',
      ta: 'வன்பொருள் மற்றும் கட்டுமான பொருட்கள்'
    },
    description: {
      en: 'Cordless power tools, industrial fasteners, solar panels, copper cables, plumbing fixtures and building supplies.',
      si: 'විදුලි මෙවලම්, ඇණ වර්ග, සූර්ය කෝෂ, වයර්, බට සහ ගොඩනැගිලි ද්‍රව්‍ය.',
      ta: 'மின்சார கருவிகள், திருகுகள், சோலார் பேனல்கள், குழாய்கள் மற்றும் கட்டுமானப் பொருட்கள்.'
    },
    iconName: 'Wrench',
    defaultUnit: 'units',
    workflowType: 'quote',
    pricingModel: 'Tiered Bulk Quantity Pricing & Quotation',
    inventoryModel: 'Heavy Commercial Warehouse Inventory',
    shippingOrBookingWorkflow: 'Heavy Truck Logistics & Site Offloading',
    attributes: [
      { key: 'dimensions', label: { en: 'Dimensions / Gauge', si: 'ප්‍රමාණය / ගේජ් එක', ta: 'அளவு / தடிமன்' }, type: 'text', placeholder: 'e.g. 4x50mm, 2-inch Bore, 550W Panel' },
      { key: 'material', label: { en: 'Material Specification', si: 'ද්‍රව්‍ය ශ්‍රේණිය', ta: 'பொருள் தரம்' }, type: 'select', options: ['SS304 Stainless Steel', 'Solid Heavy Brass', 'Monocrystalline Silicon', 'Reinforced PVC Class 1000'] },
      { key: 'unit', label: { en: 'Trade Measure Unit', si: 'වෙළඳ ඒකකය', ta: 'வர்த்தக அலகு' }, type: 'select', options: ['Per Unit / Piece', 'Box of 1,000 Units', '100m Drum Coil', 'Per Metric Tonne'] },
      { key: 'moq', label: { en: 'Minimum Order Qty (MOQ)', si: 'අවම ඇණවුම් ප්‍රමාණය', ta: 'குறைந்தபட்ச ஆர்டர் அளவு' }, type: 'text', placeholder: 'e.g. MOQ: 1 Box / 5 Units' }
    ],
    heroBadge: {
      en: 'Industrial Grade Heavy Construction & Solar Engineering Supplies',
      si: 'ඉහළම ප්‍රමිතියේ කාර්මික මෙවලම් සහ සූර්ය බලශක්ති උපකරණ',
      ta: 'உயர்தர கட்டுமான கருவிகள் மற்றும் சோலார் பொருட்கள்'
    },
    heroSlogan: {
      en: 'Brushless Cordless Power Tools, Tier-1 Solar PV Panels & Heavy Fasteners',
      si: 'වෘත්තීය බල මෙවලම්, සූර්ය කෝෂ පැනල සහ ශක්තිමත් ඉංජිනේරු ඇණ වර්ග',
      ta: 'தொழில்முறை கருவிகள், சோலார் பேனல்கள் மற்றும் கட்டுமான பொருட்கள்'
    },
    heroSubtext: {
      en: 'Direct import wholesale supplies for contractors, solar EPC engineers, and manufacturing plants with verified test certificates.',
      si: 'කොන්ත්‍රාත්කරුවන් සහ ඉංජිනේරුවන් සඳහා තොග මිලට සපයන උසස් ද්‍රව්‍ය.',
      ta: 'ஒப்பந்ததாரர்கள் மற்றும் பொறியாளர்களுக்கான மொத்த கட்டுமான பொருட்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-power-tools',
        name: { en: 'Cordless Power Tools & Equipment', si: 'විදුලි සහ බැටරි මෙවලම්', ta: 'மின்சார கருவிகள்' },
        description: { en: 'Heavy-duty brushless impact drills, angle grinders, and rotary hammers.', si: 'වෘත්තීය මට්ටමේ ඩ්‍රිල් සහ ග්‍රයින්ඩර් මෙවලම්.', ta: 'வலுவான ட்ரில் மற்றும் கிரைண்டர் கருவிகள்.' },
        image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-solar-electrical',
        name: { en: 'Solar PV & Electrical Supplies', si: 'සූර්ය බලශක්ති සහ විදුලි උපාංග', ta: 'சோலார் மற்றும் மின்சார பொருட்கள்' },
        description: { en: 'Tier-1 bifacial solar panels, DC cables, and circuit breakers.', si: 'සූර්ය කෝෂ පද්ධති සඳහා අවශ්‍ය සියලු උපාංග.', ta: 'உயர்தர சோலார் பேனல்கள் மற்றும் மின் உபகரணங்கள்.' },
        image: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: '20V Brushless Heavy-Duty Cordless Impact Drill Kit (2x 4.0Ah)', si: '20V බැටරි ඩ්‍රිල් කට්ටලය (බැටරි 2ක් සහිත)', ta: '20V பிரஷ்லெஸ் கார்ட்லெஸ் ட்ரில் கிட்' },
        description: { en: 'Delivers 85Nm of maximum torque with 2-speed metal planetary gearbox, LED work light, and rapid smart charger.', si: 'ඕනෑම කොන්ක්‍රීට් සහ යකඩ විදීම සඳහා ශක්තිමත් බැටරි ඩ්‍රිල් යන්ත්‍රය.', ta: 'அதிவேக மற்றும் சக்திவாய்ந்த பேட்டரி மூலம் இயங்கும் ட்ரில் கருவி.' },
        price: 32500,
        discountPrice: 28900,
        stock: 30,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80',
        attributes: 'Motor: Brushless | Torque: 85Nm | Batteries: 2x 20V 4.0Ah Li-Ion | Warranty: 18 Months Service',
        badges: 'Pro Series',
        weight: 3.5
      },
      {
        name: { en: 'Tier-1 Monocrystalline Bifacial Solar Panel 580W', si: 'සෝලා පැනලය 580W මොනොක්‍රිස්ටලයින්', ta: 'சோலார் பேனல் 580W' },
        description: { en: 'High-efficiency half-cut N-Type TOPCon cells producing up to 22.5% module efficiency. 30-year linear power warranty.', si: 'ඉහළම විදුලි උත්පාදන කාර්යක්ෂමතාවක් සහිත සූර්ය පැනලය.', ta: 'நீண்ட ஆயுள் மற்றும் அதிக மின் உற்பத்தி தரும் நவீன சோலார் பேனல்.' },
        price: 39500,
        discountPrice: 36000,
        stock: 80,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=800&q=80',
        attributes: 'Output: 580W | Tech: N-Type TOPCon Half-Cell | Efficiency: 22.5% | Warranty: 12Y Product / 30Y Performance',
        badges: 'Tier 1 Certified',
        weight: 27.5
      }
    ],
    sampleCoupons: [
      { code: 'BUILD5', discountType: 'percentage', discountValue: 5, minOrderValue: 50000, description: '5% off commercial hardware & solar equipment' }
    ]
  },

  // 19. Automotive Parts & Accessories
  automotive_parts: {
    id: 'automotive_parts',
    group: 'TRADE & INDUSTRIAL',
    groupName: { en: 'Trade & Industrial', si: 'වෙළඳ සහ කාර්මික', ta: 'வர்த்தகம் & தொழிற்துறை' },
    name: {
      en: 'Automotive Parts & Accessories',
      si: 'මෝටර් රථ අමතර කොටස් (Automotive Parts)',
      ta: 'வாகன உதிரிபாகங்கள் & உபகரணங்கள்'
    },
    description: {
      en: 'Ceramic brake pads, synthetic engine oils, air filters, LED headlamps and detailing accessories.',
      si: 'බ්‍රේක් පෑඩ්, එන්ජින් ඔයිල්, එයාර් ෆිල්ටර්, හෙඩ්ලයිට් සහ වාහන උපාංග.',
      ta: 'பிரேக் பேட்கள், எஞ்சின் ஆயில், ஏர் பில்டர்கள் மற்றும் வாகன பாகங்கள்.'
    },
    iconName: 'Wrench',
    defaultUnit: 'units',
    workflowType: 'ecommerce',
    pricingModel: 'Compatibility & Brand Based',
    inventoryModel: 'Part Number (OEM) Cross-Reference Matrix',
    shippingOrBookingWorkflow: 'Standard Parcel & Secure Fragile Courier',
    attributes: [
      { key: 'compatibility', label: { en: 'Vehicle Compatibility / Model', si: 'ගැලපෙන වාහන මාදිලිය', ta: 'வாகன மாதிரி' }, type: 'text', placeholder: 'e.g. Toyota Prius, Aqua, Axio, Honda Vezel' },
      { key: 'part_number', label: { en: 'OEM / Part Number', si: 'අමතර කොටස් අංකය (OEM)', ta: 'பாக எண்' }, type: 'text', placeholder: 'e.g. 04465-47070, 5W-30 SP' },
      { key: 'brand', label: { en: 'Manufacturer Brand', si: 'වෙළඳ නාමය', ta: 'பிராண்ட்' }, type: 'select', options: ['Akebono Japan', 'Mobil 1', 'Bosch', 'Denso', 'Castrol', 'Meguiar\\'s'] },
      { key: 'warranty', label: { en: 'Warranty Coverage', si: 'වගකීම් කාලය', ta: 'உத்தரவாதம்' }, type: 'select', options: ['6 Months / 20,000km', '1 Year Full Replacement', 'Guaranteed Genuine OEM'] }
    ],
    heroBadge: {
      en: '100% Guaranteed Genuine OEM & Japanese Performance Auto Parts',
      si: '100% මුල් අව්‍යාජ ජපන් සහ යුරෝපීය මෝටර් රථ අමතර කොටස්',
      ta: '100% அசல் ஜப்பானிய மற்றும் சர்வதேச வாகன பாகங்கள்'
    },
    heroSlogan: {
      en: 'Ceramic Brake Kits, Full Synthetic Lubricants & Precision Automotive Filters',
      si: 'ඔබගේ වාහනයට අවශ්‍ය උසස්ම තත්ත්වයේ බ්‍රේක් පෑඩ්, ඔයිල් සහ ෆිල්ටර්',
      ta: 'வாகனங்களுக்கான சிறந்த பிரேக், ஆயில் மற்றும் உதிரிபாகங்கள்'
    },
    heroSubtext: {
      en: 'Zero counterfeit risk. Every component is cross-referenced with official Japanese parts catalogs for pinpoint fitment.',
      si: 'වාහනයට හරියටම ගැලපෙන සහතික කළ සැබෑ අමතර කොටස්.',
      ta: 'வாகனத்திற்கு சரியாக பொருந்தக்கூடிய அசல் உதிரிபாகங்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-brake-filters',
        name: { en: 'Brakes & Filtration Systems', si: 'බ්‍රේක් පෑඩ් සහ ෆිල්ටර්', ta: 'பிரேக் மற்றும் பில்டர்கள்' },
        description: { en: 'Low-dust Japanese ceramic brake pads and high-efficiency air filters.', si: 'ජපන් සෙරමික් බ්‍රේක් පෑඩ් සහ එයාර් ෆිල්ටර්.', ta: 'நீண்ட காலம் உழைக்கும் பிரேக் பேட்கள் மற்றும் பில்டர்கள்.' },
        image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-oils-carcare',
        name: { en: 'Oils, Fluids & Detailing Care', si: 'එන්ජින් ඔයිල් සහ ක්ලීනර්', ta: 'எஞ்சின் ஆயில் மற்றும் பராமரிப்பு' },
        description: { en: 'Full synthetic 0W-20 & 5W-30 engine oils and ceramic spray sealants.', si: 'පූර්ණ සින්තටික් එන්ජින් ඔයිල් සහ වාහන සත්කාර ද්‍රව්‍ය.', ta: 'உயர் ரக எஞ்சின் ஆயில் மற்றும் கார் பாலிஷ்.' },
        image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Akebono Japan Pro-Ceramic Front Brake Pad Set', si: 'ජපන් සෙරමික් ඉදිරිපස බ්‍රේක් පෑඩ් කට්ටලය', ta: 'செராமிக் முன் பிரேக் பேட் செட்' },
        description: { en: 'Ultra-quiet braking, zero rotor gouging, and virtually dust-free performance engineered in Japan.', si: 'ශබ්දයක් හෝ දූවිලි නොනගින උසස් තත්ත්වයේ සෙරමික් බ්‍රේක් පෑඩ්.', ta: 'அமைதியான மற்றும் விரைவான பிரேக் செயல்பாட்டை தரும் ஜப்பானிய தயாரிப்பு.' },
        price: 13500,
        discountPrice: 11900,
        stock: 35,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80',
        attributes: 'Fitment: Toyota Prius ZVW30, Aqua, Axio, Fielder | Brand: Akebono OEM | Material: Ceramic | Origin: Japan',
        badges: 'Japanese OEM',
        weight: 1.6
      },
      {
        name: { en: 'Fully Synthetic Advanced Engine Oil 5W-30 (4 Liters)', si: 'ෆුල් සින්තටික් එන්ජින් ඔයිල් 5W-30 (ලීටර් 4)', ta: 'முழு சிந்தடிக் எஞ்சின் ஆயில் 5W-30 (4L)' },
        description: { en: 'Formulated with advanced anti-wear technology to optimize fuel economy and protect hybrid engines under high stress.', si: 'ඉන්ධන පිරිමැස්ම වැඩි කරන සහ එන්ජිම ආරක්ෂා කරන උසස් තෙල්.', ta: 'எரிபொருள் சிக்கனம் மற்றும் எஞ்சின் பாதுகாப்பை உறுதி செய்யும் ஆயில்.' },
        price: 14800,
        discountPrice: 13200,
        stock: 50,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80',
        attributes: 'Grade: API SP / ILSAC GF-6A | Viscosity: 5W-30 | Volume: 4L Metal Can | Protection: 10,000km Drain Interval',
        badges: 'Peak Engine Power',
        weight: 3.8
      }
    ],
    sampleCoupons: [
      { code: 'AUTO10', discountType: 'percentage', discountValue: 10, minOrderValue: 5000, description: '10% off genuine automotive parts' }
    ]
  },

  // 20. Wholesale & Distribution
  wholesale_distribution: {
    id: 'wholesale_distribution',
    group: 'TRADE & INDUSTRIAL',
    groupName: { en: 'Trade & Industrial', si: 'වෙළඳ සහ කාර්මික', ta: 'வர்த்தகம் & தொழிற்துறை' },
    name: {
      en: 'Wholesale & Distribution',
      si: 'තොග වෙළඳාම සහ බෙදාහැරීම (Wholesale & Distribution)',
      ta: 'மொத்த வர்த்தகம் மற்றும் விநியோகம்'
    },
    description: {
      en: 'B2B bulk groceries, commercial restaurant staples, carton packaging and industrial consumables.',
      si: 'තොග ආහාර ද්‍රව්‍ය, හෝටල් සැපයුම්, පෙට්ටි ඇසුරුම් සහ කාර්මික ද්‍රව්‍ය.',
      ta: 'மொத்த மளிகை பொருட்கள், உணவக பொருட்கள் மற்றும் பேக்கிங் அட்டைப்பெட்டிகள்.'
    },
    iconName: 'Wrench',
    defaultUnit: 'cartons',
    workflowType: 'quote',
    pricingModel: 'Volume Tiered MOQ & Dynamic Quotation',
    inventoryModel: 'Pallet / Bulk Case Container Inventory',
    shippingOrBookingWorkflow: 'Palletized Freight Logistics & Warehouse Pickup',
    attributes: [
      { key: 'moq', label: { en: 'Minimum Order Qty (MOQ)', si: 'අවම ඇණවුම් ප්‍රමාණය', ta: 'குறைந்தபட்ச ஆர்டர் அளவு' }, type: 'text', placeholder: 'e.g. 5 Cartons, 25 Bags, 1 Full Pallet' },
      { key: 'bulk_pricing', label: { en: 'Tiered Volume Discount', si: 'තොග වට්ටම් මිල', ta: 'மொத்த விலை' }, type: 'text', placeholder: 'e.g. 1-10 cases: Rs. 14,000 | 11+ cases: Rs. 12,500' },
      { key: 'customer_pricing', label: { en: 'B2B Account Tier', si: 'ව්‍යාපාරික පාරිභෝගික ශ්‍රේණිය', ta: 'வாடிக்கையாளர் தரம்' }, type: 'select', options: ['Tier 1 Registered Wholesaler', 'HORECA Hotel Supply Account', 'Retail Distributor Tier'] },
      { key: 'quotation', label: { en: 'RFQ / Commercial Terms', si: 'ණය පහසුකම් / නියමයන්', ta: 'கடன் விதிமுறைகள்' }, type: 'select', options: ['Instant Proforma Invoice', '30-Day Commercial Credit Line', 'Cash on Delivery Freight'] }
    ],
    heroBadge: {
      en: 'B2B Enterprise Wholesale & Commercial Supply Chains',
      si: 'ව්‍යාපාර සහ ආයතන සඳහා තොග සැපයුම් ජාලය',
      ta: 'வணிக நிறுவனங்களுக்கான மொத்த விநியோக சேவை'
    },
    heroSlogan: {
      en: 'Bulk Pantry Staples, Restaurant Consumables & Factory Direct B2B Distribution',
      si: 'හෝටල් සහ වෙළඳසැල් සඳහා ආර්ථික තොග මිල ගණන් සහ ප්‍රවාහන පහසුකම්',
      ta: 'உணவகங்கள் மற்றும் கடைகளுக்கான மொத்த மளிகை விநியோகம்'
    },
    heroSubtext: {
      en: 'Direct-from-manufacturer pricing structures with tax invoices, consistent volume allocations, and automated credit line management.',
      si: 'ආයතනික බදු ඉන්වොයිස් සහ කාර්යක්ෂම බෙදාහැරීමේ සේවාව.',
      ta: 'முறையான வரி ரசீதுகள் மற்றும் மொத்த விலை சலுகைகள்.'
    },
    sampleCategories: [
      {
        id: 'cat-bulk-pantry',
        name: { en: 'Bulk Pantry & Culinary Staples', si: 'තොග ආහාර සහ අමුද්‍රව්‍ය', ta: 'மொத்த உணவுப் பொருட்கள்' },
        description: { en: '25kg export spice bags, commercial cooking oil drums, and bulk pulses.', si: 'හෝටල් සහ ආපනශාලා සඳහා තොග කුළුබඩු සහ තෙල්.', ta: 'உணவகங்களுக்கான மசாலா மற்றும் எண்ணெய் பேரல்கள்.' },
        image: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-packaging-boxes',
        name: { en: 'Commercial Packaging & Shipping Cartons', si: 'ඇසුරුම් පෙට්ටි සහ කවර', ta: 'பேக்கிங் அட்டைப்பெட்டிகள்' },
        description: { en: 'Heavy 5-ply corrugated export cartons and automated pallet shrink rolls.', si: 'අපනයන සහ ප්‍රවාහන ඇසුරුම් පෙට්ටි.', ta: 'பொருட்களை அனுப்ப பயன்படும் வலுவான அட்டைப்பெட்டிகள்.' },
        image: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Export Grade Ceylon Cinnamon Quills (25kg Master Bale)', si: 'ලංකා කුරුඳු තොග මිටිය (කිලෝ 25)', ta: 'இலங்கை கறுவாப்பட்டை மொத்த மூட்டை (25kg)' },
        description: { en: 'Export packaged C5 Special hand-scraped Ceylon quills bundled into clean burlap bales for overseas distributors.', si: 'විදේශ වෙළඳපොළ සහ තොග වෙළඳුන් සඳහා කිලෝ 25 කුරුඳු තොග මිටිය.', ta: 'ஏற்றுமதி தரத்தில் கட்டப்பட்ட 25kg கறுவாப்பட்டை மூட்டை.' },
        price: 165000,
        discountPrice: 152000,
        stock: 20,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80',
        attributes: 'MOQ: 1 Bale (25kg) | Grade: C5 Special | Moisture: <12% | Lead Time: 3 Days Dispatched',
        badges: 'Wholesale B2B',
        weight: 25.5
      },
      {
        name: { en: 'Heavy-Duty 5-Ply Corrugated Shipping Cartons (Bundle of 100)', si: 'ශක්තිමත් ඇසුරුම් පෙට්ටි 100 මිටිය', ta: '5-அடுக்கு அட்டைப்பெட்டிகள் (100 எண்ணிக்கை)' },
        description: { en: 'High crush-test export kraft boxes suited for air cargo and sea freight dispatch.', si: 'ප්‍රවාහනයේදී භාණ්ඩ ආරක්ෂිතව තබන තද පෙට්ටි 100 මිටිය.', ta: 'பொருட்களை பாதுகாப்பாக அனுப்பும் 100 அட்டைப்பெட்டிகள் கொண்ட தொகுப்பு.' },
        price: 16800,
        discountPrice: 14500,
        stock: 45,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80',
        attributes: 'MOQ: 1 Bundle (100 Units) | Dimensions: 18 x 12 x 12 inches | Ply: 5-Ply Heavy Kraft',
        badges: 'Direct Factory',
        weight: 28.0
      }
    ],
    sampleCoupons: [
      { code: 'BULK5', discountType: 'percentage', discountValue: 5, minOrderValue: 100000, description: '5% off wholesale B2B carton orders' }
    ]
  }
};
`;

fs.writeFileSync('src/data/industry-profiles/profiles2.ts', profiles2Data);
console.log('profiles2.ts generated successfully!');
