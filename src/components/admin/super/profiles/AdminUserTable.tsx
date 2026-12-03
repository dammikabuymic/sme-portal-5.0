import React from 'react';
import { Users, AlertTriangle, Lock, Unlock, Key, Edit3, Trash2, Layers } from 'lucide-react';
import { AdminUser, TenantWorkspacePolicySummary } from './adminProfileTypes';
import { resolveCanonicalTenantId } from '../../../../utils/idGenerator';

interface AdminUserTableProps {
  adminUsers: AdminUser[];
  tenantPolicies?: Record<string, TenantWorkspacePolicySummary>;
  onSelectViewAccessTenant?: (tenantId: string) => void;
  onOpenResetModal: (user: AdminUser) => void;
  onOpenEditModal: (user: AdminUser) => void;
  onDeleteUser: (user: AdminUser) => void;
  onUnlockUser?: (user: AdminUser) => void;
}

export const AdminUserTable: React.FC<AdminUserTableProps> = ({
  adminUsers,
  tenantPolicies = {},
  onSelectViewAccessTenant,
  onOpenResetModal,
  onOpenEditModal,
  onDeleteUser,
  onUnlockUser
}) => {
  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            Merchant Administrator Directory ({adminUsers.length})
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Authoritative list of accounts authorized to administer store branches and access operational dashboards.
          </p>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-200">
          Authoritative IAM PostgreSQL
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {adminUsers.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            No administrator accounts found.
          </div>
        ) : (
          adminUsers.map((user) => {
            const isSuper = user.role === 'SuperAdmin';
            const active = user.is_active ?? user.isActive ?? true;
            const mustChange = user.must_change_password ?? user.mustChangePassword ?? false;
            const lockTs = user.locked_until || user.lockedUntil;
            const isLocked = Boolean(user.isLocked || (lockTs && new Date(lockTs).getTime() > Date.now()));
            const tenant = user.tenant_id || user.tenantId || 'default-tenant';
            const canonicalTenant = resolveCanonicalTenantId(tenant);
            const wsPolicy = !isSuper ? tenantPolicies[canonicalTenant] : undefined;

            const maxViewLabel = wsPolicy
              ? wsPolicy.maxAllowedMode === 'complete'
                ? 'Views: All (Up to Advance)'
                : wsPolicy.maxAllowedMode === 'moderate'
                  ? 'Advance Restricted (Basic & Moderate)'
                  : 'Basic View Only'
              : null;

            const maxViewBadgeClass = wsPolicy
              ? wsPolicy.maxAllowedMode === 'complete'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : wsPolicy.maxAllowedMode === 'moderate'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              : '';

            return (
              <div key={user.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60 transition">
                <div className="flex items-center gap-3.5">
                  <div className={`w-10 h-10 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${
                    isSuper ? 'bg-amber-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                  }`}>
                    {user.name ? user.name.charAt(0).toUpperCase() : 'A'}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">{user.name}</span>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${
                        isSuper 
                          ? 'bg-amber-50 text-amber-800 border-amber-300' 
                          : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                      }`}>
                        {isSuper ? 'Super Administrator' : 'Merchant Admin'}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-100 text-slate-600 rounded border border-slate-200">
                        Tenant: {tenant}
                      </span>
                      {wsPolicy && maxViewLabel && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border flex items-center gap-1 ${maxViewBadgeClass}`}>
                          <Layers className="w-3 h-3 shrink-0" />
                          {maxViewLabel}
                          {wsPolicy.isLockedBySuperAdmin ? ' · Locked' : ''}
                        </span>
                      )}
                      {mustChange && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-rose-50 text-rose-700 rounded border border-rose-200 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Must Change Password
                        </span>
                      )}
                      {isLocked && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-50 text-amber-800 rounded border border-amber-300 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          Password Locked
                        </span>
                      )}
                      {!active && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-500 rounded border border-slate-300">
                          Suspended
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="font-mono">{user.email}</span>
                      {user.password_changed_at && (
                        <span className="text-[11px] text-slate-400">
                          Password Updated: {new Date(user.password_changed_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center flex-wrap gap-2 self-end md:self-auto">
                  {isSuper ? (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-800 rounded-xl text-xs font-bold border border-amber-200">
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      Root Authority
                    </div>
                  ) : (
                    <>
                      {onSelectViewAccessTenant && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectViewAccessTenant(canonicalTenant);
                            document.getElementById('superadmin-workspace-view-control')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          }}
                          className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl border border-emerald-200 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          title="Configure Moderate & Advance View Access"
                        >
                          <Layers className="w-3.5 h-3.5 text-emerald-700" />
                          View Access
                        </button>
                      )}
                      {isLocked && onUnlockUser && (
                        <button
                          type="button"
                          onClick={() => onUnlockUser(user)}
                          className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs rounded-xl border border-amber-300 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          title="Clear Password Lock"
                        >
                          <Unlock className="w-3.5 h-3.5 text-amber-700" />
                          Unlock
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenResetModal(user)}
                        className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        title="Reset Password"
                      >
                        <Key className="w-3.5 h-3.5 text-amber-600" />
                        Reset Password
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenEditModal(user)}
                        className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition border border-transparent hover:border-indigo-100 cursor-pointer bg-transparent"
                        title="Edit Profile"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteUser(user)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition border border-transparent hover:border-rose-100 cursor-pointer bg-transparent"
                        title="Delete Admin Account"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
