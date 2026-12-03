import { hashPassword, verifyPassword } from './iamCrypto';
import {
  memoryUsers,
  appliedMemoryEnvFingerprints,
  appliedMemoryForceFingerprints,
  appliedMemoryConsumedFingerprints,
  appliedMemoryEnvEmails,
  failedLoginAttempts
} from './iamMemoryStore';
import { clearDistributedRateLimit } from '../../security/rateLimiter';
import { CANONICAL_DEFAULT_TENANT_ID, generateRawUuid } from '../../../utils/idGenerator';
import {
  EnvCredentialSpec,
  computeEnvCredentialFingerprint,
  getSpecMemoryKey,
  isEnvPasswordInMemoryHistory
} from './iamEnvOverrideSpecs';
import { hasAnyFactoryDefaultPasswordHash } from './iamDefaultCredentialGuard';

export async function syncMemoryEnvCredentialOverrides(params: {
  specs: EnvCredentialSpec[];
  combinedDigest: string;
  forceOverwrite: boolean;
  forceOverwritePasswords?: boolean;
  targetSpecKeys?: EnvCredentialSpec['specKey'][];
  mustChangePasswordOnOverwrite?: boolean;
  completedForceDigests: Set<string>;
  syncedSpecs: string[];
  suppressedLegacyEmails: string[];
  skippedSpecs: string[];
}): Promise<void> {
  const {
    specs,
    combinedDigest,
    forceOverwrite,
    forceOverwritePasswords,
    targetSpecKeys,
    mustChangePasswordOnOverwrite,
    completedForceDigests,
    syncedSpecs,
    suppressedLegacyEmails,
    skippedSpecs
  } = params;

  const mustChangeFlag = mustChangePasswordOnOverwrite !== undefined ? Boolean(mustChangePasswordOnOverwrite) : true;

  for (const spec of specs) {
    if (targetSpecKeys && targetSpecKeys.length > 0 && !targetSpecKeys.includes(spec.specKey)) {
      skippedSpecs.push(spec.specKey);
      continue;
    }

    if (!spec.envEmail && !spec.envPassword) {
      skippedSpecs.push(spec.specKey);
      continue;
    }

    const { targetEmail, currentFp } = await computeEnvCredentialFingerprint(spec);
    const memKey = getSpecMemoryKey(spec);
    const prevFp = appliedMemoryEnvFingerprints.get(memKey);
    const prevForceFp = appliedMemoryForceFingerprints.get(memKey);
    const prevConsumedFp = appliedMemoryConsumedFingerprints.get(memKey);
    const lastSyncedEmail = appliedMemoryEnvEmails.get(spec.lastSyncedEmailConfigKey)?.trim().toLowerCase() || null;

    const tenantAliases =
      spec.tenantId === CANONICAL_DEFAULT_TENANT_ID
        ? new Set([CANONICAL_DEFAULT_TENANT_ID, 'default-tenant', 'default', 'test', 'test-tenant'])
        : new Set([spec.tenantId]);
    const tenantAliasLower = new Set(Array.from(tenantAliases).map((t) => t.toLowerCase()));

    const existingMemAtEmail = memoryUsers.get(targetEmail);
    if (existingMemAtEmail) {
      const memTenantLower = String(existingMemAtEmail.tenant_id || CANONICAL_DEFAULT_TENANT_ID).toLowerCase();
      if (!tenantAliasLower.has(memTenantLower) && existingMemAtEmail.id !== spec.canonicalUserId) {
        skippedSpecs.push(spec.specKey);
        continue;
      }
    }

    const targetMem =
      existingMemAtEmail &&
      (!spec.isCustomTenant ||
        tenantAliasLower.has(String(existingMemAtEmail.tenant_id || '').toLowerCase()) ||
        existingMemAtEmail.id === spec.canonicalUserId)
        ? existingMemAtEmail
        : undefined;

    const trackedPrevEmail =
      lastSyncedEmail && lastSyncedEmail !== targetEmail ? lastSyncedEmail : null;

    const isRoleConflict = (u: any): boolean => {
      const rl = String(u?.role || '').trim().toLowerCase();
      if (spec.specKey === 'SUPERADMIN') return rl === 'superadmin';
      if (spec.specKey === 'MERCHANT_ADMIN') {
        const ut = String(u?.tenant_id || CANONICAL_DEFAULT_TENANT_ID).toLowerCase();
        return (rl === 'merchantadmin' || rl === 'admin') && tenantAliasLower.has(ut);
      }
      return false;
    };

    const isConflictingMemoryEntry = (k: string, u: any): boolean => {
      if (k === targetEmail) return false;
      if (u?.is_active === false || k.endsWith('@suppressed.invalid')) return false;
      if (spec.isCustomTenant) {
        const ut = String(u?.tenant_id || '').toLowerCase();
        if (u.id !== spec.canonicalUserId && !tenantAliasLower.has(ut)) {
          return false;
        }
      }
      if (
        u.id === spec.canonicalUserId ||
        spec.legacyUserIds.includes(u.id) ||
        spec.legacyEmails.includes(k) ||
        (trackedPrevEmail !== null && k === trackedPrevEmail)
      ) {
        return true;
      }
      if (isRoleConflict(u)) {
        return true;
      }
      return false;
    };

    const hasUnwantedLegacy = Array.from(memoryUsers.entries()).some(([k, u]) => isConflictingMemoryEntry(k, u));
    const forceAlreadyApplied = completedForceDigests.has(combinedDigest);
    const specEffectiveForce = Boolean(forceOverwritePasswords) || (forceOverwrite && !forceAlreadyApplied);

    const holdsFactoryDefault = Boolean(
      targetMem &&
      spec.envPassword &&
      (await hasAnyFactoryDefaultPasswordHash(String(targetMem.password_hash || ''), spec.role)) &&
      !(await verifyPassword(spec.envPassword, String(targetMem.password_hash || '')))
    );

    // User-owned in-memory password protection
    if (targetMem && targetMem.must_change_password === false && !holdsFactoryDefault && !forceOverwritePasswords) {
      const stillUsingInitialEnvPass = Boolean(
        spec.envPassword &&
        (await verifyPassword(spec.envPassword, String(targetMem.password_hash || ''))) &&
        prevConsumedFp !== currentFp
      );
      if (stillUsingInitialEnvPass) {
        targetMem.must_change_password = true;
        syncedSpecs.push(spec.specKey);
        continue;
      }

      const envPasswordVerifiedChanged =
        !spec.envPassword ||
        prevConsumedFp === currentFp ||
        (await isEnvPasswordInMemoryHistory(targetMem.id, targetEmail, spec.envPassword));

      if (
        !hasUnwantedLegacy &&
        envPasswordVerifiedChanged &&
        (!specEffectiveForce && (prevFp === currentFp || !spec.envPassword))
      ) {
        skippedSpecs.push(spec.specKey);
        continue;
      }
    }

    if (!specEffectiveForce && !holdsFactoryDefault && prevFp === currentFp && targetMem && targetMem.is_active && targetMem.role === spec.role && !hasUnwantedLegacy) {
      const envMatchesCurrent =
        !spec.envPassword ||
        (await verifyPassword(spec.envPassword, String(targetMem.password_hash || '')));
      const envChangedAndOwned =
        targetMem.must_change_password === false &&
        Boolean(spec.envPassword) &&
        (prevConsumedFp === currentFp || (await isEnvPasswordInMemoryHistory(targetMem.id, targetEmail, spec.envPassword)));
      if (envMatchesCurrent || envChangedAndOwned) {
        skippedSpecs.push(spec.specKey);
        continue;
      }
    }

    let existingPrimary: any = targetMem;
    const clearedEmails = new Set<string>([targetEmail, ...spec.legacyEmails]);
    if (trackedPrevEmail) clearedEmails.add(trackedPrevEmail);
    for (const [k, u] of Array.from(memoryUsers.entries())) {
      if (k === targetEmail || isConflictingMemoryEntry(k, u)) {
        if (spec.isCustomTenant) {
          const ut = String(u?.tenant_id || '').toLowerCase();
          if (u.id !== spec.canonicalUserId && !tenantAliasLower.has(ut)) {
            continue;
          }
        }
        if (!existingPrimary || u.id === spec.canonicalUserId) {
          existingPrimary = u;
        }
        if (k !== targetEmail) {
          memoryUsers.delete(k);
          suppressedLegacyEmails.push(k);
          clearedEmails.add(k);
        }
      }
    }

    const finalHash = spec.envPassword
      ? await hashPassword(spec.envPassword)
      : (existingPrimary?.password_hash || await hashPassword(`Boot#${generateRawUuid().replace(/-/g, '').slice(0, 14)}!`));

    memoryUsers.set(targetEmail, {
      id: existingPrimary?.id || spec.canonicalUserId,
      tenant_id: spec.tenantId,
      email: targetEmail,
      name: existingPrimary?.name || spec.defaultName,
      role: spec.role,
      password_hash: finalHash,
      must_change_password: mustChangeFlag,
      password_changed_at: new Date(),
      password_expires_at: null,
      failed_login_attempts: 0,
      locked_until: null,
      is_active: true
    });

    for (const em of clearedEmails) {
      failedLoginAttempts.delete(em);
      await clearDistributedRateLimit(`rl:login-email:${em}`).catch(() => {});
    }

    appliedMemoryEnvFingerprints.set(memKey, currentFp);
    appliedMemoryEnvEmails.set(spec.lastSyncedEmailConfigKey, targetEmail);
    if (specEffectiveForce) {
      appliedMemoryForceFingerprints.set(memKey, currentFp);
    }
    syncedSpecs.push(spec.specKey);
  }
}
