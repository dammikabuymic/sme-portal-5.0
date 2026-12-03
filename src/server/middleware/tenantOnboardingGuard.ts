import { getNeonSql, isUseNeon, getAppCache, setAppCache, invalidateAppCache } from '../kernel';
import type { DbTransactionClient } from '../database/transaction';
import {
  CANONICAL_SYSTEM_TENANT_ID,
  resolveCanonicalTenantId
} from '../../utils/idGenerator';
import type { TenantContext } from './tenantStore';
import { tenantStore } from './tenantStore';

export const VALID_ONBOARDING_STATUSES = ['PENDING_SETUP', 'IN_PROGRESS', 'COMPLETED', 'FAILED'] as const;
export type TenantOnboardingStatus = (typeof VALID_ONBOARDING_STATUSES)[number];

export type OnboardingResolutionReason =
  | 'CONFIRMED_COMPLETED'
  | 'INCOMPLETE_SETUP'
  | 'MISSING_TENANT'
  | 'UNRESOLVED_TENANT'
  | 'INVALID_OR_NULL_STATUS'
  | 'DB_LOOKUP_FAILED'
  | 'DB_UNAVAILABLE';

export interface TenantOnboardingResolution {
  status: TenantOnboardingStatus | null;
  completed: boolean;
  incomplete: boolean;
  unavailable: boolean;
  reason: OnboardingResolutionReason;
  httpStatus: 200 | 403 | 503;
  code: 'OK' | 'STORE_SETUP_REQUIRED' | 'ONBOARDING_STATUS_UNAVAILABLE';
  message: string;
}

export function isOnboardingIncomplete(status?: string | null): boolean {
  return status !== 'COMPLETED';
}

export function invalidateTenantOnboardingCache(tenantId?: string): void {
  if (tenantId) {
    const canonicalId = resolveCanonicalTenantId(tenantId);
    invalidateAppCache(`tenant_onboarding:${canonicalId}`);
    invalidateAppCache(`tenant_onboarding:${tenantId}`);
  } else {
    invalidateAppCache('tenant_onboarding:');
  }
}

export function clearTenantEntitlementCache(tenantId?: string): void {
  if (tenantId) {
    const canonicalId = resolveCanonicalTenantId(tenantId);
    tenantStore.delete(tenantId);
    tenantStore.delete(canonicalId);
    invalidateTenantOnboardingCache(tenantId);
  } else {
    tenantStore.clear();
    invalidateTenantOnboardingCache();
  }
}

