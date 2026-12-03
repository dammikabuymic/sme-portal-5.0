import React from 'react';
import { ShieldCheck, UserPlus, Key, RefreshCw, Shield, Building } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { AdminUserModal } from './profiles/AdminUserModal';
import { AdminPasswordResetModal } from './profiles/AdminPasswordResetModal';
import { AdminUserTable } from './profiles/AdminUserTable';
import { AdminWorkspaceViewControlCard } from './profiles/AdminWorkspaceViewControlCard';
import {
  GlobalSecurityPolicyCard,
  ProvisionedCredentialBanner,
  DeleteAdminConfirmBanner
} from './profiles/GlobalSecurityPolicyCard';
import { useAdminProfilesState, generateSecurePassword } from './profiles/useAdminProfilesState';

interface AdminProfilesManagementProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
}

export default function AdminProfilesManagement({ db, onSaveDb, triggerStatus }: AdminProfilesManagementProps) {
  const s = useAdminProfilesState(db, onSaveDb, triggerStatus);

  return (
    <div className="space-y-6 text-left">
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-sm border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-bold text-white tracking-tight">
                Super Admin: Merchant Admin Provisioning & IAM Control
              </h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
              Authoritative management of store administrators, multi-branch merchant managers, global session timeouts, and password expiration policies.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => { s.fetchUsers(); s.fetchPolicies(); }}
              disabled={s.loading}
              className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition border border-slate-700 cursor-pointer"
              title="Refresh User Directory"
            >
              <RefreshCw className={`w-4 h-4 ${s.loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={s.handleOpenCreateModal}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition flex items-center gap-2 shadow-sm cursor-pointer border-0"
            >
              <UserPlus className="w-4 h-4" />
              Provision Store Admin
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800 text-xs">
          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/80 flex items-start gap-2.5">
            <Shield className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-200">Super Admin Immunity</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Store Admins are strictly forbidden from modifying Super Admin profiles or passwords.</p>
            </div>
          </div>
          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/80 flex items-start gap-2.5">
            <Key className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-200">Password Security Enforcement</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Enforces mandatory password change on first login or reset across all roles.</p>
            </div>
          </div>
          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/80 flex items-start gap-2.5">
            <Building className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-200">Multi-Tenant Isolation</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Admins are bound to their assigned merchant tenant process with row-level security.</p>
            </div>
          </div>
        </div>
      </div>

      <GlobalSecurityPolicyCard
        sessionTimeoutMinutes={s.sessionTimeoutMinutes}
        setSessionTimeoutMinutes={s.setSessionTimeoutMinutes}
        passwordExpiryDays={s.passwordExpiryDays}
        setPasswordExpiryDays={s.setPasswordExpiryDays}
        savingPolicy={s.savingPolicy}
        onSaveGlobalPolicies={s.handleSaveGlobalPolicies}
      />

      <AdminWorkspaceViewControlCard
        policies={s.tenantPolicies}
        selectedTenantId={s.selectedPolicyTenantId}
        setSelectedTenantId={s.setSelectedPolicyTenantId}
        savingWorkspacePolicy={s.savingWorkspacePolicy}
        onSaveWorkspacePolicy={s.handleSaveTenantViewPolicy}
      />

      {s.provisionedCred && (
        <ProvisionedCredentialBanner
          provisionedCred={s.provisionedCred}
          copiedProvisioned={s.copiedProvisioned}
          onCopy={() => {
            navigator.clipboard.writeText(s.provisionedCred!.password);
            s.setCopiedProvisioned(true);
            setTimeout(() => s.setCopiedProvisioned(false), 2000);
          }}
          onDismiss={() => s.setProvisionedCred(null)}
        />
      )}

      {s.confirmDeleteUser && (
        <DeleteAdminConfirmBanner
          user={s.confirmDeleteUser}
          onCancel={() => s.setConfirmDeleteUser(null)}
          onConfirm={s.confirmDeleteUserAction}
        />
      )}

      <AdminUserTable
        adminUsers={s.adminUsers}
        tenantPolicies={s.tenantPolicies}
        onSelectViewAccessTenant={s.setSelectedPolicyTenantId}
        onOpenResetModal={s.handleOpenResetModal}
        onOpenEditModal={s.handleOpenEditModal}
        onDeleteUser={s.handleDeleteUser}
        onUnlockUser={s.handleUnlockUser}
      />

      <AdminUserModal
        isOpen={s.isModalOpen}
        isEditing={s.isEditing}
        formName={s.formName}
        setFormName={s.setFormName}
        formEmail={s.formEmail}
        setFormEmail={s.setFormEmail}
        formTenantId={s.formTenantId}
        setFormTenantId={s.setFormTenantId}
        formPassword={s.formPassword}
        setFormPassword={s.setFormPassword}
        formMustChange={s.formMustChange}
        setFormMustChange={s.setFormMustChange}
        formActive={s.formActive}
        setFormActive={s.setFormActive}
        formMaxViewMode={s.formMaxViewMode}
        setFormMaxViewMode={s.setFormMaxViewMode}
        formViewLocked={s.formViewLocked}
        setFormViewLocked={s.setFormViewLocked}
        generateSecurePassword={generateSecurePassword}
        onClose={() => s.setIsModalOpen(false)}
        onSubmit={s.handleSaveAdmin}
      />

      <AdminPasswordResetModal
        resetModalUser={s.resetModalUser}
        temporaryPasswordGenerated={s.temporaryPasswordGenerated}
        copied={s.copied}
        newPasswordInput={s.newPasswordInput}
        setNewPasswordInput={s.setNewPasswordInput}
        resetMustChange={s.resetMustChange}
        setResetMustChange={s.setResetMustChange}
        submittingReset={s.submittingReset}
        generateSecurePassword={generateSecurePassword}
        onCopyPassword={s.handleCopyPassword}
        onExecuteReset={s.handleExecuteResetPassword}
        onClose={() => s.setResetModalUser(null)}
      />
    </div>
  );
}
