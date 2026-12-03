import { getNeonSql, isUseNeon } from '../../kernel';
import { createRequestSecrets } from '../../core/secrets';
import { verifyPassword } from './iamCrypto';
import {
  memoryPasswordHistory,
  appliedMemoryEnvFingerprints,
  appliedMemoryForceFingerprints,
  appliedMemoryConsumedFingerprints,
  appliedMemoryEnvEmails
} from './iamMemoryStore';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  CANONICAL_SYSTEM_TENANT_ID,
  ID_PREFIX,
  generateDeterministicSystemId
} from '../../../utils/idGenerator';

export interface EnvCredentialSpec {
  specKey: 'SUPERADMIN' | 'MERCHANT_ADMIN' | 'STAFF' | 'FIRST_CUSTOMER';
  configKey: string;
  lastSyncedEmailConfigKey: string;
  isCustomTenant: boolean;
  canonicalUserId: string;
  canonicalCustomerId?: string;
  legacyUserIds: string[];
  legacyEmails: string[];
  defaultEmail: string;
  defaultName: string;
  defaultFirstName?: string;
  defaultSurname?: string;
  role: 'SuperAdmin' | 'MerchantAdmin' | 'Staff' | 'Customer';
  tenantId: string;
  envEmail?: string;
  envPassword?: string;
}

export interface EnvOverrideSyncResult {
  syncedSpecs: string[];
  suppressedLegacyEmails: string[];
  skippedSpecs: string[];
  reconciledFactoryDefaults?: string[];
}

const CUSTOM_DEFAULT_TENANT_REGEX = /^TNT-DEF-[A-Z0-9]{1,12}$/;

/**
 * Normalizes merchant tenant scope for environment credential sync:
 * - Unset, TNT-DEF-001, legacy defaults, or any format other than TNT-DEF-xxx -> overwrite TNT-DEF-001.
 * - Distinct valid TNT-DEF-xxx (e.g. TNT-DEF-002, TNT-DEF-003) -> provision/manage new accounts under that tenant ID.
 */
export function resolveEnvMerchantTenantScope(rawTenant?: string | null): {
  tenantId: string;
  isCustomDefaultTenant: boolean;
} {
  const trimmed = String(rawTenant || '').trim();
  if (!trimmed) {
    return { tenantId: CANONICAL_DEFAULT_TENANT_ID, isCustomDefaultTenant: false };
  }
  const upper = trimmed.toUpperCase();
  if (upper === CANONICAL_DEFAULT_TENANT_ID) {
    return { tenantId: CANONICAL_DEFAULT_TENANT_ID, isCustomDefaultTenant: false };
  }
  if (CUSTOM_DEFAULT_TENANT_REGEX.test(upper)) {
    return { tenantId: upper, isCustomDefaultTenant: true };
  }
  return { tenantId: CANONICAL_DEFAULT_TENANT_ID, isCustomDefaultTenant: false };
}

export function getSpecMemoryKey(spec: Pick<EnvCredentialSpec, 'specKey' | 'tenantId' | 'isCustomTenant'>): string {
  return spec.isCustomTenant ? `${spec.specKey}:${spec.tenantId}` : spec.specKey;
}

