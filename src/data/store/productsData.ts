import { Product } from "../../types";

// Authoritative products from PostgreSQL 04_catalog_seed.sql
export const initialProducts: Product[] = [
  {
    id: 'PRD-SPIC-0001',
    customId: 'ALBA-CINNAMON-01',
    name: {
      en: 'Organic Ceylon Alba Cinnamon (True Cinnamon)',
      si: 'කාබනික ඇල්බා කුරුඳු',
      ta: 'இயற்கை அல்ப சிலோன் இலவங்கப்பட்டை'
    },
    description: {
      en: 'Premium grade hand-rolled Alba quills with sweet, delicate aroma and low coumarin.',
      si: 'සුවඳවත් රසවත් ඉහළම තත්ත්වයේ සැබෑ ඇල්බා කුරුඳු.',
      ta: 'உயர்தர தூய அல்ப இலவங்கப்பட்டை.'
    },
    categoryId: 'CAT-SPIC-001',
    price: 2850,
    discountPrice: 2450,
    images: ['https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&q=80&w=600'],
    stock: 45,
    isFeatured: true,
    rating: 4.9,
    sku: 'CY-CIN-01',
    weight: 0.1,
    badges: ['Best Seller', 'Organic'],
    variants: [
      { id: 'VAR-SPIC-01', sku: 'CIN-01', name: '100g Pack', price: 2450, stock: 45 }
    ],
    attributes: { origin: 'Matale / Kandy', grade: 'Alba' },
    reviews: [],
    tenantId: 'TNT-DEF-001',
    isSampleSeed: true,
    seedIndustryId: 'spices_condiments',
    seedIdentifier: 'seed-baseline-prod-cinnamon',
    isCustomized: false
  },
  {
    id: 'PRD-SPIC-0002',
    customId: 'MATALE-PEPPER-02',
    name: {
      en: 'Organic Ceylon Whole Black Pepper 100g',
      si: 'කාබනික ගම්මිරිස් ඇට 100g',
      ta: 'இயற்கை கருப்பு மிளகு 100g'
    },
    description: {
      en: 'Pungent Matale grown black peppercorns with high piperine content.',
      si: 'මාතලේ ගම්මිරිස්.',
      ta: 'மாதளை கருப்பு மிளகு.'
    },
    categoryId: 'CAT-SPIC-001',
    price: 950,
    discountPrice: 850,
    images: ['https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&q=80&w=600'],
    stock: 70,
    isFeatured: true,
    rating: 4.8,
    sku: 'CY-PEP-02',
    weight: 0.1,
    badges: ['Fresh Harvest', 'Organic'],
    variants: [
      { id: 'VAR-SPIC-02', sku: 'PEP-02', name: '100g Pack', price: 850, stock: 70 }
    ],
    attributes: { origin: 'Matale', grade: 'Grade A' },
    reviews: [],
    tenantId: 'TNT-DEF-001',
    isSampleSeed: true,
    seedIndustryId: 'spices_condiments',
    seedIdentifier: 'seed-baseline-prod-pepper',
    isCustomized: false
  },
  {
    id: 'PRD-TEAS-0003',
    customId: 'SILVER-TIPS-03',
    name: {
      en: 'Handpicked Ceylon Silver Tips White Tea 50g',
      si: 'සිල්වර් ටිප්ස් සුදු තේ 50g',
      ta: 'சில்வர் டிப்ஸ் வெள்ளை தேநீர் 50g'
    },
    description: {
      en: 'Rare velvety silver buds, sun-dried naturally on velvet cloth at Nuwara Eliya.',
      si: 'නුවරඑළිය උසස් තත්ත්වයේ සුදු තේ දළු.',
      ta: 'அரிதான வெள்ளை தேயிலை மொட்டுகள்.'
    },
    categoryId: 'CAT-TEAS-002',
    price: 4200,
    discountPrice: 3800,
    images: ['https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600'],
    stock: 25,
    isFeatured: true,
    rating: 5.0,
    sku: 'CY-TEA-03',
    weight: 0.05,
    badges: ['Exclusive', 'Single Origin'],
    variants: [
      { id: 'VAR-TEAS-03', sku: 'TEA-03', name: '50g Tin', price: 3800, stock: 25 }
    ],
    attributes: { elevation: 'Nuwara Eliya High Grown', type: 'White Tea' },
    reviews: [],
    tenantId: 'TNT-DEF-001',
    isSampleSeed: true,
    seedIndustryId: 'spices_condiments',
    seedIdentifier: 'seed-baseline-prod-white-tea',
    isCustomized: false
  },
  {
    id: 'PRD-COCO-0004',
    customId: 'VIRGIN-COCONUT-04',
    name: {
      en: 'Extra Virgin Cold-Pressed Coconut Oil 500ml',
      si: 'කන්‍යා පොල් තෙල් 500ml',
      ta: 'கன்னி தேங்காய் எண்ணெய் 500ml'
    },
    description: {
      en: 'Centrifuge extracted raw coconut oil from Kurunegala organic estates.',
      si: 'කුරුණෑගල පොල් ත්‍රිකෝණයෙන් ස්වභාවික පොල්තෙල්.',
      ta: 'குருணாகல் இயற்கை தேங்காய் எண்ணெய்.'
    },
    categoryId: 'CAT-COCO-003',
    price: 1750,
    images: ['https://images.unsplash.com/photo-1544378730-8b5104b18790?auto=format&fit=crop&q=80&w=600'],
    stock: 80,
    isFeatured: false,
    rating: 4.7,
    sku: 'CY-COC-04',
    weight: 0.5,
    badges: ['Pure', 'Cold Pressed'],
    variants: [
      { id: 'VAR-COCO-04', sku: 'COC-04', name: '500ml Glass Bottle', price: 1750, stock: 80 }
    ],
    attributes: { extraction: 'Centrifuge Cold Pressed', estate: 'Kurunegala' },
    reviews: [],
    tenantId: 'TNT-DEF-001',
    isSampleSeed: true,
    seedIndustryId: 'spices_condiments',
    seedIdentifier: 'seed-baseline-prod-coconut-oil',
    isCustomized: false
  }
];

// Empty fixture stub retained strictly for backward compatibility with external types/imports
export const LEGACY_SAMPLE_PRODUCTS_FIXTURE: Product[] = [];
