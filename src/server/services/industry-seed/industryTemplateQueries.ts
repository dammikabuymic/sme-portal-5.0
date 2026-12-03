import { getNeonSql, isUseNeon, readDatabase } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import {
  getIndustryProfile,
  hasIndustryProfile,
  INDUSTRY_PROFILES,
  getIndustryContentDefaults,
  registerRuntimeIndustryTemplates
} from '../../../data/industryProfiles';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';
import {
  IndustrySeedTemplateRecord,
  IndustrySwitchPreview,
  parseJsonField
} from './industrySeedTypes';
import {
  extractDomainCode,
  generateDeterministicSystemId,
  ID_PREFIX,
  isDefaultTenantIdentifier
} from '../../../utils/idGenerator';

function normalizeDbTemplateRecord(raw: any): IndustrySeedTemplateRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const logicalSlug = String(raw.industry_id || raw.id || '').trim();
  if (!logicalSlug) return null;

  registerRuntimeIndustryTemplates([raw]);

  const parsedContentDefaults = parseJsonField(raw.content_defaults, {});
  const baseDefaults = getIndustryContentDefaults(logicalSlug as any);
  const mergedBase = {
    ...baseDefaults,
    ...(parsedContentDefaults && typeof parsedContentDefaults === 'object' ? parsedContentDefaults : {})
  };
  const footerDefaults = getIndustryFooterDefaults(
    logicalSlug,
    mergedBase.title,
    mergedBase.trustPillars
  );

  return {
    id: logicalSlug,
    group_id: raw.group_id || raw.group || 'FOOD & AGRICULTURE',
    name: parseJsonField(raw.name, { en: logicalSlug }),
    description: parseJsonField(raw.description, { en: '' }),
    icon_name: raw.icon_name || raw.iconName || 'Store',
    default_unit: raw.default_unit || raw.defaultUnit || 'Unit',
    workflow_type: raw.workflow_type || raw.workflowType || 'ecommerce',
    pricing_model: raw.pricing_model || raw.pricingModel || 'unit',
    inventory_model: raw.inventory_model || raw.inventoryModel || 'sku',
    shipping_workflow: raw.shipping_workflow || raw.shippingOrBookingWorkflow || 'courier',
    hero_badge: parseJsonField(raw.hero_badge || raw.heroBadge, mergedBase.heroBadge || { en: 'FEATURED' }),
    hero_slogan: parseJsonField(raw.hero_slogan || raw.heroSlogan, mergedBase.tagline || { en: '' }),
    hero_subtext: parseJsonField(raw.hero_subtext || raw.heroSubtext, mergedBase.heroSubtext || mergedBase.description || { en: '' }),
    sample_categories: parseJsonField(raw.sample_categories || raw.sampleCategories, []),
    sample_products: parseJsonField(raw.sample_products || raw.sampleProducts, []),
    sample_coupons: parseJsonField(raw.sample_coupons || raw.sampleCoupons, []),
    attributes: parseJsonField(raw.attributes, []),
    content_defaults: {
      ...baseDefaults,
      ...footerDefaults,
      ...(parsedContentDefaults && typeof parsedContentDefaults === 'object' ? parsedContentDefaults : {})
    },
    version: raw.version || '1.0.0'
  };
}