function readFirstNonEmpty(env: Record<string, string | undefined>, keys: string[]): string | undefined {
  for (const k of keys) {
    const val = env[k];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return undefined;
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const cryptoObj = typeof globalThis !== 'undefined' ? (globalThis as any).crypto : undefined;
  if (cryptoObj?.subtle?.digest) {
    const buf = await cryptoObj.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic FNV-1a hex if subtle crypto unavailable in constrained test shim
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < bytes.length; i++) {
    h1 = Math.imul(h1 ^ bytes[i], 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ((bytes[i] << 5) | i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/**
 * Constant-time equality comparison using SHA-256 digests so lengths and byte differences
 * cannot be inferred through timing side channels.
 */
export async function constantTimeSecretMatch(a: string, b: string): Promise<boolean> {
  if (!a || !b) return false;
  const [ha, hb] = await Promise.all([sha256Hex(`envsec:${a}`), sha256Hex(`envsec:${b}`)]);
  if (ha.length !== hb.length) return false;
  let diff = 0;
  for (let i = 0; i < ha.length; i++) {
    diff |= ha.charCodeAt(i) ^ hb.charCodeAt(i);
  }
  return diff === 0;
}

export function resolveEnvCredentialSpecs(contextEnv?: any): EnvCredentialSpec[] {
  const env = createRequestSecrets(contextEnv);

  const superEmail = readFirstNonEmpty(env, ['SUPERADMIN_EMAIL', 'SUPER_ADMIN_EMAIL'])?.toLowerCase();
  const superPass = readFirstNonEmpty(env, ['SUPERADMIN_PASSWORD', 'SUPER_ADMIN_PASSWORD', 'SUPERADMIN_INITIAL_PASSWORD']);

  const adminEmail = readFirstNonEmpty(env, ['MERCHANT_ADMIN_EMAIL', 'ADMIN_EMAIL'])?.toLowerCase();
  const adminPass = readFirstNonEmpty(env, ['MERCHANT_ADMIN_PASSWORD', 'ADMIN_PASSWORD', 'MERCHANT_ADMIN_INITIAL_PASSWORD']);

  const staffEmail = readFirstNonEmpty(env, ['STAFF_EMAIL', 'MERCHANT_STAFF_EMAIL'])?.toLowerCase();
  const staffPass = readFirstNonEmpty(env, ['STAFF_PASSWORD', 'MERCHANT_STAFF_PASSWORD', 'STAFF_INITIAL_PASSWORD']);

  const custEmail = readFirstNonEmpty(env, ['CUSTOMER_EMAIL', 'TEST_CUSTOMER_EMAIL', 'FIRST_CUSTOMER_EMAIL'])?.toLowerCase();
  const custPass = readFirstNonEmpty(env, ['CUSTOMER_PASSWORD', 'TEST_CUSTOMER_PASSWORD', 'FIRST_CUSTOMER_PASSWORD', 'CUSTOMER_INITIAL_PASSWORD']);

  const configuredMerchantTenant = readFirstNonEmpty(env, ['MERCHANT_TENANT_ID', 'TENANT_ID']);
  const tenantScope = resolveEnvMerchantTenantScope(configuredMerchantTenant);
  const merchantTenantId = tenantScope.tenantId;
  const isCustomTenant = tenantScope.isCustomDefaultTenant;
  const tenantSuffix = isCustomTenant ? `_${merchantTenantId}` : '';

  return [
    {
      specKey: 'SUPERADMIN',
      configKey: 'ENV_OVERRIDE_FP_SUPERADMIN',
      lastSyncedEmailConfigKey: 'ENV_OVERRIDE_EMAIL_SUPERADMIN',
      isCustomTenant: false,
      canonicalUserId: 'USR-SYS-0001',
      legacyUserIds: ['USR-00000000-0000-4000-8000-000000000001', 'usr-superadmin'],
      legacyEmails: ['superadmin@ceylonorganics.com'],
      defaultEmail: 'superadmin@ceylonorganics.com',
      defaultName: 'Platform Super Admin',
      role: 'SuperAdmin',
      tenantId: CANONICAL_SYSTEM_TENANT_ID,
      envEmail: superEmail,
      envPassword: superPass
    },
    isCustomTenant
      ? {
          specKey: 'MERCHANT_ADMIN',
          configKey: `ENV_OVERRIDE_FP_MERCHANT_ADMIN${tenantSuffix}`,
          lastSyncedEmailConfigKey: `ENV_OVERRIDE_EMAIL_MERCHANT_ADMIN${tenantSuffix}`,
          isCustomTenant: true,
          canonicalUserId: generateDeterministicSystemId(ID_PREFIX.USER, `MERCHANT_ADMIN:${merchantTenantId}`, 'ADM'),
          legacyUserIds: [],
          legacyEmails: [],
          defaultEmail: `admin+${merchantTenantId.toLowerCase()}@ceylonorganics.com`,
          defaultName: 'Store Administrator',
          role: 'MerchantAdmin',
          tenantId: merchantTenantId,
          envEmail: adminEmail,
          envPassword: adminPass
        }
      : {
          specKey: 'MERCHANT_ADMIN',
          configKey: 'ENV_OVERRIDE_FP_MERCHANT_ADMIN',
          lastSyncedEmailConfigKey: 'ENV_OVERRIDE_EMAIL_MERCHANT_ADMIN',
          isCustomTenant: false,
          canonicalUserId: 'USR-ADM-0002',
          legacyUserIds: ['USR-00000000-0000-4000-8000-000000000002', 'usr-admin-01', 'usr-merchant-admin'],
          legacyEmails: ['admin@ceylonorganics.com', 'admin@ceylonorganics.lk'],
          defaultEmail: 'admin@ceylonorganics.com',
          defaultName: 'Store Administrator',
          role: 'MerchantAdmin',
          tenantId: CANONICAL_DEFAULT_TENANT_ID,
          envEmail: adminEmail,
          envPassword: adminPass
        },
    isCustomTenant
      ? {
          specKey: 'STAFF',
          configKey: `ENV_OVERRIDE_FP_STAFF${tenantSuffix}`,
          lastSyncedEmailConfigKey: `ENV_OVERRIDE_EMAIL_STAFF${tenantSuffix}`,
          isCustomTenant: true,
          canonicalUserId: generateDeterministicSystemId(ID_PREFIX.USER, `STAFF:${merchantTenantId}`, 'STF'),
          legacyUserIds: [],
          legacyEmails: [],
          defaultEmail: `staff+${merchantTenantId.toLowerCase()}@ceylonorganics.com`,
          defaultName: 'Store Staff Member',
          role: 'Staff',
          tenantId: merchantTenantId,
          envEmail: staffEmail,
          envPassword: staffPass
        }
      : {
          specKey: 'STAFF',
          configKey: 'ENV_OVERRIDE_FP_STAFF',
          lastSyncedEmailConfigKey: 'ENV_OVERRIDE_EMAIL_STAFF',
          isCustomTenant: false,
          canonicalUserId: 'USR-STF-0003',
          legacyUserIds: ['USR-00000000-0000-4000-8000-000000000003', 'usr-staff-01', 'usr-staff-manager'],
          legacyEmails: ['staff@ceylonorganics.com', 'manager@ceylonorganics.lk'],
          defaultEmail: 'staff@ceylonorganics.com',
          defaultName: 'Store Staff Member',
          role: 'Staff',
          tenantId: CANONICAL_DEFAULT_TENANT_ID,
          envEmail: staffEmail,
          envPassword: staffPass
        },
    isCustomTenant
      ? {
          specKey: 'FIRST_CUSTOMER',
          configKey: `ENV_OVERRIDE_FP_FIRST_CUSTOMER${tenantSuffix}`,
          lastSyncedEmailConfigKey: `ENV_OVERRIDE_EMAIL_FIRST_CUSTOMER${tenantSuffix}`,
          isCustomTenant: true,
          canonicalUserId: generateDeterministicSystemId(ID_PREFIX.USER, `FIRST_CUSTOMER:${merchantTenantId}`, 'CST'),
          canonicalCustomerId: generateDeterministicSystemId(ID_PREFIX.CUSTOMER, `FIRST_CUSTOMER:${merchantTenantId}`, 'CMB'),
          legacyUserIds: [],
          legacyEmails: [],
          defaultEmail: `customer+${merchantTenantId.toLowerCase()}@ceylonorganics.com`,
          defaultName: 'Store Test Customer',
          defaultFirstName: 'Store',
          defaultSurname: 'Customer',
          role: 'Customer',
          tenantId: merchantTenantId,
          envEmail: custEmail,
          envPassword: custPass
        }
      : {
          specKey: 'FIRST_CUSTOMER',
          configKey: 'ENV_OVERRIDE_FP_FIRST_CUSTOMER',
          lastSyncedEmailConfigKey: 'ENV_OVERRIDE_EMAIL_FIRST_CUSTOMER',
          isCustomTenant: false,
          canonicalUserId: 'USR-CST-0004',
          canonicalCustomerId: 'CST-CMB-0004',
          legacyUserIds: ['USR-00000000-0000-4000-8000-000000000004', 'USR-CST-0001', 'usr-cust-anura'],
          legacyEmails: ['anura@example.com', 'customer@ceylonorganics.com'],
          defaultEmail: 'anura@example.com',
          defaultName: 'Anura Wijesinghe',
          defaultFirstName: 'Anura',
          defaultSurname: 'Wijesinghe',
          role: 'Customer',
          tenantId: CANONICAL_DEFAULT_TENANT_ID,
          envEmail: custEmail,
          envPassword: custPass
        }
  ];
}

export async function computeEnvCredentialFingerprint(
  spec: EnvCredentialSpec
): Promise<{ targetEmail: string; currentFp: string }> {
  const targetEmail = (spec.envEmail || spec.defaultEmail).trim().toLowerCase();
  const fpSource = spec.isCustomTenant
    ? `v1|${spec.specKey}|${spec.tenantId}|${targetEmail}|${spec.envPassword ? 'P:' + spec.envPassword : 'NO_PASS'}`
    : `v1|${spec.specKey}|${targetEmail}|${spec.envPassword ? 'P:' + spec.envPassword : 'NO_PASS'}`;
  const currentFp = await sha256Hex(fpSource);
  return { targetEmail, currentFp };
}

export async function isEnvCredentialFingerprintMatchedInDb(
  sql: any,
  spec: EnvCredentialSpec,
  currentFp: string,
  options?: { consumedOnly?: boolean }
): Promise<boolean> {
  if (!sql) return false;
  try {
    const keys = options?.consumedOnly
      ? [`${spec.configKey}_CONSUMED`]
      : [spec.configKey, `${spec.configKey}_FORCED`, `${spec.configKey}_CONSUMED`];
    const rows = await sql`
      SELECT config_key, config_value FROM system_configuration
      WHERE config_key = ANY(${keys});
    `;
    if (Array.isArray(rows)) {
      return rows.some((r: any) => String(r?.config_value || '') === currentFp);
    }
  } catch (err: any) {
    if (!String(err?.message || '').toLowerCase().includes('does not exist')) {
      console.warn('[IAMEnvOverride] Fingerprint lookup warning:', err?.message || err);
    }
  }
  return false;
}

export async function isEnvPasswordInDbHistory(sql: any, userId: string, candidatePass?: string): Promise<boolean> {
  if (!sql || !userId || !candidatePass) return false;
  try {
    const rows = await sql`
      SELECT password_hash FROM password_history
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT 25;
    `;
    if (!Array.isArray(rows) || rows.length === 0) return false;
    for (const row of rows) {
      if (row?.password_hash && (await verifyPassword(candidatePass, String(row.password_hash)))) {
        return true;
      }
    }
  } catch {}
  return false;
}

export async function isEnvPasswordInMemoryHistory(userId: string | undefined, email: string, candidatePass?: string): Promise<boolean> {
  if (!candidatePass) return false;
  const entries = [
    ...(userId ? (memoryPasswordHistory.get(userId) || []) : []),
    ...(memoryPasswordHistory.get(email) || [])
  ];
  for (const entry of entries) {
    const h = typeof entry === 'string' ? entry : entry?.hash;
    if (h && (await verifyPassword(candidatePass, h))) {
      return true;
    }
  }
  return false;
}

/**
 * Stamped whenever a user sets, updates, or activates their personal password in the database.
 */
export async function stampEnvOverrideFingerprintForUser(
  email: string,
  role?: string,
  sqlOverride?: any,
  contextEnv?: any
): Promise<void> {
  const normEmail = email.trim().toLowerCase();
  const normRole = String(role || '').trim().toLowerCase();
  const runtimeEnv = createRequestSecrets(contextEnv);
  const specs = resolveEnvCredentialSpecs(runtimeEnv);

  const specMatchesEmail = (s: EnvCredentialSpec) =>
    (s.envEmail && s.envEmail.toLowerCase() === normEmail) ||
    s.defaultEmail.toLowerCase() === normEmail ||
    s.legacyEmails.some((le) => le.toLowerCase() === normEmail);

  const specMatchesRole = (s: EnvCredentialSpec) =>
    !normRole ||
    s.role.toLowerCase() === normRole ||
    (s.role === 'MerchantAdmin' && normRole === 'admin');

  const matchingSpec =
    specs.find((s) => specMatchesEmail(s) && specMatchesRole(s)) ||
    specs.find((s) => specMatchesEmail(s));

  if (!matchingSpec) return;

  const { currentFp } = await computeEnvCredentialFingerprint(matchingSpec);
  const memKey = getSpecMemoryKey(matchingSpec);
  const isForceActive =
    String(runtimeEnv.FORCE_ENV_CREDENTIAL_OVERRIDE || runtimeEnv.FORCE_IAM_ENV_SYNC || '')
      .trim()
      .toLowerCase() === 'true';

  appliedMemoryEnvFingerprints.set(memKey, currentFp);
  appliedMemoryConsumedFingerprints.set(memKey, currentFp);
  appliedMemoryEnvEmails.set(matchingSpec.lastSyncedEmailConfigKey, normEmail);
  if (isForceActive) {
    appliedMemoryForceFingerprints.set(memKey, currentFp);
  }

  const sql = sqlOverride !== undefined ? sqlOverride : (isUseNeon() ? getNeonSql() : null);
  if (sql) {
    try {
      const cfgId = generateDeterministicSystemId(ID_PREFIX.CONFIG, matchingSpec.configKey);
      await sql`
        INSERT INTO system_configuration (id, config_key, config_value, last_updated)
        VALUES (${cfgId}, ${matchingSpec.configKey}, ${currentFp}, CURRENT_TIMESTAMP)
        ON CONFLICT (config_key) DO UPDATE
        SET id = COALESCE(system_configuration.id, EXCLUDED.id),
            config_value = ${currentFp},
            last_updated = CURRENT_TIMESTAMP;
      `;
      const consumedKey = `${matchingSpec.configKey}_CONSUMED`;
      const consumedCfgId = generateDeterministicSystemId(ID_PREFIX.CONFIG, consumedKey);
      await sql`
        INSERT INTO system_configuration (id, config_key, config_value, last_updated)
        VALUES (${consumedCfgId}, ${consumedKey}, ${currentFp}, CURRENT_TIMESTAMP)
        ON CONFLICT (config_key) DO UPDATE
        SET id = COALESCE(system_configuration.id, EXCLUDED.id),
            config_value = ${currentFp},
            last_updated = CURRENT_TIMESTAMP;
      `;
      const emailCfgId = generateDeterministicSystemId(ID_PREFIX.CONFIG, matchingSpec.lastSyncedEmailConfigKey);
      await sql`
        INSERT INTO system_configuration (id, config_key, config_value, last_updated)
        VALUES (${emailCfgId}, ${matchingSpec.lastSyncedEmailConfigKey}, ${normEmail}, CURRENT_TIMESTAMP)
        ON CONFLICT (config_key) DO UPDATE
        SET id = COALESCE(system_configuration.id, EXCLUDED.id),
            config_value = ${normEmail},
            last_updated = CURRENT_TIMESTAMP;
      `;
      if (isForceActive) {
        const forcedKey = `${matchingSpec.configKey}_FORCED`;
        const forcedCfgId = generateDeterministicSystemId(ID_PREFIX.CONFIG, forcedKey);
        await sql`
          INSERT INTO system_configuration (id, config_key, config_value, last_updated)
          VALUES (${forcedCfgId}, ${forcedKey}, ${currentFp}, CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO UPDATE
          SET id = COALESCE(system_configuration.id, EXCLUDED.id),
              config_value = ${currentFp},
              last_updated = CURRENT_TIMESTAMP;
        `;
      }
    } catch (err: any) {
      if (!String(err?.message || '').toLowerCase().includes('does not exist')) {
        console.warn('[IAMEnvOverride] Failed to persist env override fingerprint:', err?.message || err);
      }
    }
  }
}
