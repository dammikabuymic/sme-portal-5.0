import { SectorCopyTuple } from './industryFooterSectorTypes';

export function getFoodAgricultureDefaults(cleanName: string, siName: string, taName: string): SectorCopyTuple {
  return {
    subBandHeadline: {
      en: `Farm-Fresh ${cleanName} Direct to Your Table`,
      si: `නැවුම් ${siName} සෘජුවම ඔබ වෙත`,
      ta: `புதிய ${taName} நேரடியாக உங்கள் இல்லத்திற்கு`
    },
    subBandSubtext: {
      en: `Small-batch artisanal ${cleanName.toLowerCase()} prepared with strict hygiene, pure natural ingredients, and sealed freshness.`,
      si: `උසස් සනීපාරක්ෂාව සහ ස්වාභාවික අමුද්‍රව්‍ය යොදා සැකසූ නැවුම් නිෂ්පාදන.`,
      ta: `உயர்ந்த சுகாதாரம் மற்றும் இயற்கை பொருட்களால் தயாரிக்கப்பட்ட புதிய தயாரிப்புகள்.`
    },
    subBandCta: { en: 'Explore Selection', si: 'නිෂ්පාදන බලන්න', ta: 'தயாரிப்புகளை பார்க்க' },
    newsletterTitle: { en: 'Fresh Release Newsletter', si: 'නව නිෂ්පාදන පුවත්', ta: 'புதிய தயாரிப்பு செய்திமடல்' },
    newsletterDesc: {
      en: `Get notified on fresh small-batch ${cleanName.toLowerCase()} releases, seasonal hampers, and member privileges.`,
      si: `නව අස්වැන්න, විශේෂ පැකේජ සහ සෘතුමය වට්ටම් පිළිබඳ තොරතුරු ලබාගන්න.`,
      ta: `புதிய தொகுப்புகள், பரிசுப் பெட்டிகள் மற்றும் சிறப்பு தள்ளுபடி விவரங்களைப் பெறுங்கள்.`
    },
    contactHubTitle: { en: 'Production & Fulfillment Center', si: 'නිෂ්පාදන සහ බෙදාහැරීම් මධ්‍යස්ථානය', ta: 'உற்பத்தி & விநியோக மையம்' },
    policies: [
      {
        id: 'pol-1',
        title: { en: 'Food Safety & Hygiene Assured', si: 'ආහාර සනීපාරක්ෂණ සහතිකය', ta: 'உணவு பாதுகாப்பு உத்தரவாதம்' },
        text: { en: 'Prepared in inspected clean-room facilities using authentic local ingredients.', si: 'පරීක්ෂා කළ උසස් සනීපාරක්ෂක ප්‍රමිතීන් යටතේ නිපදවනු ලැබේ.', ta: 'சரிபார்க்கப்பட்ட சுகாதாரமான சூழலில் தூய பொருட்களால் தயாரிக்கப்படுகிறது.' },
        icon: 'ShieldCheck'
      },
      {
        id: 'pol-2',
        title: { en: 'Fresh Sealed Packaging', si: 'නැවුම්බව රැකෙන ඇසුරුම්', ta: 'புத்துணர்ச்சி காக்கும் பேக்கிங்' },
        text: { en: 'Tamper-proof aroma-lock seals preserve natural flavor and shelf life.', si: 'ස්වාභාවික රසය සහ සුවඳ ආරක්ෂා වන සුරක්ෂිත ඇසුරුම්.', ta: 'இயற்கையான சுவை மற்றும் மணம் மாறாத பாதுகாப்பான பேக்கிங்.' },
        icon: 'Award'
      },
      {
        id: 'pol-3',
        title: { en: 'Priority Dispatch Courier', si: 'කඩිනම් දිවයින පුරා බෙදාහැරීම', ta: 'விரைவான நாடு தழுவிய விநியோகம்' },
        text: { en: 'Insulated and cushioned shipping nationwide with verified order tracking.', si: 'දිවයින පුරා ආරක්ෂිතව සහ කඩිනමින් බෙදාහැරේ.', ta: 'நாடு முழுவதும் பாதுகாப்பாக மற்றும் விரைவாக அனுப்பப்படுகிறது.' },
        icon: 'Truck'
      }
    ],
    glossaryTitle: { en: `${cleanName} Quality & Care Guide`, si: `${siName} ප්‍රමිති මඟපෙන්වීම`, ta: `${taName} தர வழிகாட்டி` },
    glossaryDesc: {
      en: `Ingredient grades, storage practices, and culinary standards for ${cleanName.toLowerCase()}.`,
      si: `අමුද්‍රව්‍ය ශ්‍රේණි, ගබඩා කිරීමේ උපදෙස් සහ තත්ත්ව ප්‍රමිතීන්.`,
      ta: `மூலப்பொருள் தரம், சேமிப்பு முறைகள் மற்றும் தர விவரங்கள்.`
    },
    slide1Title: { en: `Artisanal ${cleanName}`, si: `උසස් ${siName}`, ta: `சிறந்த ${taName}` },
    slide1Sub: { en: 'Crafted fresh in small batches with verified local provenance.', si: 'විශ්වාසනීය දේශීය අමුද්‍රව්‍ය වලින් නැවුම්ව සැකසූ නිෂ්පාදන.', ta: 'தூய உள்ளூர் பொருட்களால் புதியதாக தயாரிக்கப்பட்டது.' },
    slide1Cta: { en: 'Shop Collection', si: 'නිෂ්පාදන බලන්න', ta: 'பொருட்களை பார்க்க' },
    slide2Title: { en: 'Freshness Sealed & Tracked', si: 'නැවුම්බව සහ ආරක්ෂිත බෙදාහැරීම', ta: 'பாதுகாப்பான விநியோகம்' },
    slide2Sub: { en: 'Islandwide doorstep courier delivery within 24–48 hours.', si: 'පැය 24–48 තුළ දිවයින පුරා බෙදාහැරීම.', ta: '24–48 மணி நேரத்தில் விரைவு விநியோகம்.' },
    slide2Cta: { en: 'Our Story', si: 'අපේ කතාව', ta: 'எங்கள் கதை' }
  };
}

