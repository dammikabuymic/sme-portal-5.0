/**
 * IAMService Facade
 * Provides high-level IAM methods for authentication, user management, and password lifecycle.
 * Modularized submodules:
 * - ./iam/iamTypes: User interfaces, AuthResponse, ChangePasswordResult
 * - ./iam/iamCrypto: PBKDF2 hashing, constant-time verification, hex conversion
 * - ./iam/iamPolicy: Password complexity policy, expiry configuration, history checks
 * - ./iam/iamMemoryStore: In-memory fallback user registry and seed methods
 * - ./iam/iamAdminOps: User listing, updating, admin password reset, deletion, user creation
 * - ./iam/iamAuthOps: Authentication, customer registration, self password change
 */

import { hashPassword, verifyPassword } from './iam/iamCrypto';
import {
  validatePasswordPolicy,
  getPasswordExpiryDays,
  setPasswordExpiryDays,
  checkPasswordHistory,
  getSessionTimeoutMinutes,
  getSessionTimeoutMinutesSync,
  setSessionTimeoutMinutes,
  getSecurityPolicy,
  getSecurityPolicySync,
  setSecurityPolicy
} from './iam/iamPolicy';
import { seedTestUser } from './iam/iamMemoryStore';
import { createUser, listUsers, updateUser, adminResetPassword, deleteUser, unlockUser } from './iam/iamAdminOps';
import { authenticateUser, changePassword, registerCustomer } from './iam/iamAuthOps';
import { requestPasswordResetCode, verifyPasswordResetCode, completePasswordReset } from './iam/iamForgotOps';
import {
  syncEnvCredentialOverrides,
  resetEnvOverrideCache,
  stampEnvOverrideFingerprintForUser,
  type EnvOverrideSyncResult,
  type EnvCredentialSpec
} from './iam/iamEnvOverride';
import { AuthResponse, ChangePasswordResult, IamUserRole, SecurityPolicyConfig } from './iam/iamTypes';

export * from './iam/iamTypes';
export { hashPassword, verifyPassword } from './iam/iamCrypto';
export {
  validatePasswordPolicy,
  getPasswordExpiryDays,
  setPasswordExpiryDays,
  checkPasswordHistory,
  getSessionTimeoutMinutes,
  getSessionTimeoutMinutesSync,
  setSessionTimeoutMinutes,
  getSecurityPolicy,
  getSecurityPolicySync,
  setSecurityPolicy
} from './iam/iamPolicy';
export { requestPasswordResetCode, verifyPasswordResetCode, completePasswordReset } from './iam/iamForgotOps';
export {
  syncEnvCredentialOverrides,
  resetEnvOverrideCache,
  stampEnvOverrideFingerprintForUser,
  type EnvOverrideSyncResult,
  type EnvCredentialSpec
} from './iam/iamEnvOverride';
export {
  memoryUsers,
  appliedMemoryEnvFingerprints,
  appliedMemoryForceFingerprints,
  appliedMemoryConsumedFingerprints,
  appliedMemoryEnvEmails,
  memoryPasswordHistory,
  failedLoginAttempts
} from './iam/iamMemoryStore';

export class IAMService {
  static hashPassword(password: string): Promise<string> {
    return hashPassword(password);
  }

  static verifyPassword(password: string, storedHash: string): Promise<boolean> {
    return verifyPassword(password, storedHash);
  }

  static validatePasswordPolicy(newPassword: string, currentPassword?: string): { valid: boolean; error?: string } {
    return validatePasswordPolicy(newPassword, currentPassword);
  }

  static getPasswordExpiryDays(): Promise<number> {
    return getPasswordExpiryDays();
  }

  static setPasswordExpiryDays(days: number): Promise<boolean> {
    return setPasswordExpiryDays(days);
  }

  static getSessionTimeoutMinutes(): Promise<number> {
    return getSessionTimeoutMinutes();
  }

  static getSessionTimeoutMinutesSync(): number {
    return getSessionTimeoutMinutesSync();
  }

  static setSessionTimeoutMinutes(
    minutes: number,
    options?: {
      actorId?: string;
      actorEmail?: string;
      actorRole?: string;
      tenantId?: string;
    }
  ): Promise<{ success: boolean; timeoutMinutes: number; error?: string }> {
    return setSessionTimeoutMinutes(minutes, options);
  }

  static getSecurityPolicy(): Promise<SecurityPolicyConfig> {
    return getSecurityPolicy();
  }

