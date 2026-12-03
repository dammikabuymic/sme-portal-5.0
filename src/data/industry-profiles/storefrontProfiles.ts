import { IndustryProfile, IndustryType, MasterIndustryGroup } from './types';
import { MASTER_INDUSTRY_GROUPS } from './masterGroups';
import { profiles1 } from './profiles1';
import { profiles2 } from './profiles2';
import { profiles3 } from './profiles3';
import {
  getRuntimeIndustryTemplate,
  registerRuntimeIndustryTemplates,
  listRuntimeIndustryTemplates,
  synthesizeIndustryProfileFromRuntime,
  synthesizeNeutralProfile
} from './runtimeRegistry';

export { registerRuntimeIndustryTemplates, listRuntimeIndustryTemplates };

const ALL_CANONICAL_PROFILES: Record<string, IndustryProfile> = {
  ...profiles1,
  ...profiles2,
  ...profiles3
};

// High-speed lightweight profile metadata registry for storefront runtime
export const STOREFRONT_INDUSTRY_METADATA: Record<string, Partial<IndustryProfile>> = {
  food_beverage: {
    id: 'food_beverage',
    group: 'FOOD & AGRICULTURE',
    name: { en: 'Food & Beverage Manufacturing', si: 'ආහාර සහ පාන නිෂ්පාදනය (Food & Beverage)', ta: 'உணவு மற்றும் பான உற்பத்தி' },
    description: { en: 'Processed foods, snacks, beverages, sauces, juices and packaged culinary pantry goods.', si: 'සකස් කළ ආහාර, කෙටි ආහාර, පාන වර්ග, සෝස්, යුෂ සහ ඇසුරුම් කළ කෑම වර්ග.', ta: 'பதப்படுத்தப்பட்ட உணவுகள், தின்பண்டங்கள், பானங்கள் மற்றும் உணவுப் பொருட்கள்.' },
    iconName: 'Utensils',
    defaultUnit: 'packs',
    workflowType: 'ecommerce'
  },
  tea_coffee: {
    id: 'tea_coffee',
    group: 'FOOD & AGRICULTURE',
    name: { en: 'Ceylon Tea & Single-Origin Coffee', si: 'ලංකා තේ සහ කෝපි (Ceylon Tea & Coffee)', ta: 'இலங்கை தேயிலை மற்றும் காபி' },
    description: { en: 'High-grown orthodox black teas, artisanal silver tips, single-estate green teas, and roasted highland Arabica coffee.', si: 'උසස් තත්ත්වයේ කළු තේ, සිල්වර් ටිප්ස්, හරිත තේ සහ බැදපු අරාබිකා කෝපි.', ta: 'உயர் தரமான கருப்பு தேநீர், சில்வர் டிப்ஸ், கிரீன் டீ மற்றும் அரபிகா காபி.' },
    iconName: 'Leaf',
    defaultUnit: 'tins',
    workflowType: 'ecommerce'
  },
  spices_condiments: {
    id: 'spices_condiments',
    group: 'FOOD & AGRICULTURE',
    name: { en: 'Spices & Condiments', si: 'කුළුබඩු සහ රසකාරක (Spices & Condiments)', ta: 'மசாலா மற்றும் நறுமணப் பொருட்கள்' },
    description: { en: 'Ceylon true cinnamon quills, black pepper, cloves, nutmeg, cardamom and traditional curry spice blends.', si: 'සැබෑ ලංකා කුරුඳු, කළු ගම්මිරිස්, කරාබුනැටි, සාදික්කා, එනසාල් සහ තුනපහ මිශ්‍රණ.', ta: 'இலங்கை கறுவாப்பட்டை, கருப்பு மிளகு, கிராம்பு மற்றும் பாரம்பரிய மசாலா தூள்.' },
    iconName: 'Sprout',
    defaultUnit: 'g',
    workflowType: 'ecommerce',
    pricingModel: 'Weight & Grade Specification Matrix',
    inventoryModel: 'Batch Quarantine & Essential Oil Certification',
    shippingOrBookingWorkflow: 'Desiccant-Protected Vacuum Courier Pack',
    heroBadge: { en: 'Geographical Indication (GI) Certified Ceylon Spices', si: 'භූගෝලීය දර්ශක (GI) සහතික ලත් සැබෑ ලාංකේය කුළුබඩු', ta: 'சான்றளிக்கப்பட்ட உண்மையான இலங்கை பாரம்பரிய மசாலா' },
    heroSlogan: { en: 'Alba Grade Ceylon Cinnamon, Hand-Harvested Peppercorns & Heritage Curry Blends', si: 'සුවඳැති සැබෑ ලංකා කුරුඳු සහ ප්‍රමිතියෙන් උසස් කුළුබඩු', ta: 'உலகப் புகழ்பெற்ற இலங்கை கறுவா மற்றும் வாசனை திரவியங்கள்' },
    heroSubtext: { en: 'Direct from smallholder regenerative forest gardens in Matale and Kandy with ultra-low coumarin and maximum essential oils.', si: 'මාතලේ සහ මහනුවර වතුවලින් සෘජුවම ලබාගන්නා උසස්ම ප්‍රමිතියේ කුළුබඩු.', ta: 'மாத்தளை மற்றும் கண்டி தோட்டங்களில் இருந்து பெறப்பட்ட மிக உயர்ந்த தரமான பொருட்கள்.' }
  },
  coconut_products: {
    id: 'coconut_products',
    group: 'FOOD & AGRICULTURE',
    name: { en: 'Coconut & Desiccated Kernels', si: 'පොල් සහ ආශ්‍රිත නිෂ්පාදන', ta: 'தேங்காய் மற்றும் தேங்காய் பொருட்கள்' },
    description: { en: 'Extra virgin coconut oil, coconut flour, coconut milk powder, desiccated coconut & treacle.', si: 'වර්ජින් පොල්තෙල්, පොල් පිටි, පොල් කිරි පිටි, සහ පොල් පැණි.', ta: 'தேங்காய் எண்ணெய், தேங்காய் மாவு, தேங்காய்ப்பால் மற்றும் தேங்காய் தின்பண்டங்கள்.' },
    iconName: 'CircleDot',
    defaultUnit: 'bottles',
    workflowType: 'ecommerce'
  },
  agricultural_products: {
    id: 'agricultural_products',
    group: 'FOOD & AGRICULTURE',
    name: { en: 'Agricultural Harvest & Seedlings', si: 'කෘෂිකාර්මික අස්වැන්න සහ බීජ පැළ', ta: 'விவசாய உற்பத்தி மற்றும் விதைகள்' },
    description: { en: 'Fresh highland vegetables, heirloom rice, tropical fruit crates, certified organic seed varieties.', si: 'නැවුම් එළවළු, පාරම්පරික සහල්, පලතුරු සහ සහතිකලත් කාබනික බීජ වර්ග.', ta: 'புதிய காய்கறிகள், பாரம்பரிய அரிசி வகைகள் மற்றும் விதைகள்.' },
    iconName: 'Tractor',
    defaultUnit: 'kg',
    workflowType: 'ecommerce'
  },
  organic_natural: {
    id: 'organic_natural',
    group: 'FOOD & AGRICULTURE',
    name: { en: 'Certified Organic & Natural Foods', si: 'සහතික කළ කාබනික සහ ස්වභාවික ආහාර', ta: 'இயற்கை மற்றும் ஆர்கானிக் உணவுகள்' },
    description: { en: 'Certified pesticide-free superfoods, moringa leaf powder, bees honey, dehydrated jackfruit & herbal teas.', si: 'වස විස නැති මුරුංගා කුඩු, මී පැණි, විජලනය කළ කොස් සහ ඖෂධීය පාන වර්ග.', ta: 'முருங்கை இலை பொடி, இயற்கை தேன், பலாப்பழம் மற்றும் மூலிகை உணவுகள்.' },
    iconName: 'LeafyGreen',
    defaultUnit: 'packs',
    workflowType: 'ecommerce'
  },
  bakery_confectionery: {
    id: 'bakery_confectionery',
    group: 'FOOD & AGRICULTURE',
    name: { en: 'Bakery & Artisan Confectionery', si: 'බේකරි සහ රසකැවිලි නිෂ්පාදන', ta: 'பேக்கரி மற்றும் இனிப்பு வகைகள்' },
    description: { en: 'Sourdough loaves, Ceylon jaggery cookies, cashew milk chocolates, rich butter cakes and festive hampers.', si: 'පැණි කුකීස්, කජු චොකලට්, බටර් කේක් සහ රසවත් උත්සව තෑගි.', ta: 'கேக்குகள், பிஸ்கட்டுகள், சாக்லேட்டுகள் மற்றும் பாரம்பரிய இனிப்புகள்.' },
    iconName: 'Cake',
    defaultUnit: 'boxes',
    workflowType: 'ecommerce'
  },
  apparel_fashion: {
    id: 'apparel_fashion',
    group: 'FASHION & ARTISAN',
    name: { en: 'Batik & Sustainable Fashion Apparel', si: 'බතික් සහ ඇඟලුම් විලාසිතා', ta: 'பாரம்பரிய பாடிக் மற்றும் ஆடைகள்' },
    description: { en: 'Handcrafted artisan wax batik shirts, linen resort wear, handloom cotton saris, ethical streetwear.', si: 'අතින් නිමවූ බතික් කමිස, ලිනන් ඇඳුම්, අත්යන්ත්‍ර සාරි සහ විලාසිතා ඇඟලුම්.', ta: 'கையால் செய்யப்பட்ட பாடிக் சட்டைகள், லினன் ஆடைகள் மற்றும் கைத்தறி சேலைகள்.' },
    iconName: 'Shirt',
    defaultUnit: 'pcs',
    workflowType: 'ecommerce'
  },
  footwear_leather: {
    id: 'footwear_leather',
    group: 'FASHION & ARTISAN',
    name: { en: 'Footwear & Handcrafted Leather Goods', si: 'පාවහන් සහ සම් භාණ්ඩ', ta: 'காலணிகள் மற்றும் தோல் பொருட்கள்' },
    description: { en: 'Full-grain leather formal brogues, handmade sandals, genuine leather belts, travel duffels and wallets.', si: 'සම් පාවහන්, සෙරෙප්පු, සම් පටි, පසුම්බි සහ සංචාරක බෑග්.', ta: 'தோல் காலணிகள், செருப்புகள், பணப்பைகள் மற்றும் பயண பைகள்.' },
    iconName: 'Footprints',
    defaultUnit: 'pairs',
    workflowType: 'ecommerce'
  },
  jewellery_accessories: {
    id: 'jewellery_accessories',
    group: 'FASHION & ARTISAN',
    name: { en: 'Ceylon Gems & Fine Jewellery', si: 'මැණික් සහ ස්වර්ණාභරණ', ta: 'ரத்தினங்கள் மற்றும் நகைகள்' },
    description: { en: 'Natural unheated Ceylon blue sapphires, padparadscha, 18K solid gold rings, 925 sterling silver filigree pendants.', si: 'ස්වභාවික ලංකා නිල් මැණික්, කැරට් 18 රන් මුදු සහ රිදී ආභරණ.', ta: 'இலங்கை நீல மாணிக்கங்கள், 18K தங்க மோதிரங்கள் மற்றும் வெள்ளி நகைகள்.' },
    iconName: 'Sparkles',
    defaultUnit: 'pcs',
    workflowType: 'ecommerce'
  },
  handicrafts_artisan: {
    id: 'handicrafts_artisan',
    group: 'FASHION & ARTISAN',
    name: { en: 'Traditional Handicrafts & Cultural Artifacts', si: 'සාම්ප්‍රදායික අත්කම් භාණ්ඩ', ta: 'பாரம்பரிய கைவினைப் பொருட்கள்' },
    description: { en: 'Hand-carved masks, polished coconut shell homeware, brass oil lamps, rush and reed woven baskets.', si: 'වෙස්මුහුණු, පොල්කටු නිමැවුම්, පිත්තල පහන් සහ පන් කූඩ.', ta: 'மர வேலைப்பாடுகள், பித்தளை விளக்குகள் மற்றும் கைவினைப் பொருட்கள்.' },
    iconName: 'Palette',
    defaultUnit: 'items',
    workflowType: 'ecommerce'
  },
  beauty_cosmetics: {
    id: 'beauty_cosmetics',
    group: 'CONSUMER PRODUCTS',
    name: { en: 'Ayurvedic Beauty & Natural Cosmetics', si: 'ආයුර්වේද රූපලාවන්‍ය සහ ආලේපන', ta: 'ஆயுர்வேத அழகுசாதன பொருட்கள்' },
    description: { en: 'Cold-pressed virgin coconut serums, sandalwood facial clay, turmeric brightening scrub, herbal body lotions.', si: 'සඳුන් මුහුණු ආලේපන, කහ බොඩි ස්ක්‍රබ් සහ ඖෂධීය රූපලාවන්‍ය නිශ්පාදන.', ta: 'சந்தன ஃபேஸ் பேக், மஞ்சள் ஸ்க்ரப் மற்றும் மூலிகை கிரீம்கள்.' },
    iconName: 'Flower2',
    defaultUnit: 'bottles',
    workflowType: 'ecommerce'
  },
  health_wellness: {
    id: 'health_wellness',
    group: 'CONSUMER PRODUCTS',
    name: { en: 'Ayurvedic Health & Wellness Remedies', si: 'ආයුර්වේද සෞඛ්‍ය සහ සුවතා නිෂ්පාදන', ta: 'ஆயுர்வேத ஆரோக்கிய தயாரிப்புகள்' },
    description: { en: 'Ashwagandha herbal extracts, therapeutic massage oils, herbal balms, immune booster elixirs.', si: 'අශ්වගන්ධි සාරය, ඖෂධීය සම්බාහන තෙල්, තෛල සහ ප්‍රතිශක්තිකරණ පාන වර්ග.', ta: 'அஸ்வகந்தா மூலிகை சாறுகள், மசாஜ் எண்ணெய்கள் மற்றும் தைலங்கள்.' },
    iconName: 'Activity',
    defaultUnit: 'bottles',
    workflowType: 'ecommerce'
  },
  home_kitchen: {
    id: 'home_kitchen',
    group: 'CONSUMER PRODUCTS',
    name: { en: 'Home Living & Kitchen Essentials', si: 'ගෘහ උපකරණ සහ මුළුතැන්ගෙයි භාණ්ඩ', ta: 'வீட்டு உபயோக பொருட்கள்' },
    description: { en: 'Clay cookware, cast iron pans, stainless steel kitchen sets, water filters, table linens.', si: 'මැටි වළං, වානේ භාජන, වතුර ෆිල්ටර් සහ කෑම මේස රෙදි.', ta: 'மண் பானைகள், இரும்பு பாத்திரங்கள் மற்றும் சமையலறை பொருட்கள்.' },
    iconName: 'Home',
    defaultUnit: 'sets',
    workflowType: 'ecommerce'
  },
  furniture_interior: {
    id: 'furniture_interior',
    group: 'CONSUMER PRODUCTS',
    name: { en: 'Teak Furniture & Interior Design', si: 'තේක්ක ගෘහභාණ්ඩ සහ අභ්‍යන්තර නිර්මාණ', ta: 'மர தளபாடங்கள் & உட்புற வடிவமைப்பு' },
    description: { en: 'Solid Ceylon teak dining tables, ergonomic lounge chairs, carved beds, custom wardrobes.', si: 'තේක්ක කෑම මේස, පුටු, ඇඳන් සහ කබඩ්.', ta: 'தேக்கு மேசைகள், நாற்காலிகள், கட்டில்கள் மற்றும் அலமாரிகள்.' },
    iconName: 'Armchair',
    defaultUnit: 'units',
    workflowType: 'quote'
  },
  electronics_appliances: {
    id: 'electronics_appliances',
    group: 'CONSUMER PRODUCTS',
    name: { en: 'Electronics & Smart Home Appliances', si: 'ඉලෙක්ට්‍රොනික සහ ස්මාර්ට් ගෘහ උපකරණ', ta: 'மின்னணு சாதனங்கள் & வீட்டு உபகரணங்கள்' },
    description: { en: 'Inverter air conditioners, smart refrigerators, induction cookers, high-efficiency washing machines.', si: 'ඉන්වර්ටර් වායුසමීකරණ, ශීතකරණ, රෙදි සෝදන යන්ත්‍ර.', ta: 'ஏர் கண்டிஷனர்கள், குளிர்சாதன பெட்டிகள் மற்றும் சலவை இயந்திரங்கள்.' },
    iconName: 'Tv',
    defaultUnit: 'units',
    workflowType: 'ecommerce'
  },
  computer_mobile: {
    id: 'computer_mobile',
    group: 'CONSUMER PRODUCTS',
    name: { en: 'Computers, Mobile & IT Gadgets', si: 'පරිගණක සහ ජංගම දුරකථන උපාංග', ta: 'கணினிகள் மற்றும் மொபைல் சாதனங்கள்' },
    description: { en: 'Business laptops, smartphones, custom gaming desktops, mechanical keyboards, audio accessories.', si: 'ලැප්ටොප්, ස්මාර්ට්ෆෝන්, කීබෝඩ් සහ හෙඩ්ෆෝන්.', ta: 'மடிக்கணினிகள், ஸ்மார்ட்போன்கள் மற்றும் கணினி பாகங்கள்.' },
    iconName: 'Smartphone',
    defaultUnit: 'units',
    workflowType: 'ecommerce'
  },
  hardware_building: {
    id: 'hardware_building',
    group: 'TRADE & INDUSTRIAL',
    name: { en: 'Hardware & Construction Building Materials', si: 'දෘඩාංග සහ ගොඩනැගිලි ද්‍රව්‍ය', ta: 'கட்டுமான பொருட்கள் & ஹார்ட்வேர்' },
    description: { en: 'Portland cement, deformed steel bars, power tools, sanitary fittings, roofing sheets.', si: 'සිමෙන්ති, වානේ කම්බි, විදුලි මෙවලම් සහ නානකාමර උපාංග.', ta: 'சிமெண்ட், இரும்பு கம்பிகள், கருவிகள் மற்றும் குழாய் உபகரணங்கள்.' },
    iconName: 'Wrench',
    defaultUnit: 'units',
    workflowType: 'ecommerce'
  },
  automotive_parts: {
    id: 'automotive_parts',
    group: 'TRADE & INDUSTRIAL',
    name: { en: 'Automotive Parts & Motor Spares', si: 'මෝටර් රථ අමතර කොටස්', ta: 'வாகன உதிரி பாகங்கள்' },
    description: { en: 'Brake pads, suspension bushings, synthetic engine oils, alloy wheels, LED headlight bulbs.', si: 'බ්‍රේක් පෑඩ්, එන්ජින් ඔයිල්, ඇලෝයි වීල් සහ ලයිට්.', ta: 'பிரேக் பேட்கள், எஞ்சின் எண்ணெய் மற்றும் வாகன உதிரி பாகங்கள்.' },
    iconName: 'Car',
    defaultUnit: 'units',
    workflowType: 'ecommerce'
  },
  wholesale_distribution: {
    id: 'wholesale_distribution',
    group: 'TRADE & INDUSTRIAL',
    name: { en: 'Wholesale FMCG & Bulk Distribution', si: 'තොග වෙළඳාම සහ බෙදාහැරීම්', ta: 'மொத்த விற்பனை மற்றும் விநியோகம்' },
    description: { en: 'Palletized sugar bags, edible cooking oils, bulk rice sacks, commercial cleaning detergents.', si: 'සීනි මිටි, තෙල් බැරල්, සහල් මලු සහ ක්ලීනර් වර්ග.', ta: 'சர்க்கரை, சமையல் எண்ணெய், அரிசி மூடைகள் மற்றும் மொத்த பொருட்கள்.' },
    iconName: 'Boxes',
    defaultUnit: 'crates',
    workflowType: 'ecommerce'
  },
  industrial_machinery: {
    id: 'industrial_machinery',
    group: 'TRADE & INDUSTRIAL',
    groupName: { en: 'Trade & Industrial', si: 'වෙළඳ සහ කාර්මික', ta: 'வர்த்தகம் & தொழில்துறை' },
    name: {
      en: 'Industrial Machinery & Equipment Manufacturing',
      si: 'කාර්මික යන්ත්‍රෝපකරණ සහ උපකරණ නිෂ්පාදනය',
      ta: 'தொழில்துறை இயந்திரங்கள் மற்றும் உபகரண உற்பத்தி'
    },
    description: {
      en: 'General & special-purpose machinery, fabricated metal products & tooling, and CAD engineering consultancy.',
      si: 'සාමාන්‍ය හා විශේෂිත කාර්මික යන්ත්‍රෝපකරණ, ලෝහ නිමැවුම්, සහ CAD ඉංජිනේරු සේවා.',
      ta: 'பொது & சிறப்பு இயந்திரங்கள், உலோக தயாரிப்புகள் மற்றும் பொறியியல் வடிவமைப்பு.'
    },
    iconName: 'Factory',
    defaultUnit: 'units',
    workflowType: 'quote',
    pricingModel: 'Technical Specification RFQ, Custom Fabrication & Unit Matrix',
    inventoryModel: 'Serial-Tracked Machinery Stock, Fabrication Job Orders & Bill of Materials',
    shippingOrBookingWorkflow: 'Heavy Freight Crane / Low-Bed Logistics & On-Site Commissioning'
  },
  printing_promotional: {
    id: 'printing_promotional',
    group: 'CUSTOM & COMMERCIAL PRODUCTION',
    name: { en: 'Commercial Printing & Packaging Solutions', si: 'වාණිජ මුද්‍රණ සහ ඇසුරුම් විසඳුම්', ta: 'அச்சு மற்றும் பேக்கேஜிங் தீர்வுகள்' },
    description: { en: 'Custom duplex cartons, vinyl display banners, foil business cards, branded corporate merchandise.', si: 'පෙට්ටි ඇසුරුම්, බැනර්, කාඩ්පත් සහ ප්‍රවර්ධන ද්‍රව්‍ය.', ta: 'அட்டை பெட்டிகள், பதாகைகள் மற்றும் வணிக அச்சு வேலைகள்.' },
    iconName: 'Printer',
    defaultUnit: 'jobs',
    workflowType: 'quote'
  },
  flowers_gifts: {
    id: 'flowers_gifts',
    group: 'RETAIL & OCCASION',
    name: { en: 'Fresh Flower Bouquets & Gift Hampers', si: 'නැවුම් මල් සහ තෑගි පාර්සල්', ta: 'பூங்கொத்துகள் மற்றும் பரிசு தொகுப்புகள்' },
    description: { en: 'Upcountry fresh rose bouquets, exotic orchids, gourmet chocolate hampers, celebration gift boxes.', si: 'රෝස මල්, ඕකිඩ්, චොකලට් සහ උත්සව තෑගි පෙට්ටි.', ta: 'ரோஜா மலர் கொத்துகள், சாக்லேட் பரிசுகள் மற்றும் விழா தொகுப்புகள்.' },
    iconName: 'Gift',
    defaultUnit: 'arrangements',
    workflowType: 'ecommerce'
  },
  pet_products: {
    id: 'pet_products',
    group: 'RETAIL & OCCASION',
    name: { en: 'Pet Care, Premium Nutrition & Accessories', si: 'සුරතල් සතුන්ගේ ආහාර සහ උපාංග', ta: 'செல்லப்பிராணி உணவுகள் மற்றும் பராமரிப்பு' },
    description: { en: 'Nutritionally balanced dog kibble, cat grooming supplies, anti-tick collars, travel pet carriers.', si: 'සුනඛ ආහාර, බළල් ආහාර, බෙහෙත් කරපටි සහ කූඩු.', ta: 'நாய் உணவுகள், பூனை பராமரிப்பு மற்றும் உபகரணங்கள்.' },
    iconName: 'PawPrint',
    defaultUnit: 'packs',
    workflowType: 'ecommerce'
  },
  education_training: {
    id: 'education_training',
    group: 'PROFESSIONAL & LOCAL SERVICES',
    name: { en: 'Education, Tuition & Professional Courses', si: 'අධ්‍යාපනය, උපකාරක පන්ති සහ පාඨමාලා', ta: 'கல்வி, பயிற்சி மற்றும் தொழில்முறை படிப்புகள்' },
    description: { en: 'G.C.E. A/L Cambridge science masterclasses, software engineering bootcamps, spoken English workshops.', si: 'උසස් පෙළ විද්‍යා පන්ති, තොරතුරු තාක්ෂණ පාඨමාලා සහ ඉංග්‍රීසි වැඩමුළු.', ta: 'பல்கலைக்கழக நுழைவு பயிற்சிகள் மற்றும் கணினி வகுப்புகள்.' },
    iconName: 'GraduationCap',
    defaultUnit: 'courses',
    workflowType: 'booking'
  },
  professional_services: {
    id: 'professional_services',
    group: 'PROFESSIONAL & LOCAL SERVICES',
    name: { en: 'Legal, Corporate & Accounting Consulting', si: 'නීති, ආයතනික සහ ගිණුම්කරණ උපදේශන', ta: 'சட்ட மற்றும் கணக்கியல் ஆலோசனைகள்' },
    description: { en: 'Company incorporation packages, trademark IP filing, monthly book-keeping, corporate tax compliance.', si: 'සමාගම් ලියාපදිංචිය, වෙළඳ ලකුණු, ගිණුම් තැබීම සහ බදු උපදේශන.', ta: 'நிறுவன பதிவு, வரி ஆலோசனை மற்றும் தணிக்கை சேவைகள்.' },
    iconName: 'Briefcase',
    defaultUnit: 'consultations',
    workflowType: 'quote'
  },
  repair_technical: {
    id: 'repair_technical',
    group: 'PROFESSIONAL & LOCAL SERVICES',
    name: { en: 'Electronics & Technical Appliance Repairs', si: 'ඉලෙක්ට්‍රොනික සහ තාක්ෂණික අලුත්වැඩියා', ta: 'மின்னணு பழுதுபார்ப்பு சேவைகள்' },
    description: { en: 'Laptop motherboard diagnostics, mobile screen replacement, CCTV security installation, inverter maintenance.', si: 'ලැප්ටොප්, දුරකථන, සීසීටීවී කැමරා සහ ඉන්වර්ටර් අලුත්වැඩියාව.', ta: 'மடிக்கணினி, செல்போன் மற்றும் சிசிடிவி பழுது நீக்கம்.' },
    iconName: 'Cpu',
    defaultUnit: 'repairs',
    workflowType: 'booking'
  },
  construction_home: {
    id: 'construction_home',
    group: 'PROFESSIONAL & LOCAL SERVICES',
    name: { en: 'Home Construction & Civil Contracting', si: 'නිවාස ඉදිකිරීම් සහ කොන්ත්‍රාත් සේවා', ta: 'வீட்டு கட்டுமானம் & ஒப்பந்த சேவைகள்' },
    description: { en: 'Architectural blueprint drafting, residential structural masonry, plumbing, electrical installation.', si: 'ගෘහ නිර්මාණ සැළසුම්, ගොඩනැගිලි ඉදිකිරීම්, ජලනල සහ විදුලි වැඩ.', ta: 'கட்டிட வரைபடங்கள், மேசன் வேலை மற்றும் மின்சார இணைப்புகள்.' },
    iconName: 'Building',
    defaultUnit: 'projects',
    workflowType: 'quote'
  },
  salon_personal_care: {
    id: 'salon_personal_care',
    group: 'EXPERIENCE & RENTAL',
    name: { en: 'Salon Styling & Personal Wellness Spa', si: 'රූපලාවන්‍යාගාර සහ සුවතා සම්බාහන මධ්‍යස්ථාන', ta: 'அழகு நிலையங்கள் & ஸ்பா சேவைகள்' },
    description: { en: 'Bridal dressing packages, botanical keratin hair botox, aromatherapy massages, luxury facials.', si: 'මනාලියන් හැඩගැන්වීම, කොණ්ඩ මෝස්තර, සම්බාහන සහ ෆේෂල් සත්කාර.', ta: 'மணப்பெண் அலங்காரம், ஹேர் ஸ்பா மற்றும் முக பராமரிப்பு.' },
    iconName: 'Scissors',
    defaultUnit: 'sessions',
    workflowType: 'booking'
  },
  tourism_travel: {
    id: 'tourism_travel',
    group: 'EXPERIENCE & RENTAL',
    name: { en: 'Boutique Villa Stays & Island Eco-Tours', si: 'සංචාරක හෝටල් සහ විනෝද චාරිකා', ta: 'சுற்றுலா & தங்குமிட முன்பதிவு' },
    description: { en: 'Ella mountain view luxury villas, Sigiriya safari excursions, private surf lessons, cultural temple tours.', si: 'ඇල්ල කඳුකර හෝටල්, සෆාරි චාරිකා, සර්ෆින් පුහුණු සහ සංස්කෘතික චාරිකා.', ta: 'சொகுசு வில்லாக்கள், சஃபாரி மற்றும் இயற்கை உலா முன்பதிவு.' },
    iconName: 'Compass',
    defaultUnit: 'nights',
    workflowType: 'booking'
  },
  rental_equipment: {
    id: 'rental_equipment',
    group: 'EXPERIENCE & RENTAL',
    name: { en: 'Machinery, Tools & Event Rentals', si: 'යන්ත්‍රෝපකරණ සහ උත්සව භාණ්ඩ කුලියට දීම', ta: 'இயந்திரங்கள் மற்றும் விழா உபகரண வாடகை' },
    description: { en: 'Concrete mixers, scaffolding towers, commercial sound systems, wedding marquees, portable generators.', si: 'කොන්ක්‍රීට් මික්සර්, මඟුල් මඩු, ශබ්ද විකාශන යන්ත්‍ර සහ ජෙනරේටර්.', ta: 'கட்டுமான இயந்திரங்கள், ஒலி பெருக்கிகள் மற்றும் விழா பந்தல் வாடகை.' },
    iconName: 'Hammer',
    defaultUnit: 'days',
    workflowType: 'booking'
  }
};

