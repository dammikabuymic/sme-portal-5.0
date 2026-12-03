import { getNeonSql, isUseNeon, logSanitizedEvent } from '../../kernel';
import { EdgeAuthService, AdminUser } from '../../../services/authService';
import { AuthResponse } from './iamTypes';
import { verifyPassword } from './iamCrypto';
import { getPasswordExpiryDays, getSecurityPolicy } from './iamPolicy';
import {
  memoryUsers,
  failedLoginAttempts,
  appliedMemoryConsumedFingerprints,
  appliedMemoryEnvEmails
} from './iamMemoryStore';
import { isProductionEnvironment } from '../../core/environment';
import { createRequestSecrets } from '../../core/secrets';
import { isFactoryDefaultPassword, hasAnyFactoryDefaultPasswordHash } from './iamDefaultCredentialGuard';
import { syncEnvCredentialOverrides } from './iamEnvOverride';
import {
  type EnvCredentialSpec,
  resolveEnvCredentialSpecs,
  getSpecMemoryKey,
  constantTimeSecretMatch,
  computeEnvCredentialFingerprint,
  isEnvCredentialFingerprintMatchedInDb,
  isEnvPasswordInDbHistory,
  isEnvPasswordInMemoryHistory
} from './iamEnvOverrideSpecs';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';

async function loadUserRecordByEmail(sql: any, email: string, isProd: boolean): Promise<any | null> {
  if (sql && isUseNeon()) {
    try {
      const rows = await sql`
        SELECT id, tenant_id, email, name, role, password_hash, must_change_password, 
               password_changed_at, password_expires_at, failed_login_attempts, locked_until, is_active
        FROM users
        WHERE LOWER(TRIM(email)) = ${email}
        ORDER BY COALESCE(is_active, TRUE) DESC, updated_at DESC NULLS LAST, id ASC
        LIMIT 1;
      `;
      return rows && rows.length > 0 ? rows[0] : null;
    } catch (err: any) {
      if (isProd || isUseNeon()) {
        throw new Error('FAIL_CLOSED: Authoritative PostgreSQL IAM lookup failed: ' + err.message);
      }
      console.warn('[IAMAuthOps] Database user lookup error, falling back to memory IAM registry:', err.message);
      return memoryUsers.get(email) || null;
    }
  } else if (!isProd && !isUseNeon()) {
    return memoryUsers.get(email) || null;
  } else {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is required for authentication.');
  }
}

async function isEnvCredentialSuperseded(
  sql: any,
  userId: string,
  email: string,
  envPassword?: string
): Promise<boolean> {
  if (!envPassword) return false;
  if (sql && isUseNeon()) {
    return isEnvPasswordInDbHistory(sql, userId, envPassword);
  }
  return isEnvPasswordInMemoryHistory(userId, email, envPassword);
}

async function isEnvCredentialAlreadyConsumed(
  sql: any,
  userRecord: any,
  email: string,
  spec: EnvCredentialSpec | undefined,
  holdsFactoryDefault: boolean
): Promise<boolean> {
  if (!spec?.envPassword) return false;
  if (userRecord.must_change_password === false && !holdsFactoryDefault) {
    const { currentFp } = await computeEnvCredentialFingerprint(spec);
    if (sql && isUseNeon()) {
      if (await isEnvCredentialFingerprintMatchedInDb(sql, spec, currentFp, { consumedOnly: true })) {
        return true;
      }
      if (await isEnvPasswordInDbHistory(sql, userRecord.id, spec.envPassword)) {
        return true;
      }
    } else {
      if (appliedMemoryConsumedFingerprints.get(getSpecMemoryKey(spec)) === currentFp) {
        return true;
      }
      if (await isEnvPasswordInMemoryHistory(userRecord.id, email, spec.envPassword)) {
        return true;
      }
    }
  }
  return false;
}

async function getLastTrackedEmailForSpec(sql: any, spec: EnvCredentialSpec): Promise<string | null> {
  if (sql && isUseNeon()) {
    try {
      const rows = await sql`
        SELECT config_value FROM system_configuration
        WHERE config_key = ${spec.lastSyncedEmailConfigKey}
        LIMIT 1;
      `;
      if (Array.isArray(rows) && rows[0]?.config_value) {
        return String(rows[0].config_value).trim().toLowerCase();
      }
    } catch {}
    return null;
  }
  return appliedMemoryEnvEmails.get(spec.lastSyncedEmailConfigKey)?.trim().toLowerCase() || null;
}

