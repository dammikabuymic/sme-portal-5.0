import { Context, Next } from 'hono';
import { CommercialPlan } from '../core/environment';
import { EdgeAuthService } from '../../services/authService';
import { resolveCanonicalTenantId } from '../../utils/idGenerator';
import {
  DEFAULT_FREE_TRIAL_FEATURES,
  getAllTenantsInStore,
  getDefaultTenant,
  getTenantFromDb,
  updateTenantRecord,
  type HonoTenantEnv,
  type TenantContext,
  type TenantFeatures
} from './tenantStore';
import {
  VALID_ONBOARDING_STATUSES,
  assertStoreOnboardingCompleted,
  clearTenantEntitlementCache,
  createOnboardingError,
  getTenantOnboardingStatus,
  invalidateTenantOnboardingCache,
  isOnboardingIncomplete,
  resolveTenantOnboardingState,
  type OnboardingResolutionReason,
  type OnboardingStatusError,
  type TenantOnboardingResolution,
  type TenantOnboardingStatus
} from './tenantOnboardingGuard';
import {
  resolveStrictCallerTenant,
  optionalAuthIdentityMiddleware,
  rejectSuperAdminBusinessOp,
  type StrictCallerTenantResolution
} from './tenantIdentityHelpers';

export {
  type TenantFeatures,
  type TenantContext,
  type HonoTenantEnv,
  DEFAULT_FREE_TRIAL_FEATURES,
  getDefaultTenant,
  getTenantFromDb,
  updateTenantRecord,
  getAllTenantsInStore,
  VALID_ONBOARDING_STATUSES,
  type TenantOnboardingStatus,
  type OnboardingResolutionReason,
  type TenantOnboardingResolution,
  isOnboardingIncomplete,
  resolveTenantOnboardingState,
  invalidateTenantOnboardingCache,
  clearTenantEntitlementCache,
  getTenantOnboardingStatus,
  type OnboardingStatusError,
  createOnboardingError,
  assertStoreOnboardingCompleted,
  type StrictCallerTenantResolution,
  resolveStrictCallerTenant,
  optionalAuthIdentityMiddleware,
  rejectSuperAdminBusinessOp
};

/**
 * Hono Middleware Guard to enforce tenant context & trial expiration
 */
export async function tenantContextMiddleware(c: Context<HonoTenantEnv>, next: Next) {
  let tenantId = '';

  let authUser: any = (typeof (c as any).get === 'function') ? ((c as any).get('jwtPayload') || (c as any).get('user')) : undefined;
  if (!authUser) {
    let token: string | undefined;
    const authHeader = c.req.header('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      const cookieHeader = c.req.header('cookie') || '';
      const match = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
      if (match) {
        try {
          token = decodeURIComponent(match[1]);
        } catch {
          token = match[1];
        }
      }
    }
    if (token) {
      authUser = await EdgeAuthService.verifyToken(token);
    }
  }

  const clientHeaderTenant = c.req.header('x-tenant-id');
  const clientQueryTenant = c.req.query('tenantId');
  if (clientHeaderTenant && clientQueryTenant && resolveCanonicalTenantId(clientHeaderTenant) !== resolveCanonicalTenantId(clientQueryTenant)) {
    return c.json({
      error: 'CROSS_TENANT_FORBIDDEN',
      message: 'Access denied: Header tenant ID and query parameter tenant ID conflict.'
    }, 403);
  }

  const clientSuppliedTenant = clientHeaderTenant || clientQueryTenant;

  if (authUser) {
    if (authUser.role === 'SuperAdmin') {
      tenantId = clientSuppliedTenant || authUser.tenantId || 'default-tenant';
    } else {
      const tokenTenant = authUser.tenantId;
      if (!tokenTenant) {
        return c.json({
          error: 'INVALID_TENANT_CREDENTIALS',
          message: 'Access denied: Authenticated token is missing a valid merchant tenant identifier.'
        }, 403);
      }
      if (clientSuppliedTenant && resolveCanonicalTenantId(clientSuppliedTenant) !== resolveCanonicalTenantId(tokenTenant)) {
        return c.json({
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Access denied: You cannot access or modify resources belonging to another merchant tenant.'
        }, 403);
      }
      tenantId = tokenTenant;
    }
    if (typeof (c as any).set === 'function') {
      (c as any).set('jwtPayload', authUser);
    }
  } else {
    if (!clientSuppliedTenant) {
      return c.json({
        error: 'MISSING_TENANT_IDENTIFIER',
        message: 'Access denied: Tenant identifier is required. Please provide a valid x-tenant-id header or tenantId parameter.'
      }, 400);
    }
    tenantId = clientSuppliedTenant;
  }

  const tenant = await getTenantFromDb(tenantId);
  if (!tenant) {
    return c.json({
      error: 'INVALID_TENANT',
      message: `Access denied: Tenant '${tenantId}' does not exist or is inactive.`
    }, 404);
  }

  if (tenant.planType === 'free_trial' && new Date() > new Date(tenant.trialEndsAt)) {
    return c.json({
      error: 'TRIAL_EXPIRED',
      message: 'Your 30-day free trial has ended. Please upgrade your subscription via the Super Admin Console.'
    }, 402);
  }

  if (typeof (c as any).set === 'function') {
    (c as any).set('tenant', tenant);
  }
  return await next();
}

