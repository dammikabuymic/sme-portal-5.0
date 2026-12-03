import {
  CANONICAL_DEFAULT_TENANT_ID,
  CANONICAL_SYSTEM_TENANT_ID,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';
import { resolveStrictCallerTenant } from '../../middleware/tenantGuard';

export const VALID_ONBOARDING_STEPS = [
  'business_profile',
  'industry_selection',
  'store_settings',
  'catalog_review',
  'payment_setup'
];

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function shouldUseSecureCookie(req: any, isProd: boolean): boolean {
  const fwdProto = String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase();
  if (fwdProto === 'https') return true;
  const host = String(req?.headers?.['host'] || '').toLowerCase();
  const isLocalHttp = (host.startsWith('localhost') || host.startsWith('127.0.0.1')) && fwdProto !== 'https';
  return isProd && !isLocalHttp;
}

// Safe deep merge function preventing prototype pollution and handling arrays/nulls correctly
export function safeDeepMerge(target: any, source: any): any {
  if (!target || typeof target !== 'object') return source;
  if (!source || typeof source !== 'object') return source;

  const output = Array.isArray(target) ? [...target] : { ...target };

  for (const key of Object.keys(source)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }

    const sourceVal = source[key];
    const targetVal = output[key];

    if (sourceVal === null) {
      output[key] = null;
    } else if (Array.isArray(sourceVal)) {
      output[key] = [...sourceVal];
    } else if (sourceVal && typeof sourceVal === 'object') {
      if (targetVal && typeof targetVal === 'object' && !Array.isArray(targetVal)) {
        output[key] = safeDeepMerge(targetVal, sourceVal);
      } else {
        output[key] = safeDeepMerge({}, sourceVal);
      }
    } else {
      output[key] = sourceVal;
    }
  }

  return output;
}

// Structural validation helper for onboarding drafts
export function validateDraftStructure(obj: any, depth = 1): { valid: boolean; error?: string } {
  if (depth > 5) {
    return { valid: false, error: 'Draft object nesting exceeds maximum allowed depth of 5.' };
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { valid: false, error: 'Draft data must be a plain object.' };
  }

  const keys = Object.keys(obj);
  if (keys.length > 100) {
    return { valid: false, error: 'Object exceeds maximum allowed property count of 100.' };
  }

  for (const key of keys) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return { valid: false, error: 'Invalid property key.' };
    }
    const val = obj[key];
    if (typeof val === 'string') {
      if (val.length > 500) {
        return { valid: false, error: `Field '${key}' exceeds maximum allowed string length of 500 characters.` };
      }
    } else if (Array.isArray(val)) {
      if (val.length > 100) {
        return { valid: false, error: `Array '${key}' exceeds maximum allowed element count of 100.` };
      }
      for (const item of val) {
        if (item && typeof item === 'object') {
          const res = validateDraftStructure(item, depth + 1);
          if (!res.valid) return res;
        }
      }
    } else if (val && typeof val === 'object') {
      const res = validateDraftStructure(val, depth + 1);
      if (!res.valid) return res;
    }
  }

  return { valid: true };
}

export function isOnboardingOperatorRole(role?: string): boolean {
  return role === 'MerchantAdmin' || role === 'SuperAdmin';
}

export function resolveOnboardingTarget(req: any, user: any): { tenantId: string; isSuperAdmin: boolean } {
  const isSuperAdmin = user?.role === 'SuperAdmin';
  const resolution = resolveStrictCallerTenant({
    user,
    headerTenant: req.header('x-tenant-id'),
    queryTenant: req.query?.tenantId,
    bodyTenant: req.body?.tenantId,
    defaultTenant: CANONICAL_DEFAULT_TENANT_ID
  });
  let tenantId = resolveCanonicalTenantId(resolution.tenantId);
  const hasExplicitClientTarget = Boolean(
    String(req.header('x-tenant-id') || req.query?.tenantId || req.body?.tenantId || '').trim()
  );
  if (isSuperAdmin && !hasExplicitClientTarget && tenantId === CANONICAL_SYSTEM_TENANT_ID) {
    tenantId = CANONICAL_DEFAULT_TENANT_ID;
  }
  return { tenantId, isSuperAdmin };
}
