import { getNeonSql, isUseNeon } from '../../kernel';
import { createRequestSecrets } from '../../core/secrets';
import {
  appliedMemoryEnvFingerprints,
  appliedMemoryForceFingerprints,
  appliedMemoryConsumedFingerprints,
  appliedMemoryEnvEmails
} from './iamMemoryStore';
import {
  type EnvCredentialSpec,
  type EnvOverrideSyncResult,
  sha256Hex,
  resolveEnvCredentialSpecs,
  stampEnvOverrideFingerprintForUser
} from './iamEnvOverrideSpecs';
import { syncMemoryEnvCredentialOverrides } from './iamEnvOverrideMemory';
import { syncPostgresEnvCredentialOverrides } from './iamEnvOverridePostgres';
import {
  reconcileFactoryDefaultCredentialsPostgres,
  reconcileFactoryDefaultCredentialsMemory
} from './iamDefaultCredentialGuard';

export {
  type EnvCredentialSpec,
  type EnvOverrideSyncResult,
  resolveEnvCredentialSpecs,
  stampEnvOverrideFingerprintForUser
};

let lastProcessedCombinedDigest: string | null = null;
const completedForceDigests = new Set<string>();
let inFlightSyncPromise: Promise<EnvOverrideSyncResult> | null = null;

/**
 * Clears cached digest state (primarily used in tests).
 */
export function resetEnvOverrideCache(): void {
  lastProcessedCombinedDigest = null;
  completedForceDigests.clear();
  appliedMemoryEnvFingerprints.clear();
  appliedMemoryForceFingerprints.clear();
  appliedMemoryConsumedFingerprints.clear();
  appliedMemoryEnvEmails.clear();
}

/**
 * Suppresses legacy default test credentials and overwrites target accounts
 * (SuperAdmin, MerchantAdmin, Staff, and First Testing Customer) from environment secrets.
 * Sets `must_change_password = TRUE` so first login routes to the password-change screen.
 * Tracks one-way SHA-256 fingerprints so a user's newly changed personal password is NOT
 * reset on subsequent restarts unless the environment secret itself changes.
 */
export async function syncEnvCredentialOverrides(
  sqlOverride?: any,
  contextEnv?: any,
  options?: {
    forceCheckDb?: boolean;
    skipFactoryDefaultScan?: boolean;
    forceOverwritePasswords?: boolean;
    targetSpecKeys?: EnvCredentialSpec['specKey'][];
    mustChangePasswordOnOverwrite?: boolean;
  }
): Promise<EnvOverrideSyncResult> {
  const runtimeEnv = createRequestSecrets(contextEnv);
  const forceOverwrite =
    Boolean(options?.forceOverwritePasswords) ||
    String(runtimeEnv.FORCE_ENV_CREDENTIAL_OVERRIDE || runtimeEnv.FORCE_IAM_ENV_SYNC || '')
      .trim()
      .toLowerCase() === 'true';

  const specs = resolveEnvCredentialSpecs(runtimeEnv);
  const configuredSpecs = specs.filter((s) => Boolean(s.envEmail || s.envPassword));

  const sql = sqlOverride !== undefined ? sqlOverride : (isUseNeon() ? getNeonSql() : null);
  const modeTag = sql ? 'neon' : 'memory';

  if (configuredSpecs.length === 0) {
    if (options?.forceCheckDb && !options?.skipFactoryDefaultScan) {
      const reconciled = sql
        ? await reconcileFactoryDefaultCredentialsPostgres(sql)
        : await reconcileFactoryDefaultCredentialsMemory();
      return {
        syncedSpecs: [],
        suppressedLegacyEmails: [],
        skippedSpecs: specs.map((s) => s.specKey),
        reconciledFactoryDefaults: reconciled
      };
    }
    return { syncedSpecs: [], suppressedLegacyEmails: [], skippedSpecs: specs.map((s) => s.specKey) };
  }

  const combinedInput = configuredSpecs
    .map((s) => `${s.specKey}:${s.tenantId}:${s.envEmail || ''}:${s.envPassword || ''}`)
    .join('|') + `|mode=${modeTag}|force=${forceOverwrite ? '1' : '0'}`;
  const combinedDigest = await sha256Hex(combinedInput);

  const hasTargetedKeys = Boolean(options?.targetSpecKeys && options.targetSpecKeys.length > 0);
  if (!options?.forceCheckDb && !options?.forceOverwritePasswords && !hasTargetedKeys && lastProcessedCombinedDigest === combinedDigest) {
    return { syncedSpecs: [], suppressedLegacyEmails: [], skippedSpecs: specs.map((s) => s.specKey) };
  }

  const effectiveForceOverwrite =
    Boolean(options?.forceOverwritePasswords) ||
    (forceOverwrite && !completedForceDigests.has(combinedDigest));

  if (inFlightSyncPromise && !hasTargetedKeys && !options?.forceOverwritePasswords) {
    return inFlightSyncPromise;
  }

  const runSync = (async (): Promise<EnvOverrideSyncResult> => {
    const syncedSpecs: string[] = [];
    const suppressedLegacyEmails: string[] = [];
    const skippedSpecs: string[] = [];
    let reconciledFactoryDefaults: string[] = [];

    try {
      if (sql) {
        const synced = await syncPostgresEnvCredentialOverrides({
          sql,
          specs,
          combinedDigest,
          forceOverwrite,
          forceOverwritePasswords: options?.forceOverwritePasswords,
          targetSpecKeys: options?.targetSpecKeys,
          mustChangePasswordOnOverwrite: options?.mustChangePasswordOnOverwrite,
          completedForceDigests,
          syncedSpecs,
          suppressedLegacyEmails,
          skippedSpecs
        });
        if (!synced) {
          return { syncedSpecs, suppressedLegacyEmails, skippedSpecs };
        }
        if (options?.forceCheckDb && !options?.skipFactoryDefaultScan) {
          reconciledFactoryDefaults = await reconcileFactoryDefaultCredentialsPostgres(sql);
        }
      } else {
        await syncMemoryEnvCredentialOverrides({
          specs,
          combinedDigest,
          forceOverwrite,
          forceOverwritePasswords: options?.forceOverwritePasswords,
          targetSpecKeys: options?.targetSpecKeys,
          mustChangePasswordOnOverwrite: options?.mustChangePasswordOnOverwrite,
          completedForceDigests,
          syncedSpecs,
          suppressedLegacyEmails,
          skippedSpecs
        });
        if (options?.forceCheckDb && !options?.skipFactoryDefaultScan) {
          reconciledFactoryDefaults = await reconcileFactoryDefaultCredentialsMemory();
        }
      }

      if (!hasTargetedKeys) {
        if (effectiveForceOverwrite) {
          completedForceDigests.add(combinedDigest);
        }
        lastProcessedCombinedDigest = combinedDigest;
      }
      return { syncedSpecs, suppressedLegacyEmails, skippedSpecs, reconciledFactoryDefaults };
    } finally {
      if (!hasTargetedKeys && !options?.forceOverwritePasswords) {
        inFlightSyncPromise = null;
      }
    }
  })();

  if (!hasTargetedKeys && !options?.forceOverwritePasswords) {
    inFlightSyncPromise = runSync;
  }

  return runSync;
}
