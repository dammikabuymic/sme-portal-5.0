import assert from 'node:assert';
import { 
  getTenantFromDb, 
  updateTenantRecord, 
  requireFeature, 
  tenantContextMiddleware, 
  TenantContext,
  getDefaultTenant
} from '../../src/server/middleware/tenantGuard';
import { COMMERCIAL_PLANS } from '../../src/server/core/environment';
import { ProductService } from '../../src/server/services/productService';
import { CheckoutService } from '../../src/server/services/checkoutService';
import { withRegressionNeon } from './helpers/regressionNeonMock';

export async function runTenantSuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  
  // 1. FREE TRIAL SKU LIMIT QUOTA ENFORCEMENT REJECTION
  await test('Phase 14 Tenant Free Trial SKU Limit Quota Enforcement Rejection', async () => {
    await withRegressionNeon({ completedTenants: ['test-sku-tenant'] }, async () => {
      const initialCount = ProductService.getProductCount('test-sku-tenant');
      const mockTenant: TenantContext = {
        ...getDefaultTenant('test-sku-tenant'),
        maxProducts: initialCount + 2
      };

      const quotaCheckBefore = ProductService.validateProductCreationQuota(mockTenant);
      assert.strictEqual(quotaCheckBefore.allowed, true);

      // Mock 2 products created
      const p1 = await ProductService.createProduct({ name: 'Prod 1', price: 100 }, mockTenant);
      const p2 = await ProductService.createProduct({ name: 'Prod 2', price: 200 }, mockTenant);

      // 3rd product should trigger quota error
      try {
        await ProductService.createProduct({ name: 'Prod 3 (Exceeds Quota)', price: 300 }, mockTenant);
        assert.fail('Should have thrown SKU_LIMIT_EXCEEDED');
      } catch (err: any) {
        assert.strictEqual(err.code, 'SKU_LIMIT_EXCEEDED');
        assert.strictEqual(err.status, 403);
      } finally {
        await ProductService.deleteProduct(p1.id, mockTenant.id).catch(() => {});
        await ProductService.deleteProduct(p2.id, mockTenant.id).catch(() => {});
      }
    });
  });

  // 2. FREE TRIAL PAYMENT METHOD WHITELISTING
  await test('Phase 14 Tenant Payment Method Whitelisting Guard', async () => {
    await withRegressionNeon({ completedTenants: ['test-free-tenant'] }, async () => {
      const freeTrialTenant = getDefaultTenant('test-free-tenant');
      assert.deepStrictEqual(freeTrialTenant.allowedPaymentMethods, ['cod', 'bank_transfer']);
      assert.strictEqual(freeTrialTenant.features.onlineIpga, false);

      // Attempting online checkout with payhere under free trial
      const checkoutResult = await CheckoutService.processCheckout({
        providerId: 'payhere',
        tenantId: freeTrialTenant.id,
        items: [{ productId: 'PROD-001', quantity: 1 }],
        customerName: 'Test Customer',
        customerEmail: 'test@sme.lk',
        destinationDistrict: 'Colombo',
        shippingAddress: 'Main St 123'
      }, 'http://localhost:3000');

      assert.strictEqual(checkoutResult.success, false);
      assert.ok(checkoutResult.error?.includes('FEATURE_LOCKED'));
    });
  });

  // 3. FREE TRIAL SINGLE COURIER RESTRICTION CHECK
  await test('Phase 14 Free Trial Single Courier Restriction Check', async () => {
    const freeTrialTenant = getDefaultTenant('test-courier-tenant');
    assert.strictEqual(freeTrialTenant.maxCouriers, 1);
    assert.deepStrictEqual(freeTrialTenant.allowedCouriers, ['koombiyo']);
  });

  // 4. LOCKED FEATURE-FLAG ACCESS REJECTION (whatsappCheckout)
  await test('Phase 14 Locked WhatsApp Checkout Feature Guard Rejection', async () => {
    const freeTrialTenant = getDefaultTenant('test-wa-tenant');
    assert.strictEqual(freeTrialTenant.features.whatsappCheckout, false);

    const reqGuard = requireFeature('whatsappCheckout');
    let statusCode = 0;
    let jsonOutput: any = {};

    const mockContext: any = {
      get: (key: string) => (key === 'tenant' ? freeTrialTenant : null),
      req: { header: () => 'test-wa-tenant' },
      json: (data: any, code: number) => {
        jsonOutput = data;
        statusCode = code;
        return data;
      }
    };

    await reqGuard(mockContext, async () => {});
    assert.strictEqual(statusCode, 403);
    assert.strictEqual(jsonOutput.error, 'FEATURE_LOCKED');
  });

  // 5. LOCKED FEATURE-FLAG ACCESS REJECTION (onlineIpga)
  await test('Phase 14 Locked Online IPG Feature Guard Rejection', async () => {
    const freeTrialTenant = getDefaultTenant('test-ipg-tenant');
    assert.strictEqual(freeTrialTenant.features.onlineIpga, false);

    const reqGuard = requireFeature('onlineIpga');
    let statusCode = 0;
    let jsonOutput: any = {};

    const mockContext: any = {
      get: (key: string) => (key === 'tenant' ? freeTrialTenant : null),
      req: { header: () => 'test-ipg-tenant' },
      json: (data: any, code: number) => {
        jsonOutput = data;
        statusCode = code;
        return data;
      }
    };

    await reqGuard(mockContext, async () => {});
    assert.strictEqual(statusCode, 403);
    assert.strictEqual(jsonOutput.error, 'FEATURE_LOCKED');
  });

  // 6. EXPIRED FREE TRIAL TENANT ACCESS REJECTION
  await test('Phase 14 Expired Free Trial Tenant Access Rejection', async () => {
    const expiredTenant: TenantContext = {
      ...getDefaultTenant('expired-tenant'),
      trialEndsAt: new Date(Date.now() - 24 * 60 * 60 * 1000) // Expired 1 day ago
    };

    await updateTenantRecord(expiredTenant);

    let statusCode = 0;
    let jsonOutput: any = {};

    const mockContext: any = {
      req: {
        header: (h: string) => (h === 'x-tenant-id' ? 'expired-tenant' : null),
        query: () => null
      },
      set: () => {},
      json: (data: any, code: number) => {
        jsonOutput = data;
        statusCode = code;
        return data;
      }
    };

    await tenantContextMiddleware(mockContext, async () => {});
    assert.strictEqual(statusCode, 402);
    assert.strictEqual(jsonOutput.error, 'TRIAL_EXPIRED');
  });

  // 7. SUPER ADMIN TENANT ENTITLEMENT OVERRIDE & UPGRADE
  await test('Phase 14 Super Admin Tenant Entitlement Upgrade Override', async () => {
    const tenant = getDefaultTenant('upgraded-tenant');
    assert.strictEqual(tenant.features.onlineIpga, false);

    // Upgrade tenant
    const upgradedTenant: TenantContext = {
      ...tenant,
      planType: 'pro',
      features: {
        ...tenant.features,
        onlineIpga: true,
        whatsappCheckout: true
      },
      allowedPaymentMethods: ['cod', 'bank_transfer', 'payhere', 'webxpay']
    };

    await updateTenantRecord(upgradedTenant);

    const retrieved = await getTenantFromDb('upgraded-tenant');
    assert.strictEqual(retrieved.planType, 'pro');
    assert.strictEqual(retrieved.features.onlineIpga, true);
    assert.strictEqual(retrieved.features.whatsappCheckout, true);
    assert.ok(retrieved.allowedPaymentMethods.includes('payhere'));
  });

  // 8. TENANT ISOLATION & CONTEXT BINDING INTEGRITY
  await test('Phase 14 Multi-Tenant Context Isolation & Feature Binding Integrity', async () => {
    const tenantA = getDefaultTenant('tenant-a');
    const tenantB: TenantContext = {
      ...getDefaultTenant('tenant-b'),
      features: {
        ...getDefaultTenant('tenant-b').features,
        serviceBooking: true
      }
    };

    await updateTenantRecord(tenantA);
    await updateTenantRecord(tenantB);

    const fetchA = await getTenantFromDb('tenant-a');
    const fetchB = await getTenantFromDb('tenant-b');

    assert.strictEqual(fetchA.features.serviceBooking, false);
    assert.strictEqual(fetchB.features.serviceBooking, true);
    assert.notStrictEqual(fetchA.id, fetchB.id);
  });

  // 9. PRODUCT INDEX OPERATOR PRECEDENCE & TENANT CATALOG RETRIEVAL REGRESSION TEST
  await test('Phase 15 Product Index Operator Precedence & Isolated Tenant Catalog Retrieval', async () => {
    const { queryProductsFast, rebuildCatalogIndexes } = await import('../../src/server/core/catalogIndexCache');
    
    const mockDb = {
      products: [
        { id: 'prod-t1-001', name: 'Tenant 1 Ceylon Tea', tenantId: 'tenant-alpha', stock: 10, categoryId: 'cat-tea' },
        { id: 'prod-t1-002', name: 'Tenant 1 Cinnamon', tenantId: 'tenant-alpha', stock: 5, categoryId: 'cat-spice' },
        { id: 'prod-t2-001', name: 'Tenant 2 Organic Coffee', tenantId: 'tenant-beta', stock: 20, categoryId: 'cat-coffee' },
        { id: 'prod-def-001', name: 'Default Tenant Pepper', tenantId: 'default-tenant', stock: 15, categoryId: 'cat-spice' }
      ],
      categories: [
        { id: 'cat-tea', name: 'Teas', tenantId: 'tenant-alpha' },
        { id: 'cat-spice', name: 'Spices', tenantId: 'tenant-alpha' },
        { id: 'cat-coffee', name: 'Coffee', tenantId: 'tenant-beta' }
      ]
    };

    rebuildCatalogIndexes(mockDb);

    // Query tenant-alpha products
    const alphaProducts = queryProductsFast(mockDb, 'tenant-alpha');
    assert.strictEqual(alphaProducts.length, 2, 'Tenant Alpha must only receive its own 2 products');
    assert.ok(alphaProducts.every(p => p.tenantId === 'tenant-alpha'), 'All products must belong to tenant-alpha');
    assert.ok(!alphaProducts.some(p => p.id === 'prod-t2-001'), 'Tenant Alpha must never see Tenant Beta products');
    assert.ok(!alphaProducts.some(p => p.id === 'prod-def-001'), 'Tenant Alpha must never receive default-tenant products');

    // Query tenant-beta products
    const betaProducts = queryProductsFast(mockDb, 'tenant-beta');
    assert.strictEqual(betaProducts.length, 1, 'Tenant Beta must only receive its own 1 product');
    assert.strictEqual(betaProducts[0].id, 'prod-t2-001');

    // Query with categoryId filter
    const alphaSpice = queryProductsFast(mockDb, 'tenant-alpha', { categoryId: 'cat-spice' });
    assert.strictEqual(alphaSpice.length, 1);
    assert.strictEqual(alphaSpice[0].id, 'prod-t1-002');
  });

  // 10. UNKNOWN FEATURE FLAGS DEFAULT TO DISABLED
  await test('Phase 15 Unknown Feature Flags Must Default to Disabled (Fail-Closed)', async () => {
    const { checkFeatureEnabled, DEFAULT_FEATURE_FLAGS } = await import('../../src/server/modules/registry/featureFlags');
    
    // Unknown commercial or custom feature flag
    const isUnknownEnabled = checkFeatureEnabled('unknown_unconfigured_commercial_engine', DEFAULT_FEATURE_FLAGS);
    assert.strictEqual(isUnknownEnabled, false, 'Unknown feature flags must default to false (fail-closed)');

    const isNonExistentAddon = checkFeatureEnabled('commercial_enterprise_addon_v2', []);
    assert.strictEqual(isNonExistentAddon, false, 'Unknown feature flag in empty list must default to false');
  });

  // 11. SERVER-SIDE TOKEN INVALIDATION & LOGOUT
  await test('Phase 15 Server-Side Token Invalidation & Revocation', async () => {
    const { EdgeAuthService } = await import('../../src/services/authService');
    
    const testUser = {
      id: 'usr-test-logout',
      email: 'logout-test@ceylonorganics.com',
      role: 'MerchantAdmin' as const,
      tenantId: 'tenant-test'
    };

    const token = await EdgeAuthService.generateToken(testUser);
    const verifiedBefore = await EdgeAuthService.verifyToken(token);
    assert.ok(verifiedBefore !== null, 'Token should be valid initially');
    assert.strictEqual(verifiedBefore?.email, testUser.email);

    // Invalidate token
    EdgeAuthService.invalidateToken(token);
    const verifiedAfter = await EdgeAuthService.verifyToken(token);
    assert.strictEqual(verifiedAfter, null, 'Revoked token must be rejected by server');
  });

  // 12. ALLOWED FREE FEATURES
  await test('Task 2 Gate 1: Allowed Free Tier Features (COD, Bank Transfer, Single Courier)', async () => {
    const { COMMERCIAL_PLANS } = await import('../../src/server/core/environment');
    const freePlan = COMMERCIAL_PLANS.free_trial;
    
    assert.strictEqual(freePlan.quotas.maxCouriers, 1);
    assert.strictEqual(freePlan.quotas.maxProducts, 50);
    assert.deepStrictEqual(freePlan.quotas.allowedCouriers, ['koombiyo']);
    assert.deepStrictEqual(freePlan.quotas.allowedPaymentMethods, ['cod', 'bank_transfer']);
    assert.strictEqual(freePlan.features.onlineIpga, false);
    assert.strictEqual(freePlan.features.whatsappCheckout, false);
    assert.strictEqual(freePlan.features.serviceBooking, false);

    const freeTenant = getDefaultTenant('free-merchant-01');
    assert.strictEqual(freeTenant.planType, 'free_trial');
    assert.ok(freeTenant.allowedPaymentMethods.includes('cod'));
    assert.ok(freeTenant.allowedPaymentMethods.includes('bank_transfer'));
    assert.ok(freeTenant.allowedCouriers.includes('koombiyo'));
  });

  // 13. DENIED PREMIUM FEATURES ON FREE INSTALLATION
  await test('Task 2 Gate 2: Denied Premium Features on Free Installation (Direct API Protection)', async () => {
    await withRegressionNeon({ completedTenants: ['free-merchant-deny'] }, async () => {
    const { createApp } = await import('../../src/server/app');
    const app = createApp();

    const freeTenant = getDefaultTenant('free-merchant-deny');
    await updateTenantRecord(freeTenant);

    // 13.1 Calling payments/create with payhere directly on free tenant is rejected
    const payRes = await app.request('/api/v1/payments/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'free-merchant-deny'
      },
      body: JSON.stringify({
        providerId: 'payhere',
        orderId: 'ORD-FREE-TEST-01',
        amount: 2500,
        tenantId: 'free-merchant-deny'
      })
    });
    assert.strictEqual(payRes.status, 403, 'Direct call to payments/create with payhere on free tenant must return 403');
    const payBody: any = await payRes.json();
    assert.strictEqual(payBody.error, 'FEATURE_LOCKED');

    // 13.2 Calling shipments/create with unallowed courier (e.g. domex) on free tenant is rejected
    const shipRes = await app.request('/api/v1/shipments/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'free-merchant-deny'
      },
      body: JSON.stringify({
        providerId: 'domex',
        orderId: 'ORD-FREE-TEST-01',
        tenantId: 'free-merchant-deny'
      })
    });
    assert.strictEqual(shipRes.status, 403, 'Shipment creation with premium courier on free tenant must return 403');
    const shipBody: any = await shipRes.json();
    assert.strictEqual(shipBody.error, 'FEATURE_LOCKED');

    // 13.3 Calling OTP dispatch with type=whatsapp on free tenant is rejected
    const otpRes = await app.request('/api/v1/auth/otp/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'free-merchant-deny'
      },
      body: JSON.stringify({
        destination: '+94771234567',
        type: 'whatsapp',
        tenantId: 'free-merchant-deny'
      })
    });
    assert.strictEqual(otpRes.status, 403, 'WhatsApp OTP dispatch on free tenant must return 403');
    const otpBody: any = await otpRes.json();
    assert.strictEqual(otpBody.error, 'FEATURE_LOCKED');

    // 13.4 Calling POST /orders directly with paymentMethod=payhere on free tenant is rejected
    const orderPayRes = await app.request('/api/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'free-merchant-deny'
      },
      body: JSON.stringify({
        customerName: 'Attacker',
        items: [],
        total: 2000,
        paymentMethod: 'payhere'
      })
    });
    assert.strictEqual(orderPayRes.status, 403, 'Direct call to create order with payhere on free tenant must return 403');
    const orderPayBody: any = await orderPayRes.json();
    assert.strictEqual(orderPayBody.error, 'FEATURE_LOCKED');

    // 13.5 Calling POST /orders directly with unallowed courier on free tenant is rejected
    const orderCourierRes = await app.request('/api/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'free-merchant-deny'
      },
      body: JSON.stringify({
        customerName: 'Attacker',
        items: [],
        total: 2000,
        paymentMethod: 'cod',
        courier: 'domex'
      })
    });
    assert.strictEqual(orderCourierRes.status, 403, 'Direct call to create order with unallowed courier on free tenant must return 403');
    const orderCourierBody: any = await orderCourierRes.json();
    assert.strictEqual(orderCourierBody.error, 'FEATURE_LOCKED');

    // 13.6 Calling POST /tenant/update without SuperAdmin authentication is rejected
    const unauthUpdateRes = await app.request('/api/v1/tenant/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'free-merchant-deny', planType: 'pro' })
    });
    assert.ok(unauthUpdateRes.status === 401 || unauthUpdateRes.status === 403, 'Unauthenticated tenant update must be rejected');
    });
  });

  // 14. DENIED PREMIUM COMMERCIAL FEATURE ENDPOINTS
  await test('Task 2 Gate 3: Denied Premium Commercial Route Endpoints on Free Installation', async () => {
    await withRegressionNeon({ completedTenants: ['free-merchant-routes'] }, async () => {
    const { createApp } = await import('../../src/server/app');
    const app = createApp();

    const freeTenant = getDefaultTenant('free-merchant-routes');
    await updateTenantRecord(freeTenant);

    // 14.1 Service booking endpoint
    const bookRes = await app.request('/api/v1/features/booking', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'free-merchant-routes'
      },
      body: JSON.stringify({ slot: '2026-10-15T10:00:00Z' })
    });
    assert.strictEqual(bookRes.status, 403);
    const bookBody: any = await bookRes.json();
    assert.strictEqual(bookBody.error, 'FEATURE_LOCKED');

    // 14.2 B2B RFQ quotes endpoint
    const quoteRes = await app.request('/api/v1/features/quotes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'free-merchant-routes'
      },
      body: JSON.stringify({ item: 'Bulk Cinnamon 50kg' })
    });
    assert.strictEqual(quoteRes.status, 403);
    const quoteBody: any = await quoteRes.json();
    assert.strictEqual(quoteBody.error, 'FEATURE_LOCKED');

    // 14.3 BNPL installment calculation endpoint
    const bnplRes = await app.request('/api/v1/features/bnpl', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'free-merchant-routes'
      },
      body: JSON.stringify({ amount: 15000 })
    });
    assert.strictEqual(bnplRes.status, 403);
    const bnplBody: any = await bnplRes.json();
    assert.strictEqual(bnplBody.error, 'FEATURE_LOCKED');
    });
  });

  // 15. AUTHORIZED PAID FEATURES FOR PRO / BASIC TENANTS
  await test('Task 2 Gate 4: Authorized Paid Features for Pro Tenants', async () => {
    await withRegressionNeon({ completedTenants: ['pro-merchant-01'] }, async () => {
    const { createApp } = await import('../../src/server/app');
    const app = createApp();

    const proTenant: TenantContext = {
      ...getDefaultTenant('pro-merchant-01', 'pro'),
      planType: 'pro',
      features: {
        onlineIpga: true,
        whatsappCheckout: true,
        codSmsOtp: true,
        serviceBooking: true,
        bnplWidgets: true,
        b2bQuotes: true,
        codRemittance: true,
        customSmsGateway: true
      },
      allowedPaymentMethods: ['cod', 'bank_transfer', 'payhere', 'webxpay'],
      allowedCouriers: ['koombiyo', 'domex', 'certis']
    };
    await updateTenantRecord(proTenant);

    // 15.1 Service booking succeeds for Pro tenant
    const bookRes = await app.request('/api/v1/features/booking', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'pro-merchant-01'
      },
      body: JSON.stringify({ slot: '2026-10-15T10:00:00Z' })
    });
    assert.strictEqual(bookRes.status, 200, 'Pro tenant must be allowed to access booking');
    const bookBody: any = await bookRes.json();
    assert.strictEqual(bookBody.success, true);

    // 15.2 Quotes endpoint succeeds for Pro tenant
    const quoteRes = await app.request('/api/v1/features/quotes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'pro-merchant-01'
      },
      body: JSON.stringify({ item: 'Bulk Pepper 100kg' })
    });
    assert.strictEqual(quoteRes.status, 200, 'Pro tenant must be allowed to access quotes');

    // 15.3 Payments create with payhere succeeds for Pro tenant
    const payRes = await app.request('/api/v1/payments/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'pro-merchant-01'
      },
      body: JSON.stringify({
        providerId: 'payhere',
        orderId: 'ORD-PRO-TEST-01',
        amount: 5000,
        tenantId: 'pro-merchant-01'
      })
    });
    assert.strictEqual(payRes.status, 200, 'Pro tenant must be allowed to initialize payhere');
    });
  });

  // 16. INVALID CONFIGURATION FALLBACK (FAIL CLOSED / SAFE RESTRICTION)
  await test('Task 2 Gate 5: Invalid Plan Configuration Safely Defaults to Restricted Free Tier', async () => {
    const { validateAndResolvePlan, getInstallationIdentity } = await import('../../src/server/core/environment');

    // 16.1 Malicious or unrecognized plan names return isValid: false and fallback to free_trial
    const invalidAttempts = [
      'enterprise_superadmin_bypass',
      'pro_unlimited_unlocked',
      '../etc/passwd',
      'admin',
      'hacked_tier'
    ];

    for (const attempt of invalidAttempts) {
      const res = validateAndResolvePlan(attempt);
      assert.strictEqual(res.isValid, false, `Plan '${attempt}' must be marked invalid`);
      assert.strictEqual(res.plan, 'free_trial', `Invalid plan '${attempt}' must safely fallback to free_trial`);
    }

    // 16.2 In production, empty or invalid plan environment variable strictly defaults to free_trial (never pro)
    const prevEnv = process.env.NODE_ENV;
    const prevPlan = process.env.STORE_PLAN;
    const prevTenantPlan = process.env.TENANT_PLAN;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.STORE_PLAN;
      delete process.env.TENANT_PLAN;

      const identity = getInstallationIdentity();
      assert.strictEqual(identity.configuredPlan, 'free_trial', 'Production missing plan configuration must never silently assign pro');
      assert.strictEqual(identity.quotas?.maxProducts, 50);
      assert.strictEqual(identity.planEntitlements?.features.onlineIpga, false);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevPlan) process.env.STORE_PLAN = prevPlan;
      if (prevTenantPlan) process.env.TENANT_PLAN = prevTenantPlan;
    }
  });

  // 17. CROSS-TENANT ENTITLEMENT BYPASS ATTEMPTS
  await test('Task 2 Gate 6: Cross-Tenant Entitlement Bypass Guard Rejection', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-free-cust', 'tenant-pro-target'] }, async () => {
    const { createApp } = await import('../../src/server/app');
    const { EdgeAuthService } = await import('../../src/services/authService');
    const app = createApp();

    // Setup Tenant Free and Tenant Pro
    const tenantFree = getDefaultTenant('tenant-free-cust');
    const tenantPro: TenantContext = {
      ...getDefaultTenant('tenant-pro-target', 'pro'),
      features: {
        ...COMMERCIAL_PLANS.pro.features
      }
    };
    await updateTenantRecord(tenantFree);
    await updateTenantRecord(tenantPro);

    // User authenticated as MerchantAdmin of tenantFree
    const freeAdminToken = await EdgeAuthService.generateToken({
      id: 'usr-free-merchant-01',
      email: 'admin@free-merchant.lk',
      role: 'MerchantAdmin',
      tenantId: 'tenant-free-cust'
    });

    // Attempt 1: Authenticated merchant of tenantFree tries to submit checkout under tenantPro to exploit higher tier
    const checkoutBypassRes = await app.request('/api/v1/checkout/process', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${freeAdminToken}`
      },
      body: JSON.stringify({
        items: [{ productId: 'PROD-001', quantity: 1 }],
        providerId: 'payhere',
        destinationDistrict: 'Colombo',
        tenantId: 'tenant-pro-target' // Attempted cross-tenant spoofing
      })
    });
    assert.strictEqual(checkoutBypassRes.status, 403, 'Cross-tenant checkout spoofing must return 403');
    const bypassBody: any = await checkoutBypassRes.json();
    assert.strictEqual(bypassBody.error, 'CROSS_TENANT_FORBIDDEN');

    // Attempt 2: Free merchant sends x-tenant-id header targeting Pro tenant for entitlement endpoint
    const headerBypassRes = await app.request('/api/v1/tenant/entitlements', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${freeAdminToken}`,
        'x-tenant-id': 'tenant-pro-target'
      }
    });
    assert.strictEqual(headerBypassRes.status, 403, 'Cross-tenant entitlement query via header must return 403');
    const headerBody: any = await headerResToJson(headerBypassRes);
    assert.strictEqual(headerBody.error, 'CROSS_TENANT_FORBIDDEN');
    });
  });
}

async function headerResToJson(res: any) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

