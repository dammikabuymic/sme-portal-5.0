import { getCachedDb, readDatabase } from '../kernel';
import { getAppCache, setAppCache, invalidateAppCache } from './cache';
import { isDefaultTenantIdentifier } from '../../utils/idGenerator';
import {
  isBaselineSpiceSampleCategory,
  isBaselineSpiceSampleProduct,
  isUntouchedBaselineSeedCategory,
  isUntouchedBaselineSeedProduct
} from '../../utils/industry/baselineSeedRegistry';

function safeParseJson(val: any): any {
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return val;
  }
}

export function getProductEnglishName(p: any): string {
  if (!p) return '';
  if (typeof p.name === 'string') return p.name;
  if (p.name && typeof p.name === 'object') return String(p.name.en || '');
  return '';
}

export function isLegacySpiceProduct(p: any): boolean {
  return isBaselineSpiceSampleProduct(p);
}

export function isLegacySpiceCategory(c: any): boolean {
  return isBaselineSpiceSampleCategory(c);
}

const EPHEMERAL_TEST_TENANTS = new Set([
  'tenant-concurrency-test',
  'tenant-retry-test',
  'tenant-stock-concur-test',
  'tenant-admin-control-test',
  'tenant-preview-trial-test',
  'tenant-no-seed-test',
  'tenant-switch-aba-test'
]);

export function isForeignSampleProduct(
  p: any,
  activeIndustry: string,
  queryTenantId?: string
): boolean {
  if (!p) return true;
  const recordTenant = p.tenantId || p.tenant_id;
  const queryingDefault = !queryTenantId || isDefaultTenantIdentifier(queryTenantId);
  if (
    queryingDefault &&
    recordTenant &&
    (String(recordTenant).startsWith('test-') || EPHEMERAL_TEST_TENANTS.has(recordTenant))
  ) {
    return true;
  }

  const seedIndustry = p.seedIndustryId || p.seed_industry_id;
  const isCustomized = Boolean(p.isCustomized ?? p.is_customized);
  const isSampleSeed = Boolean(p.isSampleSeed ?? p.is_sample_seed);

  if (activeIndustry && activeIndustry !== 'spices_condiments') {
    if (isUntouchedBaselineSeedProduct(p) || isLegacySpiceProduct(p) || seedIndustry === 'spices_condiments') {
      return true;
    }
  }

  if (seedIndustry && activeIndustry && seedIndustry !== activeIndustry && (!isCustomized || isSampleSeed)) {
    return true;
  }

  return false;
}

export function isForeignSampleCategory(
  c: any,
  activeIndustry: string,
  queryTenantId?: string
): boolean {
  if (!c) return true;
  const recordTenant = c.tenantId || c.tenant_id;
  const queryingDefault = !queryTenantId || isDefaultTenantIdentifier(queryTenantId);
  if (
    queryingDefault &&
    recordTenant &&
    (String(recordTenant).startsWith('test-') || EPHEMERAL_TEST_TENANTS.has(recordTenant))
  ) {
    return true;
  }

  const seedIndustry = c.seedIndustryId || c.seed_industry_id;
  const isCustomized = Boolean(c.isCustomized ?? c.is_customized);
  const isSampleSeed = Boolean(c.isSampleSeed ?? c.is_sample_seed);

  if (activeIndustry && activeIndustry !== 'spices_condiments') {
    if (isUntouchedBaselineSeedCategory(c) || isLegacySpiceCategory(c) || seedIndustry === 'spices_condiments') {
      return true;
    }
  }

  if (seedIndustry && activeIndustry && seedIndustry !== activeIndustry && (!isCustomized || isSampleSeed)) {
    return true;
  }

  return false;
}

export function invalidateAuthoritativeIndustryCache(): void {
  invalidateAppCache('auth_industry');
}

export async function resolveAuthoritativeIndustry(neonSql?: any): Promise<string> {
  const cached = getCachedDb();
  if (cached && (cached as any)._hydratedFromRelational) {
    const cachedInd = cached.config?.industry || cached.config?.industrySector;
    if (cachedInd) return String(cachedInd);
  }

  const isTest = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
  if (!isTest) {
    const memoryCachedInd = getAppCache<string>('auth_industry');
    if (memoryCachedInd) return memoryCachedInd;
  }

  let resolvedIndustry = '';

  if (neonSql) {
    try {
      const sysRows = await neonSql`
        SELECT config_key, config_value
        FROM system_configuration
        WHERE config_key IN ('industry', 'industry_sector')
        ORDER BY last_updated DESC;
      `;
      if (Array.isArray(sysRows) && sysRows.length > 0) {
        const indRow =
          sysRows.find((r: any) => r.config_key === 'industry' && r.config_value) ||
          sysRows.find((r: any) => r.config_key === 'industry_sector' && r.config_value);
        if (indRow?.config_value) {
          resolvedIndustry = String(indRow.config_value);
        }
      }
    } catch {}

    if (!resolvedIndustry) {
      try {
        const activeIndRows = await neonSql`SELECT industry_id FROM industries WHERE is_active = TRUE LIMIT 1;`;
        if (activeIndRows?.[0]?.industry_id) {
          resolvedIndustry = String(activeIndRows[0].industry_id);
        }
      } catch {}
    }

    if (!resolvedIndustry) {
      try {
        const storeCfgRows = await neonSql`
          SELECT data FROM store_config
          WHERE store_key IN ('default', 'default-tenant', 'TNT-DEF-001')
             OR id IN ('STR-CFG-DEF01', 'default', 'default-tenant')
          LIMIT 1;
        `;
        if (storeCfgRows?.[0]?.data) {
          const parsed = safeParseJson(storeCfgRows[0].data);
          const scInd = parsed?.industry || parsed?.industrySector;
          if (scInd) resolvedIndustry = String(scInd);
        }
      } catch {}
    }
  }

  if (!resolvedIndustry) {
    const fallbackDb = cached || readDatabase();
    resolvedIndustry = String(fallbackDb?.config?.industry || fallbackDb?.config?.industrySector || 'spices_condiments');
  }

  if (!isTest && resolvedIndustry) {
    setAppCache('auth_industry', resolvedIndustry, 30000); // 30s TTL
  }

  return resolvedIndustry;
}
