import { SectorCopyTuple } from './industryFooterSectorTypes';

export function getTradeIndustrialDefaults(cleanName: string, siName: string, taName: string): SectorCopyTuple {
  return {
    subBandHeadline: {
      en: `Commercial-Grade ${cleanName} & B2B Supply`,
      si: `වාණිජ ප්‍රමිතියේ ${siName} සැපයුම් ජාලය`,
      ta: `வணிகத் தர ${taName} & மொத்த விநியோகம்`
    },
    subBandSubtext: {
      en: `Industrial specification compliance, bulk trade pricing, and reliable islandwide fleet logistics.`,
      si: `කාර්මික ප්‍රමිතීන්ට අනුකූලව තොග මිල ගණන් සහ විශ්වාසනීය බෙදාහැරීම් සේවාව.`,
      ta: `தொழில்துறை தர விவரக்குறிப்புகள், மொத்த விலை மற்றும் நம்பகமான விநியோகம்.`
    },
    subBandCta: { en: 'Browse Trade Catalog', si: 'වෙළඳ නාමාවලිය බලන්න', ta: 'வணிக பட்டியலை பார்க்க' },
    newsletterTitle: { en: 'Trade & Inventory Bulletins', si: 'වෙළඳ සහ තොග පුවත්', ta: 'வணிக & சரக்கு செய்திமடல்' },
    newsletterDesc: {
      en: `Receive bulk rate sheets, stock replenishment alerts, and commercial project quotes.`,
      si: `තොග මිල ලැයිස්තු, අලුත් තොග දැනුම්දීම් සහ වාණිජ දීමනා ලබාගන්න.`,
      ta: `மொத்த விலை பட்டியல்கள் மற்றும் சரக்கு புதுப்பிப்புகளைப் பெறுங்கள்.`
    },
    contactHubTitle: { en: 'Trade Distribution & Dispatch Yard', si: 'තොග බෙදාහැරීම් සහ සැපයුම් මධ්‍යස්ථානය', ta: 'மொத்த விநியோக & வணிக மையம்' },
    policies: [
      {
        id: 'pol-1',
        title: { en: 'Industrial Grade Compliance', si: 'කාර්මික ප්‍රමිති සහතිකය', ta: 'தொழில்துறை தர உத்தரவாதம்' },
        text: { en: 'Batch-inspected specifications ready for commercial and project deployment.', si: 'ව්‍යාපෘති සහ වාණිජ භාවිතය සඳහා පරීක්ෂා කළ උසස් ප්‍රමිතිය.', ta: 'வணிக மற்றும் திட்ட பயன்பாட்டிற்காக பரிசோதிக்கப்பட்ட தரம்.' },
        icon: 'ShieldCheck'
      },
      {
        id: 'pol-2',
        title: { en: 'Bulk Order & Fleet Dispatch', si: 'තොග ඇණවුම් සහ ප්‍රවාහන පහසුකම්', ta: 'மொத்த ஆர்டர் & வாகன விநியோகம்' },
        text: { en: 'Scheduled heavy-load delivery and formal VAT invoicing for businesses.', si: 'ආයතන සඳහා කඩිනම් තොග ප්‍රවාහනය සහ විධිමත් බිල්පත්.', ta: 'நிறுவனங்களுக்கான முறையான பில்லிங் மற்றும் மொத்த விநியோகம்.' },
        icon: 'Truck'
      },
      {
        id: 'pol-3',
        title: { en: 'Dedicated Trade Account Support', si: 'කැපවූ වෙළඳ ගිණුම් සහාය', ta: 'பிரத்யேக வணிக கணக்கு ஆதரவு' },
        text: { en: 'Fast technical specification assistance and custom quotation turnaround.', si: 'තාක්ෂණික උපදෙස් සහ කඩිනම් මිල ගණන් ඉදිරිපත් කිරීම.', ta: 'விரைவான தொழில்நுட்ப உதவி மற்றும் விலைப்புள்ளி சேவை.' },
        icon: 'Award'
      }
    ],
    glossaryTitle: { en: `${cleanName} Specification Guide`, si: `${siName} පිරිවිතර මඟපෙන්වීම`, ta: `${taName} தொழில்நுட்ப வழிகாட்டி` },
    glossaryDesc: {
      en: `Technical standards, sizing tolerance references, and B2B handling terms.`,
      si: `තාක්ෂණික ප්‍රමිතීන්, මිනුම් සහ වාණිජ සැපයුම් නියමයන්.`,
      ta: `தொழில்நுட்ப தரங்கள், அளவுகள் மற்றும் வணிக விவரங்கள்.`
    },
    slide1Title: { en: `Reliable ${cleanName}`, si: `විශ්වාසනීය ${siName}`, ta: `நம்பகமான ${taName}` },
    slide1Sub: { en: 'Engineered to commercial specifications with islandwide trade fulfillment.', si: 'වාණිජ ප්‍රමිතීන්ට අනුකූලව දිවයින පුරා බෙදාහැරීම.', ta: 'வணிக தரத்தில் நாடு தழுவிய விநியோகத்துடன்.' },
    slide1Cta: { en: 'Explore Trade Catalog', si: 'නාමාවලිය බලන්න', ta: 'பட்டியலை பார்க்க' },
    slide2Title: { en: 'Dedicated B2B Quotations', si: 'විශේෂිත වාණිජ මිල ගණන්', ta: 'வணிக விலைப்புள்ளி சேவை' },
    slide2Sub: { en: 'Transparent pricing, verified stock counts, and scheduled logistics.', si: 'විනිවිද පෙනෙන මිල ගණන් සහ කාලසටහන්ගත බෙදාහැරීම.', ta: 'தெளிவான விலை மற்றும் திட்டமிட்ட விநியோகம்.' },
    slide2Cta: { en: 'Request Quote', si: 'අප අමතන්න', ta: 'தொடர்பு கொள்ள' }
  };
}

