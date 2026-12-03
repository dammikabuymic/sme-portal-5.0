import React from 'react';
import { ShieldCheck, UserCog, Lock, CheckCircle2, Copy, Check, X } from 'lucide-react';
import { StaffTabProps } from './staff/types';
import { StaffSecuritySettings } from './staff/StaffSecuritySettings';
import { StaffRoleMatrix } from './staff/StaffRoleMatrix';
import { StaffFormModal } from './staff/StaffFormModal';
import { StaffList } from './staff/StaffList';
import { getT } from './adminHelpers';
import { useStaffIamSync, generateStaffTempPassword } from './staff/useStaffIamSync';

export default function StaffTab(props: StaffTabProps) {
  const {
    db,
    onSaveDb,
    triggerStatus,
    isFeatureLimitReached,
    getFeatureLimit,
    activeLanguage
  } = props;

  const t = props.t || getT(activeLanguage || (db.config.adminDefaultLanguage as any) || 'en');
  const iam = useStaffIamSync(db, onSaveDb, triggerStatus, isFeatureLimitReached, t);

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in text-left">
      <div className="bg-slate-900 text-white rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-800 space-y-3 relative overflow-hidden">
        <div className="hidden sm:block absolute -right-8 -bottom-8 opacity-10 text-white pointer-events-none">
          <UserCog className="w-48 h-48" />
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 relative z-10 text-center md:text-left">
          <div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0" />
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                {t('staff_ops_title') || 'Back-End Operational Staff & Access Management'}
              </h3>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
                {t('admin_ops_only') || 'Admin Operations Only'}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed mx-auto md:mx-0">
              {t('staff_ops_desc') || 'This module manages internal administrative credentials and operational staff users for back-office tasks (order processing, catalog management, inventory adjustments, and system settings).'}
            </p>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-2.5 sm:p-3 shrink-0 text-[11px] sm:text-xs text-center md:text-left">
            <span className="text-[9px] sm:text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
              {t('license_allocation') || 'License Allocation'}
            </span>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-0.5">
              <span className="text-emerald-400 font-bold font-mono">
                {getFeatureLimit('adminUsers') > 1
                  ? (t('multi_user_tier_label') || 'Multi-Role Staff Enabled')
                  : (t('pre_tier_single_admin') || 'Pre-Tier Single Admin')}
              </span>
              <span className="bg-slate-700 text-slate-200 text-[10px] font-black px-2 py-0.5 rounded-md">
                {(db.staff || []).length} / {getFeatureLimit('adminUsers') === Infinity ? '∞' : getFeatureLimit('adminUsers')} {t('active') || 'Active'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <StaffSecuritySettings db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} t={t} />

      {iam.issuedCredential && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Temporary Login Password for {iam.issuedCredential.name} ({iam.issuedCredential.email})
            </p>
            <p className="text-[11px] text-emerald-800">
              One-time display only. Password change on first login is mandatory.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <code className="px-3 py-1.5 bg-white border border-emerald-300 rounded-lg font-mono text-xs font-bold text-slate-900">
              {iam.issuedCredential.password}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(iam.issuedCredential!.password);
                iam.setCopiedCred(true);
                setTimeout(() => iam.setCopiedCred(false), 2000);
              }}
              className="px-3 py-1.5 bg-white hover:bg-emerald-100 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-900 flex items-center gap-1 cursor-pointer"
            >
              {iam.copiedCred ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {iam.copiedCred ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => iam.setIssuedCredential(null)}
              aria-label="Dismiss credential notice"
              className="p-1.5 text-emerald-700 hover:text-emerald-900 bg-transparent border-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {iam.confirmDelete && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs font-bold text-rose-900">
            {t('stf_confirm_remove') || 'Remove operational staff user?'} ({iam.confirmDelete.name})
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => iam.setConfirmDelete(null)}
              className="px-3 py-1.5 bg-white border border-rose-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
            >
              {t('cancel') || 'Cancel'}
            </button>
            <button
              type="button"
              onClick={iam.confirmDeleteStaffAction}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg border-0 cursor-pointer"
            >
              Confirm Remove
            </button>
          </div>
        </div>
      )}

      {isFeatureLimitReached('adminUsers') && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-fade-in shadow-xs text-left">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-xl text-amber-700 shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-amber-950">
                {t('single_admin_limit_reached') || 'Pre-Tier Allocated Single Administrator Limit Reached'}
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                {t('single_admin_limit_desc') || 'The current pre-tier provides 1 active Primary Admin user. Additional back-end staff roles are provisioned below for multi-user expansion when upgrading.'}
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="text-[10px] font-extrabold bg-amber-200/80 text-amber-950 px-3 py-1 rounded-lg uppercase tracking-wider">
              {t('user_max_limit') || '1 / 1 User Max'}
            </span>
          </div>
        </div>
      )}

      <StaffRoleMatrix t={t} />

      {iam.editingStaff && (
        <StaffFormModal
          editingStaff={iam.editingStaff}
          setEditingStaff={iam.setEditingStaff}
          onSaveStaff={iam.handleSaveStaff}
          t={t}
        />
      )}

      <StaffList
        staffList={db.staff || []}
        isFeatureLimitReached={isFeatureLimitReached}
        onAddStaff={() => iam.setEditingStaff({ role: 'manager', active: true, tempPassword: generateStaffTempPassword() })}
        onEditStaff={(s) => iam.setEditingStaff(s)}
        onResetPassword={iam.handleResetStaffPassword}
        onDeleteStaff={iam.handleDeleteStaff}
        onToggleStatus={iam.toggleStaffStatus}
        t={t}
      />
    </div>
  );
}
