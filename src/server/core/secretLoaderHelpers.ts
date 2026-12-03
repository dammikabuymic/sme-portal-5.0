import { KNOWN_SECRETS_SCHEMA } from './knownSecretsSchema';

export const EXTRA_RUNTIME_ENV_KEYS = [
  'NODE_ENV',
  'APP_ENV',
  'ENVIRONMENT',
  'CF_PAGES',
  'CF_PAGES_BRANCH',
  'CF_PAGES_URL',
  'REQUIRE_DB',
  'ALLOW_MOCK_CLOUDINARY',
  'PAYHERE_ENABLED',
  'ENABLE_PAYHERE',
  'STORE_INDUSTRY',
  'DEFAULT_INDUSTRY',
  'STORE_LANGUAGE',
  'DEFAULT_LANGUAGE',
  'STORE_PLAN',
  'TENANT_PLAN',
  'TENANT_ID',
  'PUBLIC_APP_URL',
  'VITE_APP_URL',
  'ALLOWED_FRAME_ANCESTORS',
  'AIS_EMBED',
  'NEW_VENDOR_INSTALLATION',
  'INITIAL_ONBOARDING_STATUS',
  'SITE_TITLE',
  'DEFAULT_CURRENCY',
  'MAINTENANCE_MODE',
  'STAFF_EMAIL',
  'STAFF_PASSWORD',
  'STAFF_INITIAL_PASSWORD',
  'FORCE_ENV_CREDENTIAL_OVERRIDE',
  'FORCE_IAM_ENV_SYNC',
  'ALLOW_STARTUP_MIGRATIONS',
  'CTS_API_VERSION',
  'CTS_RETRY_COUNT'
];

export const ALLOWED_RUNTIME_ENV_KEYS: ReadonlySet<string> = new Set([
  ...EXTRA_RUNTIME_ENV_KEYS,
  ...KNOWN_SECRETS_SCHEMA.flatMap((s) => [s.key, ...(s.aliases || [])])
]);

export const PROTECTED_CORE_SECRET_KEYS: ReadonlySet<string> = new Set([
  'NEON_DATABASE_URL',
  'DATABASE_URL',
  'TARGET_DATABASE_URL',
  'JWT_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET'
]);

const PLACEHOLDER_CREDENTIAL_MARKERS = new Set([
  'mock',
  'mock_cloud',
  'your_cloud_name',
  'your_api_key',
  'your_api_secret',
  'changeme',
  'replace_me',
  'placeholder'
]);

export function isScalarEnvValue(v: unknown): v is string | number | boolean {
  return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
}

export function isSafeEnvKey(k: string): boolean {
  return Boolean(k) && k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
}

export function isPlaceholderCredential(val?: string): boolean {
  if (!val) return false;
  const v = val.trim().toLowerCase();
  if (!v) return false;
  return PLACEHOLDER_CREDENTIAL_MARKERS.has(v) || v.startsWith('mock_');
}

export function synchronizeAliases(
  target: Record<string, string>,
  overrideSource?: Record<string, string>
): void {
  for (const schema of KNOWN_SECRETS_SCHEMA) {
    const primaryKey = schema.key;
    const aliases = schema.aliases || [];

    let activeValue: string | undefined;
    if (overrideSource) {
      if (overrideSource[primaryKey]) {
        activeValue = overrideSource[primaryKey];
      } else {
        for (const alias of aliases) {
          if (overrideSource[alias]) {
            activeValue = overrideSource[alias];
            break;
          }
        }
      }
      if (activeValue) {
        target[primaryKey] = activeValue;
        for (const alias of aliases) {
          if (!overrideSource[alias]) {
            target[alias] = activeValue;
          }
        }
        continue;
      }
    }

    activeValue = target[primaryKey];
    if (!activeValue) {
      for (const alias of aliases) {
        if (target[alias]) {
          activeValue = target[alias];
          target[primaryKey] = activeValue;
          break;
        }
      }
    }

    if (activeValue) {
      for (const alias of aliases) {
        if (!target[alias]) {
          target[alias] = activeValue;
        }
      }
    }
  }
}

