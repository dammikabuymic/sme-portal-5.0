/**
 * Lightweight Application-Level Cache Layer for Product Category Data
 * Eliminates redundant database round-trips for high-frequency storefront reads.
 */

import { CategoryEntity } from '../database/repositories/catalogRepository';
import { resolveCanonicalTenantId } from '../../utils/idGenerator';

interface CachedCategoryBucket {
  categories: CategoryEntity[];
  etag: string;
  expiresAt: number;
  lastModified: number;
  industryId?: string;
}

const categoryCacheMap = new Map<string, CachedCategoryBucket>();

let cacheHits = 0;
let cacheMisses = 0;

/**
 * Generates an ETag for category payload validation
 */
function generateCategoryEtag(tenantId: string, count: number, timestamp: number): string {
  return `W/"cats-${resolveCanonicalTenantId(tenantId)}-${count}-${timestamp.toString(36)}"`;
}

/**
 * Retrieves cached categories for a tenant if not expired
 */
export function getCategoryCache(
  tenantId: string = 'default-tenant',
  expectedIndustryId?: string
): { categories: CategoryEntity[]; etag: string } | null {
  const key = resolveCanonicalTenantId(tenantId);
  const bucket = categoryCacheMap.get(key);
  if (!bucket) {
    cacheMisses++;
    return null;
  }

  if (expectedIndustryId && bucket.industryId && bucket.industryId !== expectedIndustryId) {
    categoryCacheMap.delete(key);
    cacheMisses++;
    return null;
  }

  if (Date.now() > bucket.expiresAt) {
    categoryCacheMap.delete(key);
    cacheMisses++;
    return null;
  }

  cacheHits++;
  return {
    categories: bucket.categories,
    etag: bucket.etag
  };
}

/**
 * Caches categories with TTL (default: 5 minutes / 300,000ms)
 */
export function setCategoryCache(
  tenantId: string = 'default-tenant',
  categories: CategoryEntity[],
  ttlMs: number = 300000,
  industryId?: string
): { categories: CategoryEntity[]; etag: string } {
  const key = resolveCanonicalTenantId(tenantId);
  const now = Date.now();
  const etag = generateCategoryEtag(key, categories.length, now);

  categoryCacheMap.set(key, {
    categories,
    etag,
    expiresAt: now + ttlMs,
    lastModified: now,
    industryId
  });

  return { categories, etag };
}

/**
 * Invalidates cached category data for a specific tenant or all tenants
 */
export function invalidateCategoryCache(tenantId?: string): void {
  if (tenantId) {
    categoryCacheMap.delete(tenantId);
    categoryCacheMap.delete(resolveCanonicalTenantId(tenantId));
    categoryCacheMap.delete('default-tenant');
  } else {
    categoryCacheMap.clear();
  }
}

/**
 * Diagnostic metrics for cache observability
 */
export function getCategoryCacheStats() {
  const total = cacheHits + cacheMisses;
  const hitRatio = total > 0 ? Number(((cacheHits / total) * 100).toFixed(1)) : 0;
  return {
    hits: cacheHits,
    misses: cacheMisses,
    totalRequests: total,
    hitRatioPercentage: hitRatio,
    cachedTenantsCount: categoryCacheMap.size,
    cachedTenants: Array.from(categoryCacheMap.keys())
  };
}
