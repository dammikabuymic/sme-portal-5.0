import { Hono } from 'hono';
import { logSanitizedEvent } from '../../kernel';
import { ProductService } from '../../services/productService';
import { tenantContextMiddleware, TenantContext, HonoTenantEnv, resolveTenantOnboardingState, requireOnboardingCompleted, rejectSuperAdminBusinessOp } from '../../middleware/tenantGuard';
import { sanitizeProductContract } from './sanitizeProduct';
import { EdgeAuthService } from '../../../services/authService';
import { CatalogRepository } from '../../database/repositories/catalogRepository';
import { getCategoryCache, getCategoryCacheStats } from '../../core/categoryCache';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';

export function registerCatalogRoutes(router: Hono<HonoTenantEnv>): void {
  // GET /products - Product Catalog REST Endpoint with Query Push-Down & Edge Caching
  router.get('/products', async (c) => {
    c.header('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=300');
    try {
      const categoryId = c.req.query('category') || c.req.query('categoryId');
      const search = c.req.query('search') || c.req.query('q');
      const inStockOnly = c.req.query('inStockOnly') === 'true';
      const limit = c.req.query('limit') ? parseInt(c.req.query('limit')!, 10) : undefined;
      const cursor = c.req.query('cursor');
      const offset = c.req.query('offset') ? parseInt(c.req.query('offset')!, 10) : undefined;
      const tenantId = c.req.header('x-tenant-id') || c.req.query('tenantId') || 'default-tenant';
      const onboardingResolution = await resolveTenantOnboardingState(tenantId);
      if (onboardingResolution.unavailable) {
        c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return c.json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          reason: onboardingResolution.reason,
          message: onboardingResolution.message
        }, 503);
      }
      if (!onboardingResolution.completed) {
        c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return c.json({
          success: true,
          storefrontSetupRequired: true,
          count: 0,
          total: 0,
          products: []
        }, 200);
      }

      const isPaginated = c.req.query('paginated') === 'true' || Boolean(cursor) || offset !== undefined;

      if (isPaginated) {
        const paginatedResult = await CatalogRepository.listProductsPaginated(tenantId, {
          categoryId,
          search,
          inStockOnly,
          limit,
          cursor,
          offset
        });
        const sanitizedProducts = paginatedResult.items.map((p: any) => sanitizeProductContract(p)).filter(Boolean);
        return c.json({
          success: true,
          count: sanitizedProducts.length,
          total: paginatedResult.total,
          products: sanitizedProducts,
          nextCursor: paginatedResult.nextCursor,
          hasMore: paginatedResult.hasMore
        }, 200);
      }

      const rawProducts = await CatalogRepository.listProducts(tenantId, {
        categoryId,
        search,
        inStockOnly,
        limit
      });

      const sanitizedProducts = rawProducts.map((p: any) => sanitizeProductContract(p)).filter(Boolean);
      return c.json({
        success: true,
        count: sanitizedProducts.length,
        products: sanitizedProducts
      }, 200);
    } catch (err: any) {
      logSanitizedEvent('error', 'products_api_error', `Failed to fetch products: ${err.message}`);
      return c.json({ error: 'FETCH_PRODUCTS_FAILED', message: err.message }, 500);
    }
  });

  // GET /products/:id - Single Product REST Endpoint
  router.get('/products/:id', async (c) => {
    c.header('Cache-Control', 'public, max-age=60, s-maxage=300');
    const productId = c.req.param('id');
    const tenantId = c.req.header('x-tenant-id') || c.req.query('tenantId') || 'default-tenant';
    try {
      const onboardingResolution = await resolveTenantOnboardingState(tenantId);
      if (onboardingResolution.unavailable) {
        c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return c.json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          reason: onboardingResolution.reason,
          message: onboardingResolution.message
        }, 503);
      }
      if (!onboardingResolution.completed) {
        c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return c.json({ error: 'STORE_SETUP_REQUIRED', message: 'Store setup is currently in progress.' }, 404);
      }
      const product = await CatalogRepository.getProductById(productId, tenantId);
      if (!product) {
        return c.json({ error: 'PRODUCT_NOT_FOUND', message: `Product with ID or SKU '${productId}' not found.` }, 404);
      }
      return c.json({
        success: true,
        product: sanitizeProductContract(product)
      }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_PRODUCT_FAILED', message: err.message }, 500);
    }
  });

  // POST /products - Product Creation Endpoint with MerchantAdmin Auth & Tenant SKU Quota Enforcement
  router.post('/products', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch (e) {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid product JSON payload.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;
    if (body.tenantId && resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(tenant.id)) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Payload tenantId does not match authenticated merchant tenant.'
      }, 403);
    }
    try {
      const createdProduct = await ProductService.createProduct(body, tenant);
      return c.json({
        success: true,
        message: 'Product created successfully',
        product: sanitizeProductContract(createdProduct)
      }, 201);
    } catch (err: any) {
      if (err.message?.includes('DUPLICATE_CUSTOM_ID')) {
        return c.json({ error: 'DUPLICATE_CUSTOM_ID', message: err.message }, 409);
      }
      if (err.code === 'SKU_LIMIT_EXCEEDED' || err.message?.includes('SKU_LIMIT_EXCEEDED')) {
        return c.json({
          error: 'SKU_LIMIT_EXCEEDED',
          message: err.message || 'SKU quota limit reached for your current subscription plan. Please upgrade to add more products.'
        }, 403);
      }
      return c.json({
        success: false,
        code: err.code || 'PRODUCT_CREATION_FAILED',
        error: err.code || 'PRODUCT_CREATION_FAILED',
        message: err.message
      }, (err.statusCode || err.status || 500) as any);
    }
  });

  // PUT /products/:id - Update product endpoint (MerchantAdmin/SuperAdmin)
  router.put('/products/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    let body: any = {};
    try {
      body = await c.req.json();
    } catch (e) {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid product JSON payload.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;
    if (body.tenantId && resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(tenant.id)) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Payload tenantId does not match authenticated merchant tenant.'
      }, 403);
    }
    try {
      const updated = await ProductService.updateProduct(id, body, tenant.id);
      return c.json({
        success: true,
        message: 'Product updated successfully in PostgreSQL catalog',
        product: sanitizeProductContract(updated)
      }, 200);
    } catch (err: any) {
      if (err.message?.includes('DUPLICATE_CUSTOM_ID')) {
        return c.json({ error: 'DUPLICATE_CUSTOM_ID', message: err.message }, 409);
      }
      return c.json({
        success: false,
        code: err.code || 'PRODUCT_UPDATE_FAILED',
        error: err.code || 'PRODUCT_UPDATE_FAILED',
        message: err.message
      }, (err.statusCode || err.status || 500) as any);
    }
  });

  // DELETE /products/:id - Delete product endpoint (MerchantAdmin/SuperAdmin)
  router.delete('/products/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    const tenant = c.get('tenant') as TenantContext;
    try {
      await ProductService.deleteProduct(id, tenant.id);
      return c.json({
        success: true,
        message: `Product '${id}' deleted successfully from PostgreSQL catalog`
      }, 200);
    } catch (err: any) {
      return c.json({
        success: false,
        code: err.code || 'PRODUCT_DELETE_FAILED',
        error: err.code || 'PRODUCT_DELETE_FAILED',
        message: err.message
      }, (err.statusCode || err.status || 500) as any);
    }
  });

  // GET /categories - Category REST Endpoint with Application-Level Cache & ETag Validation
  router.get('/categories', async (c) => {
    const tenantId = c.req.header('x-tenant-id') || c.req.query('tenantId') || 'default-tenant';
    const onboardingResolution = await resolveTenantOnboardingState(tenantId);
    if (onboardingResolution.unavailable) {
      c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      return c.json({
        success: false,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        error: 'ONBOARDING_STATUS_UNAVAILABLE',
        reason: onboardingResolution.reason,
        message: onboardingResolution.message
      }, 503);
    }
    if (!onboardingResolution.completed) {
      c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      return c.json({
        success: true,
        storefrontSetupRequired: true,
        count: 0,
        categories: []
      }, 200);
    }

    // 1. Conditional Request: ETag check for 304 Not Modified (0 bytes transferred)
    const clientEtag = c.req.header('if-none-match');
    const cachedBucket = getCategoryCache(tenantId);
    if (cachedBucket && clientEtag && clientEtag === cachedBucket.etag) {
      c.header('ETag', cachedBucket.etag);
      c.header('Cache-Control', 'public, max-age=300, s-maxage=600, stale-while-revalidate=600');
      c.header('X-Cache-Status', 'HIT');
      return c.body(null, 304);
    }

    try {
      // 2. Fetch categories (backed by lightweight in-memory cache)
      const categories = await CatalogRepository.listCategories(tenantId);
      const activeBucket = getCategoryCache(tenantId);
      const etag = activeBucket?.etag || `W/"cats-${tenantId}-${categories.length}"`;

      c.header('ETag', etag);
      c.header('Cache-Control', 'public, max-age=300, s-maxage=600, stale-while-revalidate=600');
      c.header('X-Cache-Status', cachedBucket ? 'HIT' : 'MISS');

      return c.json({
        success: true,
        count: categories.length,
        categories
      }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_CATEGORIES_FAILED', message: err.message }, 500);
    }
  });

  // GET /categories/cache-stats - Diagnostic Observability for Category Cache
  router.get('/categories/cache-stats', async (c) => {
    return c.json({
      success: true,
      stats: getCategoryCacheStats(),
      timestamp: new Date().toISOString()
    }, 200);
  });

  // POST /categories - Create or update category
  router.post('/categories', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch (e) {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid category JSON payload.' }, 400);
    }
    const tenant = c.get('tenant') as TenantContext;
    if (body.tenantId && resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(tenant.id)) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Payload tenantId does not match authenticated merchant tenant.'
      }, 403);
    }
    try {
      const saved = await ProductService.saveCategory(body, tenant.id);
      return c.json({
        success: true,
        message: 'Category saved successfully in PostgreSQL',
        category: saved
      }, 201);
    } catch (err: any) {
      if (err.message?.includes('DUPLICATE_CUSTOM_ID')) {
        return c.json({ error: 'DUPLICATE_CUSTOM_ID', message: err.message }, 409);
      }
      return c.json({
        success: false,
        code: err.code || 'CATEGORY_SAVE_FAILED',
        error: err.code || 'CATEGORY_SAVE_FAILED',
        message: err.message
      }, (err.statusCode || err.status || 500) as any);
    }
  });

  // PUT /categories/:id - Update category
  router.put('/categories/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id');
    let body: any = {};
    try {
      body = await c.req.json();
    } catch (e) {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid category JSON payload.' }, 400);
    }
    const tenant = c.get('tenant') as TenantContext;
    if (body.tenantId && resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(tenant.id)) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Payload tenantId does not match authenticated merchant tenant.'
      }, 403);
    }
    try {
      const saved = await ProductService.saveCategory({ ...body, id }, tenant.id);
      return c.json({
        success: true,
        message: 'Category updated successfully in PostgreSQL',
        category: saved
      }, 200);
    } catch (err: any) {
      if (err.message?.includes('DUPLICATE_CUSTOM_ID')) {
        return c.json({ error: 'DUPLICATE_CUSTOM_ID', message: err.message }, 409);
      }
      return c.json({
        success: false,
        code: err.code || 'CATEGORY_UPDATE_FAILED',
        error: err.code || 'CATEGORY_UPDATE_FAILED',
        message: err.message
      }, (err.statusCode || err.status || 500) as any);
    }
  });

  // DELETE /categories/:id - Delete category
  router.delete('/categories/:id', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp(), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    const tenant = c.get('tenant') as TenantContext;
    try {
      await ProductService.deleteCategory(id, tenant.id);
      return c.json({
        success: true,
        message: `Category '${id}' deleted successfully from PostgreSQL`
      }, 200);
    } catch (err: any) {
      return c.json({
        success: false,
        code: err.code || 'CATEGORY_DELETE_FAILED',
        error: err.code || 'CATEGORY_DELETE_FAILED',
        message: err.message
      }, (err.statusCode || err.status || 500) as any);
    }
  });
}
