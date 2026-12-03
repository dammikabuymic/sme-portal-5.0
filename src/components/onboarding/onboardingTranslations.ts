import { onboardingTranslationsPart1 } from './translations/part1';
import { onboardingTranslationsPart2 } from './translations/part2';
import { onboardingTranslationsPart3 } from './translations/part3';

export type OnboardingLanguage = 'en' | 'si' | 'ta';

export const ONBOARDING_LANGUAGE_STORAGE_KEY = 'onboarding_ui_language';

export const ONBOARDING_LANGUAGES: Array<{
  code: OnboardingLanguage;
  shortLabel: string;
  nativeLabel: string;
  title: string;
}> = [
  { code: 'en', shortLabel: 'EN', nativeLabel: 'English', title: 'English' },
  { code: 'si', shortLabel: 'සිංහල', nativeLabel: 'සිංහල', title: 'සිංහල (Sinhala)' },
  { code: 'ta', shortLabel: 'தமிழ்', nativeLabel: 'தமிழ்', title: 'தமிழ் (Tamil)' }
];

export function normalizeOnboardingLanguage(value?: string | null): OnboardingLanguage {
  if (value === 'si' || value === 'ta' || value === 'en') return value;
  return 'en';
}

export function getStoredOnboardingLanguage(fallback?: OnboardingLanguage): OnboardingLanguage {
  try {
    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem(ONBOARDING_LANGUAGE_STORAGE_KEY);
      if (stored === 'en' || stored === 'si' || stored === 'ta') {
        return stored;
      }
      const docLang = window.document?.documentElement?.lang;
      if (docLang === 'en' || docLang === 'si' || docLang === 'ta') {
        return docLang;
      }
    }
  } catch {}
  return normalizeOnboardingLanguage(fallback);
}

export function setStoredOnboardingLanguage(lang: OnboardingLanguage): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ONBOARDING_LANGUAGE_STORAGE_KEY, lang);
    }
  } catch {}
}

export const onboardingTranslations: Record<string, Record<OnboardingLanguage, string>> = {
  ...onboardingTranslationsPart1,
  ...onboardingTranslationsPart2,
  ...onboardingTranslationsPart3
};

export function getOnboardingT(lang: OnboardingLanguage) {
  return (key: string, params?: Record<string, string | number>): string => {
    const entry = onboardingTranslations[key];
    let text = entry ? (entry[lang] || entry.en || key) : key;
    if (params) {
      for (const [paramKey, paramVal] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramVal));
      }
    }
    return text;
  };
}