export function maskSecret(value?: string, showFirst = 3, showLast = 3): string {
  if (!value) return '[NOT CONFIGURED]';
  const trimmed = value.trim();
  if (trimmed.length === 0) return '[EMPTY]';
  if (trimmed.length <= showFirst + showLast) {
    return '***';
  }
  const start = trimmed.substring(0, showFirst);
  const end = trimmed.substring(trimmed.length - showLast);
  return `${start}••••${end}`;
}

export function assessSecretEntropy(secret?: string): 'high' | 'moderate' | 'low' | 'none' {
  if (!secret || secret.trim().length === 0) return 'none';
  const len = secret.length;
  const hasMixedCase = /[a-z]/.test(secret) && /[A-Z]/.test(secret);
  const hasNumbers = /[0-9]/.test(secret);
  const hasSpecial = /[^a-zA-Z0-9]/.test(secret);

  if (len >= 32 && hasMixedCase && hasNumbers) return 'high';
  if (len >= 16 && (hasMixedCase || hasNumbers || hasSpecial)) return 'moderate';
  return 'low';
}

export async function initializeDotenv(): Promise<void> {
  if (typeof process !== 'undefined' && process.release?.name === 'node' && !process.env.CF_PAGES) {
    try {
      const dotenvPkg = 'dotenv';
      const dotenvModule = await import(/* @vite-ignore */ dotenvPkg);
      if (typeof dotenvModule?.config === 'function') {
        dotenvModule.config();
      }
    } catch {
      // Gracefully continue if dotenv is not present or cannot read filesystem
    }
  }
}

export function createRequestSecrets(contextEnv?: any): Record<string, string> {
  const edge = (contextEnv && typeof contextEnv === 'object') ? contextEnv : {};
  const proc = (typeof process !== 'undefined' && process.env) ? process.env : {};
  const result: Record<string, string> = {};
  const edgeOverlay: Record<string, string> = {};

  for (const [k, v] of Object.entries(proc)) {
    if (isSafeEnvKey(k) && v !== undefined) {
      result[k] = String(v);
    }
  }

  for (const k of Object.keys(edge)) {
    if (!isSafeEnvKey(k)) continue;
    const v = edge[k];
    if (isScalarEnvValue(v) && String(v).trim() !== '') {
      const strVal = String(v);
      result[k] = strVal;
      edgeOverlay[k] = strVal;
    }
  }

  synchronizeAliases(result, edgeOverlay);

  return Object.freeze(result);
}

export function bindSecretsToProcessEnv(contextEnv?: any): void {
  if (!contextEnv || typeof contextEnv !== 'object' || Object.keys(contextEnv).length === 0) return;

  const edge = contextEnv;
  const proc = typeof process !== 'undefined' && process.env ? process.env : null;

  if (!proc) {
    (globalThis as any).process = (globalThis as any).process || {};
    (globalThis as any).process.env = (globalThis as any).process.env || {};
  }
  const target = (typeof process !== 'undefined' && process.env) ? process.env : (globalThis as any).process.env;

  for (const k of Object.keys(edge)) {
    if (!isSafeEnvKey(k) || !ALLOWED_RUNTIME_ENV_KEYS.has(k)) continue;
    const v = edge[k];
    if (isScalarEnvValue(v) && String(v).trim() !== '' && (target[k] === undefined || target[k] === '')) {
      target[k] = String(v);
    }
  }

  for (const schema of KNOWN_SECRETS_SCHEMA) {
    const primaryKey = schema.key;
    const aliases = schema.aliases || [];

    let activeValue = target[primaryKey];
    if (!activeValue) {
      for (const alias of aliases) {
        if (target[alias]) {
          activeValue = target[alias];
          target[primaryKey] = activeValue;
          break;
        }
      }
    }

    if (activeValue) {
      for (const alias of aliases) {
        if (target[alias] === undefined || target[alias] === '') {
          target[alias] = activeValue;
        }
      }
    }
  }
}
