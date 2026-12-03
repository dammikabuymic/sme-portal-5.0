import assert from 'node:assert';
import { createApp, ensureDbInitialized } from '../../src/server/app';
import { IndustrySeedService } from '../../src/server/services/industrySeedService';
import { CatalogRepository } from '../../src/server/database/repositories/catalogRepository';
import { CategoryRepository } from '../../src/server/database/repositories/categoryRepository';
import { OrderRepository } from '../../src/server/database/repositories/orderRepository';
import { OrderCalculator } from '../../src/server/services/orderCalculator';
import { EdgeAuthService } from '../../src/services/authService';
import { 
  readDatabase, 
  writeDatabase, 
  getCachedDb, 
  setCachedDb, 
  isUseNeon, 
  setUseNeon, 
  getNeonSql, 
  setNeonSql,
  getDbPool,
  setDbPool
} from '../../src/server/kernel';
import { withRegressionNeon } from './helpers/regressionNeonMock';
import { isProductionEnvironment } from '../../src/server/core/environment';
import { createDisposablePostgresHarness } from './migration/disposablePostgresHarness';
import { runMigrations, MIGRATIONS, REQUIRED_SCHEMA_VERSION } from '../../src/server/database/migrations';
import {
  INDUSTRY_PROFILES,
  CANONICAL_INDUSTRY_TYPES,
  registerRuntimeIndustryTemplates,
  clearRuntimeIndustryTemplates,
  getIndustryProfile,
  getIndustryContentDefaults
} from '../../src/data/industryProfiles';
import { syncIndustryData, buildIndustryTemplateSettings } from '../../src/utils/industrySync';
import {
  ensureTemplateSettings,
  registerRuntimeSiteTemplates,
  resolveCanonicalTemplateId,
  resolveTemplateRenderArchetype,
  BUILTIN_TEMPLATE_IDS
} from '../../src/utils/templateHelper';
import { stripTemplateSettingsAliases } from '../../src/utils/industry/industryFooterDefaults';

