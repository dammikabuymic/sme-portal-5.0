import { getNeonSql, isUseNeon, logSanitizedEvent, readDatabase, writeDatabase } from '../../kernel';
import {
  getMemoryExpiryDays,
  setMemoryExpiryDays,
  getMemorySessionTimeoutMinutes,
  setMemorySessionTimeoutMinutes,
  getMemorySecurityPolicy,
  setMemorySecurityPolicy
} from './iamMemoryStore';
import { SecurityPolicyConfig } from './iamTypes';
import { generateDeterministicSystemId, ID_PREFIX, resolveCanonicalTenantId } from '../../../utils/idGenerator';
export { validatePasswordPolicy, checkPasswordHistory } from './iamPasswordPolicy';

/**
 * Retrieves configured password expiry days from database system_configuration.
 */
export async function getPasswordExpiryDays(): Promise<number> {
  const sql = getNeonSql();
  if (!sql) return getMemoryExpiryDays();

  try {
    const rows = await sql`
      SELECT config_value FROM system_configuration WHERE config_key = 'PASSWORD_EXPIRY_DAYS';
    `;
    if (rows && rows.length > 0) {
      const val = parseInt(rows[0].config_value, 10);
      return isNaN(val) ? 90 : val;
    }
  } catch (e) {
    // Fallback
  }
  return 90;
}

/**
 * Updates password expiry days in system_configuration (Super Admin operation).
 */
export async function setPasswordExpiryDays(days: number): Promise<boolean> {
  const validDays = [0, 30, 90].includes(days) ? days : 90;
  const sql = getNeonSql();
  if (!sql) {
    setMemoryExpiryDays(validDays);
    return true;
  }

  try {
    await sql`
      INSERT INTO system_configuration (id, config_key, config_value, last_updated)
      VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'PASSWORD_EXPIRY_DAYS')}, 'PASSWORD_EXPIRY_DAYS', ${String(validDays)}, CURRENT_TIMESTAMP)
      ON CONFLICT (config_key) DO UPDATE
      SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = ${String(validDays)}, last_updated = CURRENT_TIMESTAMP;
    `;
    logSanitizedEvent('info', 'password_policy_updated', `Password expiry policy updated to ${validDays} days`);
    return true;
  } catch (err: any) {
    console.error('[IAMPolicy] Error saving password expiry policy:', err.message);
    return false;
  }
}

export function clampSessionTimeoutMinutes(minutes: unknown): number {
  const n = Number(minutes);
  if (!Number.isFinite(n) || n <= 0) return 30;
  return Math.max(1, Math.min(120, Math.round(n)));
}

/**
 * Synchronous session inactivity timeout lookup using in-memory policy and local DB cache.
 */
export function getSessionTimeoutMinutesSync(): number {
  try {
    const dbCfg = readDatabase()?.config;
    const dbVal = Number(dbCfg?.securitySettings?.sessionTimeoutMinutes);
    if (Number.isFinite(dbVal) && dbVal >= 1 && dbVal <= 120) {
      return Math.round(dbVal);
    }
  } catch {}
  return getMemorySessionTimeoutMinutes();
}

/**
 * Retrieves authoritative session inactivity timeout in minutes (1..120, default 30).
 */
export async function getSessionTimeoutMinutes(): Promise<number> {
  const sql = getNeonSql();
  if (sql && isUseNeon()) {
    try {
      const rows = await sql`
        SELECT config_value FROM system_configuration WHERE config_key = 'SESSION_TIMEOUT_MINUTES';
      `;
      if (rows && rows.length > 0) {
        const parsed = parseInt(String(rows[0].config_value), 10);
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 120) {
          setMemorySessionTimeoutMinutes(parsed);
          return parsed;
        }
      }
    } catch {}
  }

  return getSessionTimeoutMinutesSync();
}

/**
 * Persists configurable idle session timeout (1..120 minutes) across system_configuration,
 * local cache, and tenant store_config so all portals enforce it consistently.
 */