export function getFashionArtisanDefaults(cleanName: string, siName: string, taName: string): SectorCopyTuple {
  return {
    subBandHeadline: {
      en: `Handcrafted Heritage & Authentic ${cleanName}`,
      si: `අත්කම් විශිෂ්ටත්වය සහිත ${siName}`,
      ta: `கைவினைச் சிறப்பு மற்றும் உண்மையான ${taName}`
    },
    subBandSubtext: {
      en: `Timeless pieces curated for authenticity, fine craftsmanship, and ethical artisan fair trade.`,
      si: `අසමසම නිමාව, සත්‍යතාව සහ සාධාරණ වෙළඳ පදනම යටතේ නිර්මාණය කළ එකතුව.`,
      ta: `நம்பகத்தன்மை, நேர்த்தியான கைவினை மற்றும் நியாயமான வர்த்தகத்துடன் வடிவமைப்பட்டது.`
    },
    subBandCta: { en: 'Explore Collection', si: 'එකතුව බලන්න', ta: 'தொகுப்பை பார்க்க' },
    newsletterTitle: { en: 'Lookbook & Collector Notes', si: 'නව එකතු සහ විලාසිතා පුවත්', ta: 'புதிய தொகுப்பு செய்திமடல்' },
    newsletterDesc: {
      en: `Subscribe for limited-edition ${cleanName.toLowerCase()} releases, private previews, and care tips.`,
      si: `සීමිත නව නිර්මාණ, විශේෂ පූර්ව දර්ශන සහ සංරක්ෂණ උපදෙස් ලබාගන්න.`,
      ta: `புதிய வடிவமைப்புகள், சிறப்பு வெளியீடுகள் மற்றும் பராமரிப்பு குறிப்புகளைப் பெறுங்கள்.`
    },
    contactHubTitle: { en: 'Flagship Atelier & Showroom', si: 'ප්‍රධාන ප්‍රදර්ශනාගාරය සහ සේවා අංශය', ta: 'முதன்மை காட்சியகம் & சேவை மையம்' },
    policies: [
      {
        id: 'pol-1',
        title: { en: 'Verified Craft & Authenticity', si: 'සත්‍යතාව සහ අත්කම් සහතිකය', ta: 'நம்பகத்தன்மை & கைவினை சான்று' },
        text: { en: 'Guaranteed authentic materials, ethical workshops, and meticulous finishing.', si: 'සත්‍ය අමුද්‍රව්‍ය සහ පළපුරුදු ශිල්පීන්ගේ විශිෂ්ට නිමාව සහතික කෙරේ.', ta: 'உண்மையான மூலப்பொருட்கள் மற்றும் திறமையான கைவினைத் தரம் உறுதி.' },
        icon: 'Award'
      },
      {
        id: 'pol-2',
        title: { en: 'Insured Protective Packaging', si: 'ආරක්ෂිත රක්ෂිත ඇසුරුම්', ta: 'பாதுகாப்பான காப்பீட்டு பேக்கிங்' },
        text: { en: 'Dispatched in rigid gift-ready presentation boxes with courier tracking.', si: 'තෑගි සඳහා සුදුසු ආරක්ෂිත පෙට්ටි තුළ රක්ෂිතව බෙදාහැරේ.', ta: 'பரிசுக்குரிய பாதுகாப்பான பெட்டிகளில் கண்காணிப்புடன் அனுப்பப்படுகிறது.' },
        icon: 'ShieldCheck'
      },
      {
        id: 'pol-3',
        title: { en: 'Easy Exchange & Fit Care', si: 'පහසු හුවමාරු සහ ප්‍රමාණ සහාය', ta: 'எளிதான மாற்றம் & அளவு சேவை' },
        text: { en: 'Hassle-free 14-day size exchanges and dedicated artisan aftercare support.', si: 'දින 14ක් ඇතුළත පහසු ප්‍රමාණ හුවමාරු සහ පසු-සේවා සහාය.', ta: '14 நாட்களுக்குள் எளிதான அளவு மாற்றம் மற்றும் வாடிக்கையாளர் சேவை.' },
        icon: 'Heart'
      }
    ],
    glossaryTitle: { en: `${cleanName} Craft & Care Guide`, si: `${siName} නිමාව සහ සත්කාර මඟපෙන්වීම`, ta: `${taName} தரம் மற்றும் பராமரிப்பு வழிகாட்டி` },
    glossaryDesc: {
      en: `Material specifications, sizing nuances, and preservation tips for your heirloom items.`,
      si: `අමුද්‍රව්‍ය ප්‍රමිතීන්, ප්‍රමාණ තෝරාගැනීම් සහ ආරක්ෂිතව තබාගැනීමේ උපදෙස්.`,
      ta: `பொருட்களின் தரம், அளவு விவரங்கள் மற்றும் பாதுகாப்பான பராமரிப்பு குறிப்புகள்.`
    },
    slide1Title: { en: `Curated ${cleanName}`, si: `විශිෂ්ට ${siName}`, ta: `சிறந்த ${taName}` },
    slide1Sub: { en: 'Fine craftsmanship, authentic materials, and distinctive island artistry.', si: 'සත්‍ය අමුද්‍රව්‍ය සහ සූක්ෂ්ම අත්කම් නිමාව.', ta: 'உண்மையான பொருட்கள் மற்றும் நேர்த்தியான கைவினை.' },
    slide1Cta: { en: 'Browse Collection', si: 'එකතුව බලන්න', ta: 'தொகுப்பை பார்க்க' },
    slide2Title: { en: 'Certified & Insured Delivery', si: 'සහතික කළ රක්ෂිත බෙදාහැරීම', ta: 'சான்றளிக்கப்பட்ட பாதுகாப்பான விநியோகம்' },
    slide2Sub: { en: 'Gift-ready presentation with prompt islandwide courier tracking.', si: 'දිවයින පුරා ආරක්ෂිත කුරියර් බෙදාහැරීම.', ta: 'நாடு முழுவதும் பாதுகாப்பான விரைவு விநியோகம்.' },
    slide2Cta: { en: 'Our Heritage', si: 'අපේ උරුමය', ta: 'எங்கள் பாரம்பரியம்' }
  };
}

