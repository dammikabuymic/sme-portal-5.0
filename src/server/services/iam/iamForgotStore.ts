import { isProductionEnvironment } from '../../core/environment';
import { createRequestSecrets } from '../../core/secrets';

export interface ForgotPasswordRecord {
  email: string;
  userId: string;
  role: 'SuperAdmin' | 'MerchantAdmin' | 'Staff' | 'Customer';
  code: string;
  expiresAt: number;
  attempts: number;
  lastRequestedAt: number;
  resetToken?: string;
}

// In-memory store for active password reset requests
export const forgotPasswordRequests = new Map<string, ForgotPasswordRecord>();

// Rate-limiting tracker: key is `${ipOrEmail}` -> array of request timestamps in ms
export const rateLimitTracker = new Map<string, number[]>();

export function checkRateLimit(key: string): { allowed: boolean; remainingSec?: number; error?: string } {
  const now = Date.now();
  const timestamps = rateLimitTracker.get(key) || [];
  
  // Filter out timestamps older than 15 minutes (900,000 ms)
  const recent = timestamps.filter(t => now - t < 15 * 60 * 1000);
  rateLimitTracker.set(key, recent);

  // Check 60-second cooldown from last request
  if (recent.length > 0) {
    const last = recent[recent.length - 1];
    if (now - last < 60 * 1000) {
      const waitSec = Math.ceil((60 * 1000 - (now - last)) / 1000);
      return { allowed: false, remainingSec: waitSec, error: `Please wait ${waitSec} second(s) before requesting another reset code.` };
    }
  }

  // Maximum 3 attempts within 15 minutes to prevent brute-force / enumeration
  if (recent.length >= 3) {
    return { allowed: false, error: 'Too many password reset requests. To protect account security, please try again in 15 minutes.' };
  }

  return { allowed: true };
}

export function recordRateLimitAttempt(key: string): void {
  const timestamps = rateLimitTracker.get(key) || [];
  timestamps.push(Date.now());
  rateLimitTracker.set(key, timestamps);
}

/**
 * Validates Master Recovery Secret for SuperAdmin accounts.
 * Must match CENTRAL_UPGRADE_SECRET, SUPERADMIN_PASSWORD, or configured SuperAdmin env passphrase.
 */
export function verifySuperAdminMasterSecret(candidateSecret?: string, contextEnv?: any): boolean {
  if (!candidateSecret) return false;
  const trimmed = candidateSecret.trim();
  const runtimeEnv = createRequestSecrets(contextEnv);
  const validSecrets = [
    runtimeEnv.CENTRAL_UPGRADE_SECRET,
    runtimeEnv.SUPERADMIN_PASSWORD,
    runtimeEnv.SUPERADMIN_INITIAL_PASSWORD,
    runtimeEnv.SUPER_ADMIN_PASSWORD,
    !isProductionEnvironment(runtimeEnv) ? runtimeEnv.DEV_MASTER_SECRET : undefined
  ].filter(Boolean) as string[];

  if (validSecrets.length === 0) {
    console.warn('[IAM] SuperAdmin recovery requested but no CENTRAL_UPGRADE_SECRET or SUPERADMIN_PASSWORD is configured in environment.');
    return false;
  }

  return validSecrets.some(secret => secret.trim() === trimmed);
}
