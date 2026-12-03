/**
 * Universal Secret & Environment Loader
 * Edge-compatible (Cloudflare Pages / Workers) & Node.js resilient.
 */

import { type SecretMetadata, KNOWN_SECRETS_SCHEMA } from './knownSecretsSchema';
import { isProductionEnvironment } from './environment';
import {
  ALLOWED_RUNTIME_ENV_KEYS,
  PROTECTED_CORE_SECRET_KEYS,
  assessSecretEntropy,
  bindSecretsToProcessEnv,
  createRequestSecrets,
  initializeDotenv,
  isPlaceholderCredential,
  isSafeEnvKey,
  isScalarEnvValue,
  maskSecret,
  synchronizeAliases
} from './secretLoaderHelpers';

export {
  type SecretMetadata,
  KNOWN_SECRETS_SCHEMA,
  maskSecret,
  assessSecretEntropy,
  initializeDotenv,
  createRequestSecrets,
  bindSecretsToProcessEnv
};

export interface SecretInventoryItem {
  key: string;
  category: string;
  description: string;
  isConfigured: boolean;
  isSensitive: boolean;
  source: 'edge_binding' | 'environment' | 'fallback' | 'missing';
  maskedPreview: string;
  entropyLevel: 'high' | 'moderate' | 'low' | 'none';
}

/**
 * Retrieves the complete inventory of secrets with masking and status classification.
 * Strictly safe to expose to authorized SuperAdmin dashboards.
 */
export function getMaskedSecretInventory(
  contextEnv?: any,
  options?: { isolated?: boolean }
): SecretInventoryItem[] {
  const edge = (contextEnv && typeof contextEnv === 'object') ? contextEnv : {};
  const proc = (!options?.isolated && typeof process !== 'undefined' && process.env) ? process.env : {};

  return KNOWN_SECRETS_SCHEMA.map((schema) => {
    const primaryKey = schema.key;
    const aliases = schema.aliases || [];

    const edgePrimary = isScalarEnvValue(edge[primaryKey]) ? String(edge[primaryKey]) : undefined;
    const procPrimary = typeof proc[primaryKey] === 'string' ? proc[primaryKey] : undefined;

    let rawValue: string | undefined = edgePrimary || procPrimary;
    let source: 'edge_binding' | 'environment' | 'fallback' | 'missing' = 'missing';

    if (edgePrimary && edgePrimary.trim().length > 0) {
      source = 'edge_binding';
    } else if (procPrimary && procPrimary.trim().length > 0) {
      source = 'environment';
    } else {
      for (const alias of aliases) {
        const edgeAlias = isScalarEnvValue(edge[alias]) ? String(edge[alias]) : undefined;
        const procAlias = typeof proc[alias] === 'string' ? proc[alias] : undefined;
        if (edgeAlias && edgeAlias.trim().length > 0) {
          rawValue = edgeAlias;
          source = 'edge_binding';
          break;
        } else if (procAlias && procAlias.trim().length > 0) {
          rawValue = procAlias;
          source = 'environment';
          break;
        }
      }
    }

    const isConfigured = Boolean(rawValue && rawValue.trim().length > 0);
    const masked = isConfigured
      ? (schema.isSensitive ? '••••••••' : rawValue!)
      : '[NOT CONFIGURED]';

    return {
      key: primaryKey,
      category: schema.category,
      description: schema.description,
      isConfigured,
      isSensitive: schema.isSensitive,
      source,
      maskedPreview: masked,
      entropyLevel: schema.isSensitive ? assessSecretEntropy(rawValue) : 'high'
    };
  });
}

function buildIsolatedValidationEnv(
  contextEnv?: any,
  isolated?: boolean
): Record<string, string> {
  if (!isolated) {
    return createRequestSecrets(contextEnv);
  }
  const src = (contextEnv && typeof contextEnv === 'object') ? contextEnv : {};
  const result: Record<string, string> = {};
  for (const k of Object.keys(src)) {
    if (!isSafeEnvKey(k)) continue;
    const v = src[k];
    if (isScalarEnvValue(v) && String(v).trim() !== '') {
      result[k] = String(v);
    }
  }
  synchronizeAliases(result);
  return Object.freeze(result);
}

/**
 * Validates system secret readiness using the exact same production-environment detection
 * as the application's security guards.
 */
