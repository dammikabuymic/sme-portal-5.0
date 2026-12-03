import { AdminViewMode } from '../../../../types/configSubtypes';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  tenant_id?: string;
  tenantId?: string;
  is_active?: boolean;
  isActive?: boolean;
  must_change_password?: boolean;
  mustChangePassword?: boolean;
  failed_login_attempts?: number;
  locked_until?: string | null;
  lockedUntil?: string | null;
  isLocked?: boolean;
  password_changed_at?: string;
  created_at?: string;
}

export interface TenantWorkspacePolicySummary {
  tenantId: string;
  name: string;
  planType: string;
  activeMode: AdminViewMode;
  maxAllowedMode: AdminViewMode;
  isLockedBySuperAdmin: boolean;
  isTrialExpired: boolean;
  commitmentExtended: boolean;
  trialEndsAt: string | null;
  trialDaysRemaining: number | null;
}
