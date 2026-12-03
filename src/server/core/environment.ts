/**
 * Environment & Installation Identity Model
 *
 * Provides stable installation identity, environment categorization,
 * version tracking, database connectivity abstraction, and maintenance mode controls.
 */

import { REQUIRED_SCHEMA_VERSION } from '../database/migrations';
import {
  COMMERCIAL_PLANS,
  type CommercialPlan,
  type PlanEntitlements,
  type PlanFeatures,
  type PlanQuotas,
  validateAndResolvePlan
} from './planEntitlements';

export {
  type CommercialPlan,
  type PlanQuotas,
  type PlanFeatures,
  type PlanEntitlements,
  COMMERCIAL_PLANS,
  validateAndResolvePlan,
  getAuthoritativePlanEntitlements,
  isFeatureEntitled,
  isPaymentMethodEntitled,
  isCourierEntitled
} from './planEntitlements';

export type AppEnvironment = 'development' | 'test' | 'staging' | 'production';

export interface InstallationIdentity {
  installationId: string;
  tenantId: string;
  environment: AppEnvironment;
  appVersion: string;
  apiVersion?: string;
  requiredSchemaVersion: string;
  databaseHostMasked: string;
  providerType: 'NEON_POSTGRESQL' | 'GENERIC_POSTGRESQL' | 'IN_MEMORY_LOCAL';
  maintenanceMode: boolean;
  maintenanceReason?: string;
  configuredIndustry: string;
  configuredLanguage: string;
  configuredLanguages?: string[];
  configuredPlan: CommercialPlan;
  enabledFeatureSet?: string[];
  planEntitlements?: PlanEntitlements;
  quotas?: PlanQuotas;
}

// In-process maintenance state
let isMaintenanceActive = false;
let maintenanceReasonText = '';
let cachedInstallationId: string | null = null;

export function resolveInstallationId(): string {
  if (process.env.INSTALLATION_ID && process.env.INSTALLATION_ID.trim()) {
    return process.env.INSTALLATION_ID.trim();
  }
  if (!cachedInstallationId) {
    cachedInstallationId = 'inst-ceylon-organics-sme-01';
  }
  return cachedInstallationId;
}

export interface SiteSuspensionConfig {
  disabled: boolean;
  mode: 'temporary' | 'permanent' | 'none';
  startTime?: string;
  endTime?: string;
  timezone?: string;
  title?: string;
  notice?: string;
  updatedBy?: string;
  updatedAt?: string;
  confirmedPermanent?: boolean;
}

/**
 * Evaluates whether site suspension is actively in effect.
 * Handles temporary suspension start/end timestamps with automatic expiration.
 */
export function evaluateSiteSuspension(suspension?: Partial<SiteSuspensionConfig> | null, legacyDisabled?: boolean): {
  isSuspended: boolean;
  mode: 'temporary' | 'permanent' | 'none';
  title: string;
  notice: string;
  endTime?: string;
  timezone: string;
} {
  const defaultTitle = 'Storefront Offline for Scheduled Maintenance';
  const defaultNotice = 'Our online store is temporarily undergoing scheduled improvements. We apologize for any inconvenience and will be back shortly!';

  if (!suspension && !legacyDisabled) {
    return {
      isSuspended: false,
      mode: 'none',
      title: defaultTitle,
      notice: defaultNotice,
      timezone: 'Asia/Colombo'
    };
  }

  const mode = suspension?.mode || (suspension?.disabled || legacyDisabled ? 'permanent' : 'none');
  const title = suspension?.title || defaultTitle;
  const notice = suspension?.notice || defaultNotice;
  const timezone = suspension?.timezone || 'Asia/Colombo';

  if (mode === 'none') {
    return { isSuspended: false, mode: 'none', title, notice, timezone };
  }

  if (mode === 'permanent') {
    const isSuspended = Boolean(suspension?.disabled ?? legacyDisabled);
    return { isSuspended, mode: 'permanent', title, notice, timezone };
  }

  if (mode === 'temporary') {
    const now = Date.now();
    const startMs = suspension?.startTime ? new Date(suspension.startTime).getTime() : now - 1000;
    const endMs = suspension?.endTime ? new Date(suspension.endTime).getTime() : Infinity;

    if (!isNaN(startMs) && !isNaN(endMs)) {
      if (now >= startMs && now <= endMs) {
        return { isSuspended: true, mode: 'temporary', title, notice, endTime: suspension?.endTime, timezone };
      }
      return { isSuspended: false, mode: 'temporary', title, notice, endTime: suspension?.endTime, timezone };
    }

    const isSuspended = Boolean(suspension?.disabled ?? legacyDisabled);
    return { isSuspended, mode: 'temporary', title, notice, endTime: suspension?.endTime, timezone };
  }

  return { isSuspended: false, mode: 'none', title, notice, timezone };
}

