import { ProductPaginationQueryParams } from './productPaginationCount';

export function buildProductCursorRowsQuery({
  sql,
  dbTenantId,
  activeInd,
  isSpiceIndustry,
  hasCategory,
  categoryId,
  inStockOnly,
  searchPattern,
  cursorVal,
  limit
}: ProductPaginationQueryParams & { cursorVal: string; limit: number }): Promise<any[]> {
  if (searchPattern) {
    if (hasCategory && inStockOnly) {
      return sql`
        SELECT * FROM products
        WHERE tenant_id = ${dbTenantId} AND category_id = ${categoryId} AND stock > 0
          AND (LOWER(sku) LIKE ${searchPattern} OR LOWER(COALESCE(name->>'en', '')) LIKE ${searchPattern})
          AND NOT (is_sample_seed = TRUE AND is_customized = FALSE AND seed_industry_id IS NOT NULL AND seed_industry_id != ${activeInd})
          AND (${isSpiceIndustry} OR (
            id NOT IN ('prod-cinnamon', 'PRD-SPIC-0001', 'PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
            AND COALESCE(sku, '') NOT IN ('OM-SP-CIN-01', 'CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
            AND COALESCE(name->>'en', '') NOT IN (
              'Organic Ceylon Cinnamon',
              'Organic Ceylon Alba Cinnamon (True Cinnamon)',
              'Organic Ceylon Whole Black Pepper 100g',
              'Handpicked Ceylon Silver Tips White Tea 50g',
              'Extra Virgin Cold-Pressed Coconut Oil 500ml'
            )
            AND COALESCE(category_id, '') NOT IN ('cat-spices', 'CAT-SPIC-001', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
            AND COALESCE(seed_industry_id, '') != 'spices_condiments'
          ))
          AND (id > ${cursorVal})
        ORDER BY id ASC
        LIMIT ${limit};
      `;
    } else if (hasCategory) {
      return sql`
        SELECT * FROM products
        WHERE tenant_id = ${dbTenantId} AND category_id = ${categoryId}
          AND (LOWER(sku) LIKE ${searchPattern} OR LOWER(COALESCE(name->>'en', '')) LIKE ${searchPattern})
          AND NOT (is_sample_seed = TRUE AND is_customized = FALSE AND seed_industry_id IS NOT NULL AND seed_industry_id != ${activeInd})
          AND (${isSpiceIndustry} OR (
            id NOT IN ('prod-cinnamon', 'PRD-SPIC-0001', 'PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
            AND COALESCE(sku, '') NOT IN ('OM-SP-CIN-01', 'CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
            AND COALESCE(name->>'en', '') NOT IN (
              'Organic Ceylon Cinnamon',
              'Organic Ceylon Alba Cinnamon (True Cinnamon)',
              'Organic Ceylon Whole Black Pepper 100g',
              'Handpicked Ceylon Silver Tips White Tea 50g',
              'Extra Virgin Cold-Pressed Coconut Oil 500ml'
            )
            AND COALESCE(category_id, '') NOT IN ('cat-spices', 'CAT-SPIC-001', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
            AND COALESCE(seed_industry_id, '') != 'spices_condiments'
          ))
          AND (id > ${cursorVal})
        ORDER BY id ASC
        LIMIT ${limit};
      `;
    } else if (inStockOnly) {
      return sql`
        SELECT * FROM products
        WHERE tenant_id = ${dbTenantId} AND stock > 0
          AND (LOWER(sku) LIKE ${searchPattern} OR LOWER(COALESCE(name->>'en', '')) LIKE ${searchPattern})
          AND NOT (is_sample_seed = TRUE AND is_customized = FALSE AND seed_industry_id IS NOT NULL AND seed_industry_id != ${activeInd})
          AND (${isSpiceIndustry} OR (
            id NOT IN ('prod-cinnamon', 'PRD-SPIC-0001', 'PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
            AND COALESCE(sku, '') NOT IN ('OM-SP-CIN-01', 'CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
            AND COALESCE(name->>'en', '') NOT IN (
              'Organic Ceylon Cinnamon',
              'Organic Ceylon Alba Cinnamon (True Cinnamon)',
              'Organic Ceylon Whole Black Pepper 100g',
              'Handpicked Ceylon Silver Tips White Tea 50g',
              'Extra Virgin Cold-Pressed Coconut Oil 500ml'
            )
            AND COALESCE(category_id, '') NOT IN ('cat-spices', 'CAT-SPIC-001', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
            AND COALESCE(seed_industry_id, '') != 'spices_condiments'
          ))
          AND (id > ${cursorVal})
        ORDER BY id ASC
        LIMIT ${limit};
      `;
    } else {
      return sql`
        SELECT * FROM products
        WHERE tenant_id = ${dbTenantId}
          AND (LOWER(sku) LIKE ${searchPattern} OR LOWER(COALESCE(name->>'en', '')) LIKE ${searchPattern})
          AND NOT (is_sample_seed = TRUE AND is_customized = FALSE AND seed_industry_id IS NOT NULL AND seed_industry_id != ${activeInd})
          AND (${isSpiceIndustry} OR (
            id NOT IN ('prod-cinnamon', 'PRD-SPIC-0001', 'PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
            AND COALESCE(sku, '') NOT IN ('OM-SP-CIN-01', 'CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
            AND COALESCE(name->>'en', '') NOT IN (
              'Organic Ceylon Cinnamon',
              'Organic Ceylon Alba Cinnamon (True Cinnamon)',
              'Organic Ceylon Whole Black Pepper 100g',
              'Handpicked Ceylon Silver Tips White Tea 50g',
              'Extra Virgin Cold-Pressed Coconut Oil 500ml'
            )
            AND COALESCE(category_id, '') NOT IN ('cat-spices', 'CAT-SPIC-001', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
            AND COALESCE(seed_industry_id, '') != 'spices_condiments'
          ))
          AND (id > ${cursorVal})
        ORDER BY id ASC
        LIMIT ${limit};
      `;
    }
  } else {
    if (hasCategory && inStockOnly) {
      return sql`
        SELECT * FROM products
        WHERE tenant_id = ${dbTenantId} AND category_id = ${categoryId} AND stock > 0
          AND NOT (is_sample_seed = TRUE AND is_customized = FALSE AND seed_industry_id IS NOT NULL AND seed_industry_id != ${activeInd})
          AND (${isSpiceIndustry} OR (
            id NOT IN ('prod-cinnamon', 'PRD-SPIC-0001', 'PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
            AND COALESCE(sku, '') NOT IN ('OM-SP-CIN-01', 'CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
            AND COALESCE(name->>'en', '') NOT IN (
              'Organic Ceylon Cinnamon',
              'Organic Ceylon Alba Cinnamon (True Cinnamon)',
              'Organic Ceylon Whole Black Pepper 100g',
              'Handpicked Ceylon Silver Tips White Tea 50g',
              'Extra Virgin Cold-Pressed Coconut Oil 500ml'
            )
            AND COALESCE(category_id, '') NOT IN ('cat-spices', 'CAT-SPIC-001', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
            AND COALESCE(seed_industry_id, '') != 'spices_condiments'
          ))
          AND (id > ${cursorVal})
        ORDER BY id ASC
        LIMIT ${limit};
      `;
    } else if (hasCategory) {
      return sql`
        SELECT * FROM products
        WHERE tenant_id = ${dbTenantId} AND category_id = ${categoryId}
          AND NOT (is_sample_seed = TRUE AND is_customized = FALSE AND seed_industry_id IS NOT NULL AND seed_industry_id != ${activeInd})
          AND (${isSpiceIndustry} OR (
            id NOT IN ('prod-cinnamon', 'PRD-SPIC-0001', 'PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
            AND COALESCE(sku, '') NOT IN ('OM-SP-CIN-01', 'CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
            AND COALESCE(name->>'en', '') NOT IN (
              'Organic Ceylon Cinnamon',
              'Organic Ceylon Alba Cinnamon (True Cinnamon)',
              'Organic Ceylon Whole Black Pepper 100g',
              'Handpicked Ceylon Silver Tips White Tea 50g',
              'Extra Virgin Cold-Pressed Coconut Oil 500ml'
            )
            AND COALESCE(category_id, '') NOT IN ('cat-spices', 'CAT-SPIC-001', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
            AND COALESCE(seed_industry_id, '') != 'spices_condiments'
          ))
          AND (id > ${cursorVal})
        ORDER BY id ASC
        LIMIT ${limit};
      `;
    } else if (inStockOnly) {
      return sql`
        SELECT * FROM products
        WHERE tenant_id = ${dbTenantId} AND stock > 0
          AND NOT (is_sample_seed = TRUE AND is_customized = FALSE AND seed_industry_id IS NOT NULL AND seed_industry_id != ${activeInd})
          AND (${isSpiceIndustry} OR (
            id NOT IN ('prod-cinnamon', 'PRD-SPIC-0001', 'PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
            AND COALESCE(sku, '') NOT IN ('OM-SP-CIN-01', 'CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
            AND COALESCE(name->>'en', '') NOT IN (
              'Organic Ceylon Cinnamon',
              'Organic Ceylon Alba Cinnamon (True Cinnamon)',
              'Organic Ceylon Whole Black Pepper 100g',
              'Handpicked Ceylon Silver Tips White Tea 50g',
              'Extra Virgin Cold-Pressed Coconut Oil 500ml'
            )
            AND COALESCE(category_id, '') NOT IN ('cat-spices', 'CAT-SPIC-001', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
            AND COALESCE(seed_industry_id, '') != 'spices_condiments'
          ))
          AND (id > ${cursorVal})
        ORDER BY id ASC
        LIMIT ${limit};
      `;
    } else {
      return sql`
        SELECT * FROM products
        WHERE tenant_id = ${dbTenantId}
          AND NOT (is_sample_seed = TRUE AND is_customized = FALSE AND seed_industry_id IS NOT NULL AND seed_industry_id != ${activeInd})
          AND (${isSpiceIndustry} OR (
            id NOT IN ('prod-cinnamon', 'PRD-SPIC-0001', 'PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004')
            AND COALESCE(sku, '') NOT IN ('OM-SP-CIN-01', 'CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04')
            AND COALESCE(name->>'en', '') NOT IN (
              'Organic Ceylon Cinnamon',
              'Organic Ceylon Alba Cinnamon (True Cinnamon)',
              'Organic Ceylon Whole Black Pepper 100g',
              'Handpicked Ceylon Silver Tips White Tea 50g',
              'Extra Virgin Cold-Pressed Coconut Oil 500ml'
            )
            AND COALESCE(category_id, '') NOT IN ('cat-spices', 'CAT-SPIC-001', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003')
            AND COALESCE(seed_industry_id, '') != 'spices_condiments'
          ))
          AND (id > ${cursorVal})
        ORDER BY id ASC
        LIMIT ${limit};
      `;
    }
  }
}