export function getConsumerProductsDefaults(cleanName: string, siName: string, taName: string): SectorCopyTuple {
  return {
    subBandHeadline: {
      en: `Trusted Everyday Excellence in ${cleanName}`,
      si: `විශ්වාසනීය ${siName} එකතුව`,
      ta: `நம்பகமான ${taName} தொகுப்பு`
    },
    subBandSubtext: {
      en: `Manufacturer-verified products, official Sri Lankan warranty coverage, and dedicated customer support.`,
      si: `නිල වගකීම් සහතිකය, පරීක්ෂා කළ ප්‍රමිතිය සහ විශ්වාසනීය පාරිභෝගික සේවාව.`,
      ta: `அதிகாரப்பூர்வ உத்தரவாதம், சரிபார்க்கப்பட்ட தரம் மற்றும் சிறந்த வாடிக்கையாளர் சேவை.`
    },
    subBandCta: { en: 'Shop Products', si: 'නිෂ්පාදන බලන්න', ta: 'பொருட்களை பார்க்க' },
    newsletterTitle: { en: 'Product Launch & Deals Alert', si: 'නව නිෂ්පාදන සහ වට්ටම් පුවත්', ta: 'புதிய அறிமுகம் & சலுகை செய்திமடல்' },
    newsletterDesc: {
      en: `Receive early access to seasonal bundles, new arrivals in ${cleanName.toLowerCase()}, and warranty reminders.`,
      si: `නව නිෂ්පාදන, වාරික දීමනා සහ විශේෂ වට්ටම් කෙලින්ම ඔබගේ ඊමේල් වෙත ගෙන්වා ගන්න.`,
      ta: `புதிய தயாரிப்பு வெளியீடுகள் மற்றும் சிறப்பு சலுகைகளை உடனுக்குடன் பெறுங்கள்.`
    },
    contactHubTitle: { en: 'Flagship Showroom & Warranty Desk', si: 'ප්‍රධාන ප්‍රදර්ශනාගාරය සහ වගකීම් අංශය', ta: 'முதன்மை காட்சியகம் & உத்தரவாத மையம்' },
    policies: [
      {
        id: 'pol-1',
        title: { en: 'Official Quality & Warranty Guarantee', si: 'නිල තත්ත්ව සහ වගකීම් සහතිකය', ta: 'அதிகாரப்பூர்வ தர உத்தரவாதம்' },
        text: { en: '100% genuine items inspected before dispatch with official local support.', si: 'බෙදාහැරීමට පෙර පරීක්ෂා කළ 100% අව්‍යාජ නිෂ්පාදන.', ta: 'அனுப்புவதற்கு முன் பரிசோதிக்கப்பட்ட 100% உண்மையான தயாரிப்புகள்.' },
        icon: 'ShieldCheck'
      },
      {
        id: 'pol-2',
        title: { en: 'Insured Islandwide Transit', si: 'දිවයින පුරා රක්ෂිත බෙදාහැරීම', ta: 'நாடு தழுவிய காப்பீட்டு விநியோகம்' },
        text: { en: 'Shock-protected packaging and live courier tracking across all 25 districts.', si: 'දිස්ත්‍රික්ක 25 පුරා ආරක්ෂිත ඇසුරුම් සහ කඩිනම් බෙදාහැරීම.', ta: '25 மாவட்டங்களுக்கும் பாதுகாப்பான பேக்கிங் மற்றும் கண்காணிப்பு விநியோகம்.' },
        icon: 'Truck'
      },
      {
        id: 'pol-3',
        title: { en: 'Flexible Checkout & Support', si: 'පහසු ගෙවීම් සහ සහාය සේවාව', ta: 'எளிய கட்டணம் & வாடிக்கையாளர் ஆதரவு' },
        text: { en: 'Pay via Cash on Delivery, bank transfer, or cards with 7-day defect replacement.', si: 'COD, කාඩ්පත් සහ බැංකු ගෙවීම් සමඟ දින 7 ප්‍රතිස්ථාපන පහසුකම.', ta: 'COD, அட்டை அல்லது வங்கி பரிமாற்றம் மற்றும் 7 நாட்கள் மாற்று உத்தரவாதம்.' },
        icon: 'Award'
      }
    ],
    glossaryTitle: { en: `${cleanName} Buyer & Care Guide`, si: `${siName} පාරිභෝගික මඟපෙන්වීම`, ta: `${taName} வாங்குபவர் வழிகாட்டி` },
    glossaryDesc: {
      en: `Key specifications, compatibility checks, and long-term product care standards.`,
      si: `ප්‍රධාන පිරිවිතර, ගුණාත්මක සාධක සහ භාවිත උපදෙස්.`,
      ta: `முக்கிய விவரக்குறிப்புகள், பயன்பாடு மற்றும் பராமரிப்பு தகவல்கள்.`
    },
    slide1Title: { en: `Modern ${cleanName}`, si: `නවීන ${siName}`, ta: `நவீன ${taName}` },
    slide1Sub: { en: 'Engineered for reliability, comfort, and lasting everyday value.', si: 'විශ්වාසනීය බව සහ දිගුකාලීන පැවැත්ම සඳහා නිර්මාණය කර ඇත.', ta: 'நம்பகத்தன்மை மற்றும் நீடித்த தரத்திற்காக உருவாக்கப்பட்டது.' },
    slide1Cta: { en: 'Explore Catalog', si: 'නාමාවලිය බලන්න', ta: 'பொருட்களை பார்க்க' },
    slide2Title: { en: 'Verified Brand Warranty', si: 'සහතික කළ වගකීම් සහතිකය', ta: 'சான்றளிக்கப்பட்ட உத்தரவாதம்' },
    slide2Sub: { en: 'Tracked courier shipping and responsive local after-sales care.', si: 'කඩිනම් කුරියර් බෙදාහැරීම සහ අලෙවියෙන් පසු සේවාව.', ta: 'விரைவான விநியோகம் மற்றும் விற்பனைக்குப் பிந்தைய சேவை.' },
    slide2Cta: { en: 'About Us', si: 'අප ගැන', ta: 'எங்களை பற்றி' }
  };
}