export function isMaintenanceMode(): boolean {
  return isMaintenanceActive;
}

export function setMaintenanceMode(active: boolean, reason?: string): void {
  isMaintenanceActive = active;
  maintenanceReasonText = reason || (active ? 'System maintenance in progress' : '');
  console.log(`[Environment] Maintenance mode ${active ? 'ACTIVATED' : 'DEACTIVATED'}${reason ? `: ${reason}` : ''}`);
}

export function getMaintenanceReason(): string {
  return maintenanceReasonText;
}

/**
 * Safely masks database credentials in connection strings (e.g. postgresql://user:***@host:5432/dbname)
 */
export function maskDatabaseConnectionString(url?: string): string {
  if (!url) return 'none';
  try {
    const parsed = new URL(url);
    if (parsed.password) {
      parsed.password = '***';
    }
    return parsed.toString();
  } catch {
    return url.replace(/(:[^:@\s]+)@/, ':***@');
  }
}

/**
 * Resolves current environment type from optional request/edge env and process.env.
 */
export function resolveAppEnvironment(contextEnv?: Record<string, any> | null): AppEnvironment {
  const proc = (typeof process !== 'undefined' && process.env) ? process.env : {};
  const edge = contextEnv && typeof contextEnv === 'object' ? contextEnv : {};

  const normalizeEnvVal = (raw: unknown): string | undefined => {
    if (typeof raw !== 'string') return undefined;
    const trimmed = raw.trim();
    if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return undefined;
    return trimmed;
  };

  const mapExplicitEnv = (raw?: string): AppEnvironment | undefined => {
    if (!raw) return undefined;
    const lower = raw.toLowerCase();
    if (lower === 'production' || lower === 'prod') return 'production';
    if (lower === 'staging' || lower === 'preview') return 'staging';
    if (lower === 'test') return 'test';
    if (lower === 'development' || lower === 'dev') return 'development';
    return undefined;
  };

  const edgeExplicit = mapExplicitEnv(
    normalizeEnvVal(Object.prototype.hasOwnProperty.call(edge, 'APP_ENV') ? edge.APP_ENV : undefined) ||
    normalizeEnvVal(Object.prototype.hasOwnProperty.call(edge, 'ENVIRONMENT') ? edge.ENVIRONMENT : undefined) ||
    normalizeEnvVal(Object.prototype.hasOwnProperty.call(edge, 'NODE_ENV') ? edge.NODE_ENV : undefined)
  );
  if (edgeExplicit) return edgeExplicit;

  const edgeCfPages = normalizeEnvVal(Object.prototype.hasOwnProperty.call(edge, 'CF_PAGES') ? edge.CF_PAGES : undefined);
  const edgeCfBranch = normalizeEnvVal(Object.prototype.hasOwnProperty.call(edge, 'CF_PAGES_BRANCH') ? edge.CF_PAGES_BRANCH : undefined)?.toLowerCase();
  if (edgeCfPages === '1' || edgeCfPages === 'true') {
    if (edgeCfBranch === 'main' || edgeCfBranch === 'master' || edgeCfBranch === 'production') {
      return 'production';
    }
    if (edgeCfBranch) return 'staging';
  }

  const procExplicit = mapExplicitEnv(
    normalizeEnvVal(proc.APP_ENV) ||
    normalizeEnvVal(proc.ENVIRONMENT) ||
    normalizeEnvVal(proc.NODE_ENV)
  );
  if (procExplicit) return procExplicit;

  const procCfPages = normalizeEnvVal(proc.CF_PAGES);
  const procCfBranch = normalizeEnvVal(proc.CF_PAGES_BRANCH)?.toLowerCase();
  if (procCfPages === '1' || procCfPages === 'true') {
    if (procCfBranch === 'main' || procCfBranch === 'master' || procCfBranch === 'production') {
      return 'production';
    }
    if (procCfBranch) return 'staging';
  }

  return 'development';
}

export function isProductionEnvironment(contextEnv?: Record<string, any> | null): boolean {
  return resolveAppEnvironment(contextEnv) === 'production';
}

