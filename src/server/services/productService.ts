import { getCachedDb, readDatabase } from '../kernel';
import { TenantContext, resolveTenantOnboardingState } from '../middleware/tenantGuard';
import { CatalogRepository, ProductEntity } from '../database/repositories/catalogRepository';
import { COMMERCIAL_PLANS } from '../core/environment';
import { generateProductId, normalizeCustomId, resolveCanonicalTenantId, CANONICAL_SYSTEM_TENANT_ID } from '../../utils/idGenerator';

export interface CreateProductInput {
  id?: string;
  customId?: string;
  sku?: string;
  name: string | { en: string; si?: string; ta?: string };
  price: number;
  discountPrice?: number;
  categoryId?: string;
  stock?: number;
  description?: string | { en: string; si?: string; ta?: string };
  images?: string[];
  [key: string]: any;
}

export class ProductService {
  private static async assertOnboardingCompleted(tenantId: string = 'default-tenant'): Promise<void> {
    const canonicalTenant = resolveCanonicalTenantId(tenantId);
    if (canonicalTenant === CANONICAL_SYSTEM_TENANT_ID) return;
    const resolution = await resolveTenantOnboardingState(canonicalTenant);
    if (resolution.unavailable) {
      const err: any = new Error(resolution.message);
      err.code = 'ONBOARDING_STATUS_UNAVAILABLE';
      err.status = 503;
      err.statusCode = 503;
      throw err;
    }
    if (!resolution.completed) {
      const err: any = new Error('STORE_SETUP_REQUIRED: Store setup must be completed before performing catalog mutations.');
      err.code = 'STORE_SETUP_REQUIRED';
      err.status = 403;
      err.statusCode = 403;
      throw err;
    }
  }

  /**
   * Gets current SKU count for a tenant.
   */
  static getProductCount(tenantId: string = 'default-tenant'): number {
    const db = getCachedDb() || readDatabase();
    const products = Array.isArray(db.products) ? db.products : [];
    return products.filter((p: any) => (p.tenantId || 'default-tenant') === tenantId).length;
  }

  /**
   * Validates product creation against tenant SKU quota.
   */
  static validateProductCreationQuota(tenant: TenantContext): { allowed: boolean; currentCount: number; maxProducts: number } {
    const currentCount = this.getProductCount(tenant.id);
    const planDef = COMMERCIAL_PLANS[tenant.planType] || COMMERCIAL_PLANS.free_trial;
    const planMax = planDef.quotas.maxProducts;
    const maxProducts = tenant.maxProducts ? Math.min(tenant.maxProducts, planMax) : planMax;

    if (currentCount >= maxProducts) {
      return { allowed: false, currentCount, maxProducts };
    }
    return { allowed: true, currentCount, maxProducts };
  }

  /**
   * Adds a product after quota validation and authoritatively persists to PostgreSQL CatalogRepository.
   */
  static async createProduct(productData: CreateProductInput, tenant: TenantContext): Promise<ProductEntity> {
    await this.assertOnboardingCompleted(tenant.id);

    const quotaCheck = this.validateProductCreationQuota(tenant);
    if (!quotaCheck.allowed) {
      const err: any = new Error(`SKU_LIMIT_EXCEEDED: SKU limit of ${quotaCheck.maxProducts} active products reached. Please upgrade your subscription.`);
      err.code = 'SKU_LIMIT_EXCEEDED';
      err.status = 403;
      throw err;
    }

    const id = productData.id || generateProductId();
    const newProduct: ProductEntity = {
      id,
      customId: normalizeCustomId(productData.customId),
      sku: productData.sku || `SKU-${id.slice(0, 12)}`,
      name: typeof productData.name === 'string' ? { en: productData.name } : productData.name,
      description: typeof productData.description === 'string' ? { en: productData.description } : (productData.description || { en: '' }),
      categoryId: productData.categoryId || 'organic-foods',
      price: Number(productData.price || 0),
      discountPrice: productData.discountPrice ? Number(productData.discountPrice) : undefined,
      images: Array.isArray(productData.images) && productData.images.length > 0
        ? productData.images
        : ['https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800'],
      stock: Number(productData.stock ?? 100),
      rating: 5,
      reviews: [],
      variants: [],
      badges: ['IN_STOCK'],
      tenantId: tenant.id || 'default-tenant',
      createdAt: new Date().toISOString()
    };

    // Authoritatively persist to PostgreSQL repository
    return await CatalogRepository.createProduct(newProduct, tenant.id || 'default-tenant');
  }

  /**
   * Update product
   */
  static async updateProduct(id: string, productData: Partial<ProductEntity>, tenantId: string = 'default-tenant') {
    await this.assertOnboardingCompleted(tenantId);
    return await CatalogRepository.updateProduct(id, productData, tenantId);
  }

  /**
   * Delete product
   */
  static async deleteProduct(id: string, tenantId: string = 'default-tenant') {
    await this.assertOnboardingCompleted(tenantId);
    return await CatalogRepository.deleteProduct(id, tenantId);
  }

  /**
   * Save category
   */
  static async saveCategory(categoryData: any, tenantId: string = 'default-tenant') {
    await this.assertOnboardingCompleted(tenantId);
    return await CatalogRepository.saveCategory(categoryData, tenantId);
  }

  /**
   * Delete category
   */
  static async deleteCategory(id: string, tenantId: string = 'default-tenant') {
    await this.assertOnboardingCompleted(tenantId);
    return await CatalogRepository.deleteCategory(id, tenantId);
  }
}