// Aliases
const ALIAS_MAP: Record<string, string> = {
  agri_organic: 'spices_condiments',
  fashion_apparel: 'apparel_fashion',
  handicraft_arts: 'handicrafts_artisan',
  health_beauty: 'beauty_cosmetics',
  electronics_home: 'electronics_appliances',
  hardware_industry: 'hardware_building',
  services_pro: 'professional_services',
  printing_packaging: 'printing_promotional',
  automotive_industrial: 'automotive_parts',
  coconut_oil: 'coconut_products',
  confectionery_bakery: 'bakery_confectionery',
  ayurveda_herbal: 'health_wellness',
  fruits_vegetables: 'agricultural_products',
  gems_jewellery: 'jewellery_accessories'
};

/**
 * Fast synchronous profile getter for storefront runtime.
 * Guarantees zero download of massive sample products / categories for inactive profiles.
 */
export function getIndustryProfile(industryId?: string): IndustryProfile {
  const reqId = industryId || 'spices_condiments';
  const resolvedId = industryId ? (ALIAS_MAP[industryId] || industryId) : 'spices_condiments';

  const runtimeTmpl = getRuntimeIndustryTemplate(reqId) || getRuntimeIndustryTemplate(resolvedId);
  const canonical = ALL_CANONICAL_PROFILES[resolvedId] || ALL_CANONICAL_PROFILES[reqId];
  const meta = STOREFRONT_INDUSTRY_METADATA[resolvedId] || STOREFRONT_INDUSTRY_METADATA[reqId];

  if (runtimeTmpl) {
    const base = canonical || meta || synthesizeNeutralProfile(reqId);
    return synthesizeIndustryProfileFromRuntime(runtimeTmpl, base);
  }

  if (!canonical && !meta) {
    return synthesizeNeutralProfile(reqId);
  }

  const effectiveMeta = meta || {};
  return {
    id: reqId as IndustryType,
    group: (canonical?.group || effectiveMeta.group || 'FOOD & AGRICULTURE') as any,
    groupName: canonical?.groupName || effectiveMeta.groupName || { en: 'Commerce & Retail', si: 'වෙළඳ සහ සේවා', ta: 'வணிகம் & சில்லறை' },
    name: canonical?.name || effectiveMeta.name || { en: resolvedId.replace(/_/g, ' '), si: resolvedId, ta: resolvedId },
    description: canonical?.description || effectiveMeta.description || { en: 'Curated catalog', si: 'විශේෂ එකතුව', ta: 'சிறந்த தொகுப்பு' },
    iconName: canonical?.iconName || effectiveMeta.iconName || 'ShoppingBag',
    defaultUnit: canonical?.defaultUnit || effectiveMeta.defaultUnit || 'Unit',
    workflowType: canonical?.workflowType || effectiveMeta.workflowType || 'ecommerce',
    pricingModel: canonical?.pricingModel || effectiveMeta.pricingModel || 'Fixed Unit Price',
    inventoryModel: canonical?.inventoryModel || effectiveMeta.inventoryModel || 'Standard Inventory',
    shippingOrBookingWorkflow: canonical?.shippingOrBookingWorkflow || effectiveMeta.shippingOrBookingWorkflow || 'Standard Delivery',
    attributes: canonical?.attributes || effectiveMeta.attributes || [],
    heroBadge: canonical?.heroBadge || effectiveMeta.heroBadge || {
      en: `Verified ${String(canonical?.name?.en || effectiveMeta.name?.en || resolvedId.replace(/_/g, ' '))}`,
      si: `සහතිකලත් ප්‍රමිතිය`,
      ta: `சான்றளிக்கப்பட்ட தரம்`
    },
    heroSlogan: canonical?.heroSlogan || effectiveMeta.heroSlogan || {
      en: `Quality ${String(canonical?.name?.en || effectiveMeta.name?.en || resolvedId.replace(/_/g, ' '))} & Islandwide Service`,
      si: `විශ්වාසනීය නිෂ්පාදන සහ සේවා`,
      ta: `நம்பகமான தயாரிப்புகள் மற்றும் சேவைகள்`
    },
    heroSubtext: canonical?.heroSubtext || effectiveMeta.heroSubtext || (
      canonical?.description || effectiveMeta.description || {
        en: 'Authentic selection with verified quality assurance and prompt delivery.',
        si: 'උසස් තත්ත්වයේ නිෂ්පාදන දිවයින පුරා බෙදාහැරීම.',
        ta: 'உயர்தர தயாரிப்புகள் மற்றும் விரைவான விநியோகம்.'
      }
    ),
    sampleCategories: canonical?.sampleCategories || effectiveMeta.sampleCategories || [
      {
        id: `cat-${resolvedId}-1`,
        name: { en: 'Featured Collection', si: 'ප්‍රධාන එකතුව', ta: 'சிறந்த தயாரிப்புகள்' },
        description: { en: 'Handpicked products', si: 'තෝරාගත් භාණ්ඩ', ta: 'தேர்ந்தெடுக்கப்பட்ட பொருட்கள்' },
        image: '/images/placeholder-product.svg'
      }
    ],
    sampleProducts: canonical?.sampleProducts || effectiveMeta.sampleProducts || [],
    sampleCoupons: canonical?.sampleCoupons || effectiveMeta.sampleCoupons || []
  };
}

export function getMasterGroupForIndustry(industryId?: string): MasterIndustryGroup | undefined {
  const profile = getIndustryProfile(industryId);
  return MASTER_INDUSTRY_GROUPS.find(g => g.id === profile.group);
}
