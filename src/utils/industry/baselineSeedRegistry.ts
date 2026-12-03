export const BASELINE_SPICE_CATEGORY_IDS = [
  'cat-spices',
  'cat-herbs',
  'cat-coconut',
  'cat-tea',
  'cat-teas',
  'cat-wellness',
  'cat-oils',
  'cat-honey',
  'CAT-SPIC-001',
  'CAT-TEAS-002',
  'CAT-COCO-003'
] as const;

export const BASELINE_SPICE_PRODUCT_IDS = [
  'prod-blacktea',
  'prod-cinnamon-oil',
  'prod-curry-powder',
  'prod-ginger-tea',
  'prod-greentea',
  'prod-vanilla-beans',
  'prod-white-tea',
  'prod-wild-honey',
  'prod-cinnamon',
  'prod-cardamom',
  'prod-cloves',
  'prod-peppercorn',
  'prod-turmeric',
  'prod-moringa',
  'prod-ashwagandha',
  'PRD-SPIC-0001',
  'PRD-SPIC-0002',
  'PRD-TEAS-0003',
  'PRD-COCO-0004'
] as const;

export const BASELINE_INITIAL_PRODUCT_RECORDS: ReadonlyArray<{
  id: string;
  sku: string;
  variantSkus: string[];
  categoryId: string;
  nameEn: string;
  seedIdentifier: string;
}> = [
  {
    id: 'PRD-SPIC-0001',
    sku: 'CY-CIN-01',
    variantSkus: ['CIN-01'],
    categoryId: 'CAT-SPIC-001',
    nameEn: 'Organic Ceylon Alba Cinnamon (True Cinnamon)',
    seedIdentifier: 'seed-baseline-prod-cinnamon'
  },
  {
    id: 'PRD-SPIC-0002',
    sku: 'CY-PEP-02',
    variantSkus: ['PEP-02'],
    categoryId: 'CAT-SPIC-001',
    nameEn: 'Organic Ceylon Whole Black Pepper 100g',
    seedIdentifier: 'seed-baseline-prod-pepper'
  },
  {
    id: 'PRD-TEAS-0003',
    sku: 'CY-TEA-03',
    variantSkus: ['TEA-03'],
    categoryId: 'CAT-TEAS-002',
    nameEn: 'Handpicked Ceylon Silver Tips White Tea 50g',
    seedIdentifier: 'seed-baseline-prod-white-tea'
  },
  {
    id: 'PRD-COCO-0004',
    sku: 'CY-COC-04',
    variantSkus: ['COC-04'],
    categoryId: 'CAT-COCO-003',
    nameEn: 'Extra Virgin Cold-Pressed Coconut Oil 500ml',
    seedIdentifier: 'seed-baseline-prod-coconut-oil'
  }
];

export const BASELINE_INITIAL_CATEGORY_RECORDS: ReadonlyArray<{
  id: string;
  customId: string;
  nameEn: string;
  seedIdentifier: string;
}> = [
  {
    id: 'CAT-SPIC-001',
    customId: 'CAT-CEYLON-SPICES',
    nameEn: 'Ceylon Spices',
    seedIdentifier: 'seed-baseline-cat-spices'
  },
  {
    id: 'CAT-TEAS-002',
    customId: 'CAT-CEYLON-TEA',
    nameEn: 'Artisanal Ceylon Tea',
    seedIdentifier: 'seed-baseline-cat-tea'
  },
  {
    id: 'CAT-COCO-003',
    customId: 'CAT-ORGANIC-COCONUT',
    nameEn: 'Organic Coconut Products',
    seedIdentifier: 'seed-baseline-cat-coconut'
  }
];

const BASELINE_CATEGORY_ID_SET = new Set<string>(BASELINE_SPICE_CATEGORY_IDS);
const BASELINE_PRODUCT_ID_SET = new Set<string>(BASELINE_SPICE_PRODUCT_IDS);

export function extractLocalizedEn(val: any): string {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'object') return String(val.en || '').trim();
  return '';
}

/**
 * Returns true if the product matches one of the untouched initial Ceylon Organics
 * bootstrap seed records (e.g. PRD-SPIC-0001..PRD-COCO-0004 / CY-TEA-03 / CY-COC-04)
 * or legacy Ceylon Cinnamon fixtures.
 * This catches unflagged or mistakenly `is_customized = TRUE`-stamped seed items
 * without ever matching genuinely merchant-created or merchant-renamed products.
 */
export function isUntouchedBaselineSeedProduct(p: any): boolean {
  if (!p) return false;
  const id = String(p.id || '');
  const sku = String(p.sku || '');
  const customId = String(p.customId || p.custom_id || '');
  const nameEn = extractLocalizedEn(p.name);
  const seedIdentifier = String(p.seedIdentifier || p.seed_identifier || '');

  if (
    id === 'prod-cinnamon' ||
    sku === 'OM-SP-CIN-01' ||
    customId === 'OM-SP-CIN-01' ||
    seedIdentifier === 'prod-cinnamon' ||
    nameEn === 'Organic Ceylon Cinnamon'
  ) {
    return true;
  }

  for (const sig of BASELINE_INITIAL_PRODUCT_RECORDS) {
    const idOrSkuMatch =
      id === sig.id ||
      sku === sig.sku ||
      seedIdentifier === sig.seedIdentifier;
    if (idOrSkuMatch && (!nameEn || nameEn === sig.nameEn)) {
      return true;
    }
  }

  return false;
}

export function isUntouchedBaselineSeedCategory(c: any): boolean {
  if (!c) return false;
  const id = String(c.id || '');
  const nameEn = extractLocalizedEn(c.name);
  const seedIdentifier = String(c.seedIdentifier || c.seed_identifier || '');

  if (
    id === 'cat-spices' ||
    id === 'cat-herbs' ||
    seedIdentifier === 'cat-spices' ||
    seedIdentifier === 'cat-herbs'
  ) {
    return true;
  }

  for (const sig of BASELINE_INITIAL_CATEGORY_RECORDS) {
    if ((id === sig.id || seedIdentifier === sig.seedIdentifier) && (!nameEn || nameEn === sig.nameEn)) {
      return true;
    }
  }

  return false;
}

export function isBaselineSpiceSampleProduct(p: any): boolean {
  if (!p) return false;
  if (isUntouchedBaselineSeedProduct(p)) return true;

  const isCustomized = Boolean(p.isCustomized ?? p.is_customized);
  const isSampleSeed = Boolean(p.isSampleSeed ?? p.is_sample_seed);
  if (isCustomized && !isSampleSeed) return false;

  const id = String(p.id || '');
  const categoryId = String(p.categoryId || p.category_id || '');
  const seedIndustry = String(p.seedIndustryId || p.seed_industry_id || '');

  return (
    seedIndustry === 'spices_condiments' ||
    BASELINE_PRODUCT_ID_SET.has(id) ||
    BASELINE_CATEGORY_ID_SET.has(categoryId)
  );
}

export function isBaselineSpiceSampleCategory(c: any): boolean {
  if (!c) return false;
  if (isUntouchedBaselineSeedCategory(c)) return true;

  const isCustomized = Boolean(c.isCustomized ?? c.is_customized);
  const isSampleSeed = Boolean(c.isSampleSeed ?? c.is_sample_seed);
  if (isCustomized && !isSampleSeed) return false;

  const id = String(c.id || '');
  const seedIndustry = String(c.seedIndustryId || c.seed_industry_id || '');

  return (
    seedIndustry === 'spices_condiments' ||
    BASELINE_CATEGORY_ID_SET.has(id)
  );
}