async function findGoverningEnvSpecForUser(
  sql: any,
  userRecord: any,
  email: string,
  envSpecs: EnvCredentialSpec[],
  directMatchingSpec?: EnvCredentialSpec
): Promise<EnvCredentialSpec | undefined> {
  const isSpecExplicitEnvSecret = (s: EnvCredentialSpec): boolean =>
    Boolean(s.envEmail) || (Boolean(s.envPassword) && !isFactoryDefaultPassword(s.envPassword));

  if (directMatchingSpec && isSpecExplicitEnvSecret(directMatchingSpec)) {
    if (!directMatchingSpec.isCustomTenant) return directMatchingSpec;
    const userTenantId = resolveCanonicalTenantId(userRecord?.tenant_id);
    if (userTenantId === directMatchingSpec.tenantId || userRecord?.id === directMatchingSpec.canonicalUserId) {
      return directMatchingSpec;
    }
  }

  const rl = String(userRecord?.role || '').trim().toLowerCase();
  if (rl === 'superadmin') {
    const s = envSpecs.find((sp) => sp.specKey === 'SUPERADMIN' && isSpecExplicitEnvSecret(sp));
    if (s) return s;
  }

  if (rl === 'merchantadmin' || rl === 'admin') {
    const userTenantId = resolveCanonicalTenantId(userRecord?.tenant_id);
    const s = envSpecs.find(
      (sp) => sp.specKey === 'MERCHANT_ADMIN' && isSpecExplicitEnvSecret(sp) && sp.tenantId === userTenantId
    );
    if (s) return s;
  }

  if (rl === 'staff' || rl === 'customer') {
    const targetSpecKey = rl === 'staff' ? 'STAFF' : 'FIRST_CUSTOMER';
    const userTenantId = resolveCanonicalTenantId(userRecord?.tenant_id);
    const s = envSpecs.find(
      (sp) => sp.specKey === targetSpecKey && isSpecExplicitEnvSecret(sp) && sp.tenantId === userTenantId
    );
    if (s) {
      const trackedEmail = await getLastTrackedEmailForSpec(sql, s);
      const specTargetEmail = (s.envEmail || s.defaultEmail).trim().toLowerCase();
      if (
        userRecord.id === s.canonicalUserId ||
        s.legacyUserIds.includes(String(userRecord.id)) ||
        s.legacyEmails.includes(email) ||
        specTargetEmail === email ||
        (trackedEmail !== null && trackedEmail === email)
      ) {
        return s;
      }
    }
  }

  return undefined;
}

function formatLockoutError(lockedUntilMs: number): string {
  const remainingMins = Math.max(1, Math.ceil((lockedUntilMs - Date.now()) / 60000));
  return `Account is temporarily locked due to multiple failed login attempts. Please try again in ${remainingMins} minute(s).`;
}

/**
 * Authenticates user against PostgreSQL database and automatically handles
 * first-login setup for environment-configured credentials across all 3 cases:
 *  1) No account in DB -> provisions from verified env secret with mustChangePassword=true
 *  2) DB matches env credential (and not yet changed) -> enforces mustChangePassword=true
 *  3) DB differs from env credential (and env secret has not been superseded in history) -> replaces DB credential with mustChangePassword=true
 */
