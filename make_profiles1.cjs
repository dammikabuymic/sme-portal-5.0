const fs = require('fs');

const profiles1Data = `import { IndustryProfile, IndustryType } from './types';

export const profiles1: Partial<Record<IndustryType, IndustryProfile>> = {
  // 1. Food & Beverage Manufacturing
  food_beverage: {
    id: 'food_beverage',
    group: 'FOOD & AGRICULTURE',
    groupName: { en: 'Food & Agriculture', si: 'ආහාර සහ කෘෂිකර්මාන්තය', ta: 'உணவு & விவசாயம்' },
    name: {
      en: 'Food & Beverage Manufacturing',
      si: 'ආහාර සහ පාන නිෂ්පාදනය (Food & Beverage)',
      ta: 'உணவு மற்றும் பான உற்பத்தி'
    },
    description: {
      en: 'Processed foods, snacks, beverages, sauces, juices and packaged culinary pantry goods.',
      si: 'සකස් කළ ආහාර, කෙටි ආහාර, පාන වර්ග, සෝස්, යුෂ සහ ඇසුරුම් කළ කෑම වර්ග.',
      ta: 'பதப்படுத்தப்பட்ட உணவுகள், தின்பண்டங்கள், பானங்கள் மற்றும் உணவு பொருட்கள்.'
    },
    iconName: 'Utensils',
    defaultUnit: 'packs',
    workflowType: 'ecommerce',
    pricingModel: 'Fixed Unit Price & Volume Discounts',
    inventoryModel: 'Stock Batch & Expiry Tracking',
    shippingOrBookingWorkflow: 'Ambient & Temperature-Controlled Courier',
    attributes: [
      { key: 'ingredients', label: { en: 'Key Ingredients', si: 'ප්‍රධාන අමුද්‍රව්‍ය', ta: 'முக்கிய பொருட்கள்' }, type: 'text', placeholder: 'e.g. Pure cane sugar, mango pulp, pectin' },
      { key: 'weight', label: { en: 'Net Weight / Volume', si: 'ශුද්ධ බර / පරිමාව', ta: 'நிகர எடை / அளவு' }, type: 'text', placeholder: 'e.g. 350ml, 500g, 1L' },
      { key: 'expiry', label: { en: 'Shelf Life / Expiry', si: 'කල්ඉකුත්වීමේ කාලය', ta: 'காலாவதி காலம்' }, type: 'text', placeholder: 'e.g. 12 Months from MFG' },
      { key: 'batch', label: { en: 'Batch / Lot No', si: 'කාණ්ඩ අංකය', ta: 'தொகுதி எண்' }, type: 'text', placeholder: 'e.g. LOT-FB-2026-08' },
      { key: 'nutrition', label: { en: 'Nutritional Info', si: 'පෝෂණ තොරතුරු', ta: 'ஊட்டச்சத்து விபரம்' }, type: 'text', placeholder: 'e.g. Energy: 120kcal, Sugars: 12g' },
      { key: 'variants', label: { en: 'Packaging Variant', si: 'ඇසුරුම් ප්‍රභේදය', ta: 'பேக்கேஜிங் வகை' }, type: 'select', options: ['Glass Bottle', 'Tetra Pak', 'Tin Can', 'Pouch Pack'] }
    ],
    heroBadge: {
      en: 'Fresh Artisan Culinary & Island Gourmet Delicacies',
      si: 'නැවුම් බේකරි නිෂ්පාදන සහ රසවත් ලාංකේය ආහාර',
      ta: 'புதிய பேக்கரி மற்றும் சுவையான இலங்கை உணவுகள்'
    },
    heroSlogan: {
      en: 'Authentic Sri Lankan Culinary Treats, Savory Snacks & Pure Tropical Drinks',
      si: 'දිවයින පුරා නැවුම්ව බෙදාහරින රසවත් ආහාර සහ පාන වර්ග',
      ta: 'இலங்கையின் பாரம்பரிய சுவையான உணவுகள் மற்றும் பானங்கள்'
    },
    heroSubtext: {
      en: 'Manufactured with strict food-grade hygiene standards, pure natural ingredients, and certified quality controls.',
      si: 'ස්වාභාවික දේශීය අමුද්‍රව්‍ය භාවිතයෙන් දිනපතා සනීපාරක්‍ෂිතව පිළියෙල කරනු ලබයි.',
      ta: 'இயற்கையான உள்ளூர் பொருட்களைக் கொண்டு சுகாதார தரத்துடன் தயாரிக்கப்படுகிறது.'
    },
    sampleCategories: [
      {
        id: 'cat-tropical-beverages',
        name: { en: 'Tropical Juices & Fruit Nectars', si: 'නිවර්තන පළතුරු යුෂ සහ පාන', ta: 'பழச்சாறுகள் மற்றும் பானங்கள்' },
        description: { en: 'Cold pressed passion fruit, woodapple, and mango nectars with zero artificial flavors.', si: 'පැෂන්, දිවුල් සහ අඹ ස්වාභාවික පළතුරු බීම.', ta: 'இயற்கையான மாம்பழம் மற்றும் பழச்சாறுகள்.' },
        image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-chutneys-sauces',
        name: { en: 'Gourmet Sauces & Island Chutneys', si: 'රසවත් සෝස් සහ අච්චාරු වර්ග', ta: 'சுவையான சாஸ் மற்றும் ஊறுகாய்கள்' },
        description: { en: 'Traditional date lime chutneys, chili garlic crisps, and spiced preserves.', si: 'දෙහි අච්චාරු, මිරිස් සම්බෝල සහ රසවත් චට්නි වර්ග.', ta: 'பாரம்பரிய எலுமிச்சை ஊறுகாய் மற்றும் சட்னிகள்.' },
        image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-artisan-snacks',
        name: { en: 'Artisan Crisps & Savory Snacks', si: 'සුවිශේෂී කෙටි ආහාර සහ බයිට්ස්', ta: 'சுவையான தின்பண்டங்கள்' },
        description: { en: 'Handcrafted cassava chips, roasted spiced cashews and traditional savory treats.', si: 'අල පෙති, බැදපු කජු සහ රසවත් මුරුක්කු.', ta: 'மரவள்ளிக்கிழங்கு மற்றும் வறுத்த முந்திரி.' },
        image: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Artisan Woodapple & Honey Cordial (750ml)', si: 'දිවුල් සහ මී පැණි කෝඩියල් (මිලි 750)', ta: 'விளம்பழ தேன் பானம் (750 மி.லி)' },
        description: { en: 'Natural ripe woodapple pulp blended with forest bee honey. Refreshing, digestive and 100% natural.', si: 'ස්වාභාවික ඉදුණු දිවුල් සහ මී පැණි එකතුවෙන් සකසන ලද ප්‍රණීත පානය.', ta: 'இயற்கையான விளம்பழம் மற்றும் தேன் கலந்த ஆரோக்கிய பானம்.' },
        price: 950,
        discountPrice: 850,
        stock: 60,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80',
        attributes: 'Volume: 750ml | Ingredients: Woodapple, Bee Honey, Cane Sugar | Shelf Life: 12 Months',
        badges: 'Best Seller',
        weight: 0.85,
        variants: [
          { sku: 'FB-WA-750ML', name: '750ml Bottle', price: 850, stock: 40 },
          { sku: 'FB-WA-1000ML', name: '1000ml Family Pack', price: 1100, stock: 20 }
        ]
      },
      {
        name: { en: 'Fiery Ceylon Chili Garlic Crisp (250g)', si: 'සැර මිරිස් සුදුළූණු ක්‍රිස්ප් (ග්‍රෑම් 250)', ta: 'காரமான மிளகாய் பூண்டு மொறுமொறுப்பு (250g)' },
        description: { en: 'Slow-fried shallots, crunchy garlic flakes, and bird\\'s eye chili steeped in aromatic sesame oil.', si: 'රන්වන් පැහැයට බැදපු සුදුළූණු සහ කොච්චි මිරිස් අඩංගු රසවත් මිශ්‍රණය.', ta: 'வறுத்த பூண்டு மற்றும் மிளகாய் கலந்த சுவை மிகுந்த சாஸ்.' },
        price: 1250,
        discountPrice: 1100,
        stock: 45,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80',
        attributes: 'Weight: 250g | Heat Level: Extra Hot | Packaging: Sealed Glass Jar | Expiry: 9 Months',
        badges: 'Chef Special',
        weight: 0.35
      },
      {
        name: { en: 'Roasted Coconut & Salted Spiced Cashews (150g)', si: 'බැදපු කජු සහ පොල් කැබලි (ග්‍රෑම් 150)', ta: 'வறுத்த முந்திரி மற்றும் தேங்காய் (150g)' },
        description: { en: 'Jumbo local cashews oven roasted with toasted coconut curls, sea salt, and curry leaves.', si: 'කරපිංචා සහ මුහුදු ලුණු මිශ්‍ර කර උඳුනෙන් බැදගත් රසවත් කජු.', ta: 'கறிவேப்பிலை மற்றும் உப்புடன் வறுத்த சுவையான முந்திரி.' },
        price: 1450,
        discountPrice: 1350,
        stock: 50,
        categoryIdx: 2,
        image: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=800&q=80',
        attributes: 'Weight: 150g | Grade: Jumbo W240 | Diet: Vegan, Gluten-Free | Shelf Life: 6 Months',
        badges: 'New Arrival',
        weight: 0.2
      }
    ],
    sampleCoupons: [
      { code: 'TASTY10', discountType: 'percentage', discountValue: 10, minOrderValue: 2500, description: '10% off artisanal gourmet foods' }
    ]
  },

  // 2. Tea, Coffee & Specialty Beverages
  tea_coffee: {
    id: 'tea_coffee',
    group: 'FOOD & AGRICULTURE',
    groupName: { en: 'Food & Agriculture', si: 'ආහාර සහ කෘෂිකර්මාන්තය', ta: 'உணவு & விவசாயம்' },
    name: {
      en: 'Tea, Coffee & Specialty Beverages',
      si: 'තේ, කෝපි සහ විශේෂිත පාන (Tea & Coffee)',
      ta: 'தேயிலை, காபி & சிறப்பு பானங்கள்'
    },
    description: {
      en: 'Ceylon single-origin teas, highland arabica coffees, artisan herbal drinks and infusions.',
      si: 'උඩරට තේ, අරාබිකා කෝපි, ඖෂධීය පාන සහ විවිධ තේ කොළ ප්‍රභේද.',
      ta: 'இலங்கை தேயிலை, அரேபிகா காபி மற்றும் மூலிகை பானங்கள்.'
    },
    iconName: 'Coffee',
    defaultUnit: 'tins',
    workflowType: 'ecommerce',
    pricingModel: 'Tiered by Grade & Weight',
    inventoryModel: 'SKU & Batch Managed with Origin Tag',
    shippingOrBookingWorkflow: 'Standard Parcel & Export Air Mail',
    attributes: [
      { key: 'grade', label: { en: 'Tea / Coffee Grade', si: 'තේ/කෝපි ශ්‍රේණිය', ta: 'தரம்' }, type: 'select', options: ['OP (Orange Pekoe)', 'BOP (Broken Orange Pekoe)', 'Silver Tips (White Tea)', 'Arabica Single Estate'] },
      { key: 'origin', label: { en: 'Growing Region / Elevation', si: 'නිෂ්පාදිත කලාපය', ta: 'வளரும் பகுதி' }, type: 'select', options: ['Nuwara Eliya (High Grown)', 'Dimbula (Valley)', 'Uva (Highlands)', 'Kandy (Mid Grown)', 'Ruhuna (Low Grown)'] },
      { key: 'weight', label: { en: 'Net Weight', si: 'ශුද්ධ බර', ta: 'நிகர எடை' }, type: 'select', options: ['100g', '250g', '500g', '1kg'] },
      { key: 'blend', label: { en: 'Roast / Flavor Blend', si: 'බ්ලෙන්ඩ් එක', ta: 'சுவை கலவை' }, type: 'text', placeholder: 'e.g. Medium Roast, Cardamom Infused' },
      { key: 'packaging', label: { en: 'Packaging Style', si: 'ඇසුරුම', ta: 'பேக்கேஜிங்' }, type: 'select', options: ['Airtight Foil Tin', 'Wooden Gift Caddy', 'Kraft Zip Pouch', 'Teabags Box'] }
    ],
    heroBadge: {
      en: '100% Pure Ceylon Single-Estate Specialty Harvests',
      si: '100% නිර්මල ලංකා තේ සහ උඩරට කෝපි අස්වැන්න',
      ta: '100% தூய இலங்கை தேயிலை மற்றும் காபி'
    },
    heroSlogan: {
      en: 'Hand-Plucked Ceylon Single-Origin Teas & Highland Artisan Arabica Coffees',
      si: 'උඩරට තේ වතුවලින් කෙලින්ම ඔබගේ තේ කෝප්පයට',
      ta: 'இலங்கையின் உயர்ந்த மலைகளில் இருந்து புதிய தேயிலை மற்றும் காபி'
    },
    heroSubtext: {
      en: 'Direct-trade partnerships with master tea makers and family coffee growers in the misty mountains of Nuwara Eliya and Kotmale.',
      si: 'නුවරඑළිය සහ කොත්මලේ කඳුකරයේ උසස්ම තේ දලු සහ අරාබිකා කෝපි බෝංචි.',
      ta: 'நுவரெலியா மற்றும் கொத்மலை மலைகளின் சிறந்த தேயிலை மற்றும் காபி கொட்டைகள்.'
    },
    sampleCategories: [
      {
        id: 'cat-ceylon-black-tea',
        name: { en: 'Ceylon Black Teas', si: 'ලංකා කළු තේ (Black Tea)', ta: 'கருப்பு தேயிலை' },
        description: { en: 'Crisp, golden liquor with citrus and floral undertones.', si: 'ප්‍රණීත සුවඳ සහ රන්වන් පැහැති උසස් කළු තේ.', ta: 'சிறந்த வாசனை கொண்ட பாரம்பரிய இலங்கை கருப்பு தேயிலை.' },
        image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-silver-white-tea',
        name: { en: 'Imperial White & Green Teas', si: 'සුදු සහ කොළ තේ (White & Green)', ta: 'வெள்ளை மற்றும் பச்சை தேயிலை' },
        description: { en: 'Sun-dried tender buds loaded with polyphenols and velvet sweetness.', si: 'අතින් තෝරාගත් සියුම් තේ දලු සහිත සුදු තේ.', ta: 'கைதேர்ந்த முறையில் தயாரிக்கப்பட்ட வெள்ளை தேயிலை.' },
        image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-highland-coffee',
        name: { en: 'Highland Arabica Coffee', si: 'කඳුකර අරාබිකා කෝපි (Highland Coffee)', ta: 'அரபிகா காபி' },
        description: { en: 'Artisan drum-roasted single-origin beans with chocolate and caramel notes.', si: 'සුවඳැති මධ්‍යම ප්‍රමාණයේ බැදපු උඩරට කෝපි.', ta: 'சாக்லேட் சுவை கொண்ட உயர் ரக அரபிகா காபி.' },
        image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Nuwara Eliya Broken Orange Pekoe (250g)', si: 'නුවරඑළිය බීඕපී කළු තේ (ග්‍රෑම් 250)', ta: 'நுவரெலியா பிஓபி கருப்பு தேயிலை (250g)' },
        description: { en: 'Single-estate highland BOP producing a luminous amber infusion with subtle floral aromatics.', si: 'නුවරඑළිය උස් කඳුවැටිවලින් නෙළාගත් ප්‍රණීත රන්වන් තේ.', ta: 'நுவரெலியா மலைத்தொடரில் இருந்து பெறப்பட்ட பிரீமியம் கருப்பு தேயிலை.' },
        price: 1850,
        discountPrice: 1650,
        stock: 80,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80',
        attributes: 'Grade: BOP | Origin: Nuwara Eliya (1,900m) | Weight: 250g | Packaging: Foil-lined Metal Caddy',
        badges: 'Lion Logo Certified',
        weight: 0.35,
        variants: [
          { sku: 'TEA-NE-250G', name: '250g Caddy', price: 1650, stock: 50 },
          { sku: 'TEA-NE-500G', name: '500g Value Pack', price: 3100, stock: 30 }
        ]
      },
      {
        name: { en: 'Royal Handunugoda Silver Tips White Tea (50g)', si: 'සිල්වර් ටිප්ස් රාජකීය සුදු තේ (ග්‍රෑම් 50)', ta: 'ராயல் சில்வர் டிப்ஸ் வெள்ளை தேயிலை (50g)' },
        description: { en: '100% velvety silver tips harvested at dawn. Extremely rare with delicate notes of honey and pine.', si: 'පාන්දරින් නෙළාගත් අතිශය දුර්ලභ නිර්මල සුදු තේ අංකුර.', ta: 'விடியற்காலையில் பறிக்கப்பட்ட அரிய வகை வெள்ளை தேயிலை மொட்டுகள்.' },
        price: 4500,
        discountPrice: 4200,
        stock: 35,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80',
        attributes: 'Grade: Silver Tips (Virgin White) | Origin: Low Grown Coastal Estate | Weight: 50g | Packaging: Velvet Gift Box',
        badges: 'Rare Reserve',
        weight: 0.15
      },
      {
        name: { en: 'Kotmale Highland Arabica Whole Beans (500g)', si: 'කොත්මලේ අරාබිකා කෝපි බෝංචි (ග්‍රෑම් 500)', ta: 'கொத்மலை அரபிகா காபி கொட்டைகள் (500g)' },
        description: { en: '100% Arabica washed coffee grown in high canopy shade. Rich chocolatey body with nutty finish.', si: 'සෙවණ යට වැවුණු 100% අරාබිකා මධ්‍යම ප්‍රමාණයේ බැදපු කෝපි බෝංචි.', ta: '100% தூய அரபிகா காபி கொட்டைகள், மிதமான வறுவல்.' },
        price: 3200,
        discountPrice: 2850,
        stock: 40,
        categoryIdx: 2,
        image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=800&q=80',
        attributes: 'Roast: Medium Roast | Origin: Kotmale Valley (1,200m) | Weight: 500g | Packaging: Degassing Valve Foil Bag',
        badges: 'Fresh Roast',
        weight: 0.55
      }
    ],
    sampleCoupons: [
      { code: 'CEYLONTEA', discountType: 'percentage', discountValue: 15, minOrderValue: 3000, description: '15% off authentic Ceylon teas & coffee' }
    ]
  },

  // 3. Spices & Condiments
  spices_condiments: {
    id: 'spices_condiments',
    group: 'FOOD & AGRICULTURE',
    groupName: { en: 'Food & Agriculture', si: 'ආහාර සහ කෘෂිකර්මාන්තය', ta: 'உணவு & விவசாயம்' },
    name: {
      en: 'Spices & Condiments',
      si: 'කුළුබඩු සහ රසකාරක (Spices & Condiments)',
      ta: 'மசாலா பொருட்கள் & சுவையூட்டிகள்'
    },
    description: {
      en: 'Ceylon true cinnamon quills, bold black pepper, green cardamom, cloves and curry powder.',
      si: 'සැබෑ කුරුඳු, ගම්මිරිස්, එනසාල්, කරාබුනැටි සහ සාම්ප්‍රදායික තුනපහ කුඩු.',
      ta: 'இலங்கை கறுவாப்பட்டை, மிளகு, ஏலக்காய் மற்றும் மசாலா தூள்.'
    },
    iconName: 'Sprout',
    defaultUnit: 'packs',
    workflowType: 'ecommerce',
    pricingModel: 'Tiered Weight and Export Grade',
    inventoryModel: 'Batch, Harvest Date & Moisture Monitored',
    shippingOrBookingWorkflow: 'Vacuum-Sealed Courier Delivery',
    attributes: [
      { key: 'grade', label: { en: 'Spice Grade', si: 'කුළුබඩු ශ්‍රේණිය', ta: 'மசாலா தரம்' }, type: 'select', options: ['Alba (Finest)', 'C5 Special', 'M4 Medium', 'Bold Peppercorn (>6% Piperine)', 'Jumbo Green Pods'] },
      { key: 'origin', label: { en: 'Harvest Origin', si: 'අස්වැන්න කලාපය', ta: 'உற்பத்தி பகுதி' }, type: 'select', options: ['Matale Heritage Valley', 'Mirissa Coastal Belt', 'Kandy Forest Gardens', 'Ratnapura'] },
      { key: 'weight', label: { en: 'Net Weight', si: 'ශුද්ධ බර', ta: 'நிகர எடை' }, type: 'select', options: ['50g', '100g', '250g', '500g', '1kg'] },
      { key: 'processing', label: { en: 'Processing Method', si: 'සැකසූ ක්‍රමය', ta: 'செயலாக்க முறை' }, type: 'select', options: ['Hand-rolled Quills', 'Sun-dried Whole', 'Cold Stone-Ground', 'Steam Sterilized'] },
      { key: 'packaging', label: { en: 'Packaging', si: 'ඇසුරුම', ta: 'பேக்கேஜிங்' }, type: 'select', options: ['Glass Jar with Wooden Cork', 'Food-Grade Tin', 'Resealable Kraft Pouch', 'Bulk Vacuum Bag'] }
    ],
    heroBadge: {
      en: 'Export-Quality Pure Ceylon Cinnamon & Heritage Spices',
      si: 'ලොව අංක 1 නිර්මල ලංකා කුරුඳු සහ සාම්ප්‍රදායික කුළුබඩු',
      ta: 'உலகின் மிகச்சிறந்த இலங்கை கறுவாப்பட்டை மற்றும் மசாலா'
    },
    heroSlogan: {
      en: 'Single-Origin Ceylon True Cinnamon, Bold Black Pepper & Ancient Spicery',
      si: 'මාතලේ සහ මහනුවර ගෙවතු වගාවෙන් නෙළාගත් නැවුම් කුළුබඩු',
      ta: 'இயற்கையான முறையில் விளைவிக்கப்பட்ட உயர்தர இலங்கை மசாலாக்கள்'
    },
    heroSubtext: {
      en: 'Zero synthetic additives, ultra-low coumarin true Ceylon quills, and rich essential oil concentrations straight from traditional forest gardens.',
      si: 'කිසිදු කෘතිම රසකාරකයක් නොමැති, ඖෂධීය ගුණයෙන් සපිරි සැබෑ ලංකා කුළුබඩු.',
      ta: 'எந்தவித கலப்படமும் இல்லாத, நறுமணம் மற்றும் மருத்துவ குணம் நிறைந்த மசாலாக்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-ceylon-cinnamon',
        name: { en: 'Pure Ceylon True Cinnamon', si: 'සැබෑ ලංකා කුරුඳු (True Cinnamon)', ta: 'உண்மையான இலங்கை கறுவா' },
        description: { en: 'Ultra-thin sweet Alba quills with ultra-low coumarin.', si: 'පැණි රසැති සිහින් ඇල්බා කුරුඳු කූරු.', ta: 'மெல்லிய மற்றும் இனிமையான வாசனையுள்ள கறுவா.' },
        image: 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-peppercorns-cardamom',
        name: { en: 'Black Pepper & Green Cardamom', si: 'ගම්මිරිස් සහ එනසාල්', ta: 'மிளகு மற்றும் ஏலக்காய்' },
        description: { en: 'Sun-dried high piperine peppercorns and aromatic green pods.', si: 'අව්වේ වේළාගත් සැර ගම්මිරිස් ඇට සහ සුවඳ එනසාල් කරල්.', ta: 'சூரிய ஒளியில் உலர்த்தப்பட்ட காரமான மிளகு மற்றும் ஏலக்காய்.' },
        image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-heritage-blends',
        name: { en: 'Traditional Curry Powders & Blends', si: 'සාම්ප්‍රදායික තුනපහ සහ කරි කුඩු', ta: 'பாரம்பரிய கறித்தூள்' },
        description: { en: 'Wood-fired roasted curry powders and raw unroasted blends.', si: 'පැරණි වට්ටෝරුවලට අනුව බැදපු සහ අමු තුනපහ කුඩු.', ta: 'வறுத்த மற்றும் வறுக்கப்படாத நறுமண கறி மசாலா தூள்.' },
        image: 'https://images.unsplash.com/photo-1596040033283-a9821ebd058e?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Alba Grade Pure Ceylon Cinnamon Quills (100g)', si: 'ඇල්බා ශ්‍රේණියේ සැබෑ ලංකා කුරුඳු (ග්‍රෑම් 100)', ta: 'அல்பா ரக தூய இலங்கை கறுவாப்பட்டை (100g)' },
        description: { en: 'The pinnacle of Ceylon Cinnamon. Paper-thin hand-scraped pencil quills with sweet delicate fragrance.', si: 'පැන්සලක් මෙන් ඉතා සිහින්ව අතින් සීරූ ඉහළම තත්ත්වයේ කුරුඳු.', ta: 'மிகவும் மெல்லியதாக கையால் சுருட்டப்பட்ட மிக உயர்ந்த தரமான கறுவாப்பட்டை.' },
        price: 2150,
        discountPrice: 1850,
        stock: 90,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=800&q=80',
        attributes: 'Grade: Alba | Origin: Matale Valley | Weight: 100g | Coumarin: <0.004% | Packaging: Glass Jar',
        badges: 'Export Grade',
        weight: 0.25,
        variants: [
          { sku: 'CIN-ALBA-100G', name: '100g Glass Jar', price: 1850, stock: 50 },
          { sku: 'CIN-ALBA-250G', name: '250g Pouch', price: 4200, stock: 40 }
        ]
      },
      {
        name: { en: 'Tellicherry Bold Organic Black Peppercorns (200g)', si: 'තෙලිචෙරි බෝල්ඩ් කාබනික කළු ගම්මිරිස් (ග්‍රෑම් 200)', ta: 'பெரிய அளவிலான கருப்பு மிளகு (200g)' },
        description: { en: 'Jumbo sun-dried black peppercorns delivering fierce heat, citrus notes, and rich essential oil.', si: 'තද සැරකින් සහ සුවඳකින් යුත් ලොකු ගම්මිරිස් ඇට.', ta: 'அதிக காரம் மற்றும் மணம் நிறைந்த பெரிய கருப்பு மிளகு.' },
        price: 1350,
        discountPrice: 1150,
        stock: 75,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
        attributes: 'Grade: Bold (>4.5mm) | Piperine: >6.5% | Origin: Matale | Weight: 200g',
        badges: 'High Potency',
        weight: 0.22
      },
      {
        name: { en: 'Jaffna Heritage Dark Roasted Curry Powder (250g)', si: 'යාපනේ සාම්ප්‍රදායික බැදපු තුනපහ කුඩු (ග්‍රෑම් 250)', ta: 'யாழ்ப்பாண பாரம்பரிய வறுத்த கறித்தூள் (250g)' },
        description: { en: 'Ancestral formula slow-roasted with coriander, cumin, fennel, and dried curry leaves.', si: 'පරම්පරාගත ක්‍රමයට රන්වන් පැහැයට බැද සකස් කළ කරි කුඩු.', ta: 'பாரம்பரிய முறைப்படி வறுத்து அரைக்கப்பட்ட யாழ்ப்பாண கறித்தூள்.' },
        price: 950,
        discountPrice: 850,
        stock: 65,
        categoryIdx: 2,
        image: 'https://images.unsplash.com/photo-1596040033283-a9821ebd058e?auto=format&fit=crop&w=800&q=80',
        attributes: 'Style: Jaffna Dark Roast | Weight: 250g | Spiciness: Medium-High | Packaging: Foil Zip Bag',
        badges: 'Heritage Recipe',
        weight: 0.28
      }
    ],
    sampleCoupons: [
      { code: 'SPICES10', discountType: 'percentage', discountValue: 10, minOrderValue: 2000, description: '10% off pure Ceylon spices' }
    ]
  },

  // 4. Coconut & Coconut Products
  coconut_products: {
    id: 'coconut_products',
    group: 'FOOD & AGRICULTURE',
    groupName: { en: 'Food & Agriculture', si: 'ආහාර සහ කෘෂිකර්මාන්තය', ta: 'உணவு & விவசாயம்' },
    name: {
      en: 'Coconut & Coconut Products',
      si: 'පොල් සහ ආශ්‍රිත නිෂ්පාදන (Coconut Products)',
      ta: 'தேங்காய் மற்றும் தேங்காய் பொருட்கள்'
    },
    description: {
      en: 'Extra virgin coconut oil, rich coconut milk, flour, toasted chips and organic desiccated coconut.',
      si: 'වර්ජින් පොල්තෙල්, පොල් කිරි, පොල් පිටි, කර කළ පොල් පෙති සහ ඩෙසිකේටඩ් කොකනට්.',
      ta: 'கன்னி தேங்காய் எண்ணெய், தேங்காய் பால், தேங்காய் மாவு மற்றும் தின்பண்டங்கள்.'
    },
    iconName: 'Sprout',
    defaultUnit: 'bottles',
    workflowType: 'ecommerce',
    pricingModel: 'Weight and Volume Based',
    inventoryModel: 'Direct Warehouse Stock Sync',
    shippingOrBookingWorkflow: 'Standard Courier & Export Carton',
    attributes: [
      { key: 'grade', label: { en: 'Quality Grade', si: 'තත්ත්ව ශ්‍රේණිය', ta: 'தரம்' }, type: 'select', options: ['Cold-Pressed Extra Virgin', 'Organic Food Grade', 'Export Fine Desiccated', 'Pure Unrefined'] },
      { key: 'volume', label: { en: 'Volume / Net Weight', si: 'පරිමාව / බර', ta: 'அளவு / எடை' }, type: 'select', options: ['250ml', '500ml', '1000ml', '500g', '1kg'] },
      { key: 'origin', label: { en: 'Coconut Triangle Origin', si: 'පොල් ත්‍රිකෝණ කලාපය', ta: 'தேங்காய் முக்கோண பகுதி' }, type: 'select', options: ['Kurunegala Estate', 'Chilaw Coastal Grove', 'Gampaha Organic Farm'] },
      { key: 'packaging', label: { en: 'Packaging', si: 'ඇසුරුම', ta: 'பேக்கேஜிங்' }, type: 'select', options: ['Glass Bottle', 'Aseptic Brick Pack', 'Food-Grade Tin', 'Resealable Foil Pouch'] }
    ],
    heroBadge: {
      en: 'Golden Coconut Triangle Certified Sustainable Harvests',
      si: 'ශ්‍රී ලංකා පොල් ත්‍රිකෝණයේ ඉහළම තත්ත්වයේ නිෂ්පාදන',
      ta: 'இலங்கையின் தேங்காய் முக்கோணத்தின் உயர்தர தயாரிப்புகள்'
    },
    heroSlogan: {
      en: 'Cold-Pressed Extra Virgin Coconut Oil & Organic Island Pantry Staples',
      si: 'නැවුම් පොල් මදයෙන් ලබාගත් පිරිසිදු වර්ජින් පොල්තෙල් සහ කිරි',
      ta: 'பாரம்பரிய முறையில் பிழியப்பட்ட கன்னி தேங்காய் எண்ணெய்'
    },
    heroSubtext: {
      en: 'Sourced from organic certified groves in Chilaw and Kurunegala, cold-centrifuged to protect healthy MCTs and natural coconut aroma.',
      si: 'හලාවත සහ කුරුණෑගල කාබනික පොල් වතුවලින් නෙළාගත් නැවුම් පොල්.',
      ta: 'சிலாபம் மற்றும் குருநாகல் தென்னந்தோப்புகளில் இருந்து இயற்கை முறையில் பெறப்பட்டது.'
    },
    sampleCategories: [
      {
        id: 'cat-virgin-oil',
        name: { en: 'Extra Virgin Coconut Oils', si: 'වර්ජින් පොල්තෙල් (Virgin Coconut Oil)', ta: 'கன்னி தேங்காய் எண்ணெய்' },
        description: { en: 'Cold centrifuged raw oils with rich lauric acid for culinary and wellness.', si: 'සෞඛ්‍ය සම්පන්න ලෝරික් අම්ලය සහිත අමුවෙන්ම නිස්සාරණය කළ තෙල්.', ta: 'ஆரோக்கியம் மற்றும் சமையலுக்கு ஏற்ற தூய கன்னி எண்ணெய்.' },
        image: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-coconut-milk-flour',
        name: { en: 'Coconut Milk, Cream & Flour', si: 'පොල් කිරි, ක්‍රීම් සහ පොල් පිටි', ta: 'தேங்காய் பால் மற்றும் மாவு' },
        description: { en: 'Dairy-free culinary milks and keto-friendly grain-free baking flour.', si: 'කිරි නොවන ආහාර සඳහා සහ කීටෝ බේකින් සඳහා යෝග්‍ය නිෂ්පාදන.', ta: 'இயற்கையான தேங்காய் பால் மற்றும் பேக்கிங் செய்ய மாவு.' },
        image: 'https://images.unsplash.com/photo-1546883200-2d85f8e52db9?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Cold-Pressed Extra Virgin Coconut Oil (500ml)', si: 'අමුවෙන් නිස්සාරිත වර්ජින් පොල්තෙල් (මිලි 500)', ta: 'குளிர் அழுத்தப்பட்ட கன்னி தேங்காய் எண்ணெய் (500ml)' },
        description: { en: 'Raw centrifuge-extracted virgin coconut oil with crystal clarity and mild aroma.', si: 'පළමු මිරිකුමෙන් ලබාගත් පිරිසිදු 100% කාබනික වර්ජින් පොල්තෙල්.', ta: 'இயற்கையான வாசனை மற்றும் சத்துக்கள் நிறைந்த தூய தேங்காய் எண்ணெய்.' },
        price: 1550,
        discountPrice: 1350,
        stock: 70,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=800&q=80',
        attributes: 'Grade: Cold Pressed Extra Virgin | Volume: 500ml | Lauric Acid: >50% | Packaging: Dark Amber Glass Bottle',
        badges: '100% Raw',
        weight: 0.65
      },
      {
        name: { en: 'Organic Coconut Milk 22% Fat (400ml Tin)', si: 'කාබනික පොල් කිරි 22% මේදය (මිලි 400)', ta: 'ஆர்கானிக் தேங்காய் பால் (400ml)' },
        description: { en: 'Creamy high-fat coconut milk pressed from freshly cracked nuts without gums or emulsifiers.', si: 'කල්තබාගන්නා ද්‍රව්‍ය රහිත නැවුම් පොල් කිරි.', ta: 'எந்தவித இரசாயனமும் சேர்க்கப்படாத கிரீமியான தேங்காய் பால்.' },
        price: 520,
        discountPrice: 480,
        stock: 120,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1546883200-2d85f8e52db9?auto=format&fit=crop&w=800&q=80',
        attributes: 'Fat Content: 22% | Volume: 400ml | Certification: EU & USDA Organic | Packaging: BPA-Free Can',
        badges: 'Pantry Essential',
        weight: 0.48
      }
    ],
    sampleCoupons: [
      { code: 'COCO10', discountType: 'percentage', discountValue: 10, minOrderValue: 2000, description: '10% off pure coconut products' }
    ]
  },

  // 5. Agricultural Products
  agricultural_products: {
    id: 'agricultural_products',
    group: 'FOOD & AGRICULTURE',
    groupName: { en: 'Food & Agriculture', si: 'ආහාර සහ කෘෂිකර්මාන්තය', ta: 'உணவு & விவசாயம்' },
    name: {
      en: 'Agricultural Products',
      si: 'කෘෂිකාර්මික නිෂ්පාදන (Agricultural Products)',
      ta: 'விவசாய விளைபொருட்கள்'
    },
    description: {
      en: 'Farm-fresh fruits, organic vegetables, heirloom grains, legumes and harvested root crops.',
      si: 'නැවුම් එළවළු, පලතුරු, පාරම්පරික සහල්, ධාන්‍ය වර්ග සහ අල බෝග.',
      ta: 'புதிய பழங்கள், காய்கறிகள், பாரம்பரிய அரிசி மற்றும் தானியங்கள்.'
    },
    iconName: 'Sprout',
    defaultUnit: 'kg',
    workflowType: 'ecommerce',
    pricingModel: 'Unit Weight / Crate Pricing',
    inventoryModel: 'Daily Harvest Batch Tracking',
    shippingOrBookingWorkflow: 'Daily Cold-Chain Logistics',
    attributes: [
      { key: 'grade', label: { en: 'Crop Grade', si: 'බෝග ශ්‍රේණිය', ta: 'தரம்' }, type: 'select', options: ['Grade A Fresh Pick', 'Farm Direct Standard', 'Heirloom Seed Certified'] },
      { key: 'unit', label: { en: 'Sales Measure', si: 'මිණුම් ඒකකය', ta: 'விற்பனை அலகு' }, type: 'select', options: ['1kg Pack', '2.5kg Family Pack', '5kg Farm Crate', '10kg Bulk Sube'] },
      { key: 'weight', label: { en: 'Approx Weight', si: 'දළ බර', ta: 'தோராய எடை' }, type: 'number', placeholder: '1' },
      { key: 'harvest', label: { en: 'Harvest Date / Freshness', si: 'අස්වනු දිනය', ta: 'அறுவடை தேதி' }, type: 'text', placeholder: 'e.g. Harvested Daily at 5:00 AM' },
      { key: 'availability', label: { en: 'Seasonal Status', si: 'සෘතුමය බව', ta: 'பருவகாலம்' }, type: 'select', options: ['In Peak Season', 'Year-Round Harvest', 'Limited Season Special'] }
    ],
    heroBadge: {
      en: 'Farm Direct Harvests & Ancient Heirloom Varieties',
      si: 'ගොවිපොළෙන් කෙලින්ම නිවසටම එන නැවුම් එළවළු සහ පලතුරු',
      ta: 'பண்ணையிலிருந்து நேரடியாக புதிய விளைபொருட்கள்'
    },
    heroSlogan: {
      en: 'Fresh Organic Produce, Traditional Rice & Nutrient-Rich Island Grains',
      si: 'වස විස නැති නැවුම් ගොවිපොළ එළවළු සහ පාරම්පරික සුවඳැල් සහල්',
      ta: 'இயற்கை காய்கறிகள் மற்றும் பாரம்பரிய அரிசி வகைகள்'
    },
    heroSubtext: {
      en: 'Empowering smallholder regenerative growers with fair farm-gate prices and providing chemical-free harvest straight to your table.',
      si: 'සාධාරණ මිලකට ගොවීන්ගෙන් සෘජුවම ලබාගන්නා උසස් තත්ත්වයේ අස්වැන්න.',
      ta: 'விவசாயிகளிடமிருந்து நேரடியாக பெறப்படும் தரமான விளைபொருட்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-heirloom-rice',
        name: { en: 'Heirloom Traditional Rice', si: 'පාරම්පරික දේශීය සහල්', ta: 'பாரம்பரிய அரிசி வகைகள்' },
        description: { en: 'Suwandel, Kalu Heenati, and Kuruluthuda nutrient-dense heritage grains.', si: 'සුවඳැල්, කළු හීනටි සහ කුරුලුතුඩ ඖෂධීය සහල්.', ta: 'சுவந்தெல் மற்றும் பாரம்பரிய சத்து நிறைந்த அரிசி.' },
        image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-fresh-produce',
        name: { en: 'Farm-Fresh Harvest Crates', si: 'නැවුම් එළවළු සහ පලතුරු පෙට්ටි', ta: 'புதிய காய்கறி பழங்கள்' },
        description: { en: 'Same-day harvested seasonal root vegetables and tropical fruits.', si: 'දිනපතා උදෑසන නෙළාගන්නා නැවුම් පලතුරු සහ එළවළු.', ta: 'அன்றாடம் அறுவடை செய்யப்படும் புதிய காய்கறிகள்.' },
        image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Heirloom Suwandel Fragrant Rice (1kg Vacuum Pack)', si: 'සුවඳැල් පාරම්පරික සුවඳ සහල් (කිලෝ 1)', ta: 'சுவந்தெல் பாரம்பரிய நறுமண அரிசி (1kg)' },
        description: { en: 'Legendary white grain praised for its delicate aroma, smooth milky flavor, and low glycemic index.', si: 'සුවඳැති, රසවත් සහ සෞඛ්‍ය සම්පන්න පාරම්පරික සුදු සහල්.', ta: 'அற்புதமான மணம் மற்றும் குறைந்த சர்க்கரை அளவு கொண்ட பாரம்பரிய அரிசி.' },
        price: 850,
        discountPrice: 780,
        stock: 100,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80',
        attributes: 'Variety: Suwandel | Weight: 1kg | Low GI: Yes | Packaging: Vacuum Brick Pack',
        badges: 'Ancient Grain',
        weight: 1.0
      },
      {
        name: { en: 'Weekly Organic Vegetable Harvest Crate (5kg)', si: 'සතිපතා කාබනික එළවළු පෙට්ටිය (කිලෝ 5)', ta: 'வாராந்திர ஆர்கானிக் காய்கறி பெட்டி (5kg)' },
        description: { en: 'Curated mix of green beans, carrots, beetroot, leafy greens, and cooking bananas picked that morning.', si: 'එදිනෙදා නැවුම්ව තෝරාගත් විවිධ එළවළු වර්ග 6ක එකතුවක්.', ta: 'பண்ணையிலிருந்து நேரடியாக பெறப்பட்ட 6 வகை காய்கறிகள்.' },
        price: 3200,
        discountPrice: 2850,
        stock: 30,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80',
        attributes: 'Weight: 5kg Box | Contents: 6 Seasonal Varieties | Harvest: Same-Day Picked',
        badges: 'Farm to Door',
        weight: 5.0
      }
    ],
    sampleCoupons: [
      { code: 'HARVEST10', discountType: 'percentage', discountValue: 10, minOrderValue: 2500, description: '10% off farm-fresh harvests' }
    ]
  },

  // 6. Organic & Natural Products
  organic_natural: {
    id: 'organic_natural',
    group: 'FOOD & AGRICULTURE',
    groupName: { en: 'Food & Agriculture', si: 'ආහාර සහ කෘෂිකර්මාන්තය', ta: 'உணவு & விவசாயம்' },
    name: {
      en: 'Organic & Natural Products',
      si: 'කාබනික සහ ස්වාභාවික නිෂ්පාදන (Organic & Natural)',
      ta: 'இயற்கை மற்றும் ஆர்கானிக் பொருட்கள்'
    },
    description: {
      en: 'Certified organic superfoods, wild bee honey, moringa powder, herbal infusions and raw extracts.',
      si: 'කාබනික සුපිරි ආහාර, වනගත මී පැණි, මුරුංගා කුඩු සහ ස්වාභාවික සාරය.',
      ta: 'ஆர்கானிக் மூலிகை பொடிகள், காட்டுத் தேன் மற்றும் இயற்கை தயாரிப்புகள்.'
    },
    iconName: 'Sprout',
    defaultUnit: 'units',
    workflowType: 'ecommerce',
    pricingModel: 'Quality & Certification Driven',
    inventoryModel: 'Controlled Storage & Batch Serialization',
    shippingOrBookingWorkflow: 'Eco-Friendly Kraft Courier Box',
    attributes: [
      { key: 'certification', label: { en: 'Organic Certification', si: 'කාබනික සහතිකය', ta: 'சான்றிதழ்' }, type: 'select', options: ['USDA Organic Certified', 'EU Organic Certified', 'JAS Organic', '100% Forest Garden Wild'] },
      { key: 'origin', label: { en: 'Botanical Origin', si: 'ප්‍රභව කලාපය', ta: 'தோற்றம்' }, type: 'select', options: ['Dry Zone Forest Edge', 'Wet Zone Rain Forest Garden', 'Hill Country Organic Estate'] },
      { key: 'ingredients', label: { en: 'Purity & Ingredients', si: 'අමුද්‍රව්‍ය පාරිශුද්ධත්වය', ta: 'பொருட்கள்' }, type: 'text', placeholder: 'e.g. 100% Pure Raw Organic Moringa Oleifera' },
      { key: 'expiry', label: { en: 'Best Before / Shelf Life', si: 'කල්ඉකුත්වීම', ta: 'காலாவதி' }, type: 'text', placeholder: 'e.g. 24 Months in cool dark pantry' }
    ],
    heroBadge: {
      en: 'Certified Sustainable & Pure Botanical Superfoods',
      si: '100% රසායනික ද්‍රව්‍ය රහිත සහතික කළ කාබනික නිෂ්පාදන',
      ta: '100% இரசாயனமற்ற சான்றளிக்கப்பட்ட இயற்கை தயாரிப்புகள்'
    },
    heroSlogan: {
      en: 'Raw Forest Bee Honey, Pure Moringa Powder & Certified Superfoods',
      si: 'ශ්‍රී ලංකාවේ වනාන්තරවලින් ලබාගත් අමු මී පැණි සහ ඖෂධීය ශාකසාර',
      ta: 'காட்டுத்தேன், முருங்கை பொடி மற்றும் மூலிகை உணவுகள்'
    },
    heroSubtext: {
      en: 'Non-GMO, non-irradiated and chemical-free botanical solutions honoring traditional Ayurvedic pharmacology.',
      si: 'ආයුර්වේද වට්ටෝරු අනුව සැකසූ පිරිසිදු ස්වාභාවික සුවතා නිෂ්පාදන.',
      ta: 'ஆயுர்வேத முறைப்படி தயாரிக்கப்பட்ட தூய ஆரோக்கிய தயாரிப்புகள்.'
    },
    sampleCategories: [
      {
        id: 'cat-wild-honey',
        name: { en: 'Raw Forest Bee Honey', si: 'වනගත අමු මී පැණි', ta: 'தூய காட்டுத் தேன்' },
        description: { en: 'Unheated, unfiltered wild honey harvested from indigenous flora.', si: 'පෙරීමක් හෝ රත් කිරීමක් නොකළ පිරිසිදු මී පැණි.', ta: 'பதப்படுத்தப்படாத தூய காட்டு தேன்.' },
        image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-botanical-powders',
        name: { en: 'Botanical Superfood Powders', si: 'ඖෂධීය ශාකසාර කුඩු වර්ග', ta: 'மூலிகை பொடி வகைகள்' },
        description: { en: 'Cold shade-dried moringa, gotukola, and curry leaf super-powders.', si: 'පෝෂණය නොනැසී සෙවණේ වේළා කුඩු කළ මුරුංගා සහ ගොටුකොළ.', ta: 'நிழலில் உலர்த்தி அரைக்கப்பட்ட முருங்கை மற்றும் மூலிகைகள்.' },
        image: 'https://images.unsplash.com/photo-1622484211148-71622143053a?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Raw Indigenous Forest Bee Honey (375g Glass Jar)', si: 'ස්වාභාවික වනගත මී පැණි (ග්‍රෑම් 375)', ta: 'தூய காட்டு தேன் (375g கண்ணாடி பாட்டில்)' },
        description: { en: 'Multi-floral wild honey harvested from the virgin canopies of Wasgamuwa.', si: 'වන මලින් රොන් ගත් පිරිසිදු නොඉඳුල් මී පැණි.', ta: 'காட்டு மலர்களில் இருந்து சேகரிக்கப்பட்ட தூய தேன்.' },
        price: 2600,
        discountPrice: 2350,
        stock: 55,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80',
        attributes: 'Certification: 100% Raw Wild Harvest | Weight: 375g | Moisture: <18% | Bottle: Glass',
        badges: 'Raw & Unheated',
        weight: 0.55
      },
      {
        name: { en: 'Certified Organic Moringa Leaf Powder (200g)', si: 'කාබනික මුරුංගා කොළ කුඩු (ග්‍රෑම් 200)', ta: 'ஆர்கானிக் முருங்கை இலை பொடி (200g)' },
        description: { en: 'Packed with 90+ nutrients and 46 antioxidants. Shade-dried under 35°C to preserve vitamin C.', si: 'පෝෂ්‍ය පදාර්ථ සහ විටමින් බහුල පිරිසිදු මුරුංගා කොළ කුඩු.', ta: 'வைட்டமின்கள் மற்றும் ஊட்டச்சத்துக்கள் நிறைந்த முருங்கை பொடி.' },
        price: 1250,
        discountPrice: 1100,
        stock: 60,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1622484211148-71622143053a?auto=format&fit=crop&w=800&q=80',
        attributes: 'Cert: USDA Organic | Weight: 200g | 100% Pure Leaf | Packaging: Foil Zip Pouch',
        badges: 'Superfood',
        weight: 0.22
      }
    ],
    sampleCoupons: [
      { code: 'ORGANIC10', discountType: 'percentage', discountValue: 10, minOrderValue: 2000, description: '10% off organic & natural wellness' }
    ]
  },

  // 7. Bakery & Confectionery
  bakery_confectionery: {
    id: 'bakery_confectionery',
    group: 'FOOD & AGRICULTURE',
    groupName: { en: 'Food & Agriculture', si: 'ආහාර සහ කෘෂිකර්මාන්තය', ta: 'உணவு & விவசாயம்' },
    name: {
      en: 'Bakery & Confectionery',
      si: 'බේකරි සහ රසකැවිලි (Bakery & Confectionery)',
      ta: 'பேக்கரி மற்றும் இனிப்புகள்'
    },
    description: {
      en: 'Artisan sourdough breads, celebration gateaux, handmade chocolates, traditional festive sweets and pastries.',
      si: 'සවර්ඩෝ පාන්, කේක් වර්ග, චොකලට්, උත්සව රසකැවිලි සහ පේස්ට්‍රි වර්ග.',
      ta: 'கேக் வகைகள், பிரட், சாக்லேட் மற்றும் சுவையான இனிப்புகள்.'
    },
    iconName: 'Utensils',
    defaultUnit: 'items',
    workflowType: 'ecommerce',
    pricingModel: 'Unit & Custom Weight Pricing',
    inventoryModel: 'Daily Fresh Baking Batch & Pre-Orders',
    shippingOrBookingWorkflow: 'Same-Day Express Dispatch or Store Pickup',
    attributes: [
      { key: 'size', label: { en: 'Weight / Cake Size', si: 'ප්‍රමාණය / බර', ta: 'அளவு / எடை' }, type: 'select', options: ['500g (Small)', '1kg (Standard 8-inch)', '1.5kg (Celebration)', '2kg (Party Gateau)'] },
      { key: 'flavor', label: { en: 'Flavor & Filling', si: 'රසය', ta: 'சுவை' }, type: 'select', options: ['Dark Belgian Chocolate', 'Vanilla Ribbon Bean', 'Ceylon Spiced Coffee Gateau', 'Red Velvet Cream Cheese'] },
      { key: 'ingredients', label: { en: 'Key Dietary Ingredients', si: 'අමුද්‍රව්‍ය', ta: 'பொருட்கள்' }, type: 'text', placeholder: 'e.g. Grass-fed butter, Belgian chocolate, unbleached flour' },
      { key: 'customization', label: { en: 'Custom Message / Plaque', si: 'කේක් මත ලියන නම', ta: 'கேக்கில் எழுதும் பெயர்' }, type: 'text', placeholder: 'e.g. Happy 30th Birthday Nuwan!' },
      { key: 'preorder', label: { en: 'Baking Lead Time', si: 'පිළියෙල කිරීමේ කාලය', ta: 'தயாரிப்பு நேரம்' }, type: 'select', options: ['Same-Day Fresh Pick', '24 Hours Advance Notice', '48 Hours Bespoke Notice'] }
    ],
    heroBadge: {
      en: 'Fresh Oven-Baked Artisan Breads & Designer Gateaux',
      si: 'දිනපතා උණුසුම්ව පිළිස්සූ උසස් රසවත් කේක් සහ බේකරි නිෂ්පාදන',
      ta: 'அன்றாடம் சுடப்பட்ட புதிய கேக் மற்றும் பேக்கரி வகைகள்'
    },
    heroSlogan: {
      en: 'Handcrafted Celebration Cakes, Wild Sourdough & Belgian Chocolates',
      si: 'උත්සව අවස්ථාවන් සඳහා සුවිශේෂී කේක් සහ ප්‍රණීත බේකරි කෑම',
      ta: 'சுவையான பிறந்தநாள் கேக் மற்றும் சிறந்த இனிப்பு வகைகள்'
    },
    heroSubtext: {
      en: 'Crafted with premium European butter, unbleached flours, and pure cocoa. Freshly baked each morning for instant celebration.',
      si: 'උසස්ම තත්ත්වයේ බටර් සහ කොකෝවා භාවිතයෙන් දිනපතා පිළිස්සූ ප්‍රණීත ආහාර.',
      ta: 'சிறந்த வெண்ணெய் மற்றும் கோகோ கொண்டு தயாரிக்கப்பட்ட சுவையான உணவுகள்.'
    },
    sampleCategories: [
      {
        id: 'cat-celebration-cakes',
        name: { en: 'Celebration Cakes & Gateaux', si: 'උත්සව කේක් වර්ග', ta: 'பிறந்தநாள் கேக்குகள்' },
        description: { en: 'Layered fudge gateaux, ribbon cakes, and drip creations.', si: 'විශේෂ උත්සව සඳහා සකසන ලද චොකලට් සහ රිබන් කේක්.', ta: 'பிறந்தநாள் மற்றும் கொண்டாட்டங்களுக்கான கேக்குகள்.' },
        image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-artisan-breads',
        name: { en: 'Artisan Breads & Rolls', si: 'සුවිශේෂී පාන් සහ බනිස්', ta: 'பிரட் வகைகள்' },
        description: { en: 'Natural slow-fermented crusty sourdough and buttery brioche.', si: 'පැය 24ක් පැසවූ රසවත් සවර්ඩෝ පාන්.', ta: 'இயற்கையான முறையில் தயாரிக்கப்பட்ட மொறுமொறு பிரட் வகைகள்.' },
        image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Belgian Dark Chocolate Decadence Gateau (1kg)', si: 'බෙල්ජියන් ඩාර්ක් චොකලට් කේක් (කිලෝ 1)', ta: 'டார்க் சாக்லேட் கேக் (1kg)' },
        description: { en: 'Three layers of moist chocolate sponge filled with velvety 70% dark Belgian ganache and finished with cocoa glaze.', si: '70% ඩාර්ක් චොකලට් ක්‍රීම් සහ ගනාෂ් සහිත රසවත් කේක්.', ta: '70% பெல்ஜியன் சாக்லேட் கிரீம் கொண்டு செய்யப்பட்ட கேக்.' },
        price: 5200,
        discountPrice: 4800,
        stock: 25,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
        attributes: 'Size: 1kg (8-inch) | Flavor: 70% Belgian Dark Chocolate | Lead Time: 24h Advance | Eggless Option: Available',
        badges: 'Bestseller',
        weight: 1.1
      },
      {
        name: { en: 'Country Artisan Rustic Sourdough Loaf (750g)', si: 'සාම්ප්‍රදායික රස්ටික් සවර්ඩෝ පාන් (ග්‍රෑම් 750)', ta: 'பாரம்பரிய புளிப்பு பிரட் (750g)' },
        description: { en: 'Naturally leavened with our 8-year sourdough starter. Crispy blistered crust with soft, airy interior.', si: 'ස්වාභාවික ඊස්ට් භාවිතයෙන් සකසන ලද ක්‍රිස්පි කබොල සහිත සවර්ඩෝ පාන්.', ta: 'நீண்ட நேரம் நொதிக்கப்பட்டு சுடப்பட்ட சுவையான பிரட்.' },
        price: 850,
        discountPrice: 780,
        stock: 40,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
        attributes: 'Weight: 750g | Fermentation: 36 Hours | Ingredients: Flour, Water, Sea Salt | Vegan: Yes',
        badges: 'Fresh Baked Daily',
        weight: 0.75
      }
    ],
    sampleCoupons: [
      { code: 'CAKE10', discountType: 'percentage', discountValue: 10, minOrderValue: 3000, description: '10% off celebration cakes & artisanal breads' }
    ]
  },

  // 8. Apparel & Fashion
  apparel_fashion: {
    id: 'apparel_fashion',
    group: 'FASHION & ARTISAN',
    groupName: { en: 'Fashion & Artisan', si: 'විලාසිතා සහ අත්කම් භාණ්ඩ', ta: 'ஆடை மற்றும் கைவினை' },
    name: {
      en: 'Apparel & Fashion',
      si: 'ඇඟලුම් සහ විලාසිතා (Apparel & Fashion)',
      ta: 'ஆடை மற்றும் பேஷன்'
    },
    description: {
      en: 'Linen casual shirts, batik silk dresses, traditional handloom sarees, loungewear and designer garments.',
      si: 'ලිනන් ෂර්ට්, බැටික් සේද ගවුම්, අත්යන්ත්‍ර සාරි, ඇඳුම් පැළඳුම්.',
      ta: 'லினன் சட்டைகள், பட்டிக் ஆடைகள், பாரம்பரிய கைத்தறி புடவைகள்.'
    },
    iconName: 'Shirt',
    defaultUnit: 'pcs',
    workflowType: 'ecommerce',
    pricingModel: 'Matrix Variant Pricing',
    inventoryModel: 'Size / Color Variant Grid',
    shippingOrBookingWorkflow: 'Standard Parcel Courier with Easy Returns',
    attributes: [
      { key: 'size', label: { en: 'Garment Size', si: 'ප්‍රමාණය', ta: 'அளவு' }, type: 'select', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'] },
      { key: 'color', label: { en: 'Colorway', si: 'වර්ණය', ta: 'நிறம்' }, type: 'select', options: ['Natural Sand', 'Indigo Navy', 'Olive Green', 'Jet Black', 'Crimson Red', 'Pure White'] },
      { key: 'fabric', label: { en: 'Fabric Material', si: 'රෙදි වර්ගය', ta: 'துணி வகை' }, type: 'select', options: ['100% Pure French Linen', 'Pure Raw Silk', 'Organic Combed Cotton', 'Traditional Handloom Cotton'] },
      { key: 'measurements', label: { en: 'Fit / Silhouette', si: 'මෝස්තරය', ta: 'வடிவமைப்பு' }, type: 'select', options: ['Relaxed Fit', 'Tailored Slim Fit', 'Oversized Streetwear', 'Traditional Draped'] }
    ],
    heroBadge: {
      en: 'Island Breezy Linens & Sustainable Artisan Silhouettes',
      si: 'ප්‍රමුඛ පෙළේ ලිනන් සහ සුවපහසු අලංකාර විලාසිතා',
      ta: 'உயர்தர லினன் மற்றும் அழகிய ஆடை வடிவமைப்புகள்'
    },
    heroSlogan: {
      en: 'Breathable Pure Linen Shirts, Batik Silk Dresses & Handloom Couture',
      si: 'සැහැල්ලු ලිනන් කමිස, බැටික් සාරි සහ අත්කම් ඇඳුම් පැළඳුම්',
      ta: 'சுவாசத்திற்கு ஏற்ற லினன் ஆடைகள் மற்றும் கைத்தறி உடைகள்'
    },
    heroSubtext: {
      en: 'Tailored for tropical elegance. Ethically woven by Sri Lankan seamstresses using natural dyes and pre-shrunk organic fibers.',
      si: 'ලාංකික නිර්මාණකරුවන් විසින් මැසූ සුවපහසු උසස් විලාසිතා.',
      ta: 'இலங்கையின் பாரம்பரிய வடிவமைப்பாளர்களால் தைக்கப்பட்ட அழகிய உடைகள்.'
    },
    sampleCategories: [
      {
        id: 'cat-mens-linen',
        name: { en: 'Men\\'s Linen Collection', si: 'පිරිමි ලිනන් එකතුව', ta: 'ஆண்கள் லினன் ஆடைகள்' },
        description: { en: 'Relaxed Mandarin collars, Cuban short sleeves, and tailored linen trousers.', si: 'පිරිමි සුවපහසු ලිනන් කමිස සහ කලිසම්.', ta: 'ஆண்களுக்கான வசதியான லினன் சட்டைகள்.' },
        image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-womens-batik',
        name: { en: 'Women\\'s Batik & Silk Dresses', si: 'කාන්තා බැටික් සහ සිල්ක් ගවුම්', ta: 'பெண்கள் பட்டிக் மற்றும் பட்டு ஆடைகள்' },
        description: { en: 'Hand-waxed artisan batik wrap dresses and pure raw silk sarees.', si: 'අතින් ඉටි ගසා සායම් කළ අලංකාර බැටික් ඇඳුම්.', ta: 'கையால் வரையப்பட்ட அழகான பட்டிக் ஆடைகள்.' },
        image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Pure French Linen Relaxed Cuban Collar Shirt', si: 'ප්‍රංශ ලිනන් කියුබන් කොලර් කමිසය', ta: 'தூய லினன் கியூபன் காலர் சட்டை' },
        description: { en: 'Lightweight, pre-washed 100% natural linen with mother-of-pearl buttons. Ideal for tropical days.', si: 'ඉතා සැහැල්ලු සුවපහසු 100% ස්වාභාවික ලිනන් කමිසය.', ta: 'வெப்பமண்டல காலநிலைக்கு ஏற்ற 100% தூய லினன் சட்டை.' },
        price: 5400,
        discountPrice: 4800,
        stock: 50,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
        attributes: 'Fabric: 100% French Linen | Fit: Relaxed Cuban | Buttons: Mother of Pearl | Wash: Cold Gentle',
        badges: 'Island Favorite',
        weight: 0.25,
        variants: [
          { sku: 'AP-LIN-M-SND', name: 'Size M - Natural Sand', price: 4800, stock: 20 },
          { sku: 'AP-LIN-L-SND', name: 'Size L - Natural Sand', price: 4800, stock: 20 },
          { sku: 'AP-LIN-XL-NVY', name: 'Size XL - Navy', price: 4800, stock: 10 }
        ]
      },
      {
        name: { en: 'Hand-Waxed Silk Batik Maxi Wrap Dress', si: 'අතින් කළ සිල්ක් බැටික් මැක්සි ගවුම', ta: 'கையால் செய்யப்பட்ட பட்டிக் பட்டு ஆடை' },
        description: { en: 'Individually dyed by heritage batik artisans using ancient wax resist methods on flowing silk.', si: 'පාරම්පරික බැටික් ශිල්පීන් විසින් නිමවූ අලංකාර සිල්ක් ගවුම.', ta: 'பாரம்பரிய முறையில் வர்ணம் தீட்டப்பட்ட அழகான பட்டு ஆடை.' },
        price: 9800,
        discountPrice: 8900,
        stock: 25,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
        attributes: 'Fabric: Pure Raw Silk | Technique: Hand-waxed Batik | Silhouette: Wrap with Sash | Size: Free Size Adjustable',
        badges: 'Artisan Crafted',
        weight: 0.35
      }
    ],
    sampleCoupons: [
      { code: 'FASHION20', discountType: 'percentage', discountValue: 20, minOrderValue: 5000, description: '20% off island fashion & apparel' }
    ]
  },

  // 9. Footwear & Leather Goods
  footwear_leather: {
    id: 'footwear_leather',
    group: 'FASHION & ARTISAN',
    groupName: { en: 'Fashion & Artisan', si: 'විලාසිතා සහ අත්කම් භාණ්ඩ', ta: 'ஆடை மற்றும் கைவினை' },
    name: {
      en: 'Footwear & Leather Goods',
      si: 'පාවහන් සහ සම් භාණ්ඩ (Footwear & Leather)',
      ta: 'காலணிகள் மற்றும் தோல் பொருட்கள்'
    },
    description: {
      en: 'Handcrafted leather shoes, boots, wallets, travel bags, belts and artisanal saddlery accessories.',
      si: 'අතින් නිමවූ සම් සපත්තු, බෑග්, පසුම්බි, පටි සහ පාවහන්.',
      ta: 'தோல் காலணிகள், பைகள், கைப்பைகள் மற்றும் பெல்ட்கள்.'
    },
    iconName: 'Shirt',
    defaultUnit: 'pairs',
    workflowType: 'ecommerce',
    pricingModel: 'Fixed Unit & Material Tiered',
    inventoryModel: 'Size / Color Shoe Matrix',
    shippingOrBookingWorkflow: 'Boxed Courier with Size Exchange Guarantee',
    attributes: [
      { key: 'size', label: { en: 'Footwear / Bag Size', si: 'පාවහන් ප්‍රමාණය', ta: 'அளவு' }, type: 'select', options: ['EU 40 / UK 6.5', 'EU 41 / UK 7.5', 'EU 42 / UK 8.5', 'EU 43 / UK 9.5', 'EU 44 / UK 10.5', 'One Size'] },
      { key: 'color', label: { en: 'Leather Shade', si: 'සම් වර්ණය', ta: 'நிறம்' }, type: 'select', options: ['Tan Brown', 'Espresso Dark Brown', 'Jet Black', 'Oxblood Burgundy', 'Cognac'] },
      { key: 'material', label: { en: 'Leather Grade', si: 'සම් වර්ගය', ta: 'தோல் தரம்' }, type: 'select', options: ['Full-Grain Cowhide', 'Vegetable-Tanned Buffalo Hide', 'Suede Nappa Leather'] }
    ],
    heroBadge: {
      en: 'Master Handcrafted Genuine Full-Grain Leather Essentials',
      si: 'නියම සම් භාවිතයෙන් නිපදවූ උසස් පාවහන් සහ බෑග්',
      ta: 'உண்மையான தோலினால் செய்யப்பட்ட காலணிகள் மற்றும் பைகள்'
    },
    heroSlogan: {
      en: 'Artisan Bench-Crafted Shoes, Leather Duffles & Timeless Wallets',
      si: 'කල්පවතින සම් සපත්තු, සංචාරක බෑග් සහ පසුම්බි',
      ta: 'நீண்ட காலம் உழைக்கும் தோல் காலணிகள் மற்றும் பயண பைகள்'
    },
    heroSubtext: {
      en: 'Built with vegetable-tanned full grain hides that develop a rich, distinctive patina with every passing journey.',
      si: 'ස්වාභාවික සම්වලින් සාදන ලද ගුණාත්මක නිෂ්පාදන.',
      ta: 'உயர்தர தோலினால் கைவினைஞர்களால் உருவாக்கப்பட்ட பொருட்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-mens-shoes',
        name: { en: 'Handcrafted Dress & Casual Shoes', si: 'සම් සපත්තු වර්ග', ta: 'தோல் காலணிகள்' },
        description: { en: 'Goodyear welted Oxfords, slip-on penny loafers, and chukka boots.', si: 'ප්‍රමිතියෙන් උසස් පිරිමි සම් සපත්තු.', ta: 'ஆண்களுக்கான ஸ்டைலான தோல் காலணிகள்.' },
        image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-leather-bags',
        name: { en: 'Leather Bags & Weekend Duffles', si: 'සම් බෑග් සහ සංචාරක බෑග්', ta: 'தோல் பைகள் மற்றும் பயண பைகள்' },
        description: { en: 'Rugged weekend duffles, briefcases, and minimalist cardholders.', si: 'ගමන් බිමන් සඳහා ශක්තිමත් සම් බෑග්.', ta: 'பயணத்திற்கு ஏற்ற வலுவான தோல் பைகள்.' },
        image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Hand-Burnished Full Grain Leather Oxford Shoes', si: 'අතින් ඔප දැමූ සම් ඔක්ස්ෆර්ඩ් සපත්තු', ta: 'ஆக்ஸ்போர்டு தோல் காலணிகள்' },
        description: { en: 'Classic cap-toe Oxfords crafted from Italian calfskin with stitched leather sole and memory foam insole.', si: 'ඉතාලි සම්වලින් නිමවා අතින් මැසූ අලංකාර සපත්තු යුගලය.', ta: 'உயர்தர தோலால் செய்யப்பட்ட கிளாசிக் ஆக்ஸ்போர்டு காலணிகள்.' },
        price: 16500,
        discountPrice: 14500,
        stock: 30,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80',
        attributes: 'Leather: Full-Grain Calfskin | Sole: Hand-stitched Leather | Color: Cognac Tan | Construction: Blake Stitched',
        badges: 'Master Craftsman',
        weight: 1.1,
        variants: [
          { sku: 'FW-OX-41', name: 'Size 41 - Cognac', price: 14500, stock: 10 },
          { sku: 'FW-OX-42', name: 'Size 42 - Cognac', price: 14500, stock: 12 },
          { sku: 'FW-OX-43', name: 'Size 43 - Cognac', price: 14500, stock: 8 }
        ]
      },
      {
        name: { en: 'Vegetable-Tanned Heritage Leather Weekender Duffle', si: 'සම් සංචාරක ඩෆල් බෑගය', ta: 'லெதர் பயண டஃபிள் பேக்' },
        description: { en: 'Spacious 45L travel duffle equipped with YKK antique brass zippers, reinforced handles, and shoe compartment.', si: 'දින කිහිපයක ගමනක් සඳහා අවශ්‍ය සියලු දේ රැගෙන යා හැකි ශක්තිමත් බෑගය.', ta: 'பயணங்களுக்கு ஏற்ற 45L கொள்ளளவு கொண்ட தோல் பை.' },
        price: 22000,
        discountPrice: 19500,
        stock: 20,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
        attributes: 'Capacity: 45 Liters | Leather: 2.2mm Veg-Tanned Cowhide | Hardware: Solid Brass | Warranty: 5 Years',
        badges: 'Lifetime Durability',
        weight: 1.8
      }
    ],
    sampleCoupons: [
      { code: 'LEATHER10', discountType: 'percentage', discountValue: 10, minOrderValue: 10000, description: '10% off genuine leather goods' }
    ]
  },

  // 10. Jewellery & Accessories
  jewellery_accessories: {
    id: 'jewellery_accessories',
    group: 'FASHION & ARTISAN',
    groupName: { en: 'Fashion & Artisan', si: 'විලාසිතා සහ අත්කම් භාණ්ඩ', ta: 'ஆடை மற்றும் கைவினை' },
    name: {
      en: 'Jewellery & Accessories',
      si: 'ස්වර්ණාභරණ සහ උපාංග (Jewellery & Accessories)',
      ta: 'நகைகள் மற்றும் பாகங்கள்'
    },
    description: {
      en: 'Ceylon blue sapphires, hand-carved gold filigree, sterling silver, moonstone gems and luxury timepieces.',
      si: 'ලංකා නිල් මැණික්, රත්තරන්, රිදී, සඳකැන් මැණික් ආභරණ සහ අත්ඔරලෝසු.',
      ta: 'நீல மாணிக்கம், தங்கம், வெள்ளி மற்றும் அழகிய கைவினை நகைகள்.'
    },
    iconName: 'Palette',
    defaultUnit: 'pieces',
    workflowType: 'ecommerce',
    pricingModel: 'Gem Weight & Carat Based',
    inventoryModel: 'Serialized Certified Gemstone Registry',
    shippingOrBookingWorkflow: 'Insured Armored Courier with Vault Signature',
    attributes: [
      { key: 'material', label: { en: 'Precious Metal', si: 'ලෝහ වර්ගය', ta: 'உலோகம்' }, type: 'select', options: ['18K Solid Yellow Gold', '18K White Gold', '925 Sterling Silver', 'Platinum 950'] },
      { key: 'gemstone', label: { en: 'Primary Gemstone', si: 'ප්‍රධාන මැණික', ta: 'இரத்தினக்கல்' }, type: 'select', options: ['Royal Blue Ceylon Sapphire', 'Padparadscha Sapphire', 'Yellow Sapphire', 'Rainbow Moonstone', 'Ruby'] },
      { key: 'weight', label: { en: 'Metal / Carat Weight', si: 'කැරට් / බර', ta: 'எடை / கேரட்' }, type: 'text', placeholder: 'e.g. 1.85 Carats (Gem) / 4.2g Gold' },
      { key: 'customization', label: { en: 'Engraving & Sizing', si: 'නම කොටා ගැනීම', ta: 'பெயர் பொறித்தல்' }, type: 'text', placeholder: 'Ring Size (US 5-11), Inner Band Engraving' }
    ],
    heroBadge: {
      en: 'Ratnapura Gem Capital Certified Natural Sapphires',
      si: 'රත්නපුරෙන් හමුවූ සහතික කළ ස්වාභාවික නිල් මැණික්',
      ta: 'இரத்தினபுரியின் சான்றளிக்கப்பட்ட இயற்கை மாணிக்க கற்கள்'
    },
    heroSlogan: {
      en: 'Natural Ceylon Royal Blue Sapphires & Hand-Chiseled 18K Gold Jewellery',
      si: 'අගනා ලංකා නිල් මැණික් සහ අතින් නිමවූ රන් ආභරණ',
      ta: 'அழகிய இலங்கை நீல மாணிக்கம் மற்றும் தங்க நகைகள்'
    },
    heroSubtext: {
      en: 'Ethically mined in the legendary gem gravels of Ratnapura. Accompanied by authoritative gemological laboratory testing certificates.',
      si: 'රසායනාගාර පරීක්ෂණ සහතික සහිත ස්වාභාවික අනර්ඝ මැණික් ආභරණ.',
      ta: 'ஆராய்ச்சி சான்றிதழ்களுடன் கூடிய தூய இரத்தினக்கல் நகைகள்.'
    },
    sampleCategories: [
      {
        id: 'cat-sapphires',
        name: { en: 'Ceylon Sapphires & Rings', si: 'නිල් මැණික් සහ මුදු', ta: 'நீல மாணிக்க மோதிரங்கள்' },
        description: { en: 'Unheated natural blue, pink, and yellow sapphire solitaire rings.', si: 'ස්වාභාවික නිල් සහ රෝස මැණික් ඔබ්බවන ලද මුදු.', ta: 'இயற்கை நீல மற்றும் இளஞ்சிவப்பு மாணிக்க மோதிரங்கள்.' },
        image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-silver-pendants',
        name: { en: 'Sterling Silver & Moonstone', si: 'රිදී සහ සඳකැන් ආභරණ', ta: 'வெள்ளி மற்றும் நிலவுக்கல் நகைகள்' },
        description: { en: 'Meetiyagoda blue sheen moonstones set in 925 sterling silver.', si: 'මීටියාගොඩ සඳකැන් මැණික් ඔබ්බවූ රිදී මාල සහ වළලු.', ta: 'மீட்டியாகொட நிலவுக்கல் பதிக்கப்பட்ட வெள்ளி நகைகள்.' },
        image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Royal Blue Ceylon Sapphire Pendant in 18K White Gold', si: '18K සුදු රත්තරන් නිල් මැණික් පෙන්ඩනය', ta: '18K வெள்ளை தங்க நீல மாணிக்க பதக்கம்' },
        description: { en: 'Features a certified 1.80ct oval-cut natural Ceylon sapphire framed by a halo of brilliant round diamonds.', si: 'කැරට් 1.80ක ස්වාභාවික නිල් මැණිකක් සහ දියමන්ති අඩංගු අලංකාර පෙන්ඩනය.', ta: '1.80 கேரட் நீல மாணிக்கம் மற்றும் வைரங்கள் பதிக்கப்பட்ட பதக்கம்.' },
        price: 165000,
        discountPrice: 148000,
        stock: 5,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80',
        attributes: 'Gem: 1.80ct Natural Sapphire (Ceylon) | Metal: 18K White Gold (3.2g) | Certificate: GIC Laboratory | Clarity: Eye Clean',
        badges: 'Certified Gem',
        weight: 0.05
      },
      {
        name: { en: 'Handcrafted 925 Sterling Silver Moonstone Cuff', si: 'රිදී සඳකැන් මැණික් වළල්ල', ta: 'வெள்ளி நிலவுக்கல் வளையல்' },
        description: { en: 'Hand-hammered open cuff bangle featuring two cabochon blue-sheen Ceylon moonstones.', si: 'නිල් පැහැයෙන් බබළන සඳකැන් මැණික් ඔබ්බවා අතින් කළ රිදී වළල්ල.', ta: 'நீல நிறத்தில் ஒளிரும் நிலவுக்கல் பதிக்கப்பட்ட கைவினை வளையல்.' },
        price: 18500,
        discountPrice: 16500,
        stock: 15,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80',
        attributes: 'Material: 925 Solid Sterling Silver | Gem: Natural Ceylon Moonstone | Diameter: 62mm Adjustable | Finish: High Polish',
        badges: 'Handmade Artisan',
        weight: 0.08
      }
    ],
    sampleCoupons: [
      { code: 'LUXURY5', discountType: 'percentage', discountValue: 5, minOrderValue: 50000, description: '5% off certified luxury fine jewellery' }
    ]
  },

  // 11. Handicrafts & Artisan Products
  handicrafts_artisan: {
    id: 'handicrafts_artisan',
    group: 'FASHION & ARTISAN',
    groupName: { en: 'Fashion & Artisan', si: 'විලාසිතා සහ අත්කම් භාණ්ඩ', ta: 'ஆடை மற்றும் கைவினை' },
    name: {
      en: 'Handicrafts & Artisan Products',
      si: 'අත්කම් සහ නිර්මාණශීලී නිෂ්පාදන (Handicrafts & Artisan)',
      ta: 'கைவினைப்பொருட்கள் & பாரம்பரிய கலைகள்'
    },
    description: {
      en: 'Handloom tapestries, solid teak carvings, brass oil lamps, lacquerware and traditional cultural masks.',
      si: 'අත්යන්ත්‍ර රෙදිපිළි, ලී කැටයම්, පිත්තල පහන්, ලාක්ෂා සහ වෙස්මුහුණු.',
      ta: 'கைத்தறி துணிகள், மரச் சிற்பங்கள், பித்தளை விளக்குகள் மற்றும் முகமூடிகள்.'
    },
    iconName: 'Palette',
    defaultUnit: 'pieces',
    workflowType: 'ecommerce',
    pricingModel: 'Artisan Craftsmanship Pricing',
    inventoryModel: 'Limited One-of-a-Kind Edition Tracking',
    shippingOrBookingWorkflow: 'Reinforced Fragile Packaging Logistics',
    attributes: [
      { key: 'material', label: { en: 'Craft Material', si: 'අමුද්‍රව්‍ය', ta: 'பொருள்' }, type: 'select', options: ['Solid Teak / Mahogany Wood', 'Hand-Cast Heavy Brass', '100% Handloom Cotton', 'Traditional Kaduru Wood'] },
      { key: 'dimensions', label: { en: 'Dimensions / Height', si: 'ප්‍රමාණය / උස', ta: 'அளவு / உயரம்' }, type: 'text', placeholder: 'e.g. 14 x 8 x 6 inches, Height: 24 in' },
      { key: 'artisan', label: { en: 'Artisan Region / Village', si: 'ශිල්පී ගම්මානය', ta: 'கைவினை கிராமம்' }, type: 'select', options: ['Ambalangoda (Masks)', 'Kandy (Brass & Lacquer)', 'Moratuwa (Carving)', 'Dumbara (Handloom)'] },
      { key: 'production', label: { en: 'Crafting Duration', si: 'නිමවීමට ගතවූ කාලය', ta: 'தயாரிப்பு நேரம்' }, type: 'text', placeholder: 'e.g. 14 Days Hand-Carved' }
    ],
    heroBadge: {
      en: 'Living Cultural Heritage & Master Artisan Guilds',
      si: 'පාරම්පරික ලාංකේය කලා ශිල්පීන්ගේ විශිෂ්ට නිර්මාණ',
      ta: 'இலங்கையின் பாரம்பரிய கைவினைஞர்களின் கலைப்படைப்புகள்'
    },
    heroSlogan: {
      en: 'Hand-Carved Teak Sculptures, Cast Brass Lamps & Authentic Cultural Masks',
      si: 'ලී කැටයම්, පිත්තල පහන් සහ සාම්ප්‍රදායික වෙස්මුහුණු',
      ta: 'மரச் சிற்பங்கள், பித்தளை விளக்குகள் மற்றும் பாரம்பரிய முகமூடிகள்'
    },
    heroSubtext: {
      en: 'Direct patronage for master generational craftsmen preserving ancient Dumbara weaving, brass casting, and Ambalangoda woodcraft traditions.',
      si: 'දේශීය අත්කම් ශිල්පීන් සුරකින උසස් තත්ත්වයේ නිර්මාණ.',
      ta: 'பாரம்பரிய கைவினைஞர்களின் கலைத்திறனை வெளிப்படுத்தும் தயாரிப்புகள்.'
    },
    sampleCategories: [
      {
        id: 'cat-brass-carvings',
        name: { en: 'Brass Lamps & Wood Carvings', si: 'පිත්තල පහන් සහ ලී කැටයම්', ta: 'பித்தளை விளக்குகள் மற்றும் மரச் சிற்பங்கள்' },
        description: { en: 'Kandyan solid cast brass oil lamps and seasoned teak statues.', si: 'මහනුවර පිත්තල පහන් සහ තේක්ක ලීයෙන් කළ පිළිම.', ta: 'கண்டி பாரம்பரிய பித்தளை விளக்குகள் மற்றும் தேக்கு மரச் சிற்பங்கள்.' },
        image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-cultural-masks',
        name: { en: 'Traditional Masks & Wall Hangings', si: 'වෙස්මුහුණු සහ බිතු සැරසිලි', ta: 'பாரம்பரிய முகமூடிகள்' },
        description: { en: 'Vibrant Ambalangoda Raksha masks carved from soft Kaduru wood.', si: 'අම්බලන්ගොඩ පාරම්පරික රාක්ෂ සහ ගුරුළු වෙස්මුහුණු.', ta: 'அம்பலாங்கொடை பாரம்பரிய மர முகமூடிகள்.' },
        image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Hand-Engraved Heavy Solid Brass Oil Lamp (24-inch)', si: 'කැටයම් කළ පිත්තල පහන (අඟල් 24)', ta: 'கையால் செதுக்கப்பட்ட பித்தளை விளக்கு (24 அங்குலம்)' },
        description: { en: 'Majestic Kandyan cast brass peacock oil lamp with hand-chiseled lotus floral engravings. Five wicks.', si: 'ප්‍රධාන උත්සව සඳහා යොදාගන්නා පස්තිරිඟු සහිත අලංකාර පිත්තල පහන.', ta: 'விழாக்களுக்கு ஏற்ற மயிலின் உருவம் பொறிக்கப்பட்ட பித்தளை விளக்கு.' },
        price: 19500,
        discountPrice: 17500,
        stock: 12,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80',
        attributes: 'Material: Heavy Cast Brass | Height: 24 inches | Weight: 4.8kg | Region: Kandy Guild | Style: Traditional Peacock',
        badges: 'Heirloom Brass',
        weight: 5.2
      },
      {
        name: { en: 'Authentic Hand-Carved Ambalangoda Fire Raksha Mask', si: 'අම්බලන්ගොඩ ගිනි රාක්ෂ වෙස්මුහුණ', ta: 'அம்பலாங்கொடை பாரம்பரிய தீ முகமூடி' },
        description: { en: 'Symbolizes protection and wards off negative energies. Carved from native Kaduru wood and painted in natural mineral pigments.', si: 'නපුරෙන් ආරක්ෂා කරන සාම්ප්‍රදායික ගිනි රාක්ෂ වෙස්මුහුණ.', ta: 'பாதுகாப்பின் அடையாளமாக கருதப்படும் பாரம்பரிய மர முகமூடி.' },
        price: 8500,
        discountPrice: 7800,
        stock: 18,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
        attributes: 'Material: Kaduru Timber | Height: 14 inches | Finish: Natural Pigment Enamel | Artisan: Ambalangoda Masters',
        badges: 'Cultural Artifact',
        weight: 0.95
      }
    ],
    sampleCoupons: [
      { code: 'HERITAGE10', discountType: 'percentage', discountValue: 10, minOrderValue: 5000, description: '10% off traditional Sri Lankan handicrafts' }
    ]
  }
};
`;

fs.writeFileSync('src/data/industry-profiles/profiles1.ts', profiles1Data);
console.log('profiles1.ts generated successfully!');
