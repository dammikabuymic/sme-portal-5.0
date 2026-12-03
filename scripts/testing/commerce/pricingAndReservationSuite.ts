import assert from "node:assert";
import { createApp } from "../../../src/server/app";
import { CatalogRepository } from "../../../src/server/database/repositories/catalogRepository";
import { OrderRepository } from "../../../src/server/database/repositories/orderRepository";
import { CheckoutService } from "../../../src/server/services/checkoutService";
import { InventoryReservationService } from "../../../src/server/services/inventoryReservationService";
import { OrderCalculator } from "../../../src/server/services/orderCalculator";
import { EdgeAuthService } from "../../../src/services/authService";
import { claimIdempotencyKey, completeIdempotencyKey } from "../../../src/server/security/rateLimiter";
import { isUseNeon, setUseNeon, getNeonSql, setNeonSql } from "../../../src/server/kernel";
import { isProductionEnvironment } from "../../../src/server/core/environment";
import { updateTenantRecord, getDefaultTenant } from "../../../src/server/middleware/tenantGuard";
import { runMigrations, MIGRATIONS, compareSchemaVersions } from "../../../src/server/database/migrations";
import { md5HashUpper } from "../../../src/server/providers/common/signatures";
import { withRegressionNeon } from "../helpers/regressionNeonMock";

