import React from 'react';
import { Users, Plus, Lock, UserCheck, Edit2, Trash2, Key } from 'lucide-react';
import { Staff } from '../../../types';

interface StaffListProps {
  staffList: Staff[];
  isFeatureLimitReached: (feature: 'adminUsers') => boolean;
  onAddStaff: () => void;
  onEditStaff: (staff: Staff) => void;
  onResetPassword?: (staff: Staff) => void;
  onDeleteStaff: (id: string, name: string) => void;
  onToggleStatus: (id: string) => void;
  t?: (key: string) => string;
}

export const StaffList: React.FC<StaffListProps> = ({
  staffList,
  isFeatureLimitReached,
  onAddStaff,
  onEditStaff,
  onResetPassword,
  onDeleteStaff,
  onToggleStatus,
  t = (k: string) => k
}) => {
  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/50">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-700" />
            {t('active_staff_users_title') || 'Active Back-End Operational Staff Users'} ({staffList.length})
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('active_staff_users_sub') || 'Registered internal accounts authorized to access the merchant administration panel.'}
          </p>
        </div>

        <button
          type="button"
          disabled={isFeatureLimitReached('adminUsers')}
          onClick={onAddStaff}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 shadow-xs ${
            isFeatureLimitReached('adminUsers')
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
              : 'bg-emerald-700 hover:bg-emerald-800 text-white'
          }`}
        >
          {isFeatureLimitReached('adminUsers') ? (
            <>
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              {t('single_admin_limit_active') || 'Single Admin Limit Active'}
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              {t('add_staff_member') || 'Add Operational Staff User'}
            </>
          )}
        </button>
      </div>

      <div className="divide-y divide-slate-100">
        {staffList.length === 0 ? (
          <div className="p-8 text-center text-slate-400 space-y-2">
            <UserCheck className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs">{t('no_staff_members') || 'No back-end staff members registered yet.'}</p>
          </div>
        ) : (
          staffList.map((s) => (
            <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {s.name ? s.name.charAt(0).toUpperCase() : 'A'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{s.name}</p>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${
                      s.role === 'admin' ? 'bg-amber-50 text-amber-800 border-amber-300' :
                      s.role === 'manager' || s.role === 'StoreManager' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                      s.role === 'finance' || s.role === 'Finance' || s.role === 'accountant' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                      s.role === 'support' || s.role === 'CustomerSupport' ? 'bg-teal-50 text-teal-800 border-teal-200' :
                      s.role === 'inventory' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                      'bg-slate-100 text-slate-700 border-slate-200'
                    }`}>
                      {s.role === 'admin'
                        ? (t('role_superadmin_badge') || 'Super Admin (System Authority)')
                        : (s.role === 'manager' || s.role === 'StoreManager')
                        ? (t('role_manager_badge') || 'Store Manager')
                        : (s.role === 'finance' || s.role === 'Finance' || s.role === 'accountant')
                        ? (t('role_finance_badge') || 'Finance / Accounts')
                        : (s.role === 'support' || s.role === 'CustomerSupport')
                        ? (t('role_support_badge') || 'Customer Support')
                        : s.role === 'inventory'
                        ? (t('role_inventory_badge') || 'Inventory Supervisor')
                        : (t('role_fulfillment_badge') || 'Fulfillment Staff')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 font-mono">{s.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 self-end sm:self-auto">
                {s.role === 'admin' ? (
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-lg text-[11px] font-semibold text-slate-600 border border-slate-200">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    <span>{t('immutable_by_store_admin') || 'Immutable by Store Admin'}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-medium">{t('dashboard_access') || 'Dashboard Access'}</span>
                      <button
                        type="button"
                        onClick={() => onToggleStatus(s.id)}
                        className={`w-10 h-5 rounded-full transition-colors relative border-0 cursor-pointer ${s.active ? 'bg-emerald-600' : 'bg-slate-300'}`}
                      >
                        <span className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full transition-transform ${s.active ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {onResetPassword && (
                        <button
                          type="button"
                          onClick={() => onResetPassword(s)}
                          className="p-1.5 text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition border-0 bg-transparent cursor-pointer"
                          title="Reset Temporary Password"
                        >
                          <Key className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditStaff(s)}
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition border-0 bg-transparent cursor-pointer"
                        title={t('edit_staff_member') || 'Edit Operational Staff Member'}
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteStaff(s.id, s.name)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition border-0 bg-transparent cursor-pointer"
                        title={t('delete_staff') || 'Delete Staff'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