export function requireFeature(featureKey: keyof TenantFeatures) {
  return async (c: Context<HonoTenantEnv>, next: Next) => {
    let tenant = (typeof (c as any).get === 'function') ? ((c as any).get('tenant') as TenantContext) : undefined;
    if (!tenant) {
      const clientHeaderTenant = c.req.header('x-tenant-id');
      const clientQueryTenant = c.req.query('tenantId');
      if (clientHeaderTenant && clientQueryTenant && resolveCanonicalTenantId(clientHeaderTenant) !== resolveCanonicalTenantId(clientQueryTenant)) {
        return c.json({
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Access denied: Conflicting tenant identifiers.'
        }, 403);
      }
      const tenantId = clientHeaderTenant || clientQueryTenant;
      if (!tenantId) {
        return c.json({
          error: 'MISSING_TENANT_IDENTIFIER',
          message: 'Tenant identifier is required.'
        }, 400);
      }
      const fetched = await getTenantFromDb(tenantId);
      if (!fetched) {
        return c.json({
          error: 'INVALID_TENANT',
          message: `Tenant '${tenantId}' not found.`
        }, 404);
      }
      tenant = fetched;
    }

    if (tenant.planType === 'free_trial' && new Date() > new Date(tenant.trialEndsAt)) {
      return c.json({
        error: 'TRIAL_EXPIRED',
        message: 'Your 30-day free trial has ended. Please upgrade your subscription.'
      }, 402);
    }

    if (!tenant.features || !tenant.features[featureKey]) {
      return c.json({
        error: 'FEATURE_LOCKED',
        message: `The capability '${featureKey}' is disabled in your current plan. Please upgrade to unlock.`
      }, 403);
    }
    return await next();
  };
}

export function requirePlan(minPlan: CommercialPlan) {
  const planWeights: Record<CommercialPlan, number> = {
    free_trial: 1,
    basic: 2,
    pro: 3,
    custom: 4,
  };
  return async (c: Context<HonoTenantEnv>, next: Next) => {
    let tenant = (typeof (c as any).get === 'function') ? ((c as any).get('tenant') as TenantContext) : undefined;
    if (!tenant) {
      const clientHeaderTenant = c.req.header('x-tenant-id');
      const clientQueryTenant = c.req.query('tenantId');
      if (clientHeaderTenant && clientQueryTenant && resolveCanonicalTenantId(clientHeaderTenant) !== resolveCanonicalTenantId(clientQueryTenant)) {
        return c.json({
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Access denied: Conflicting tenant identifiers.'
        }, 403);
      }
      const tenantId = clientHeaderTenant || clientQueryTenant || 'default-tenant';
      const fetched = await getTenantFromDb(tenantId);
      if (!fetched) {
        return c.json({
          error: 'INVALID_TENANT',
          message: `Tenant '${tenantId}' not found.`
        }, 404);
      }
      tenant = fetched;
    }
    const currentWeight = planWeights[tenant.planType] || 1;
    const requiredWeight = planWeights[minPlan] || 1;
    if (currentWeight < requiredWeight) {
      return c.json({
        error: 'PLAN_UPGRADE_REQUIRED',
        message: `This operation requires the '${minPlan}' plan or higher. Your current plan is '${tenant.planType}'.`
      }, 403);
    }
    return await next();
  };
}

export function requireOnboardingCompleted() {
  return async (c: Context<HonoTenantEnv>, next: Next) => {
    const user = (typeof (c as any).get === 'function')
      ? ((c as any).get('jwtPayload') || (c as any).get('user'))
      : undefined;

    if (user?.role === 'SuperAdmin') {
      return await next();
    }

    const headerTenant = c.req.header('x-tenant-id');
    const queryTenant = c.req.query('tenantId');
    if (headerTenant && queryTenant && resolveCanonicalTenantId(headerTenant) !== resolveCanonicalTenantId(queryTenant)) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: Header tenant ID and query parameter tenant ID conflict.'
      }, 403);
    }

    if (user && !user.tenantId) {
      return c.json({
        success: false,
        code: 'INVALID_TENANT_CREDENTIALS',
        error: 'INVALID_TENANT_CREDENTIALS',
        message: 'Access denied: Authenticated token is missing a valid merchant tenant identifier.'
      }, 403);
    }

    const clientSupplied = headerTenant !== undefined ? headerTenant : queryTenant;
    if (user?.tenantId && clientSupplied && resolveCanonicalTenantId(clientSupplied) !== resolveCanonicalTenantId(user.tenantId)) {
      return c.json({
        success: false,
        code: 'CROSS_TENANT_FORBIDDEN',
        error: 'CROSS_TENANT_FORBIDDEN',
        message: 'Access denied: You cannot access or modify resources belonging to another merchant tenant.'
      }, 403);
    }

    const ctxTenant = (typeof (c as any).get === 'function') ? (c as any).get('tenant') : undefined;
    const tenantId =
      user?.tenantId ??
      ctxTenant?.id ??
      (clientSupplied !== undefined ? clientSupplied : 'TNT-DEF-001');

    const resolution = await resolveTenantOnboardingState(tenantId);

    if (resolution.unavailable) {
      return c.json({
        success: false,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        error: 'ONBOARDING_STATUS_UNAVAILABLE',
        reason: resolution.reason,
        message: resolution.message
      }, 503);
    }

    if (!resolution.completed) {
      return c.json({
        success: false,
        code: 'STORE_SETUP_REQUIRED',
        error: 'STORE_SETUP_REQUIRED: Store setup must be completed before accessing business, checkout, or order operations.',
        reason: resolution.reason,
        onboardingStatus: resolution.status
      }, 403);
    }

    return await next();
  };
}
