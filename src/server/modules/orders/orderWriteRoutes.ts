import { Hono } from 'hono';
import { OrderRepository } from '../../database/repositories/orderRepository';
import { EdgeAuthService } from '../../../services/authService';
import {
  tenantContextMiddleware,
  requireOnboardingCompleted,
  rejectSuperAdminBusinessOp,
  optionalAuthIdentityMiddleware,
  TenantContext,
  HonoTenantEnv
} from '../../middleware/tenantGuard';
import { OrderCalculator } from '../../services/orderCalculator';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';

export function registerOrderWriteRoutes(router: Hono<HonoTenantEnv>): void {
  // POST /orders - Create order authoritatively in PostgreSQL (ignoring client-submitted prices)
  router.post('/orders', optionalAuthIdentityMiddleware, rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant order operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid order JSON payload.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;
    const headerTenant = c.req.header('x-tenant-id');
    if (body.tenantId && headerTenant && resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(headerTenant)) {
      return c.json({
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Header tenant ID and payload tenant ID conflict.'
      }, 403);
    }
    if (body.tenantId && resolveCanonicalTenantId(body.tenantId) !== resolveCanonicalTenantId(tenant.id)) {
      return c.json({
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: You cannot create orders for another merchant tenant.'
      }, 403);
    }

    // Enforce plan entitlement on payment method
    const paymentMethod = (body.paymentMethod || 'cod').toLowerCase();
    const standardAllowed = ['cod', 'bank_transfer', 'call_to_order'];
    if (!standardAllowed.includes(paymentMethod) && !tenant.allowedPaymentMethods.map(m => m.toLowerCase()).includes(paymentMethod)) {
      return c.json({
        error: 'FEATURE_LOCKED',
        message: `Payment method '${body.paymentMethod || 'cod'}' is not permitted under your current subscription plan (${tenant.planType}). Please upgrade to unlock.`
      }, 403);
    }
    const isOnlineIpg = ['payhere', 'webxpay', 'genie', 'koko'].includes(paymentMethod);
    if (isOnlineIpg && !tenant.features.onlineIpga) {
      return c.json({
        error: 'FEATURE_LOCKED',
        message: `Online payment gateway '${paymentMethod}' is locked under your current subscription plan (${tenant.planType}). Please upgrade to unlock.`
      }, 403);
    }

    // Enforce plan entitlement on courier
    if (body.courier) {
      const courier = String(body.courier).toLowerCase();
      if (!tenant.allowedCouriers.map(cr => cr.toLowerCase()).includes(courier)) {
        return c.json({
          error: 'FEATURE_LOCKED',
          message: `Logistics provider '${body.courier}' is not permitted under your current subscription plan (${tenant.planType}). Allowed: ${tenant.allowedCouriers.join(', ')}`
        }, 403);
      }
    }

    try {
      if (Array.isArray(body.items) && body.items.length > 0) {
        try {
          const itemsInput = body.items.map((it: any) => ({
            productId: it.productId || it.id,
            quantity: Number(it.quantity) || 1,
            variantSku: it.variantSku || it.selectedVariantSku,
            selectedVariantSku: it.selectedVariantSku || it.variantSku,
            selectedVariantName: it.selectedVariantName
          }));
          const district = body.district || body.destinationDistrict || 'Colombo';
          const fulfillmentType = body.fulfillmentType || body.fulfillment_type || (String(body.shippingAddress || '').includes('[Store Pickup') ? 'pickup' : undefined);
          const calc = await OrderCalculator.calculateOrderTotalsAuthoritative(
            itemsInput,
            district,
            body.couponCode,
            tenant.id,
            { fulfillmentType }
          );
          body.total = calc.totalAmountLkr;
          body.shippingFee = calc.shippingFeeLkr;
          body.items = calc.items.map(i => ({
            id: i.productId,
            productId: i.productId,
            sku: i.sku,
            variantSku: i.variantSku,
            selectedVariantSku: i.variantSku,
            selectedVariantName: i.variantName,
            name: i.title,
            price: i.unitPriceLkr,
            unitPrice: i.unitPriceLkr,
            quantity: i.quantity,
            total: i.lineTotalLkr
          }));
        } catch (calcErr: any) {
          if (calcErr.message.includes('FAIL_CLOSED') || calcErr.message.includes('OUT_OF_STOCK')) {
            throw calcErr;
          }
        }
      }

      const createdOrder = await OrderRepository.createOrder({
        ...body,
        userId: (c.get('jwtPayload') as any)?.id || body.userId
      }, tenant.id);
      return c.json({
        success: true,
        message: 'Order created successfully in PostgreSQL database',
        order: createdOrder
      }, 201);
    } catch (err: any) {
      return c.json({
        success: false,
        code: err.code || 'ORDER_CREATION_FAILED',
        error: err.code || 'ORDER_CREATION_FAILED',
        message: err.message
      }, (err.statusCode || err.status || 500) as any);
    }
  });

  // PUT /orders/:id - Update order details (tracking, notes, courier)
  router.put('/orders/:id', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant order operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid order JSON payload.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;

    if (body.courier) {
      const courier = String(body.courier).toLowerCase();
      if (!tenant.allowedCouriers.map(cr => cr.toLowerCase()).includes(courier)) {
        return c.json({
          error: 'FEATURE_LOCKED',
          message: `Logistics provider '${body.courier}' is not permitted under your current subscription plan (${tenant.planType}). Allowed: ${tenant.allowedCouriers.join(', ')}`
        }, 403);
      }
    }

    try {
      const updated = await OrderRepository.updateOrder(id, body, tenant.id);
      return c.json({
        success: true,
        message: 'Order updated in PostgreSQL database',
        order: updated
      }, 200);
    } catch (err: any) {
      return c.json({
        success: false,
        code: err.code || 'ORDER_UPDATE_FAILED',
        error: err.code || 'ORDER_UPDATE_FAILED',
        message: err.message
      }, (err.statusCode || err.status || 500) as any);
    }
  });

  // PATCH /orders/:id/status - Update order status and fulfillment status with history log
  router.patch('/orders/:id/status', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant order operations.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid status JSON payload.' }, 400);
    }

    const { status, fulfillmentStatus, note } = body;
    if (!status && !fulfillmentStatus) {
      return c.json({ error: 'MISSING_STATUS', message: 'status or fulfillmentStatus is required.' }, 400);
    }

    const tenant = c.get('tenant') as TenantContext;
    try {
      const updated = await OrderRepository.updateOrderStatus(
        id,
        status || 'pending',
        fulfillmentStatus || 'pending_acceptance',
        tenant.id,
        note
      );

      return c.json({
        success: true,
        message: `Order '${id}' status updated to '${status}' in PostgreSQL`,
        order: updated
      }, 200);
    } catch (err: any) {
      return c.json({
        success: false,
        code: err.code || 'STATUS_UPDATE_FAILED',
        error: err.code || 'STATUS_UPDATE_FAILED',
        message: err.message
      }, (err.statusCode || err.status || 500) as any);
    }
  });
}
