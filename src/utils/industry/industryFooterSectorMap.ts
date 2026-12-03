import { SectorCopyTuple } from './industryFooterSectorTypes';

export const SECTOR_COPY_BY_INDUSTRY: Partial<Record<string, Partial<SectorCopyTuple>>> = {
  jewellery_accessories: {
    subBandHeadline: {
      en: 'Certified Ceylon Gems & Hallmarked Fine Jewellery',
      si: 'සහතික කළ ලංකා මැණික් සහ ප්‍රමිතිගත ස්වර්ණාභරණ',
      ta: 'சான்றளிக்கப்பட்ட இலங்கை ரத்தினங்கள் மற்றும் தங்க நகைகள்'
    },
    subBandSubtext: {
      en: 'Natural unheated sapphires, 18K/22K hallmarked precious metals, and GIA/NGJA lab certification on every piece.',
      si: 'ස්වභාවික තාප පිරියම් නොකළ මැණික්, කැරට් 18/22 රන් සහ රසායනාගාර සහතිකය සමඟ පිරිනැමේ.',
      ta: 'இயற்கை ரத்தினங்கள், 18K/22K ஹால்மார்க் தங்கம் மற்றும் ஆய்வக சான்றிதழுடன் வழங்கப்படுகிறது.'
    },
    subBandCta: { en: 'Explore Jewellery', si: 'ස්වර්ණාභරණ බලන්න', ta: 'நகைகளை பார்க்க' },
    newsletterTitle: { en: 'Vault & Collection Dispatch', si: 'නවතම මැණික් සහ ආභරණ පුවත්', ta: 'நகை தொகுப்பு செய்திமடல்' },
    newsletterDesc: {
      en: 'Receive private viewing invitations, newly certified gemstone releases, and bespoke jewellery care guides.',
      si: 'නව මැණික් එකතු, පුද්ගලික ප්‍රදර්ශන සහ ස්වර්ණාභරණ සත්කාර උපදෙස් ලබාගන්න.',
      ta: 'புதிய ரத்தின வெளியீடுகள், தனிப்பட்ட பார்வை அழைப்புகள் மற்றும் நகை பராமரிப்பு தகவல்களைப் பெறுங்கள்.'
    },
    contactHubTitle: { en: 'Gemological Salon & Client Desk', si: 'මැණික් ප්‍රදර්ශනාගාරය සහ සේවා අංශය', ta: 'ரத்தின காட்சியகம் & வாடிக்கையாளர் பிரிவு' },
    policies: [
      {
        id: 'pol-1',
        title: { en: 'NGJA & GIA Gemstone Assurance', si: 'NGJA සහ GIA මැණික් සහතිකය', ta: 'NGJA & GIA ரத்தின உத்தரவாதம்' },
        text: { en: 'Every sapphire and precious stone ships with independent gemological verification.', si: 'සෑම මැණික් ගලක් සඳහාම පිළිගත් රසායනාගාර තත්ත්ව සහතිකයක් හිමිවේ.', ta: 'ஒவ்வொரு ரத்தினமும் சுயாதீன ஆய்வக சான்றிதழுடன் வழங்கப்படுகிறது.' },
        icon: 'Award'
      },
      {
        id: 'pol-2',
        title: { en: 'Hallmarked Purity & Insured Vault Transit', si: 'ප්‍රමිතිගත රන් සහ රක්ෂිත ප්‍රවාහනය', ta: 'ஹால்மார்க் தரம் & காப்பீட்டு விநியோகம்' },
        text: { en: 'Precious settings stamped for metal purity and delivered in tamper-evident insured parcels.', si: 'රන් පිරිසිදුකම සහතික කර ආරක්ෂිත රක්ෂිත පාර්සල් මඟින් බෙදාහැරේ.', ta: 'தங்கத் தரம் முத்திரையிடப்பட்டு முழு காப்பீட்டுடன் பாதுகாப்பாக அனுப்பப்படும்.' },
        icon: 'ShieldCheck'
      },
      {
        id: 'pol-3',
        title: { en: 'Complimentary Sizing & Lifetime Cleaning', si: 'මුදු ප්‍රමාණ සැකසීම සහ ජීවිත කාලීන පිරිසිදු කිරීම', ta: 'இலவச அளவு மாற்றம் & வாழ்நாள் சுத்தம்' },
        text: { en: '14-day easy ring resizing exchange plus annual ultrasonic polishing at our salon.', si: 'දින 14ක් ඇතුළත ප්‍රමාණ වෙනස් කිරීමේ පහසුව සහ නොමිලේ ඔප දැමීමේ සේවාව.', ta: '14 நாட்களில் அளவு மாற்றம் மற்றும் வருடாந்திர இலவச பாலிஷ் சேவை.' },
        icon: 'Sparkles'
      }
    ],
    glossaryTitle: { en: 'Gemology & Metal Hallmark Guide', si: 'මැණික් සහ රන් ප්‍රමිති මඟපෙන්වීම', ta: 'ரத்தினம் மற்றும் ஹால்மார்க் வழிகாட்டி' },
    glossaryDesc: {
      en: 'Essential carats, treatment disclosures, clarity grading, and precious metal care standards.',
      si: 'කැරට් අගය, ස්වභාවික තත්ත්වය සහ ආභරණ සංරක්ෂණ ප්‍රමිතීන්.',
      ta: 'காரட் மதிப்பு, இயற்கை தரம் மற்றும் நகை பராமரிப்பு விவரங்கள்.'
    }
  },
  spices_condiments: {
    subBandHeadline: {
      en: 'Direct Sustainable Agro-Forestry Network',
      si: 'තිරසාර කෘෂි වන විද්‍යා ජාලය',
      ta: 'நிலையான விவசாய-வனவியல் வலையமைப்பு'
    },
    subBandSubtext: {
      en: 'Single-origin forest garden spices, artisan teas, and herbal harvests traceable to verified Sri Lankan growers.',
      si: 'තහවුරු කරන ලද ශ්‍රී ලාංකික ගොවීන්ගෙන් සෘජුව ලබාගත් කුළුබඩු සහ තේ.',
      ta: 'சரிபார்க்கப்பட்ட இலங்கை விவசாயிகளிடமிருந்து நேரடியாகப் பெறப்பட்ட மசாலா மற்றும் தேநீர்.'
    },
    subBandCta: { en: 'Explore Harvest', si: 'අස්වැන්න ගවේෂණය කරන්න', ta: 'அறுவடையை ஆராயுங்கள்' },
    newsletterTitle: { en: 'Harvest Newsletter', si: 'අස්වැන්න පුවත් පත්‍රිකාව', ta: 'அறுவடை செய்திமடல்' },
    newsletterDesc: {
      en: 'Receive quarterly spice harvest dispatches, batch origin notes, and direct grower offers.',
      si: 'නව කුළුබඩු අස්වැන්න තොරතුරු, කාණ්ඩ විස්තර සහ සෘජු වට්ටම් ලබාගන්න.',
      ta: 'புதிய மசாலா அறுவடை செய்திகள் மற்றும் சிறப்பு சலுகைகளைப் பெறுங்கள்.'
    },
    contactHubTitle: { en: 'Estate Processing Center', si: 'වතු සැකසුම් මධ්‍යස්ථානය', ta: 'தோட்ட செயலாக்க மையம்' },
    policies: [
      {
        id: 'pol-1',
        title: { en: '100% Certified Organic', si: '100% සහතිකලත් කාබනික', ta: '100% சான்றளிக்கப்பட்ட இயற்கை' },
        text: { en: 'Every batch is grown in certified forest gardens adhering to EU/USDA organic standards.', si: 'සියලුම කාණ්ඩ EU/USDA කාබනික ප්‍රමිතීන්ට අනුව වගා කර ඇත.', ta: 'அனைத்து தொகுதிகளும் EU/USDA இயற்கை தரத்திற்கு ஏற்ப விளைவிக்கப்பட்டவை.' },
        icon: 'Leaf'
      },
      {
        id: 'pol-2',
        title: { en: 'Single-Origin Traceability', si: 'මූලාශ්‍ර හඳුනාගැනීමේ සහතිකය', ta: 'தோற்ற உத்தரவாதம்' },
        text: { en: 'Direct grower provenance with steam-cleaned, vacuum-sealed essential oil protection.', si: 'සෘජු ගොවි මූලාශ්‍ර සමඟ සුවඳ රැකෙන රික්තක ඇසුරුම්.', ta: 'நேரடி விவசாயி மூலம் மற்றும் மணம் காக்கும் பேக்கிங்.' },
        icon: 'Award'
      },
      {
        id: 'pol-3',
        title: { en: 'Freshness & Replacement Guarantee', si: 'නැවුම්බව සහ ප්‍රතිස්ථාපන සහතිකය', ta: 'புத்துணர்ச்சி & மாற்று உத்தரவாதம்' },
        text: { en: '24–48 hr tracked islandwide dispatch with prompt seal integrity replacement.', si: 'පැය 24–48 තුළ ආරක්ෂිත බෙදාහැරීම සහ ප්‍රමිති සහතිකය.', ta: '24–48 மணி நேரத்தில் பாதுகாப்பான விநியோகம் மற்றும் தர உத்தரவாதம்.' },
        icon: 'ShieldCheck'
      }
    ],
    glossaryTitle: { en: 'Spice & Botanical Origin Guide', si: 'කුළුබඩු සහ ශාක මූලාශ්‍ර මඟපෙන්වීම', ta: 'மசாலா மற்றும் தாவரவியல் வழிகாட்டி' },
    glossaryDesc: {
      en: 'Essential grade classifications, harvest curing practices, and culinary oil profiles.',
      si: 'කුළුබඩු ශ්‍රේණි, අස්වැන්න සැකසුම් ක්‍රම සහ සගන්ධ තෙල් තොරතුරු.',
      ta: 'மசாலா தர வகைப்பாடு, பதப்படுத்தும் முறைகள் மற்றும் நறுமணத் தகவல்கள்.'
    }
  },
  industrial_machinery: {
    subBandHeadline: {
      en: 'ISO Certified Machinery, CNC Tooling & CAD Engineering',
      si: 'ISO සහතිකලත් කාර්මික යන්ත්‍රෝපකරණ, CNC අච්චු සහ CAD ඉංජිනේරු සේවා',
      ta: 'ISO சான்றளிக்கப்பட்ட இயந்திரங்கள், CNC அச்சு & CAD பொறியியல்'
    },
    subBandSubtext: {
      en: 'General-purpose hoists & pumps, agro-food processing machinery, precision metal fabrication, and standalone technical design.',
      si: 'සාමාන්‍ය හා විශේෂිත කාර්මික යන්ත්‍ර, නිරවද්‍ය ලෝහ නිමැවුම්, සහ ස්වාධීන ඉංජිනේරු සැලසුම්.',
      ta: 'பொது & சிறப்பு இயந்திரங்கள், துல்லிய உலோக தயாரிப்பு மற்றும் தனிப்பட்ட பொறியியல் வடிவமைப்பு.'
    },
    subBandCta: { en: 'Request RFQ & Specs', si: 'මිල ගණන් විමසන්න', ta: 'விலைப்புள்ளி கேட்க' },
    newsletterTitle: { en: 'Engineering & Fabrication Bulletins', si: 'ඉංජිනේරු සහ නිෂ්පාදන පුවත්', ta: 'பொறியியல் & உற்பத்தி செய்திமடல்' },
    newsletterDesc: {
      en: 'Receive new machinery commissioning releases, CNC capacity slots, and ISO safety technical notes.',
      si: 'නව යන්ත්‍රෝපකරණ නිකුතු, CNC නිෂ්පාදන කාලසටහන් සහ ISO ආරක්ෂණ සටහන් ලබාගන්න.',
      ta: 'புதிய இயந்திர வெளியீடுகள், CNC உற்பத்தி தகவல்கள் மற்றும் ISO பாதுகாப்பு குறிப்புகளைப் பெறுங்கள்.'
    },
    contactHubTitle: { en: 'Ekala Plant & Engineering Desk', si: 'ඒකල කර්මාන්තශාලාව සහ ඉංජිනේරු අංශය', ta: 'ஏக்கல தொழிற்சாலை & பொறியியல் பிரிவு' },
    policies: [
      {
        id: 'pol-1',
        title: { en: 'ISO 9001 & Load Calibration Assurance', si: 'ISO 9001 සහ බර ක්‍රමාංකන සහතිකය', ta: 'ISO 9001 & சுமை சோதனை உத்தரவாதம்' },
        text: { en: 'Every lifting hoist, processing machine, and die ships with QA inspection and load test certification.', si: 'සෑම දොඹකරයක්ම සහ යන්ත්‍රයක්ම තත්ත්ව පරීක්ෂාව සහ බර ක්‍රමාංකන සහතිකය සමඟ නිකුත් කෙරේ.', ta: 'ஒவ்வொரு இயந்திரமும் தர ஆய்வு மற்றும் சுமை சோதனை சான்றிதழுடன் வழங்கப்படுகிறது.' },
        icon: 'Award'
      },
      {
        id: 'pol-2',
        title: { en: 'Heavy Freight & On-Site Commissioning', si: 'බර ප්‍රවාහනය සහ කර්මාන්තශාලා ස්ථාපනය', ta: 'கனரக சரக்கு & தளத்தில் இயக்கம்' },
        text: { en: 'Insured crane/low-bed transport and qualified mechanical engineer startup across Sri Lanka.', si: 'දිවයින පුරා රක්ෂිත බර ප්‍රවාහනය සහ ඉංජිනේරු ස්ථාපන සේවාව.', ta: 'நாடு முழுவதும் பாதுகாப்பான கனரக போக்குவரத்து மற்றும் பொறியாளர் நிறுவல்.' },
        icon: 'ShieldCheck'
      },
      {
        id: 'pol-3',
        title: { en: '12-Month Warranty & Spares Support', si: 'මාස 12 වගකීම සහ අමතර කොටස්', ta: '12 மாத உத்தரவாதம் & உதிரி பாகங்கள்' },
        text: { en: 'Guaranteed OEM spare parts inventory and rapid field service response for plant uptime.', si: 'අඛණ්ඩ නිෂ්පාදනය සඳහා ස්ථිර අමතර කොටස් සහ ක්ෂේත්‍ර නඩත්තු සේවාව.', ta: 'தொடர் உற்பத்திக்கான அசல் உதிரி பாகங்கள் மற்றும் விரைவான சேவை ஆதரவு.' },
        icon: 'Wrench'
      }
    ],
    glossaryTitle: { en: 'Engineering & Metallurgy Reference', si: 'ඉංජිනේරු සහ ලෝහ තාක්ෂණ මඟපෙන්වීම', ta: 'பொறியியல் & உலோகவியல் வழிகாட்டி' },
    glossaryDesc: {
      en: 'Industrial machinery classifications, alloy grades, and CNC tolerances.',
      si: 'කාර්මික යන්ත්‍රෝපකරණ වර්ගීකරණය, වානේ ප්‍රමිතීන් සහ CNC නිරවද්‍යතා සීමාවන්.',
      ta: 'தொழில்துறை இயந்திர வகைப்பாடுகள், எஃகு தரங்கள் மற்றும் CNC துல்லிய அளவுகள்.'
    }
  }
};
