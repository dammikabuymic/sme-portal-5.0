import { useState, useEffect } from 'react';
import { Staff, StoreDatabase } from '../../../types';
import { generateStaffId, generateAuditLogId } from '../../../utils/idGenerator';
import { authFetchJson, formatAuthError } from '../../../utils/authFetch';

export const generateStaffTempPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*';
  let pwd = 'Stf#';
  for (let i = 0; i < 10; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd + '!';
};

const mapStaffRoleToIamRole = (staffRole?: string): 'StoreManager' | 'Finance' | 'CustomerSupport' | 'Staff' => {
  const r = String(staffRole || '').trim().toLowerCase();
  if (r === 'manager' || r === 'storemanager') return 'StoreManager';
  if (r === 'finance' || r === 'accountant') return 'Finance';
  if (r === 'support' || r === 'customersupport') return 'CustomerSupport';
  return 'Staff';
};

const getAuthHeaders = (): Record<string, string> => {
  try {
    const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
};

export function useStaffIamSync(
  db: StoreDatabase,
  onSaveDb: (newDb: StoreDatabase) => void,
  triggerStatus: (msg: string, type: 'success' | 'error') => void,
  isFeatureLimitReached: (feature: any) => boolean,
  t: (key: string) => string
) {
  const [editingStaff, setEditingStaff] = useState<(Partial<Staff> & { tempPassword?: string }) | null>(null);
  const [iamUsers, setIamUsers] = useState<any[]>([]);
  const [issuedCredential, setIssuedCredential] = useState<{ name: string; email: string; password: string } | null>(null);
  const [copiedCred, setCopiedCred] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);

  const loadIamUsers = async () => {
    try {
      const { ok, data } = await authFetchJson('/api/v1/auth/users', {
        headers: getAuthHeaders(),
        retryOnNetworkError: true
      });
      if (ok && data?.success && Array.isArray(data.users)) {
        setIamUsers(data.users);
        return data.users as any[];
      }
    } catch {}
    return iamUsers;
  };

  useEffect(() => {
    loadIamUsers();
  }, []);

  const handleSaveStaff = async (staff: Partial<Staff> & { tempPassword?: string }) => {
    let updatedStaff = [...(db.staff || [])];
    const isNew = !staff.id;
    const cleanEmail = String(staff.email || '').trim().toLowerCase();
    const cleanName = String(staff.name || '').trim();

    if (staff.role === 'admin') {
      triggerStatus(t('stf_err_no_superadmin_create') || 'Permission Denied: Store Admins are not permitted to create or modify Super Administrator accounts.', 'error');
      return;
    }

    if (!isNew) {
      const existing = (db.staff || []).find(s => s.id === staff.id);
      if (existing && existing.role === 'admin') {
        triggerStatus(t('stf_err_no_superadmin_modify') || 'Permission Denied: Store Admins are strictly forbidden from modifying Super Administrator accounts.', 'error');
        return;
      }
    }

    if (isFeatureLimitReached('adminUsers') && isNew) {
      triggerStatus(t('stf_err_limit_reached') || 'Staff User limit reached. Contact platform administrator to expand user licenses.', 'error');
      return;
    }

    try {
      const latestUsers = await loadIamUsers();
      const matchedIam = latestUsers.find(
        u => String(u.email || '').toLowerCase() === cleanEmail || (staff.id && u.id === staff.id)
      );

      let resolvedId = staff.id || matchedIam?.id || generateStaffId();
      let provisionedTempPassword: string | null = null;
      const resolvedIamRole = mapStaffRoleToIamRole(staff.role);

      if (isNew && !matchedIam) {
        const tempPassword = (staff.tempPassword || '').trim() || generateStaffTempPassword();
        const res = await authFetchJson('/api/v1/auth/users', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            role: resolvedIamRole,
            password: tempPassword,
            mustChangePassword: true
          })
        });
        if (!res.ok || !res.data?.success) {
          throw new Error(res.errorMessage || res.data?.error || 'Failed to provision Staff IAM account.');
        }
        if (res.data?.user?.id) resolvedId = res.data.user.id;
        provisionedTempPassword = tempPassword;
      } else if (matchedIam) {
        const res = await authFetchJson(`/api/v1/auth/users/${matchedIam.id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            role: resolvedIamRole,
            isActive: staff.active !== undefined ? staff.active : true
          })
        });
        if (!res.ok || !res.data?.success) {
          throw new Error(res.errorMessage || res.data?.error || 'Failed to update Staff IAM account.');
        }
        resolvedId = matchedIam.id;
      }

      const { tempPassword: _omit, ...cleanStaffFields } = staff;
      const staffToSave = {
        ...cleanStaffFields,
        id: resolvedId,
        name: cleanName,
        email: cleanEmail,
        role: staff.role && staff.role !== 'admin' ? staff.role : 'manager',
        active: staff.active !== undefined ? staff.active : true
      } as Staff;

      updatedStaff = isNew
        ? [...updatedStaff.filter(s => s.email?.toLowerCase() !== cleanEmail), staffToSave]
        : updatedStaff.map(s => s.id === staff.id ? staffToSave : s);

      const updatedDb = { ...db, staff: updatedStaff };
      if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
      updatedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: 'Merchant Admin',
        action: isNew ? 'Staff Member Added' : 'Staff Member Updated',
        details: `${isNew ? 'Provisioned' : 'Updated'} back-end operational user: ${cleanName} (${staffToSave.role})`,
        timestamp: new Date().toISOString()
      });

      onSaveDb(updatedDb);
      setEditingStaff(null);
      await loadIamUsers();

      if (provisionedTempPassword) {
        setIssuedCredential({ name: cleanName, email: cleanEmail, password: provisionedTempPassword });
        setCopiedCred(false);
      }
      triggerStatus(`${t('stf_saved_toast') || 'Back-end user saved successfully!'} (${cleanName})`, 'success');
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to save staff account.'), 'error');
    }
  };

  const handleResetStaffPassword = async (s: Staff) => {
    try {
      const latestUsers = await loadIamUsers();
      const matchedIam = latestUsers.find(
        u => u.id === s.id || String(u.email || '').toLowerCase() === String(s.email || '').toLowerCase()
      );
      const tempPassword = generateStaffTempPassword();

      if (!matchedIam) {
        const createRes = await authFetchJson('/api/v1/auth/users', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            name: s.name,
            email: s.email,
            role: mapStaffRoleToIamRole(s.role),
            password: tempPassword,
            mustChangePassword: true
          })
        });
        if (!createRes.ok || !createRes.data?.success) {
          throw new Error(createRes.errorMessage || createRes.data?.error || 'Failed to provision staff credentials.');
        }
      } else {
        const resetRes = await authFetchJson(`/api/v1/auth/users/${matchedIam.id}/reset-password`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ newPassword: tempPassword, mustChangePassword: true })
        });
        if (!resetRes.ok || !resetRes.data?.success) {
          throw new Error(resetRes.errorMessage || resetRes.data?.error || 'Failed to reset staff password.');
        }
      }

      setIssuedCredential({ name: s.name, email: s.email, password: tempPassword });
      setCopiedCred(false);
      await loadIamUsers();
      triggerStatus(`Temporary password generated for ${s.name}. Must be changed on next login.`, 'success');
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to reset staff password.'), 'error');
    }
  };

  const handleDeleteStaff = (id: string, name: string) => {
    const target = (db.staff || []).find(s => s.id === id);
    if (target && target.role === 'admin') {
      triggerStatus(t('stf_err_no_superadmin_delete') || 'Permission Denied: Store Admins cannot delete Super Administrator profiles.', 'error');
      return;
    }
    setConfirmDelete({ id, name });
  };

  const confirmDeleteStaffAction = async () => {
    if (!confirmDelete) return;
    const { id, name } = confirmDelete;
    const target = (db.staff || []).find(s => s.id === id);
    try {
      const latestUsers = await loadIamUsers();
      const matchedIam = latestUsers.find(
        u => u.id === id || (target?.email && String(u.email || '').toLowerCase() === target.email.toLowerCase())
      );
      if (matchedIam) {
        const res = await authFetchJson(`/api/v1/auth/users/${matchedIam.id}`, {
          method: 'DELETE',
          headers: getAuthHeaders()
        });
        if (!res.ok || !res.data?.success) {
          throw new Error(res.errorMessage || res.data?.error || 'Failed to delete IAM staff user.');
        }
      }

      const updatedStaff = (db.staff || []).filter(s => s.id !== id);
      const updatedDb = { ...db, staff: updatedStaff };
      if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
      updatedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: 'Merchant Admin',
        action: 'Staff Member Deleted',
        details: `Removed back-end user: ${name}`,
        timestamp: new Date().toISOString()
      });
      onSaveDb(updatedDb);
      setConfirmDelete(null);
      await loadIamUsers();
      triggerStatus(`${t('stf_removed_toast') || 'Back-end staff user removed!'} (${name})`, 'success');
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to remove staff user.'), 'error');
    }
  };

  const toggleStaffStatus = async (id: string) => {
    const s = (db.staff || []).find(staff => staff.id === id);
    if (!s) return;
    if (s.role === 'admin') {
      triggerStatus(t('stf_err_no_superadmin_disable') || 'Permission Denied: Super Administrator access cannot be disabled by Store Admins.', 'error');
      return;
    }
    const newStatus = !s.active;
    try {
      const latestUsers = await loadIamUsers();
      const matchedIam = latestUsers.find(
        u => u.id === s.id || String(u.email || '').toLowerCase() === String(s.email || '').toLowerCase()
      );
      if (matchedIam) {
        const res = await authFetchJson(`/api/v1/auth/users/${matchedIam.id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ isActive: newStatus })
        });
        if (!res.ok || !res.data?.success) {
          throw new Error(res.errorMessage || res.data?.error || 'Failed to toggle IAM staff status.');
        }
      }

      const updatedStaff = (db.staff || []).map(staff => staff.id === id ? { ...staff, active: newStatus } : staff);
      const updatedDb = { ...db, staff: updatedStaff };
      if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
      updatedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: 'Merchant Admin',
        action: 'Staff Status Toggled',
        details: `Toggled access status of back-end user "${s.name}" to ${newStatus ? 'Active' : 'Inactive'}`,
        timestamp: new Date().toISOString()
      });
      onSaveDb(updatedDb);
      triggerStatus(`${t('stf_status_updated_toast') || 'Staff access status updated!'} (${s.name})`, 'success');
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to update staff status.'), 'error');
    }
  };

  return {
    editingStaff, setEditingStaff,
    issuedCredential, setIssuedCredential,
    copiedCred, setCopiedCred,
    confirmDelete, setConfirmDelete,
    handleSaveStaff, handleResetStaffPassword,
    handleDeleteStaff, confirmDeleteStaffAction,
    toggleStaffStatus
  };
}