export function getServicesExperienceDefaults(cleanName: string, siName: string, taName: string): SectorCopyTuple {
  return {
    subBandHeadline: {
      en: `Trusted Appointments & Verified ${cleanName}`,
      si: `විශ්වාසනීය වෙන්කරවා ගැනීම් සහ ${siName}`,
      ta: `நம்பகமான முன்பதிவு & ${taName}`
    },
    subBandSubtext: {
      en: `Certified specialists, transparent scheduling, and tailored service packages for individuals and organizations.`,
      si: `පළපුරුදු විශේෂඥයන්, විනිවිද පෙනෙන කාලසටහන් සහ පහසු වෙන්කරවා ගැනීම්.`,
      ta: `சான்றளிக்கப்பட்ட நிபுணர்கள், வெளிப்படையான அட்டவணை மற்றும் எளிதான முன்பதிவு.`
    },
    subBandCta: { en: 'Explore Packages', si: 'පැකේජ බලන්න', ta: 'தொகுப்புகளை பார்க்க' },
    newsletterTitle: { en: 'Schedules & Client Updates', si: 'කාලසටහන් සහ සේවා පුවත්', ta: 'அட்டவணை & சேவை செய்திமடல்' },
    newsletterDesc: {
      en: `Receive upcoming slot availability, seasonal ${cleanName.toLowerCase()} packages, and client advisories.`,
      si: `නව කාලසටහන්, විශේෂ සේවා පැකේජ සහ වට්ටම් පිළිබඳව දැනුවත් වන්න.`,
      ta: `கிடைக்கும் நேரங்கள் மற்றும் சிறப்பு சேவை சலுகைகளைப் பெறுங்கள்.`
    },
    contactHubTitle: { en: 'Client Reception & Operations Desk', si: 'පාරිභෝගික පිළිගැනීමේ සහ සේවා මධ්‍යස්ථානය', ta: 'வாடிக்கையாளர் வரவேற்பு & சேவை மையம்' },
    policies: [
      {
        id: 'pol-1',
        title: { en: 'Certified Specialists & Safety', si: 'සුදුසුකම්ලත් විශේෂඥ සේවාව', ta: 'சான்றளிக்கப்பட்ட நிபுணர்கள்' },
        text: { en: 'Every engagement follows documented safety, compliance, and quality checklists.', si: 'සියලුම සේවාවන් ආරක්ෂිත හා විධිමත් ප්‍රමිතීන්ට අනුව සිදුකෙරේ.', ta: 'ஒவ்வொரு சேவையும் அங்கீகரிக்கப்பட்ட பாதுகாப்பு மற்றும் தர விதிகளுடன் வழங்கப்படுகிறது.' },
        icon: 'Award'
      },
      {
        id: 'pol-2',
        title: { en: 'Transparent Scheduling & Rates', si: 'විනිවිද පෙනෙන මිල සහ කාලසටහන්', ta: 'வெளிப்படையான கட்டணம் & நேரம்' },
        text: { en: 'Clear upfront pricing with instant booking confirmation and SMS/WhatsApp reminders.', si: 'පැහැදිලි මිල ගණන් සහ ක්ෂණික වෙන්කරවා ගැනීමේ තහවුරු කිරීම.', ta: 'தெளிவான கட்டணம் மற்றும் உடனடி முன்பதிவு உறுதிப்படுத்தல்.' },
        icon: 'ShieldCheck'
      },
      {
        id: 'pol-3',
        title: { en: 'Client Satisfaction Guarantee', si: 'පාරිභෝගික තෘප්තිමත් සහතිකය', ta: 'வாடிக்கையாளர் திருப்தி உத்தரவாதம்' },
        text: { en: 'Dedicated follow-up coordination and responsive rescheduling flexibility.', si: 'පසු විපරම් සේවාව සහ නම්‍යශීලී දින වෙනස් කිරීමේ පහසුකම.', ta: 'தொடர் ஆதரவு மற்றும் எளிதான தேதி மாற்ற வசதி.' },
        icon: 'Heart'
      }
    ],
    glossaryTitle: { en: `${cleanName} Service Guide`, si: `${siName} සේවා මඟපෙන්වීම`, ta: `${taName} சேவை வழிகாட்டி` },
    glossaryDesc: {
      en: `Service scopes, booking procedures, and client preparation checklists.`,
      si: `සේවා විෂය පථයන්, වෙන්කරවා ගැනීමේ පිළිවෙත් සහ සූදානම් වීමේ උපදෙස්.`,
      ta: `சேவை விவரங்கள், முன்பதிவு நடைமுறைகள் மற்றும் வழிகாட்டுதல்கள்.`
    },
    slide1Title: { en: `Trusted ${cleanName}`, si: `විශ්වාසනීය ${siName}`, ta: `நம்பகமான ${taName}` },
    slide1Sub: { en: 'Certified expertise, transparent pricing, and responsive scheduling.', si: 'සුදුසුකම්ලත් විශේෂඥ සේවාව සහ පැහැදිලි මිල ගණන්.', ta: 'சான்றளிக்கப்பட்ட சேவை மற்றும் வெளிப்படையான கட்டணம்.' },
    slide1Cta: { en: 'View Services', si: 'සේවාවන් බලන්න', ta: 'சேவைகளை பார்க்க' },
    slide2Title: { en: 'Book With Confidence', si: 'විශ්වාසයෙන් වෙන්කරවා ගන්න', ta: 'நம்பிக்கையுடன் முன்பதிவு செய்யுங்கள்' },
    slide2Sub: { en: 'Islandwide coordination and dedicated client support desk.', si: 'දිවයින පුරා සම්බන්ධීකරණය සහ කැපවූ පාරිභෝගික සහාය.', ta: 'நாடு தழுவிய ஒருங்கிணைப்பு மற்றும் வாடிக்கையாளர் ஆதரவு.' },
    slide2Cta: { en: 'Contact Desk', si: 'අප අමතන්න', ta: 'தொடர்பு கொள்ள' }
  };
}

