import { CloudflareEnvTarget, EnvConfigurationValues } from './envFormatter';

export interface ParsedEnvImportResult {
  values: Partial<EnvConfigurationValues>;
  importedKeys: string[];
  unknownKeys: string[];
  detectedTarget: CloudflareEnvTarget | null;
  format: 'json' | 'dotenv';
}

const IMPORT_KEY_ALIASES: Record<string, keyof EnvConfigurationValues> = {
  DATABASE_URL: 'NEON_DATABASE_URL',
  TARGET_DATABASE_URL: 'NEON_DATABASE_URL',
  SUPER_ADMIN_EMAIL: 'SUPERADMIN_EMAIL',
  SUPER_ADMIN_PASSWORD: 'SUPERADMIN_PASSWORD',
  SUPERADMIN_INITIAL_PASSWORD: 'SUPERADMIN_PASSWORD',
  ADMIN_EMAIL: 'MERCHANT_ADMIN_EMAIL',
  ADMIN_PASSWORD: 'MERCHANT_ADMIN_PASSWORD',
  MERCHANT_ADMIN_INITIAL_PASSWORD: 'MERCHANT_ADMIN_PASSWORD',
  TENANT_ID: 'MERCHANT_TENANT_ID',
  STAFF_INITIAL_PASSWORD: 'STAFF_PASSWORD',
  TEST_CUSTOMER_EMAIL: 'CUSTOMER_EMAIL',
  FIRST_CUSTOMER_EMAIL: 'CUSTOMER_EMAIL',
  CUSTOMER_INITIAL_PASSWORD: 'CUSTOMER_PASSWORD',
  TEST_CUSTOMER_PASSWORD: 'CUSTOMER_PASSWORD',
  FIRST_CUSTOMER_PASSWORD: 'CUSTOMER_PASSWORD',
  EMAIL_PROVIDER_KEY: 'RESEND_API_KEY',
  RESEND_KEY: 'RESEND_API_KEY',
  EMAIL_FROM: 'RESEND_FROM_EMAIL',
  MAIL_FROM: 'RESEND_FROM_EMAIL',
  PAYHERE_SECRET: 'PAYHERE_MERCHANT_SECRET',
  PAYHERE_SANDBOX_MERCHANT_ID: 'PAYHERE_MERCHANT_ID',
  PAYHERE_SANDBOX_SECRET: 'PAYHERE_MERCHANT_SECRET',
  WEBXPAY_SECRET: 'WEBXPAY_SECRET_KEY',
  GENIE_SECRET: 'GENIE_API_KEY',
  KOKO_SECRET: 'KOKO_SECRET_KEY',
  ENVIRONMENT: 'APP_ENV'
};

export function createDefaultEnvValues(target: CloudflareEnvTarget = 'production'): EnvConfigurationValues {
  return {
    APP_ENV: target === 'production' ? 'production' : 'staging',
    NODE_ENV: 'production',
    JWT_SECRET: '',
    SUPERADMIN_EMAIL: '',
    SUPERADMIN_PASSWORD: '',
    MERCHANT_ADMIN_EMAIL: '',
    MERCHANT_ADMIN_PASSWORD: '',
    MERCHANT_TENANT_ID: '',
    STAFF_EMAIL: '',
    STAFF_PASSWORD: '',
    CUSTOMER_EMAIL: '',
    CUSTOMER_PASSWORD: '',
    PAYHERE_MERCHANT_ID: '',
    PAYHERE_MERCHANT_SECRET: '',
    PAYHERE_WEBHOOK_SECRET: '',
    WEBXPAY_PUBLIC_KEY: '',
    WEBXPAY_SECRET_KEY: '',
    GENIE_API_KEY: '',
    KOKO_MERCHANT_ID: '',
    KOKO_SECRET_KEY: '',
    CLOUDINARY_CLOUD_NAME: '',
    CLOUDINARY_API_KEY: '',
    CLOUDINARY_API_SECRET: '',
    ALLOW_MOCK_CLOUDINARY: target === 'preview' ? 'true' : 'false',
    NEON_DATABASE_URL: '',
    ALLOW_STARTUP_MIGRATIONS: 'false',
    RESEND_API_KEY: '',
    RESEND_FROM_EMAIL: '',
    RESEND_REPLY_TO: '',
    GEMINI_API_KEY: '',
    CTS_ENABLED: 'true',
    CTS_URL: '',
    CTS_TIMEOUT: '2000',
    CTS_SYNC_INTERVAL: '86400',
    CTS_API_VERSION: 'v1',
    CTS_RETRY_COUNT: '2',
    CENTRAL_SETUP_URL: '',
    WEB_SETUP_TIER: 'STANDARD',
    CENTRAL_UPGRADE_SECRET: '',
    ALLOWED_ORIGINS: ''
  };
}

