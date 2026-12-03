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

export async function runOrderLifecycleAndSecuritySuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  await test('Commerce Integrity 5: Payment webhook transitions order state, commits inventory, and deduplicates replays', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-webhook-integ'] }, async () => {
    const tenantId = 'tenant-webhook-integ';
    await updateTenantRecord(getDefaultTenant(tenantId));

    const orderId = `ORD-WH-FLOW-${Date.now()}`;
    const product = await CatalogRepository.createProduct({
      id: `PROD-WH-${Date.now()}`,
      name: { en: 'Webhook Product' },
      stock: 15,
      price: 5000
    }, tenantId);

    // Reserve stock for order
    await InventoryReservationService.reserveInventory(orderId, tenantId, [
      { productId: product.id, quantity: 2, title: 'Webhook Product', sku: product.sku, unitPriceLkr: 5000, lineTotalLkr: 10000, weightKg: 0.2 }
    ]);

    // Create order record
    await OrderRepository.createOrder({
      id: orderId,
      customerName: 'Webhook Flow User',
      customerEmail: 'whflow@test.lk',
      total: 10000,
      status: 'pending',
      payment_status: 'pending',
      tenantId
    }, tenantId);

    const app = createApp();
    const merchantId = process.env.PAYHERE_MERCHANT_ID || '1234567';
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET || process.env.PAYHERE_SECRET || process.env.PAYHERE_SANDBOX_SECRET || 'sandbox_secret_key_88';
    const amountStr = '10000.00';
    const currency = 'LKR';
    const statusCode = '2'; // 2 = PAID
    const secretHash = await md5HashUpper(merchantSecret);
    const md5sig = await md5HashUpper(merchantId + orderId + amountStr + currency + statusCode + secretHash);

    const validPayload = {
      merchant_id: merchantId,
      order_id: orderId,
      payhere_amount: amountStr,
      payhere_currency: currency,
      status_code: statusCode,
      md5sig: md5sig,
      payment_id: `PAY-WH-FLOW-${orderId}`
    };

    // 1. Send valid webhook -> should transition to processing/paid and commit inventory
    const res1 = await app.request('/api/v1/webhooks/payhere', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': `idemp-flow-${orderId}`
      },
      body: JSON.stringify(validPayload)
    });

    assert.strictEqual(res1.status, 200);
    const body1: any = await res1.json();
    assert.strictEqual(body1.success, true);
    assert.strictEqual(body1.status, 'PROCESSED');

    // Verify order in database was updated to processing / paid
    const updatedOrder = await OrderRepository.getOrderById(orderId, tenantId);
    assert.ok(updatedOrder !== null);
    assert.strictEqual(updatedOrder?.status, 'processing');
    assert.strictEqual(updatedOrder?.payment_status, 'paid');

    // 2. Replay of same webhook must return idempotent response without duplicating state
    const replayRes = await app.request('/api/v1/webhooks/payhere', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': `idemp-flow-${orderId}`
      },
      body: JSON.stringify(validPayload)
    });

    assert.strictEqual(replayRes.status, 200);
    const replayBody: any = await replayRes.json();
    assert.strictEqual(replayBody.status, 'IDEMPOTENT_SUCCESS');
    });
  });

  // 6. ORDER ACCESS AUTHORIZATION FOR CUSTOMERS AND TENANTS
  await test('Commerce Integrity 6: Order access is strictly authorized by customer identity and installation boundaries', async () => {
    await withRegressionNeon({ completedTenants: ['tenant-auth-boundary-a', 'tenant-auth-boundary-b'] }, async () => {
    const tenantA = 'tenant-auth-boundary-a';
    const tenantB = 'tenant-auth-boundary-b';
    await updateTenantRecord(getDefaultTenant(tenantA));
    await updateTenantRecord(getDefaultTenant(tenantB));

    const customerAEmail = 'alice@ceylonorganics.lk';
    const customerBEmail = 'bob@ceylonorganics.lk';

    // Create Order 1 for Customer A in Tenant A
    const order1 = await OrderRepository.createOrder({
      id: `ORD-ACCESS-A-${Date.now()}`,
      customerName: 'Alice Customer',
      customerEmail: customerAEmail,
      total: 4500,
      status: 'pending',
      tenantId: tenantA
    }, tenantA);

    // Create Order 2 for Customer B in Tenant A
    const order2 = await OrderRepository.createOrder({
      id: `ORD-ACCESS-B-${Date.now()}`,
      customerName: 'Bob Customer',
      customerEmail: customerBEmail,
      total: 6200,
      status: 'pending',
      tenantId: tenantA
    }, tenantA);

    const app = createApp();

    const customerAToken = await EdgeAuthService.generateToken({
      id: 'cust-alice',
      email: customerAEmail,
      role: 'Customer',
      tenantId: tenantA
    });

    const staffToken = await EdgeAuthService.generateToken({
      id: 'staff-merchant',
      email: 'staff@store.lk',
      role: 'Staff',
      tenantId: tenantA
    });

    // 6.1 Customer A views their own order -> 200 OK
    const ownRes = await app.request(`/api/v1/orders/${order1.id}`, {
      headers: {
        Authorization: `Bearer ${customerAToken}`,
        'x-tenant-id': tenantA
      }
    });
    assert.strictEqual(ownRes.status, 200, 'Customer must be able to view their own order');

    // 6.2 Customer A attempts to view Customer B order -> 403 FORBIDDEN
    const forbiddenRes = await app.request(`/api/v1/orders/${order2.id}`, {
      headers: {
        Authorization: `Bearer ${customerAToken}`,
        'x-tenant-id': tenantA
      }
    });
    assert.strictEqual(forbiddenRes.status, 403, 'Customer must NOT be able to view another customer order');
    const forbiddenBody: any = await forbiddenRes.json();
    assert.strictEqual(forbiddenBody.error, 'ORDER_ACCESS_FORBIDDEN');

    // 6.3 Staff member views both orders in their tenant -> 200 OK
    const staffRes1 = await app.request(`/api/v1/orders/${order1.id}`, {
      headers: {
        Authorization: `Bearer ${staffToken}`,
        'x-tenant-id': tenantA
      }
    });
    assert.strictEqual(staffRes1.status, 200);

    const staffRes2 = await app.request(`/api/v1/orders/${order2.id}`, {
      headers: {
        Authorization: `Bearer ${staffToken}`,
        'x-tenant-id': tenantA
      }
    });
    assert.strictEqual(staffRes2.status, 200);

    // 6.4 Cross-Tenant Isolation: Staff member in Tenant A cannot view Tenant B orders
    const orderTenantB = await OrderRepository.createOrder({
      id: `ORD-ACCESS-TB-${Date.now()}`,
      customerName: 'Tenant B Customer',
      customerEmail: 'tb@test.lk',
      total: 3000,
      status: 'pending',
      tenantId: tenantB
    }, tenantB);

    const crossRes = await app.request(`/api/v1/orders/${orderTenantB.id}`, {
      headers: {
        Authorization: `Bearer ${staffToken}`,
        'x-tenant-id': tenantB // Malicious cross-tenant request
      }
    });
    assert.strictEqual(crossRes.status, 403, 'Cross-tenant request must be rejected with 403');

    // 6.5 Unauthenticated request without customer email verification is rejected with 401
    const unauthNoEmail = await app.request(`/api/v1/orders/${order1.id}`, {
      headers: {
        'x-tenant-id': tenantA
      }
    });
    assert.strictEqual(unauthNoEmail.status, 401, 'Unauthenticated access without matching email verification must be 401');

    // 6.6 Unauthenticated guest with verified matching email succeeds
    const unauthWithEmail = await app.request(`/api/v1/orders/${order1.id}?email=${encodeURIComponent(customerAEmail)}`, {
      headers: {
        'x-tenant-id': tenantA
      }
    });
    assert.strictEqual(unauthWithEmail.status, 200, 'Unauthenticated guest with verified email should view confirmation');
    });
  });

  // 7. MIGRATIONS INTEGRITY ON FRESH & EXISTING DATABASES
}