export function getFallbackSectorDefaults(cleanName: string, siName: string, taName: string): SectorCopyTuple {
  return {
    subBandHeadline: {
      en: `Thoughtfully Curated ${cleanName} Collections`,
      si: `සුවිශේෂී ${siName} එකතුව`,
      ta: `சிறப்பாக வடிவமைக்கப்பட்ட ${taName} தொகுப்பு`
    },
    subBandSubtext: {
      en: `Fresh curated selections, thoughtful presentation, and dependable islandwide doorstep delivery.`,
      si: `අගනා තෝරාගැනීම්, ආකර්ෂණීය ඇසුරුම් සහ විශ්වාසනීය දිවයින පුරා බෙදාහැරීම.`,
      ta: `புதிய தேர்வுகள், அழகான பேக்கிங் மற்றும் நம்பகமான நாடு தழுவிய விநியோகம்.`
    },
    subBandCta: { en: 'Explore Collection', si: 'නිෂ්පාදන බලන්න', ta: 'தொகுப்பை பார்க்க' },
    newsletterTitle: { en: 'Seasonal Gifting & Care Notes', si: 'උත්සව තෑගි සහ නවතම පුවත්', ta: 'சிறப்பு சலுகை செய்திமடல்' },
    newsletterDesc: {
      en: `Subscribe for occasion reminders, new ${cleanName.toLowerCase()} arrivals, and exclusive seasonal savings.`,
      si: `විශේෂ අවස්ථා මතක් කිරීම්, නව එකතු සහ සෘතුමය වට්ටම් ලබාගන්න.`,
      ta: `சிறப்பு நிகழ்வு அறிவிப்புகள், புதிய வரவுகள் மற்றும் தள்ளுபடிகளைப் பெறுங்கள்.`
    },
    contactHubTitle: { en: 'Storefront Concierge & Dispatch Hub', si: 'පාරිභෝගික සේවා සහ බෙදාහැරීම් මධ්‍යස්ථානය', ta: 'வாடிக்கையாளர் சேவை & விநியோக மையம்' },
    policies: [
      {
        id: 'pol-1',
        title: { en: 'Freshness & Presentation Assured', si: 'නැවුම්බව සහ ඇසුරුම් සහතිකය', ta: 'தரம் மற்றும் பேக்கிங் உத்தரவாதம்' },
        text: { en: 'Handpicked items inspected for quality and packed with care prior to dispatch.', si: 'බෙදාහැරීමට පෙර ගුණාත්මකභාවය පරීක්ෂා කර ආකර්ෂණීයව ඇසුරුම් කෙරේ.', ta: 'அனுப்பும் முன் தரம் பரிசோதிக்கப்பட்டு அழகாக பேக் செய்யப்படுகிறது.' },
        icon: 'Award'
      },
      {
        id: 'pol-2',
        title: { en: 'Reliable Islandwide Delivery', si: 'විශ්වාසනීය බෙදාහැරීම', ta: 'நம்பகமான விநியோகம்' },
        text: { en: 'Prompt scheduled courier delivery across Sri Lanka with tracking updates.', si: 'දිවයින පුරා නියමිත වේලාවට කඩිනමින් බෙදාහැරේ.', ta: 'இலங்கை முழுவதும் குறித்த நேரத்தில் கண்காணிப்புடன் விநியோகம்.' },
        icon: 'Truck'
      },
      {
        id: 'pol-3',
        title: { en: 'Encrypted & Flexible Checkout', si: 'ආරක්ෂිත සහ පහසු ගෙවීම්', ta: 'பாதுகாப்பான எளிய கட்டணம்' },
        text: { en: 'Supports Cash on Delivery, card payments, and bank transfers safely.', si: 'COD, කාඩ්පත් සහ බැංකු හුවමාරු සඳහා ආරක්ෂිතව සහය දක්වයි.', ta: 'COD, அட்டை மற்றும் வங்கி பரிமாற்றங்களுக்கு பாதுகாப்பான ஆதரவு.' },
        icon: 'ShieldCheck'
      }
    ],
    glossaryTitle: { en: `${cleanName} Selection & Care Guide`, si: `${siName} තේරීම් සහ සත්කාර මඟපෙන්වීම`, ta: `${taName} தேர்வு & பராமரிப்பு வழிகாட்டி` },
    glossaryDesc: {
      en: `Product quality benchmarks, care practices, and thoughtful gifting standards.`,
      si: `නිෂ්පාදන තත්ත්ව ප්‍රමිතීන් සහ සත්කාර උපදෙස්.`,
      ta: `தயாரிப்பு தர அளவுகோல்கள் மற்றும் பராமரிப்பு தகவல்கள்.`
    },
    slide1Title: { en: `Curated ${cleanName}`, si: `විශිෂ්ට ${siName}`, ta: `சிறந்த ${taName}` },
    slide1Sub: { en: 'Quality selections delivered promptly with dedicated customer care.', si: 'විශ්වාසනීය පාරිභෝගික සේවාවක් සමඟ කඩිනමින් බෙදාහැරේ.', ta: 'சிறந்த வாடிக்கையாளர் சேவையுடன் விரைவாக வழங்கப்படுகிறது.' },
    slide1Cta: { en: 'Shop Now', si: 'දැන් මිලදී ගන්න', ta: 'இப்போதே வாங்க' },
    slide2Title: { en: 'Nationwide Tracked Delivery', si: 'දිවයින පුරා බෙදාහැරීම', ta: 'நாடு தழுவிய விநியோகம்' },
    slide2Sub: { en: 'Safe packaging and flexible payment options at checkout.', si: 'ආරක්ෂිත ඇසුරුම් සහ පහසු ගෙවීම් විකල්ප.', ta: 'பாதுகாப்பான பேக்கிங் மற்றும் எளிய கட்டண முறைகள்.' },
    slide2Cta: { en: 'Our Story', si: 'අපේ කතාව', ta: 'எங்கள் கதை' }
  };
}