const KNOWN_KEY_SET = new Set<string>(Object.keys(createDefaultEnvValues('production')));

function unquoteEnvValue(rawVal: string): string {
  const trimmed = rawVal.trim();
  if (trimmed.length >= 2) {
    const first = trimmed[0];
    const last = trimmed[trimmed.length - 1];
    if (first === '"' && last === '"') {
      return trimmed
        .slice(1, -1)
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '\r')
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, '\\');
    }
    if (first === "'" && last === "'") {
      return trimmed.slice(1, -1);
    }
  }
  const inlineCommentIdx = trimmed.search(/\s+#/);
  return (inlineCommentIdx >= 0 ? trimmed.slice(0, inlineCommentIdx) : trimmed).trim();
}

function normalizeAndAssignKey(
  rawKey: string,
  rawValue: unknown,
  values: Partial<EnvConfigurationValues>,
  importedKeys: Set<string>,
  unknownKeys: Set<string>
): void {
  const key = rawKey.trim();
  if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') return;
  if (rawValue === undefined || rawValue === null) return;
  const strVal = String(rawValue);

  const canonicalKey = String(IMPORT_KEY_ALIASES[key] || key);
  if (KNOWN_KEY_SET.has(canonicalKey)) {
    // Prefer primary key over alias if already populated
    if (!IMPORT_KEY_ALIASES[key] || !values[canonicalKey]) {
      values[canonicalKey] = strVal;
    }
    importedKeys.add(canonicalKey);
  } else {
    unknownKeys.add(key);
  }
}

export function parseEnvImportPayload(rawText: string): ParsedEnvImportResult {
  const text = String(rawText || '').trim();
  const values: Partial<EnvConfigurationValues> = {};
  const importedKeys = new Set<string>();
  const unknownKeys = new Set<string>();
  let format: 'json' | 'dotenv' = 'dotenv';

  if (!text) {
    return { values, importedKeys: [], unknownKeys: [], detectedTarget: null, format };
  }

  if (text.startsWith('{') || text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text);
      format = 'json';
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (entry && typeof entry === 'object' && typeof entry.name === 'string') {
            normalizeAndAssignKey(entry.name, entry.value ?? '', values, importedKeys, unknownKeys);
          }
        }
      } else if (parsed && typeof parsed === 'object') {
        const container =
          parsed.vars && typeof parsed.vars === 'object'
            ? parsed.vars
            : parsed.env_vars && typeof parsed.env_vars === 'object'
              ? parsed.env_vars
              : parsed;
        for (const [k, v] of Object.entries(container)) {
          if (v && typeof v === 'object' && 'value' in (v as any)) {
            normalizeAndAssignKey(k, (v as any).value, values, importedKeys, unknownKeys);
          } else if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
            normalizeAndAssignKey(k, v, values, importedKeys, unknownKeys);
          }
        }
      }
    } catch {
      format = 'dotenv';
    }
  }

  if (format === 'dotenv') {
    const lines = text.split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const cleaned = line.startsWith('export ') ? line.slice(7).trim() : line;
      const eqIdx = cleaned.indexOf('=');
      if (eqIdx <= 0) continue;
      const rawKey = cleaned.slice(0, eqIdx).trim();
      const rawVal = cleaned.slice(eqIdx + 1);
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(rawKey)) continue;
      normalizeAndAssignKey(rawKey, unquoteEnvValue(rawVal), values, importedKeys, unknownKeys);
    }
  }

  let detectedTarget: CloudflareEnvTarget | null = null;
  const appEnv = (values.APP_ENV || '').trim().toLowerCase();
  const nodeEnv = (values.NODE_ENV || '').trim().toLowerCase();
  if (appEnv === 'preview' || appEnv === 'staging' || nodeEnv === 'development') {
    detectedTarget = 'preview';
  } else if (appEnv === 'production' || appEnv === 'prod') {
    detectedTarget = 'production';
  }

  return {
    values,
    importedKeys: Array.from(importedKeys),
    unknownKeys: Array.from(unknownKeys),
    detectedTarget,
    format
  };
}

export function formatWranglerBulkJson(
  envValues: EnvConfigurationValues,
  target: CloudflareEnvTarget
): string {
  const payload: Record<string, string> = {
    APP_ENV: envValues.APP_ENV || (target === 'production' ? 'production' : 'staging'),
    NODE_ENV: envValues.NODE_ENV || 'production'
  };

  for (const [key, value] of Object.entries(envValues)) {
    if (key === 'APP_ENV' || key === 'NODE_ENV') continue;
    const trimmed = String(value ?? '').trim();
    if (trimmed.length > 0) {
      payload[key] = trimmed;
    }
  }

  return JSON.stringify(payload, null, 2);
}