const VALUE_MAP: Record<string, Record<string, Record<OnboardingLanguage, string>>> = {
  plan: {
    free_trial: { en: 'Free Trial', si: 'නොමිලේ අත්හදා බැලීම', ta: 'இலவச சோதனை' },
    basic: { en: 'Basic', si: 'මූලික පැකේජය', ta: 'அடிப்படைத் திட்டம்' },
    pro: { en: 'Pro', si: 'ප්‍රෝ පැකේජය', ta: 'ப்ரோ திட்டம்' },
    custom: { en: 'Custom Enterprise', si: 'විශේෂ ව්‍යවසාය පැකේජය', ta: 'தனிப்பயன் நிறுவனத் திட்டம்' }
  },
  status: {
    PENDING_SETUP: { en: 'Pending Setup', si: 'සැකසුම අපේක්ෂිතයි', ta: 'அமைப்பு நிலுவையில்' },
    IN_PROGRESS: { en: 'In Progress', si: 'සැකසෙමින් පවතී', ta: 'செயல்பாட்டில் உள்ளது' },
    COMPLETED: { en: 'Completed', si: 'සම්පූර්ණයි', ta: 'நிறைவடைந்தது' },
    FAILED: { en: 'Failed', si: 'අසාර්ථකයි', ta: 'தோல்வியடைந்தது' }
  },
  workflow: {
    retail: { en: 'Retail', si: 'සිල්ලර වෙළඳාම', ta: 'சில்லறை வணிகம்' },
    wholesale: { en: 'Wholesale', si: 'තොග වෙළඳාම', ta: 'மொத்த வணிகம்' },
    hybrid: { en: 'Hybrid', si: 'මිශ්‍ර වෙළඳාම', ta: 'கலப்பு வணிகம்' },
    catalog: { en: 'Catalog', si: 'නාමාවලි පාදක', ta: 'பட்டியல் முறை' },
    weight_based: { en: 'Weight-Based', si: 'බර මත පදනම් වූ', ta: 'எடை அடிப்படையிலானது' },
    standard: { en: 'Standard', si: 'සම්මත', ta: 'நிலையானது' },
    booking: { en: 'Booking', si: 'වෙන්කරවා ගැනීම්', ta: 'முன்பதிவு' },
    digital: { en: 'Digital', si: 'ඩිජිටල්', ta: 'டிஜிட்டல்' },
    ecommerce: { en: 'Standard E-Commerce', si: 'සම්මත විද්‍යුත් වාණිජ්‍යය', ta: 'நிலையான மின்-வணிகம்' },
    quote: { en: 'Quotation / RFQ', si: 'මිල ගණන් / RFQ', ta: 'விலைப்புள்ளி / RFQ' },
    b2b_wholesale: { en: 'B2B Wholesale / RFQ', si: 'B2B තොග වෙළඳාම / RFQ', ta: 'B2B மொத்த விற்பனை / RFQ' },
    rental_booking: { en: 'Equipment Hire & Booking', si: 'උපකරණ කුලියට දීම', ta: 'உபகரண வாடகை & முன்பதிவு' },
    subscription: { en: 'Subscription & Enrollment', si: 'පුනරාවර්තන ලියාපදිංචි', ta: 'தொடர் சந்தா & பதிவு' }
  },
  pricing: {
    fixed: { en: 'Fixed', si: 'ස්ථාවර මිල', ta: 'நிலையான விலை' },
    tiered: { en: 'Tiered', si: 'ස්ථර මිලකරණය', ta: 'படிநிலை விலை' },
    weight: { en: 'Weight', si: 'බර අනුව', ta: 'எடை வாரியாக' },
    weight_based: { en: 'Weight-Based', si: 'බර මත පදනම් වූ', ta: 'எடை அடிப்படையிலானது' },
    variant: { en: 'Variant', si: 'ප්‍රභේද අනුව', ta: 'வகை வாரியாக' },
    unit: { en: 'Per Unit', si: 'ඒකකයක් සඳහා', ta: 'அலகு வாரியாக' },
    dynamic: { en: 'Dynamic', si: 'ගතික මිලකරණය', ta: 'மாறும் விலை' },
    'Fixed Unit Price': {
      en: 'Fixed Unit Price',
      si: 'ස්ථාවර ඒකක මිල',
      ta: 'நிலையான அலகு விலை'
    },
    'Technical Specification RFQ, Custom Fabrication & Unit Matrix': {
      en: 'Technical Specification RFQ, Custom Fabrication & Unit Matrix',
      si: 'තාක්ෂණික පිරිවිතර මිල ගණන් (RFQ), අභිරුචි නිමැවුම් සහ ඒකක මිල',
      ta: 'தொழில்நுட்ப விவரக்குறிப்பு RFQ, தனிப்பயன் உற்பத்தி & அலகு விலை'
    },
    'Unit Retail & Tiered Contractor Bulk MOQ Pricing': {
      en: 'Unit Retail & Tiered Contractor Bulk MOQ Pricing',
      si: 'සිල්ලර ඒකක සහ කොන්ත්‍රාත්කරු තොග MOQ මිලකරණය',
      ta: 'சில்லறை & ஒப்பந்ததாரர் மொத்த MOQ படிநிலை விலை'
    },
    'Volume Tier Pricing (MOQ 10 / 50 / 100 Cartons) & RFQ Quotation': {
      en: 'Volume Tier Pricing (MOQ 10 / 50 / 100 Cartons) & RFQ Quotation',
      si: 'ප්‍රමාණ ස්ථර මිලකරණය (MOQ 10/50/100) සහ මිල කැඳවුම් (RFQ)',
      ta: 'அளவு படிநிலை விலை (MOQ 10/50/100) & RFQ விலைப்புள்ளி'
    },
    'Vehicle Compatibility & OEM/Aftermarket Tier': {
      en: 'Vehicle Compatibility & OEM/Aftermarket Tier',
      si: 'වාහන ගැළපුම සහ OEM / අමතර කොටස් මට්ටම',
      ta: 'வாகன பொருத்தம் & OEM / சந்தை தர நிலை'
    },
    'Unit Weight / Crate Pricing': {
      en: 'Unit Weight / Crate Pricing',
      si: 'බර / කූඩ ඒකක මිලකරණය',
      ta: 'அலகு எடை / பெட்டி விலை'
    },
    'Fixed Unit Price & Volume Discounts': {
      en: 'Fixed Unit Price & Volume Discounts',
      si: 'ස්ථාවර ඒකක මිල සහ තොග වට්ටම්',
      ta: 'நிலையான அலகு விலை & மொத்த தள்ளுபடிகள்'
    },
    'Weight & Grade Specification Matrix': {
      en: 'Weight & Grade Specification Matrix',
      si: 'බර සහ ශ්‍රේණි පිරිවිතර මිල සැකසුම',
      ta: 'எடை & தர விவரக்குறிப்பு விலை அமைப்பு'
    },
    'Size, Weight & Custom Decor Addons': {
      en: 'Size, Weight & Custom Decor Addons',
      si: 'ප්‍රමාණය, බර සහ අභිරුචි සැරසිලි අමතර ගාස්තු',
      ta: 'அளவு, எடை & தனிப்பயன் அலங்கார கூடுதல் கட்டணம்'
    },
    'Grade & Weight Based Tiered Pricing': {
      en: 'Grade & Weight Based Tiered Pricing',
      si: 'ශ්‍රේණිය සහ බර මත ස්ථර මිලකරණය',
      ta: 'தரம் & எடை அடிப்படையிலான படிநிலை விலை'
    },
    'Quality & Certification Driven': {
      en: 'Quality & Certification Driven',
      si: 'ගුණාත්මකභාවය සහ සහතික මත පදනම් වූ',
      ta: 'தரம் & சான்றிதழ் அடிப்படையிலான விலை'
    },
    'Weight and Volume Based': {
      en: 'Weight and Volume Based',
      si: 'බර සහ පරිමාව මත පදනම් වූ',
      ta: 'எடை & கொள்ளளவு அடிப்படையிலான விலை'
    },
    'RAM/SSD Specification Matrix & Manufacturer Warranty': {
      en: 'RAM/SSD Specification Matrix & Manufacturer Warranty',
      si: 'RAM/SSD පිරිවිතර සහ නිෂ්පාදක වගකීම් මිල',
      ta: 'RAM/SSD விவரக்குறிப்பு & உற்பத்தியாளர் உத்தரவாத விலை'
    },
    'Model Spec, Wattage & Extended Warranty Tier': {
      en: 'Model Spec, Wattage & Extended Warranty Tier',
      si: 'මාදිලි පිරිවිතර, වොට් අගය සහ දීර්ඝ වගකීම් මට්ටම',
      ta: 'மாடல் விவரக்குறிப்பு, வாட்டேஜ் & நீட்டிக்கப்பட்ட உத்தரவாதம்'
    },
    'Dimensions, Material Weight & Set Count': {
      en: 'Dimensions, Material Weight & Set Count',
      si: 'මාන, ද්‍රව්‍ය බර සහ කට්ටල ගණන අනුව මිල',
      ta: 'அளவு, பொருள் எடை & தொகுப்பு எண்ணிக்கை விலை'
    },
    'Unit Pricing & Beauty Bundles': {
      en: 'Unit Pricing & Beauty Bundles',
      si: 'ඒකක මිල සහ රූපලාවණ්‍ය පැකේජ',
      ta: 'அலகு விலை & அழகுசாதன தொகுப்புகள்'
    },
    'Formulation Potency & Capsule Count': {
      en: 'Formulation Potency & Capsule Count',
      si: 'සංයෝග ශක්තිය සහ කරල්/ප්‍රමාණ ගණන',
      ta: 'மருத்துவ வலிமை & காப்ஸ்யூல் எண்ணிக்கை'
    },
    'Dimensions, Timber Grade & Custom Upholstery Addon': {
      en: 'Dimensions, Timber Grade & Custom Upholstery Addon',
      si: 'මාන, දැව ශ්‍රේණිය සහ අභිරුචි කුෂන් ගාස්තු',
      ta: 'அளவு, மரத் தரம் & தனிப்பயன் மெத்தை கூடுதல்'
    },
    'Artisan Labor Hours & Dimension Scale': {
      en: 'Artisan Labor Hours & Dimension Scale',
      si: 'හස්ත කර්මාන්ත ශ්‍රම පැය සහ ප්‍රමාණ පරිමාණය',
      ta: 'கைவினைஞர் வேலை நேரம் & அளவு விகிதம்'
    },
    'Gemstone Carat, Metal Karat & Craftsmanship Fee': {
      en: 'Gemstone Carat, Metal Karat & Craftsmanship Fee',
      si: 'මැණික් කැරට්, ලෝහ කැරට් සහ නිර්මාණ ගාස්තුව',
      ta: 'ரத்தின காரட், உலோக காரட் & கைவினைக் கட்டணம்'
    },
    'Size / Fabric Tiered Variants': {
      en: 'Size / Fabric Tiered Variants',
      si: 'ප්‍රමාණය සහ රෙදි වර්ගය අනුව ප්‍රභේද මිල',
      ta: 'அளவு & துணி வகை வாரியான மாறுபட்ட விலை'
    },
    'Material Grade & Size Matrix': {
      en: 'Material Grade & Size Matrix',
      si: 'ද්‍රව්‍ය ශ්‍රේණිය සහ ප්‍රමාණ මිල සටහන',
      ta: 'பொருள் தரம் & அளவு விலை அமைப்பு'
    },
    'Stem Count, Floral Rarity & Gift Basket Addons': {
      en: 'Stem Count, Floral Rarity & Gift Basket Addons',
      si: 'මල් ගණන, දුර්ලභත්වය සහ තෑගි කූඩ අමතර ගාස්තු',
      ta: 'மலர் எண்ணிக்கை, அரிய வகை & பரிசுக் கூடை கூடுதல்'
    },
    'Quantity Tier (250 / 500 / 1000 Pcs) & Finishing Finishes': {
      en: 'Quantity Tier (250 / 500 / 1000 Pcs) & Finishing Finishes',
      si: 'ප්‍රමාණ ස්ථර (250/500/1000) සහ නිමාවන් අනුව මිල',
      ta: 'அளவு நிலை (250/500/1000) & முடித்தல் தரம்'
    },
    'Weight / Bag Volume & Appointment Duration Tier': {
      en: 'Weight / Bag Volume & Appointment Duration Tier',
      si: 'බර / පැකට් පරිමාව සහ සේවා කාල සීමාව',
      ta: 'எடை / பை அளவு & சேவை நேர நிலை'
    },
    'Unit Inspection Fee & Multi-Unit Volume Discounts': {
      en: 'Unit Inspection Fee & Multi-Unit Volume Discounts',
      si: 'ඒකක පරීක්ෂණ ගාස්තුව සහ බහු-ඒකක වට්ටම්',
      ta: 'அலகு ஆய்வுக் கட்டணம் & பல-அலகு தள்ளுபடிகள்'
    },
    'Daily / Weekly Rental Duration Tier & Refundable Security Deposit': {
      en: 'Daily / Weekly Rental Duration Tier & Refundable Security Deposit',
      si: 'දෛනික / සතිපතා කුලී කාලය සහ ආපසු ගෙවන තැන්පතුව',
      ta: 'தினசரி / வாராந்திர வாடகை நிலை & திருப்பித் தரப்படும் வைப்புத்தொகை'
    },
    'Per Night / Expedition Rate with Seasonal Peak Multiplier': {
      en: 'Per Night / Expedition Rate with Seasonal Peak Multiplier',
      si: 'රාත්‍රියකට / සංචාර ගාස්තුව සහ සෘතුමය ගැලපුම්',
      ta: 'இரவு / சுற்றுலா கட்டணம் & பருவகால விலை'
    },
    'Square Footage Scope & Milestone Construction Contract': {
      en: 'Square Footage Scope & Milestone Construction Contract',
      si: 'වර්ග අඩි ප්‍රමාණය සහ ඉදිකිරීම් අදියර කොන්ත්‍රාත් මිල',
      ta: 'சதுர அடி அளவு & கட்டுமான கட்ட ஒப்பந்த விலை'
    },
    'Hair Length / Session Duration & Stylist Seniority Tier': {
      en: 'Hair Length / Session Duration & Stylist Seniority Tier',
      si: 'සේවා කාලය සහ ශිල්පී පළපුරුදු මට්ටම අනුව මිල',
      ta: 'சேவை நேரம் & நிபுணர் அனுபவ நிலை விலை'
    },
    'Fixed Package Fee & Milestones Retainer': {
      en: 'Fixed Package Fee & Milestones Retainer',
      si: 'ස්ථාවර පැකේජ ගාස්තුව සහ අදියර ගෙවීම්',
      ta: 'நிலையான தொகுப்பு கட்டணம் & கட்ட முன்பணம்'
    },
    'Cohort Enrollment Fee & Flexible Installment Plans': {
      en: 'Cohort Enrollment Fee & Flexible Installment Plans',
      si: 'පාඨමාලා ලියාපදිංචි ගාස්තුව සහ වාරික සැලසුම්',
      ta: 'பயிற்சி சேர்க்கை கட்டணம் & தவணைத் திட்டங்கள்'
    }
  },
  operationMode: {
    superadmin_maintenance: {
      en: 'SuperAdmin Maintenance',
      si: 'ප්‍රධාන පරිපාලක නඩත්තුව',
      ta: 'முதன்மை நிர்வாகி பராமரிப்பு'
    },
    initial_setup: {
      en: 'Initial Setup',
      si: 'ආරම්භක සැකසුම',
      ta: 'ஆரம்ப அமைப்பு'
    }
  }
};

export function translateOnboardingValue(
  kind: 'plan' | 'status' | 'workflow' | 'pricing' | 'operationMode',
  raw: string | null | undefined,
  lang: OnboardingLanguage
): string {
  if (!raw) return '—';
  const normalized = String(raw).trim();
  const lookup = VALUE_MAP[kind]?.[normalized] || VALUE_MAP[kind]?.[normalized.toLowerCase()];
  if (lookup) {
    return lookup[lang] || lookup.en;
  }
  return normalized;
}

export function localizeOnboardingRecordField(field: any, lang: OnboardingLanguage, fallback = ''): string {
  if (typeof field === 'string') return field;
  if (field && typeof field === 'object') {
    const candidate = field[lang] || field.en || Object.values(field).find((v) => typeof v === 'string' && v.trim().length > 0);
    if (typeof candidate === 'string') return candidate;
  }
  return fallback;
}

export function formatOnboardingDateTime(iso: string, lang: OnboardingLanguage): string {
  try {
    const locale = lang === 'si' ? 'si-LK' : lang === 'ta' ? 'ta-LK' : 'en-US';
    return new Date(iso).toLocaleString(locale);
  } catch {
    return new Date(iso).toLocaleString();
  }
}
