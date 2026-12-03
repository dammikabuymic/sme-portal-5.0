import { Category } from "../../types";

// Authoritative categories from PostgreSQL 04_catalog_seed.sql
export const initialCategories: Category[] = [
  {
    id: 'CAT-SPIC-001',
    customId: 'CAT-CEYLON-SPICES',
    name: { en: 'Ceylon Spices', si: 'ලංකා කුළුබඩු', ta: 'இலங்கை மசாலாக்கள்' },
    description: { en: 'Authentic organic Ceylon spices from local smallholder farms.', si: 'ස්වභාවික දේශීය කුළුබඩු වර්ග.', ta: 'உண்மையான இயற்கை இலங்கை மசாலாக்கள்.' },
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600',
    tenantId: 'TNT-DEF-001',
    isSampleSeed: true,
    seedIndustryId: 'spices_condiments',
    seedIdentifier: 'seed-baseline-cat-spices',
    isCustomized: false
  },
  {
    id: 'CAT-TEAS-002',
    customId: 'CAT-CEYLON-TEA',
    name: { en: 'Artisanal Ceylon Tea', si: 'සුවිශේෂී තේ', ta: 'கைவினை சிலோன் தேநீர்' },
    description: { en: 'Single origin pure Ceylon high grown black and green teas.', si: 'උසස් තත්ත්වයේ නිර්මල සිලෝන් තේ.', ta: 'தூய சிலோன் தேயிலைகள்.' },
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600',
    tenantId: 'TNT-DEF-001',
    isSampleSeed: true,
    seedIndustryId: 'spices_condiments',
    seedIdentifier: 'seed-baseline-cat-tea',
    isCustomized: false
  },
  {
    id: 'CAT-COCO-003',
    customId: 'CAT-ORGANIC-COCONUT',
    name: { en: 'Organic Coconut Products', si: 'පොල් ආශ්‍රිත නිෂ්පාදන', ta: 'இயற்கை தென்னை தயாரிப்புகள்' },
    description: { en: 'Cold pressed virgin coconut oil and coconut flour.', si: 'ස්වභාවික පොල් තෙල් සහ ආශ්‍රිත නිෂ්පාදන.', ta: 'இயற்கையான தேங்காய் எண்ணெய்.' },
    image: 'https://images.unsplash.com/photo-1544378730-8b5104b18790?auto=format&fit=crop&q=80&w=600',
    tenantId: 'TNT-DEF-001',
    isSampleSeed: true,
    seedIndustryId: 'spices_condiments',
    seedIdentifier: 'seed-baseline-cat-coconut',
    isCustomized: false
  }
];

// Retained strictly for legacy fixture testing and validation harnesses
export const LEGACY_CATEGORIES_FIXTURE: Category[] = [
    {
      id: 'CAT-SPIC-001',
      name: { en: 'Spices & Condiments', si: 'ලංකා කුළුබඩු', ta: 'இலங்கை மசாலாப் பொருட்கள்' },
      description: { en: 'Premium organic spices directly from traditional Kandyan spice gardens.', si: 'මහනුවර සාම්ප්‍රදායික උද්‍යානවලින් ලබාගත් උසස්ම තත්ත්වයේ කාබනික කුළුබඩු.', ta: 'கண்டி பாரம்பரிய தோட்டங்களில் இருந்து பெறப்பட்ட பிரீமியம் ஆர்கானிக் மசாலாப் பொருட்கள்.' },
      image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600'
    },
    {
      id: 'CAT-TEAS-002',
      name: { en: 'Artisanal Teas', si: 'සුවඳවත් තේ වර්ග', ta: 'தேயிலை வகைகள்' },
      description: { en: 'High-altitude loose leaf teas and organic herbal flower blends.', si: 'උස් කඳුකර තේ දලු සහ කාබනික ඖෂධීය මල් තේ වර්ග.', ta: 'உயர் மலை தேயிலை மற்றும் ஆர்கானிக் மூலிகை மலர் தேநீர்.' },
      image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600'
    },
    {
      id: 'CAT-WELL-003',
      name: { en: 'Wellness & Herbal', si: 'සුවතාවය සහ ඖෂධීය', ta: 'ஆரோக்கியம் மற்றும் மூலிகை' },
      description: { en: 'Organic nutrient-dense powders and traditional wellness formulations.', si: 'පෝෂ්‍ය පදාර්ථවලින් සලකාගත් කාබනික කුඩු සහ සාම්ප්‍රදායික ඖෂධීය නිපැයුම්.', ta: 'ஆர்கானிக் ஊட்டச்சத்து நிறைந்த பொடிகள் மற்றும் பாரம்பரிய ஆரோக்கிய தயாரிப்புகள்.' },
      image: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&q=80&w=600'
    },
    {
      id: 'CAT-OILS-004',
      name: { en: 'Essential Oils & Extracts', si: 'අත්‍යවශ්‍ය තෙල් සහ සාරය', ta: 'அத்தியாவசிய எண்ணெய்கள்' },
      description: { en: 'Steam-distilled pure aromatic essential oils from Sri Lankan botanicals.', si: 'ශ්‍රී ලාංකීය ශාකසාරයන්ගෙන් නිසාරණය කරන ලද පිරිසිදු සුවඳ තෙල්.', ta: 'இலங்கை தாவரங்களிலிருந்து நீராவி-வடிகட்டப்பட்ட தூய நறுமண அத்தியாவசிய எண்ணெய்கள்.' },
      image: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&q=80&w=600'
    },
    {
      id: 'CAT-HONY-005',
      name: { en: 'Wild Honey & Preserves', si: 'වන මී පැණි සහ සංරක්ෂිත', ta: 'காட்டு தேன் மற்றும் பாதுகாப்புகள்' },
      description: { en: 'Raw unpasteurized forest bee honey harvested from Knuckles reserve.', si: 'නකල්ස් වනාන්තරයෙන් නෙලාගත් පිරිසිදු නොකැඩූ වන මී පැණි.', ta: 'நக்கிள்ஸ் காப்பகத்திலிருந்து அறுவடை செய்யப்பட்ட கச்சா பதப்படுத்தப்படாத காட்டு தேனீத் தேன்.' },
      image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&q=80&w=600'
    }
  ];