async function hasTemplateColumn(neonSql: any, columnName: string): Promise<boolean> {
  try {
    const rows = await neonSql`
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'industry_seed_templates'
        AND column_name = ${columnName}
      LIMIT 1;
    `;
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}

export async function getIndustryTemplate(industryId: string): Promise<IndustrySeedTemplateRecord | null> {
  const isProd = isProductionEnvironment();
  const isKnown = hasIndustryProfile(industryId);
  const profile = isKnown ? getIndustryProfile(industryId) : null;
  const canonicalId = profile?.id || industryId;

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    try {
      const hasIndIdCol = await hasTemplateColumn(neonSql, 'industry_id');
      const rows = hasIndIdCol
        ? await neonSql`
            SELECT * FROM industry_seed_templates 
            WHERE industry_id = ${industryId} OR industry_id = ${canonicalId} OR id = ${industryId}
            LIMIT 1;
          `
        : await neonSql`
            SELECT * FROM industry_seed_templates 
            WHERE id = ${industryId} OR id = ${canonicalId}
            LIMIT 1;
          `;
      if (rows && rows.length > 0) {
        const normalized = normalizeDbTemplateRecord(rows[0]);
        if (normalized) return normalized;
      } else if (!isKnown) {
        return null;
      }
    } catch (err: any) {
      console.error('[IndustrySeedService] Failed to load template from Neon:', err.message);
      if (isProd) {
        throw new Error('FAIL_CLOSED: Authoritative PostgreSQL database query for industry seed template failed: ' + err.message);
      }
    }
  } else if (isProd) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  // Check local / fallback DB industryTemplates for custom or migrated templates first
  try {
    const localDb = readDatabase();
    const localMatch = Array.isArray(localDb?.industryTemplates)
      ? localDb.industryTemplates.find((t: any) => t?.id === industryId || t?.industry_id === industryId || t?.id === canonicalId || t?.industry_id === canonicalId)
      : null;
    if (localMatch) {
      const normalized = normalizeDbTemplateRecord(localMatch);
      if (normalized) return normalized;
    }
  } catch {
    // Ignore local DB read errors when static profile exists
  }

  if (profile) {
    const baseDefaults = getIndustryContentDefaults(canonicalId as any);
    const footerDefaults = getIndustryFooterDefaults(canonicalId, baseDefaults.title, baseDefaults.trustPillars);
    return {
      id: industryId,
      group_id: profile.group,
      name: profile.name,
      description: profile.description,
      icon_name: profile.iconName,
      default_unit: profile.defaultUnit,
      workflow_type: profile.workflowType,
      pricing_model: profile.pricingModel,
      inventory_model: profile.inventoryModel,
      shipping_workflow: profile.shippingOrBookingWorkflow,
      hero_badge: profile.heroBadge,
      hero_slogan: profile.heroSlogan,
      hero_subtext: profile.heroSubtext,
      sample_categories: profile.sampleCategories || [],
      sample_products: profile.sampleProducts || [],
      sample_coupons: profile.sampleCoupons || [],
      attributes: profile.attributes || [],
      content_defaults: {
        ...baseDefaults,
        ...footerDefaults
      },
      version: '1.0.0'
    };
  }

  return null;
}

export async function listIndustryTemplates(): Promise<IndustrySeedTemplateRecord[]> {
  const isProd = isProductionEnvironment();
  const mergedById = new Map<string, IndustrySeedTemplateRecord>();

  for (const profile of Object.values(INDUSTRY_PROFILES)) {
    const base = getIndustryContentDefaults(profile.id as any);
    const footerDef = getIndustryFooterDefaults(profile.id, base.title, base.trustPillars);
    mergedById.set(profile.id, {
      id: profile.id,
      group_id: profile.group,
      name: profile.name,
      description: profile.description,
      icon_name: profile.iconName,
      default_unit: profile.defaultUnit,
      workflow_type: profile.workflowType,
      pricing_model: profile.pricingModel,
      inventory_model: profile.inventoryModel,
      shipping_workflow: profile.shippingOrBookingWorkflow,
      hero_badge: profile.heroBadge,
      hero_slogan: profile.heroSlogan,
      hero_subtext: profile.heroSubtext,
      sample_categories: profile.sampleCategories || [],
      sample_products: profile.sampleProducts || [],
      sample_coupons: profile.sampleCoupons || [],
      attributes: profile.attributes || [],
      content_defaults: {
        ...base,
        ...footerDef
      },
      version: '1.0.0'
    });
  }

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    try {
      const rows = await neonSql`
        SELECT * FROM industry_seed_templates 
        ORDER BY group_id ASC, id ASC;
      `;
      if (rows && rows.length > 0) {
        for (const row of rows) {
          const normalized = normalizeDbTemplateRecord(row);
          if (normalized) {
            mergedById.set(normalized.id, normalized);
          }
        }
        return Array.from(mergedById.values()).sort((a, b) =>
          (a.group_id || '').localeCompare(b.group_id || '') || a.id.localeCompare(b.id)
        );
      }
    } catch (err: any) {
      if (isProd) {
        throw new Error('FAIL_CLOSED: Failed to list industry templates from PostgreSQL: ' + err.message);
      }
    }
  } else if (isProd) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  // Also check local/runtime fallback when Neon wasn't populated
  try {
    const localDb = readDatabase();
    if (Array.isArray(localDb?.industryTemplates)) {
      for (const rawTemplate of localDb.industryTemplates) {
        const normalized = normalizeDbTemplateRecord(rawTemplate);
        if (normalized) {
          mergedById.set(normalized.id, normalized);
        }
      }
    }
  } catch {
    // Fallback cleanly to static registry if readDatabase is unavailable
  }

  return Array.from(mergedById.values());
}

