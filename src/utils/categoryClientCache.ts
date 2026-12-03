/**
 * Client-Side Lightweight Cache & Indexing for Storefront Categories
 * Memoizes localized category lookups, active category IDs, and category product counts.
 */

import { Category, Product, LocalizedString } from '../types';

interface ClientCategoryCacheBucket {
  version: number;
  categoryMap: Map<string, Category>;
  productCountMap: Map<string, number>;
  slugMap: Map<string, string>;
  sortedCategories: Category[];
}

let clientBucket: ClientCategoryCacheBucket | null = null;
let lastCategoriesRef: Category[] | null = null;
let lastProductsRef: Product[] | null = null;

export function resolveClientCategoryCache(
  categories: Category[] = [],
  products: Product[] = []
): ClientCategoryCacheBucket {
  if (
    clientBucket &&
    lastCategoriesRef === categories &&
    lastProductsRef === products
  ) {
    return clientBucket;
  }

  const categoryMap = new Map<string, Category>();
  const productCountMap = new Map<string, number>();
  const slugMap = new Map<string, string>();

  // 1. Index categories
  for (const cat of categories) {
    if (!cat || !cat.id) continue;
    categoryMap.set(cat.id, cat);
    if ((cat as any).slug) {
      slugMap.set((cat as any).slug, cat.id);
    }
  }

  // 2. Count active products per category
  for (const prod of products) {
    if (!prod) continue;
    const catId = prod.categoryId || 'uncategorized';
    productCountMap.set(catId, (productCountMap.get(catId) || 0) + 1);
  }

  clientBucket = {
    version: (clientBucket?.version || 0) + 1,
    categoryMap,
    productCountMap,
    slugMap,
    sortedCategories: [...categories]
  };

  lastCategoriesRef = categories;
  lastProductsRef = products;

  return clientBucket;
}

/**
 * Fast O(1) category lookup by ID or slug
 */
export function getCategoryById(idOrSlug: string, categories: Category[] = []): Category | null {
  if (!idOrSlug) return null;
  const bucket = resolveClientCategoryCache(categories);
  const byId = bucket.categoryMap.get(idOrSlug);
  if (byId) return byId;
  const mappedId = bucket.slugMap.get(idOrSlug);
  return mappedId ? bucket.categoryMap.get(mappedId) || null : null;
}

/**
 * Fast O(1) product count retrieval for category tabs and filter badges
 */
export function getCategoryProductCount(categoryId: string, categories: Category[] = [], products: Product[] = []): number {
  if (!categoryId) return 0;
  if (categoryId === 'all') return products.length;
  const bucket = resolveClientCategoryCache(categories, products);
  return bucket.productCountMap.get(categoryId) || 0;
}
