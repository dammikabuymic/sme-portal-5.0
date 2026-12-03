import React, { useState, useEffect } from 'react';
import { StoreDatabase } from '../../../../types';
import { AdminUser, TenantWorkspacePolicySummary } from './adminProfileTypes';
import { AdminViewMode } from '../../../../types/configSubtypes';
import { resolveCanonicalTenantId } from '../../../../utils/idGenerator';
import { authFetchJson, formatAuthError } from '../../../../utils/authFetch';

const getAuthToken = () => {
  try {
    return sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
  } catch {
    return '';
  }
};

export const generateSecurePassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*';
  let pwd = 'Adm#';
  for (let i = 0; i < 10; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd + '!';
};

export function useAdminProfilesState(
  db: StoreDatabase,
  onSaveDb: (newDb: StoreDatabase) => void,
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void
) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);

  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState<number>(() => {
    const initial = Number(db?.config?.securitySettings?.sessionTimeoutMinutes ?? 30);
    return Number.isFinite(initial) && initial >= 1 && initial <= 120 ? Math.round(initial) : 30;
  });
  const [passwordExpiryDays, setPasswordExpiryDays] = useState<number>(90);
  const [savingPolicy, setSavingPolicy] = useState(false);

  const [provisionedCred, setProvisionedCred] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [copiedProvisioned, setCopiedProvisioned] = useState(false);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<AdminUser | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formTenantId, setFormTenantId] = useState('default-tenant');
  const [formPassword, setFormPassword] = useState('');
  const [formMustChange, setFormMustChange] = useState(true);
  const [formActive, setFormActive] = useState(true);

  const [resetModalUser, setResetModalUser] = useState<AdminUser | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [resetMustChange, setResetMustChange] = useState(true);
  const [temporaryPasswordGenerated, setTemporaryPasswordGenerated] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [submittingReset, setSubmittingReset] = useState(false);

  const [tenantPolicies, setTenantPolicies] = useState<Record<string, TenantWorkspacePolicySummary>>({});
  const [selectedPolicyTenantId, setSelectedPolicyTenantId] = useState<string>('TNT-DEF-001');
  const [savingWorkspacePolicy, setSavingWorkspacePolicy] = useState<boolean>(false);
  const [formMaxViewMode, setFormMaxViewMode] = useState<AdminViewMode>('complete');
  const [formViewLocked, setFormViewLocked] = useState<boolean>(false);

  const fetchTenantPolicies = async (extraTenantIds: string[] = []) => {
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const query = extraTenantIds.length > 0
        ? `?tenantIds=${encodeURIComponent(extraTenantIds.join(','))}`
        : '';
      const { ok, data } = await authFetchJson(`/api/v1/tenant/workspace-policies${query}`, {
        headers,
        cache: 'no-store',
        retryOnNetworkError: true
      });
      if (ok && data?.success && data.policies) {
        setTenantPolicies(data.policies);
        const keys = Object.keys(data.policies);
        if (keys.length > 0 && !data.policies[selectedPolicyTenantId]) {
          setSelectedPolicyTenantId(keys[0]);
        }
      }
    } catch {}
  };

  const fetchPolicies = async () => {
    try {
      const [sessionRes, pwdRes] = await Promise.all([
        authFetchJson('/api/v1/auth/session-policy', { retryOnNetworkError: true }).catch(() => null),
        authFetchJson('/api/v1/auth/password-policy', { retryOnNetworkError: true }).catch(() => null)
      ]);
      const tVal = Number(sessionRes?.data?.timeoutMinutes);
      if (sessionRes?.ok && sessionRes?.data?.success && Number.isFinite(tVal) && tVal >= 1 && tVal <= 120) {
        setSessionTimeoutMinutes(Math.round(tVal));
      }
      if (pwdRes?.ok && pwdRes?.data?.success && typeof pwdRes.data.expiryDays === 'number') {
        setPasswordExpiryDays(pwdRes.data.expiryDays);
      }
    } catch {}
  };

  const mapStaffFallback = () =>
    (db.staff || []).map(s => ({
      id: s.id,
      name: s.name,
      email: s.email,
      role: s.role === 'admin' ? 'MerchantAdmin' : 'Staff',
      is_active: s.active,
      tenant_id: 'default-tenant'
    }));

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const { ok, data } = await authFetchJson('/api/v1/auth/users', {
        headers,
        retryOnNetworkError: true
      });
      if (ok && data?.success && Array.isArray(data.users)) {
        setUsers(data.users);
        const tids = data.users
          .map((u: AdminUser) => u.tenant_id || u.tenantId)
          .filter(Boolean) as string[];
        fetchTenantPolicies(tids);
      } else {
        setUsers(mapStaffFallback());
        fetchTenantPolicies();
      }
    } catch (err: any) {
      console.warn('[AdminProfiles] Failed to fetch users:', err.message);
      setUsers(mapStaffFallback());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchPolicies();
  }, []);

  const handleSaveGlobalPolicies = async () => {
    const rawNum = Number(sessionTimeoutMinutes);
    if (!Number.isFinite(rawNum) || rawNum < 1 || rawNum > 120) {
      triggerStatus('Session inactivity timeout must be between 1 and 120 minutes.', 'error');
      return;
    }
    const boundedTimeout = Math.round(rawNum);
    setSavingPolicy(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const [sessionRes, pwdRes] = await Promise.all([
        authFetchJson('/api/v1/auth/session-policy', {
          method: 'POST',
          headers,
          body: JSON.stringify({ timeoutMinutes: boundedTimeout })
        }),
        authFetchJson('/api/v1/auth/password-policy', {
          method: 'POST',
          headers,
          body: JSON.stringify({ expiryDays: passwordExpiryDays })
        })
      ]);

      if (!sessionRes.ok || !sessionRes.data?.success) {
        throw new Error(sessionRes.errorMessage || sessionRes.data?.error || 'Failed to save session timeout policy.');
      }
      if (!pwdRes.ok || !pwdRes.data?.success) {
        throw new Error(pwdRes.errorMessage || pwdRes.data?.error || 'Failed to save password expiry policy.');
      }

      onSaveDb({
        ...db,
        config: {
          ...db.config,
          securitySettings: {
            ...(db.config?.securitySettings || {
              restrictConcurrentSessions: true,
              maxConcurrentSessions: 1,
              enforceIpBinding: false,
              minPasswordLength: 8,
              maxFailedLoginAttempts: 5
            }),
            sessionTimeoutMinutes: boundedTimeout
          }
        }
      });

      try {
        localStorage.setItem('session_timeout_minutes', String(boundedTimeout));
        sessionStorage.setItem('session_timeout_minutes', String(boundedTimeout));
        window.dispatchEvent(new CustomEvent('session-timeout-updated', { detail: { timeoutMinutes: boundedTimeout } }));
      } catch {}

      triggerStatus(`Platform security policy saved (${boundedTimeout}m idle timeout, ${passwordExpiryDays}d password expiry).`, 'success');
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to save platform security policies.'), 'error');
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleSaveTenantViewPolicy = async (payload: {
    tenantId: string;
    maxAdminViewMode: AdminViewMode;
    adminViewMode?: AdminViewMode;
    adminViewLocked: boolean;
    commitmentExtended?: boolean;
    extendTrialDays?: number;
  }) => {
    const token = getAuthToken();
    setSavingWorkspacePolicy(true);
    try {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const canonicalTid = resolveCanonicalTenantId(payload.tenantId);
      const { ok, data, errorMessage } = await authFetchJson('/api/v1/tenant/update', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: canonicalTid,
          maxAdminViewMode: payload.maxAdminViewMode,
          ...(payload.adminViewMode ? { adminViewMode: payload.adminViewMode } : {}),
          adminViewLocked: payload.adminViewLocked,
          ...(payload.commitmentExtended !== undefined ? { commitmentExtended: payload.commitmentExtended } : {}),
          ...(payload.extendTrialDays !== undefined ? { extendTrialDays: payload.extendTrialDays } : {})
        })
      });
      if (!ok || !data?.success) {
        throw new Error(errorMessage || data?.message || data?.error || 'Failed to update workspace view policy.');
      }

      if (data.workspaceState && (canonicalTid === 'TNT-DEF-001' || db.config?.tenantId === canonicalTid)) {
        const ws = data.workspaceState;
        onSaveDb({
          ...db,
          config: {
            ...db.config,
            adminViewMode: ws.activeMode,
            adminWorkspacePolicy: {
              ...(db.config.adminWorkspacePolicy || {}),
              packagePlan: ws.packagePlan,
              maxAllowedViewMode: ws.maxAllowedMode,
              lockedBySuperAdmin: ws.isLockedBySuperAdmin,
              lockedMode: ws.isLockedBySuperAdmin ? ws.activeMode : undefined,
              commitmentExtended: ws.commitmentExtended,
              trialEndsAt: ws.trialEndsAt || undefined,
              updatedBy: 'SuperAdmin',
              updatedAt: new Date().toISOString()
            }
          }
        });
      }

      await fetchTenantPolicies();
      const maxLabel = payload.maxAdminViewMode === 'complete'
        ? 'Unrestricted (Basic, Moderate & Advance)'
        : payload.maxAdminViewMode === 'moderate'
          ? 'Basic & Moderate Only (Advance Restricted)'
          : 'Basic View Only (Moderate & Advance Restricted)';
      triggerStatus(`View access policy updated for ${canonicalTid}: ${maxLabel}.`, 'success');
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to update admin view access policy.'), 'error');
    } finally {
      setSavingWorkspacePolicy(false);
    }
  };

  const handleOpenCreateModal = () => {
    setIsEditing(false);
    setEditingUserId(null);
    setFormName('');
    setFormEmail('');
    setFormTenantId('default-tenant');
    setFormPassword(generateSecurePassword());
    setFormMustChange(true);
    setFormActive(true);
    setFormMaxViewMode('complete');
    setFormViewLocked(false);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (user: AdminUser) => {
    setIsEditing(true);
    setEditingUserId(user.id);
    setFormName(user.name);
    setFormEmail(user.email);
    const tid = user.tenant_id || user.tenantId || 'default-tenant';
    setFormTenantId(tid);
    const policy = tenantPolicies[resolveCanonicalTenantId(tid)];
    setFormMaxViewMode(policy?.maxAllowedMode || 'complete');
    setFormViewLocked(Boolean(policy?.isLockedBySuperAdmin));
    setFormPassword('');
    setFormMustChange(user.must_change_password ?? user.mustChangePassword ?? false);
    setFormActive(user.is_active ?? user.isActive ?? true);
    setIsModalOpen(true);
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formEmail) {
      triggerStatus('Please provide both name and email.', 'error');
      return;
    }

    const token = getAuthToken();
    try {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      if (isEditing && editingUserId) {
        const { ok, data, errorMessage } = await authFetchJson(`/api/v1/auth/users/${editingUserId}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            name: formName,
            email: formEmail,
            role: 'MerchantAdmin',
            tenantId: formTenantId,
            isActive: formActive,
            mustChangePassword: formMustChange
          })
        });
        if (!ok || !data?.success) {
          throw new Error(errorMessage || data?.error || 'Failed to update admin profile');
        }
        await handleSaveTenantViewPolicy({
          tenantId: formTenantId,
          maxAdminViewMode: formMaxViewMode,
          adminViewLocked: formViewLocked
        });
        triggerStatus(`Admin profile "${formName}" and view access policy updated!`, 'success');
      } else {
        const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/users', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            name: formName,
            email: formEmail,
            role: 'MerchantAdmin',
            tenantId: formTenantId,
            password: formPassword,
            mustChangePassword: true
          })
        });
        if (!ok || !data?.success) {
          throw new Error(errorMessage || data?.error || 'Failed to create admin profile');
        }
        await handleSaveTenantViewPolicy({
          tenantId: formTenantId,
          maxAdminViewMode: formMaxViewMode,
          adminViewLocked: formViewLocked
        });

        setProvisionedCred({ name: formName, email: formEmail, password: formPassword });
        setCopiedProvisioned(false);
        triggerStatus(`Store Admin "${formName}" provisioned with mandatory first-login password update!`, 'success');
      }

      setIsModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to save admin profile.'), 'error');
    }
  };

  const handleOpenResetModal = (user: AdminUser) => {
    setResetModalUser(user);
    setNewPasswordInput(generateSecurePassword());
    setResetMustChange(true);
    setTemporaryPasswordGenerated(null);
    setCopied(false);
  };

  const handleExecuteResetPassword = async () => {
    if (!resetModalUser) return;
    if (!newPasswordInput || newPasswordInput.length < 8) {
      triggerStatus('Password must be at least 8 characters long.', 'error');
      return;
    }

    setSubmittingReset(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const { ok, data, errorMessage } = await authFetchJson(`/api/v1/auth/users/${resetModalUser.id}/reset-password`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ newPassword: newPasswordInput, mustChangePassword: true })
      });
      if (!ok || !data?.success) {
        throw new Error(errorMessage || data?.error || 'Failed to reset password');
      }

      setTemporaryPasswordGenerated(newPasswordInput);
      triggerStatus(`Password for ${resetModalUser.name} reset! User must change password on next login.`, 'success');
      fetchUsers();
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to reset password.'), 'error');
    } finally {
      setSubmittingReset(false);
    }
  };

  const handleDeleteUser = (user: AdminUser) => {
    if (user.role === 'SuperAdmin') {
      triggerStatus('SuperAdmin account cannot be removed.', 'error');
      return;
    }
    setConfirmDeleteUser(user);
  };

  const confirmDeleteUserAction = async () => {
    if (!confirmDeleteUser) return;
    const user = confirmDeleteUser;
    const token = getAuthToken();
    try {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const { ok, data, errorMessage } = await authFetchJson(`/api/v1/auth/users/${user.id}`, {
        method: 'DELETE',
        headers
      });
      if (!ok || !data?.success) {
        throw new Error(errorMessage || data?.error || 'Failed to delete user');
      }
      setConfirmDeleteUser(null);
      triggerStatus(`Admin account "${user.name}" removed successfully.`, 'success');
      fetchUsers();
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to delete user.'), 'error');
    }
  };

  const handleUnlockUser = async (user: AdminUser) => {
    const token = getAuthToken();
    try {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const { ok, data, errorMessage } = await authFetchJson(`/api/v1/auth/users/${encodeURIComponent(user.id)}/unlock`, {
        method: 'POST',
        headers
      });
      if (!ok || !data?.success) {
        throw new Error(errorMessage || data?.error || 'Failed to unlock user');
      }
      triggerStatus(data?.message || `Password lock cleared for "${user.email}".`, 'success');
      fetchUsers();
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to clear password lock.'), 'error');
    }
  };

  const handleCopyPassword = () => {
    if (temporaryPasswordGenerated) {
      navigator.clipboard.writeText(temporaryPasswordGenerated);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const adminUsers = users.filter(u => u.role === 'MerchantAdmin' || u.role === 'SuperAdmin');

  return {
    loading,
    sessionTimeoutMinutes,
    setSessionTimeoutMinutes,
    passwordExpiryDays,
    setPasswordExpiryDays,
    savingPolicy,
    provisionedCred,
    setProvisionedCred,
    copiedProvisioned,
    setCopiedProvisioned,
    confirmDeleteUser,
    setConfirmDeleteUser,
    isModalOpen,
    setIsModalOpen,
    isEditing,
    formName,
    setFormName,
    formEmail,
    setFormEmail,
    formTenantId,
    setFormTenantId,
    formPassword,
    setFormPassword,
    formMustChange,
    setFormMustChange,
    formActive,
    setFormActive,
    resetModalUser,
    setResetModalUser,
    newPasswordInput,
    setNewPasswordInput,
    resetMustChange,
    setResetMustChange,
    temporaryPasswordGenerated,
    copied,
    submittingReset,
    adminUsers,
    tenantPolicies,
    selectedPolicyTenantId,
    setSelectedPolicyTenantId,
    savingWorkspacePolicy,
    formMaxViewMode,
    setFormMaxViewMode,
    formViewLocked,
    setFormViewLocked,
    fetchUsers,
    fetchPolicies,
    fetchTenantPolicies,
    handleSaveTenantViewPolicy,
    handleSaveGlobalPolicies,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleSaveAdmin,
    handleOpenResetModal,
    handleExecuteResetPassword,
    handleDeleteUser,
    confirmDeleteUserAction,
    handleUnlockUser,
    handleCopyPassword
  };
}
