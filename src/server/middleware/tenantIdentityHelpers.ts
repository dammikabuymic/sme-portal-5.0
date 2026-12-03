import { Context, Next } from 'hono';
import { EdgeAuthService } from '../../services/authService';
import { CANONICAL_DEFAULT_TENANT_ID, resolveCanonicalTenantId } from '../../utils/idGenerator';
import { type HonoTenantEnv } from './tenantStore';
import { createOnboardingError } from './tenantOnboardingGuard';

export interface StrictCallerTenantResolution {
  tenantId: string;
  isSuperAdmin: boolean;
}

export function resolveStrictCallerTenant(params: {
  user?: any;
  headerTenant?: string | null;
  queryTenant?: string | null;
  bodyTenant?: string | null;
  defaultTenant?: string;
}): StrictCallerTenantResolution {
  const { user, headerTenant, queryTenant, bodyTenant, defaultTenant } = params;

  const normalizeOpt = (v: string | null | undefined): string | undefined => {
    if (v === undefined || v === null) return undefined;
    return String(v).trim();
  };

  const h = normalizeOpt(headerTenant);
  const q = normalizeOpt(queryTenant);
  const b = normalizeOpt(bodyTenant);

  const nonEmptyClientValues = [h, q, b].filter((v): v is string => typeof v === 'string' && v.length > 0);
  if (nonEmptyClientValues.length > 1) {
    const firstCanonical = resolveCanonicalTenantId(nonEmptyClientValues[0]);
    for (let i = 1; i < nonEmptyClientValues.length; i++) {
      if (resolveCanonicalTenantId(nonEmptyClientValues[i]) !== firstCanonical) {
        throw createOnboardingError(
          403,
          'CROSS_TENANT_FORBIDDEN',
          'Access denied: Conflicting tenant identifiers supplied in request.'
        );
      }
    }
  }

  if (h === '' || q === '' || b === '') {
    if (!user || user.role !== 'SuperAdmin') {
      throw createOnboardingError(
        403,
        'STORE_SETUP_REQUIRED',
        'STORE_SETUP_REQUIRED: Empty tenant identifier is not permitted.'
      );
    }
  }

  const clientSupplied = nonEmptyClientValues[0];

  if (user) {
    if (user.role === 'SuperAdmin') {
      return {
        tenantId: clientSupplied || user.tenantId || defaultTenant || CANONICAL_DEFAULT_TENANT_ID,
        isSuperAdmin: true
      };
    }

    const tokenTenant = typeof user.tenantId === 'string' ? user.tenantId.trim() : '';
    if (!tokenTenant) {
      throw createOnboardingError(
        403,
        'INVALID_TENANT_CREDENTIALS',
        'Access denied: Authenticated token is missing a valid merchant tenant identifier.'
      );
    }

    if (clientSupplied && resolveCanonicalTenantId(clientSupplied) !== resolveCanonicalTenantId(tokenTenant)) {
      throw createOnboardingError(
        403,
        'CROSS_TENANT_FORBIDDEN',
        'Access denied: You cannot access or modify resources belonging to another merchant tenant.'
      );
    }

    return {
      tenantId: tokenTenant,
      isSuperAdmin: false
    };
  }

  return {
    tenantId: clientSupplied || defaultTenant || CANONICAL_DEFAULT_TENANT_ID,
    isSuperAdmin: false
  };
}

export async function extractAndVerifyOptionalAuthUser(c: Context<HonoTenantEnv>): Promise<any | undefined> {
  const existing = (typeof (c as any).get === 'function')
    ? ((c as any).get('jwtPayload') || (c as any).get('user'))
    : undefined;
  if (existing) {
    return existing;
  }

  let token: string | undefined;
  const authHeader = c.req.header('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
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

  if (!token) {
    return undefined;
  }

  try {
    const verified = await EdgeAuthService.verifyToken(token);
    if (verified && typeof (c as any).set === 'function') {
      (c as any).set('jwtPayload', verified);
      (c as any).set('user', verified);
    }
    return verified || undefined;
  } catch {
    return undefined;
  }
}

export async function optionalAuthIdentityMiddleware(c: Context<HonoTenantEnv>, next: Next) {
  await extractAndVerifyOptionalAuthUser(c);
  return await next();
}

export function rejectSuperAdminBusinessOp(customMessage?: string) {
  return async (c: Context<HonoTenantEnv>, next: Next) => {
    const user = await extractAndVerifyOptionalAuthUser(c);

    if (user?.role === 'SuperAdmin') {
      return c.json({
        success: false,
        code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        message: customMessage || 'Access denied: SuperAdmin cannot perform merchant business operations.'
      }, 403);
    }

    return await next();
  };
}
