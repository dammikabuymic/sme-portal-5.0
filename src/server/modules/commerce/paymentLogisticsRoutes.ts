import { Hono } from 'hono';
import { globalProviderRegistry } from '../../providers/registry';
import { logSanitizedEvent, getNeonSql } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { HonoTenantEnv, getTenantFromDb, getDefaultTenant, resolveTenantOnboardingState, resolveStrictCallerTenant, rejectSuperAdminBusinessOp, optionalAuthIdentityMiddleware } from '../../middleware/tenantGuard';
import { generateOrderId, generatePaymentId, generateShipmentId, resolveCanonicalTenantId } from '../../../utils/idGenerator';

export function registerPaymentLogisticsRoutes(router: Hono<HonoTenantEnv>): void {
  // List available payment & logistics providers
  router.get('/payments/providers', async (c) => {
    const paymentProviders = globalProviderRegistry.getAllPaymentProviders().map(p => ({
      id: p.id,
      name: p.name,
      configured: p.isConfigured(),
      capabilities: p.capabilities
    }));

    const logisticsProviders = globalProviderRegistry.getAllLogisticsProviders().map(l => ({
      id: l.id,
      name: l.name,
      configured: l.isConfigured(),
      capabilities: l.capabilities
    }));

    return c.json({
      success: true,
      paymentProviders,
      logisticsProviders
    }, 200);
  });

  // Server-Authoritative Payment Initialization
  router.post(
    '/payments/create',
    optionalAuthIdentityMiddleware,
    rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant payment operations.'),
    async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch (e) {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid payload.' }, 400);
    }

    const { providerId, orderId, amount, currency, customerName, customerEmail, customerPhone, itemsDescription, tenantId: bodyTenantId } = body;
    if (!orderId || !amount || !providerId) {
      return c.json({ error: 'MISSING_FIELDS', message: 'providerId, orderId, and amount are required.' }, 400);
    }

    const authUser: any = (typeof (c as any).get === 'function') ? ((c as any).get('jwtPayload') || (c as any).get('user')) : undefined;
    let tenantId: string;
    try {
      const resolved = resolveStrictCallerTenant({
        user: authUser,
        headerTenant: c.req.header('x-tenant-id'),
        queryTenant: c.req.query('tenantId'),
        bodyTenant: bodyTenantId
      });
      tenantId = resolveCanonicalTenantId(resolved.tenantId);
    } catch (err: any) {
      const status = (err.statusCode || err.status || 403) as any;
      const code = err.code || 'CROSS_TENANT_FORBIDDEN';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }

    const onboardingResolution = await resolveTenantOnboardingState(tenantId);
    if (onboardingResolution.unavailable) {
      return c.json({
        success: false,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        error: 'ONBOARDING_STATUS_UNAVAILABLE',
        reason: onboardingResolution.reason,
        message: onboardingResolution.message
      }, 503);
    }
    if (!onboardingResolution.completed) {
      return c.json({
        success: false,
        code: 'STORE_SETUP_REQUIRED',
        error: 'STORE_SETUP_REQUIRED',
        reason: onboardingResolution.reason,
        message: 'Store setup must be completed before initiating payments.'
      }, 403);
    }

    const tenant = (await getTenantFromDb(tenantId)) || (isProductionEnvironment() ? null : getDefaultTenant(tenantId));
    if (!tenant) {
      return c.json({ error: 'INVALID_TENANT', message: `Tenant '${tenantId}' does not exist or is inactive.` }, 404);
    }

    if (tenant.planType === 'free_trial' && new Date() > new Date(tenant.trialEndsAt)) {
      return c.json({ error: 'TRIAL_EXPIRED', message: 'Your free trial has ended. Please upgrade.' }, 402);
    }

    const isOnlineIpg = ['payhere', 'webxpay', 'genie', 'koko'].includes(providerId.toLowerCase());
    if (isOnlineIpg && !tenant.features.onlineIpga) {
      return c.json({
        error: 'FEATURE_LOCKED',
        message: `Online payment gateway '${providerId}' is locked under your current subscription plan (${tenant.planType}). Please upgrade to unlock.`
      }, 403);
    }

    if (!tenant.allowedPaymentMethods.map(m => m.toLowerCase()).includes(providerId.toLowerCase())) {
      return c.json({
        error: 'FEATURE_LOCKED',
        message: `Payment method '${providerId}' is not permitted under your current subscription plan (${tenant.planType}). Allowed: ${tenant.allowedPaymentMethods.join(', ')}`
      }, 403);
    }

    const provider = globalProviderRegistry.getPaymentProvider(providerId);
    if (!provider) {
      return c.json({ error: 'PROVIDER_NOT_FOUND', message: `Payment provider '${providerId}' is not registered.` }, 404);
    }

    const host = c.req.header('host') || 'localhost:3000';
    const proto = c.req.header('x-forwarded-proto') || 'https';
    const baseUrl = `${proto}://${host}`;

    const initResult = await provider.initializePayment({
      orderId,
      amount: Number(amount),
      currency: currency || 'LKR',
      customerName: customerName || 'Valued Customer',
      customerEmail: customerEmail || 'customer@ceylonorganics.lk',
      customerPhone,
      itemsDescription: itemsDescription || 'Ceylon Organics Order',
      returnUrl: `${baseUrl}/checkout/success?order_id=${orderId}`,
      cancelUrl: `${baseUrl}/checkout/cancel?order_id=${orderId}`,
      notifyUrl: `${baseUrl}/api/v1/webhooks/${providerId}`
    });

    // Save initial state to Neon PostgreSQL if available
    const sql = getNeonSql();
    if (sql) {
      try {
        const payId = generatePaymentId(providerId);
        const canonicalTenantId = resolveCanonicalTenantId(tenantId);
        await sql`
          INSERT INTO payments (id, payment_id, order_id, tenant_id, provider, amount, currency, normalized_status, idempotency_key)
          VALUES (${payId}, ${payId}, ${orderId}, ${canonicalTenantId}, ${providerId}, ${amount}, ${currency || 'LKR'}, 'CREATED', ${initResult.paymentId});
        `;
      } catch (err: any) {
        // Fallback
      }
    }

    logSanitizedEvent('info', 'payment_created', `Payment initialization requested for order ${orderId} via ${providerId}`, {
      orderId,
      providerId,
      amount
    });

    return c.json(initResult, 200);
  });

  // Shipping Rate Calculation
  router.post(
    '/shipments/rate',
    optionalAuthIdentityMiddleware,
    rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant shipment rate operations.'),
    async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch (e) {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid payload.' }, 400);
    }

    const { providerId, destinationDistrict, weightKg, isCod, declaredValueLkr, tenantId: bodyTenantId } = body;
    const authUser: any = (typeof (c as any).get === 'function') ? ((c as any).get('jwtPayload') || (c as any).get('user')) : undefined;
    let tenantId: string;
    try {
      const resolved = resolveStrictCallerTenant({
        user: authUser,
        headerTenant: c.req.header('x-tenant-id'),
        queryTenant: c.req.query('tenantId'),
        bodyTenant: bodyTenantId
      });
      tenantId = resolveCanonicalTenantId(resolved.tenantId);
    } catch (err: any) {
      const status = (err.statusCode || err.status || 403) as any;
      const code = err.code || 'CROSS_TENANT_FORBIDDEN';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }

    const onboardingResolution = await resolveTenantOnboardingState(tenantId);
    if (onboardingResolution.unavailable) {
      return c.json({
        success: false,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        error: 'ONBOARDING_STATUS_UNAVAILABLE',
        reason: onboardingResolution.reason,
        message: onboardingResolution.message
      }, 503);
    }
    if (!onboardingResolution.completed) {
      return c.json({
        success: false,
        code: 'STORE_SETUP_REQUIRED',
        error: 'STORE_SETUP_REQUIRED',
        reason: onboardingResolution.reason,
        message: 'Store setup must be completed before calculating shipping rates.'
      }, 403);
    }

    const tenant = (await getTenantFromDb(tenantId)) || (isProductionEnvironment() ? null : getDefaultTenant(tenantId));
    if (!tenant) {
      return c.json({ error: 'INVALID_TENANT', message: `Tenant '${tenantId}' does not exist or is inactive.` }, 404);
    }
    if (tenant.planType === 'free_trial' && new Date() > new Date(tenant.trialEndsAt)) {
      return c.json({ error: 'TRIAL_EXPIRED', message: 'Your free trial has ended. Please upgrade.' }, 402);
    }

    const requestedCourier = (providerId || 'koombiyo').toLowerCase();
    if (providerId && !tenant.allowedCouriers.map(cr => cr.toLowerCase()).includes(requestedCourier)) {
      return c.json({
        error: 'FEATURE_LOCKED',
        message: `Logistics provider '${providerId}' is not permitted under your current subscription plan (${tenant.planType}). Allowed: ${tenant.allowedCouriers.join(', ')}`
      }, 403);
    }

    const provider = globalProviderRegistry.getLogisticsProvider(providerId || 'slpost');
    if (!provider) {
      return c.json({ error: 'PROVIDER_NOT_FOUND', message: 'Logistics provider not found.' }, 404);
    }

    const rateResult = await provider.calculateRate({
      originDistrict: 'Colombo',
      destinationDistrict: destinationDistrict || 'Colombo',
      weightKg: Number(weightKg || 1),
      isCod: !!isCod,
      declaredValueLkr: Number(declaredValueLkr || 0)
    });

    return c.json(rateResult, 200);
  });

  // Shipment Creation
  router.post(
    '/shipments/create',
    optionalAuthIdentityMiddleware,
    rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant shipment operations.'),
    async (c) => {
    let body: any = {};
    try {
      body = await c.req.json();
    } catch (e) {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid payload.' }, 400);
    }

    const { providerId, orderId, customerName, customerAddress, customerPhone, destinationDistrict, weightKg, isCod, codAmountLkr, tenantId: bodyTenantId } = body;
    const authUserCreate: any = (typeof (c as any).get === 'function') ? ((c as any).get('jwtPayload') || (c as any).get('user')) : undefined;
    let tenantId: string;
    try {
      const resolved = resolveStrictCallerTenant({
        user: authUserCreate,
        headerTenant: c.req.header('x-tenant-id'),
        queryTenant: c.req.query('tenantId'),
        bodyTenant: bodyTenantId
      });
      tenantId = resolveCanonicalTenantId(resolved.tenantId);
    } catch (err: any) {
      const status = (err.statusCode || err.status || 403) as any;
      const code = err.code || 'CROSS_TENANT_FORBIDDEN';
      return c.json({ success: false, code, error: code, message: err.message }, status);
    }

    const onboardingResolution = await resolveTenantOnboardingState(tenantId);
    if (onboardingResolution.unavailable) {
      return c.json({
        success: false,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        error: 'ONBOARDING_STATUS_UNAVAILABLE',
        reason: onboardingResolution.reason,
        message: onboardingResolution.message
      }, 503);
    }
    if (!onboardingResolution.completed) {
      return c.json({
        success: false,
        code: 'STORE_SETUP_REQUIRED',
        error: 'STORE_SETUP_REQUIRED',
        reason: onboardingResolution.reason,
        message: 'Store setup must be completed before creating shipments.'
      }, 403);
    }

    const tenant = (await getTenantFromDb(tenantId)) || (isProductionEnvironment() ? null : getDefaultTenant(tenantId));
    if (!tenant) {
      return c.json({ error: 'INVALID_TENANT', message: `Tenant '${tenantId}' does not exist or is inactive.` }, 404);
    }
    if (tenant.planType === 'free_trial' && new Date() > new Date(tenant.trialEndsAt)) {
      return c.json({ error: 'TRIAL_EXPIRED', message: 'Your free trial has ended. Please upgrade.' }, 402);
    }

    const requestedCourier = (providerId || 'koombiyo').toLowerCase();
    if (providerId && !tenant.allowedCouriers.map(cr => cr.toLowerCase()).includes(requestedCourier)) {
      return c.json({
        error: 'FEATURE_LOCKED',
        message: `Logistics provider '${providerId}' is not permitted under your current subscription plan (${tenant.planType}). Allowed: ${tenant.allowedCouriers.join(', ')}`
      }, 403);
    }

    const provider = globalProviderRegistry.getLogisticsProvider(providerId || 'slpost');
    if (!provider) {
      return c.json({ error: 'PROVIDER_NOT_FOUND', message: 'Logistics provider not found.' }, 404);
    }

    const shipmentResult = await provider.createShipment({
      orderId: orderId || generateOrderId(),
      customerName: customerName || 'Customer',
      customerAddress: customerAddress || 'Colombo 03',
      customerPhone: customerPhone || '0770000000',
      destinationDistrict: destinationDistrict || 'Colombo',
      weightKg: Number(weightKg || 1),
      isCod: !!isCod,
      codAmountLkr: Number(codAmountLkr || 0),
      itemsSummary: 'Ceylon Organic Superfoods'
    });

    // Save shipment to Neon PostgreSQL if available
    const sql = getNeonSql();
    if (sql && shipmentResult.success) {
      try {
        const shipId = generateShipmentId(provider.id);
        const canonicalTenantId = resolveCanonicalTenantId(tenantId);
        await sql`
          INSERT INTO shipments (id, shipment_id, order_id, tenant_id, provider, tracking_number, tracking_url, status, is_cod, cod_amount_lkr, label_url)
          VALUES (${shipId}, ${shipId}, ${orderId}, ${canonicalTenantId}, ${provider.id}, ${shipmentResult.trackingNumber}, ${shipmentResult.trackingUrl}, ${shipmentResult.status}, ${!!isCod}, ${Number(codAmountLkr || 0)}, ${shipmentResult.labelUrl || null});
        `;
      } catch (err: any) {
        // Fallback
      }
    }

    return c.json(shipmentResult, 200);
  });
}
