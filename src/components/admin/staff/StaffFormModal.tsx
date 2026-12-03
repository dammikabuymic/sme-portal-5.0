import React, { useState } from 'react';
import { Staff } from '../../../types';
import { RefreshCw, AlertCircle } from 'lucide-react';

interface StaffFormModalProps {
  editingStaff: Partial<Staff> & { tempPassword?: string };
  setEditingStaff: (staff: (Partial<Staff> & { tempPassword?: string }) | null) => void;
  onSaveStaff: (staff: Partial<Staff> & { tempPassword?: string }) => void;
  t?: (key: string) => string;
}

const generateTempPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*';
  let pwd = 'Stf#';
  for (let i = 0; i < 10; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd + '!';
};

export const StaffFormModal: React.FC<StaffFormModalProps> = ({
  editingStaff,
  setEditingStaff,
  onSaveStaff,
  t = (k: string) => k
}) => {
  const [formError, setFormError] = useState<string | null>(null);

  return (
    <div className="p-5 bg-slate-50 border-b border-slate-200/80 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          {editingStaff.id
            ? (t('edit_staff_credentials') || 'Edit Back-End User Credentials')
            : (t('register_staff_member') || 'Register Operational Staff Member')}
        </h4>
        <span className="text-[10px] text-slate-400 font-mono">{t('backend_operations_only') || 'Back-End Operations Only'}</span>
      </div>

      {formError && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
            {t('full_name') || 'Full Name'}
          </label>
          <input
            type="text"
            value={editingStaff.name || ''}
            onChange={(e) => {
              setFormError(null);
              setEditingStaff({ ...editingStaff, name: e.target.value });
            }}
            placeholder={t('name_placeholder') || 'e.g. Kamal Jayasekara'}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
            {t('backoffice_login_email') || 'Back-Office Login Email'}
          </label>
          <input
            type="email"
            value={editingStaff.email || ''}
            onChange={(e) => {
              setFormError(null);
              setEditingStaff({ ...editingStaff, email: e.target.value });
            }}
            placeholder={t('email_placeholder') || 'e.g. kamal@storefront.lk'}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
            {t('operational_role_permission_tier') || 'Operational Role & Permission Tier'}
          </label>
          <select
            value={editingStaff.role && editingStaff.role !== 'admin' ? editingStaff.role : 'manager'}
            onChange={(e) => setEditingStaff({ ...editingStaff, role: e.target.value as any })}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="manager">{t('role_store_manager') || 'Store Operations Manager (Catalog, CMS & Marketing)'}</option>
            <option value="finance">{t('role_finance_staff') || 'Finance & Accounts (Ledger, Invoices & Payments)'}</option>
            <option value="support">{t('role_support_staff') || 'Customer Support (Inquiries, Returns & Orders)'}</option>
            <option value="fulfillment">{t('role_fulfillment_staff') || 'Fulfillment & Logistics Staff (Orders & Dispatch)'}</option>
            <option value="inventory">{t('role_inventory_supervisor') || 'Inventory Supervisor (Stock Ledger & Warehousing)'}</option>
          </select>
        </div>
      </div>

      {!editingStaff.id && (
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
              Initial Temporary Password (Mandatory Change on First Login)
            </label>
            <button
              type="button"
              onClick={() => setEditingStaff({ ...editingStaff, tempPassword: generateTempPassword() })}
              className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 bg-transparent border-0 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Generate Strong Password
            </button>
          </div>
          <input
            type="text"
            value={editingStaff.tempPassword || ''}
            onChange={(e) => {
              setFormError(null);
              setEditingStaff({ ...editingStaff, tempPassword: e.target.value });
            }}
            placeholder="Leave blank to auto-generate a secure temporary password"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      )}

      <div className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-2">
        <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block">
          {t('granular_system_authorities') || 'Granular System Authorities Assigned'}
        </span>
        <div className="flex flex-wrap gap-2 text-xs">
          {(() => {
            const r = editingStaff.role || 'manager';
            const badgeCls = (enabled: boolean) =>
              `px-2.5 py-1 rounded-lg font-bold border text-[11px] ${
                enabled ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-100 border-slate-200 text-slate-400'
              }`;
            return (
              <>
                <span className={badgeCls(r === 'manager')}>
                  {r === 'manager' ? '✓' : '✗'} {t('authority_product_catalog') || 'Product Catalog & CMS'}
                </span>
                <span className={badgeCls(r === 'manager' || r === 'fulfillment' || r === 'finance' || r === 'support')}>
                  {r === 'manager' || r === 'fulfillment' || r === 'finance' || r === 'support' ? '✓' : '✗'} {t('authority_orders_invoices') || 'Orders & Invoices'}
                </span>
                <span className={badgeCls(r === 'manager' || r === 'inventory')}>
                  {r === 'manager' || r === 'inventory' ? '✓' : '✗'} {t('authority_inventory_ledger') || 'Inventory Ledger'}
                </span>
                <span className={badgeCls(r === 'manager' || r === 'finance')}>
                  {r === 'manager' || r === 'finance' ? '✓' : '✗'} {t('authority_financial_ledger') || 'Financial Ledger & Banking'}
                </span>
                <span className={badgeCls(r === 'manager' || r === 'support')}>
                  {r === 'manager' || r === 'support' ? '✓' : '✗'} {t('authority_customer_support') || 'Customer Directory & Inquiries'}
                </span>
                <span className={badgeCls(r === 'manager')}>
                  {r === 'manager' ? '✓' : '✗'} {t('authority_promotions_marketing') || 'Promotions & Marketing'}
                </span>
                <span className="px-2.5 py-1 rounded-lg font-bold border text-[11px] bg-slate-100 border-slate-200 text-slate-400">
                  ✗ {t('authority_super_admin_root') || 'Super Admin Root Config (Protected)'}
                </span>
              </>
            );
          })()}
        </div>
      </div>

      <div className="flex justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={() => setEditingStaff(null)}
          className="px-4 py-1.5 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-100 transition cursor-pointer bg-white"
        >
          {t('cancel') || 'Cancel'}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!editingStaff.name?.trim() || !editingStaff.email?.trim()) {
              setFormError(t('name_email_required') || 'Full name and back-office login email are required.');
              return;
            }
            if (editingStaff.tempPassword && editingStaff.tempPassword.trim().length < 8) {
              setFormError('Temporary password must be at least 8 characters long.');
              return;
            }
            onSaveStaff({
              ...editingStaff,
              role: editingStaff.role && editingStaff.role !== 'admin' ? editingStaff.role : 'manager'
            });
          }}
          className="bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer shadow-xs border-0"
        >
          {t('save_backend_user') || 'Save Back-End User'}
        </button>
      </div>
    </div>
  );
};
