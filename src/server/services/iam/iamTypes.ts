export type IamUserRole =
  | 'SuperAdmin'
  | 'MerchantAdmin'
  | 'StoreManager'
  | 'Finance'
  | 'CustomerSupport'
  | 'Staff'
  | 'Customer';

export interface SecurityPolicyConfig {
  sessionTimeoutMinutes: number;
  restrictConcurrentSessions: boolean;
  maxConcurrentSessions: number;
  enforceIpBinding: boolean;
  maxFailedLoginAttempts: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: IamUserRole;
  tenantId: string;
  mustChangePassword: boolean;
  passwordExpired?: boolean;
  expiryWarning?: string;
  expiresInDays?: number;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: AuthenticatedUser;
  error?: string;
}

export interface ChangePasswordResult {
  success: boolean;
  token?: string;
  user?: AuthenticatedUser;
  message?: string;
  error?: string;
}

export interface MemoryUser {
  id: string;
  tenant_id: string;
  email: string;
  name: string;
  role: IamUserRole;
  password_hash: string;
  must_change_password: boolean;
  password_changed_at: Date;
  password_expires_at: Date | null;
  is_active: boolean;
  locked_until?: Date | null;
  failed_login_attempts?: number;
}
