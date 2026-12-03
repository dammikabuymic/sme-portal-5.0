import { MemoryUser, IamUserRole, SecurityPolicyConfig } from './iamTypes';
import { hashPassword } from './iamCrypto';

export interface MemoryPasswordHistoryRecord {
  hash: string;
  createdAt: number;
}

export const memoryUsers: Map<string, MemoryUser> = new Map();
export const memoryPasswordHistory: Map<string, (string | MemoryPasswordHistoryRecord)[]> = new Map();
export const failedLoginAttempts: Map<string, { count: number; lockedUntil: number }> = new Map();
export const appliedMemoryEnvFingerprints: Map<string, string> = new Map();
export const appliedMemoryForceFingerprints: Map<string, string> = new Map();
export const appliedMemoryConsumedFingerprints: Map<string, string> = new Map();
export const appliedMemoryEnvEmails: Map<string, string> = new Map();
let memoryExpiryDays = 90;
let memorySecurityPolicy: SecurityPolicyConfig = {
  sessionTimeoutMinutes: 30,
  restrictConcurrentSessions: false,
  maxConcurrentSessions: 2,
  enforceIpBinding: false,
  maxFailedLoginAttempts: 5,
};

export function getMemoryExpiryDays(): number {
  return memoryExpiryDays;
}

export function setMemoryExpiryDays(days: number): void {
  memoryExpiryDays = days;
}

export function getMemorySessionTimeoutMinutes(): number {
  return memorySecurityPolicy.sessionTimeoutMinutes;
}

export function setMemorySessionTimeoutMinutes(minutes: number): void {
  const numeric = Number(minutes);
  if (!Number.isFinite(numeric)) {
    memorySecurityPolicy.sessionTimeoutMinutes = 30;
    return;
  }
  memorySecurityPolicy.sessionTimeoutMinutes = Math.max(1, Math.min(120, Math.round(numeric)));
}

export function getMemorySecurityPolicy(): SecurityPolicyConfig {
  return { ...memorySecurityPolicy };
}

export function setMemorySecurityPolicy(next: Partial<SecurityPolicyConfig>): SecurityPolicyConfig {
  if (next.sessionTimeoutMinutes !== undefined) {
    setMemorySessionTimeoutMinutes(next.sessionTimeoutMinutes);
  }
  if (typeof next.restrictConcurrentSessions === 'boolean') {
    memorySecurityPolicy.restrictConcurrentSessions = next.restrictConcurrentSessions;
  }
  if (next.maxConcurrentSessions !== undefined && Number.isFinite(Number(next.maxConcurrentSessions))) {
    memorySecurityPolicy.maxConcurrentSessions = Math.max(1, Math.min(10, Math.round(Number(next.maxConcurrentSessions))));
  }
  if (typeof next.enforceIpBinding === 'boolean') {
    memorySecurityPolicy.enforceIpBinding = next.enforceIpBinding;
  }
  if (next.maxFailedLoginAttempts !== undefined && Number.isFinite(Number(next.maxFailedLoginAttempts))) {
    memorySecurityPolicy.maxFailedLoginAttempts = Math.max(3, Math.min(20, Math.round(Number(next.maxFailedLoginAttempts))));
  }
  return { ...memorySecurityPolicy };
}

/**
 * Helper to seed in-memory test user when Neon is not connected in standalone tests.
 */
export async function seedTestUser(user: {
  id: string;
  email: string;
  name: string;
  role: IamUserRole;
  password: string;
  mustChangePassword?: boolean;
  tenantId?: string;
}): Promise<void> {
  const hash = await hashPassword(user.password);
  memoryUsers.set(user.email.toLowerCase().trim(), {
    id: user.id,
    tenant_id: user.tenantId || 'default-tenant',
    email: user.email.toLowerCase().trim(),
    name: user.name,
    role: user.role,
    password_hash: hash,
    must_change_password: Boolean(user.mustChangePassword),
    password_changed_at: new Date(),
    password_expires_at: new Date(Date.now() + 90 * 86400 * 1000),
    is_active: true
  });
}
