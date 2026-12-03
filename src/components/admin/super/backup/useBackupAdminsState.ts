import { useState, useEffect } from 'react';
import { StoreDatabase } from '../../../../types';
import { generateStaffId, generateAuditLogId } from '../../../../utils/idGenerator';
import { authFetchJson, formatAuthError } from '../../../../utils/authFetch';

export const generateSecureTempPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*';
  let pwd = 'Bkp#';
  for (let i = 0; i < 10; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd + '!';
};

const getAuthHeaders = (): Record<string, string> => {
  try {
    const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
};

const mapBackupRoleToIam = (r: 'admin' | 'manager' | 'staff'): 'MerchantAdmin' | 'Staff' =>
  r === 'admin' ? 'MerchantAdmin' : 'Staff';

export function useBackupAdminsState(
  db: StoreDatabase,
  onSaveDb: (newDb: StoreDatabase) => void,
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void
) {
  const [syncingBackupToCentral, setSyncingBackupToCentral] = useState(false);
  const [backupName, setBackupName] = useState('');
  const [backupEmail, setBackupEmail] = useState('');
  const [backupRole, setBackupRole] = useState<'admin' | 'manager' | 'staff'>('admin');
  const [backupNode, setBackupNode] = useState('Central-01 Primary');
  const [tempPasswordInput, setTempPasswordInput] = useState(() => generateSecureTempPassword());
  const [editingBackupId, setEditingBackupId] = useState<string | null>(null);
  const [iamUsers, setIamUsers] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [issuedCredential, setIssuedCredential] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [copiedCred, setCopiedCred] = useState(false);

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

  const handleSyncBackupRegistry = async () => {
    setSyncingBackupToCentral(true);
    try {
      await loadIamUsers();
      onSaveDb({
        ...db,
        auditLogs: [
          {
            id: generateAuditLogId(),
            user: 'Super Admin',
            action: 'Backup Registry Synchronized',
            details: `Synchronized ${db.staff?.length || 0} backup admin profiles with central IAM directory.`,
            timestamp: new Date().toISOString()
          },
          ...(db.auditLogs || [])
        ]
      });
      triggerStatus('Backup Directory synchronized with Central IAM Registry!', 'success');
    } finally {
      setSyncingBackupToCentral(false);
    }
  };

  const handleSaveBackupProfile = async () => {
    if (!backupName.trim() || !backupEmail.trim()) {
      triggerStatus('Please provide a name and email for the backup admin profile.', 'error');
      return;
    }

    const cleanName = backupName.trim();
    const cleanEmail = backupEmail.trim().toLowerCase();
    const isNew = !editingBackupId;
    const targetIamRole = mapBackupRoleToIam(backupRole);
    setIsSaving(true);

    try {
      const latestUsers = await loadIamUsers();
      const matchedIam = latestUsers.find(
        u => String(u.email || '').toLowerCase() === cleanEmail || (editingBackupId && u.id === editingBackupId)
      );

      let resolvedId = editingBackupId || matchedIam?.id || generateStaffId();
      let provisionedPwd: string | null = null;

      if (isNew && !matchedIam) {
        const pwd = (tempPasswordInput || '').trim() || generateSecureTempPassword();
        if (pwd.length < 8) {
          triggerStatus('Temporary password must be at least 8 characters.', 'error');
          setIsSaving(false);
          return;
        }
        const res = await authFetchJson('/api/v1/auth/users', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            role: targetIamRole,
            password: pwd,
            mustChangePassword: true
          })
        });
        if (!res.ok || !res.data?.success) {
          throw new Error(res.errorMessage || res.data?.error || 'Failed to provision backup IAM user.');
        }
        if (res.data?.user?.id) resolvedId = res.data.user.id;
        provisionedPwd = pwd;
      } else if (matchedIam) {
        const res = await authFetchJson(`/api/v1/auth/users/${matchedIam.id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            role: matchedIam.role === 'SuperAdmin' ? 'SuperAdmin' : targetIamRole
          })
        });
        if (!res.ok || !res.data?.success) {
          throw new Error(res.errorMessage || res.data?.error || 'Failed to update backup IAM user.');
        }
        resolvedId = matchedIam.id;
      }

      const updatedStaff = [...(db.staff || [])];
      const staffToSave = {
        id: resolvedId,
        name: cleanName,
        email: cleanEmail,
        role: backupRole,
        active: true
      };

      const finalStaff = isNew
        ? [...updatedStaff.filter(s => s.email?.toLowerCase() !== cleanEmail), staffToSave]
        : updatedStaff.map(s => (s.id === editingBackupId ? staffToSave : s));

      onSaveDb({
        ...db,
        staff: finalStaff,
        auditLogs: [
          {
            id: generateAuditLogId(),
            user: 'Super Admin',
            action: isNew ? 'Backup Profile Registered' : 'Backup Profile Updated',
            details: `${isNew ? 'Provisioned' : 'Modified'} backup account: ${cleanName} (${targetIamRole}) on node ${backupNode}.`,
            timestamp: new Date().toISOString()
          },
          ...(db.auditLogs || [])
        ]
      });

      if (provisionedPwd) {
        setIssuedCredential({ name: cleanName, email: cleanEmail, password: provisionedPwd });
        setCopiedCred(false);
      }
      await loadIamUsers();

      triggerStatus(
        isNew
          ? `Backup profile provisioned: ${cleanName} (password change required on first login).`
          : `Backup profile updated: ${cleanName}!`,
        'success'
      );

      setEditingBackupId(null);
      setBackupName('');
      setBackupEmail('');
      setBackupRole('admin');
      setTempPasswordInput(generateSecureTempPassword());
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to save backup profile.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleBackupActive = async (member: any) => {
    const nextActive = !member.active;
    try {
      const latestUsers = await loadIamUsers();
      const matchedIam = latestUsers.find(
        u => u.id === member.id || String(u.email || '').toLowerCase() === String(member.email || '').toLowerCase()
      );
      if (matchedIam) {
        if (matchedIam.role === 'SuperAdmin') {
          triggerStatus('SuperAdmin status cannot be disabled.', 'error');
          return;
        }
        const res = await authFetchJson(`/api/v1/auth/users/${matchedIam.id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ isActive: nextActive })
        });
        if (!res.ok || !res.data?.success) {
          throw new Error(res.errorMessage || res.data?.error || 'Failed to update backup account status.');
        }
      }

      onSaveDb({
        ...db,
        staff: db.staff.map(s => s.id === member.id ? { ...s, active: nextActive } : s),
        auditLogs: [
          {
            id: generateAuditLogId(),
            user: 'Super Admin',
            action: 'Backup Status Toggled',
            details: `Set active status of backup admin ${member.name} to ${nextActive ? 'Active' : 'Disabled'}.`,
            timestamp: new Date().toISOString()
          },
          ...(db.auditLogs || [])
        ]
      });
      triggerStatus(`Updated status for backup admin: ${member.name}!`, 'success');
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to toggle backup admin status.'), 'error');
    }
  };

  const handleResetBackupPassword = async (member: any) => {
    try {
      const latestUsers = await loadIamUsers();
      const matchedIam = latestUsers.find(
        u => u.id === member.id || String(u.email || '').toLowerCase() === String(member.email || '').toLowerCase()
      );
      const tempPassword = generateSecureTempPassword();

      if (!matchedIam) {
        const createRes = await authFetchJson('/api/v1/auth/users', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            name: member.name,
            email: member.email,
            role: mapBackupRoleToIam((member.role as any) || 'admin'),
            password: tempPassword,
            mustChangePassword: true
          })
        });
        if (!createRes.ok || !createRes.data?.success) {
          throw new Error(createRes.errorMessage || createRes.data?.error || 'Failed to provision IAM credentials.');
        }
      } else {
        if (matchedIam.role === 'SuperAdmin') {
          triggerStatus('SuperAdmin password cannot be reset from this panel.', 'error');
          return;
        }
        const resetRes = await authFetchJson(`/api/v1/auth/users/${matchedIam.id}/reset-password`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            newPassword: tempPassword,
            mustChangePassword: true
          })
        });
        if (!resetRes.ok || !resetRes.data?.success) {
          throw new Error(resetRes.errorMessage || resetRes.data?.error || 'Failed to reset backup admin password.');
        }
      }

      setIssuedCredential({ name: member.name, email: member.email, password: tempPassword });
      setCopiedCred(false);
      await loadIamUsers();
      triggerStatus(`Temporary password issued for ${member.name}. Must be changed on next login.`, 'success');
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to reset backup admin password.'), 'error');
    }
  };

  return {
    syncingBackupToCentral,
    backupName,
    setBackupName,
    backupEmail,
    setBackupEmail,
    backupRole,
    setBackupRole,
    backupNode,
    setBackupNode,
    tempPasswordInput,
    setTempPasswordInput,
    editingBackupId,
    setEditingBackupId,
    isSaving,
    issuedCredential,
    setIssuedCredential,
    copiedCred,
    setCopiedCred,
    handleSyncBackupRegistry,
    handleSaveBackupProfile,
    handleToggleBackupActive,
    handleResetBackupPassword
  };
}
