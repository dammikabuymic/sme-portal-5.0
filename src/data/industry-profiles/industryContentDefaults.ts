import { LocalizedString } from '../../types';
import { IndustryType } from './types';
import { STOREFRONT_INDUSTRY_METADATA } from './storefrontProfiles';
import { getRuntimeIndustryTemplate } from './runtimeRegistry';

export interface IndustryContentDefaults {
  title: LocalizedString;
  tagline: LocalizedString;
  description: LocalizedString;
  heroBannerImage: string;
  heroBadge: LocalizedString;
  heroSlogan: LocalizedString;
  heroSubtext: LocalizedString;
  heroBtnPrimary: LocalizedString;
  heroBtnSecondary: LocalizedString;
  homePromoBannerTag: LocalizedString;
  homePromoBannerTitle: LocalizedString;
  homePromoBannerSubtitle: LocalizedString;
  homePromoBannerBtnText: LocalizedString;
  homePromoBannerImg: string;
  trustPillars: {
    id: string;
    icon: string;
    title: LocalizedString;
    desc: LocalizedString;
  }[];
  aboutTitle: LocalizedString;
  aboutPageTag: LocalizedString;
  aboutFocusDesc: LocalizedString;
  aboutText: LocalizedString;
  aboutImage: string;
  aboutImageUrl?: string;
  aboutAward1Title: LocalizedString;
  aboutAward1Desc: LocalizedString;
  aboutAward2Title: LocalizedString;
  aboutAward2Desc: LocalizedString;
  contactWelcomeTag: LocalizedString;
  contactGreetingTitle: LocalizedString;
  contactGreetingDesc: LocalizedString;
  contactAddress: string;
  contactPhone: string;
  contactEmail: string;
  contactHours: string;
  heroSlides?: any[];
}

