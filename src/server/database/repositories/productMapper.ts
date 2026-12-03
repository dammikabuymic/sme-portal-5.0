import { ProductEntity } from './catalogTypes';

export function parseJsonOrValue(val: any): any {
  if (!val) return val;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
}

export function mapRowToProductEntity(p: any, tenantId: string = 'default-tenant'): ProductEntity {
  return {
    id: p.id,
    customId: p.custom_id || p.customId || undefined,
    sku: p.sku || '',
    name: parseJsonOrValue(p.name),
    description: parseJsonOrValue(p.description) || '',
    categoryId: p.category_id || '',
    price: Number(p.price || 0),
    discountPrice: p.discount_price ? Number(p.discount_price) : undefined,
    images: Array.isArray(p.images) ? p.images : (parseJsonOrValue(p.images) || []),
    stock: Number(p.stock || 0),
    isFeatured: Boolean(p.is_featured),
    rating: Number(p.rating || 5),
    reviews: Array.isArray(p.reviews) ? p.reviews : (parseJsonOrValue(p.reviews) || []),
    variants: Array.isArray(p.variants) ? p.variants : (parseJsonOrValue(p.variants) || []),
    attributes: parseJsonOrValue(p.attributes) || {},
    notes: parseJsonOrValue(p.notes) || {},
    additionalInfo: parseJsonOrValue(p.additional_info) || {},
    badges: typeof p.badges === 'string' ? p.badges.split(',').filter(Boolean) : (p.badges || []),
    weight: p.weight ? Number(p.weight) : undefined,
    tenantId: p.tenant_id || tenantId,
    createdAt: p.created_at ? new Date(p.created_at).toISOString() : new Date().toISOString(),
    isSampleSeed: Boolean(p.is_sample_seed),
    seedIdentifier: p.seed_identifier || undefined,
    seedIndustryId: p.seed_industry_id || undefined,
    seedBatchId: p.seed_batch_id || undefined,
    templateVersion: p.template_version || undefined,
    isCustomized: Boolean(p.is_customized)
  };
}
