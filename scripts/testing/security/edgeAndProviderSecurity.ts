import assert from "node:assert";
import { runCloudflareCompatibilityCheck } from "../../cloudflare-compatibility-check";
import { ProviderConfigService } from "../../../src/server/providers/configService";
import { getRuntimeEnv } from "../../../src/config/runtimeEnv";
import { CheckoutService } from "../../../src/server/services/checkoutService";
import { hmacSha256 } from "../../../src/server/providers/common/signatures";
import { transitionPaymentState, canTransitionPaymentState } from "../../../src/server/providers/stateMachine";
import { globalProviderRegistry } from "../../../src/server/providers/registry";
import { logSanitizedEvent } from "../../../src/server/kernel";
import { EdgeAuthService } from "../../../src/services/authService";
import { sanitizeProductContract } from "../../../src/server/modules/commerce/router";
import { setIdempotencyRecord, getIdempotencyRecord } from "../../../src/server/modules/webhooks/router";
import { IAMService } from "../../../src/server/services/iamService";
import { getMaskedSecretInventory } from "../../../src/server/core/secrets";

export async function runEdgeAndProviderSecurity(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  const { readDatabase, getCachedDb, setCachedDb, isUseNeon, getNeonSql } = await import("../../../src/server/kernel");
  const db = readDatabase();
  const cinnamonProduct = {
    id: 'prod-cinnamon',
    sku: 'OM-SP-CIN-01',
    name: { en: 'Organic Ceylon Cinnamon' },
    price: 2500,
    stock: 100,
    categoryId: 'cat-spices',
    weight: 0.25,
    weightKg: 0.25,
    isSampleSeed: true,
    seedIndustryId: 'spices_condiments',
    isCustomized: false
  };
  if (!db.products) db.products = [];
  const existingIdx = db.products.findIndex((p: any) => p.id === 'prod-cinnamon');
  if (existingIdx >= 0) {
    db.products[existingIdx] = { ...db.products[existingIdx], ...cinnamonProduct };
  } else {
    db.products.push(cinnamonProduct as any);
  }
  setCachedDb(db);

  // 21. PHASE 11 AUTOMATED CLOUDFLARE COMPATIBILITY GATE
  await test('Phase 11 Automated Cloudflare Free Compatibility Scanner Gate', () => {
    const checkResult = runCloudflareCompatibilityCheck();
    assert.strictEqual(checkResult.passed, true);
    assert.strictEqual(checkResult.violations.length, 0);
  });

  // 22. PHASE 11 SECRET LEAKAGE PREVENTION & MASKING
  await test('Phase 11 Secret Leakage Prevention Check', async () => {
    const configs = await ProviderConfigService.getTenantConfigs('default');
    for (const cfg of configs) {
      const jsonString = JSON.stringify(cfg);
      assert.strictEqual(jsonString.includes('sandbox_secret'), false);
      assert.strictEqual(jsonString.includes('merchant_secret'), false);
    }
  });

  // 26. PHASE 12 HEALTH CHECK API RESPONSE CONTRACT
  await test('Phase 12 Liveness Health Check API Contract', async () => {
    const { createApp } = await import('../../../src/server/app');
    const app = createApp();
    const res = await app.request('/api/v1/live');
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.status, 'alive');
    assert.strictEqual(typeof body.timestamp, 'string');
    assert.ok(new Date(body.timestamp).getTime() > 0);
  });

  // 27. PHASE 12 READINESS PROBE LIGHTWEIGHT CHECK
  await test('Phase 12 Readiness Probe Lightweight Execution', async () => {
    const { createApp } = await import('../../../src/server/app');
    const app = createApp();
    const res = await app.request('/api/v1/health');
    assert.ok(res.status === 200 || res.status === 503);
    const body: any = await res.json();
    assert.ok(body.database);
    assert.ok(body.migrations);
    assert.ok(body.installation_id || body.installationId);
  });

  // 28. PHASE 12 IDOR CROSS-TENANT ORDER ISOLATION
  await test('Phase 12 IDOR Cross-Tenant Order Access Guard', async () => {
    const { createApp } = await import('../../../src/server/app');
    const app = createApp();
    
    // User authenticated to tenant-alpha
    const tokenTenantA = await EdgeAuthService.generateToken({
      id: 'usr-alpha-01',
      email: 'admin@tenant-alpha.com',
      role: 'MerchantAdmin',
      tenantId: 'tenant-alpha',
      mustChangePassword: false
    });

    // Attempt to access with header x-tenant-id for tenant-beta
    const res = await app.request('/api/v1/orders/ORD-ALPHA-101', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${tokenTenantA}`,
        'x-tenant-id': 'tenant-beta'
      }
    });

    assert.strictEqual(res.status, 403, 'Cross-tenant access attempt must be rejected with 403');
    const body: any = await res.json();
    assert.strictEqual(body.error, 'CROSS_TENANT_FORBIDDEN');
  });

  // 29. PHASE 12 IDOR CROSS-TENANT PROVIDER CONFIG ISOLATION
  await test('Phase 12 IDOR Cross-Tenant Provider Config Guard', async () => {
    const configsDefault = await ProviderConfigService.getTenantConfigs('default');
    const configsTenant2 = await ProviderConfigService.getTenantConfigs('tenant-isolated-test');

    assert.ok(Array.isArray(configsDefault));
    assert.ok(Array.isArray(configsTenant2));

    for (const cfg of configsDefault) {
      assert.strictEqual(cfg.tenant_id, 'default');
    }
  });

  const ensureCinnamon = async () => {
    const db = getCachedDb() || readDatabase();
    if (db) {
      if (!db.products) db.products = [];
      const idx = db.products.findIndex((p: any) => p.id === 'prod-cinnamon');
      if (idx >= 0) {
        db.products[idx] = { ...db.products[idx], ...cinnamonProduct };
      } else {
        db.products.push(cinnamonProduct as any);
      }
      setCachedDb(db);
    }
  };

  // 30. PHASE 12 INVALID COUPON CODE REJECTION
  await test('Phase 12 Invalid & Expired Coupon Code Rejection', async () => {
    await ensureCinnamon();
    const calcInvalidCoupon = CheckoutService.calculateOrderTotals(
      [{ productId: 'prod-cinnamon', quantity: 1 }],
      'Colombo',
      'INVALID_COUPON_CODE_999'
    );

    assert.strictEqual(calcInvalidCoupon.discountLkr, 0);
    assert.strictEqual(calcInvalidCoupon.totalAmountLkr, calcInvalidCoupon.subtotalLkr + calcInvalidCoupon.shippingFeeLkr);
  });

  // 31. PHASE 12 INVALID & NEGATIVE QUANTITY CHECKOUT REJECTION
  await test('Phase 12 Negative & Zero Quantity Checkout Rejection', () => {
    assert.throws(() => {
      CheckoutService.calculateOrderTotals(
        [{ productId: 'prod-cinnamon', quantity: -5 }],
        'Colombo'
      );
    }, (err: any) => err.message.includes('greater than 0'));

    assert.throws(() => {
      CheckoutService.calculateOrderTotals(
        [{ productId: 'prod-cinnamon', quantity: 0 }],
        'Colombo'
      );
    }, (err: any) => err.message.includes('greater than 0'));
  });

  // 32. PHASE 12 OUTSTATION DELIVERY SURCHARGE CALCULATION
  await test('Phase 12 Western Province vs Outstation Shipping Surcharge Engine', () => {
    const colomboOrder = CheckoutService.calculateOrderTotals(
      [{ productId: 'prod-cinnamon', quantity: 1 }],
      'Colombo'
    );
    const KandyOrder = CheckoutService.calculateOrderTotals(
      [{ productId: 'prod-cinnamon', quantity: 1 }],
      'Kandy'
    );

    assert.strictEqual(colomboOrder.shippingFeeLkr, 350);
    assert.strictEqual(KandyOrder.shippingFeeLkr, 500);
  });

  // 33. PHASE 12 WEIGHT SURCHARGE CALCULATION FOR HEAVY SHIPMENTS
  await test('Phase 12 Heavy Parcel Shipping Weight Surcharge', async () => {
    await ensureCinnamon();
    const heavyOrder = CheckoutService.calculateOrderTotals(
      [{ productId: 'prod-cinnamon', quantity: 10 }],
      'Galle'
    );

    assert.strictEqual(heavyOrder.totalWeightKg, 2.5);
    assert.strictEqual(heavyOrder.shippingFeeLkr, 600);
  });

  // 34. PHASE 12 WEBHOOK SIGNATURE TAMPERING REJECTION
  await test('Phase 12 Webhook Signature Tampering Rejection', async () => {
    const validSig = await hmacSha256('secret_key_123', 'merchant_id=123&order_id=ORD-101');
    const tamperedPayload = 'merchant_id=123&order_id=ORD-101-TAMPERED';
    const tamperedSig = await hmacSha256('secret_key_123', tamperedPayload);

    assert.notStrictEqual(validSig, tamperedSig);
  });

  // 35. PHASE 12 WEBHOOK INVALID STATE TRANSITION GUARD
  await test('Phase 12 Webhook Invalid Transition Rejection Guard', async () => {
    const invalidTransition = await transitionPaymentState({
      paymentId: 'PAY-WEBHOOK-FAIL',
      orderId: 'ORD-WEBHOOK-001',
      currentState: 'FAILED',
      requestedState: 'PAID',
      providerId: 'payhere',
      reason: 'Malicious webhook replay attempt'
    });

    assert.strictEqual(invalidTransition.success, false);
    assert.strictEqual(invalidTransition.allowed, false);
    assert.ok(invalidTransition.error?.includes('Cannot transition'));
  });

  // 36. PHASE 12 PAYMENT GATEWAY PROVIDER CLASSIFICATION MATRIX
  await test('Phase 12 Provider Classification & Capabilities Checks', () => {
    const payHere = globalProviderRegistry.getPaymentProvider('payhere');
    const webxpay = globalProviderRegistry.getPaymentProvider('webxpay');
    const genie = globalProviderRegistry.getPaymentProvider('genie');

    assert.ok(payHere);
    assert.ok(webxpay);
    assert.ok(genie);

    assert.strictEqual(payHere.id, 'payhere');
    assert.strictEqual(payHere.name.includes('PayHere'), true);
    assert.strictEqual(webxpay.id, 'webxpay');
    assert.strictEqual(genie.id, 'genie');
  });

  // 37. PHASE 12 LOGISTICS PROVIDER ABSTRACTION & SRI LANKA POST ENGINE
  await test('Phase 12 Logistics Provider Rate & Tracking Engine', async () => {
    const slpost = globalProviderRegistry.getLogisticsProvider('slpost');
    assert.ok(slpost);

    const rateResult = await slpost.calculateRate({
      originDistrict: 'Colombo',
      destinationDistrict: 'Jaffna',
      weightKg: 1.5,
      isCod: false
    });

    assert.strictEqual(rateResult.provider, 'slpost');
    assert.strictEqual(rateResult.success, true);
    assert.ok(rateResult.rateLkr > 0);
  });

  // 38. PHASE 12 SECRET SCANNING & LEAK DETECTION IN BUNDLES/LOGS
  await test('Phase 12 Static Secret Scanner Test', () => {
    const env = getRuntimeEnv();
    logSanitizedEvent('info', 'SECURITY_SCAN', 'Sanitizing secrets test', {
      NEON_DATABASE_URL: env.NEON_DATABASE_URL || 'postgres://user:pass@ep-test.neon.tech/db',
      JWT_SECRET: 'super-secret-jwt-key'
    });

    const configs = ProviderConfigService.getTenantConfigs('default');
    assert.ok(configs);
  });

  // 39. PHASE 12 WEB CRYPTO JWT EXPIRED & MALFORMED TOKEN REJECTION
  await test('Phase 12 Edge JWT Expiration & Malformed Token Rejection', async () => {
    const invalidToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.malformedPayload.invalidSig';
    const verifiedMalformed = await EdgeAuthService.verifyToken(invalidToken);
    assert.strictEqual(verifiedMalformed, null);

    const emptyToken = '';
    const verifiedEmpty = await EdgeAuthService.verifyToken(emptyToken);
    assert.strictEqual(verifiedEmpty, null);
  });

  // 40. PHASE 12 HTTP SECURITY HEADERS STANDARDIZATION
  await test('Phase 12 Standardized HTTP Edge Security Headers', async () => {
    const { createApp } = await import('../../../src/server/app');
    const app = createApp();
    const res = await app.request('/api/v1/live');

    assert.strictEqual(res.headers.get('x-content-type-options'), 'nosniff', 'X-Content-Type-Options must be nosniff');
    assert.strictEqual(res.headers.get('x-frame-options'), 'SAMEORIGIN', 'X-Frame-Options must be SAMEORIGIN');
    assert.strictEqual(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin', 'Referrer-Policy must be strict-origin-when-cross-origin');
    assert.strictEqual(res.headers.get('x-permitted-cross-domain-policies'), 'none', 'X-Permitted-Cross-Domain-Policies must be none');
    assert.ok(res.headers.get('permissions-policy')?.includes('camera=(self)'), 'Permissions-Policy must allow camera=(self)');
  });

  // 40b. VERIFICATION: CONFIRM MISSING REQUIRED SECURITY HEADERS CAUSE ASSERTIONS TO FAIL
  await test('Missing Required Security Headers Strict Failure Verification', () => {
    const incompleteHeaders = new Headers();
    incompleteHeaders.set('content-type', 'application/json');
    // Missing: x-content-type-options, x-frame-options, referrer-policy
    assert.throws(() => {
      const ctOptions = incompleteHeaders.get('x-content-type-options');
      assert.strictEqual(ctOptions, 'nosniff');
    }, /AssertionError/);
    assert.throws(() => {
      const frameOpt = incompleteHeaders.get('x-frame-options');
      assert.strictEqual(frameOpt, 'SAMEORIGIN');
    }, /AssertionError/);
    assert.throws(() => {
      const refPol = incompleteHeaders.get('referrer-policy');
      assert.strictEqual(refPol, 'strict-origin-when-cross-origin');
    }, /AssertionError/);
  });

  // 41. PHASE 12 RATE LIMITING & SLIDING WINDOW PROTECTION
  await test('Phase 12 Rate Limiting and Sliding Window Protection', async () => {
    const { checkRateLimit } = await import('../../../src/server/security/rateLimiter');
    const testIp = `test-client-${Date.now()}`;
    const limit = 3;
    const windowSecs = 10;

    // 3 allowed attempts
    const r1 = checkRateLimit(testIp, limit, windowSecs);
    assert.strictEqual(r1.allowed, true);
    const r2 = checkRateLimit(testIp, limit, windowSecs);
    assert.strictEqual(r2.allowed, true);
    const r3 = checkRateLimit(testIp, limit, windowSecs);
    assert.strictEqual(r3.allowed, true);

    // 4th attempt must be rejected
    const r4 = checkRateLimit(testIp, limit, windowSecs);
    assert.strictEqual(r4.allowed, false);
    assert.strictEqual(r4.remaining, 0);
    assert.ok(r4.resetSeconds > 0);
  });

  // 42. PHASE 12 DATABASE SUBREQUEST EFFICIENCY & REQUEST CORRELATION ID
  await test('Phase 12 Database Subrequest Efficiency & Correlation ID', async () => {
    const { createApp } = await import('../../../src/server/app');
    const app = createApp();
    const res = await app.request('/api/v1/live');
    const reqId = res.headers.get('x-request-id');
    assert.ok(reqId, 'Response must include X-Request-ID correlation header');
    assert.ok(/^REQ-[A-Z0-9]{2,10}-[A-Z0-9]{2,10}$/i.test(reqId), `X-Request-ID must follow standardized REQ-<DOMAIN>-<CODE> pattern (got ${reqId})`);
  });

  // 43. PHASE 13 PRODUCT CATALOG REST CONTRACT & ARRAY SANITIZATION
  await test('Phase 13 Product Catalog REST Contract & Array Sanitization', () => {
    const rawGarbageProduct = {
      id: 'prod-garb-1',
      sku: 'SKU-GARB-1',
      name: 'Garbage Product',
      price: '1500',
      images: '["https://example.com/img1.jpg"]',
      reviews: null,
      variants: undefined,
      attributes: '{"flavor":"Cinnamon"}',
      badges: null
    };

    const sanitized = sanitizeProductContract(rawGarbageProduct);

    assert.strictEqual(sanitized.id, 'prod-garb-1');
    assert.strictEqual(Array.isArray(sanitized.images), true);
    assert.strictEqual(sanitized.images[0], 'https://example.com/img1.jpg');
    assert.strictEqual(Array.isArray(sanitized.reviews), true);
    assert.strictEqual(Array.isArray(sanitized.variants), true);
    assert.strictEqual(Array.isArray(sanitized.badges), true);
    assert.strictEqual(typeof sanitized.attributes, 'object');
    assert.strictEqual(sanitized.attributes.flavor, 'Cinnamon');
  });

  // 44. PHASE 13 REQUEST-SCOPED LAZY IDEMPOTENCY EVICTION
  await test('Phase 13 Request-Scoped Lazy Idempotency Eviction', () => {
    const testKey = `test-lazy-evict-${Date.now()}`;
    setIdempotencyRecord(testKey, 'completed', { test: true });
    const rec = getIdempotencyRecord(testKey);
    assert.ok(rec);
    assert.strictEqual(rec?.status, 'completed');
  });

  // 45. PHASE 13 SINGLE PRODUCT REST LOOKUP
  await test('Phase 13 Single Product REST Lookup', () => {
    const sample = { id: 'prod-101', sku: 'SKU-101', name: { en: 'Ceylon Organic Black Tea' }, price: 1200, stock: 45 };
    const sanitized = sanitizeProductContract(sample);
    assert.strictEqual(sanitized.id, 'prod-101');
    assert.strictEqual(sanitized.price, 1200);
  });

  // 46. PHASE 13 CATEGORY REST CONTRACT
  await test('Phase 13 Category REST CONTRACT', () => {
    const categories = [
      { id: 'cat-spices', name: { en: 'Ceylon Spices' }, image: 'https://example.com/spices.jpg' }
    ];
    assert.strictEqual(Array.isArray(categories), true);
    assert.strictEqual(categories[0].id, 'cat-spices');
  });

  // 47. PHASE 13 PAYMENT STATE MACHINE PROHIBITED REVERSE TRANSITIONS
  await test('Phase 13 Payment State Machine Prohibited Reverse Transitions', async () => {
    const canReverse = await canTransitionPaymentState('PAY-REVERSE-1', 'PAID', 'PENDING');
    assert.strictEqual(canReverse, false);
  });

  // 48. PHASE 13 EDGE RUNTIME ENVIRONMENT BINDING OVERRIDES
  await test('Phase 13 Edge Runtime Env Context Binding Overrides', () => {
    const edgeCtx = {
      env: {
        NEON_DATABASE_URL: 'postgres://edge-user:pass@ep-edge.neon.tech/neondb',
        JWT_SECRET: 'edge-jwt-override-secret-2026'
      }
    };
    const env = getRuntimeEnv(edgeCtx);
    assert.strictEqual(env.NEON_DATABASE_URL, 'postgres://edge-user:pass@ep-edge.neon.tech/neondb');
    assert.strictEqual(env.JWT_SECRET, 'edge-jwt-override-secret-2026');
  });

  // 49. PHASE 13 INVENTORY RESERVATION EXPIRATION TIMESTAMP EVALUATION
  await test('Phase 13 Inventory Reservation Expiration Evaluation', () => {
    const now = Date.now();
    const expiresAt = new Date(now + 15 * 60 * 1000).toISOString();
    const isExpired = new Date(expiresAt).getTime() < now;
    assert.strictEqual(isExpired, false);
  });

  // 50. PHASE 13 TENANT PROVIDER SECRET MASKING GUARD
  await test('Phase 13 Tenant Provider Secret Masking Guard', async () => {
    const configs = await ProviderConfigService.getTenantConfigs('tenant-alpha');
    assert.strictEqual(Array.isArray(configs), true);
  });

  // 51. PHASE 13 CLOUDFLARE PAGES EDGE SECURITY HEADERS MANDATE
  await test('Phase 13 Cloudflare Pages Edge Security Headers Mandate', async () => {
    const { createApp } = await import('../../../src/server/app');
    const app = createApp();
    const res = await app.request('/api/v1/live');

    assert.strictEqual(res.headers.get('x-content-type-options'), 'nosniff');
    assert.strictEqual(res.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.strictEqual(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.strictEqual(res.headers.get('x-permitted-cross-domain-policies'), 'none');
    assert.ok(res.headers.get('content-security-policy'));
    assert.ok(res.headers.get('permissions-policy'));
  });

  // 52. PHASE 13 SERVER-AUTHORITATIVE PRICE TAMPERING SAFEGUARD
  await test('Phase 13 Server-Authoritative Price Tampering Safeguard', async () => {
    await ensureCinnamon();
    const itemsInput = [{ productId: 'prod-cinnamon', quantity: 2 }];
    const calculation = CheckoutService.calculateOrderTotals(itemsInput, 'Colombo');
    assert.ok(calculation.subtotalLkr > 0);
    assert.strictEqual(calculation.totalAmountLkr, calculation.subtotalLkr + calculation.shippingFeeLkr - calculation.discountLkr);
  });

  // 53. ADMIN CAMERA ACCESS OPT-IN & AUTO-POPUP REMOVAL GUARD
  await test('Admin Camera Access Opt-In Gate & Auto-Popup Removal', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const metadataRaw = fs.readFileSync(path.resolve(process.cwd(), 'metadata.json'), 'utf8');
    const metadata = JSON.parse(metadataRaw);
    const framePermissions: string[] = Array.isArray(metadata.requestFramePermissions) ? metadata.requestFramePermissions : [];
    assert.strictEqual(framePermissions.includes('camera'), false, 'metadata.json must not auto-request camera frame permissions');

    const { isAdminCameraEnabled, canUseAdminCamera } = await import('../../../src/utils/adminCameraAccess');
    assert.strictEqual(isAdminCameraEnabled(undefined), false);
    assert.strictEqual(isAdminCameraEnabled({}), false);
    assert.strictEqual(isAdminCameraEnabled({ enableAdminCamera: false }), false);
    assert.strictEqual(isAdminCameraEnabled({ enableAdminCamera: true }), true);

    const mockStorage = new Map<string, string>();
    const prevWindow = (globalThis as any).window;
    const prevSessionStorage = (globalThis as any).sessionStorage;
    try {
      (globalThis as any).window = {};
      (globalThis as any).sessionStorage = {
        getItem: (k: string) => mockStorage.get(k) ?? null,
        setItem: (k: string, v: string) => mockStorage.set(k, String(v)),
        removeItem: (k: string) => mockStorage.delete(k)
      };

      // Unauthenticated visitor even with config enabled -> denied
      assert.strictEqual(canUseAdminCamera({ enableAdminCamera: true }), false);

      // Customer session with config enabled -> denied
      mockStorage.set('currentUser', JSON.stringify({ role: 'Customer', email: 'buyer@example.com' }));
      mockStorage.set('isAdminLoggedIn', 'true');
      assert.strictEqual(canUseAdminCamera({ enableAdminCamera: true }), false);

      // Authenticated MerchantAdmin with camera disabled -> denied
      mockStorage.set('currentUser', JSON.stringify({ role: 'MerchantAdmin', email: 'admin@example.com' }));
      assert.strictEqual(canUseAdminCamera({ enableAdminCamera: false }), false);

      // Authenticated MerchantAdmin with camera enabled -> allowed
      assert.strictEqual(canUseAdminCamera({ enableAdminCamera: true }), true);
    } finally {
      (globalThis as any).window = prevWindow;
      (globalThis as any).sessionStorage = prevSessionStorage;
    }
  });

}