export async function setSessionTimeoutMinutes(
  minutes: number,
  options?: {
    actorId?: string;
    actorEmail?: string;
    actorRole?: string;
    tenantId?: string;
  }
): Promise<{ success: boolean; timeoutMinutes: number; error?: string }> {
  const parsed = Number(minutes);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 1 || parsed > 120) {
    return {
      success: false,
      timeoutMinutes: await getSessionTimeoutMinutes(),
      error: 'Session timeout must be a whole number between 1 and 120 minutes.'
    };
  }

  const validMinutes = Math.max(1, Math.min(120, parsed));
  setMemorySessionTimeoutMinutes(validMinutes);

  const sql = getNeonSql();
  if (sql && isUseNeon()) {
    try {
      await sql`
        INSERT INTO system_configuration (id, config_key, config_value, last_updated)
        VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'SESSION_TIMEOUT_MINUTES')}, 'SESSION_TIMEOUT_MINUTES', ${String(validMinutes)}, CURRENT_TIMESTAMP)
        ON CONFLICT (config_key) DO UPDATE
        SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = ${String(validMinutes)}, last_updated = CURRENT_TIMESTAMP;
      `;
    } catch (err: any) {
      console.error('[IAMPolicy] Error saving session timeout policy to system_configuration:', err.message);
      return { success: false, timeoutMinutes: validMinutes, error: 'Failed to persist session timeout policy.' };
    }
  }

  // Sync store_config.securitySettings.sessionTimeoutMinutes cleanly when available
  try {
    const db = readDatabase();
    if (db) {
      if (!db.config) db.config = {};
      db.config.securitySettings = {
        ...(db.config.securitySettings || {}),
        sessionTimeoutMinutes: validMinutes
      };
      await writeDatabase(db).catch(() => {});
    }
  } catch {}

  if (sql && isUseNeon()) {
    try {
      const { ConfigurationRepository } = await import('../../database/repositories/configurationRepository');
      const targetTenant = options?.tenantId && options.tenantId !== 'TNT-SYS-001'
        ? resolveCanonicalTenantId(options.tenantId)
        : 'default-tenant';
      const existingConfig = await ConfigurationRepository.getConfig(targetTenant).catch(() => ({}));
      await ConfigurationRepository.updateConfig(
        {
          securitySettings: {
            ...(existingConfig?.securitySettings || {}),
            sessionTimeoutMinutes: validMinutes
          }
        },
        targetTenant,
        {
          bypassOnboardingForSystemOp: true,
          actorId: options?.actorId || 'SYSTEM',
          actorEmail: options?.actorEmail,
          actorRole: options?.actorRole || 'MerchantAdmin',
          reason: `Session inactivity timeout updated to ${validMinutes} minutes`,
          operationMode: options?.actorRole === 'SuperAdmin' ? 'SYSTEM_UPDATE' : 'MERCHANT_UPDATE'
        }
      ).catch(() => {});
    } catch {}
  }

  logSanitizedEvent('info', 'session_timeout_policy_updated', `Idle session timeout updated to ${validMinutes} minute(s)`, {
    actorEmail: options?.actorEmail,
    actorRole: options?.actorRole,
    timeoutMinutes: validMinutes
  });

  return { success: true, timeoutMinutes: validMinutes };
}

export function getSecurityPolicySync(): SecurityPolicyConfig {
  const mem = getMemorySecurityPolicy();
  try {
    const dbCfg = readDatabase()?.config?.securitySettings;
    if (dbCfg && typeof dbCfg === 'object') {
      return {
        sessionTimeoutMinutes: clampSessionTimeoutMinutes(dbCfg.sessionTimeoutMinutes ?? mem.sessionTimeoutMinutes),
        restrictConcurrentSessions: typeof dbCfg.restrictConcurrentSessions === 'boolean' ? dbCfg.restrictConcurrentSessions : mem.restrictConcurrentSessions,
        maxConcurrentSessions: Math.max(1, Math.min(10, Number(dbCfg.maxConcurrentSessions ?? mem.maxConcurrentSessions) || 2)),
        enforceIpBinding: typeof dbCfg.enforceIpBinding === 'boolean' ? dbCfg.enforceIpBinding : mem.enforceIpBinding,
        maxFailedLoginAttempts: Math.max(3, Math.min(20, Number(dbCfg.maxFailedLoginAttempts ?? mem.maxFailedLoginAttempts) || 5)),
      };
    }
  } catch {}
  return mem;
}