export async function resolveTenantOnboardingState(
  tenantId?: string | null,
  tx?: DbTransactionClient
): Promise<TenantOnboardingResolution> {
  if (tenantId === null || tenantId === undefined || typeof tenantId !== 'string' || tenantId.trim() === '') {
    return {
      status: null,
      completed: false,
      incomplete: true,
      unavailable: false,
      reason: 'UNRESOLVED_TENANT',
      httpStatus: 403,
      code: 'STORE_SETUP_REQUIRED',
      message: 'Store setup status cannot be verified because tenant identity is unresolved.'
    };
  }

  const sql = getNeonSql();
  if ((!tx && !sql) || !isUseNeon()) {
    return {
      status: null,
      completed: false,
      incomplete: true,
      unavailable: true,
      reason: 'DB_UNAVAILABLE',
      httpStatus: 503,
      code: 'ONBOARDING_STATUS_UNAVAILABLE',
      message: 'Authoritative database is unavailable to verify store onboarding status.'
    };
  }

  const normalized = tenantId.trim();
  const canonicalId = resolveCanonicalTenantId(normalized);
  if (!canonicalId) {
    return {
      status: null,
      completed: false,
      incomplete: true,
      unavailable: false,
      reason: 'UNRESOLVED_TENANT',
      httpStatus: 403,
      code: 'STORE_SETUP_REQUIRED',
      message: 'Store setup status cannot be verified because tenant identity is invalid.'
    };
  }

  const isTest = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
  const cacheKey = `tenant_onboarding:${canonicalId}`;
  if (!tx && !isTest) {
    const cachedResolution = getAppCache<TenantOnboardingResolution>(cacheKey);
    if (cachedResolution) {
      return cachedResolution;
    }
  }

  let rows: any[] | null = null;
  try {
    if (tx) {
      const res = await tx.query(
        `SELECT onboarding_status FROM tenants WHERE id = $1 OR id = $2 OR system_uid = $2 LIMIT 1`,
        [normalized, canonicalId]
      );
      rows = res.rows || [];
    } else {
      rows = await sql`
        SELECT onboarding_status FROM tenants
        WHERE id = ${normalized} OR id = ${canonicalId} OR system_uid = ${canonicalId}
        LIMIT 1;
      `;
    }
  } catch {
    return {
      status: null,
      completed: false,
      incomplete: true,
      unavailable: true,
      reason: 'DB_LOOKUP_FAILED',
      httpStatus: 503,
      code: 'ONBOARDING_STATUS_UNAVAILABLE',
      message: 'Store onboarding status could not be verified due to a database lookup failure.'
    };
  }

  let result: TenantOnboardingResolution;

  if (!rows || rows.length === 0) {
    result = {
      status: null,
      completed: false,
      incomplete: true,
      unavailable: false,
      reason: 'MISSING_TENANT',
      httpStatus: 403,
      code: 'STORE_SETUP_REQUIRED',
      message: 'Store onboarding is incomplete or tenant record could not be found.'
    };
  } else {
    const rawStatus = rows[0].onboarding_status;
    if (rawStatus === 'COMPLETED') {
      result = {
        status: 'COMPLETED',
        completed: true,
        incomplete: false,
        unavailable: false,
        reason: 'CONFIRMED_COMPLETED',
        httpStatus: 200,
        code: 'OK',
        message: 'Store onboarding is completed.'
      };
    } else if (rawStatus === 'PENDING_SETUP' || rawStatus === 'IN_PROGRESS' || rawStatus === 'FAILED') {
      result = {
        status: rawStatus,
        completed: false,
        incomplete: true,
        unavailable: false,
        reason: 'INCOMPLETE_SETUP',
        httpStatus: 403,
        code: 'STORE_SETUP_REQUIRED',
        message: `Store setup must be completed before accessing business, checkout, or order operations (status: ${rawStatus}).`
      };
    } else {
      result = {
        status: null,
        completed: false,
        incomplete: true,
        unavailable: false,
        reason: 'INVALID_OR_NULL_STATUS',
        httpStatus: 403,
        code: 'STORE_SETUP_REQUIRED',
        message: 'Store onboarding status is missing or invalid.'
      };
    }
  }

  if (!tx && !isTest && !result.unavailable) {
    setAppCache(cacheKey, result, 20000);
  }

  return result;
}

export async function getTenantOnboardingStatus(tenantId: string = 'TNT-DEF-001'): Promise<TenantOnboardingStatus | null> {
  const resolution = await resolveTenantOnboardingState(tenantId);
  return resolution.status;
}

export interface OnboardingStatusError extends Error {
  status: 403 | 503;
  statusCode: 403 | 503;
  code: string;
  reason?: string;
}

export function createOnboardingError(
  status: 403 | 503,
  code: string,
  message: string,
  reason?: string
): OnboardingStatusError {
  const err = new Error(message) as OnboardingStatusError;
  err.status = status;
  err.statusCode = status;
  err.code = code;
  if (reason) {
    err.reason = reason;
  }
  return err;
}

export async function assertStoreOnboardingCompleted(
  tenantId?: string | null,
  actionLabel: string = 'performing store operations',
  tx?: DbTransactionClient
): Promise<TenantOnboardingResolution> {
  if (tenantId === null || tenantId === undefined || typeof tenantId !== 'string' || tenantId.trim() === '') {
    throw createOnboardingError(
      403,
      'STORE_SETUP_REQUIRED',
      `STORE_SETUP_REQUIRED: Store setup must be completed before ${actionLabel}.`,
      'UNRESOLVED_TENANT'
    );
  }

  const canonical = resolveCanonicalTenantId(tenantId.trim());
  if (canonical === CANONICAL_SYSTEM_TENANT_ID) {
    return {
      status: 'COMPLETED',
      completed: true,
      incomplete: false,
      unavailable: false,
      reason: 'CONFIRMED_COMPLETED',
      httpStatus: 200,
      code: 'OK',
      message: 'System host tenant exempt.'
    };
  }

  const resolution = await resolveTenantOnboardingState(canonical, tx);
  if (resolution.unavailable) {
    throw createOnboardingError(
      503,
      'ONBOARDING_STATUS_UNAVAILABLE',
      resolution.message,
      resolution.reason
    );
  }
  if (!resolution.completed) {
    throw createOnboardingError(
      403,
      'STORE_SETUP_REQUIRED',
      `STORE_SETUP_REQUIRED: Store setup must be completed before ${actionLabel} (status: ${resolution.status || 'UNKNOWN'}).`,
      resolution.reason
    );
  }
  return resolution;
}

export type { TenantContext };