const CONTENT_ALIAS_MAP: Record<string, string> = {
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

export const INDUSTRY_CONTENT_DEFAULTS: Record<string, IndustryContentDefaults> = {
  // 1. Food & Beverage Manufacturing
  food_beverage: {
    title: { en: 'Lanka Gourmet Foods & Beverages', si: 'ලංකා රසබර ආහාර සහ පාන', ta: 'லங்கா உணவு மற்றும் பானங்கள்' },
    tagline: { en: 'Pure Artisan Culinary Craft', si: 'නැවුම් රසවත් නිමැවුම', ta: 'சுவையான உணவு தயாரிப்பு' },
    description: { en: 'Processed tropical foods, fresh fruit nectars, gourmet chutneys, savory snacks and pantry delicacies crafted with island ingredients.', si: 'නැවුම් පලතුරු යුෂ, රසවත් චට්නි, කෙටි ආහාර සහ ඇසුරුම් කළ කෑම වර්ග.', ta: 'இயற்கையான பழச்சாறுகள் மற்றும் சுவையான உணவுப் பொருட்கள்.' },
    heroBannerImage: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&q=80&w=1200',
    heroBadge: { en: 'HACCP & ISO-22000 Certified Food Manufacturing', si: 'HACCP සහ ISO-22000 තත්ත්ව සහතිකලත් ආහාර නිෂ්පාදනය', ta: 'HACCP & ISO தரச்சான்று பெற்ற உணவு உற்பத்தி' },
    heroSlogan: { en: 'Tropical Fruit Nectars, Gourmet Chutneys & Pure Island Pantry Treats', si: 'නැවුම් පළතුරු බීම, රසවත් අච්චාරු සහ දේශීය කෙටි ආහාර', ta: 'இலங்கையின் பாரம்பரிய சுவையான உணவுகள் மற்றும் பானங்கள்' },
    heroSubtext: { en: 'Crafted in small batches with farm-fresh passion fruit, woodapple, mango, and authentic spices without artificial preservatives.', si: 'කල්තබාගන්නා රසායනික ද්‍රව්‍ය නොමැතිව නැවුම් පළතුරු සහ කුළුබඩු වලින් පිළියෙල කර ඇත.', ta: 'செயற்கை இரசாயனங்கள் அற்ற புதிய பழங்கள் மற்றும் நறுமணப் பொருட்களால் ஆனது.' },
    heroBtnPrimary: { en: 'Explore Gourmet Pantry', si: 'ආහාර නිෂ්පාදන බලන්න', ta: 'உணவு வகைகளை பார்க்க' },
    heroBtnSecondary: { en: 'Our Kitchen Story', si: 'අපේ කතාව', ta: 'எங்கள் வரலாறு' },
    homePromoBannerTag: { en: 'Chef\'s Seasonal Sourcing Offer', si: 'විශේෂ වට්ටම් දීමනාව', ta: 'பருவகால சிறப்பு தள்ளுபடி' },
    homePromoBannerTitle: { en: 'Island Nectars & Gourmet Chutney Bundle', si: 'පළතුරු බීම සහ චට්නි විශේෂ පැකේජය', ta: 'பழச்சாறுகள் மற்றும் சட்னி தொகுப்பு' },
    homePromoBannerSubtitle: { en: 'Save 15% on curated tropical pantry hampers with coupon TASTE15 at checkout.', si: 'TASTE15 කූපනය යොදා 15% ක විශේෂ වට්ටමක් ලබාගන්න.', ta: 'TASTE15 கூப்பனை பயன்படுத்தி 15% தள்ளுபடி பெறுங்கள்.' },
    homePromoBannerBtnText: { en: 'Shop Food Bundles', si: 'පැකේජ මිලදී ගන්න', ta: 'தொகுப்புகளை வாங்க' },
    homePromoBannerImg: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=800',
    trustPillars: [
      { id: 'hygiene', icon: 'Award', title: { en: 'Food Grade Certified', si: 'ආහාර ආරක්ෂණ සහතිකය', ta: 'உணவு பாதுகாப்பு சான்று' }, desc: { en: 'HACCP & ISO clean room hygienic manufacturing.', si: 'උසස් තත්ත්වයේ සනීපාරක්ෂක ප්‍රමිතීන්.', ta: 'உயர்தர சுகாதாரமான உற்பத்தி முறை.' } },
      { id: 'fresh', icon: 'Leaf', title: { en: 'Farm Direct Tropical Fruit', si: 'නැවුම් ගොවිපල පළතුරු', ta: 'புதிய பண்ணை பழங்கள்' }, desc: { en: 'Harvested from certified local bio-farms.', si: 'දේශීය ගොවිබිම් වලින් දිනපතා නෙළාගන්නා.', ta: 'உள்ளூர் பண்ணைகளில் இருந்து பெறப்பட்டது.' } },
      { id: 'temp', icon: 'Truck', title: { en: 'Temperature Guard Courier', si: 'ආරක්ෂිත බෙදාහැරීම', ta: 'பாதுகாப்பான விநியோகம்' }, desc: { en: 'Carefully sealed glass & pouch pack dispatch.', si: 'පෙරහන් කර සුරක්ෂිතව ඇසුරුම් කළ.', ta: 'கவனமாக பேக் செய்யப்பட்டு அனுப்பப்படுகிறது.' } },
      { id: 'natural', icon: 'ShieldCheck', title: { en: 'No Artificial Chemicals', si: '100% ස්වාභාවික රසය', ta: 'செயற்கை சுவையற்றது' }, desc: { en: 'Zero artificial colors, corn syrups or MSG.', si: 'කෘත්‍රිම රසකාරක හෝ වර්ණක අඩංගු නොවේ.', ta: 'செயற்கை நிறங்கள் மற்றும் சுவையூட்டிகள் அற்றது.' } }
    ],
    aboutTitle: { en: 'Celebrating Sri Lankan Flavors with Modern Food Craft', si: 'නූතන ආහාර තාක්ෂණයෙන් දේශීය රසය රැකගැනීම', ta: 'நவீன முறையில் பாரம்பரிய உணவு தயாரிப்பு' },
    aboutPageTag: { en: 'CULINARY EXCELLENCE & HERITAGE', si: 'දේශීය ආහාර නිෂ්පාදන විශිෂ්ටත්වය', ta: 'உணவு தயாரிப்பு சிறப்பு' },
    aboutFocusDesc: { en: 'From farm to pantry: Preserving the authentic taste of tropical fruit, island chutneys, and savory snacks.', si: 'ගොවිබිමේ සිට මුළුතැන්ගෙට: ස්වාභාවික පළතුරු සහ කුළුබඩු රසය රැකගනිමින් නිෂ්පාදනය කෙරේ.', ta: 'பண்ணையிலிருந்து சமையலறைக்கு: புதிய பழங்கள் மற்றும் சுவையான பொருட்கள்.' },
    aboutText: {
      en: 'Founded with a deep appreciation for the rich culinary heritage of Sri Lanka, our modern manufacturing facility bridges traditional grandmother recipes with strict international hygiene controls.\n\nEvery batch of our tropical woodapple nectar, fiery chili garlic sambol, and sweet mango preserve is cooked in stainless steel kettles with direct farmer-sourced produce, bringing island warmth and vibrant taste to dining tables across the globe.',
      si: 'ලාංකේය සාම්ප්‍රදායික ආහාර වට්ටෝරු ජාත්‍යන්තර ප්‍රමිතීන්ට අනුව සකස් කිරීම අපගේ අරමුණයි.\n\nදිවුල් පානය, මිරිස් සම්බෝල සහ අඹ චට්නි ඇතුළු සියලු නිෂ්පාදන නැවුම් පළතුරු සහ කුළුබඩු යොදාගනිමින් උසස් සනීපාරක්ෂක ප්‍රමිතීන්ට අනුව නිපදවනු ලබයි.',
      ta: 'இலங்கையின் பாரம்பரிய சமையல் முறைகளை சர்வதேச தரத்தில் தயாரிப்பதே எங்கள் நோக்கமாகும்.\n\nஇயற்கையான பழச்சாறுகள் மற்றும் நறுமணப் பொருட்கள் கொண்டு தயாரிக்கப்படும் எங்கள் உணவுகள் உலகெங்கிலும் உள்ள மக்களை சென்றடைகிறது.'
    },
    aboutImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=800',
    aboutAward1Title: { en: 'ISO 22000 Food Safety', si: 'ISO 22000 ආහාර ආරක්ෂණය', ta: 'ISO 22000 உணவு பாதுகாப்பு' },
    aboutAward1Desc: { en: 'Accredited food processing standards and microbial laboratory validation.', si: 'පරීක්ෂා කර සහතික කරන ලද උසස් ප්‍රමිතීන්.', ta: 'ஆய்வு செய்யப்பட்டு சான்றளிக்கப்பட்ட தரம்.' },
    aboutAward2Title: { en: '100% Island Grown', si: '100% දේශීය ගොවි අස්වැන්න', ta: '100% உள்ளூர் விளைச்சல்' },
    aboutAward2Desc: { en: 'Empowering smallholder tropical fruit cooperatives across Gampaha, Kurunegala and Matale.', si: 'දේශීය ගොවි ප්‍රජාව සවිබලගන්වමින් ලබාගන්නා අස්වැන්න.', ta: 'உள்ளூர் விவசாயிகளை ஆதரிக்கும் திட்டம்.' },
    contactWelcomeTag: { en: 'FOOD & BEVERAGE DESK', si: 'ආහාර සහ පාන විමසීම්', ta: 'உணவு மற்றும் பான விசாரணை' },
    contactGreetingTitle: { en: 'Inquire for Retail Packs & Export Consignments', si: 'සිල්ලර සහ තොග ඇණවුම් සඳහා අප අමතන්න', ta: 'சில்லறை மற்றும் மொத்த ஆர்டர்களுக்கு எங்களை தொடர்பு கொள்ளவும்' },
    contactGreetingDesc: { en: 'Our food scientists and trade distribution coordinators are available to help with orders, restaurant wholesale, and private labeling.', si: 'තොග සැපයුම් සහ විශේෂ ඇණවුම් සඳහා අපගේ නිලධාරීන් සම්බන්ධ කරගන්න.', ta: 'மொத்த விற்பனை மற்றும் விநியோகத்திற்கு எங்களை தொடர்பு கொள்ளவும்.' },
    contactAddress: 'Industrial Zone, Phase 2, Biyagama, Sri Lanka',
    contactPhone: '+94 11 248 9100',
    contactEmail: 'orders@lankagourmetfoods.lk',
    contactHours: 'Mon - Fri: 8:00 AM - 5:30 PM | Sat: 8:30 AM - 1:00 PM'
  },

  // 2. Tea, Coffee & Specialty Beverages
  tea_coffee: {
    title: { en: 'Ceylon Pure Highland Teas & Estate Coffee', si: 'ලංකා උඩරට තේ සහ කෝපි', ta: 'சிலோன் ஹைலேண்ட் தேயிலை & காபி' },
    tagline: { en: 'Single Estate Orthodox Plucking', si: 'උසස් තේ වතු අස්වැන්න', ta: 'உயர்தர தேயிலை விளைச்சல்' },
    description: { en: 'World renowned Single Estate Ceylon Silver Tips, artisanal BOPF, high-elevation Nuwara Eliya Pekoe, and shade-grown Kotmale Arabica coffee.', si: 'නුවරඑළිය සහ කොත්මලේ උසස් තේ වතු වලින් නෙළාගත් සිල්වර් ටිප්ස්, BOPF සහ ඇරබිකා කෝපි.', ta: 'நுவரெலியா மற்றும் கொத்மலை தேயிலை மற்றும் அரேபிகா காபி.' },
    heroBannerImage: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=1200',
    heroBadge: { en: 'Lion Logo Pure Ceylon Tea & Rainforest Alliance Certified', si: 'සිංහ ලාංඡනය සහිත ශ්‍රී ලාංකේය තේ සහ Rainforest Alliance සහතිකය', ta: 'Lion Logo சிலோன் தேயிலை சான்றிதழ்' },
    heroSlogan: { en: 'Artisan Silver Tips, Nuwara Eliya Golden Pekoe & Roasted Arabica', si: 'අතින් තෝරාගත් සිල්වර් ටිප්ස්, ගෝල්ඩන් පීකෝ තේ සහ නැවුම් ඇරබිකා කෝපි', ta: 'சில்வர் டிப்ஸ், கோல்டன் பீக்கோ தேயிலை மற்றும் காபி' },
    heroSubtext: { en: 'Grown at 6,000 feet amidst misty mountain ridges. Hand-picked two leaves and a bud, dried over artisanal wood hearths.', si: 'අඩි 6,000 ක උඩරට කඳුකරයේ අතින් නෙළා සාම්ප්‍රදායිකව පදම් කරන ලද පිරිසිදු තේ.', ta: 'பனி படர்ந்த மலைப்பகுதியில் கைப்பட பறிக்கப்பட்ட தூய தேயிலை.' },
    heroBtnPrimary: { en: 'Shop Estate Teas', si: 'තේ වර්ග මිලදී ගන්න', ta: 'தேயிலை வாங்க' },
    heroBtnSecondary: { en: 'Our Estate Journey', si: 'තේ වතු ඉතිහාසය', ta: 'தேயிலை தோட்டம் பற்றி' },
    homePromoBannerTag: { en: 'Sommelier Harvest Reserve', si: 'විශේෂ තේ අස්වැන්න', ta: 'தேயிலை அறுவடை சலுகை' },
    homePromoBannerTitle: { en: 'Highland Silver Tips & Roast Arabica Taster Box', si: 'සිල්වර් ටිප්ස් සහ කෝපි විශේෂ එකතුව', ta: 'சில்வர் டிப்ஸ் மற்றும் காபி தொகுப்பு' },
    homePromoBannerSubtitle: { en: 'Enjoy 10% off single-estate vacuum canisters with coupon CEYLONTEA at checkout.', si: 'CEYLONTEA කූපනය මඟින් 10% ක වට්ටමක් ලබාගන්න.', ta: 'CEYLONTEA கூப்பனை பயன்படுத்தி 10% தள்ளுபடி பெறுங்கள்.' },
    homePromoBannerBtnText: { en: 'Explore Tea Bundles', si: 'තේ එකතුව බලන්න', ta: 'தேயிலை வாங்க' },
    homePromoBannerImg: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=800',
    trustPillars: [
      { id: 'lion', icon: 'Award', title: { en: 'Lion Logo Certified', si: 'සිංහ ලාංඡන තත්ත්ව සහතිකය', ta: 'Lion Logo சான்றிதழ்' }, desc: { en: '100% Pure Ceylon unblended single origin.', si: '100% පිරිසිදු ලාංකේය තේ.', ta: '100% தூய சிலோன் தேயிலை.' } },
      { id: 'elevation', icon: 'Leaf', title: { en: 'High-Elevation Grown', si: 'අඩි 6000 උසැති කඳුකරය', ta: 'உயர்ந்த மலைப்பகுதி விளைச்சல்' }, desc: { en: 'Nuwara Eliya & Dimbula mist valleys.', si: 'නුවරඑළිය සහ දිඹුල තේ නිම්න.', ta: 'நுவரெலியா மலைப்பகுதி.' } },
      { id: 'roast', icon: 'Truck', title: { en: 'Fresh Nitrogen Flush Foil', si: 'නැවුම්බව රැකෙන ඇසුරුම්', ta: 'புத்துணர்ச்சி காக்கும் பேக்கிங்' }, desc: { en: 'Aroma-sealed zip pouches & tin canisters.', si: 'සුවඳ සහ රසය ආරක්ෂා වන ටින් ඇසුරුම්.', ta: 'மணம் மாறாத தகர பெட்டிகள்.' } },
      { id: 'orthodox', icon: 'ShieldCheck', title: { en: 'Artisan Orthodox Rolling', si: 'සාම්ප්‍රදායික රෝල් ක්‍රමය', ta: 'பாரம்பரிய உற்பத்தி' }, desc: { en: 'Preserving full leaf essential oils and tips.', si: 'ස්වාභාවික තෙල් සහ සුවඳ සුරැකෙන ක්‍රමය.', ta: 'இயற்கையான மணம் மற்றும் சுவை.' } }
    ],
    aboutTitle: { en: 'Over a Century of Highland Orthodox Tea & Mountain Arabica', si: 'ශතවර්ෂයකට අධික උඩරට තේ සහ කෝපි උරුමය', ta: 'ஒரு நூற்றாண்டு கால தேயிலை மற்றும் காபி பாரம்பரியம்' },
    aboutPageTag: { en: 'ESTATE TEA CRAFT & HERITAGE', si: 'තේ වතු සම්ප්‍රදාය සහ විශිෂ්ටත්වය', ta: 'தேயிலை பாரம்பரியம்' },
    aboutFocusDesc: { en: 'From misty Nuwara Eliya ridges to your cup: pure unblended orthodox black, green and white Ceylon teas.', si: 'නුවරඑළියේ මීදුම් නිම්න වලින් නෙළාගත් අසමසම තේ අත්දැකීම.', ta: 'நுவரெலியா பனி மலையிலிருந்து உங்கள் கோப்பைக்கு.' },
    aboutText: {
      en: 'Sri Lanka’s central mountain spine produces the most aromatic, brisk, and golden teas on earth. Our tea gardens in Nuwara Eliya and Dimbula adhere strictly to orthodox whole-leaf manufacturing.\n\nAlongside our legendary Silver Tips and BOPF grades, we cultivate shade-grown Arabica coffee beneath native macadamia trees in Kotmale, roasted freshly in small batches for discerning connoisseurs worldwide.',
      si: 'ලොව විශිෂ්ටතම තේ නිපදවන නුවරඑළිය සහ දිඹුල තේ වතු ආශ්‍රිතව අපගේ නිෂ්පාදන සිදු කෙරේ.\n\nසිල්වර් ටිප්ස්, BOPF සහ ගෝල්ඩන් පීකෝ තේ වලට අමතරව කොත්මලේ කඳුකරයේ වගා කරන නැවුම් ඇරබිකා කෝපි ද අප විසින් සපයනු ලබයි.',
      ta: 'இலங்கையின் மத்திய மலைப்பகுதியில் விளையும் உலகத்தரம் வாய்ந்த தேயிலை மற்றும் காபியை நாங்கள் வழங்குகிறோம்.\n\nசில்வர் டிப்ஸ் மற்றும் பிரீமியம் ரக தேயிலைகளுடன் கொத்மலை மலைப்பகுதியில் விளையும் அரேபிகா காபியையும் வழங்குகிறோம்.'
    },
    aboutImage: 'https://images.unsplash.com/photo-1597481499750-3e6b22637e12?auto=format&fit=crop&q=80&w=800',
    aboutAward1Title: { en: 'World Tea Expo Gold', si: 'ලෝක තේ සම්මාන රන් පදක්කම', ta: 'World Tea Expo தங்க விருது' },
    aboutAward1Desc: { en: 'Awarded for supreme delicate liquor in artisan White Silver Tips category.', si: 'සිල්වර් ටිප්ස් අංශයේ ප්‍රමුඛතම තේ සඳහා හිමිවූ සම්මානය.', ta: 'சிறந்த வெள்ளை தேயிலைக்கான விருது.' },
    aboutAward2Title: { en: 'Rainforest Alliance', si: 'Rainforest Alliance පරිසර සහතිකය', ta: 'Rainforest Alliance சான்றிதழ்' },
    aboutAward2Desc: { en: 'Committed to ethical plucker livelihoods and cloud-forest watershed conservation.', si: 'තේ වතු කම්කරු සුබසාධනය සහ පරිසර සංරක්ෂණය.', ta: 'சுற்றுச்சூழல் பாதுகாப்பு மற்றும் தொழிலாளர் நலன்.' },
    contactWelcomeTag: { en: 'TEA CONNOISSEUR DESK', si: 'තේ රසඥ සහ අපනයන අංශය', ta: 'தேயிலை வல்லுநர் பிரிவு' },
    contactGreetingTitle: { en: 'Connect with Our Tea Sommeliers & Export Desk', si: 'අපගේ තේ රසඥයන් සහ අපනයන අංශය අමතන්න', ta: 'எங்கள் தேயிலை நிபுணர்களை தொடர்பு கொள்ளவும்' },
    contactGreetingDesc: { en: 'Inquire for private tea tastings, bulk caddy orders, or bespoke hospitality blends.', si: 'තේ රස පරීක්ෂණ, තොග ඇණවුම් සහ ආයතනික අවශ්‍යතා සඳහා අමතන්න.', ta: 'தேயிலை மொத்த ஆர்டர்கள் மற்றும் சுவை சோதனைகளுக்கு தொடர்பு கொள்ளவும்.' },
    contactAddress: 'No. 45, Glenloch Tea Estate Road, Nuwara Eliya, Sri Lanka',
    contactPhone: '+94 52 222 3450',
    contactEmail: 'sommelier@ceylonteaestates.lk',
    contactHours: 'Mon - Sun: 7:30 AM - 6:00 PM'
  },

  // 3. Spices & Condiments
  spices_condiments: {
    title: { en: 'Ceylon Organics', si: 'ලංකා ඕගනික්', ta: 'சிலோன் ஆர்கானிக்' },
    tagline: { en: 'True Ceylon Cinnamon & Bio-Spices', si: 'නියම කුරුඳු සහ ස්වාභාවික කුළුබඩු', ta: 'உண்மையான இலவங்கப்பட்டை மற்றும் மசாலா' },
    description: { en: 'Scraped Alba grade true Ceylon cinnamon, Tellicherry black peppercorns, roasted Jaffna curry powder, and organic Matale cloves.', si: 'අතින් සූරන ලද ඇල්බා කුරුඳු, කළු ගම්මිරිස්, යාපනයේ කරපිංචා තුනපහ සහ කරාබුනැටි.', ta: 'அல்பா இலவங்கப்பட்டை, கருப்பு மிளகு மற்றும் பாரம்பரிய மசாலா தூள்.' },
    heroBannerImage: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=1200',
    heroBadge: { en: 'GI Geographical Indication True Ceylon Cinnamon', si: 'භූගෝලීය දර්ශක (GI) සහතිකලත් නියම ලංකා කුරුඳු', ta: 'GI சான்றளிக்கப்பட்ட உண்மையான சிலோன் இலவங்கப்பட்டை' },
    heroSlogan: { en: 'Alba Grade True Cinnamon, Bold Tellicherry Pepper & Hand-Ground Masalas', si: 'අගනා ඇල්බා කුරුඳු, සැර කළු ගම්මිරිස් සහ සුවඳවත් කරි කුඩු', ta: 'உயர்தர இலவங்கப்பட்டை, கருப்பு மிளகு மற்றும் மசாலா' },
    heroSubtext: { en: 'Hand-scraped on certified Matale polyculture gardens. Low coumarin, rich in volatile cinnamaldehyde essential oils.', si: 'මාතලේ ගෙවතු වලින් සපයාගත් ස්වාභාවික තෙල් සපිරි පිරිසිදු කුළුබඩු.', ta: 'இயற்கையான முறையில் பதப்படுத்தப்பட்ட மருத்துவ குணம் கொண்ட மசாலா பொருட்கள்.' },
    heroBtnPrimary: { en: 'Shop Pure Spices', si: 'කුළුබඩු මිලදී ගන්න', ta: 'மசாலா வாங்க' },
    heroBtnSecondary: { en: 'The Spice Trail', si: 'කුළුබඩු ගමන්මග', ta: 'மசாலா வரலாறு' },
    homePromoBannerTag: { en: 'Master Spice Box Privilege', si: 'විශේෂ කුළුබඩු එකතුව', ta: 'மசாலா பெட்டி சலுகை' },
    homePromoBannerTitle: { en: 'Alba Cinnamon & Tellicherry Pepper Tasting Box', si: 'ඇල්බා කුරුඳු සහ ගම්මිරිස් විශේෂ එකතුව', ta: 'இலவங்கப்பட்டை மற்றும் மிளகு தொகுப்பு' },
    homePromoBannerSubtitle: { en: 'Claim 10% privilege on master harvest quills with code SPICE10 at checkout.', si: 'SPICE10 කූපනය මඟින් 10% ක වට්ටමක් ලබාගන්න.', ta: 'SPICE10 கூப்பனை பயன்படுத்தி 10% தள்ளுபடி பெறுங்கள்.' },
    homePromoBannerBtnText: { en: 'Shop Spice Bundles', si: 'කුළුබඩු මිලදී ගන්න', ta: 'மசாலா வாங்க' },
    homePromoBannerImg: 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&q=80&w=800',
    trustPillars: [
      { id: 'alba', icon: 'Award', title: { en: 'Zero Toxic Coumarin', si: 'වස විස නැති නියම කුරුඳු', ta: 'நச்சுத்தன்மையற்ற தூய இலவங்கப்பட்டை' }, desc: { en: 'Pure Cinnamomum Verum (True Ceylon).', si: 'කැසියා නොව නියම ලාංකේය කුරුඳු.', ta: 'உண்மையான சிலோன் இலவங்கப்பட்டை.' } },
      { id: 'steam', icon: 'Leaf', title: { en: 'Steam Sterilized & Cleaned', si: 'වාෂ්ප ජීවානුහරිතයි', ta: 'நீராவி மூலம் கிருமி நீக்கம்' }, desc: { en: 'Exceeds international microbiological standards.', si: 'ජාත්‍යන්තර ක්ෂුද්‍රජීවී ප්‍රමිතීන්ට අනුකූලයි.', ta: 'சர்வதேச தரத்திற்கு ஏற்ப சுத்தம் செய்யப்பட்டது.' } },
      { id: 'vacuum', icon: 'Truck', title: { en: 'Multi-Barrier Vacuum Packed', si: 'රික්තක ඇසුරුම්', ta: 'வெற்றிட பேக்கிங்' }, desc: { en: 'Retains essential oils up to 24 months.', si: 'වසර 2ක් දක්වා සුවඳ සහ ගුණය සුරකියි.', ta: '2 ஆண்டுகள் வரை மணம் மாறாது.' } },
      { id: 'fair', icon: 'ShieldCheck', title: { en: 'Fair Price to Matale Farmers', si: 'ගොවිජන සාධාරණ මිල', ta: 'விவசாயிகளுக்கு நியாயமான விலை' }, desc: { en: 'Direct compensation to artisan bark peelers.', si: 'කුරුඳු තළන්නන්ට සහ ගොවීන්ට සාධාරණ මිලක්.', ta: 'விவசாயிகளுக்கு நேரடி பலன்.' } }
    ],
    aboutTitle: { en: 'Centuries of Pure Ceylon Spice Heritage and Organic Polyculture', si: 'සියවස් ගණනාවක ලාංකේය කුළුබඩු උරුමය', ta: 'நூற்றாண்டு கால சிலோன் மசாலா பாரம்பரியம்' },
    aboutPageTag: { en: 'HERITAGE SPICE HARVEST', si: 'දේශීය කුළුබඩු උරුමය', ta: 'பாரம்பரிய மசாலா விளைச்சல்' },
    aboutFocusDesc: { en: 'Direct from smallholder bio-diverse micro-gardens in Matale, Kandy, and Galle.', si: 'මාතලේ, මහනුවර සහ ගාල්ලේ කුඩා ගොවිබිම් වලින් සෘජුවම ලබාගන්නා.', ta: 'மாத்தளை, கண்டி மற்றும் காலி பண்ணைகளிலிருந்து.' },
    aboutText: {
      en: 'For centuries, Sri Lanka has been hailed as the spice capital of the Indian Ocean. Our estates nestled in the fertile foothills of Matale utilize ancestral polyculture farming where cinnamon bushes thrive under protective coconut canopies.\n\nEach quill of Alba cinnamon is hand-scraped with brass knives by skilled village artisans, sun-dried on organic coir mats, and sealed without sulfur fumigation.',
      si: 'මාතලේ සාරවත් පසෙහි කාබනික ක්‍රමයට වගා කරන අපගේ කුළුබඩු, දේශීය පාරම්පරික දැනුම සහ නූතන පිරිසිදුකම එක්ව සකස් කරනු ලබයි.\n\nසල්ෆර් නොයොදා ස්වාභාවිකව වියළා ගන්නා අපගේ ඇල්බා කුරුඳු ලොව උසස්ම තත්ත්වයෙන් යුක්ත වේ.',
      ta: 'மாத்தளை மலைப்பகுதியில் இயற்கை முறையில் விளையும் எங்கள் மசாலா பொருட்கள் பாரம்பரிய முறையில் பதப்படுத்தப்படுகிறது.\n\nஎந்தவித இரசாயனங்களும் இன்றி இயற்கையான முறையில் உலர்த்தப்பட்டு உலகத்தரம் வாய்ந்ததாக வழங்கப்படுகிறது.'
    },
    aboutImage: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=800',
    aboutAward1Title: { en: 'Geographical Indication (GI)', si: 'භූගෝලීය දර්ශක (GI) සහතිකය', ta: 'GI சான்றிதழ்' },
    aboutAward1Desc: { en: 'Recognized by the European Union as authentic Ceylon Cinnamon.', si: 'යුරෝපා සංගමය විසින් පිළිගත් නියම ලංකා කුරුඳු.', ta: 'ஐரோப்பிய ஒன்றியத்தால் அங்கீகரிக்கப்பட்டது.' },
    aboutAward2Title: { en: 'USDA & EU Organic', si: 'USDA සහ EU කාබනික සහතිකය', ta: 'USDA & EU இயற்கை சான்றிதழ்' },
    aboutAward2Desc: { en: 'Certified pesticide-free zero chemical input soil cultivation.', si: 'රසායනික පළිබෝධනාශක තොර පිරිසිදු වගාව.', ta: 'இரசாயனமற்ற இயற்கை விவசாயம்.' },
    contactWelcomeTag: { en: 'SPICE TRADING DESK', si: 'කුළුබඩු වෙළඳ අංශය', ta: 'மசாலா வர்த்தக பிரிவு' },
    contactGreetingTitle: { en: 'Connect with Our Spice Masters & Master Peelers', si: 'අපගේ කුළුබඩු නිලධාරීන් සම්බන්ධ කරගන්න', ta: 'எங்கள் மசாலா நிபுணர்களை தொடர்பு கொள்ளவும்' },
    contactGreetingDesc: { en: 'Inquire for culinary wholesale, bakery packs, custom curry powder grinding, and export consignments.', si: 'තොග මිලදී ගැනීම් සහ අපනයන තොරතුරු සඳහා අප අමතන්න.', ta: 'மொத்த விற்பனை மற்றும் ஏற்றுமதி விபரங்களுக்கு தொடர்பு கொள்ளவும்.' },
    contactAddress: 'Cinnamon Valley, Aluvihare Road, Matale, Sri Lanka',
    contactPhone: '+94 66 222 4110',
    contactEmail: 'export@ceylonorganicspices.lk',
    contactHours: 'Mon - Fri: 8:00 AM - 5:00 PM | Sat: 8:00 AM - 1:00 PM'
  },

  // 4. Industrial Machinery & Equipment Manufacturing
  industrial_machinery: {
    title: {
      en: 'Lanka Precision Machinery & Engineering Works',
      si: 'ලංකා නිරවද්‍ය කාර්මික යන්ත්‍රෝපකරණ සහ ඉංජිනේරු ආයතනය',
      ta: 'லங்கா துல்லிய இயந்திரங்கள் & பொறியியல் நிறுவனம்'
    },
    tagline: {
      en: 'Industrial Machinery, Metal Fabrication & CAD Design',
      si: 'කාර්මික යන්ත්‍රෝපකරණ, ලෝහ නිමැවුම් සහ CAD සැලසුම්',
      ta: 'தொழில்துறை இயந்திரங்கள், உலோக தயாரிப்பு & CAD வடிவமைப்பு'
    },
    description: {
      en: 'Certified general-purpose & special-purpose machinery, precision CNC metal fabrication & tooling, and standalone 3D CAD engineering consultancy.',
      si: 'සාමාන්‍ය හා විශේෂිත කාර්මික යන්ත්‍රෝපකරණ, CNC ලෝහ නිමැවුම් හා අච්චු, සහ ස්වාධීන 3D CAD ඉංජිනේරු සේවා.',
      ta: 'பொது & சிறப்பு இயந்திரங்கள், CNC உலோக அச்சுகள் & கட்டமைப்பு, மற்றும் தனிப்பட்ட 3D CAD பொறியியல் ஆலோசனை.'
    },
    heroBannerImage: 'https://images.unsplash.com/photo-1565043666747-69f6646db940?auto=format&fit=crop&q=80&w=1200',
    heroBadge: {
      en: 'ISO 9001:2015 | Industrial Manufacturing & Engineering',
      si: 'ISO 9001:2015 | කාර්මික නිෂ්පාදන සහ ඉංජිනේරු සේවා',
      ta: 'ISO 9001:2015 | தொழில்துறை உற்பத்தி & பொறியியல்'
    },
    heroSlogan: {
      en: 'Heavy-Duty Lifting Systems, Agro-Food Processing Lines, CNC Tooling & CAD Engineering',
      si: 'කාර්මික දොඹකර, කෘෂි-ආහාර සැකසුම් යන්ත්‍ර, CNC අච්චු සහ ඉංජිනේරු සැලසුම්',
      ta: 'தொழில்துறை தூக்கிகள், உணவு பதப்படுத்தும் இயந்திரங்கள், CNC அச்சுகள் & CAD வடிவமைப்பு'
    },
    heroSubtext: {
      en: 'Built for industrial endurance with CE-certified safety interlocks, food-grade SS304/SS316 alloys, precision CNC machining, and full plant CAD engineering support.',
      si: 'CE ආරක්ෂණ ප්‍රමිතීන්, ආහාර ශ්‍රේණියේ SS304/SS316 මල නොබැඳෙන වානේ සහ නිරවද්‍ය CNC තාක්ෂණයෙන් නිමවූ කාර්මික විසඳුම්.',
      ta: 'CE பாதுகாப்பு தரநிலைகள், உணவுத் தர SS304/SS316 எஃகு மற்றும் CNC துல்லியத்துடன் உருவாக்கப்பட்ட தொழில்துறை இயந்திரத் தீர்வுகள்.'
    },
    heroBtnPrimary: { en: 'Explore Machinery Catalog', si: 'යන්ත්‍රෝපකරණ බලන්න', ta: 'இயந்திரங்களை பார்க்க' },
    heroBtnSecondary: { en: 'Engineering Capabilities', si: 'ඉංජිනේරු හැකියාවන්', ta: 'பொறியியல் திறன்கள்' },
    homePromoBannerTag: { en: 'Industrial Plant & RFQ Privilege', si: 'කාර්මික කර්මාන්තශාලා විශේෂ දීමනාව', ta: 'தொழிற்சாலை & RFQ சிறப்பு சலுகை' },
    homePromoBannerTitle: { en: 'Turnkey Machinery, CNC Tooling & CAD Packages', si: 'කාර්මික යන්ත්‍ර, CNC අච්චු සහ CAD සැලසුම් පැකේජ', ta: 'தொழில்துறை இயந்திரங்கள், CNC அச்சு & CAD தொகுப்புகள்' },
    homePromoBannerSubtitle: { en: 'Apply code INDMFG5 for 5% trade privilege on machinery orders, dies, and engineering packages.', si: 'යන්ත්‍රෝපකරණ සහ ඉංජිනේරු ඇණවුම් සඳහා INDMFG5 කේතය මඟින් 5% වට්ටමක් ලබාගන්න.', ta: 'இயந்திரங்கள் மற்றும் பொறியியல் ஆர்டர்களுக்கு INDMFG5 குறியீட்டைப் பயன்படுத்தி 5% சலுகை பெறுங்கள்.' },
    homePromoBannerBtnText: { en: 'Request Quote & Catalog', si: 'මිල ගණන් විමසන්න', ta: 'விலைப்புள்ளி & பட்டியல்' },
    homePromoBannerImg: 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&q=80&w=800',
    trustPillars: [
      { id: 'iso', icon: 'Award', title: { en: 'ISO 9001 & CE Certified', si: 'ISO 9001 සහ CE සහතිකලත්', ta: 'ISO 9001 & CE சான்றிதழ்' }, desc: { en: 'Load-tested hoists, motors & safety interlocks.', si: 'බර පරීක්ෂාවට ලක් කළ ආරක්ෂිත යන්ත්‍රෝපකරණ.', ta: 'சுமை சோதனை செய்யப்பட்ட பாதுகாப்பான இயந்திரங்கள்.' } },
      { id: 'cnc', icon: 'ShieldCheck', title: { en: '±0.02mm CNC Precision', si: '±0.02mm CNC නිරවද්‍යතාව', ta: '±0.02mm CNC துல்லியம்' }, desc: { en: 'Hardened D2 tool steel dies & structural Q345B steel.', si: 'පදම් කළ D2 වානේ අච්චු සහ ව්‍යුහාත්මක ලෝහ නිමැවුම්.', ta: 'கடினப்படுத்தப்பட்ட D2 எஃகு அச்சுகள் & கட்டமைப்பு எஃகு.' } },
      { id: 'freight', icon: 'Truck', title: { en: 'Heavy Freight & Commissioning', si: 'බර ප්‍රවාහනය සහ ස්ථාපනය', ta: 'கனரக சரக்கு & நிறுவல்' }, desc: { en: 'Crane/low-bed delivery & on-site engineer startup.', si: 'දොඹකර ප්‍රවාහනය සහ කර්මාන්තශාලා ස්ථාපන සහාය.', ta: 'கிரேன் விநியோகம் மற்றும் தளத்தில் பொறியாளர் இயக்கம்.' } },
      { id: 'cad', icon: 'Wrench', title: { en: 'Dedicated CAD Consultancy', si: 'ස්වාධීන CAD ඉංජිනේරු සේවා', ta: 'தனிப்பட்ட CAD ஆலோசனை' }, desc: { en: '3D modeling, FEA & plant layouts billed separately.', si: '3D ආකෘති, FEA සහ යන්ත්‍රාගාර සැලසුම්.', ta: '3D மாதிரிகள், FEA & தொழிற்சாலை வடிவமைப்பு.' } }
    ],
    aboutTitle: {
      en: 'Precision Industrial Engineering, Fabrication & Plant Machinery Manufacturing',
      si: 'නිරවද්‍ය කාර්මික ඉංජිනේරු, ලෝහ නිමැවුම් සහ යන්ත්‍රෝපකරණ නිෂ්පාදනය',
      ta: 'துல்லிய தொழில்துறை பொறியியல், உலோக தயாரிப்பு & இயந்திர உற்பத்தி'
    },
    aboutPageTag: {
      en: 'INDUSTRIAL MANUFACTURING & ENGINEERING',
      si: 'කාර්මික නිෂ්පාදන සහ ඉංජිනේරු',
      ta: 'தொழில்துறை உற்பத்தி & பொறியியல்'
    },
    aboutFocusDesc: {
      en: 'Delivering general-purpose handling equipment, special-purpose agro/food machinery, precision fabricated metal dies, and independent CAD engineering.',
      si: 'සාමාන්‍ය හා විශේෂිත කාර්මික යන්ත්‍ර, CNC ලෝහ අච්චු සහ ඉංජිනේරු සැලසුම් සේවා එකම වහලක් යටින්.',
      ta: 'பொது மற்றும் சிறப்பு இயந்திரங்கள், CNC உலோக அச்சுகள் மற்றும் பொறியியல் வடிவமைப்பு சேவைகள்.'
    },
    aboutText: {
      en: 'Our industrial manufacturing division integrates heavy mechanical production with precision CNC machining and independent technical design under strict engineering standards.\n\nFrom warehouse hoists, pumps, and compressors to food-grade spice pulverizers and agricultural machinery, custom dies and structural steelwork, and standalone CAD & FEA engineering consultancy, we equip Sri Lankan industry with reliable, serviceable assets.',
      si: 'අපගේ කාර්මික නිෂ්පාදන අංශය උසස් ඉංජිනේරු ප්‍රමිතීන්ට අනුකූලව බර යන්ත්‍රෝපකරණ, CNC නිරවද්‍ය ලෝහ නිමැවුම් සහ ඉංජිනේරු සැලසුම් සේවා ඒකාබද්ධ කරයි.\n\nගබඩා දොඹකර හා පොම්ප, කෘෂි හා ආහාර සැකසුම් යන්ත්‍ර, ව්‍යුහාත්මක වානේ හා අච්චු, සහ ස්වාධීන CAD ඉංජිනේරු උපදේශන සේවා හරහා දේශීය කර්මාන්ත සවිබල ගන්වමු.',
      ta: 'எங்கள் தொழில்துறை உற்பத்திப் பிரிவு உயர்ந்த பொறியியல் தரநிலைகளின் கீழ் கனரக இயந்திர உற்பத்தி, துல்லிய CNC எந்திரமயமாக்கல் மற்றும் பொறியியல் வடிவமைப்பு சேவைகளை ஒருங்கிணைக்கிறது.\n\nகிடங்கு தூக்கிகள் மற்றும் பம்புகள் முதல் உணவுப் பதப்படுத்தும் இயந்திரங்கள், தனிப்பயன் அச்சுகள் மற்றும் CAD பொறியியல் ஆலோசனை வரை இலங்கைத் தொழில்துறைக்கு நம்பகமான தீர்வுகளை வழங்குகிறோம்.'
    },
    aboutImage: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&q=80&w=800',
    aboutAward1Title: { en: 'ISO 9001:2015 Engineering QMS', si: 'ISO 9001:2015 ඉංජිනේරු තත්ත්ව පද්ධතිය', ta: 'ISO 9001:2015 பொறியியல் தர அமைப்பு' },
    aboutAward1Desc: { en: 'Full weld NDT testing, load calibration certificates, and CNC dimensional inspection.', si: 'වෙල්ඩින් NDT පරීක්ෂණ, බර ක්‍රමාංකන සහතික සහ CNC මිනුම් පරීක්ෂාව.', ta: 'வெல்டிங் NDT சோதனை, சுமை அளவுத்திருத்தம் மற்றும் CNC பரிமாண ஆய்வு.' },
    aboutAward2Title: { en: 'Turnkey Plant Support', si: 'සම්පූර්ණ කර්මාන්තශාලා සහාය', ta: 'முழு தொழிற்சாலை ஆதரவு' },
    aboutAward2Desc: { en: 'Dedicated islandwide field engineers for commissioning, spare parts, and preventative maintenance.', si: 'ස්ථාපනය, අමතර කොටස් සහ නඩත්තුව සඳහා දිවයින පුරා ඉංජිනේරු සහාය.', ta: 'நிறுவல், உதிரி பாகங்கள் மற்றும் பராமரிப்பிற்கான நாடு தழுவிய பொறியாளர்கள்.' },
    contactWelcomeTag: { en: 'INDUSTRIAL ENGINEERING & RFQ DESK', si: 'කාර්මික ඉංජිනේරු සහ RFQ අංශය', ta: 'தொழில்துறை பொறியியல் & RFQ பிரிவு' },
    contactGreetingTitle: { en: 'Consult Our Mechanical & Fabrication Engineers', si: 'අපගේ යාන්ත්‍රික සහ නිෂ්පාදන ඉංජිනේරුවන් සම්බන්ධ කරගන්න', ta: 'எங்கள் இயந்திர மற்றும் உற்பத்தி பொறியாளர்களை தொடர்பு கொள்ளவும்' },
    contactGreetingDesc: { en: 'Submit technical drawings (STEP/DWG), machinery capacity requirements, or request an engineering consultation & pro-forma quotation.', si: 'තාක්ෂණික සැලසුම් (STEP/DWG), යන්ත්‍ර ධාරිතා අවශ්‍යතා හෝ නිල මිල ගණන් (RFQ) සඳහා අප හා සම්බන්ධ වන්න.', ta: 'தொழில்நுட்ப வரைபடங்கள் (STEP/DWG), இயந்திர திறன் தேவைகள் அல்லது அதிகாரப்பூர்வ விலைப்புள்ளிக்கு தொடர்பு கொள்ளவும்.' },
    contactAddress: 'Plot 14, Industrial Estate, Ekala, Ja-Ela, Sri Lanka',
    contactPhone: '+94 11 223 7890',
    contactEmail: 'engineering@lankamachinery.lk',
    contactHours: 'Mon - Fri: 8:00 AM - 5:30 PM | Sat: 8:30 AM - 1:30 PM'
  }
};

// Generic fallback generator for remaining & future industries with DB content_defaults precedence
export function getIndustryContentDefaults(industryId?: string): IndustryContentDefaults {
  const safeId = industryId || 'spices_condiments';
  const resolvedId = CONTENT_ALIAS_MAP[safeId] || safeId;
  const runtimeTmpl = getRuntimeIndustryTemplate(safeId) || getRuntimeIndustryTemplate(resolvedId);
  const runtimeDefaults =
    runtimeTmpl?.content_defaults && typeof runtimeTmpl.content_defaults === 'object'
      ? runtimeTmpl.content_defaults
      : null;

  if (INDUSTRY_CONTENT_DEFAULTS[resolvedId]) {
    const base = INDUSTRY_CONTENT_DEFAULTS[resolvedId];
    return runtimeDefaults ? { ...base, ...runtimeDefaults, aboutImageUrl: runtimeDefaults.aboutImageUrl || runtimeDefaults.aboutImage || base.aboutImage } : base;
  }

  const profile = STOREFRONT_INDUSTRY_METADATA[resolvedId] || STOREFRONT_INDUSTRY_METADATA[safeId];
  const rawNameObj = runtimeTmpl?.name || profile?.name;
  const cleanName = (typeof rawNameObj === 'object' ? rawNameObj?.en : rawNameObj) || safeId.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  const siName = (typeof rawNameObj === 'object' ? rawNameObj?.si : undefined) || `ලංකා ${cleanName}`;
  const taName = (typeof rawNameObj === 'object' ? rawNameObj?.ta : undefined) || `சிலோன் ${cleanName}`;

  const categoryImages: Record<string, string> = {
    coconut_products: 'https://images.unsplash.com/photo-1544378730-8b5104b18790?auto=format&fit=crop&q=80&w=1200',
    agricultural_products: 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?auto=format&fit=crop&q=80&w=1200',
    organic_natural: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=1200',
    bakery_confectionery: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=1200',
    apparel_fashion: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&q=80&w=1200',
    footwear_leather: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&q=80&w=1200',
    jewellery_accessories: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&q=80&w=1200',
    handicrafts_artisan: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&q=80&w=1200',
    beauty_cosmetics: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&q=80&w=1200',
    health_wellness: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=1200',
    home_kitchen: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&q=80&w=1200',
    furniture_interior: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&q=80&w=1200',
    electronics_appliances: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&q=80&w=1200',
    computer_mobile: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&q=80&w=1200',
    hardware_building: 'https://images.unsplash.com/photo-1581783898377-1c85bf937427?auto=format&fit=crop&q=80&w=1200',
    automotive_parts: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&q=80&w=1200',
    wholesale_distribution: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=1200',
    industrial_machinery: 'https://images.unsplash.com/photo-1565043666747-69f6646db940?auto=format&fit=crop&q=80&w=1200',
    printing_promotional: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=1200',
    flowers_gifts: 'https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&q=80&w=1200',
    pet_products: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&q=80&w=1200',
    education_training: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&q=80&w=1200',
    professional_services: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=1200',
    repair_technical: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=1200',
    construction_home: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&q=80&w=1200',
    salon_personal_care: 'https://images.unsplash.com/photo-1560750588-73207b1ef5b8?auto=format&fit=crop&q=80&w=1200',
    tourism_travel: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=1200',
    rental_equipment: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&q=80&w=1200'
  };

  const firstSampleImg =
    runtimeTmpl?.sample_products?.[0]?.images?.[0] ||
    runtimeTmpl?.sample_products?.[0]?.image ||
    runtimeTmpl?.sample_categories?.[0]?.image;
  const bannerImg = runtimeDefaults?.heroBannerImage || categoryImages[resolvedId] || categoryImages[safeId] || firstSampleImg || '/images/placeholder-product.svg';

  const synthesized: IndustryContentDefaults = {
    title: { en: `Ceylon ${cleanName} Co.`, si: `${siName}`, ta: `${taName}` },
    tagline: { en: `Premium Quality ${cleanName}`, si: `උසස් තත්ත්වයේ ${cleanName}`, ta: `உயர்தர ${cleanName}` },
    description: runtimeTmpl?.description || profile?.description || { en: `Dedicated to providing professional, certified, and authentic ${cleanName.toLowerCase()} solutions tailored for Sri Lankan and export markets.`, si: `උසස් තත්ත්වයේ සහතිකලත් නිෂ්පාදන සහ සේවාවන්.`, ta: `சான்றளிக்கப்பட்ட மற்றும் நம்பகமான தயாரிப்புகள் மற்றும் சேவைகள்.` },
    heroBannerImage: bannerImg,
    heroBadge: runtimeTmpl?.hero_badge || profile?.heroBadge || { en: `Certified Premium ${cleanName} Solutions`, si: `සහතිකලත් උසස් තත්ත්වයේ විසඳුම්`, ta: `சான்றளிக்கப்பட்ட உயர்தர தீர்வுகள்` },
    heroSlogan: runtimeTmpl?.hero_slogan || profile?.heroSlogan || { en: `Quality Craftsmanship, Authentic Sourcing & Trusted ${cleanName}`, si: `විශ්වාසනීය නිමාව සහ උසස් ප්‍රමිතිය`, ta: `நம்பகமான தரம் மற்றும் சிறந்த சேவை` },
    heroSubtext: runtimeTmpl?.hero_subtext || profile?.heroSubtext || { en: `Explore our specialized collection with verified quality standards, prompt islandwide dispatch, and customer satisfaction guarantee.`, si: `දිවයින පුරා විශ්වාසනීය බෙදාහැරීම සහ උසස් පාරිභෝගික සේවාව.`, ta: `நாடு தழுவிய விரைவான விநியோகம் மற்றும் உத்தரவாதம்.` },
    heroBtnPrimary: { en: 'Explore Catalog', si: 'නිෂ්පාදන බලන්න', ta: 'பொருட்களை பார்க்க' },
    heroBtnSecondary: { en: 'About Our Company', si: 'අප ගැන', ta: 'எங்களை பற்றி' },
    homePromoBannerTag: { en: 'Special Promotional Privilege', si: 'විශේෂ වට්ටම් දීමනාව', ta: 'சிறப்பு தள்ளுபடி சலுகை' },
    homePromoBannerTitle: { en: `Exclusive Seasonal Savings on ${cleanName}`, si: `විශේෂ වට්ටම් සහිත නිෂ්පාදන එකතුව`, ta: `சிறப்பு தள்ளுபடி தொகுப்பு` },
    homePromoBannerSubtitle: { en: `Apply industry promotional coupon at checkout for instant savings across our entire catalog.`, si: `කූපන් කේතය යොදා විශේෂ වට්ටම් ලබාගන්න.`, ta: `கூப்பனை பயன்படுத்தி உடனடி தள்ளுபடி பெறுங்கள்.` },
    homePromoBannerBtnText: { en: 'Claim Offer & Shop', si: 'දීමනාව ලබාගන්න', ta: 'சலுகையை பெற' },
    homePromoBannerImg: runtimeDefaults?.homePromoBannerImg || bannerImg,
    trustPillars: [
      { id: 'quality', icon: 'Award', title: { en: '100% Quality Guaranteed', si: '100% තත්ත්ව සහතිකය', ta: '100% தர உத்தரவாதம்' }, desc: { en: 'Strict quality control inspection before dispatch.', si: 'ප්‍රමිතිය පරීක්ෂා කර බෙදාහැරීම.', ta: 'பொருட்களின் தரம் உறுதி செய்யப்படுகிறது.' } },
      { id: 'dispatch', icon: 'Truck', title: { en: 'Islandwide Safe Transit', si: 'දිවයින පුරා බෙදාහැරීම', ta: 'நாடு தழுவிய விநியோகம்' }, desc: { en: 'Insured courier tracking across all 25 districts.', si: 'දිස්ත්‍රික්ක 25 පුරාම ආරක්ෂිත බෙදාහැරීම.', ta: 'அனைத்து மாவட்டங்களுக்கும் விநியோகம்.' } },
      { id: 'secure', icon: 'ShieldCheck', title: { en: 'Verified & Secure Checkout', si: 'ආරක්ෂිත ගෙවීම් ක්‍රම', ta: 'பாதுகாப்பான கட்டணம்' }, desc: { en: 'Pay securely via COD, PayHere, or bank transfer.', si: 'COD සහ බැංකු ගෙවීම් පහසුකම්.', ta: 'பாதுகாப்பான கட்டண முறைகள்.' } },
      { id: 'service', icon: 'Heart', title: { en: 'Dedicated Expert Support', si: 'විශේෂඥ පාරිභෝගික සහාය', ta: 'சிறந்த வாடிக்கையாளர் சேவை' }, desc: { en: 'Prompt assistance for orders, returns and warranty.', si: 'විශ්වාසනීය පාරිභෝගික සහාය.', ta: 'விரைவான சேவை மற்றும் ஆதரவு.' } }
    ],
    aboutTitle: { en: `Excellence, Integrity & Innovation in ${cleanName}`, si: `විශිෂ්ටත්වය සහ විශ්වාසය පෙරදැරි කරගත් සේවාව`, ta: `சிறப்பு மற்றும் நேர்மையான சேவை` },
    aboutPageTag: { en: `${safeId.toUpperCase()} SPECIALISTS`, si: `විශේෂඥ සේවාව`, ta: `சிறப்பு வல்லுநர்கள்` },
    aboutFocusDesc: { en: `Delivering industry-leading solutions with uncompromising quality standards and dedicated customer care.`, si: `උසස් ප්‍රමිතීන් සහිත සේවාව සහ පාරිභෝගික තෘප්තිය.`, ta: `உயர்தர தயாரிப்புகள் மற்றும் சிறந்த வாடிக்கையாளர் ஆதரவு.` },
    aboutText: {
      en: `Established with a vision for exceptional service and authentic craftsmanship in ${cleanName.toLowerCase()}, our enterprise serves individual buyers, enterprises, and trade partners across Sri Lanka.\n\nEvery product and service in our catalog adheres to rigorous standards of durability, precision, and value, backed by transparent warranty and prompt customer support.`,
      si: `ලාංකේය පාරිභෝගිකයන් වෙනුවෙන් උසස් තත්ත්වයේ නිෂ්පාදන සහ සේවාවන් සැපයීම අපගේ පරමාර්ථයයි.\n\nපාරිභෝගික තෘප්තිය සහ විශ්වාසනීයත්වය වෙනුවෙන් අප සැමවිටම කැපවී සිටිමු.`,
      ta: `இலங்கை வாடிக்கையாளர்களுக்கு சிறந்த தயாரிப்புகள் மற்றும் சேவைகளை வழங்குவதே எங்கள் நோக்கமாகும்.\n\nவாடிக்கையாளர் திருப்தியே எங்களின் முக்கிய குறிக்கோள்.`
    },
    aboutImage: runtimeDefaults?.aboutImage || bannerImg,
    aboutImageUrl: runtimeDefaults?.aboutImageUrl || runtimeDefaults?.aboutImage || bannerImg,
    aboutAward1Title: { en: 'Certified Industry Standard', si: 'ප්‍රමිති සහතිකය', ta: 'தரச்சான்றிதழ்' },
    aboutAward1Desc: { en: 'Validated processes complying with national specifications.', si: 'ජාතික ප්‍රමිතීන්ට අනුකූල නිෂ්පාදන.', ta: 'தேசிய தரத்திற்கு ஏற்ப தயாரிக்கப்பட்டது.' },
    aboutAward2Title: { en: 'Verified Customer Trust', si: 'පාරිභෝගික විශ්වාසය', ta: 'வாடிக்கையாளர் நம்பிக்கை' },
    aboutAward2Desc: { en: 'High customer satisfaction rating with verified repeat orders.', si: 'පාරිභෝගික ප්‍රසාදය දිනූ සේවාව.', ta: 'நம்பகமான வாடிக்கையாளர் ஆதரவு.' },
    contactWelcomeTag: { en: `${safeId.toUpperCase()} DESK`, si: `විමසීම් අංශය`, ta: `விசாரணை பிரிவு` },
    contactGreetingTitle: { en: `Connect with Our ${cleanName} Specialists`, si: `අපගේ විශේෂඥ නිලධාරීන් සම්බන්ධ කරගන්න`, ta: `எங்கள் நிபுணர்களை தொடர்பு கொள்ளவும்` },
    contactGreetingDesc: { en: `Get in touch for quotations, orders, technical specifications, or customer care inquiries.`, si: `ඇණවුම් සහ විමසීම් සඳහා අප හා සම්බන්ධ වන්න.`, ta: `ஆர்டர்கள் மற்றும் விபரங்களுக்கு எங்களை தொடர்பு கொள்ளவும்.` },
    contactAddress: 'Commercial Hub, Galle Road, Colombo 03, Sri Lanka',
    contactPhone: '+94 11 234 5678',
    contactEmail: `contact@${safeId.replace(/_/g, '')}.lk`,
    contactHours: 'Mon - Fri: 8:30 AM - 5:30 PM | Sat: 9:00 AM - 2:00 PM'
  };

  return runtimeDefaults ? { ...synthesized, ...runtimeDefaults, aboutImageUrl: runtimeDefaults.aboutImageUrl || runtimeDefaults.aboutImage || synthesized.aboutImage } : synthesized;
}