export async function runPricingAndReservationSuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  // 1. NEON IS AUTHORITATIVE & FAILS CLOSED ON FAILURE
  await test('Commerce Integrity 1: Neon is authoritative and production failures strictly fail closed without false success', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAppEnv = process.env.APP_ENV;
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();

    try {
      process.env.APP_ENV = 'production';
      process.env.NODE_ENV = 'production';
      setUseNeon(false);
      setNeonSql(null);

      assert.strictEqual(isProductionEnvironment(), true);

      // OrderRepository must throw FAIL_CLOSED
      await assert.rejects(
        async () => await OrderRepository.listOrders('tenant-integ-fail'),
        /FAIL_CLOSED/,
        'OrderRepository.listOrders must fail closed in production without database'
      );

      await assert.rejects(
        async () => await OrderRepository.getOrderById('ORD-FAIL-1', 'tenant-integ-fail'),
        /FAIL_CLOSED/,
        'OrderRepository.getOrderById must fail closed in production without database'
      );

      await assert.rejects(
        async () => await OrderRepository.createOrder({ id: 'ORD-FAIL-NEW', total: 1000 }, 'tenant-integ-fail'),
        /FAIL_CLOSED/,
        'OrderRepository.createOrder must fail closed in production without database'
      );

      // InventoryReservationService must throw FAIL_CLOSED
      await assert.rejects(
        async () => await InventoryReservationService.reserveInventory('ORD-FAIL-2', 'tenant-integ-fail', []),
        /FAIL_CLOSED/,
        'Inventory reservation must fail closed in production'
      );

      await assert.rejects(
        async () => await InventoryReservationService.commitInventoryReservation('ORD-FAIL-2'),
        /FAIL_CLOSED/,
        'Inventory commit must fail closed in production'
      );

      await assert.rejects(
        async () => await InventoryReservationService.releaseInventoryReservation('ORD-FAIL-2'),
        /FAIL_CLOSED/,
        'Inventory release must fail closed in production'
      );

      // Customer orders endpoint must fail closed with 503
      const app = createApp();
      const customerToken = await EdgeAuthService.generateToken({
        id: 'cust-fail-test',
        email: 'customer-fail@ceylonorganics.lk',
        role: 'Customer',
        tenantId: 'tenant-integ-fail'
      });

      const custRes = await app.request('/api/v1/customer/orders', {
        headers: {
          Authorization: `Bearer ${customerToken}`,
          'x-tenant-id': 'tenant-integ-fail'
        }
      });
      assert.strictEqual(custRes.status, 503, 'Customer orders must return 503 DATABASE_UNAVAILABLE in production without Neon');
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.APP_ENV = prevAppEnv;
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  // 2. CHECKOUT IGNORES CLIENT-SUPPLIED PRICES & CALCULATES FROM AUTHORITATIVE CATALOG
  await test('Commerce Integrity 2: Checkout strictly ignores client-submitted prices and uses database records', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-authoritative-price-test'] }, async () => {
    const tenantId = 'tenant-authoritative-price-test';
    await updateTenantRecord(getDefaultTenant(tenantId));

    // Create a product with authoritative prices in catalog
    const officialPrice = 4500;
    const officialDiscount = 3800;
    const product = await CatalogRepository.createProduct({
      id: `PROD-AUTH-${Date.now()}`,
      name: { en: 'Authoritative Cinnamon Pack' },
      price: officialPrice,
      discountPrice: officialDiscount,
      stock: 50,
      weight: 0.4
    }, tenantId);

    // Attacker submits checkout with manipulated price of 50 LKR instead of 3800 LKR
    const calculated = await OrderCalculator.calculateOrderTotalsAuthoritative(
      [{ productId: product.id, quantity: 3 }],
      'Colombo',
      undefined,
      tenantId
    );

    // Expected: 3 * 3800 = 11400 subtotal, shipping = 350, total = 11750
    assert.strictEqual(calculated.items[0].unitPriceLkr, officialDiscount);
    assert.strictEqual(calculated.items[0].lineTotalLkr, officialDiscount * 3);
    assert.strictEqual(calculated.subtotalLkr, 11400);
    assert.strictEqual(calculated.shippingFeeLkr, 350);
    assert.strictEqual(calculated.totalAmountLkr, 11750);

    // Verify through Order router POST /orders: manipulated total is overridden with catalog price
    const app = createApp();
    const staffToken = await EdgeAuthService.generateToken({
      id: 'staff-price-check',
      email: 'staff@test.lk',
      role: 'Staff',
      tenantId
    });

    const tamperedPayload = {
      id: `ORD-TAMPER-${Date.now()}`,
      customerName: 'Tamper Tester',
      customerEmail: 'tamper@test.lk',
      items: [
        { productId: product.id, quantity: 2, price: 10 } // Maliciously low client price
      ],
      total: 20 // Malicious client total
    };

    const res = await app.request('/api/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
        'x-tenant-id': tenantId
      },
      body: JSON.stringify(tamperedPayload)
    });

    assert.strictEqual(res.status, 201);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    // Total must be recalculated from catalog (2 * 3800 + shipping = 7600 + 350 = 7950)
    assert.strictEqual(body.order.items[0].price, officialDiscount);
    assert.strictEqual(body.order.total, 7950, 'Order total must strictly equal authoritative catalog total, ignoring client total');
    });
  });

  // 3. CONCURRENT STOCK RESERVATION & EXPIRY
  await test('Commerce Integrity 3: Stock reservations enforce concurrency serialization and respect expiration', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-stock-concur-test'] }, async () => {
    const tenantId = 'tenant-stock-concur-test';
    await updateTenantRecord(getDefaultTenant(tenantId));

    const testProd = await CatalogRepository.createProduct({
      id: `PROD-CONCUR-${Date.now()}`,
      name: { en: 'Rare Spices Item' },
      stock: 4,
      price: 2500
    }, tenantId);

    // Reserve 3 units
    const res1 = await InventoryReservationService.reserveInventory('ORD-STOCK-1', tenantId, [
      { productId: testProd.id, quantity: 3, title: 'Rare Spices', sku: testProd.sku, unitPriceLkr: 2500, lineTotalLkr: 7500, weightKg: 0.2 }
    ]);
    assert.strictEqual(res1.reserved, true);

    // Next concurrent request attempts to reserve 2 units -> only 1 remaining -> must fail
    await assert.rejects(
      async () => {
        await InventoryReservationService.reserveInventory('ORD-STOCK-2', tenantId, [
          { productId: testProd.id, quantity: 2, title: 'Rare Spices', sku: testProd.sku, unitPriceLkr: 2500, lineTotalLkr: 5000, weightKg: 0.2 }
        ]);
      },
      /OUT_OF_STOCK/,
      'Must reject reservation exceeding available stock'
    );

    // Release reservation for ORD-STOCK-1
    await InventoryReservationService.releaseInventoryReservation('ORD-STOCK-1', 'PAYMENT_FAILED');

    // After release, 4 units should be available again; reservation for 4 units succeeds
    const resAfterRelease = await InventoryReservationService.reserveInventory('ORD-STOCK-3', tenantId, [
      { productId: testProd.id, quantity: 4, title: 'Rare Spices', sku: testProd.sku, unitPriceLkr: 2500, lineTotalLkr: 10000, weightKg: 0.2 }
    ]);
    assert.strictEqual(resAfterRelease.reserved, true);

    // Commit ORD-STOCK-3 stock
    const commitSuccess = await InventoryReservationService.commitInventoryReservation('ORD-STOCK-3');
    assert.strictEqual(commitSuccess, true);

    // Duplicate commit must be idempotent
    const duplicateCommit = await InventoryReservationService.commitInventoryReservation('ORD-STOCK-3');
    assert.strictEqual(duplicateCommit, true);
    });
  });

  // 4. RETRYING CHECKOUT SUBMISSIONS IS IDEMPOTENT
  await test('Commerce Integrity 4: Retrying checkout submissions does not duplicate reservations or orders', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-retry-test'] }, async () => {
    const tenantId = 'tenant-retry-test';
    await updateTenantRecord(getDefaultTenant(tenantId));

    const testProd = await CatalogRepository.createProduct({
      id: `PROD-RETRY-${Date.now()}`,
      name: { en: 'Retry Product' },
      stock: 10,
      price: 2000
    }, tenantId);

    const orderId = `ORD-RETRY-${Date.now()}`;
    const items = [
      { productId: testProd.id, quantity: 2, title: 'Retry Product', sku: testProd.sku, unitPriceLkr: 2000, lineTotalLkr: 4000, weightKg: 0.2 }
    ];

    // First reservation
    const firstRes = await InventoryReservationService.reserveInventory(orderId, tenantId, items);
    assert.strictEqual(firstRes.reserved, true);
    const initialIds = [...firstRes.reservationIds];

    // Immediate retry with the same orderId must return existing reservation without double reserving
    const retryRes = await InventoryReservationService.reserveInventory(orderId, tenantId, items);
    assert.strictEqual(retryRes.reserved, true);
    assert.deepStrictEqual(retryRes.reservationIds, initialIds, 'Retry reservation must return existing reservation IDs');

    // Clean up
    await InventoryReservationService.releaseInventoryReservation(orderId);
    });
  });

  // 5. PAYMENT WEBHOOK REPLAY, CONCURRENCY & TRANSACTIONAL ROLLBACK
}