export function validateSecrets(
  contextEnv?: any,
  options?: { isolated?: boolean }
): { valid: boolean; errors: string[]; warnings: string[]; missingKeys: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const missingKeys: string[] = [];
  const env = buildIsolatedValidationEnv(contextEnv, options?.isolated);
  const isProduction = isProductionEnvironment(env);
  const isPayhereExplicitlyEnabled =
    String(env.PAYHERE_ENABLED || env.ENABLE_PAYHERE || '').toLowerCase() === 'true';

  for (const schema of KNOWN_SECRETS_SCHEMA) {
    const val = env[schema.key];
    const isSet = Boolean(val && val.trim().length > 0);
    const isRequired =
      schema.requiredInProduction ||
      (isPayhereExplicitlyEnabled &&
        (schema.key === 'PAYHERE_MERCHANT_ID' || schema.key === 'PAYHERE_MERCHANT_SECRET'));

    if (!isSet) {
      missingKeys.push(schema.key);
      if (isRequired) {
        const cloudinaryHint = schema.category === 'Media & CDN'
          ? ' (required for Phase 01 bank-slip uploads and receipt proxy)'
          : '';
        if (isProduction) {
          errors.push(`FAIL_CLOSED: Required secret '${schema.key}' is missing in production environment${cloudinaryHint}.`);
        } else {
          warnings.push(`Secret '${schema.key}' is unconfigured; running in non-production development mode${cloudinaryHint}.`);
        }
      }
    } else if (schema.category === 'Media & CDN' && isProduction && isPlaceholderCredential(val)) {
      errors.push(`FAIL_CLOSED: Placeholder or mock credential for '${schema.key}' is rejected in production environment.`);
    } else if (schema.isSensitive && schema.key === 'JWT_SECRET') {
      const entropy = assessSecretEntropy(val);
      if (isProduction && entropy === 'low') {
        errors.push(`SECURITY_RISK: 'JWT_SECRET' in production has insufficient entropy (< 16 chars or simple charset).`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    missingKeys
  };
}

/**
 * Verifies submitted candidate credentials in a completely isolated, non-mutating frozen object.
 */
export function verifySecretConfigurationIsolated(
  candidateBody: unknown,
  activeContextEnv?: any
): {
  inventory: SecretInventoryItem[];
  validation: { valid: boolean; errors: string[]; warnings: string[]; missingKeys: string[] };
  rejectedProtectedOverrides: string[];
} {
  const activeEnv = createRequestSecrets(activeContextEnv);
  const isolatedEnv: Record<string, string> = { ...activeEnv };
  const candidate = (candidateBody && typeof candidateBody === 'object' && !Array.isArray(candidateBody))
    ? (candidateBody as Record<string, unknown>)
    : {};
  const rejectedProtectedOverrides: string[] = [];

  for (const key of Object.keys(candidate)) {
    if (!isSafeEnvKey(key) || !ALLOWED_RUNTIME_ENV_KEYS.has(key)) {
      continue;
    }
    const rawVal = candidate[key];
    if (!isScalarEnvValue(rawVal)) continue;
    const strVal = String(rawVal).trim();
    if (!strVal) continue;

    if (PROTECTED_CORE_SECRET_KEYS.has(key)) {
      const activePrimaryOrAlias =
        activeEnv[key] ||
        (key === 'DATABASE_URL' || key === 'TARGET_DATABASE_URL' ? activeEnv.NEON_DATABASE_URL : undefined) ||
        (key === 'NEON_DATABASE_URL' ? (activeEnv.DATABASE_URL || activeEnv.TARGET_DATABASE_URL) : undefined);
      if (activePrimaryOrAlias && activePrimaryOrAlias.trim().length > 0) {
        if (activePrimaryOrAlias !== strVal) {
          rejectedProtectedOverrides.push(key);
        }
        continue;
      }
    }

    isolatedEnv[key] = strVal;
  }

  synchronizeAliases(isolatedEnv);
  const frozenIsolatedEnv = Object.freeze(isolatedEnv);

  return {
    inventory: getMaskedSecretInventory(frozenIsolatedEnv, { isolated: true }),
    validation: validateSecrets(frozenIsolatedEnv, { isolated: true }),
    rejectedProtectedOverrides
  };
}