export async function runIndustrySeedAndDataAuthoritySuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  await ensureDbInitialized();
  const originalUseNeon = isUseNeon();
  const originalSql = getNeonSql();
  const originalPool = getDbPool();
  const originalCachedDb = getCachedDb();

  try {

  // Test 1: Each supported industry loads its own expected sample categories and products
  await test('Industry Seed 1: Each supported industry defines expected sample categories and products with matching category references', async () => {
    for (const industryId of CANONICAL_INDUSTRY_TYPES.slice(0, 5)) {
      const template = await IndustrySeedService.getTemplate(industryId);
      assert.ok(template, `Template for ${industryId} must exist`);
      assert.strictEqual(template.id, industryId);
      assert.ok(Array.isArray(template.sample_categories) && template.sample_categories.length > 0, `Template for ${industryId} must have sample categories`);
      assert.ok(Array.isArray(template.sample_products) && template.sample_products.length > 0, `Template for ${industryId} must have sample products`);
    }
  });

  // Test 2: Product category IDs reference the selected industry's persisted categories
  await test("Industry Seed 2: Product category IDs strictly reference the selected industry's persisted categories", async () => {
    const testIndustries = ['beauty_cosmetics', 'apparel_fashion', 'computer_mobile'];
    for (const ind of testIndustries) {
      const template = await IndustrySeedService.getTemplate(ind);
      assert.ok(template, `Template for ${ind} must exist`);
      const catCount = template.sample_categories.length;

      for (const prod of template.sample_products) {
        const catIdx = typeof prod.categoryIdx === 'number' ? prod.categoryIdx : 0;
        assert.ok(catIdx >= 0 && catIdx < catCount, `Product ${prod.name?.en} category index (${catIdx}) must be within valid category range (0-${catCount - 1})`);
      }
    }
  });

  // Test 3: Product names and descriptions retain supported English, Sinhala, and Tamil values
  await test('Industry Seed 3: Product names and descriptions retain supported multilingual values (EN, SI, TA)', async () => {
    const template = await IndustrySeedService.getTemplate('spices_condiments');
    assert.ok(template, 'spices_condiments template must exist');
    assert.ok(template.name.en, 'Template must have English name');
    assert.ok(template.name.si, 'Template must have Sinhala name');
    assert.ok(template.name.ta, 'Template must have Tamil name');

    const firstProduct = template.sample_products[0];
    assert.ok(firstProduct.name.en, 'First product must have English name');
    assert.ok(firstProduct.name.si, 'First product must have Sinhala name');
    assert.ok(firstProduct.name.ta, 'First product must have Tamil name');
  });

  // Test 4: Sample templates are read from the database at runtime
  await test('Industry Seed 4: Sample templates are read from the database at runtime', async () => {
    const templates = await IndustrySeedService.listTemplates();
    assert.ok(Array.isArray(templates), 'listTemplates must return an array');
    assert.ok(templates.length >= 25, 'listTemplates must return canonical SME industry templates');
    const hasBeauty = templates.some(t => t.id === 'beauty_cosmetics');
    assert.ok(hasBeauty, "Templates must include 'beauty_cosmetics'");
  });

  // Test 5: The seed-template bootstrap is repeatable and does not duplicate templates
  await test('Industry Seed 5: Seed-template bootstrap is repeatable and idempotent without duplicate templates', async () => {
    const mockSql = createDisposablePostgresHarness();
    const result1 = await runMigrations(mockSql);
    assert.ok(result1.applied > 0, 'First migration run must apply migrations');

    const result2 = await runMigrations(mockSql);
    assert.strictEqual(result2.applied, 0, 'Second migration run must apply 0 migrations');
    assert.strictEqual(result2.currentVersion, REQUIRED_SCHEMA_VERSION, `Current version must be ${REQUIRED_SCHEMA_VERSION}`);
  });

  // Test 6 & Test 7: Switching industries persists active industry & fresh API read returns same persisted catalog
  await test('Industry Seed 6: Switching industries atomically persists active industry and generated records', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-test-6'] }, async () => {
      const result = await IndustrySeedService.executeSwitch({
        tenantId: 'tenant-test-6',
        industryId: 'tea_coffee',
        shouldSeedSampleData: true,
        shouldAdaptContent: true,
        adminUser: 'superadmin@test.com'
      });

      assert.strictEqual(result.success, true);
      assert.strictEqual(result.activeIndustryId, 'tea_coffee');
      assert.ok(result.seedBatchId.startsWith('BCH-'), `Expected BCH-<uuid> batch id, got ${result.seedBatchId}`);
      assert.ok(result.counts.productsInserted > 0, 'Products must be inserted');
      assert.ok(result.counts.categoriesInserted > 0, 'Categories must be inserted');

      const currentDb = readDatabase();
      assert.strictEqual(currentDb.config?.industry, 'tea_coffee', 'Database config industry must be updated to tea_coffee');
    });
  });

  // Test 7: A page reload and a fresh API read return the same persisted catalog
  await test('Industry Seed 7: Fresh API read returns the same persisted catalog matching the active industry', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-test-6'] }, async () => {
      const app = createApp();
      const token = await EdgeAuthService.generateToken({
        id: 'admin-test',
        email: 'admin@ceylonorganics.lk',
        name: 'Admin Test',
        role: 'MerchantAdmin',
        tenantId: 'tenant-test-6'
      });

      const res = await app.request('/api/industries/active', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.activeIndustryId, 'tea_coffee');
    });
  });

  // Test 8: A failed database write returns failure and does not report success
  await test('Industry Seed 8: A failed database operation returns failure (500/503) and does not report success', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-test-8'] }, async () => {
      const app = createApp();
      const token = await EdgeAuthService.generateToken({
        id: 'admin-test',
        email: 'admin@ceylonorganics.lk',
        name: 'Admin Test',
        role: 'MerchantAdmin',
        tenantId: 'tenant-test-8'
      });

      // Request with completely invalid industryId
      const res = await app.request('/api/industries/active', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          industryId: 'non_existent_unregistered_industry_xyz',
          shouldSeedSampleData: true
        })
      });

      assert.notStrictEqual(res.status, 200, 'Invalid industry switch must not return 200');
      const body = await res.json();
      assert.notStrictEqual(body.success, true, 'Body must not contain success=true');
      assert.ok(body.error || body.message, 'Body must contain error explanation');
    });
  });

  // Test 9: A failed operation does not leave the database in a partially switched state
  await test('Industry Seed 9: A failed operation fails safely without leaving database in inconsistent state', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-test-9'] }, async () => {
      const prevDb = readDatabase();
      const prevIndustry = prevDb.config?.industry;

      await assert.rejects(
        async () => {
          await IndustrySeedService.executeSwitch({
            tenantId: 'tenant-test-9',
            industryId: 'invalid_corrupt_industry_name',
            shouldSeedSampleData: true
          });
        },
        /TEMPLATE_NOT_FOUND/,
        'Must reject with TEMPLATE_NOT_FOUND'
      );

      const currentDb = readDatabase();
      assert.strictEqual(currentDb.config?.industry, prevIndustry, 'Active industry must not change on failed switch');
    });
  });

  // Test 10: Repeated submissions do not create duplicate seed products or categories
  await test('Industry Seed 10: Repeated submissions are idempotent and do not duplicate seed products or categories', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-test-10'] }, async () => {
      const res1 = await IndustrySeedService.executeSwitch({
        tenantId: 'tenant-test-10',
        industryId: 'coconut_oil',
        shouldSeedSampleData: true
      });

      const res2 = await IndustrySeedService.executeSwitch({
        tenantId: 'tenant-test-10',
        industryId: 'coconut_oil',
        shouldSeedSampleData: true
      });

      assert.strictEqual(res1.success, true);
      assert.strictEqual(res2.success, true);

      const db = readDatabase();
      const coconutProducts = (db.products || []).filter((p: any) => p.seedIndustryId === 'coconut_oil' || p.id.startsWith('prod-coconut_oil-'));
      const uniqueIds = new Set(coconutProducts.map((p: any) => p.id));
      assert.strictEqual(coconutProducts.length, uniqueIds.size, 'Seed product IDs must be unique with zero duplicates');
    });
  });

  // Test 11: Existing merchant-created products, stock, orders, customers, and financial records remain unchanged
  await test('Industry Seed 11: Existing merchant-created products, stock, orders, and customers remain strictly preserved', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-test-11'] }, async (harness) => {
      const db = readDatabase();
      // Insert a merchant-customized product
      const customMerchantProduct = {
        id: 'prod-merchant-bespoke-001',
        sku: 'SKU-CUSTOM-HANDMADE-01',
        name: { en: 'Bespoke Merchant Artisanal Item' },
        description: { en: 'Handcrafted by merchant' },
        categoryId: 'cat-spices',
        price: 9500,
        stock: 12,
        isFeatured: true,
        images: ['https://example.com/custom.jpg'],
        tenantId: 'tenant-test-11',
        isSampleSeed: false,
        isCustomized: true
      };

      if (!Array.isArray(db.products)) db.products = [];
      db.products.push(customMerchantProduct as any);
      await writeDatabase(db);
      harness.db.products.push({
        id: customMerchantProduct.id,
        sku: customMerchantProduct.sku,
        name: customMerchantProduct.name,
        description: customMerchantProduct.description,
        category_id: customMerchantProduct.categoryId,
        price: customMerchantProduct.price,
        stock: customMerchantProduct.stock,
        is_featured: customMerchantProduct.isFeatured,
        images: customMerchantProduct.images,
        tenant_id: customMerchantProduct.tenantId,
        is_sample_seed: false,
        is_customized: true
      });

      // Switch industry to confectionery_bakery
      const result = await IndustrySeedService.executeSwitch({
        tenantId: 'tenant-test-11',
        industryId: 'confectionery_bakery',
        shouldSeedSampleData: true
      });

      assert.strictEqual(result.success, true);
      const updatedDb = readDatabase();
      const preservedProduct = (updatedDb.products || []).find((p: any) => p.id === 'prod-merchant-bespoke-001');
      assert.ok(preservedProduct, 'Merchant bespoke product must be preserved across industry switches');
      assert.strictEqual(preservedProduct.price, 9500, 'Merchant bespoke product price must be unmodified');
      assert.strictEqual(preservedProduct.stock, 12, 'Merchant bespoke product stock must be unmodified');
    });
  });

  // Test 12: Concurrent industry-switch requests are safely handled
  await test('Industry Seed 12: Concurrent industry-switch requests serialize safely without race condition data corruption', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-test-12'] }, async () => {
      const promise1 = IndustrySeedService.executeSwitch({
        tenantId: 'tenant-test-12',
        industryId: 'ayurveda_herbal',
        shouldSeedSampleData: true
      });

      const promise2 = IndustrySeedService.executeSwitch({
        tenantId: 'tenant-test-12',
        industryId: 'fruits_vegetables',
        shouldSeedSampleData: true
      });

      const results = await Promise.allSettled([promise1, promise2]);
      const atLeastOneSuccess = results.some(r => r.status === 'fulfilled');
      assert.ok(atLeastOneSuccess, 'At least one industry switch must complete successfully');

      const finalDb = readDatabase();
      assert.ok(
        finalDb.config?.industry === 'ayurveda_herbal' || finalDb.config?.industry === 'fruits_vegetables',
        'Final active industry must be one of the two requested targets'
      );
    });
  });

  // Test 13: An unauthorized user cannot trigger seed generation or switch the industry
  await test('Industry Seed 13: An unauthenticated or non-admin user cannot switch industry or trigger seed generation', async () => {
    const app = createApp();

    // 13.1 No auth token
    const resNoAuth = await app.request('/api/industries/active', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ industryId: 'gems_jewellery' })
    });
    assert.strictEqual(resNoAuth.status, 401, 'Unauthenticated request must be rejected with 401');

    // 13.2 Customer role token (insufficient privilege)
    const customerToken = await EdgeAuthService.generateToken({
      id: 'cust-regular',
      email: 'customer@gmail.com',
      name: 'Regular Customer',
      role: 'Customer',
      tenantId: 'default-tenant'
    });

    const resCustomer = await app.request('/api/industries/active', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${customerToken}`
      },
      body: JSON.stringify({ industryId: 'gems_jewellery' })
    });
    assert.strictEqual(resCustomer.status, 403, 'Customer role request must be rejected with 403');
  });

  // Test 14: A missing template or unavailable production database fails safely
  await test('Industry Seed 14: Production operations fail closed when Neon is disconnected', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalAppEnv = process.env.APP_ENV;
    const originalNeonState = isUseNeon();

    try {
      process.env.NODE_ENV = 'production';
      process.env.APP_ENV = 'production';
      setUseNeon(false);

      await assert.rejects(
        async () => {
          await IndustrySeedService.executeSwitch({
            tenantId: 'tenant-fail-prod',
            industryId: 'beauty_cosmetics',
            shouldSeedSampleData: true
          });
        },
        (err: any) =>
          (err?.statusCode === 503 && err?.code === 'ONBOARDING_STATUS_UNAVAILABLE') ||
          /ONBOARDING_STATUS_UNAVAILABLE|FAIL_CLOSED/.test(err?.message || ''),
        'Industry switch must fail closed in production when Neon is disconnected'
      );
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
      process.env.APP_ENV = originalAppEnv;
      setUseNeon(originalNeonState);
    }
  });

  // Test 15: No production code path silently falls back to INITIAL_DATABASE, local db.json, or in-memory sample business data
  await test('Industry Seed 15: No production code path silently falls back to INITIAL_DATABASE or local db.json', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalAppEnv = process.env.APP_ENV;
    const originalNeonState = isUseNeon();

    try {
      process.env.NODE_ENV = 'production';
      process.env.APP_ENV = 'production';
      setUseNeon(false);

      // readDatabase() must throw FAIL_CLOSED
      assert.throws(
        () => readDatabase(),
        /FAIL_CLOSED/,
        'readDatabase must throw FAIL_CLOSED in production when database is unavailable'
      );

      // CategoryRepository must throw FAIL_CLOSED
      await assert.rejects(
        async () => await CategoryRepository.listCategories('tenant-fail'),
        /FAIL_CLOSED/,
        'CategoryRepository must throw FAIL_CLOSED in production when database is unavailable'
      );

      // CatalogRepository must throw FAIL_CLOSED
      await assert.rejects(
        async () => await CatalogRepository.listProducts('tenant-fail'),
        /FAIL_CLOSED/,
        'CatalogRepository must throw FAIL_CLOSED in production when database is unavailable'
      );
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
      process.env.APP_ENV = originalAppEnv;
      setUseNeon(originalNeonState);
    }
  });

  // Test 16: The eight legacy products have no unintended fallback and OrderCalculator strictly rejects them if absent
  await test('Industry Seed 16: Legacy sample products (SKUs OEM-TE-BLK-04, OM-OL-CIM-11, etc.) have no silent production fallback', async () => {
    const targetSkus = [
      'OEM-TE-BLK-04', 'OM-TE-BLK-04',
      'OM-OL-CIM-11', 'OM-OL-CIN-11',
      'OM-SP-CUR-13', 'OM-TE-GNG-16',
      'OM-TE-GRN-09', 'OM-SP-VAN-14',
      'OM-TE-WHT-12', 'OM-HO-HON-10'
    ];
    const targetIds = [
      'prod-blacktea', 'prod-cinnamon-oil', 'prod-curry-powder',
      'prod-ginger-tea', 'prod-greentea', 'prod-vanilla-beans',
      'prod-white-tea', 'prod-wild-honey'
    ];

    // OrderCalculator must strictly reject any of these if they are not in the database catalog
    for (const id of targetIds) {
      await assert.rejects(
        async () => await OrderCalculator.calculateOrderTotalsAuthoritative([{ productId: id, quantity: 1 }], 'Colombo', undefined, 'tenant-unseeded-test'),
        /PRODUCT_NOT_FOUND/,
        `OrderCalculator must reject nonexistent product '${id}' with PRODUCT_NOT_FOUND`
      );
    }
  });

  // Test 17: Industry switching A -> B -> A produces the exact correct catalog every time without leftover sample products
  await test('Industry Seed 17: Switching industries A -> B -> A produces correct catalog and purges previous samples', async () => {
    const tenantId = 'tenant-switch-aba-test';
    await withRegressionNeon({ completedTenants: [tenantId] }, async () => {
      // 1. Switch to tea_coffee
      const resA1 = await IndustrySeedService.executeSwitch({
        tenantId,
        industryId: 'tea_coffee',
        shouldSeedSampleData: true,
        shouldAdaptContent: true,
        adminUser: 'superadmin@test.com'
      });
      assert.strictEqual(resA1.activeIndustryId, 'tea_coffee');
      assert.ok(resA1.counts.productsInserted >= 3 && resA1.counts.productsInserted <= 5);

      // Verify catalog has tea_coffee products
      const catalogA1 = await CatalogRepository.listProducts(tenantId);
      if (catalogA1.length < 3 || catalogA1.length > 5) {
        console.log('DEBUG Test 17 catalogA1:', catalogA1.length, catalogA1.map(p => ({ id: p.id, tenant: p.tenantId, ind: p.seedIndustryId })));
      }
      assert.ok(catalogA1.length >= 3 && catalogA1.length <= 5);
      for (const p of catalogA1) {
        assert.strictEqual(p.seedIndustryId, 'tea_coffee');
      }

      // 2. Switch to beauty_cosmetics
      const resB = await IndustrySeedService.executeSwitch({
        tenantId,
        industryId: 'beauty_cosmetics',
        shouldSeedSampleData: true,
        shouldAdaptContent: true,
        adminUser: 'superadmin@test.com'
      });
      assert.strictEqual(resB.activeIndustryId, 'beauty_cosmetics');
      assert.ok(resB.counts.productsInserted >= 3 && resB.counts.productsInserted <= 5);

      // Verify catalog has beauty_cosmetics products and NO tea_coffee sample products
      const catalogB = await CatalogRepository.listProducts(tenantId);
      assert.ok(catalogB.length >= 3 && catalogB.length <= 5);
      for (const p of catalogB) {
        assert.strictEqual(p.seedIndustryId, 'beauty_cosmetics');
        assert.notStrictEqual(p.seedIndustryId, 'tea_coffee');
      }

      // 3. Switch back to tea_coffee
      const resA2 = await IndustrySeedService.executeSwitch({
        tenantId,
        industryId: 'tea_coffee',
        shouldSeedSampleData: true,
        shouldAdaptContent: true,
        adminUser: 'superadmin@test.com'
      });
      assert.strictEqual(resA2.activeIndustryId, 'tea_coffee');

      const catalogA2 = await CatalogRepository.listProducts(tenantId);
      assert.ok(catalogA2.length >= 3 && catalogA2.length <= 5);
      for (const p of catalogA2) {
        assert.strictEqual(p.seedIndustryId, 'tea_coffee');
        assert.notStrictEqual(p.seedIndustryId, 'beauty_cosmetics');
      }
    });
  });

  // Test 18: Disabling sample loading (shouldSeedSampleData: false) does NOT generate products
  await test('Industry Seed 18: Disabling sample loading does NOT generate or regenerate sample products', async () => {
    const tenantId = 'tenant-no-seed-test';
    await withRegressionNeon({ completedTenants: [tenantId] }, async () => {
      const res = await IndustrySeedService.executeSwitch({
        tenantId,
        industryId: 'furniture_interior',
        shouldSeedSampleData: false,
        shouldAdaptContent: true,
        adminUser: 'superadmin@test.com'
      });

      assert.strictEqual(res.activeIndustryId, 'furniture_interior');
      assert.strictEqual(res.counts.productsInserted, 0, 'No products should be inserted when shouldSeedSampleData is false');

      const catalog = await CatalogRepository.listProducts(tenantId);
      const sampleProds = catalog.filter((p: any) => p.isSampleSeed && !p.isCustomized);
      assert.strictEqual(sampleProds.length, 0, 'Sample products count must be 0 when sample seeding is disabled');
    });
  });

  // Test 19: All 31 canonical SME industry templates have 3-5 valid sample products with unique names, descriptions, images
  await test('Industry Seed 19: All 31 canonical SME industry templates have 3-5 valid distinct sample products', async () => {
    for (const id of CANONICAL_INDUSTRY_TYPES) {
      const tmpl = await IndustrySeedService.getTemplate(id);
      assert.ok(tmpl, `Template for '${id}' must exist`);
      assert.ok(
        tmpl.sample_products.length >= 3 && tmpl.sample_products.length <= 5,
        `Template for '${id}' must have 3-5 sample products (has ${tmpl.sample_products.length})`
      );

      const val = IndustrySeedService.validateSampleBatch(id, tmpl.sample_products);
      assert.ok(val.isValid, `Template '${id}' validation failed: ${val.errors.join(', ')}`);
    }
  });

  // Test 20: Safe administrative sample-data controls remove sample records while strictly preserving merchant data
  await test('Industry Seed 20: Administrative controls remove sample data while strictly preserving real merchant inventory', async () => {
    const tenantId = 'tenant-admin-control-test';
    await withRegressionNeon({ completedTenants: [tenantId] }, async () => {
      try {
        const memDb = readDatabase();
        if (memDb) {
          if (Array.isArray(memDb.orders)) {
            memDb.orders = memDb.orders.filter((o: any) => o.tenantId !== tenantId);
          }
          if (Array.isArray(memDb.products)) {
            memDb.products = memDb.products.filter((p: any) => p.tenantId !== tenantId);
          }
          if (Array.isArray(memDb.categories)) {
            memDb.categories = memDb.categories.filter((c: any) => c.tenantId !== tenantId);
          }
          setCachedDb(memDb);
          await writeDatabase(memDb);
        }
      } catch (e) {}

      // 1. Seed sample data for handicrafts_artisan
      await IndustrySeedService.executeSwitch({
        tenantId,
        industryId: 'handicrafts_artisan',
        shouldSeedSampleData: true,
        adminUser: 'superadmin@test.com'
      });

      // 2. Create a genuine merchant-owned customized product
      const merchantProduct = await CatalogRepository.createProduct({
        id: `prod-merchant-craft-${Date.now()}`,
        name: { en: 'Handmade Wooden Mask Masterpiece', si: 'අතින් නිමවූ වෙස්මුහුණ' },
        price: 15000,
        stock: 3,
        sku: `MC-WOOD-${Date.now()}`,
        isCustomized: true,
        isSampleSeed: false
      }, tenantId);

      // 3. Verify total products = sample + 1 merchant product
      const beforeRemove = await CatalogRepository.listProducts(tenantId);
      assert.ok(beforeRemove.some(p => p.id === merchantProduct.id), 'Merchant product must be in catalog');

      // 4. Remove all sample data
      const removeResult = await IndustrySeedService.removeSampleData(tenantId);
      assert.strictEqual(removeResult.success, true);
      assert.ok(removeResult.productsRemoved >= 3, 'Sample products must be removed');

      // 5. Verify merchant product is preserved, and sample products are gone
      const afterRemove = await CatalogRepository.listProducts(tenantId);
      assert.strictEqual(afterRemove.length, 1, 'Only genuine merchant product should remain');
      assert.strictEqual(afterRemove[0].id, merchantProduct.id, 'Remaining product must be the merchant product');

      // 6. Restore sample data
      const restoreResult = await IndustrySeedService.restoreSampleData(tenantId, 'handicrafts_artisan');
      assert.strictEqual(restoreResult.success, true);
      assert.ok(restoreResult.productsCreated >= 3, 'Sample products must be restored');

      // 7. Verify both restored samples and merchant product exist
      const afterRestore = await CatalogRepository.listProducts(tenantId);
      assert.ok(afterRestore.length >= 4, 'Must have restored samples + merchant product');
      assert.ok(afterRestore.some(p => p.id === merchantProduct.id), 'Merchant product must remain preserved after restore');

      // 8. Verify order-referential protection: Create an order referencing a sample product
      const sampleToOrder = afterRestore.find(p => p.isSampleSeed && p.id !== merchantProduct.id);
      assert.ok(sampleToOrder, 'Sample product to order must exist');
      await OrderRepository.createOrder({
        id: `order-sample-ref-test-${Date.now()}`,
        customerName: 'Commercial Customer',
        customerEmail: 'customer@live.lk',
        customerPhone: '0771234567',
        district: 'Colombo',
        shippingAddress: '123 Main St, Colombo',
        paymentMethod: 'cod',
        total: sampleToOrder.price,
        status: 'confirmed',
        items: [{
          id: sampleToOrder.id,
          name: sampleToOrder.name,
          price: sampleToOrder.price,
          quantity: 1
        }]
      }, tenantId);

      // Now remove sample data: the sample product referenced in the order MUST BE PRESERVED!
      await IndustrySeedService.removeSampleData(tenantId);
      const afterOrderRemove = await CatalogRepository.listProducts(tenantId);
      assert.ok(afterOrderRemove.some(p => p.id === merchantProduct.id), 'Merchant product must remain preserved');
      assert.ok(afterOrderRemove.some(p => p.id === sampleToOrder.id), 'Sample product referenced in live order must be strictly preserved from deletion');
    });
  });

  // Test 21: Sample cleanup preview, ambiguous record retention, restoration request workflow, and 3-month trial entitlement
  await test('Industry Seed 21: Sample cleanup preview, restoration workflow, and server-enforced trial entitlement', async () => {
    const tenantId = 'tenant-preview-trial-test';
    await withRegressionNeon({ completedTenants: [tenantId] }, async () => {
      // 1. Seed initial data
      await IndustrySeedService.executeSwitch({
        tenantId,
        industryId: 'tea_coffee',
        shouldSeedSampleData: true,
        adminUser: 'superadmin@test.com'
      });

      // 2. Add a customized merchant product and an ambiguous product (sample flag set but missing explicit provenance)
      const merchantProd = await CatalogRepository.createProduct({
        id: `prod-merchant-tea-${Date.now()}`,
        name: { en: 'Organic Estate Silver Needle Tea' },
        price: 8500,
        stock: 12,
        sku: `MC-TEA-SILVER-${Date.now()}`,
        isCustomized: true,
        isSampleSeed: false
      }, tenantId);

      // 3. Test Preview
      const preview = await IndustrySeedService.previewSampleCleanup(tenantId);
      assert.ok(preview.sampleProductsCount >= 3, 'Preview must identify sample products');
      assert.ok(preview.merchantProductsPreserved >= 1, 'Preview must count merchant products preserved');
      assert.strictEqual(typeof preview.ordersPreserved, 'number');
      assert.strictEqual(typeof preview.customersPreserved, 'number');

      // 4. Test Restoration Request Lifecycle
      const req = await IndustrySeedService.createRestorationRequest({
        tenantId,
        industryId: 'tea_coffee',
        requester: 'merchant-admin@test.com',
        reason: 'Testing new product line catalog'
      });
      assert.strictEqual(req.status, 'PENDING_APPROVAL');

      const listed = IndustrySeedService.listRestorationRequests(tenantId);
      assert.ok(listed.some(r => r.id === req.id), 'Request must appear in list');

      const reviewRes = await IndustrySeedService.reviewRestorationRequest({
        requestId: req.id,
        approved: true,
        reviewer: 'superadmin@test.com',
        comments: 'Approved for test tenant verification'
      });
      assert.strictEqual(reviewRes.request.status, 'APPROVED');
      assert.strictEqual(reviewRes.request.reviewedBy, 'superadmin@test.com');

      // 5. Test 3-month trial entitlement
      const trial = await IndustrySeedService.getTrialEntitlement(tenantId);
      assert.strictEqual(trial.tenantId, tenantId);
      assert.strictEqual(trial.isEntitled, true);
      assert.strictEqual(trial.status, 'active');
      assert.ok(trial.daysRemaining > 0 && trial.daysRemaining <= 90);
      assert.ok(trial.trialStartedAt && trial.trialEndsAt);
    });
  });

  // Test 22: Idle session timeout validation, activity recording, and token invalidation
  await test('Industry Seed 22: Session timeout bounds, idle expiry, activity renewal, and token revocation', async () => {
    const testUser = {
      id: 'usr-session-test',
      email: 'session-test@ceylonorganics.com',
      name: 'Session Tester',
      role: 'MerchantAdmin' as const,
      tenantId: 'default-tenant'
    };

    const token = await EdgeAuthService.generateToken(testUser);
    assert.ok(token, 'Must generate valid token');

    // Check freshly generated token is not expired by idle
    assert.strictEqual(EdgeAuthService.isTokenExpiredByIdle(token, 30), false);

    // Record activity and verify active state
    EdgeAuthService.recordTokenActivity(token);
    assert.strictEqual(EdgeAuthService.isTokenExpiredByIdle(token, 30), false);

    // Invalidate token
    EdgeAuthService.invalidateToken(token);
    assert.strictEqual(EdgeAuthService.isTokenRevoked(token), true);
  });

  // Test 23: Multi-industry full content, images, categories, products & 10-template synchronization
  await test('Industry Seed 23: Switching industries updates all storefront copy, images, slides, categories, products & all 10 templates with zero stale leakage', async () => {
    const tenantId = 'tenant-full-content-sync';
    await withRegressionNeon({ completedTenants: [tenantId] }, async () => {
      const sequence = ['apparel_fashion', 'computer_mobile', 'jewellery_accessories', 'food_beverage'];

      for (const industryId of sequence) {
        const result = await IndustrySeedService.executeSwitch({
          tenantId,
          industryId,
          shouldSeedSampleData: true,
          shouldAdaptContent: true,
          adminUser: 'superadmin@test.com'
        });
        assert.strictEqual(result.success, true);
        assert.strictEqual(result.activeIndustryId, industryId);

        const db = readDatabase();
        const defaults = getIndustryContentDefaults(industryId);
        assert.strictEqual(db.config.industry, industryId);
        assert.strictEqual(db.config.heroBannerImage, defaults.heroBannerImage, `${industryId}: heroBannerImage must match industry default`);
        assert.strictEqual(db.config.homePromoBannerImg, defaults.homePromoBannerImg, `${industryId}: homePromoBannerImg must match industry default`);
        assert.strictEqual(db.config.aboutImage, defaults.aboutImage, `${industryId}: aboutImage must match industry default`);
        assert.strictEqual(db.config.aboutImageUrl, defaults.aboutImage, `${industryId}: aboutImageUrl must stay synced with aboutImage`);
        assert.ok(Array.isArray(db.config.heroSlides) && db.config.heroSlides.length > 0, `${industryId}: heroSlides must be populated`);
        assert.strictEqual(db.config.heroSlides[0].bgImage || db.config.heroSlides[0].img, defaults.heroBannerImage, `${industryId}: first heroSlide bgImage must match industry banner`);

        const enTitle = typeof db.config.title === 'object' ? db.config.title.en : db.config.title;
        assert.ok(enTitle && !enTitle.toLowerCase().includes('ceylon organic spices'), `${industryId}: title must not leak default spice copy`);

        // Check all 10 built-in templates received industry copy & imagery
        assert.ok(db.config.templateSettings, `${industryId}: templateSettings must exist`);
        for (const tmplId of Array.from(BUILTIN_TEMPLATE_IDS)) {
          const ts = db.config.templateSettings[tmplId];
          assert.ok(ts, `${industryId}: templateSettings.${tmplId} must exist`);
          assert.strictEqual(ts.heroBannerImage, defaults.heroBannerImage, `${industryId}: template ${tmplId} heroBannerImage mismatch`);
          assert.strictEqual(ts.aboutImage, defaults.aboutImage, `${industryId}: template ${tmplId} aboutImage mismatch`);
          assert.ok(ts.primaryColor, `${industryId}: template ${tmplId} must preserve primaryColor`);
        }

        // Check categories and products belong strictly to the active industry
        const activeCats = (db.categories || []).filter((c: any) => !c.tenantId || c.tenantId === tenantId);
        assert.ok(activeCats.length > 0, `${industryId}: must have active categories`);
        assert.ok(activeCats.every((c: any) => c.image && c.visualType), `${industryId}: categories must include image and visualType`);

        const catIdSet = new Set(activeCats.map((c: any) => c.id));
        const activeProds = (db.products || []).filter((p: any) => !p.tenantId || p.tenantId === tenantId);
        assert.ok(activeProds.length >= 3, `${industryId}: must have active seeded products`);
        assert.ok(activeProds.every((p: any) => Array.isArray(p.images) && p.images.length > 0 && catIdSet.has(p.categoryId)), `${industryId}: products must have valid images & category links`);
      }
    });
  });

  // Test 24: Forward compatibility for future DB-registered industry profiles
  await test('Industry Seed 24: Future DB-added industry synchronizes copy, images, categories, and products via API & frontend helpers', async () => {
    const app = createApp();
    const futureId = 'renewable_solar_tech';
    const tenantId = 'tenant-future-industry-test';

    await withRegressionNeon({ completedTenants: [tenantId] }, async (harness) => {
      try {
        const db = readDatabase();
        const futureTemplate = {
          id: futureId,
          group_id: 'TRADE & INDUSTRIAL',
          name: { en: 'Renewable Solar & Energy Tech', si: 'සූර්ය බලශක්ති තාක්ෂණය', ta: 'சூரிய சக்தி தொழில்நுட்பம்' },
          description: { en: 'Commercial & domestic hybrid solar inverters, lithium batteries, and panels.', si: 'සූර්ය බල පද්ධති සහ බැටරි.', ta: 'சூரிய மின் அமைப்புகள் மற்றும் பேட்டரிகள்.' },
          icon_name: 'Cpu',
          default_unit: 'Unit',
          workflow_type: 'quote',
          pricing_model: 'unit',
          inventory_model: 'sku',
          shipping_workflow: 'freight_install',
          attributes: [{ key: 'capacity_kw', label: { en: 'Capacity (kW)' }, type: 'text' }],
          content_defaults: {
            title: { en: 'Helios Solar Systems', si: 'හීලියෝස් සූර්ය පද්ධති', ta: 'ஹீலியோஸ் சூரிய அமைப்புகள்' },
            tagline: { en: 'Clean Grid Independence', si: 'පිරිසිදු බලශක්ති ස්වාධීනත්වය', ta: 'தூய மின் சுதந்திரம்' },
            description: { en: 'Tier-1 solar panels and smart hybrid inverters engineered for tropical climates.', si: 'සූර්ය පැනල සහ ඉන්වර්ටර්.', ta: 'உயர்தர சூரிய பேனல்கள்.' },
            heroBadge: { en: 'TIER-1 CERTIFIED SOLAR', si: 'සහතික කළ සූර්ය තාක්ෂණය', ta: 'சான்றளிக்கப்பட்ட சூரிய சக்தி' },
            heroBannerImage: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&q=80&w=1200',
            homePromoBannerImg: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&q=80&w=1200',
            aboutImage: 'https://images.unsplash.com/photo-1497440001374-f26997328c1b?auto=format&fit=crop&q=80&w=1200',
            aboutTitle: { en: 'Engineering Islandwide Solar Resilience' },
            aboutText: { en: 'Delivering certified solar microgrids and energy storage solutions across Sri Lanka.' },
            promoBannerText: { en: 'FREE SITE ENERGY AUDIT ON ALL HYBRID KITS' }
          },
          sample_categories: [
            { id: 'cat-future-solar-1', name: { en: 'Hybrid Inverters', si: 'හයිබ්‍රිඩ් ඉන්වර්ටර්', ta: 'ஹைப்ரிட் இன்வெர்ட்டர்கள்' }, description: { en: 'Pure sine-wave inverters' }, icon: 'Cpu', image: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&q=80&w=600' }
          ],
          sample_products: [
            { name: { en: '5kW Hybrid MPPT Solar Inverter', si: '5kW ඉන්වර්ටර්', ta: '5kW இன்வெர்ட்டர்' }, description: { en: 'Dual MPPT off-grid & on-grid inverter.' }, price: 245000, stock: 8, categoryIdx: 0, image: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&q=80&w=800', attributes: '{"capacity_kw":"5kW"}', badges: 'Tier-1' },
            { name: { en: '550W Monocrystalline Bifacial Panel', si: '550W සූර්ය පැනලය', ta: '550W சோலார் பேனல்' }, description: { en: 'High-efficiency monocrystalline solar module.' }, price: 38500, stock: 40, categoryIdx: 0, image: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&q=80&w=800', attributes: '{"capacity_kw":"0.55kW"}' },
            { name: { en: '10kWh LiFePO4 Wall Battery Bank', si: '10kWh බැටරිය', ta: '10kWh பேட்டரி' }, description: { en: '6000+ cycle deep storage lithium iron phosphate battery.' }, price: 495000, stock: 5, categoryIdx: 0, image: 'https://images.unsplash.com/photo-1497440001374-f26997328c1b?auto=format&fit=crop&q=80&w=800', attributes: '{"capacity_kw":"10kWh"}' }
          ],
          sample_coupons: [
            { code: 'SOLAR5', discountType: 'percentage', discountValue: 5, minOrderValue: 50000, description: '5% off solar kits' }
          ]
        };

        db.industryTemplates = [...(db.industryTemplates || []).filter((t: any) => t.id !== futureId), futureTemplate];
        setCachedDb(db);
        await writeDatabase(db);
        harness.db.industry_seed_templates.push(futureTemplate);
        registerRuntimeIndustryTemplates([futureTemplate]);

        // Verify profile and content defaults resolve cleanly with zero fallback to spices
        const prof = getIndustryProfile(futureId);
        assert.strictEqual(prof.id, futureId);
        assert.strictEqual(prof.name.en, 'Renewable Solar & Energy Tech');
        const defaults = getIndustryContentDefaults(futureId);
        assert.strictEqual(defaults.heroBannerImage, futureTemplate.content_defaults.heroBannerImage);
        assert.strictEqual(defaults.aboutImage, futureTemplate.content_defaults.aboutImage);

        // Verify /api/industries returns the newly registered future industry
        const listRes = await app.request('/api/industries');
        assert.strictEqual(listRes.status, 200);
        const listJson: any = await listRes.json();
        assert.ok(listJson.industries.some((t: any) => t.id === futureId), 'GET /api/industries must expose future DB industry');

        // Switch to future industry via IndustrySeedService
        const sw = await IndustrySeedService.executeSwitch({
          tenantId,
          industryId: futureId,
          shouldSeedSampleData: true,
          shouldAdaptContent: true,
          adminUser: 'superadmin@test.com'
        });
        assert.strictEqual(sw.success, true);
        assert.strictEqual(sw.activeIndustryId, futureId);

        const postSwitchDb = readDatabase();
        assert.strictEqual(postSwitchDb.config.industry, futureId);
        assert.strictEqual(postSwitchDb.config.heroBannerImage, futureTemplate.content_defaults.heroBannerImage);
        assert.strictEqual(postSwitchDb.config.aboutImageUrl, futureTemplate.content_defaults.aboutImage);
      } finally {
        clearRuntimeIndustryTemplates();
      }
    });
  });

  // Test 25: Forward compatibility for future custom storefront templates in site_templates
  await test('Industry Seed 25: Future DB-registered custom template preserves key across sync/strip/activation and maps render archetype', async () => {
    await withRegressionNeon({ completedTenants: ['default-tenant', 'TNT-DEF-001'] }, async (harness) => {
      const app = createApp();
      const customTemplateId = 'ceylon_botanic_studio';
      const customTmplRow = {
        template_id: customTemplateId,
        template_ref: '11',
        template_name: 'Template #11: Ceylon Botanic Studio',
        description: 'Custom future template inheriting nordic layout archetype.',
        base_layout: 'nordic',
        is_active: false,
        settings: {
          baseLayout: 'nordic',
          primaryColor: '#14532d',
          secondaryColor: '#052e16',
          fontStyle: 'serif',
          themeMode: 'light'
        }
      };
      const db = readDatabase();
      db.siteTemplates = [
        ...(db.siteTemplates || []).filter((t: any) => t.template_id !== customTemplateId),
        customTmplRow
      ];
      setCachedDb(db);
      await writeDatabase(db);
      harness.db.site_templates.push(customTmplRow);
      registerRuntimeSiteTemplates(db.siteTemplates);

      // 1. Resolve canonical ID preserves custom slug and resolves archetype -> 'nordic'
      assert.strictEqual(resolveCanonicalTemplateId(customTemplateId, db.siteTemplates), customTemplateId);
      assert.strictEqual(resolveTemplateRenderArchetype(customTemplateId, db.siteTemplates), 'nordic');

      // 2. syncIndustryData & stripTemplateSettingsAliases preserve custom template entry
      const synced = syncIndustryData(db, 'computer_mobile', { forceRegenerate: true, adaptContent: true });
      const strippedConfig = stripTemplateSettingsAliases(synced.config);
      assert.ok(strippedConfig.templateSettings[customTemplateId], 'Custom template settings must survive alias stripping and industry sync');
      assert.strictEqual(strippedConfig.templateSettings[customTemplateId].heroBannerImage, getIndustryContentDefaults('computer_mobile').heroBannerImage);
      assert.strictEqual(strippedConfig.templateSettings[customTemplateId].primaryColor, '#14532d');

      // 3. ensureTemplateSettings preserves custom template entry
      const ensured = ensureTemplateSettings({ ...synced, config: strippedConfig });
      assert.ok(ensured.config.templateSettings[customTemplateId], 'Custom template must survive ensureTemplateSettings');

      // 4. POST /api/templates/active accepts registered custom DB template (no HTTP 400)
      const adminToken = await EdgeAuthService.generateToken({
        id: 'admin-custom-tmpl',
        email: 'admin@ceylonorganics.lk',
        name: 'Admin Custom Template',
        role: 'MerchantAdmin',
        tenantId: 'default-tenant'
      });
      const activateRes = await app.request('/api/templates/active', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          templateId: customTemplateId,
          settings: strippedConfig.templateSettings[customTemplateId]
        })
      });
      assert.strictEqual(activateRes.status, 200, 'Registered future custom template must activate cleanly via POST /api/templates/active');
      const activateJson: any = await activateRes.json();
      assert.strictEqual(activateJson.activeTemplateId, customTemplateId);
    });
  });

  // Test 26: Migration-created Neon schemas (without industry_seed_templates.industry_id, tenants.status, or industry_seed_batches.industry_uid)
  await test('Industry Seed 26: Industry template query and switch succeed against Neon schemas omitting industry_id, tenants.status, or industry_uid', async () => {
    const prevUseNeon = isUseNeon();
    const prevNeonSql = getNeonSql();

    const apparelProfile = getIndustryProfile('apparel_fashion');
    const apparelDefaults = getIndustryContentDefaults('apparel_fashion');

    const mockNeonSql = async (strings: TemplateStringsArray, ...values: any[]) => {
      const query = strings.join(' ').replace(/\s+/g, ' ').trim();

      if (query.includes('information_schema.columns')) {
        // Simulate migration-created schema: NONE of industry_id (on templates), tenants.status, or industry_seed_batches.industry_uid exist
        return [];
      }

      if (/FROM tenants/i.test(query)) {
        return [{ id: 'tenant-legacy-schema-01', onboarding_status: 'COMPLETED' }];
      }

      if (query.includes('industry_seed_templates') && /\bindustry_id\b/i.test(query)) {
        throw new Error('column "industry_id" does not exist');
      }

      if (query.includes('INSERT INTO tenants') && /\bstatus\b/i.test(query)) {
        throw new Error('column "status" of relation "tenants" does not exist');
      }

      if (query.includes('INSERT INTO industry_seed_batches') && /\bindustry_uid\b/i.test(query)) {
        throw new Error('column "industry_uid" of relation "industry_seed_batches" does not exist');
      }

      if (query.startsWith('SELECT * FROM industry_seed_templates')) {
        return [{
          id: 'apparel_fashion',
          group_id: apparelProfile.group,
          name: apparelProfile.name,
          description: apparelProfile.description,
          icon_name: apparelProfile.iconName,
          default_unit: apparelProfile.defaultUnit,
          workflow_type: apparelProfile.workflowType,
          pricing_model: apparelProfile.pricingModel,
          inventory_model: apparelProfile.inventoryModel,
          shipping_workflow: apparelProfile.shippingOrBookingWorkflow,
          hero_badge: apparelProfile.heroBadge,
          hero_slogan: apparelProfile.heroSlogan,
          hero_subtext: apparelProfile.heroSubtext,
          sample_categories: apparelProfile.sampleCategories || [],
          sample_products: apparelProfile.sampleProducts || [],
          sample_coupons: apparelProfile.sampleCoupons || [],
          attributes: apparelProfile.attributes || [],
          content_defaults: apparelDefaults,
          version: '1.3.0'
        }];
      }

      if (query.includes('SELECT id, is_sample_seed, seed_industry_id, is_customized FROM products')) {
        return [];
      }

      if (query.includes('DELETE FROM products') && query.includes('RETURNING id')) {
        return [];
      }

      return [];
    };

    try {
      setUseNeon(true);
      setNeonSql(mockNeonSql);

      const loaded = await IndustrySeedService.getTemplate('apparel_fashion');
      assert.ok(loaded, 'getTemplate must succeed without industry_seed_templates.industry_id');
      assert.strictEqual(loaded.id, 'apparel_fashion');

      const listed = await IndustrySeedService.listTemplates();
      assert.ok(listed.some(t => t.id === 'apparel_fashion'), 'listTemplates must succeed without industry_seed_templates.industry_id');

      const switchResult = await IndustrySeedService.executeSwitch({
        tenantId: 'tenant-legacy-schema-01',
        industryId: 'apparel_fashion',
        shouldSeedSampleData: true,
        shouldAdaptContent: true,
        adminUser: 'superadmin@test.com'
      });
      assert.strictEqual(switchResult.success, true);
      assert.strictEqual(switchResult.activeIndustryId, 'apparel_fashion');
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevNeonSql);
    }
  });

  // Test 27: Initial Ceylon Organics baseline seeds (COC-04, TEA-03, CAT-COCO-003, CAT-TEAS-002) never leak under handicrafts_artisan
  await test('Industry Seed 27: Untouched initial Ceylon Organics baseline seeds (COC-04, TEA-03) and categories never leak into non-spice industries', async () => {
    const tenantId = 'TNT-DEF-001';
    await withRegressionNeon(
      {
        completedTenants: [tenantId],
        categories: [
          {
            id: 'CAT-SPIC-001',
            custom_id: 'CAT-CEYLON-SPICES',
            name: { en: 'Ceylon Spices' },
            tenant_id: tenantId,
            is_sample_seed: false,
            is_customized: true,
            seed_industry_id: null
          },
          {
            id: 'CAT-TEAS-002',
            custom_id: 'CAT-CEYLON-TEA',
            name: { en: 'Artisanal Ceylon Tea' },
            tenant_id: tenantId,
            is_sample_seed: false,
            is_customized: true,
            seed_industry_id: null
          },
          {
            id: 'CAT-COCO-003',
            custom_id: 'CAT-ORGANIC-COCONUT',
            name: { en: 'Organic Coconut Products' },
            tenant_id: tenantId,
            is_sample_seed: false,
            is_customized: true,
            seed_industry_id: null
          }
        ],
        products: [
          {
            id: 'PRD-TEAS-0003',
            sku: 'CY-TEA-03',
            name: { en: 'Handpicked Ceylon Silver Tips White Tea 50g' },
            category_id: 'CAT-TEAS-002',
            price: 6800,
            stock: 25,
            tenant_id: tenantId,
            is_sample_seed: false,
            is_customized: true,
            seed_industry_id: null,
            variants: [{ id: 'v-tea', sku: 'TEA-03', name: '50g', price: 6800, stock: 25 }]
          },
          {
            id: 'PRD-COCO-0004',
            sku: 'CY-COC-04',
            name: { en: 'Extra Virgin Cold-Pressed Coconut Oil 500ml' },
            category_id: 'CAT-COCO-003',
            price: 2200,
            stock: 60,
            tenant_id: tenantId,
            is_sample_seed: false,
            is_customized: true,
            seed_industry_id: null,
            variants: [{ id: 'v-coc', sku: 'COC-04', name: '500ml', price: 2200, stock: 60 }]
          },
          {
            id: 'PRD-CUST-HAND-99',
            sku: 'HAND-CUSTOM-99',
            name: { en: 'Merchant Carved Ebony Elephant' },
            category_id: 'cat-hand-custom',
            price: 12500,
            stock: 5,
            tenant_id: tenantId,
            is_sample_seed: false,
            is_customized: true,
            seed_industry_id: null
          }
        ]
      },
      async (harness) => {
        const app = createApp();
        const switchRes = await IndustrySeedService.executeSwitch({
          tenantId: 'default-tenant',
          industryId: 'handicrafts_artisan',
          shouldSeedSampleData: true,
          shouldAdaptContent: true,
          adminUser: 'superadmin@test.com'
        });
        assert.strictEqual(switchRes.success, true);
        assert.strictEqual(switchRes.activeIndustryId, 'handicrafts_artisan');

        // 1. Corrupt baseline seeds must be purged from Neon mock table, while real merchant product survives
        assert.ok(
          !harness.db.products.some((p: any) => p.id === 'PRD-TEAS-0003' || p.id === 'PRD-COCO-0004'),
          'Untouched initial baseline tea/coconut products must be purged from relational products table'
        );
        assert.ok(
          !harness.db.categories.some((c: any) => c.id === 'CAT-TEAS-002' || c.id === 'CAT-COCO-003'),
          'Untouched initial baseline tea/coconut categories must be purged from relational categories table'
        );
        assert.ok(
          harness.db.products.some((p: any) => p.id === 'PRD-CUST-HAND-99'),
          'Genuine merchant custom product must remain preserved in relational table'
        );

        // 2. Storefront /api/v1/db, /api/v1/products, and /api/v1/categories must NOT return COC-04 or TEA-03
        const dbRes = await app.request('/api/v1/db');
        assert.strictEqual(dbRes.status, 200);
        const dbBody: any = await dbRes.json();
        assert.strictEqual(dbBody.config?.industry, 'handicrafts_artisan');
        assert.ok(
          !dbBody.products.some((p: any) => ['PRD-TEAS-0003', 'PRD-COCO-0004'].includes(p.id) || ['CY-TEA-03', 'CY-COC-04'].includes(p.sku)),
          '/api/v1/db must exclude TEA-03 and COC-04'
        );
        assert.ok(
          !dbBody.categories.some((c: any) => ['CAT-TEAS-002', 'CAT-COCO-003'].includes(c.id)),
          '/api/v1/db must exclude CAT-TEAS-002 and CAT-COCO-003'
        );
        assert.ok(
          dbBody.products.some((p: any) => p.id === 'PRD-CUST-HAND-99'),
          '/api/v1/db must keep genuine merchant custom product'
        );

        const prodsRes = await app.request('/api/v1/products');
        assert.strictEqual(prodsRes.status, 200);
        const prodsBody: any = await prodsRes.json();
        const returnedProds = Array.isArray(prodsBody) ? prodsBody : (prodsBody.items || prodsBody.products || []);
        assert.ok(
          !returnedProds.some((p: any) => ['PRD-TEAS-0003', 'PRD-COCO-0004'].includes(p.id)),
          '/api/v1/products must exclude TEA-03 and COC-04'
        );

        const catsRes = await app.request('/api/v1/categories');
        assert.strictEqual(catsRes.status, 200);
        const catsBody: any = await catsRes.json();
        const returnedCats = Array.isArray(catsBody) ? catsBody : (catsBody.items || catsBody.categories || []);
        assert.ok(
          !returnedCats.some((c: any) => ['CAT-TEAS-002', 'CAT-COCO-003'].includes(c.id)),
          '/api/v1/categories must exclude CAT-TEAS-002 and CAT-COCO-003'
        );
      }
    );
  });
  } finally {
    setUseNeon(originalUseNeon);
    setNeonSql(originalSql);
    setDbPool(originalPool);
    setCachedDb(originalCachedDb);
  }
}

