import { Hono } from 'hono';
import { EdgeAuthService } from '../../../services/authService';
import {
  registerOrUpdateBankSlip,
  getAuthoritativeOrderWithSlips,
  hasPaymentVerifyPermission
} from '../../services/bankSlipService';
import { rateLimit } from '../../security/rateLimiter';
import {
  resolveTenantOnboardingState,
  resolveStrictCallerTenant
} from '../../middleware/tenantGuard';

export const requirePaymentVerifyRole = () => async (c: any, next: any) => {
  const user = (typeof c.get === 'function') ? (c.get('user') || c.get('jwtPayload')) : undefined;
  if (!user || (!user.id && !user.email)) {
    return c.json({ error: 'UNAUTHORIZED', message: 'Authentication required.' }, 401);
  }
  if (user.role === 'SuperAdmin') {
    return c.json({
      success: false,
      code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
      error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
      message: 'Access denied: SuperAdmin cannot perform merchant payment operations.'
    }, 403);
  }
  if (!hasPaymentVerifyPermission(user.role)) {
    return c.json({
      success: false,
      code: 'FORBIDDEN',
      error: 'FORBIDDEN',
      message: 'Insufficient privileges: payment:verify privilege required.'
    }, 403);
  }
  return await next();
};

export function registerBankSlipCustomerRoutes(router: Hono<any>): void {
  // 1. Customer / Staff: Register or re-submit bank deposit slip metadata
  router.post(
    '/commercial/bank-slip',
    EdgeAuthService.middleware(),
    rateLimit({ limit: 30, windowSeconds: 60, keyPrefix: 'rl:bankslip' }),
    async (c: any) => {
      const user = c.get('user');
      if (!user || (!user.id && !user.email)) {
        return c.json({ error: 'UNAUTHORIZED', message: 'Authentication required.' }, 401);
      }
      if (user.role === 'SuperAdmin') {
        return c.json({
          success: false,
          code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
          error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
          message: 'Access denied: SuperAdmin cannot register bank slips.'
        }, 403);
      }

      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'INVALID_JSON', message: 'Invalid request JSON body.' }, 400);
      }

      let resolvedCallerTenant = user.tenantId;
      try {
        const resolved = resolveStrictCallerTenant({
          user,
          headerTenant: c.req.header('x-tenant-id'),
          queryTenant: c.req.query('tenantId'),
          bodyTenant: body?.tenantId
        });
        resolvedCallerTenant = resolved.tenantId;
      } catch (tenantErr: any) {
        return c.json({
          success: false,
          code: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
          error: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
          message: tenantErr.message
        }, (tenantErr.statusCode || tenantErr.status || 403) as any);
      }

      if (user.role !== 'SuperAdmin') {
        const onboardingResolution = await resolveTenantOnboardingState(resolvedCallerTenant);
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
            message: 'Store setup must be completed before submitting bank payment slips.'
          }, 403);
        }
      }

      if (!body.orderId || !body.referenceNo || body.amountLkr === undefined || !body.slipUrl) {
        return c.json({
          error: 'MISSING_FIELDS',
          message: 'orderId, referenceNo, amountLkr, and slipUrl are required.'
        }, 400);
      }

      try {
        const result = await registerOrUpdateBankSlip(
          {
            id: String(user.id || user.email),
            email: user.email,
            role: user.role,
            tenantId: user.tenantId
          },
          {
            orderId: String(body.orderId),
            uploadId: body.uploadId ? String(body.uploadId) : undefined,
            referenceNo: String(body.referenceNo),
            amountLkr: Number(body.amountLkr),
            slipUrl: String(body.slipUrl),
            cloudinaryPublicId: body.cloudinaryPublicId ? String(body.cloudinaryPublicId) : undefined,
            depositorName: body.depositorName ? String(body.depositorName) : (user.name || user.email || ''),
            depositDate: body.depositDate ? String(body.depositDate) : undefined,
            bankName: body.bankName ? String(body.bankName) : undefined,
            branchName: body.branchName ? String(body.branchName) : undefined,
            lastFourDigits: body.lastFourDigits ? String(body.lastFourDigits) : undefined,
            destinationAccount: body.destinationAccount ? String(body.destinationAccount) : undefined,
            notes: body.notes ? String(body.notes) : undefined,
            fileHash: body.fileHash ? String(body.fileHash) : undefined,
            resourceType: body.resourceType ? String(body.resourceType) : undefined,
            format: body.format ? String(body.format) : undefined,
            originalFilename: body.originalFilename ? String(body.originalFilename) : undefined,
            fileMimeType: body.fileMimeType ? String(body.fileMimeType) : undefined
          },
          { secrets: c.get('requestSecrets') || c.env }
        );

        return c.json(result, 200);
      } catch (err: any) {
        return c.json(
          {
            success: false,
            code: err.code || 'BANK_SLIP_REGISTRATION_FAILED',
            error: err.code || 'BANK_SLIP_REGISTRATION_FAILED',
            message: err.message || 'Unable to register bank deposit slip.'
          },
          (err.statusCode || err.status || 400) as any
        );
      }
    }
  );

  // 2. Authoritative Order + Slips + Payment Audit Summary (Admin/Customer)
  router.get('/commercial/orders/:id', EdgeAuthService.middleware(), async (c: any) => {
    const user = c.get('user');
    if (!user || (!user.id && !user.email)) {
      return c.json({ error: 'UNAUTHORIZED', message: 'Authentication required.' }, 401);
    }
    if (user.role === 'SuperAdmin') {
      return c.json({
        success: false,
        code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        message: 'Access denied: SuperAdmin cannot perform merchant or customer bank slip operations.'
      }, 403);
    }

    let resolvedCallerTenant = user.tenantId;
    try {
      const resolved = resolveStrictCallerTenant({
        user,
        headerTenant: c.req.header('x-tenant-id'),
        queryTenant: c.req.query('tenantId')
      });
      resolvedCallerTenant = resolved.tenantId;
    } catch (tenantErr: any) {
      return c.json({
        success: false,
        code: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
        error: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
        message: tenantErr.message
      }, (tenantErr.statusCode || tenantErr.status || 403) as any);
    }

    if (user.role !== 'SuperAdmin') {
      const onboardingResolution = await resolveTenantOnboardingState(resolvedCallerTenant);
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
          message: 'Store setup must be completed before viewing order payment details.'
        }, 403);
      }
    }

    const orderId = c.req.param('id');
    try {
      const data = await getAuthoritativeOrderWithSlips(orderId, {
        id: String(user.id || user.email),
        email: user.email,
        role: user.role,
        tenantId: user.tenantId
      });
      return c.json({ success: true, ...data }, 200);
    } catch (err: any) {
      return c.json(
        {
          success: false,
          code: err.code || 'ORDER_FETCH_FAILED',
          error: err.code || 'ORDER_FETCH_FAILED',
          message: err.message
        },
        (err.statusCode || err.status || 400) as any
      );
    }
  });
}
