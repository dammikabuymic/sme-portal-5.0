const fs = require('fs');

const profiles3Data = `import { IndustryProfile, IndustryType } from './types';

export const profiles3: Partial<Record<IndustryType, IndustryProfile>> = {
  // 21. Printing & Promotional Products
  printing_promotional: {
    id: 'printing_promotional',
    group: 'CUSTOM & COMMERCIAL PRODUCTION',
    groupName: { en: 'Custom & Commercial Production', si: 'අභිරුචි සහ වාණිජ නිෂ්පාදන', ta: 'தனிப்பயன் & வணிக உற்பத்தி' },
    name: {
      en: 'Printing & Promotional Products',
      si: 'මුද්‍රණ සහ ප්‍රවර්ධන නිෂ්පාදන (Printing & Promo)',
      ta: 'அச்சிடுதல் மற்றும் விளம்பர பொருட்கள்'
    },
    description: {
      en: 'Business cards, custom branded packaging, outdoor vinyl banners, corporate gift merchandise and flyers.',
      si: 'ව්‍යාපාරික කාඩ්පත්, මුද්‍රිත ඇසුරුම්, බැනර්, ආයතනික තෑගි ද්‍රව්‍ය.',
      ta: 'விசிட்டிங் கார்டுகள், பேக்கிங் பைகள், விளம்பர பதாகைகள் மற்றும் பொருட்கள்.'
    },
    iconName: 'Printer',
    defaultUnit: 'orders',
    workflowType: 'quote',
    pricingModel: 'Volume Quantity Break Pricing',
    inventoryModel: 'Print-on-Demand & Custom Prepress Queue',
    shippingOrBookingWorkflow: 'Direct Doorstep Proof Approval & Fast Dispatch',
    attributes: [
      { key: 'size', label: { en: 'Print Dimensions', si: 'මුද්‍රණ ප්‍රමාණය', ta: 'அளவு' }, type: 'text', placeholder: 'e.g. Standard 3.5x2 in, 8x4 ft Banner, A4' },
      { key: 'material', label: { en: 'Paper / Substrate Material', si: 'කඩදාසි / ද්‍රව්‍ය', ta: 'காகிதம் / பொருள்' }, type: 'select', options: ['400 GSM Velvet Card', '510 GSM Outdoor Mesh Vinyl', 'Unbleached 180 GSM Kraft', '3mm Rigid Foam Board'] },
      { key: 'quantity', label: { en: 'Order Print Run', si: 'මුද්‍රණ ප්‍රමාණය', ta: 'எண்ணிக்கை' }, type: 'select', options: ['100 Units', '250 Units', '500 Units', '1,000 Units', '5,000 Bulk Units'] },
      { key: 'artwork', label: { en: 'Artwork File Submission', si: 'කලා කෘති ගොනුව', ta: 'வடிவமைப்பு கோப்பு' }, type: 'select', options: ['Upload Print-Ready PDF / AI', 'Hire In-House Graphic Designer', 'Repeat Previous Order Archive'] },
      { key: 'production', label: { en: 'Production Turnaround', si: 'නිමවීමේ කාලය', ta: 'தயாரிப்பு நேரம்' }, type: 'select', options: ['24-Hour Rush Turnaround', '3-5 Working Days Standard', '7 Days Precision Embellishment'] }
    ],
    heroBadge: {
      en: 'High-Definition Offset & Digital Commercial Pressworks',
      si: 'අධි තාක්ෂණික වාණිජ මුද්‍රණ සහ සන්නාමකරණ විසඳුම්',
      ta: 'உயர்தர டிஜிட்டல் மற்றும் ஆஃப்செட் அச்சிடும் சேவை'
    },
    heroSlogan: {
      en: 'Velvet Soft-Touch Business Cards, Custom Retail Packaging & Outdoor Banners',
      si: 'ඔබගේ ව්‍යාපාරයට අවශ්‍ය ප්‍රවර්ධන බැනර්, කාඩ්පත් සහ මුද්‍රිත ඇසුරුම්',
      ta: 'விசிட்டிங் கார்டுகள், பிராண்டட் பைகள் மற்றும் விளம்பர பதாகைகள்'
    },
    heroSubtext: {
      en: 'Equipped with 6-color Heidelberg offset and Ricoh digital presses with spot UV, metallic hot foil, and precision die-cutting.',
      si: 'නවීනතම මුද්‍රණ යන්ත්‍ර මඟින් ආකර්ෂණීය නිමාවක් සහතික කරයි.',
      ta: 'நவீன இயந்திரங்கள் மூலம் துல்லியமான முறையில் அச்சிடப்படுகிறது.'
    },
    sampleCategories: [
      {
        id: 'cat-corporate-stationery',
        name: { en: 'Business Cards & Stationery', si: 'ව්‍යාපාරික කාඩ්පත් සහ ලිපි ද්‍රව්‍ය', ta: 'விசிட்டிங் கார்டுகள்' },
        description: { en: 'Embossed foil business cards, letterheads, and corporate folders.', si: 'රන්වන් අකුරු සහිත ව්‍යාපාරික කාඩ්පත් සහ ලිපිගොනු.', ta: 'தங்க எழுத்துக்கள் பொறிக்கப்பட்ட பிரீமியம் விசிட்டிங் கார்டுகள்.' },
        image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-banners-signage',
        name: { en: 'Outdoor Banners & Displays', si: 'බැනර් සහ ප්‍රදර්ශන පුවරු', ta: 'விளம்பர பதாகைகள்' },
        description: { en: 'UV-resistant vinyl mesh banners, pull-up rollups, and signage.', si: 'අව්වට සහ වැස්සට ඔරොත්තු දෙන බැනර් සහ ස්ටෑන්ඩ්.', ta: 'மழை வெயிலுக்கு உழைக்கும் விளம்பர போர்டுகள்.' },
        image: 'https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Velvet Soft-Touch Gold Foil Business Cards (500 Cards)', si: 'වෙල්වට් නිමාව සහිත රන්වන් අකුරු කාඩ්පත් 500', ta: 'வெல்வெட் கோல்ட் பாயில் விசிட்டிங் கார்டுகள் (500)' },
        description: { en: 'Printed on heavy 400 GSM art board with anti-scratch velvet lamination and radiant metallic gold foil.', si: 'ඉහළම තත්ත්වයේ 400 GSM බෝඩ් මත මුද්‍රණය කළ අලංකාර කාඩ්පත්.', ta: '400 GSM தடிமனான காகிதத்தில் தங்க எழுத்துக்கள் பதிக்கப்பட்ட கார்டுகள்.' },
        price: 6800,
        discountPrice: 5900,
        stock: 50,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
        attributes: 'Material: 400 GSM Art Card | Finish: Velvet Matte + Metallic Gold Foil | Qty: 500 Cards | Dimensions: 3.5 x 2 in',
        badges: 'Corporate Choice',
        weight: 1.2
      },
      {
        name: { en: 'High-Durability Outdoor Vinyl Mesh Banner (8ft x 4ft)', si: 'එළිමහන් ප්‍රවර්ධන බැනරය (අඩි 8x4)', ta: 'வெளிப்புற விளம்பர பேனர் (8x4 அடி)' },
        description: { en: 'Printed with UV-resistant Japanese eco-solvent inks on reinforced vinyl equipped with brass eyelets.', si: 'පැහැය නොමැකෙන ජපන් තීන්ත මඟින් මුද්‍රණය කළ ශක්තිමත් බැනරය.', ta: 'நீண்ட காலம் மங்காமல் இருக்கும் உயர்தர பிளெக்ஸ் பேனர்.' },
        price: 5200,
        discountPrice: 4600,
        stock: 40,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=800&q=80',
        attributes: 'Size: 8ft x 4ft | Material: 510 GSM Vinyl | Finish: Welded Edges + Brass Eyelets Every 2ft',
        badges: 'Weatherproof',
        weight: 1.9
      }
    ],
    sampleCoupons: [
      { code: 'PRINT10', discountType: 'percentage', discountValue: 10, minOrderValue: 5000, description: '10% off custom commercial printing' }
    ]
  },

  // 22. Flowers & Gifts
  flowers_gifts: {
    id: 'flowers_gifts',
    group: 'RETAIL & OCCASION',
    groupName: { en: 'Retail & Occasion', si: 'සිල්ලර සහ උත්සව අවස්ථා', ta: 'சில்லறை & விசேட நிகழ்வுகள்' },
    name: {
      en: 'Flowers & Gifts',
      si: 'මල් සහ තෑගි භාණ්ඩ (Flowers & Gifts)',
      ta: 'மலர்கள் மற்றும் பரிசுப் பொருட்கள்'
    },
    description: {
      en: 'Fresh rose bouquets, gourmet gift hampers, personalized celebration keepsakes and preserved floral domes.',
      si: 'නැවුම් මල් කළඹ, රසකැවිලි තෑගි කූඩ, පුද්ගලීකරණය කළ තෑගි.',
      ta: 'ரோஜா மலர் கொத்துக்கள், பரிசு கூடைகள், தனிப்பயன் பரிசுகள்.'
    },
    iconName: 'HeartHandshake',
    defaultUnit: 'arrangements',
    workflowType: 'ecommerce',
    pricingModel: 'Fixed Package & Addon Customization',
    inventoryModel: 'Daily Fresh Floral Stock & Delivery Scheduling',
    shippingOrBookingWorkflow: 'Same-Day Hand Delivery with Greeting Card',
    attributes: [
      { key: 'occasion', label: { en: 'Celebration Occasion', si: 'උත්සව අවස්ථාව', ta: 'நிகழ்வு' }, type: 'select', options: ['Birthday Celebration', 'Anniversary Romance', 'Congratulations / Graduation', 'Corporate Appreciation', 'Sympathy & Condolence'] },
      { key: 'size', label: { en: 'Bouquet / Hamper Tier', si: 'ප්‍රමාණය / ශ්‍රේණිය', ta: 'அளவு' }, type: 'select', options: ['Classic Standard (12 Stems)', 'Grand Deluxe (24 Stems)', 'Imperial Luxury (50 Stems)', 'Bespoke Curated Hamper'] },
      { key: 'customization', label: { en: 'Personalized Message Card', si: 'සුබපැතුම් පතේ පණිවිඩය', ta: 'வாழ்த்து அட்டை செய்தி' }, type: 'text', placeholder: 'e.g. Wishing you endless joy and happiness!' },
      { key: 'delivery_date', label: { en: 'Exact Delivery Date & Slot', si: 'බෙදාහැරිය යුතු දිනය', ta: 'டெலிவரி தேதி' }, type: 'text', placeholder: 'e.g. Tomorrow Morning 9AM - 12PM' }
    ],
    heroBadge: {
      en: 'Same-Day Islandwide Fresh Floristry & Curated Luxury Hampers',
      si: 'නැවුම් මල් සහ ආකර්ෂණීය තෑගි එකතුව එදිනම ඔබේ ආදරණීයයන් වෙතට',
      ta: 'அன்றாடம் பறிக்கப்பட்ட புதிய மலர்கள் மற்றும் பரிசுகள்'
    },
    heroSlogan: {
      en: 'Artisan Floral Arrangements, Exotic Fruit Hampers & Bespoke Keepsakes',
      si: 'උපන්දින සහ විවාහ සංවත්සර සඳහා අලංකාර මල් කළඹ සහ තෑගි කූඩ',
      ta: 'பிறந்தநாள் மற்றும் திருமண கொண்டாட்டங்களுக்கான மலர்கள் மற்றும் பரிசுகள்'
    },
    heroSubtext: {
      en: 'Cut fresh at dawn in Nuwara Eliya glasshouses. Hand-arranged by master florists with temperature-controlled hand delivery.',
      si: 'නුවරඑළියෙන් නෙළාගත් නැවුම් රෝස මල් මඟින් නිර්මාණය කරන ලද මල් කළඹ.',
      ta: 'நுவரெலியாவில் இருந்து பெறப்பட்ட புதிய ரோஜா மலர் கொத்துக்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-fresh-bouquets',
        name: { en: 'Fresh Flower Bouquets', si: 'නැවුම් මල් කළඹ', ta: 'மலர் கொத்துக்கள்' },
        description: { en: 'Highland crimson roses, lilies, and vibrant gerberas.', si: 'නැවුම් රෝස මල් සහ ලිලී මල් කළඹ.', ta: 'சிவப்பு ரோஜாக்கள் மற்றும் அழகிய மலர் கொத்துக்கள்.' },
        image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-luxury-hampers',
        name: { en: 'Gourmet Luxury Hampers', si: 'සුවිශේෂී තෑගි කූඩ', ta: 'பரிசு கூடைகள்' },
        description: { en: 'Epicurean baskets filled with Ceylon teas, artisanal chocolates, and treats.', si: 'තේ, චොකලට් සහ ප්‍රණීත ආහාර පිරි තෑගි කූඩ.', ta: 'தேயிலை, சாக்லேட் மற்றும் இனிப்புகள் நிறைந்த கூடைகள்.' },
        image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Crimson Romance Luxury Rose Bouquet (24 Stems)', si: 'රතු රෝස මල් 24 අලංකාර මල් කළඹ', ta: 'சிவப்பு ரோஜா மலர் கொத்து (24)' },
        description: { en: 'Two dozen long-stemmed highland Dutch roses paired with delicate baby\\'s breath and wrapped in Korean matte paper.', si: 'ආදරණීය අවස්ථාවන් සඳහා සුවිශේෂී උසස් රෝස මල් කළඹ.', ta: 'காதல் மற்றும் திருமண விழாக்களுக்கான 24 ரோஜா மலர்கள் கொண்ட கொத்து.' },
        price: 8500,
        discountPrice: 7600,
        stock: 30,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80',
        attributes: 'Stems: 24 Crimson Roses | Wrapping: Double Layer Matte Satin | Inclusions: Free Custom Message Card',
        badges: 'Most Popular',
        weight: 1.2
      },
      {
        name: { en: 'Ceylon Heritage Gourmet Celebration Gift Hamper', si: 'ලාංකේය සාම්ප්‍රදායික සුපිරි තෑගි කූඩය', ta: 'இலங்கை பாரம்பரிய சிறப்பு பரிசு கூடை' },
        description: { en: 'Handwoven natural reed basket filled with Silver Tips tea, cinnamon quills, bee honey, and artisan fudge truffles.', si: 'සුදු තේ, කුරුඳු, මී පැණි සහ චොකලට් පිරි අලංකාර තෑගි කූඩය.', ta: 'தேயிலை, கறுவாப்பட்டை, தேன் மற்றும் சாக்லேட் அடங்கிய பிரீமியம் கூடை.' },
        price: 18500,
        discountPrice: 16500,
        stock: 15,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
        attributes: 'Basket: Handwoven Reed Craft | Contents: 5 Artisan Items | Occasion: Festivals, Corporate & Birthdays',
        badges: 'Luxury Gift',
        weight: 3.2
      }
    ],
    sampleCoupons: [
      { code: 'GIFT10', discountType: 'percentage', discountValue: 10, minOrderValue: 5000, description: '10% off floral bouquets & hampers' }
    ]
  },

  // 23. Pet Products & Services
  pet_products: {
    id: 'pet_products',
    group: 'RETAIL & OCCASION',
    groupName: { en: 'Retail & Occasion', si: 'සිල්ලර සහ උත්සව අවස්ථා', ta: 'சில்லறை & விசேட நிகழ்வுகள்' },
    name: {
      en: 'Pet Products & Services',
      si: 'සුරතල් සතුන්ගේ නිෂ්පාදන සහ සේවා (Pet Care)',
      ta: 'செல்லப்பிராணி பொருட்கள் & சேவைகள்'
    },
    description: {
      en: 'Grain-free pet food, herbal tick shampoos, orthopedic pet beds, toys and professional grooming.',
      si: 'සුරතල් ආහාර, මැක්කන් නසන ෂැම්පු, සුවපහසු මෙට්ට, සෙල්ලම් බඩු සහ සත්කාර.',
      ta: 'செல்லப்பிராணி உணவு, ஷாம்பு, படுக்கைகள் மற்றும் பராமரிப்பு சேவைகள்.'
    },
    iconName: 'HeartHandshake',
    defaultUnit: 'packs',
    workflowType: 'subscription',
    pricingModel: 'Direct Retail & Recurring Subscription Discount',
    inventoryModel: 'Food Expiry & Size Managed',
    shippingOrBookingWorkflow: 'Standard Parcel or Home Grooming Slot Booking',
    attributes: [
      { key: 'pet_type', label: { en: 'Target Companion', si: 'සත්ත්ව වර්ගය', ta: 'பிராணி வகை' }, type: 'select', options: ['Dog (All Breeds)', 'Puppy Care', 'Cat (All Breeds)', 'Kitten Nutrition'] },
      { key: 'size', label: { en: 'Pet Size / Bed Dimensions', si: 'ප්‍රමාණය', ta: 'அளவு' }, type: 'select', options: ['Small (Under 10kg)', 'Medium (10-25kg)', 'Large (Over 25kg)'] },
      { key: 'weight', label: { en: 'Bag Weight / Volume', si: 'ශුද්ධ බර', ta: 'எடை' }, type: 'select', options: ['1.5kg Bag', '3kg Bag', '10kg Breeder Sack', '500ml Bottle'] },
      { key: 'subscription', label: { en: 'Monthly Autoship', si: 'ස්වයංක්‍රීය මාසික සැපයුම', ta: 'மாதாந்திர சந்தா' }, type: 'select', options: ['One-Time Purchase', 'Monthly Recurring Delivery (-10% Off)'] }
    ],
    heroBadge: {
      en: 'Veterinarian Approved Premium Holistic Pet Nutrition',
      si: 'පශු වෛද්‍ය අනුමැතිය ලත් උසස් තත්ත්වයේ සුරතල් ආහාර සහ සත්කාර',
      ta: 'பரிந்துரைக்கப்பட்ட தரமான செல்லப்பிராணி உணவு மற்றும் பராமரிப்பு'
    },
    heroSlogan: {
      en: 'Grain-Free Nutrient Rich Dog Food, Herbal Grooming & Orthopedic Beds',
      si: 'ඔබගේ සුරතලාට නිරෝගී සුවය දෙන ආහාර, ෂැම්පු සහ සුවපහසු මෙට්ට',
      ta: 'செல்லப்பிராணிகளுக்கான சத்தான உணவு மற்றும் ஆரோக்கிய தயாரிப்புகள்'
    },
    heroSubtext: {
      en: 'Formulated with real salmon, cage-free poultry, and organic botanicals. Zero artificial fillers or harmful preservatives.',
      si: 'නියම මාළු සහ මස් පෝෂණයෙන් සපිරි, කෘතිම රසකාරක රහිත ආහාර.',
      ta: 'இயற்கையான முறையில் தயாரிக்கப்பட்ட சத்தான ஆரோக்கிய உணவு.'
    },
    sampleCategories: [
      {
        id: 'cat-pet-nutrition',
        name: { en: 'Premium Nutrition & Food', si: 'සුරතල් ආහාර', ta: 'செல்லப்பிராணி உணவு' },
        description: { en: 'Grain-free kibble, salmon dental treats, and kitten paté.', si: 'පෝෂ්‍යදායී සුනඛ සහ බළල් ආහාර.', ta: 'தானியமற்ற சத்தான நாய் மற்றும் பூனை உணவு.' },
        image: 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-grooming-beds',
        name: { en: 'Grooming & Comfort Beds', si: 'සත්කාර සහ මෙට්ට', ta: 'பராமரிப்பு மற்றும் படுக்கைகள்' },
        description: { en: 'Herbal neem anti-tick shampoos and orthopedic memory foam beds.', si: 'මැක්කන් නසන ස්වාභාවික ෂැම්පු සහ සුවපහසු මෙට්ට.', ta: 'மூலிகை ஷாம்பு மற்றும் மென்மையான படுக்கைகள்.' },
        image: 'https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Grain-Free Wild Salmon & Sweet Potato Dry Dog Food (3kg)', si: 'ධාන්‍ය රහිත සැමන් සහ බතල සුනඛ ආහාර (කිලෝ 3)', ta: 'தானியமற்ற சால்மன் நாய் உணவு (3kg)' },
        description: { en: 'Packed with 70% real wild salmon, omega-3 fatty acids for a glossy coat, and prebiotics for gut wellness.', si: 'සම සහ ලොම් පැහැපත් කරන, ආහාර දිරවීම පහසු කරන ප්‍රණීත සුනඛ ආහාර.', ta: 'ஒமேகா-3 மற்றும் புரதம் நிறைந்த தரமான சால்மன் நாய் உணவு.' },
        price: 8900,
        discountPrice: 7900,
        stock: 45,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=80',
        attributes: 'Target: Adult Dogs | Protein: 32% Salmon | Weight: 3kg | Grain-Free: Yes',
        badges: 'Vet Recommended',
        weight: 3.1
      },
      {
        name: { en: 'Organic Neem & Aloe Anti-Tick Herbal Pet Shampoo (500ml)', si: 'කොහොඹ සහ කෝමාරිකා මැක්කන් නසන ෂැම්පු (මිලි 500)', ta: 'வேப்பிலை மற்றும் கற்றாழை மூலிகை ஷாம்பு (500ml)' },
        description: { en: 'Gentle soap-free formula naturally repels ticks and fleas while soothing irritated itchy skin.', si: 'මැක්කන් සහ කිනිතුල්ලන් පලවා හරින ස්වාභාවික කොහොඹ සාරය සහිත ෂැම්පු.', ta: 'உண்ணிகளை விரட்டும் மற்றும் அரிப்பை போக்கும் மூலிகை ஷாம்பு.' },
        price: 1950,
        discountPrice: 1750,
        stock: 60,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?auto=format&fit=crop&w=800&q=80',
        attributes: 'Volume: 500ml | Active: Pure Neem Extract & Aloe Vera | pH: Balanced for Pets | Chemical-Free',
        badges: 'Natural Tick Defense',
        weight: 0.58
      }
    ],
    sampleCoupons: [
      { code: 'PETLOVE10', discountType: 'percentage', discountValue: 10, minOrderValue: 3000, description: '10% off premium pet care' }
    ]
  },

  // 24. Education & Training
  education_training: {
    id: 'education_training',
    group: 'PROFESSIONAL & LOCAL SERVICES',
    groupName: { en: 'Professional & Local Services', si: 'වෘත්තීය සහ දේශීය සේවා', ta: 'தொழில்முறை & உள்ளூர் சேவைகள்' },
    name: {
      en: 'Education & Training',
      si: 'අධ්‍යාපනය සහ පුහුණු (Education & Training)',
      ta: 'கல்வி மற்றும் பயிற்சி சேவைகள்'
    },
    description: {
      en: 'Live cohort bootcamps, language courses, professional IT certifications, vocational workshops and tuition programs.',
      si: 'සජීවී ඔන්ලයින් පාඨමාලා, භාෂා පන්ති, තොරතුරු තාක්ෂණ සහතික සහ උපකාරක පන්ති.',
      ta: 'ஆன்லைன் வகுப்புகள், மொழி பயிற்சி, ஐடி சான்றிதழ்கள் மற்றும் கல்வி சேவைகள்.'
    },
    iconName: 'Briefcase',
    defaultUnit: 'enrollments',
    workflowType: 'subscription',
    pricingModel: 'Cohort Fee & Monthly Installment Plans',
    inventoryModel: 'Seat Capacity & Batch Cohort Management',
    shippingOrBookingWorkflow: 'Instant LMS Access & Zoom Schedule Sync',
    attributes: [
      { key: 'course', label: { en: 'Course / Discipline', si: 'පාඨමාලාව', ta: 'பாடநெறி' }, type: 'text', placeholder: 'e.g. Full-Stack Web Development, IELTS English' },
      { key: 'batch', label: { en: 'Intake Cohort', si: 'ආරම්භ වන කාණ්ඩය', ta: 'தொகுதி' }, type: 'text', placeholder: 'e.g. Weekend Batch - Starting May 2026' },
      { key: 'schedule', label: { en: 'Class Times & Format', si: 'වේලාවන් සහ ආකාරය', ta: 'நேரம் & முறை' }, type: 'select', options: ['Live Online Interactive (Zoom)', 'Hybrid (Classroom + LMS)', 'Self-Paced Video Masterclass'] },
      { key: 'capacity', label: { en: 'Cohort Seat Capacity', si: 'සිසුන් සංඛ්‍යාව', ta: 'மாணவர் எண்ணிக்கை' }, type: 'text', placeholder: 'e.g. Limited to 25 Students per Cohort' }
    ],
    heroBadge: {
      en: 'Career-Transforming Live Masterclasses & Recognized Credentials',
      si: 'වෘත්තීය දියුණුව සඳහා ප්‍රමුඛ පෙළේ සහතික ලත් පාඨමාලා',
      ta: 'தொழில் வளர்ச்சிக்கான முன்னணி பயிற்சி மற்றும் சான்றிதழ் வகுப்புகள்'
    },
    heroSlogan: {
      en: 'Practical Coding Bootcamps, IELTS Language Fluency & Digital Skills',
      si: 'නවීන රැකියා වෙළඳපොළට ඔබව සූදානම් කරන ප්‍රායෝගික පුහුණු පාඨමාලා',
      ta: 'நவீன தொழில்நுட்பம் மற்றும் மொழி தேர்ச்சிக்கான சிறப்பு வகுப்புகள்'
    },
    heroSubtext: {
      en: 'Taught by verified industry engineering leads and certified Cambridge instructors with lifetime access to class recordings and project mentorship.',
      si: 'ප්‍රවීණ දේශක මඩුල්ලක් විසින් මෙහෙයවනු ලබන වටිනා පාඨමාලා.',
      ta: 'துறை சார்ந்த நிபுணர்களால் நடத்தப்படும் பயனுள்ள வகுப்புகள்.'
    },
    sampleCategories: [
      {
        id: 'cat-tech-courses',
        name: { en: 'Tech & Software Bootcamps', si: 'තොරතුරු තාක්ෂණ පාඨමාලා', ta: 'மென்பொருள் பயிற்சி வகுப்புகள்' },
        description: { en: 'Full-stack development, cloud architecture, and data analytics.', si: 'වෙබ් නිර්මාණය සහ දත්ත විශ්ලේෂණ පාඨමාලා.', ta: 'முழுமையான வெப் டெவலப்மென்ட் வகுப்புகள்.' },
        image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-language-business',
        name: { en: 'Languages & Corporate Skills', si: 'භාෂා සහ ව්‍යාපාරික කුසලතා', ta: 'மொழி மற்றும் வணிக திறன்கள்' },
        description: { en: 'IELTS Academic 8.0 prep and spoken business communication.', si: 'අයි.ඊ.එල්.ටී.එස් සහ ව්‍යාපාරික ඉංග්‍රීසි පාඨමාලා.', ta: 'ஐயல்ட்ஸ் மற்றும் வணிக ஆங்கில பயிற்சி.' },
        image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Full-Stack Web Development Bootcamp (12 Weeks Live)', si: 'වෙබ් නිර්මාණ පුහුණු පාඨමාලාව (සති 12)', ta: 'புல்-ஸ்டேக் வெப் டெவலப்மென்ட் பயிற்சி (12 வாரங்கள்)' },
        description: { en: 'Master React, Node.js, TypeScript, and Cloud database architecture through 4 portfolio-ready commercial projects.', si: 'ප්‍රායෝගික ව්‍යාපෘති 4ක් සමඟින් නවීන වෙබ් තාක්ෂණය ඉගෙන ගන්න.', ta: 'நேரடி திட்டங்களுடன் கூடிய முழுமையான வெப் டெவலப்மென்ட் வகுப்பு.' },
        price: 48000,
        discountPrice: 42000,
        stock: 25,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
        attributes: 'Duration: 12 Weeks (Saturdays 9am-1pm) | Mentorship: 1-on-1 Code Reviews | Certificate: Industry Verified',
        badges: 'Job-Ready Tech',
        weight: 0
      },
      {
        name: { en: 'IELTS Academic Mastery & Band 8.0 Prep Cohort', si: 'අයි.ඊ.එල්.ටී.එස් විභාග සූදානම් කිරීමේ පාඨමාලාව', ta: 'ஐயல்ட்ஸ் தேர்வுக்கான சிறப்பு பயிற்சி வகுப்பு' },
        description: { en: 'Intensive 8-week program covering Speaking mock tests, Writing task corrections, and Listening strategies.', si: 'ඉහළ ලකුණු ලබාගැනීම සඳහා විශේෂ පුහුණු ක්‍රමවේද සහිත පන්තිය.', ta: '8.0 மதிப்பெண்களை இலக்காகக் கொண்ட தீவிர ஆங்கில பயிற்சி.' },
        price: 28000,
        discountPrice: 24500,
        stock: 30,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=800&q=80',
        attributes: 'Duration: 8 Weeks (Twice Weekly) | Materials: Cambridge Official Practice Sets | Live Mock Tests: Included',
        badges: 'High Pass Rate',
        weight: 0
      }
    ],
    sampleCoupons: [
      { code: 'LEARN10', discountType: 'percentage', discountValue: 10, minOrderValue: 20000, description: '10% off cohort course enrollment' }
    ]
  },

  // 25. Professional Services
  professional_services: {
    id: 'professional_services',
    group: 'PROFESSIONAL & LOCAL SERVICES',
    groupName: { en: 'Professional & Local Services', si: 'වෘත්තීය සහ දේශීය සේවා', ta: 'தொழில்முறை & உள்ளூர் சேவைகள்' },
    name: {
      en: 'Professional Services',
      si: 'වෘත්තීය උපදේශන සේවා (Professional Services)',
      ta: 'தொழில்முறை ஆலோசனை சேவைகள்'
    },
    description: {
      en: 'Company legal incorporation, tax accounting audit, trademark registration, business strategy and SME market consulting.',
      si: 'සමාගම් ලියාපදිංචිය, බදු ගිණුම්කරණය, වෙළඳ ලකුණු සහ ව්‍යාපාර උපදේශන.',
      ta: 'நிறுவன பதிவு, வரி தணிக்கை, வர்த்தக முத்திரை பதிவு மற்றும் ஆலோசனை.'
    },
    iconName: 'Briefcase',
    defaultUnit: 'packages',
    workflowType: 'quote',
    pricingModel: 'Fixed Retainer or Scope of Work Quotation',
    inventoryModel: 'Billable Advisor Hours & Retainer Slots',
    shippingOrBookingWorkflow: 'Client Consultation Discovery Call & Digital Delivery',
    attributes: [
      { key: 'service_package', label: { en: 'Service Package Tier', si: 'සේවා පැකේජය', ta: 'சேவை தொகுப்பு' }, type: 'select', options: ['Startup Foundation Setup', 'Comprehensive Growth Retainer', 'Ad-Hoc Hourly Advisory Session'] },
      { key: 'scope', label: { en: 'Scope of Deliverables', si: 'සේවා විෂය පථය', ta: 'சேவை விவரம்' }, type: 'text', placeholder: 'e.g. Registrar of Companies Form 1/18/19, Articles, Seal' },
      { key: 'duration', label: { en: 'Execution Timeline', si: 'අවසන් කිරීමට ගතවන කාලය', ta: 'முடிக்க எடுக்கும் காலம்' }, type: 'select', options: ['3-5 Business Days Express', '2 Weeks Standard Filing', 'Ongoing Monthly Retainer'] },
      { key: 'quotation', label: { en: 'Billing & Compliance Terms', si: 'ගෙවීම් නියමයන්', ta: 'கட்டண விதிமுறைகள்' }, type: 'select', options: ['Fixed Upfront Milestone', 'Monthly Recurring Retainer', 'Custom Quotation on Scope'] }
    ],
    heroBadge: {
      en: 'Chartered Corporate Legal, Accounting & Enterprise Advisory',
      si: 'නීතිමය සහ මූල්‍ය උපදේශන සහතික ලත් වෘත්තීය ආයතනය',
      ta: 'சான்றளிக்கப்பட்ட சட்ட மற்றும் நிதி ஆலோசனை சேவைகள்'
    },
    heroSlogan: {
      en: 'Private Limited Incorporation, Annual Tax Compliance & Trademark Filings',
      si: 'සමාගම් ලියාපදිංචිය, බදු ගොනු කිරීම් සහ නීතිමය උපදේශන',
      ta: 'நிறுவன பதிவு, வரி தாக்கல் மற்றும் வர்த்தக முத்திரை சேவைகள்'
    },
    heroSubtext: {
      en: 'Streamlining statutory compliance with the Registrar of Companies (ROC) and Inland Revenue Department (RAMIS) for confident growth.',
      si: 'දේශීය ආදායම් දෙපාර්තමේන්තුවේ සහ සමාගම් රෙජිස්ට්‍රාර් කාර්යාලයේ නිසි නීතිමය ප්‍රමිතීන්ට අනුකූලව.',
      ta: 'அரசாங்க விதிகளுக்கு உட்பட்டு தொழில் தொடங்க மற்றும் நடத்த உதவும் நம்பகமான சேவை.'
    },
    sampleCategories: [
      {
        id: 'cat-legal-corp',
        name: { en: 'Corporate Legal & Incorporation', si: 'සමාගම් නීතිය සහ ලියාපදිංචිය', ta: 'கார்ப்பரேட் சட்டம் மற்றும் பதிவு' },
        description: { en: 'Fast PVT LTD registration, secretarial services, and legal agreements.', si: 'පෞද්ගලික සමාගම් ලියාපදිංචිය සහ නීති ලියකියවිලි.', ta: 'நிறுவன பதிவு மற்றும் சட்ட ஆவணங்கள்.' },
        image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-tax-audit',
        name: { en: 'Tax Compliance & Bookkeeping', si: 'බදු ගිණුම්කරණය සහ විගණනය', ta: 'வரி மற்றும் கணக்கியல்' },
        description: { en: 'Annual RAMIS tax returns, VAT filing, and cloud bookkeeping.', si: 'වාර්ෂික ආදායම් බදු වාර්තා සකස් කිරීම.', ta: 'வருமான வரி தாக்கல் மற்றும் கணக்கு தணிக்கை.' },
        image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Private Limited Company Incorporation Complete Package', si: 'සමාගම් ලියාපදිංචි කිරීමේ සම්පූර්ණ පැකේජය', ta: 'நிறுவன பதிவு முழுமையான தொகுப்பு' },
        description: { en: 'End-to-end ROC filing including name reservation, Form 1, Form 18, Form 19, Articles of Association, and official seals.', si: 'සමාගම් රෙජිස්ට්‍රාර් වෙතින් ඔබගේ නම වෙන්කර සම්පූර්ණ ලියාපදිංචිය නිමකර දීම.', ta: 'பெயர் முன்பதிவு முதல் இறுதி சான்றிதழ் வரை அனைத்து ஆவணங்களுடன் நிறுவன பதிவு.' },
        price: 39500,
        discountPrice: 35000,
        stock: 50,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80',
        attributes: 'Scope: ROC Form 1, 18, 19 + Articles + Company Seal | Turnaround: 4 Working Days | Government Fees: Included',
        badges: 'All-Inclusive',
        weight: 0
      },
      {
        name: { en: 'Annual Corporate Tax Audit & RAMIS Return Filing', si: 'වාර්ෂික ආයතනික බදු විගණනය සහ ගොනු කිරීම', ta: 'வருடாந்திர வரி தணிக்கை மற்றும் தாக்கல்' },
        description: { en: 'Certified chartered accountant review, profit/loss tax computation, capital allowance schedules, and e-filing via RAMIS portal.', si: 'චාටර්ඩ් ගණකාධිකාරීවරුන් විසින් නිසි පරිදි බදු වාර්තා සකසා ගොනු කිරීම.', ta: 'சான்றளிக்கப்பட்ட தணிக்கையாளர்களால் கணக்கு சரிபார்க்கப்பட்டு வரி தாக்கல் செய்யப்படும்.' },
        price: 65000,
        discountPrice: 58000,
        stock: 30,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
        attributes: 'Deliverable: Audited Financial Statements + RAMIS Return Submission | Turnaround: 10 Days | Chartered CA Signoff',
        badges: 'Chartered Expert',
        weight: 0
      }
    ],
    sampleCoupons: [
      { code: 'PRO10', discountType: 'percentage', discountValue: 10, minOrderValue: 30000, description: '10% off professional legal & tax packages' }
    ]
  },

  // 26. Repair & Technical Services
  repair_technical: {
    id: 'repair_technical',
    group: 'PROFESSIONAL & LOCAL SERVICES',
    groupName: { en: 'Professional & Local Services', si: 'වෘත්තීය සහ දේශීය සේවා', ta: 'தொழில்முறை & உள்ளூர் சேவைகள்' },
    name: {
      en: 'Repair & Technical Services',
      si: 'අලුත්වැඩියා සහ තාක්ෂණික සේවා (Repair & Technical)',
      ta: 'பழுதுபார்ப்பு மற்றும் தொழில்நுட்ப சேவைகள்'
    },
    description: {
      en: 'Inverter AC deep chemical cleaning, electrical safety diagnostics, plumbing repairs and electronic appliance servicing.',
      si: 'වායුසමීකරණ සේවා, විදුලි කාර්මික සේවා, නල අලුත්වැඩියාව සහ ගෘහ උපකරණ රෙපයාර්.',
      ta: 'ஏசி சர்வீஸ், மின்சார பழுது, பிளம்பிங் மற்றும் மின்னணு உபகரண பழுது.'
    },
    iconName: 'Wrench',
    defaultUnit: 'jobs',
    workflowType: 'booking',
    pricingModel: 'Fixed Inspection Callout + Parts Estimate',
    inventoryModel: 'Technician Dispatch & Van Stock Registry',
    shippingOrBookingWorkflow: 'Customer Slot Scheduling & On-Site Service',
    attributes: [
      { key: 'service_type', label: { en: 'Service Discipline', si: 'සේවා වර්ගය', ta: 'சேவை வகை' }, type: 'select', options: ['Air Conditioning & HVAC Service', 'Electrical Wiring Diagnostic', 'High-Pressure Plumbing & Leaks', 'Inverter Solar & Battery Repair'] },
      { key: 'location', label: { en: 'Service Coverage District', si: 'සේවාව ලබාදෙන දිස්ත්‍රික්කය', ta: 'சேவை மாவட்டம்' }, type: 'select', options: ['Colombo & Greater Suburbs', 'Gampaha District', 'Kalutara Coastal Belt', 'Kandy Central'] },
      { key: 'appointment', label: { en: 'Preferred Dispatch Slot', si: 'පැමිණිය යුතු වේලාව', ta: 'நேரம்' }, type: 'select', options: ['Emergency 2-Hour Dispatch', 'Morning Slot (9:00 AM - 1:00 PM)', 'Afternoon Slot (2:00 PM - 6:00 PM)'] },
      { key: 'quotation', label: { en: 'Estimate / Warranty Terms', si: 'වගකීම් සහතිකය', ta: 'உத்தரவாதம்' }, type: 'select', options: ['30-Day Service Guarantee', '90-Day Parts & Workmanship Warranty'] }
    ],
    heroBadge: {
      en: 'Certified Expert Technicians & Same-Day Doorstep Dispatch',
      si: 'නිවසටම පැමිණ සිදුකරන පළපුරුදු කාර්මික අලුත්වැඩියා සේවා',
      ta: 'வீட்டிற்கே வந்து பழுதுபார்க்கும் சான்றளிக்கப்பட்ட தொழில்நுட்ப சேவை'
    },
    heroSlogan: {
      en: 'Split AC Chemical Servicing, Electrical Fault Diagnostics & Rapid Plumbing',
      si: 'වායුසමීකරණ සේවා, විදුලි දෝෂ පරීක්ෂා කිරීම් සහ ක්ෂණික නල අලුත්වැඩියාව',
      ta: 'ஏசி சர்வீஸ், மின்சார கோளாறுகள் மற்றும் பிளம்பிங் பழுதுநீக்கும் சேவை'
    },
    heroSubtext: {
      en: 'Equipped with digital manifold gauges, pressure washers, and thermal imaging detectors. Transparent flat callout rates.',
      si: 'නවීන උපකරණ සහිත පළපුරුදු කාර්මික ශිල්පීන්ගේ සේවාව.',
      ta: 'நவீன கருவிகளுடன் அனுபவமிக்க ஊழியர்களால் வழங்கப்படும் சிறந்த சேவை.'
    },
    sampleCategories: [
      {
        id: 'cat-ac-services',
        name: { en: 'Air Conditioning Maintenance', si: 'වායුසමීකරණ අලුත්වැඩියාව', ta: 'ஏசி பராமரிப்பு சேவைகள்' },
        description: { en: 'Indoor & outdoor coil chemical wash, gas charging, and PCB repairs.', si: 'ඒසී සර්විස් කිරීම සහ ගෑස් පිරවීම.', ta: 'முழுமையான ஏசி வாஷ் மற்றும் கேஸ் சார்ஜிங்.' },
        image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-electrical-plumbing',
        name: { en: 'Electrical & Plumbing Rapid Response', si: 'විදුලි සහ ජල නල සේවා', ta: 'மின்சாரம் மற்றும் பிளம்பிங்' },
        description: { en: 'Tripping breaker resolution, water pump repairs, and pipe relining.', si: 'විදුලි කාන්දුවීම් සහ වතුර මෝටර් අලුත්වැඩියාව.', ta: 'மின் கசிவு சரிசெய்தல் மற்றும் தண்ணீர் பம்ப் பழுது.' },
        image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Complete Inverter Split AC Deep Chemical Wash & Pressure Clean', si: 'ඉන්වර්ටර් ඒසී සම්පූර්ණ කෙමිකල් සර්විස් කිරීම', ta: 'இன்வெர்ட்டர் ஏசி கெமிக்கல் சர்வீஸ்' },
        description: { en: 'High-pressure antimicrobial chemical wash of indoor evaporator coil, fan blower, outdoor condenser, and gas pressure top-up check.', si: 'විදුලිය ඉතිරිවන පරිදි වායුසමීකරණ යන්ත්‍රය පිරිසිදු කර පරීක්ෂා කිරීම.', ta: 'ஏசியை முழுமையாக கழுவி கேஸ் அளவை சரிபார்க்கும் சேவை.' },
        price: 6500,
        discountPrice: 5500,
        stock: 50,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80',
        attributes: 'Service: Indoor + Outdoor Pressure Chemical Clean | Duration: 90 Minutes | Warranty: 60-Day Leak Guarantee | Technicians: Certified 2-Man Crew',
        badges: 'Energy Restoring',
        weight: 0
      },
      {
        name: { en: 'Residential Electrical Safety Audit & Short-Circuit Diagnostic', si: 'නිවසේ විදුලි ආරක්ෂණ සහ දෝෂ පරීක්ෂාව', ta: 'வீட்டு மின்சார பாதுகாப்பு மற்றும் பழுது பார்த்தல்' },
        description: { en: 'Thermal scan of main distribution board (DB), earth leakage test (ELCB/RCCB check), and isolation of faulty circuits.', si: 'විදුලි බිඳවැටීම් සහ ෂෝට් සර්කිට් සොයා නිවැරදි කිරීම.', ta: 'மின்சார கசிவு மற்றும் மெயின் போர்டு கோளாறுகளை கண்டறிந்து சரிசெய்தல்.' },
        price: 4500,
        discountPrice: 3900,
        stock: 40,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
        attributes: 'Service: Full Home Circuit Diagnostic | Scope: DB Box, Insulation Megger Test, Earthing | Report: Written Compliance Form',
        badges: 'Safety First',
        weight: 0
      }
    ],
    sampleCoupons: [
      { code: 'FIXIT10', discountType: 'percentage', discountValue: 10, minOrderValue: 4000, description: '10% off technician booking' }
    ]
  },

  // 27. Construction & Home Services
  construction_home: {
    id: 'construction_home',
    group: 'PROFESSIONAL & LOCAL SERVICES',
    groupName: { en: 'Professional & Local Services', si: 'වෘත්තීය සහ දේශීය සේවා', ta: 'தொழில்முறை & உள்ளூர் சேவைகள்' },
    name: {
      en: 'Construction & Home Services',
      si: 'ඉදිකිරීම් සහ නිවාස සේවා (Construction & Home)',
      ta: 'கட்டுமானம் மற்றும் வீட்டு சேவைகள்'
    },
    description: {
      en: 'Architectural blueprints, modular kitchen renovations, rooftop solar engineering, waterproofing and turnkey contracting.',
      si: 'ගෘහ නිර්මාණ සැලසුම්, නවීන පැන්ට්‍රි කබඩ්, සූර්ය බලශක්ති පද්ධති සහ කොන්ත්‍රාත්.',
      ta: 'கட்டட வரைபடங்கள், சமையலறை புதுப்பித்தல், சோலார் பொருத்துதல் மற்றும் ஒப்பந்தங்கள்.'
    },
    iconName: 'Building2',
    defaultUnit: 'projects',
    workflowType: 'quote',
    pricingModel: 'Milestone Scope of Work Quotation',
    inventoryModel: 'Project Milestone Materials Procurement',
    shippingOrBookingWorkflow: 'Site Inspection Discovery & Architectural Contract',
    attributes: [
      { key: 'service_area', label: { en: 'Project Type / Location', si: 'ව්‍යාපෘති වර්ගය', ta: 'திட்ட வகை' }, type: 'select', options: ['New Residential House Construction', 'Turnkey Modern Kitchen Renovation', 'Commercial Rooftop Solar Grid-Tie', 'Waterproofing & Structural Repair'] },
      { key: 'quotation', label: { en: 'Estimated Project Budget', si: 'ඇස්තමේන්තුගත අයවැය', ta: 'மதிப்பீடு' }, type: 'text', placeholder: 'e.g. LKR 1.5 Million to 5 Million' },
      { key: 'project_scope', label: { en: 'Floor Area / Capacity', si: 'වර්ග ප්‍රමාණය', ta: 'பரப்பளவு' }, type: 'text', placeholder: 'e.g. 2,400 sqft, 5kW Solar Rooftop, 150 sqft Kitchen' },
      { key: 'milestones', label: { en: 'Progress Contract Stages', si: 'ගෙවීම් අදියර', ta: 'படிப்படியான கட்டணம்' }, type: 'select', options: ['Advance 30% / Structural 40% / Handover 30%', '4-Stage Milestone Contract', 'Turnkey Financed by Bank Loan'] }
    ],
    heroBadge: {
      en: 'CIDA Accredited Licensed General Contractors & Chartered Architects',
      si: 'CIDA ලියාපදිංචි ප්‍රමුඛ පෙළේ ගොඩනැගිලි ඉදිකිරීම් සමාගම',
      ta: 'சான்றளிக்கப்பட்ட கட்டிட ஒப்பந்ததாரர்கள் மற்றும் வடிவமைப்பாளர்கள்'
    },
    heroSlogan: {
      en: 'Turnkey Residential Construction, Modular Kitchens & Grid-Tied Solar',
      si: 'සිහින නිවස ඉදිකිරීම, අලංකාර පැන්ට්‍රි කබඩ් සහ සූර්ය බලශක්ති පද්ධති',
      ta: 'நவீன வீடுகள் கட்டுதல், சமையலறை மற்றும் சோலார் அமைப்புகள்'
    },
    heroSubtext: {
      en: 'Backed by 10-year structural engineering warranties, transparent Bill of Quantities (BOQ), and dedicated site supervisors.',
      si: 'වසර 10ක ව්‍යුහාත්මක වගකීම සහ නිවැරදි මිල ඇස්තමේන්තු සමඟින්.',
      ta: '10 ஆண்டு உத்தரவாதம் மற்றும் வெளிப்படையான ஒப்பந்தங்களுடன்.'
    },
    sampleCategories: [
      {
        id: 'cat-architectural-plans',
        name: { en: 'Architectural Blueprints & 3D', si: 'නිවාස සැලසුම් සහ 3D දසුන්', ta: 'கட்டிட வரைபடங்கள்' },
        description: { en: 'Municipal approved plans, 3D photorealistic renderings, and BOQ estimates.', si: 'නගර සභා අනුමැතිය සහිත සැලසුම් සහ ඇස්තමේන්තු.', ta: 'அரசாங்க அனுமதி பெற்ற வரைபடங்கள் மற்றும் மாதிரி தோற்றங்கள்.' },
        image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-kitchen-pantry',
        name: { en: 'Modular Kitchen Pantry Craft', si: 'නවීන පැන්ට්‍රි කබඩ් පද්ධති', ta: 'நவீன சமையலறை அமைப்புகள்' },
        description: { en: 'Marine plywood, quartz stone countertops, and Blum soft-close fittings.', si: 'ජලයට ඔරොත්තු දෙන උසස් තත්ත්වයේ පැන්ට්‍රි.', ta: 'ஈரப்பதத்தை தாங்கும் குவார்ட்ஸ் சமையலறை மேடைகள்.' },
        image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Comprehensive Architectural Blueprint & 3D Walkthrough Package', si: 'සම්පූර්ණ නිවාස සැලසුම් සහ 3D ඇනිමේෂන් පැකේජය', ta: 'முழுமையான கட்டிட வரைபடம் மற்றும் 3D தொகுப்பு' },
        description: { en: 'Complete architectural working drawings, structural engineering signoff, MEP plans, and 4K photorealistic interior renderings.', si: 'ඉංජිනේරු අත්සන් සහ නගර සභා අනුමැතිය සඳහා අවශ්‍ය සියලුම සැලසුම්.', ta: 'பொறியாளர் கையொப்பம் மற்றும் அனுமதிக்கு தேவையான முழு வரைபடங்கள்.' },
        price: 95000,
        discountPrice: 85000,
        stock: 20,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
        attributes: 'Scope: Up to 2,500 sqft | Inclusions: Architectural, Structural, MEP, 3D Renderings | Municipal Signoff: Chartered Architect',
        badges: 'Chartered Architect',
        weight: 0
      },
      {
        name: { en: 'Modern Marine-Grade Modular Kitchen Island & Pantry (Base 12ft)', si: 'වෝටර්පෲෆ් මොඩියුලර් පැන්ට්‍රි කබඩ් (අඩි 12)', ta: 'நவீன மாடுலர் கிச்சன் பேன்ட்ரி (12 அடி)' },
        description: { en: '100% boiling waterproof marine plywood carcasses, Calacatta quartz countertops, and Austrian soft-close hardware.', si: 'වතුරට සහ වේයන්ට ඔරොත්තු දෙන ඉහළම තත්ත්වයේ පැන්ට්‍රි කබඩ් පද්ධතිය.', ta: 'நீண்ட காலம் உழைக்கும் மரைன் ப்ளைவுட் மற்றும் குவார்ட்ஸ் சமையலறை.' },
        price: 380000,
        discountPrice: 340000,
        stock: 10,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80',
        attributes: 'Carcass: 18mm Marine Plywood | Countertop: Calacatta Engineered Quartz | Hardware: Soft-Close Telescopic | Warranty: 10 Years',
        badges: '10-Year Guarantee',
        weight: 0
      }
    ],
    sampleCoupons: [
      { code: 'HOMECRAFT', discountType: 'fixed', discountValue: 15000, minOrderValue: 200000, description: 'LKR 15,000 off major architectural & modular kitchen projects' }
    ]
  },

  // 28. Beauty, Salon & Personal Care Services
  salon_personal_care: {
    id: 'salon_personal_care',
    group: 'EXPERIENCE & RENTAL',
    groupName: { en: 'Experience & Rental', si: 'අත්දැකීම් සහ කුලියට දීම්', ta: 'அனுபவம் & வாடகை' },
    name: {
      en: 'Beauty, Salon & Personal Care Services',
      si: 'රූපලාවන්‍යාගාර සහ සත්කාර සේවා (Salon & Spa)',
      ta: 'அழகு நிலையம் மற்றும் ஸ்பா சேவைகள்'
    },
    description: {
      en: 'Keratin smoothing hair treatments, 24K gold facial therapies, bridal couture styling and Ayurvedic body scrubs.',
      si: 'කෙරටින් හෙයාර් ට්‍රීට්මන්ට්, රන් ෆේෂල්, මනාලියන් හැඩගැන්වීම් සහ ස්පා සත්කාර.',
      ta: 'ஹேர் ட்ரீட்மென்ட், கோல்ட் ஃபேஷியல், மணப்பெண் அலங்காரம் மற்றும் ஸ்பா.'
    },
    iconName: 'Palette',
    defaultUnit: 'sessions',
    workflowType: 'booking',
    pricingModel: 'Tiered Service & Bridal Packages',
    inventoryModel: 'Stylist Chair & Treatment Room Calendar Slots',
    shippingOrBookingWorkflow: 'Appointment Calendar Reservation & Reminders',
    attributes: [
      { key: 'service', label: { en: 'Selected Treatment', si: 'සත්කාර වර්ගය', ta: 'சிகிச்சை வகை' }, type: 'select', options: ['Brazilian Keratin Blowout Therapy', '24K Gold Luxury Illuminating Facial', 'Bridal Hair & Makeup Couture Package', 'Shirodhara & Herbal Abhyanga Spa'] },
      { key: 'staff', label: { en: 'Preferred Senior Stylist', si: 'කැමති රූපලාවන්‍ය ශිල්පියා', ta: 'விருப்பமான நிபுணர்' }, type: 'select', options: ['Senior Master Stylist', 'Director Stylist', 'Any Available Specialist'] },
      { key: 'duration', label: { en: 'Treatment Duration', si: 'ගතවන කාලය', ta: 'நேரம்' }, type: 'select', options: ['60 Minutes Session', '90 Minutes Deluxe', '150 Minutes Full Transformation'] },
      { key: 'appointment', label: { en: 'Appointment Date & Slot', si: 'දිනය සහ වේලාව', ta: 'முன்பதிவு நேரம்' }, type: 'text', placeholder: 'e.g. Saturday 11:30 AM Slot' },
      { key: 'packages', label: { en: 'Service Addons', si: 'අමතර සත්කාර', ta: 'கூடுதல் சேவைகள்' }, type: 'select', options: ['Include Hair Spa Mask & Wash', 'Include Manicure & Pedicure', 'Standard Treatment Only'] }
    ],
    heroBadge: {
      en: 'Award-Winning Luxury Salon & Holistic Ayurvedic Sanctuary',
      si: 'ප්‍රමුඛ පෙළේ සුපිරි රූපලාවන්‍යාගාර සහ ආයුර්වේද ස්පා සත්කාර',
      ta: 'விருது பெற்ற சொகுசு அழகு நிலையம் மற்றும் ஸ்பா'
    },
    heroSlogan: {
      en: 'Brazilian Keratin Hair Couture, 24K Gold Facials & Bridal Transformations',
      si: 'මනාලියන් හැඩගැන්වීම්, කෙරටින් සත්කාර සහ සුපිරි මුහුණු සත්කාර',
      ta: 'மணப்பெண் அலங்காரம், ஹேர் ஸ்பா மற்றும் முக பொலிவு சிகிச்சைகள்'
    },
    heroSubtext: {
      en: 'Pamper yourself with world-class international hair formulations and calming traditional botanical head-to-toe rejuvenation.',
      si: 'ජාත්‍යන්තර ප්‍රමිතියේ උසස් සත්කාර සමඟින් ඔබේ රූ සපුව ඔපනංවා ගන්න.',
      ta: 'சர்வதேச தரம் வாய்ந்த அழகு சிகிச்சைகள் மூலம் உங்களை புத்துணர்ச்சியாக்குங்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-hair-couture',
        name: { en: 'Hair Smoothing & Color Couture', si: 'කෙස් සත්කාර සහ වර්ණ ගැන්වීම්', ta: 'கூந்தல் சிகிச்சை மற்றும் வண்ணம்' },
        description: { en: 'Keratin smoothing, Balayage highlights, and intense bond repair.', si: 'කෙරටින් සහ නවීන විලාසිතා කෙස් වර්ණ ගැන්වීම්.', ta: 'ஹேர் கலரிங் மற்றும் மென்மையாக்கும் சிகிச்சைகள்.' },
        image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-spa-facials',
        name: { en: 'Facials & Ayurvedic Spa Rituals', si: 'ෆේෂල් සහ ස්පා සත්කාර', ta: 'ஃபேஷியல் மற்றும் ஸ்பா சிகிச்சைகள்' },
        description: { en: 'Hydra-facials, 24K gold masks, and warm herbal oil Shirodhara.', si: 'සම පැහැපත් කරන ෆේෂල් සහ ආයුර්වේද සත්කාර.', ta: 'முக பொலிவு தரும் ஃபேஷியல் மற்றும் பாரம்பரிய மசாஜ்.' },
        image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Royal Brazilian Keratin Smoothing & Intensive Repair Treatment', si: 'බ්‍රසීලියන් කෙරටින් ස්මූතින් සත්කාරය', ta: 'பிரேசிலியன் கெரட்டின் ஹேர் ட்ரீட்மென்ட்' },
        description: { en: 'Eliminates 95% of tropical frizz, seals split ends, and delivers glass-like mirror shine that lasts up to 5 months.', si: 'කෙස් කළඹ සිනිඳු කර නිරෝගී දීප්තියක් ලබා දෙන කෙරටින් සත්කාරය.', ta: 'கூந்தலை பளபளப்பாகவும் மென்மையாகவும் மாற்றும் 5 மாதங்கள் நீடிக்கும் சிகிச்சை.' },
        price: 16500,
        discountPrice: 14500,
        stock: 40,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80',
        attributes: 'Duration: 120 Minutes | Formulation: Formaldehyde-Free Organic Keratin | Longevity: Up to 5 Months | Wash: Post-Care Kit Included',
        badges: 'Client Favorite',
        weight: 0
      },
      {
        name: { en: '24K Pure Gold Luxury Illuminating & Lymphatic Facial', si: '24K රත්තරන් මුහුණු සත්කාරය (ෆේෂල්)', ta: '24K கோல்ட் ஃபேஷியல் மற்றும் மசாஜ்' },
        description: { en: 'Deep ultrasonic pore cleansing followed by 24K gold leaf sheet application and cold jade stone contour sculpting.', si: 'සමට දීප්තිමත් රන්වන් පැහැයක් සහ තරුණ බවක් ගෙනෙන සත්කාරය.', ta: 'தங்க இலைகள் கொண்டு முகத்தை பிரகாசமாக்கும் சொகுசு ஃபேஷியல்.' },
        price: 9800,
        discountPrice: 8800,
        stock: 35,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
        attributes: 'Duration: 75 Minutes | Steps: Ultrasonic Cleansing, 24K Gold Mask, Lymphatic Drainage | Skin: Anti-Aging & Radiance',
        badges: 'VIP Glow',
        weight: 0
      }
    ],
    sampleCoupons: [
      { code: 'BEAUTY15', discountType: 'percentage', discountValue: 15, minOrderValue: 8000, description: '15% off luxury salon appointments' }
    ]
  },

  // 29. Tourism, Accommodation & Travel
  tourism_travel: {
    id: 'tourism_travel',
    group: 'EXPERIENCE & RENTAL',
    groupName: { en: 'Experience & Rental', si: 'අත්දැකීම් සහ කුලියට දීම්', ta: 'அனுபவம் & வாடகை' },
    name: {
      en: 'Tourism, Accommodation & Travel',
      si: 'සංචාරක සහ හෝටල් නවාතැන් (Tourism & Travel)',
      ta: 'சுற்றுலா மற்றும் தங்குமிடங்கள்'
    },
    description: {
      en: 'Private cloud forest boutique villas, heritage colonial bungalows, Yala 4x4 safaris and whale watching cruises.',
      si: 'සුඛෝපභෝගී විලා, ඓතිහාසික බංගලා, වනජීවී සෆාරි සහ තල්මසුන් නැරඹීමේ චාරිකා.',
      ta: 'சொகுசு வில்லாக்கள், விடுதிகள், சஃபாரி மற்றும் சுற்றுலா பயணங்கள்.'
    },
    iconName: 'Palette',
    defaultUnit: 'nights',
    workflowType: 'booking',
    pricingModel: 'Per Night / Expedition Guest Pricing',
    inventoryModel: 'Real-Time Room & Guide Calendar Booking',
    shippingOrBookingWorkflow: 'Instant Reservation Voucher & Concierge Confirmation',
    attributes: [
      { key: 'date', label: { en: 'Check-In & Check-Out Dates', si: 'පැමිණෙන සහ පිටවන දිනය', ta: 'தங்கும் தேதிகள்' }, type: 'text', placeholder: 'e.g. 15 Oct 2026 - 18 Oct 2026' },
      { key: 'guests', label: { en: 'Guest Count', si: 'සංචාරකයින් සංඛ්‍යාව', ta: 'விருந்தினர்கள்' }, type: 'select', options: ['2 Adults (Couple Suite)', 'Family (2 Adults + 2 Kids)', 'Group Private Villa (Up to 8 Guests)'] },
      { key: 'capacity', label: { en: 'Villa Suite Specification', si: 'කාමර කාණ්ඩය', ta: 'அறை வகை' }, type: 'select', options: ['Private Pool Valley Suite', 'Heritage Colonial Master Suite', 'Panoramic Mountain View Chalet'] },
      { key: 'season', label: { en: 'Seasonal Rate Tier', si: 'සෘතුමය ගාස්තු', ta: 'பருவக்கட்டணம்' }, type: 'select', options: ['Standard Season Rate', 'Peak Holiday Surcharge (Dec/Jan/Aug)', 'Resident Special Offer'] },
      { key: 'addons', label: { en: 'Curated Experiences', si: 'අමතර අත්දැකීම්', ta: 'கூடுதல் அனுபவங்கள்' }, type: 'select', options: ['Include Private Jeep Safari', 'Include High Tea & Gourmet Dinner', 'Accommodation Only'] }
    ],
    heroBadge: {
      en: 'Private Luxury Hideaways & Curated Island Expeditions',
      si: 'ශ්‍රී ලංකාවේ අලංකාර සංචාරක නවාතැන් සහ සෆාරි අත්දැකීම්',
      ta: 'சொகுசு தங்குமிடங்கள் மற்றும் அற்புதமான சுற்றுலா அனுபவங்கள்'
    },
    heroSlogan: {
      en: 'Ella Misty Mountain Cloud Villas, Galle Fort Heritage & Yala Wild Safaris',
      si: 'ඇල්ල කඳුකරයේ නිස්කලංක විලා, ගාල්ල කොටුවේ හෝටල් සහ වනජීවී චාරිකා',
      ta: 'எல்லா மலைத்தொடர் வில்லாக்கள் மற்றும் காலி கோட்டை பாரம்பரிய தங்குமிடங்கள்'
    },
    heroSubtext: {
      en: 'Hand-picked private luxury sanctuaries offering gourmet farm-to-table dining, plunge pools, and guided wildlife naturalists.',
      si: 'ස්වාභාවික සෞන්දර්යය සහ උසස් සත්කාරක සේවාවන් සමඟින් විවේකය ගතකරන්න.',
      ta: 'அமைதியான சூழலில் சுவையான உணவுகளுடன் கூடிய சொகுசு விடுதிகள்.'
    },
    sampleCategories: [
      {
        id: 'cat-boutique-villas',
        name: { en: 'Private Boutique Villas & Suites', si: 'සුඛෝපභෝගී විලා සහ නවාතැන්', ta: 'சொகுசு வில்லாக்கள்' },
        description: { en: 'Ella mountain rim plunge pools and Galle Fort colonial mansions.', si: 'පෞද්ගලික පිහිනුම් තටාක සහිත නිස්කලංක නවාතැන්.', ta: 'தனியார் நீச்சல் குளம் கொண்ட மலை மற்றும் கடற்கரை வில்லாக்கள்.' },
        image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-wildlife-expeditions',
        name: { en: 'Wildlife Safaris & Sea Cruises', si: 'වනජීවී සෆාරි සහ මුහුදු චාරිකා', ta: 'சஃபாரி மற்றும் படகு சவாரி' },
        description: { en: 'Private 4x4 leopard expeditions and Mirissa blue whale excursions.', si: 'යාල දිවියන් නැරඹීම සහ මිරිස්සේ තල්මසුන් සෙවීම.', ta: 'யாழ சிறுத்தை சஃபாரி மற்றும் திமிங்கல பார்வை படகு பயணம்.' },
        image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: 'Ella Cloud Forest Panoramic Villa Suite (Per Night / 2 Guests)', si: 'ඇල්ල ක්ලවුඩ් ෆොරස්ට් සුපිරි විලා (රාත්‍රියකට)', ta: 'எல்லா கிளவுட் பாரஸ்ட் சொகுசு வில்லா (ஒரு இரவுக்கு)' },
        description: { en: 'Perched on the cliff edge with heated infinity plunge pool, floor-to-ceiling mountain views, and private butler gourmet breakfast.', si: 'කඳු පන්තියට මුහුණලා පිහිටි පෞද්ගලික පූල් සහිත සුඛෝපභෝගී විලාව.', ta: 'மலை உச்சியில் அமைந்த நீச்சல் குளம் கொண்ட இயற்கை எழில் கொஞ்சும் அறை.' },
        price: 36000,
        discountPrice: 32000,
        stock: 8,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
        attributes: 'Occupancy: 2 Adults | Features: Heated Plunge Pool, Panoramic Deck | Meals: Champagne Breakfast Included | Cancellation: Free up to 7 Days',
        badges: 'Luxury Escape',
        weight: 0
      },
      {
        name: { en: 'Yala National Park Private 4x4 Leopard Safari Expedition', si: 'යාල ජාතික වනෝද්‍යානයේ පෞද්ගලික 4x4 සෆාරි චාරිකාව', ta: 'யாழ தேசிய பூங்கா தனிப்பட்ட 4x4 சஃபாரி பயணம்' },
        description: { en: 'Exclusive customized modified Toyota Land Cruiser with senior wildlife naturalist guide. Early park entry for leopard and elephant sightings.', si: 'පළපුරුදු වනජීවී මගපෙන්වන්නෙකු සමඟ යාල වන මැදට යන සෆාරිය.', ta: 'சிறுத்தை மற்றும் யானைகளை பார்க்க உதவும் சிறப்பு சஃபாரி ஜீப் பயணம்.' },
        price: 28500,
        discountPrice: 25000,
        stock: 12,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=800&q=80',
        attributes: 'Duration: 6 Hours (5:30 AM - 11:30 AM) | Vehicle: Private 4WD Safari Jeep (Up to 6 Guests) | Includes: Park Tracker, Binoculars, Snacks',
        badges: 'Bucket List Safari',
        weight: 0
      }
    ],
    sampleCoupons: [
      { code: 'WANDER10', discountType: 'percentage', discountValue: 10, minOrderValue: 25000, description: '10% off boutique hotel & villa stays' }
    ]
  },

  // 30. Rental & Equipment Hire
  rental_equipment: {
    id: 'rental_equipment',
    group: 'EXPERIENCE & RENTAL',
    groupName: { en: 'Experience & Rental', si: 'අත්දැකීම් සහ කුලියට දීම්', ta: 'அனுபவம் & வாடகை' },
    name: {
      en: 'Rental & Equipment Hire',
      si: 'උපකරණ සහ වාහන කුලියට දීම (Rental & Equipment)',
      ta: 'உபகரணங்கள் மற்றும் வாகன வாடகை'
    },
    description: {
      en: 'Silent diesel power generators, wedding audio line arrays, rooftop camper 4x4s, cinema cameras and industrial tools.',
      si: 'ඩීසල් ජෙනරේටර්, සවුන්ඩ් සිස්ටම්, කැම්පර් වාහන, සිනමා කැමරා සහ උපකරණ.',
      ta: 'ஜெனரேட்டர்கள், ஒலிபெருக்கி அமைப்புகள், 4x4 வாகனங்கள் மற்றும் சினிமா கேமராக்கள்.'
    },
    iconName: 'Wrench',
    defaultUnit: 'days',
    workflowType: 'booking',
    pricingModel: 'Daily / Weekly Rental Rates + Refundable Deposit',
    inventoryModel: 'Asset Serial & Return Condition Registry',
    shippingOrBookingWorkflow: 'Security Deposit Hold & Site Delivery / Return Inspection',
    attributes: [
      { key: 'rental_period', label: { en: 'Hire Duration / Days', si: 'කුලියට ගන්නා දින ගණන', ta: 'வாடகை நாட்கள்' }, type: 'select', options: ['1 Day (24 Hours)', '3 Days Weekend Special', '7 Days Weekly Rate (-15% Off)', 'Monthly Long-Term Hire'] },
      { key: 'availability', label: { en: 'Pickup or Site Delivery', si: 'ලබාගන්නා ආකාරය', ta: 'பெறும் முறை' }, type: 'select', options: ['Store Depot Self Pickup', 'Site Delivery & Operator Setup', 'Express Transport Dispatched'] },
      { key: 'deposit', label: { en: 'Security Bond / Deposit', si: 'ඇප තැන්පතුව', ta: 'வைப்புத்தொகை' }, type: 'text', placeholder: 'e.g. Refundable Bond: LKR 20,000 on Return' },
      { key: 'condition', label: { en: 'Maintenance & Fuel Policy', si: 'නඩත්තු සහ ඉන්ධන තත්ත්වය', ta: 'பராமரிப்பு நிலை' }, type: 'select', options: ['Full Tank Dispatch & Return Full', 'Unlimited Engine Operating Hours', 'Operator Accompanied'] }
    ],
    heroBadge: {
      en: 'Commercial Grade Heavy Equipment & Pro Event AV Hire Fleet',
      si: 'ව්‍යාපෘති සහ උත්සව සඳහා උසස්ම තාක්ෂණික උපකරණ කුලියට දීම',
      ta: 'தொழிற்துறை உபகரணங்கள் மற்றும் இசைக்கருவிகள் வாடகை சேவை'
    },
    heroSlogan: {
      en: 'Silent 10kVA Diesel Generators, Pro Concert Sound & 4x4 Overland Campers',
      si: 'ශබ්ද රහිත ජෙනරේටර්, ප්‍රසංග සවුන්ඩ් සිස්ටම් සහ 4x4 කැම්පර් ජීප්',
      ta: 'அமைதியான ஜெனரேட்டர்கள், இசை அமைப்புகள் மற்றும் 4x4 வாகனங்கள்'
    },
    heroSubtext: {
      en: 'Fully serviced, tested, and certified rental assets backed by on-call 24/7 backup replacement guarantees across the island.',
      si: 'ඕනෑම මොහොතක ක්‍රියාත්මක කළ හැකි පරිදි පරීක්ෂා කර සකස් කළ උපකරණ.',
      ta: '24/7 அவசர உதவி மற்றும் சிறந்த நிலையில் உள்ள வாடகை உபகரணங்கள்.'
    },
    sampleCategories: [
      {
        id: 'cat-power-generators',
        name: { en: 'Power Generation & Industrial', si: 'විදුලි ජනක යන්ත්‍ර (Generators)', ta: 'ஜெனரேட்டர்கள்' },
        description: { en: 'Silent 5kVA to 25kVA soundproof diesel generators for events and projects.', si: 'උත්සව සඳහා ශබ්දය පිටනොවන ජෙනරේටර්.', ta: 'விழாக்களுக்கு ஏற்ற சத்தமில்லாத டீசல் ஜெனரேட்டர்கள்.' },
        image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=800&q=80'
      },
      {
        id: 'cat-av-staging',
        name: { en: 'Concert Sound & Event Staging', si: 'ප්‍රසංග ශබ්ද සහ ආලෝක පද්ධති', ta: 'மேடை மற்றும் ஒலி அமைப்புகள்' },
        description: { en: 'Line array tops, dual subwoofers, wireless mics, and ambient lighting.', si: 'ප්‍රසංග සහ මංගල උත්සව සඳහා සවුන්ඩ් සිස්ටම්.', ta: 'திருமணம் மற்றும் இசை நிகழ்ச்சிகளுக்கான ஒலி அமைப்புகள்.' },
        image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80'
      }
    ],
    sampleProducts: [
      {
        name: { en: '10kVA Super Silent Diesel Generator (Daily 24-Hour Hire)', si: '10kVA සද්ද නැති ඩීසල් ජෙනරේටරය (දිනකට)', ta: '10kVA சைலண்ட் டீசல் ஜெனரேட்டர் (24 மணிநேரம்)' },
        description: { en: 'Whisper-quiet canopy (<65dB at 7m). Features automatic voltage regulation (AVR), electric start, and clean sine wave output.', si: 'මංගල උත්සව සහ කාර්යාල සඳහා ශබ්ද රහිත පිරිසිදු විදුලිය ලබාදෙන ජෙනරේටරය.', ta: 'குறைந்த சத்தம் மற்றும் நிலையான மின்சாரம் தரும் டீசல் ஜெனரேட்டர்.' },
        price: 15500,
        discountPrice: 14000,
        stock: 15,
        categoryIdx: 0,
        image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=800&q=80',
        attributes: 'Output: 10kVA / 8kW Continuous (230V Single Phase) | Fuel: Diesel (Low Consumption) | Noise: <65dB Silent Canopy | Deposit: LKR 25,000 Refundable',
        badges: 'Event Grade',
        weight: 185
      },
      {
        name: { en: 'Complete Wedding & Corporate Event Pro Audio Sound Package', si: 'මංගල උත්සව සඳහා සම්පූර්ණ ප්‍රෝ සවුන්ඩ් පැකේජය', ta: 'திருமண மற்றும் நிகழ்வுகளுக்கான முழுமையான ஒலி அமைப்பு' },
        description: { en: 'Includes 2x active 15-inch line tops, 2x 18-inch subwoofers, 4x UHF wireless mics, digital mixer, and dedicated audio engineer.', si: 'පැහැදිලි ශබ්දයක් ලබාදෙන ස්පීකර්, මයික්‍රෆෝන් සහ ශබ්ද පරිපාලක සහිත පැකේජය.', ta: 'ஸ்பீக்கர்கள், வயர்லெஸ் மைக்குகள் மற்றும் தொழில்நுட்ப வல்லுநருடன் கூடிய ஆடியோ செட்.' },
        price: 52000,
        discountPrice: 48000,
        stock: 10,
        categoryIdx: 1,
        image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
        attributes: 'Inclusions: 2 Tops, 2 Subs, 4 Wireless Mics, Sound Technician | Coverage: Up to 400 Guests | Setup Time: 2 Hours Prior',
        badges: 'Pro AV Team',
        weight: 120
      }
    ],
    sampleCoupons: [
      { code: 'HIRE10', discountType: 'percentage', discountValue: 10, minOrderValue: 20000, description: '10% off equipment & generator rentals' }
    ]
  }
};
`;

fs.writeFileSync('src/data/industry-profiles/profiles3.ts', profiles3Data);
console.log('profiles3.ts generated successfully!');
