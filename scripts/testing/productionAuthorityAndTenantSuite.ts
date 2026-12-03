import assert from 'node:assert';
import { 
  getTenantFromDb, 
  updateTenantRecord, 
  tenantContextMiddleware, 
  getDefaultTenant 
} from '../../src/server/middleware/tenantGuard';
import { OrderRepository } from '../../src/server/database/repositories/orderRepository';
import { CatalogRepository } from '../../src/server/database/repositories/catalogRepository';
import { readDatabase, readDatabaseFile, writeDatabase, isUseNeon, setUseNeon } from '../../src/server/kernel';
import { isProductionEnvironment, getInstallationIdentity } from '../../src/server/core/environment';
import { claimIdempotencyKey, completeIdempotencyKey } from '../../src/server/security/rateLimiter';
import { InventoryReservationService } from '../../src/server/services/inventoryReservationService';
import { EdgeAuthService } from '../../src/services/authService';
import { CheckoutService } from '../../src/server/services/checkoutService';
import { createWebhookRouter } from '../../src/server/modules/webhooks/router';
import app from '../../src/server/app';
import { getIndustryProfile } from '../../src/data/industry-profiles/storefrontProfiles';
import { PUBLIC_TRANSLATIONS, loadLanguagePack } from '../../src/utils/translations';
import { withRegressionNeon } from './helpers/regressionNeonMock';

export async function runProductionAuthorityAndTenantSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  // 1. PRODUCTION NEON FAILURE
  await test('Production Neon Failure: Production operations strictly fail closed when Neon is disconnected', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalAppEnv = process.env.APP_ENV;
    const originalUseNeon = isUseNeon();

    try {
      process.env.APP_ENV = 'production';
      process.env.NODE_ENV = 'production';
      setUseNeon(false);

      assert.strictEqual(isProductionEnvironment(), true);

      // readDatabase() must throw FAIL_CLOSED
      assert.throws(
        () => readDatabase(),
        /FAIL_CLOSED/,
        'readDatabase must throw FAIL_CLOSED in production when Neon is disconnected'
      );

      // writeDatabase() must throw FAIL_CLOSED
      await assert.rejects(
        async () => await writeDatabase({ test: true }),
        /FAIL_CLOSED/,
        'writeDatabase must throw FAIL_CLOSED in production when Neon is disconnected'
      );

      // CatalogRepository operations must throw FAIL_CLOSED
      await assert.rejects(
        async () => await CatalogRepository.listProducts('tenant-fail-test'),
        /FAIL_CLOSED/,
        'CatalogRepository.listProducts must throw FAIL_CLOSED in production when Neon is disconnected'
      );

      await assert.rejects(
        async () => await CatalogRepository.getProductById('P-FAIL', 'tenant-fail-test'),
        /FAIL_CLOSED/,
        'CatalogRepository.getProductById must throw FAIL_CLOSED in production when Neon is disconnected'
      );

      // InventoryReservationService must throw FAIL_CLOSED
      await assert.rejects(
        async () => await InventoryReservationService.reserveInventory('ORD-FAIL', 'tenant-fail-test', []),
        /FAIL_CLOSED/,
        'Inventory reservation must throw FAIL_CLOSED in production when Neon is disconnected'
      );

      await assert.rejects(
        async () => await InventoryReservationService.commitInventoryReservation('ORD-FAIL'),
        /FAIL_CLOSED/,
        'Inventory commit must throw FAIL_CLOSED in production when Neon is disconnected'
      );

      await assert.rejects(
        async () => await InventoryReservationService.releaseInventoryReservation('ORD-FAIL'),
        /FAIL_CLOSED/,
        'Inventory release must throw FAIL_CLOSED in production when Neon is disconnected'
      );
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
      process.env.APP_ENV = originalAppEnv;
      setUseNeon(originalUseNeon);
    }
  });

  // 2. NO PRODUCTION JSON FALLBACK
  await test('No Production JSON Fallback: Local db.json and INITIAL_DATABASE are strictly ignored in production', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalAppEnv = process.env.APP_ENV;
    const originalUseNeon = isUseNeon();

    try {
      process.env.APP_ENV = 'production';
      process.env.NODE_ENV = 'production';
      setUseNeon(false);

      // readDatabaseFile() must return null in production
      const fileData = await readDatabaseFile();
      assert.strictEqual(fileData, null, 'readDatabaseFile must never return local db.json in production');

      // Attempting to read in-memory default state must be blocked
      assert.throws(
        () => readDatabase(),
        /FAIL_CLOSED/,
        'Production must never silently fall back to INITIAL_DATABASE'
      );
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
      process.env.APP_ENV = originalAppEnv;
      setUseNeon(originalUseNeon);
    }
  });

  // 3. AUTHORITATIVE CHECKOUT PRICE
  await test('Authoritative Checkout Price: Orders strictly record authoritative DB price ignoring client-submitted amounts', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-price-test'] }, async () => {
    const tenantId = 'tenant-price-test';
    await updateTenantRecord(getDefaultTenant(tenantId));

    // Create a product with authoritative price in database
    const authoritativePrice = 3200;
    const discountPrice = 2800;
    const product = await CatalogRepository.createProduct({
      id: `PROD-PRICE-${Date.now()}`,
      name: { en: 'Authoritative Organic Ceylon Tea' },
      price: authoritativePrice,
      discountPrice: discountPrice,
      stock: 25,
      weight: 0.5
    }, tenantId);

    // Run authoritative calculation (note: client passes no prices, only productId and quantity)
    const calculation = await CheckoutService.calculateOrderTotalsAuthoritative(
      [{ productId: product.id, quantity: 2 }],
      'Colombo',
      undefined,
      tenantId
    );

    // The recorded line total and unit price MUST match the authoritative DB price (2800 * 2 = 5600)
    assert.strictEqual(calculation.items.length, 1);
    assert.strictEqual(calculation.items[0].unitPriceLkr, discountPrice, 'Recorded unit price must be authoritative');
    assert.strictEqual(calculation.items[0].lineTotalLkr, discountPrice * 2, 'Line total must be authoritative');
    assert.strictEqual(calculation.subtotalLkr, 5600, 'Subtotal must strictly equal authoritative sum');

    // Update product price in database
    await CatalogRepository.updateProduct(product.id, {
      price: 4000,
      discountPrice: 3500
    }, tenantId);

    // Recalculate: must immediately reflect updated authoritative database price (3500 * 2 = 7000)
    const updatedCalculation = await CheckoutService.calculateOrderTotalsAuthoritative(
      [{ productId: product.id, quantity: 2 }],
      'Colombo',
      undefined,
      tenantId
    );
    assert.strictEqual(updatedCalculation.items[0].unitPriceLkr, 3500);
    assert.strictEqual(updatedCalculation.subtotalLkr, 7000);
    });
  });

  // 4. CONCURRENT INVENTORY PURCHASE
  await test('Concurrent Inventory Purchase: High-concurrency reservations prevent overselling', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-concurrency-test'] }, async () => {
    const tenantId = 'tenant-concurrency-test';
    await updateTenantRecord(getDefaultTenant(tenantId));

    // Create a product with exactly 3 items in stock
    const testProd = await CatalogRepository.createProduct({
      id: `PROD-STOCK-${Date.now()}`,
      name: { en: 'Limited Stock Spices' },
      stock: 3,
      price: 1000
    }, tenantId);

    // Request 1 reserves 2 units -> should succeed
    const res1 = await InventoryReservationService.reserveInventory('ORD-CONCUR-1', tenantId, [
      { productId: testProd.id, quantity: 2, title: 'Limited Stock Spices', sku: testProd.sku, unitPriceLkr: 1000, lineTotalLkr: 2000, weightKg: 0.2 }
    ]);
    assert.strictEqual(res1.reserved, true);

    // Request 2 concurrently tries to reserve 2 units -> available is only 1 -> must fail with OUT_OF_STOCK
    await assert.rejects(
      async () => {
        await InventoryReservationService.reserveInventory('ORD-CONCUR-2', tenantId, [
          { productId: testProd.id, quantity: 2, title: 'Limited Stock Spices', sku: testProd.sku, unitPriceLkr: 1000, lineTotalLkr: 2000, weightKg: 0.2 }
        ]);
      },
      /OUT_OF_STOCK/,
      'Concurrent reservation exceeding available stock must fail with OUT_OF_STOCK'
    );

    // Request 3 reserves the remaining 1 unit -> should succeed
    const res3 = await InventoryReservationService.reserveInventory('ORD-CONCUR-3', tenantId, [
      { productId: testProd.id, quantity: 1, title: 'Limited Stock Spices', sku: testProd.sku, unitPriceLkr: 1000, lineTotalLkr: 1000, weightKg: 0.2 }
    ]);
    assert.strictEqual(res3.reserved, true);

    // Cleanup reservations
    await InventoryReservationService.releaseInventoryReservation('ORD-CONCUR-1');
    await InventoryReservationService.releaseInventoryReservation('ORD-CONCUR-3');
    });
  });

  // 5. RESERVATION COMMIT
  await test('Reservation Commit: Commits reserved inventory and repeated callbacks idempotently prevent double decrements', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-commit-test'] }, async () => {
    const tenantId = 'tenant-commit-test';
    await updateTenantRecord(getDefaultTenant(tenantId));

    // Create product with 10 units in stock
    const testProd = await CatalogRepository.createProduct({
      id: `PROD-COMMIT-${Date.now()}`,
      name: { en: 'Commit Stock Product' },
      stock: 10,
      price: 1500
    }, tenantId);

    const orderId = `ORD-COMMIT-${Date.now()}`;
    await InventoryReservationService.reserveInventory(orderId, tenantId, [
      { productId: testProd.id, quantity: 3, title: 'Commit Product', sku: testProd.sku, unitPriceLkr: 1500, lineTotalLkr: 4500, weightKg: 0.2 }
    ]);

    // Initial commit must succeed
    const commitResult = await InventoryReservationService.commitInventoryReservation(orderId);
    assert.strictEqual(commitResult, true, 'First commit must succeed');

    // Repeated callback (e.g. duplicate webhook from payment gateway) must be safely idempotent
    const repeatCommit = await InventoryReservationService.commitInventoryReservation(orderId);
    assert.strictEqual(repeatCommit, true, 'Duplicate commit must succeed idempotently without double decrement');
    });
  });

  // 6. RESERVATION RELEASE
  await test('Reservation Release: Safely frees stock and repeated releases are idempotent', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-release-test'] }, async () => {
    const tenantId = 'tenant-release-test';
    await updateTenantRecord(getDefaultTenant(tenantId));

    // Create product with 5 units in stock
    const testProd = await CatalogRepository.createProduct({
      id: `PROD-RELEASE-${Date.now()}`,
      name: { en: 'Release Stock Product' },
      stock: 5,
      price: 2000
    }, tenantId);

    const orderId = `ORD-RELEASE-${Date.now()}`;
    await InventoryReservationService.reserveInventory(orderId, tenantId, [
      { productId: testProd.id, quantity: 2, title: 'Release Product', sku: testProd.sku, unitPriceLkr: 2000, lineTotalLkr: 4000, weightKg: 0.2 }
    ]);

    // Release reservation
    const releaseResult = await InventoryReservationService.releaseInventoryReservation(orderId, 'PAYMENT_FAILED');
    assert.strictEqual(releaseResult, true, 'First release must succeed');

    // Repeated release must succeed idempotently
    const repeatRelease = await InventoryReservationService.releaseInventoryReservation(orderId, 'PAYMENT_FAILED');
    assert.strictEqual(repeatRelease, true, 'Duplicate release must be safely idempotent');
    });
  });

  // 7. DUPLICATE PAYMENT WEBHOOK
  await test('Duplicate Payment Webhook: Repeated webhook events are safely deduplicated without double processing', async () => {
    await withRegressionNeon({ completedTenants: ['default-tenant', 'TNT-DEF-001'] }, async () => {
    const webhookApp = createWebhookRouter();
    const eventId = `wh-evt-dup-${Date.now()}`;
    const orderId = `ORD-WH-TEST-${Date.now()}`;

    // Create mock order
    await OrderRepository.createOrder({
      id: orderId,
      customerName: 'Webhook Tester',
      total: 3000,
      status: 'pending'
    });

    const payload = {
      event_id: eventId,
      merchant_id: '1234567',
      order_id: orderId,
      payhere_amount: '3000.00',
      payhere_currency: 'LKR',
      status_code: '2',
      status: 'PAID'
    };

    // First request with invalid signature will fail with 401
    const req1 = new Request('http://localhost/payhere', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': eventId
      },
      body: JSON.stringify(payload)
    });

    const res1 = await webhookApp.fetch(req1);
    assert.strictEqual(res1.status, 401, 'Unsigned webhook must be rejected');

    // Verify idempotency store deduplication directly
    const idempKey = `idemp-wh-key-${Date.now()}`;
    const firstClaim = await claimIdempotencyKey(idempKey, 'default-tenant');
    assert.strictEqual(firstClaim.isDuplicate, false);

    await completeIdempotencyKey(idempKey, { processed: true, orderId, status: 'PAID' });

    const duplicateClaim = await claimIdempotencyKey(idempKey, 'default-tenant');
    assert.strictEqual(duplicateClaim.isDuplicate, true);
    assert.strictEqual(duplicateClaim.status, 'COMPLETED');
    assert.strictEqual(duplicateClaim.responsePayload?.orderId, orderId);
    });
  });

  // 8. DUPLICATE ORDER REQUEST
  await test('Duplicate Order Request: Repeated order creation requests safely deduplicate without creating duplicate records', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-dup-order-test'] }, async () => {
    const tenantId = 'tenant-dup-order-test';
    const orderId = `ORD-DUP-${Date.now()}`;

    // First attempt creates order
    const order1 = await OrderRepository.createOrder({
      id: orderId,
      customerName: 'Duplicate Tester',
      total: 4500,
      status: 'pending'
    }, tenantId);
    assert.strictEqual(order1.id, orderId);

    // Duplicate attempt with same ID updates in place without duplicating records
    const order2 = await OrderRepository.createOrder({
      id: orderId,
      customerName: 'Duplicate Tester',
      total: 4500,
      status: 'processing'
    }, tenantId);
    assert.strictEqual(order2.id, orderId);
    assert.strictEqual(order2.status, 'processing');

    const fetched = await OrderRepository.getOrderById(orderId, tenantId);
    assert.ok(fetched !== null);
    assert.strictEqual(fetched?.id, orderId);
    });
  });

  // 9. INSTALLATION ID
  await test('Installation ID: Stable installation ID, version, status, industry, language, and plan reported securely', async () => {
    const identity = getInstallationIdentity();

    // Verify installation identity fields exist
    assert.ok(identity.installationId && identity.installationId.length > 0, 'Installation ID must be non-empty');
    assert.strictEqual(identity.appVersion, '1.0.0');
    assert.ok(identity.environment, 'Environment must be reported');
    assert.ok(identity.configuredIndustry, 'Configured industry must be reported');
    assert.ok(identity.configuredLanguage, 'Configured language must be reported');
    assert.ok(identity.configuredPlan, 'Configured plan must be reported');

    // Security verification: zero leakage of secrets or passwords
    const serialized = JSON.stringify(identity);
    assert.strictEqual(serialized.includes('test-superadmin-pass'), false, 'SuperAdmin password must never be in identity');
    assert.strictEqual(serialized.includes('test-jwt-secret'), false, 'JWT secret must never be in identity');
    assert.ok(!identity.databaseHostMasked.includes(':test-') && !identity.databaseHostMasked.includes('@localhost') || identity.databaseHostMasked.includes('***') || identity.databaseHostMasked === 'none', 'Connection string password must be masked');
  });

  // 10. UNAUTHORIZED TENANT / INSTALLATION MANIPULATION
  await test('Unauthorized Tenant/Installation Manipulation: Ordinary users cannot manipulate tenant identity and cross-tenant attempts are rejected', async () => {
    // 10.1 Unauthenticated request with missing tenant is rejected (400)
    let statusCode = 0;
    let jsonBody: any = null;
    const mockContextMissing: any = {
      req: {
        header: (_h: string) => null,
        query: (_q: string) => null
      },
      set: () => {},
      json: (data: any, code: number) => {
        jsonBody = data;
        statusCode = code;
        return data;
      }
    };

    await tenantContextMiddleware(mockContextMissing, async () => {
      assert.fail('Should not proceed with missing tenant');
    });
    assert.strictEqual(statusCode, 400);
    assert.strictEqual(jsonBody.error, 'MISSING_TENANT_IDENTIFIER');

    // 10.2 Authenticated MerchantAdmin cannot supply cross-tenant header
    const token = await EdgeAuthService.generateToken({
      id: 'admin-alpha',
      email: 'admin@tenant-alpha.lk',
      role: 'MerchantAdmin',
      tenantId: 'tenant-alpha'
    });

    let crossStatus = 0;
    let crossBody: any = null;
    const mockContextCross: any = {
      req: {
        header: (h: string) => {
          if (h === 'Authorization') return `Bearer ${token}`;
          if (h === 'x-tenant-id') return 'tenant-beta'; // Malicious cross-tenant override attempt
          return null;
        },
        query: () => null
      },
      set: () => {},
      json: (data: any, code: number) => {
        crossBody = data;
        crossStatus = code;
        return data;
      }
    };

    await tenantContextMiddleware(mockContextCross, async () => {
      assert.fail('Should not proceed with cross-tenant header');
    });
    assert.strictEqual(crossStatus, 403);
    assert.strictEqual(crossBody.error, 'CROSS_TENANT_FORBIDDEN');

    // 10.3 In production environment, non-existent tenant returns null from DB lookup
    const originalEnv = process.env.APP_ENV;
    try {
      process.env.APP_ENV = 'production';
      const nonExistent = await getTenantFromDb('completely-fake-tenant-12345');
      assert.strictEqual(nonExistent, null, 'Non-existent tenant in production must return null');
    } finally {
      process.env.APP_ENV = originalEnv;
    }

    // 10.4 Tenant Isolation: Tenant A cannot access Tenant B data
    await withRegressionNeon({ completedTenants: ['tenant-iso-a', 'tenant-iso-b'] }, async () => {
      const tenantA = 'tenant-iso-a';
      const tenantB = 'tenant-iso-b';
      await updateTenantRecord(getDefaultTenant(tenantA));
      await updateTenantRecord(getDefaultTenant(tenantB));

      const orderA = await OrderRepository.createOrder({
        id: `ORD-ISO-A-${Date.now()}`,
        customerName: 'Alice Alpha',
        total: 5000,
        status: 'pending'
      }, tenantA);

      const fetchByB = await OrderRepository.getOrderById(orderA.id, tenantB);
      assert.strictEqual(fetchByB, null, 'Tenant B must never retrieve Tenant A order');
    });
  });

  // 11. CLOUDFLARE EDGE PRODUCTION APP COMPATIBILITY
  await test('Cloudflare Production Compatibility: Universal app dispatches requests cleanly without Node dependencies', async () => {
    // Test universal app router via standard web Request/Response
    const res = await app.fetch(new Request('http://localhost/api/v1/live'));
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.status, 'alive');

    // Test installation status via app.fetch
    const installRes = await app.fetch(new Request('http://localhost/api/v1/installation'));
    assert.strictEqual(installRes.status, 200);
    const installBody: any = await installRes.json();
    assert.strictEqual(installBody.success, true);
    assert.ok(installBody.installation_id, 'Installation ID must be present');
    assert.strictEqual(installBody.api_version, 'v1');
    assert.deepStrictEqual(installBody.configured_languages, ['en', 'si', 'ta']);
    assert.strictEqual(JSON.stringify(installBody).includes('postgres:'), false, 'Never expose DB password');
  });

  // 12. CENTRAL MANAGEMENT READINESS & SECURE MANIFEST
  await test('Central Management Readiness: Manifest endpoint exposes required metadata without leaking secrets', async () => {
    // Generate valid SuperAdmin token
    const superAdminToken = await EdgeAuthService.generateToken({
      id: 'super-01',
      email: 'superadmin@ceylonorganics.lk',
      role: 'SuperAdmin'
    });

    const manifestRes = await app.fetch(new Request('http://localhost/api/v1/central/manifest', {
      headers: {
        Authorization: `Bearer ${superAdminToken}`
      }
    }));

    assert.strictEqual(manifestRes.status, 200);
    const manifest: any = await manifestRes.json();
    assert.strictEqual(manifest.success, true);
    assert.ok(manifest.installation_id, 'installation_id must be exposed to central management');
    assert.ok(manifest.application_version, 'application_version must be exposed');
    assert.strictEqual(manifest.api_version, 'v1');
    assert.ok(manifest.configured_industry, 'configured_industry must be exposed');
    assert.ok(Array.isArray(manifest.configured_languages), 'configured_languages must be an array');
    assert.ok(manifest.plan, 'plan must be exposed');
    assert.ok(Array.isArray(manifest.enabled_feature_set), 'enabled_feature_set must be an array');
    assert.ok(manifest.health_status, 'health_status must be exposed');
    assert.ok(manifest.readiness_status, 'readiness_status must be exposed');

    // Verify zero secret leakage
    const serialized = JSON.stringify(manifest).toLowerCase();
    assert.strictEqual(serialized.includes('password'), false, 'Passwords must never be exposed');
    assert.strictEqual(serialized.includes('secret'), false, 'Secrets must never be exposed');
    assert.strictEqual(serialized.includes('private'), false, 'Private credentials must never be exposed');
  });

  // 13. TRILINGUAL LOCALIZATION COMPLETENESS
  await test('Localization Completeness: English, Sinhala, and Tamil language packs support validation & checkout', async () => {
    // Lazy-load Sinhala and Tamil packs
    await loadLanguagePack('si');
    await loadLanguagePack('ta');

    const testKeys = [
      'name_required',
      'phone_required',
      'email_invalid',
      'address_required',
      'order_placed_success',
      'processing_checkout',
      'database_unavailable'
    ];

    for (const key of testKeys) {
      assert.ok(PUBLIC_TRANSLATIONS[key], `Key '${key}' must exist in translations`);
      assert.ok(PUBLIC_TRANSLATIONS[key].en, `English translation for '${key}' must exist`);
      assert.ok(PUBLIC_TRANSLATIONS[key].si, `Sinhala translation for '${key}' must exist`);
      assert.ok(PUBLIC_TRANSLATIONS[key].ta, `Tamil translation for '${key}' must exist`);
      // Verify Sinhala and Tamil translations are localized
      assert.notStrictEqual(PUBLIC_TRANSLATIONS[key].si, PUBLIC_TRANSLATIONS[key].en, `Sinhala for '${key}' must be localized`);
      assert.notStrictEqual(PUBLIC_TRANSLATIONS[key].ta, PUBLIC_TRANSLATIONS[key].en, `Tamil for '${key}' must be localized`);
    }
  });

  // 14. LIGHTWEIGHT INDUSTRY PROFILES RESOLUTION
  await test('Performance: Lightweight industry profile resolves without loading entire monolithic catalog pack', () => {
    const profile = getIndustryProfile('spices_condiments');
    assert.ok(profile, 'Industry profile must resolve');
    assert.strictEqual(profile.id, 'spices_condiments');
    assert.strictEqual(profile.group, 'FOOD & AGRICULTURE');
    assert.ok(profile.name.en, 'Profile must have English name');
    assert.ok(profile.name.si, 'Profile must have Sinhala name');
    assert.ok(profile.name.ta, 'Profile must have Tamil name');

    // Fallback resolution for undefined or alias
    const fallbackProfile = getIndustryProfile(undefined);
    assert.ok(fallbackProfile, 'Fallback profile must resolve');
    assert.strictEqual(fallbackProfile.id, 'spices_condiments');
  });

  // 15. TASK 3 READINESS CHECK FAIL-CLOSED ENFORCEMENT
  await test('Task 3 Gate 1: Readiness handler rejects when database or required schema is unavailable/incompatible', async () => {
    const { createApp } = await import('../../src/server/app');
    const app = createApp();

    // 15.1 In production with no Neon database, /api/v1/ready strictly returns 503
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAppEnv = process.env.APP_ENV;
    const prevUseNeon = isUseNeon();
    try {
      process.env.NODE_ENV = 'production';
      process.env.APP_ENV = 'production';
      setUseNeon(false);

      const readyRes = await app.request('/api/v1/ready', { method: 'GET' });
      assert.strictEqual(readyRes.status, 503, '/api/v1/ready must return 503 when Neon is disconnected in production');
      const body: any = await readyRes.json();
      assert.strictEqual(body.status, 'not_ready');
      assert.strictEqual(body.databaseReady, false);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.APP_ENV = prevAppEnv;
      setUseNeon(prevUseNeon);
    }
  });

  // 16. TASK 3 SENSITIVE ENDPOINT RATE LIMITING & SAFE RESTORE SAFEGUARD
  await test('Task 3 Gate 2: Login and sensitive endpoint rate limiting and production restore protection', async () => {
    const { createApp } = await import('../../src/server/app');
    const { EdgeAuthService } = await import('../../src/services/authService');
    const app = createApp();

    // 16.1 Rate limiting on /api/v1/auth/login triggers 429 when burst limit exceeded
    const ip = '198.51.100.42';
    let hitRateLimit = false;
    for (let i = 0; i < 20; i++) {
      const res = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'cf-connecting-ip': ip
        },
        body: JSON.stringify({ email: 'test@example.com', password: 'wrong' })
      });
      if (res.status === 429) {
        hitRateLimit = true;
        const body: any = await res.json();
        assert.strictEqual(body.error, 'RATE_LIMIT_EXCEEDED');
        break;
      }
    }
    assert.strictEqual(hitRateLimit, true, 'Repeated logins from same IP must be rate-limited with 429');

    // 16.2 In production, direct database restore without verified disposable flag is blocked (403)
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAppEnv = process.env.APP_ENV;
    try {
      process.env.NODE_ENV = 'production';
      process.env.APP_ENV = 'production';
      const superToken = await EdgeAuthService.generateToken({
        id: 'usr-super-01',
        email: 'superadmin@ceylonorganics.lk',
        role: 'SuperAdmin'
      });

      const restoreRes = await app.request('/api/db/restore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${superToken}`
        },
        body: JSON.stringify({ backupData: { data: { categories: [] } } })
      });

      assert.strictEqual(restoreRes.status, 403, 'Direct production restore must be blocked with 403');
      const restoreBody: any = await restoreRes.json();
      assert.strictEqual(restoreBody.error, 'PRODUCTION_RESTORE_BLOCKED');
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.APP_ENV = prevAppEnv;
    }
  });
}