export async function getSecurityPolicy(): Promise<SecurityPolicyConfig> {
  const sql = getNeonSql();
  if (sql && isUseNeon()) {
    try {
      const rows = await sql`
        SELECT config_value FROM system_configuration WHERE config_key = 'SECURITY_POLICY_JSON';
      `;
      if (rows && rows.length > 0 && rows[0].config_value) {
        const parsed = JSON.parse(String(rows[0].config_value));
        const normalized = setMemorySecurityPolicy(parsed);
        return normalized;
      }
    } catch {}
  }
  const timeoutMinutes = await getSessionTimeoutMinutes();
  const synced = getSecurityPolicySync();
  return { ...synced, sessionTimeoutMinutes: timeoutMinutes };
}

export async function setSecurityPolicy(
  updates: Partial<SecurityPolicyConfig>,
  options?: {
    actorId?: string;
    actorEmail?: string;
    actorRole?: string;
    tenantId?: string;
  }
): Promise<{ success: boolean; policy: SecurityPolicyConfig; error?: string }> {
  const next = setMemorySecurityPolicy(updates);
  if (updates.sessionTimeoutMinutes !== undefined) {
    const res = await setSessionTimeoutMinutes(next.sessionTimeoutMinutes, options);
    if (!res.success) {
      return { success: false, policy: getMemorySecurityPolicy(), error: res.error };
    }
  }

  const sql = getNeonSql();
  if (sql && isUseNeon()) {
    try {
      await sql`
        INSERT INTO system_configuration (id, config_key, config_value, last_updated)
        VALUES (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'SECURITY_POLICY_JSON')}, 'SECURITY_POLICY_JSON', ${JSON.stringify(next)}, CURRENT_TIMESTAMP)
        ON CONFLICT (config_key) DO UPDATE
        SET id = COALESCE(system_configuration.id, EXCLUDED.id), config_value = ${JSON.stringify(next)}, last_updated = CURRENT_TIMESTAMP;
      `;
    } catch (err: any) {
      console.error('[IAMPolicy] Error saving security policy JSON:', err.message);
    }
  }

  try {
    const db = readDatabase();
    if (db) {
      if (!db.config) db.config = {};
      db.config.securitySettings = {
        ...(db.config.securitySettings || {}),
        ...next,
      };
      await writeDatabase(db).catch(() => {});
    }
  } catch {}

  if (sql && isUseNeon()) {
    try {
      const { ConfigurationRepository } = await import('../../database/repositories/configurationRepository');
      const targetTenant = options?.tenantId && options.tenantId !== 'TNT-SYS-001'
        ? resolveCanonicalTenantId(options.tenantId)
        : 'default-tenant';
      const existingConfig = await ConfigurationRepository.getConfig(targetTenant).catch(() => ({}));
      await ConfigurationRepository.updateConfig(
        {
          securitySettings: {
            ...(existingConfig?.securitySettings || {}),
            ...next,
          }
        },
        targetTenant,
        {
          bypassOnboardingForSystemOp: true,
          actorId: options?.actorId || 'SYSTEM',
          actorEmail: options?.actorEmail,
          actorRole: options?.actorRole || 'MerchantAdmin',
          reason: 'Security policy settings updated',
          operationMode: options?.actorRole === 'SuperAdmin' ? 'SYSTEM_UPDATE' : 'MERCHANT_UPDATE'
        }
      ).catch(() => {});
    } catch {}
  }

  logSanitizedEvent('info', 'security_policy_updated', 'Security policy updated', {
    actorEmail: options?.actorEmail,
    actorRole: options?.actorRole,
    ...next
  });

  return { success: true, policy: next };
}