export function isCloudflareEdgeRuntime(contextEnv?: Record<string, any> | null): boolean {
  const edge = contextEnv && typeof contextEnv === 'object' ? contextEnv : {};
  const checkFlag = (val: unknown): boolean => {
    if (typeof val !== 'string') return false;
    const norm = val.trim().toLowerCase();
    return norm === '1' || norm === 'true';
  };

  if (
    checkFlag(Object.prototype.hasOwnProperty.call(edge, 'CF_PAGES') ? edge.CF_PAGES : undefined) ||
    (typeof edge.CF_PAGES_BRANCH === 'string' && edge.CF_PAGES_BRANCH.trim().length > 0) ||
    (typeof edge.CF_PAGES_URL === 'string' && edge.CF_PAGES_URL.trim().length > 0)
  ) {
    return true;
  }

  const proc = typeof process !== 'undefined' ? process : undefined;
  const procEnv = proc?.env || {};
  if (
    checkFlag(procEnv.CF_PAGES) ||
    proc?.release?.name === 'cloudflare' ||
    typeof (globalThis as any).EdgeRuntime !== 'undefined' ||
    (typeof navigator !== 'undefined' && navigator?.userAgent === 'Cloudflare-Workers')
  ) {
    return true;
  }

  return false;
}

export function getInstallationIdentity(
  currentSchemaVersion: string = REQUIRED_SCHEMA_VERSION,
  contextEnv?: Record<string, any> | null
): InstallationIdentity {
  const proc = (typeof process !== 'undefined' && process.env) ? process.env : {};
  const edge = contextEnv && typeof contextEnv === 'object' ? contextEnv : {};
  const readEnv = (key: string): string | undefined => {
    const edgeVal = Object.prototype.hasOwnProperty.call(edge, key) ? edge[key] : undefined;
    if (typeof edgeVal === 'string' && edgeVal.trim().length > 0) return edgeVal.trim();
    const procVal = proc[key];
    if (typeof procVal === 'string' && procVal.trim().length > 0) return procVal.trim();
    return undefined;
  };

  const env = resolveAppEnvironment(contextEnv);
  const dbUrl = readEnv('DATABASE_URL') || readEnv('NEON_DATABASE_URL');

  let providerType: 'NEON_POSTGRESQL' | 'GENERIC_POSTGRESQL' | 'IN_MEMORY_LOCAL' = 'IN_MEMORY_LOCAL';
  if (dbUrl) {
    providerType = dbUrl.includes('neon.tech') ? 'NEON_POSTGRESQL' : 'GENERIC_POSTGRESQL';
  }

  const installationId = readEnv('INSTALLATION_ID') || resolveInstallationId();
  const tenantId = readEnv('TENANT_ID') || 'default-tenant';
  const appVersion = '1.0.0';
  const requiredSchemaVersion = currentSchemaVersion || REQUIRED_SCHEMA_VERSION;
  const configuredIndustry = readEnv('STORE_INDUSTRY') || readEnv('DEFAULT_INDUSTRY') || 'spices_condiments';
  const configuredLanguage = readEnv('STORE_LANGUAGE') || readEnv('DEFAULT_LANGUAGE') || 'en';

  const rawPlan = readEnv('STORE_PLAN') || readEnv('TENANT_PLAN') || readEnv('WEB_SETUP_TIER');
  const { plan: resolvedPlan, isValid: isPlanValid } = validateAndResolvePlan(rawPlan);
  if (isProductionEnvironment(contextEnv)) {
    if (!rawPlan) {
      console.warn('[Environment Security] No explicit STORE_PLAN configured in production. Safely restricting installation identity to free_trial.');
    } else if (!isPlanValid) {
      console.error(`[Environment Security] Invalid production STORE_PLAN configuration '${rawPlan}'. Safely restricting to free_trial.`);
    }
  }
  const configuredPlan: CommercialPlan = (rawPlan && isPlanValid) ? resolvedPlan : 'free_trial';

  const planDef = COMMERCIAL_PLANS[configuredPlan];
  const featureFlags = Object.entries(planDef.features)
    .filter(([_, enabled]) => enabled)
    .map(([key]) => key);

  return {
    installationId,
    tenantId,
    environment: env,
    appVersion,
    apiVersion: 'v1',
    requiredSchemaVersion,
    databaseHostMasked: maskDatabaseConnectionString(dbUrl),
    providerType,
    maintenanceMode: isMaintenanceActive,
    maintenanceReason: isMaintenanceActive ? maintenanceReasonText : undefined,
    configuredIndustry,
    configuredLanguage,
    configuredLanguages: ['en', 'si', 'ta'],
    configuredPlan,
    planEntitlements: planDef,
    quotas: planDef.quotas,
    enabledFeatureSet: ['auth', 'catalog', 'cart', 'checkout', 'multilingual', ...featureFlags]
  };
}