  static getSecurityPolicySync(): SecurityPolicyConfig {
    return getSecurityPolicySync();
  }

  static setSecurityPolicy(
    updates: Partial<SecurityPolicyConfig>,
    options?: {
      actorId?: string;
      actorEmail?: string;
      actorRole?: string;
      tenantId?: string;
    }
  ): Promise<{ success: boolean; policy: SecurityPolicyConfig; error?: string }> {
    return setSecurityPolicy(updates, options);
  }

  static checkPasswordHistory(userId: string, newPassword: string, currentHash: string): Promise<boolean> {
    return checkPasswordHistory(userId, newPassword, currentHash);
  }

  static seedTestUser(user: {
    id: string;
    email: string;
    name: string;
    role: IamUserRole;
    password: string;
    mustChangePassword?: boolean;
    tenantId?: string;
  }): Promise<void> {
    return seedTestUser(user);
  }

  static authenticateUser(rawEmail: string, candidatePassword: string, contextEnv?: any): Promise<AuthResponse> {
    return authenticateUser(rawEmail, candidatePassword, contextEnv);
  }

  static changePassword(
    userIdOrEmail: string,
    currentPassword: string,
    newPassword: string,
    confirmPassword?: string,
    contextEnv?: any
  ): Promise<ChangePasswordResult> {
    return changePassword(userIdOrEmail, currentPassword, newPassword, confirmPassword, contextEnv);
  }

  static registerCustomer(data: {
    email: string;
    password: string;
    name?: string;
    firstName?: string;
    surname?: string;
    phone?: string;
    whatsappNumber?: string;
    address?: string;
    tenantId?: string;
  }): Promise<AuthResponse> {
    return registerCustomer(data);
  }

  static createUser(data: {
    email: string;
    name: string;
    role: IamUserRole;
    initialPassword: string;
    tenantId?: string;
    mustChangePassword?: boolean;
  }): Promise<AuthResponse> {
    return createUser(data);
  }

  static listUsers(filter?: { role?: string; tenantId?: string; excludeSuperAdmin?: boolean }) {
    return listUsers(filter);
  }

  static updateUser(
    id: string,
    updates: { name?: string; email?: string; role?: string; isActive?: boolean; tenantId?: string; mustChangePassword?: boolean }
  ) {
    return updateUser(id, updates);
  }

  static adminResetPassword(
    id: string,
    newPassword?: string,
    mustChangePassword: boolean = true,
    contextEnv?: any
  ) {
    return adminResetPassword(id, newPassword, mustChangePassword, contextEnv);
  }

  static requestPasswordResetCode(email: string, portalType?: 'customer' | 'admin' | 'superadmin', clientIp?: string, contextEnv?: any) {
    return requestPasswordResetCode(email, portalType, clientIp, contextEnv);
  }

  static verifyPasswordResetCode(email: string, code: string, portalType?: 'customer' | 'admin' | 'superadmin', masterSecret?: string, contextEnv?: any) {
    return verifyPasswordResetCode(email, code, portalType, masterSecret, contextEnv);
  }

  static completePasswordReset(
    email: string,
    resetToken: string,
    newPassword: string,
    confirmPassword: string,
    portalType?: 'customer' | 'admin' | 'superadmin',
    masterSecret?: string,
    contextEnv?: any
  ) {
    return completePasswordReset(email, resetToken, newPassword, confirmPassword, portalType, masterSecret, contextEnv);
  }

  static deleteUser(id: string) {
    return deleteUser(id);
  }

  static unlockUser(id: string, unlockedBy: string = 'SuperAdmin') {
    return unlockUser(id, unlockedBy);
  }

  static syncEnvCredentialOverrides(
    sqlOverride?: any,
    contextEnv?: any,
    options?: {
      forceCheckDb?: boolean;
      forceOverwritePasswords?: boolean;
      targetSpecKeys?: EnvCredentialSpec['specKey'][];
      mustChangePasswordOnOverwrite?: boolean;
    }
  ): Promise<EnvOverrideSyncResult> {
    return syncEnvCredentialOverrides(sqlOverride, contextEnv, options);
  }

  static stampEnvOverrideFingerprintForUser(
    email: string,
    role?: string,
    sqlOverride?: any,
    contextEnv?: any
  ): Promise<void> {
    return stampEnvOverrideFingerprintForUser(email, role, sqlOverride, contextEnv);
  }

  static resetEnvOverrideCache(): void {
    resetEnvOverrideCache();
  }
}