export async function getIndustrySwitchPreview(
  tenantId: string = 'default-tenant',
  targetIndustryId: string
): Promise<IndustrySwitchPreview> {
  const template = await getIndustryTemplate(targetIndustryId);
  if (!template) {
    throw new Error(`TEMPLATE_NOT_FOUND: Industry seed template '${targetIndustryId}' not found in database.`);
  }

  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Array.isArray(template.sample_categories) || template.sample_categories.length === 0) {
    warnings.push(`Industry template '${targetIndustryId}' defines no sample categories.`);
  }
  if (!Array.isArray(template.sample_products) || template.sample_products.length === 0) {
    warnings.push(`Industry template '${targetIndustryId}' defines no sample products.`);
  }

  let existingProducts: any[] = [];
  const isDefault = isDefaultTenantIdentifier(tenantId);
  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    try {
      existingProducts = isDefault
        ? await neonSql`
            SELECT id, sku, is_sample_seed, seed_industry_id, is_customized
            FROM products
            WHERE tenant_id IN ('TNT-DEF-001', 'default-tenant', 'default') OR tenant_id IS NULL;
          `
        : await neonSql`
            SELECT id, sku, is_sample_seed, seed_industry_id, is_customized 
            FROM products 
            WHERE tenant_id = ${tenantId};
          `;
    } catch {
      existingProducts = [];
    }
  } else {
    const db = readDatabase();
    existingProducts = (db.products || []).filter((p: any) =>
      isDefault ? isDefaultTenantIdentifier(p.tenantId) : p.tenantId === tenantId
    );
  }

  const merchantCount = existingProducts.filter(p => !p.is_sample_seed || p.is_customized).length;
  const prevSampleCount = existingProducts.filter(p => p.is_sample_seed && !p.is_customized && p.seed_industry_id !== targetIndustryId).length;
  const indCode = extractDomainCode(targetIndustryId, 'IND', 4);
  const scopeKey = isDefault ? 'default-tenant' : tenantId;

  return {
    targetIndustryId,
    targetIndustryName: template.name,
    masterGroup: template.group_id,
    templateVersion: template.version,
    categoriesToInsert: (template.sample_categories || []).length,
    productsToInsert: (template.sample_products || []).length,
    existingMerchantProductsPreserved: merchantCount,
    previousSampleProductsToDeactivate: prevSampleCount,
    sampleCategoriesPreview: (template.sample_categories || []).map((c: any, idx: number) => ({
      id: generateDeterministicSystemId(ID_PREFIX.CATEGORY, `${scopeKey}:${targetIndustryId}:cat:${idx + 1}`, `${indCode}${String(idx + 1).padStart(2, '0')}`),
      name: c.name
    })),
    sampleProductsPreview: (template.sample_products || []).map((p: any, idx: number) => ({
      id: generateDeterministicSystemId(ID_PREFIX.PRODUCT, `${scopeKey}:${targetIndustryId}:prod:${idx + 1}`, `${indCode}${String(idx + 1).padStart(2, '0')}`),
      name: p.name,
      price: p.price,
      sku: p.sku || `SKU-${targetIndustryId.toUpperCase().slice(0, 4)}-00${idx + 1}`
    })),
    validation: {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  };
}

export function validateSampleBatch(industryId: string, products: any[]): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(products) || products.length < 3 || products.length > 5) {
    errors.push(`Industry '${industryId}' must have at least 3 and at most 5 sample products (received ${products?.length || 0}).`);
  }

  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const seenImages = new Set<string>();
  const seenDescriptions = new Set<string>();

  let pIdx = 0;
  for (const p of products || []) {
    pIdx++;
    const pid = p.id || p.seedIdentifier || generateDeterministicSystemId(ID_PREFIX.PRODUCT, `${industryId}:prod:${pIdx}`);
    if (seenIds.has(pid)) {
      errors.push(`Duplicate sample product ID '${pid}' detected.`);
    } else {
      seenIds.add(pid);
    }

    const normName = (typeof p.name === 'string' ? p.name : (p.name?.en || '')).trim().toLowerCase();
    if (!normName) {
      errors.push(`Sample product '${p.id}' is missing a valid product name.`);
    } else if (seenNames.has(normName)) {
      errors.push(`Duplicate product name '${normName}' detected in industry '${industryId}'.`);
    } else {
      seenNames.add(normName);
    }

    const normDesc = (typeof p.description === 'string' ? p.description : (p.description?.en || '')).trim().toLowerCase();
    if (normDesc && normDesc.length > 15) {
      if (seenDescriptions.has(normDesc)) {
        errors.push(`Identical normalized description detected in sample product '${p.id}'.`);
      } else {
        seenDescriptions.add(normDesc);
      }
    }

    const primaryImage = Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : (p.image || '');
    if (primaryImage) {
      if (seenImages.has(primaryImage)) {
        errors.push(`Identical image URL '${primaryImage}' detected across multiple sample products.`);
      } else {
        seenImages.add(primaryImage);
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}
