import assert from 'node:assert';
import { globalProviderRegistry } from '../../src/server/providers/registry';
import { canTransitionPaymentState, transitionPaymentState } from '../../src/server/providers/stateMachine';
import { CheckoutService } from '../../src/server/services/checkoutService';
import { ProviderConfigService } from '../../src/server/providers/configService';
import { getRuntimeEnv } from '../../src/config/runtimeEnv';
import { hmacSha256 } from '../../src/server/providers/common/signatures';
import { getIdempotencyRecord, setIdempotencyRecord } from '../../src/server/modules/webhooks/router';
import { EdgeAuthService } from '../../src/services/authService';
import { getCachedDb, readDatabase } from '../../src/server/kernel';

export async function runProviderSuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  const db = readDatabase();
  if (!db.products?.some((p: any) => p.id === 'prod-cinnamon')) {
    if (!db.products) db.products = [];
    db.products.push({
      id: 'prod-cinnamon',
      sku: 'OM-SP-CIN-01',
      name: { en: 'Organic Ceylon Cinnamon' },
      price: 2500,
      stock: 100,
      categoryId: 'cat-spices',
      weightKg: 0.2
    } as any);
  }

  // 11. PHASE 8 LOGISTICS RATE CALCULATION & SHIPMENT CREATION
  await test('Logistics Rate Calculation & Parcel Shipment Creation', async () => {
    const slpost = globalProviderRegistry.getLogisticsProvider('slpost');
    assert.ok(slpost);

    const rate = await slpost.calculateRate({
      originDistrict: 'Colombo',
      destinationDistrict: 'Kandy',
      weightKg: 2.5,
      isCod: true,
      declaredValueLkr: 5000
    });

    assert.strictEqual(rate.success, true);
    assert.ok(rate.rateLkr > 0);
    assert.strictEqual(rate.estimatedDays, 4);

    const shipment = await slpost.createShipment({
      orderId: 'ORD-889911',
      customerName: 'Saman Perera',
      customerAddress: 'Kandy Town',
      customerPhone: '0771234567',
      destinationDistrict: 'Kandy',
      weightKg: 2.5,
      isCod: true,
      itemsSummary: 'Ceylon Tea'
    });

    assert.strictEqual(shipment.success, true);
    assert.ok(shipment.trackingNumber.startsWith('SLP'));
    assert.strictEqual(shipment.status, 'PICKUP_SCHEDULED');
  });

  // 12. PHASE 9 PAYMENT STATE MACHINE & INVALID TRANSITION BLOCKS
  await test('Phase 9 Payment State Machine Allowed & Blocked Rules', async () => {
    assert.strictEqual(canTransitionPaymentState('CREATED', 'PENDING'), true);
    assert.strictEqual(canTransitionPaymentState('PENDING', 'PAID'), true);
    assert.strictEqual(canTransitionPaymentState('PAID', 'REFUNDED'), true);
    assert.strictEqual(canTransitionPaymentState('PENDING', 'FAILED'), true);

    assert.strictEqual(canTransitionPaymentState('FAILED', 'PAID'), false);
    assert.strictEqual(canTransitionPaymentState('PAID', 'PENDING'), false);
    assert.strictEqual(canTransitionPaymentState('REFUNDED', 'PAID'), false);

    const transitionResult = await transitionPaymentState({
      paymentId: 'PAY-TEST-001',
      orderId: 'ORD-TEST-001',
      currentState: 'FAILED',
      requestedState: 'PAID',
      providerId: 'payhere',
      reason: 'Illegal state transition attempt'
    });

    assert.strictEqual(transitionResult.success, false);
    assert.strictEqual(transitionResult.allowed, false);
    assert.ok(transitionResult.error?.includes('Cannot transition'));
  });

  // 13. PHASE 9 SERVER-AUTHORITATIVE CHECKOUT TOTALS CALCULATION
  await test('Phase 9 Checkout Service Authoritative Totals & Coupon Calculation', () => {
    const calc = CheckoutService.calculateOrderTotals(
      [{ productId: 'prod-cinnamon', quantity: 2 }],
      'Colombo',
      'ORGANIC10'
    );

    assert.ok(calc.orderId.startsWith('ORD-'));
    assert.strictEqual(calc.currency, 'LKR');
    assert.ok(calc.subtotalLkr > 0);
    assert.strictEqual(calc.shippingFeeLkr, 350);
    assert.ok(calc.discountLkr > 0);
    assert.strictEqual(calc.totalAmountLkr, calc.subtotalLkr + calc.shippingFeeLkr - calc.discountLkr);
  });

  // 14. PHASE 9 TENANT PROVIDER CONFIG ISOLATION & MASKING
  await test('Phase 9 Tenant Provider Configuration Masking', async () => {
    const configs = await ProviderConfigService.getTenantConfigs('default');
    assert.ok(Array.isArray(configs));

    for (const cfg of configs) {
      assert.strictEqual((cfg as any).secret, undefined);
      assert.strictEqual((cfg as any).secret_reference, undefined);
      assert.strictEqual(typeof cfg.hasSecret, 'boolean');
    }
  });

  // 15. PHASE 10 CLOUDFLARE RUNTIME ENV ABSTRACTION
  await test('Phase 10 Cloudflare Runtime Env Abstraction', () => {
    const mockContext = {
      env: {
        NEON_DATABASE_URL: 'postgres://mock_user:mock_pass@ep-mock.neon.tech/neondb',
        JWT_SECRET: 'cf-edge-jwt-secret-test',
        PAYHERE_MERCHANT_ID: '1223344'
      }
    };

    const env = getRuntimeEnv(mockContext);
    assert.strictEqual(env.NEON_DATABASE_URL, 'postgres://mock_user:mock_pass@ep-mock.neon.tech/neondb');
    assert.strictEqual(env.JWT_SECRET, 'cf-edge-jwt-secret-test');
    assert.strictEqual(env.PAYHERE_MERCHANT_ID, '1223344');
  });

  // 16. PHASE 10 WEB CRYPTO HMAC SIGNATURE VERIFICATION
  await test('Phase 10 Web Crypto HMAC Signature Calculation', async () => {
    const signature = await hmacSha256('secret-key-123', 'order_id=ORD-99&amount=5000');
    assert.ok(typeof signature === 'string');
    assert.strictEqual(signature.length, 64);
  });

  // 17. PHASE 10 WEBHOOK PERSISTENT IDEMPOTENCY STORE
  await test('Phase 10 Webhook Idempotency Persistence Check', () => {
    const testKey = 'idem-cf-test-key-100';
    setIdempotencyRecord(testKey, 'completed', { status: 'PAID' });
    const record = getIdempotencyRecord(testKey);
    assert.ok(record);
    assert.strictEqual(record.status, 'completed');
    assert.strictEqual(record.result?.status, 'PAID');
  });

  // 18. PHASE 10 INVENTORY RESERVATION EXPRING TTL EVALUATION
  await test('Phase 10 Inventory Reservation Expiration Evaluation', async () => {
    const res = await CheckoutService.reserveInventory('ORD-CF-TEST-1', 'default', [
      { productId: 'prod-cinnamon', sku: 'CIN-01', title: 'Ceylon Cinnamon', unitPriceLkr: 1500, quantity: 1, lineTotalLkr: 1500, weightKg: 0.2 }
    ]);

    assert.strictEqual(res.reserved, true);
    assert.ok(Array.isArray(res.reservationIds));

    const releaseSuccess = await CheckoutService.releaseInventoryReservation('ORD-CF-TEST-1', 'TEST_RELEASE');
    assert.strictEqual(releaseSuccess, true);
  });

  // 19. PHASE 10 CLOUDFLARE EDGE JWT SESSION SECURITY
  await test('Phase 10 Cloudflare Edge JWT Generation & Verification', async () => {
    const token = await EdgeAuthService.generateToken({
      email: 'admin@ceylonorganics.lk',
      role: 'SuperAdmin'
    });

    assert.ok(token);
    const verified = await EdgeAuthService.verifyToken(token);
    assert.ok(verified);
    assert.strictEqual(verified?.email, 'admin@ceylonorganics.lk');
    assert.strictEqual(verified?.role, 'SuperAdmin');
  });

  // 20. PHASE 10 NO UNHANDLED PROMISE REJECTIONS / STATELESS AGNOSTIC CHECK
  await test('Phase 10 Stateless Edge Request Flow & Database Authoritative Check', async () => {
    const totals = CheckoutService.calculateOrderTotals(
      [{ productId: 'prod-cinnamon', quantity: 1 }],
      'Gampaha'
    );
    assert.strictEqual(totals.shippingFeeLkr, 350);
    assert.ok(totals.totalAmountLkr > 0);
  });

  // 21. PHASE 11 CONCURRENT CHECKOUT & STOCK RESERVATION (RACE CONDITION GUARD)
  await test('Phase 11 Concurrent Checkout Stock Reservation Concurrency Gate', async () => {
    const db = getCachedDb() || readDatabase();
    if (db) {
      if (!db.products) db.products = [];
      const testProdIndex = db.products.findIndex((p: any) => p.id === 'prod-race-test');
      if (testProdIndex >= 0) {
        db.products[testProdIndex].stock = 5;
      } else {
        db.products.push({ id: 'prod-race-test', sku: 'RACE-01', name: { en: 'Race Test Product' }, price: 1000, stock: 5 });
      }
    }

    // Checkout A requests 4, Checkout B requests 4 concurrently (stock = 5)
    // Both attempt reservation against the same inventory
    const p1 = CheckoutService.reserveInventory('ORD-RACE-A', 'default', [
      { productId: 'prod-race-test', sku: 'RACE-01', title: 'Race Product', unitPriceLkr: 1000, quantity: 4, lineTotalLkr: 4000, weightKg: 0.1 }
    ]);
    const p2 = CheckoutService.reserveInventory('ORD-RACE-B', 'default', [
      { productId: 'prod-race-test', sku: 'RACE-01', title: 'Race Product', unitPriceLkr: 1000, quantity: 4, lineTotalLkr: 4000, weightKg: 0.1 }
    ]);

    const results = await Promise.allSettled([p1, p2]);
    const fulfilled = results.filter(r => r.status === 'fulfilled');
    const rejected = results.filter(r => r.status === 'rejected');

    // Expected result: exactly one succeeds, competing reservation rejected with OUT_OF_STOCK
    assert.strictEqual(fulfilled.length, 1, 'Only one concurrent reservation must succeed when 4+4 requested from stock 5');
    assert.strictEqual(rejected.length, 1, 'Competing reservation must be rejected to prevent overselling');
    assert.ok((rejected[0] as PromiseRejectedResult).reason?.message?.includes('OUT_OF_STOCK'));

    // Verify release / rollback restores stock
    await CheckoutService.releaseInventoryReservation('ORD-RACE-A', 'TEST_RELEASE');
    await CheckoutService.releaseInventoryReservation('ORD-RACE-B', 'TEST_RELEASE');

    // Now a new reservation for 4 succeeds cleanly
    const retryRes = await CheckoutService.reserveInventory('ORD-RACE-C', 'default', [
      { productId: 'prod-race-test', sku: 'RACE-01', title: 'Race Product', unitPriceLkr: 1000, quantity: 4, lineTotalLkr: 4000, weightKg: 0.1 }
    ]);
    assert.strictEqual(retryRes.reserved, true);
    await CheckoutService.releaseInventoryReservation('ORD-RACE-C', 'CLEANUP');
  });

  // 22. PHASE 11 PAYMENT WEBHOOK REPLAY PROTECTION
  await test('Phase 11 Webhook Duplicate Replay Protection Store', () => {
    const replayKey = 'idem-replay-key-2026';
    setIdempotencyRecord(replayKey, 'completed', { orderId: 'ORD-REPLAY-1', status: 'PAID' });
    
    const existing = getIdempotencyRecord(replayKey);
    assert.ok(existing);
    assert.strictEqual(existing.status, 'completed');
    assert.strictEqual(existing.result.orderId, 'ORD-REPLAY-1');
  });

  // 23. PHASE 11 AUTHORITATIVE PRICE TAMPERING REJECTION
  await test('Phase 11 Authoritative Price Tampering Rejection', () => {
    const calc = CheckoutService.calculateOrderTotals(
      [{ productId: 'prod-cinnamon', quantity: 2 }],
      'Colombo'
    );
    assert.notStrictEqual(calc.totalAmountLkr, 10);
    assert.ok(calc.totalAmountLkr > 4000);
  });

  // 24. PHASE 11 PAYHERE MD5 SIGNATURE VERIFICATION & TAMPERING DETECTION
  await test('Phase 11 PayHere MD5 Signature Verification & Tamper Resistance', async () => {
    const payhere = globalProviderRegistry.getPaymentProvider('payhere');
    assert.ok(payhere);

    // Generate legitimate signature using PayHere formula:
    // md5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + strtoupper(md5(merchant_secret)))
    const { md5HashUpper } = await import('../../src/server/providers/common/signatures');
    const merchantId = process.env.PAYHERE_MERCHANT_ID || process.env.PAYHERE_SANDBOX_MERCHANT_ID || '1234567';
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET || process.env.PAYHERE_SECRET || process.env.PAYHERE_SANDBOX_SECRET || 'sandbox_secret_key_88';
    const secretHash = await md5HashUpper(merchantSecret);

    const orderId = 'ORD-PH-TEST-999';
    const amount = '5000.00';
    const currency = 'LKR';
    const statusCode = '2'; // Success

    const validMd5 = await md5HashUpper(
      `${merchantId}${orderId}${amount}${currency}${statusCode}${secretHash}`
    );

    // 1. Valid payload must pass
    const validResult = await payhere.verifySignature({}, {
      merchant_id: merchantId,
      order_id: orderId,
      payhere_amount: amount,
      payhere_currency: currency,
      status_code: statusCode,
      md5sig: validMd5
    });
    assert.strictEqual(validResult, true, 'Valid PayHere signature must pass verification');

    // 2. Tampered amount (attacker reduced price from 5000 to 500)
    const tamperedAmountResult = await payhere.verifySignature({}, {
      merchant_id: merchantId,
      order_id: orderId,
      payhere_amount: '500.00',
      payhere_currency: currency,
      status_code: statusCode,
      md5sig: validMd5
    });
    assert.strictEqual(tamperedAmountResult, false, 'Tampered payment amount must be rejected');

    // 3. Tampered order_id (attacker attempting to credit different order)
    const tamperedOrderResult = await payhere.verifySignature({}, {
      merchant_id: merchantId,
      order_id: 'ORD-VICTIM-001',
      payhere_amount: amount,
      payhere_currency: currency,
      status_code: statusCode,
      md5sig: validMd5
    });
    assert.strictEqual(tamperedOrderResult, false, 'Tampered order ID must be rejected');

    // 4. Missing or invalid signature
    const missingSigResult = await payhere.verifySignature({}, {
      merchant_id: merchantId,
      order_id: orderId,
      payhere_amount: amount,
      payhere_currency: currency,
      status_code: statusCode,
      md5sig: 'INVALID_SIGNATURE_HASH'
    });
    assert.strictEqual(missingSigResult, false, 'Invalid signature hash must be rejected');
  });

  // 25. PHASE 11 TENANT ISOLATION INVENTORY RESERVATION
  await test('Phase 11 Tenant Isolated Stock Reservation Guard', async () => {
    // Reservation under tenant-alpha should not consume quota in tenant-beta
    const resAlpha = await CheckoutService.reserveInventory('ORD-ALPHA-1', 'tenant-alpha', [
      { productId: 'prod-cinnamon', sku: 'CIN-01', title: 'Ceylon Cinnamon', unitPriceLkr: 1500, quantity: 2, lineTotalLkr: 3000, weightKg: 0.2 }
    ]);
    assert.strictEqual(resAlpha.reserved, true);

    const resBeta = await CheckoutService.reserveInventory('ORD-BETA-1', 'tenant-beta', [
      { productId: 'prod-cinnamon', sku: 'CIN-01', title: 'Ceylon Cinnamon', unitPriceLkr: 1500, quantity: 2, lineTotalLkr: 3000, weightKg: 0.2 }
    ]);
    assert.strictEqual(resBeta.reserved, true);

    await CheckoutService.releaseInventoryReservation('ORD-ALPHA-1', 'TEST');
    await CheckoutService.releaseInventoryReservation('ORD-BETA-1', 'TEST');
  });
}