export async function authenticateUser(
  rawEmail: string,
  candidatePassword: string,
  contextEnv?: any
): Promise<AuthResponse> {
  if (!rawEmail || !candidatePassword) {
    return { success: false, error: 'Email and password are required.' };
  }

  const email = rawEmail.toLowerCase().trim();
  const runtimeEnv = createRequestSecrets(contextEnv);
  const envSpecs = resolveEnvCredentialSpecs(runtimeEnv);
  const matchingSpec = envSpecs.find((spec) => {
    const specEmail = (spec.envEmail || spec.defaultEmail).trim().toLowerCase();
    return specEmail === email && Boolean(spec.envPassword);
  });

  const sql = getNeonSql();
  const isProd = isProductionEnvironment(runtimeEnv);
  const attemptInfo = failedLoginAttempts.get(email);
  const memLockedUntil = attemptInfo && attemptInfo.lockedUntil > Date.now() ? attemptInfo.lockedUntil : 0;

  let userRecord = await loadUserRecordByEmail(sql, email, isProd);
  const matchesEnvCredential = Boolean(
    matchingSpec?.envPassword && (await constantTimeSecretMatch(candidatePassword, matchingSpec.envPassword))
  );

  // Case 1: No existing user in DB -> if verified env credential matches, provision DB user with must_change_password=TRUE
  if (!userRecord) {
    if (memLockedUntil > Date.now()) {
      return { success: false, error: formatLockoutError(memLockedUntil) };
    }
    if (matchesEnvCredential && matchingSpec) {
      await syncEnvCredentialOverrides(sql && isUseNeon() ? sql : null, runtimeEnv, {
        forceCheckDb: true,
        skipFactoryDefaultScan: true,
        forceOverwritePasswords: true,
        targetSpecKeys: [matchingSpec.specKey],
        mustChangePasswordOnOverwrite: true
      });
      userRecord = await loadUserRecordByEmail(sql, email, isProd);
      if (userRecord) {
        logSanitizedEvent(
          'info',
          'iam_first_login_env_provision_applied',
          `Provisioned first-login account ${userRecord.id} (${userRecord.role}) from environment secret with mandatory password change`,
          { userId: userRecord.id, role: userRecord.role, specKey: matchingSpec.specKey }
        );
      }
    }
    if (!userRecord) {
      return { success: false, error: 'Invalid email or password.' };
    }
  }

  if (!userRecord.is_active) {
    return { success: false, error: 'Account is deactivated. Please contact support.' };
  }

  const dbLockedUntil =
    userRecord.locked_until && new Date(userRecord.locked_until).getTime() > Date.now()
      ? new Date(userRecord.locked_until).getTime()
      : 0;
  let effectiveLockedUntil = Math.max(memLockedUntil, dbLockedUntil);

  // Verify PBKDF2 password hash strictly against database record
  let isValid = await verifyPassword(candidatePassword, userRecord.password_hash);

  // Case 3: DB has a different password from the environment credential -> if the candidate password
  // verifies in constant time against the active environment credential AND that env credential has NOT
  // already been superseded by a user password change in password_history, synchronize the DB to the
  // env credential with must_change_password=TRUE and clear stale mismatch lockouts.
  if (!isValid && matchesEnvCredential && matchingSpec?.envPassword) {
    const holdsFactoryDefault = await hasAnyFactoryDefaultPasswordHash(
      String(userRecord.password_hash || ''),
      String(userRecord.role || '')
    );
    const alreadySuperseded = await isEnvCredentialAlreadyConsumed(
      sql,
      userRecord,
      email,
      matchingSpec,
      holdsFactoryDefault
    );
    if (!alreadySuperseded) {
      await syncEnvCredentialOverrides(sql && isUseNeon() ? sql : null, runtimeEnv, {
        forceCheckDb: true,
        skipFactoryDefaultScan: true,
        forceOverwritePasswords: true,
        targetSpecKeys: [matchingSpec.specKey],
        mustChangePasswordOnOverwrite: true
      });
      const reloadedUser = await loadUserRecordByEmail(sql, email, isProd);
      if (reloadedUser && reloadedUser.is_active && (await verifyPassword(candidatePassword, reloadedUser.password_hash))) {
        userRecord = reloadedUser;
        isValid = true;
        effectiveLockedUntil = 0;
        logSanitizedEvent(
          'info',
          'iam_first_login_env_sync_applied',
          `Synchronized first-login environment credential for ${userRecord.role} (${userRecord.id}) with mandatory password change`,
          { userId: userRecord.id, role: userRecord.role, specKey: matchingSpec.specKey }
        );
      }
    }
  }

  if (!isValid) {
    if (effectiveLockedUntil > Date.now()) {
      return { success: false, error: formatLockoutError(effectiveLockedUntil) };
    }

    const secPolicy = await getSecurityPolicy().catch(() => ({ maxFailedLoginAttempts: 5 }));
    const maxAttempts = Math.max(3, Math.min(20, Number(secPolicy.maxFailedLoginAttempts) || 5));
    const prevAttempts = Math.max(Number(userRecord.failed_login_attempts) || 0, Number(attemptInfo?.count) || 0);
    const curAttempts = prevAttempts + 1;
    if (curAttempts >= maxAttempts) {
      const lockedUntilMs = Date.now() + 15 * 60 * 1000;
      failedLoginAttempts.set(email, { count: curAttempts, lockedUntil: lockedUntilMs });
      if (sql && isUseNeon()) {
        try {
          await sql`
            UPDATE users 
            SET failed_login_attempts = ${curAttempts}, 
                locked_until = ${new Date(lockedUntilMs).toISOString()}
            WHERE id = ${userRecord.id};
          `;
        } catch (e: any) {
          console.warn('[IAMAuthOps] Failed to persist lockout state to DB:', e.message);
        }
      }
      return {
        success: false,
        error: `Account is temporarily locked due to ${maxAttempts} consecutive failed login attempts. Please try again in 15 minutes.`
      };
    } else {
      failedLoginAttempts.set(email, { count: curAttempts, lockedUntil: 0 });
      if (sql && isUseNeon()) {
        try {
          await sql`
            UPDATE users 
            SET failed_login_attempts = ${curAttempts}
            WHERE id = ${userRecord.id};
          `;
        } catch (e: any) {
          console.warn('[IAMAuthOps] Failed to persist failed attempt count to DB:', e.message);
        }
      }
      return {
        success: false,
        error: `Invalid email or password. Attempt ${curAttempts} of ${maxAttempts} before account lockout.`
      };
    }
  }

  // Enforce brute-force lockout when matching the existing DB credential
  if (effectiveLockedUntil > Date.now()) {
    if (matchesEnvCredential) {
      effectiveLockedUntil = 0;
    } else {
      return { success: false, error: formatLockoutError(effectiveLockedUntil) };
    }
  }

  // Defense-in-depth: if user authenticated against a stale old DB password or replaced email while an
  // active unconsumed env credential governs this account, immediately overwrite DB & reject stale secret.
  const governingSpec = await findGoverningEnvSpecForUser(sql, userRecord, email, envSpecs, matchingSpec);
  if (governingSpec) {
    const governingTargetEmail = (governingSpec.envEmail || governingSpec.defaultEmail).trim().toLowerCase();
    const isEmailReplaced = governingSpec.envEmail && governingTargetEmail !== email;
    const isPasswordReplaced = Boolean(
      governingSpec.envPassword && !(await constantTimeSecretMatch(candidatePassword, governingSpec.envPassword))
    );

    if (isEmailReplaced || isPasswordReplaced) {
      const holdsFactoryDefault = await hasAnyFactoryDefaultPasswordHash(
        String(userRecord.password_hash || ''),
        String(userRecord.role || '')
      );
      const alreadyConsumed = await isEnvCredentialAlreadyConsumed(
        sql,
        userRecord,
        governingTargetEmail,
        governingSpec,
        holdsFactoryDefault
      );
      if (!alreadyConsumed) {
        await syncEnvCredentialOverrides(sql && isUseNeon() ? sql : null, runtimeEnv, {
          forceCheckDb: true,
          skipFactoryDefaultScan: true,
          forceOverwritePasswords: true,
          targetSpecKeys: [governingSpec.specKey],
          mustChangePasswordOnOverwrite: true
        });
        return { success: false, error: 'Invalid email or password.' };
      }
    }
  }

  // Reset failed login attempts on valid authentication
  failedLoginAttempts.delete(email);
  const memExisting = memoryUsers.get(email);
  if (memExisting) {
    memExisting.failed_login_attempts = 0;
    memExisting.locked_until = null;
  }
  if (sql && isUseNeon()) {
    try {
      await sql`
        UPDATE users 
        SET failed_login_attempts = 0, 
            locked_until = NULL
        WHERE id = ${userRecord.id};
      `;
    } catch (e: any) {
      console.warn('[IAMAuthOps] Failed to reset DB failed attempts on success:', e.message);
    }
  }

  // Evaluate first-login enforcement (Case 2 matching env credential, or factory default) & 90-day expiry policy
  const now = new Date();
  let mustChangePassword = Boolean(userRecord.must_change_password);
  const matchedFactoryDefault = isFactoryDefaultPassword(candidatePassword);
  const matchedUnsupersededEnvCredential =
    matchesEnvCredential &&
    !mustChangePassword &&
    !(await isEnvCredentialAlreadyConsumed(sql, userRecord, email, matchingSpec, false));

  if ((matchedFactoryDefault || matchedUnsupersededEnvCredential) && !mustChangePassword) {
    mustChangePassword = true;
    const mem = memoryUsers.get(email);
    if (mem) {
      mem.must_change_password = true;
    }
    if (sql && isUseNeon()) {
      try {
        await sql`
          UPDATE users
          SET must_change_password = TRUE,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${userRecord.id};
        `;
      } catch (e: any) {
        console.warn('[IAMAuthOps] Failed to persist mandatory password change flag:', e.message);
      }
    }
    logSanitizedEvent(
      'info',
      matchedFactoryDefault ? 'iam_factory_default_login_prompt_activated' : 'iam_first_login_env_prompt_activated',
      `Mandatory password change activated for ${userRecord.role} (${userRecord.id})`,
      { userId: userRecord.id, role: userRecord.role }
    );
  }
  let passwordExpired = false;
  let expiryWarning: string | undefined = undefined;
  let expiresInDays: number | undefined = undefined;

  const configuredExpiryDays = await getPasswordExpiryDays();
  const changedAt = userRecord.password_changed_at ? new Date(userRecord.password_changed_at) : null;
  const expiresAt = userRecord.password_expires_at
    ? new Date(userRecord.password_expires_at)
    : (configuredExpiryDays > 0 && changedAt ? new Date(changedAt.getTime() + configuredExpiryDays * 86400 * 1000) : null);

  if (expiresAt) {
    const diffMs = expiresAt.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (86400 * 1000));

    if (diffMs <= 0) {
      mustChangePassword = true;
      passwordExpired = true;
      expiryWarning = `Security Notice: Your password has expired (3-month policy). You must update your password to proceed.`;
    } else if (diffDays <= 14) {
      expiresInDays = diffDays;
      expiryWarning = `Security Notice: Your password expires in ${diffDays} day(s) under the 3-month policy. Please update it soon.`;
    }
  }

  // Authoritative canonical tenant ID resolution
  const authoritativeTenantId = resolveCanonicalTenantId(userRecord.tenant_id);
  if (userRecord.tenant_id !== authoritativeTenantId) {
    userRecord.tenant_id = authoritativeTenantId;
    if (sql && isUseNeon()) {
      try {
        await sql`
          UPDATE users
          SET tenant_id = ${authoritativeTenantId},
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${userRecord.id};
        `;
      } catch (e: any) {
        console.warn('[IAMAuthOps] Failed to normalize user tenantId in DB:', e.message);
      }
    }
  }

  // Issue cryptographic JWT session token
  const tokenPayload: AdminUser = {
    id: userRecord.id,
    email: userRecord.email,
    name: userRecord.name,
    role: userRecord.role as any,
    tenantId: authoritativeTenantId,
    mustChangePassword
  };

  const token = await EdgeAuthService.generateToken(tokenPayload, contextEnv);

  logSanitizedEvent('info', 'user_authenticated', `User ${userRecord.id} authenticated successfully`, {
    userId: userRecord.id,
    role: userRecord.role,
    tenantId: authoritativeTenantId,
    mustChangePassword
  });

  return {
    success: true,
    token,
    user: {
      id: userRecord.id,
      email: userRecord.email,
      name: userRecord.name,
      role: userRecord.role,
      tenantId: authoritativeTenantId,
      mustChangePassword,
      passwordExpired,
      expiryWarning,
      expiresInDays
    }
  };
}

export { changePassword } from './iamPasswordOps';
export { registerCustomer } from './iamCustomerOps';

