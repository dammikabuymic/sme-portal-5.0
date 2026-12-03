import React from 'react';
import { Key, ShieldCheck, UserCog, Building2, CheckCircle2, CreditCard, Headphones } from 'lucide-react';

export const StaffRoleMatrix: React.FC<{ t?: (key: string) => string }> = ({ t = (k: string) => k }) => {
  const roles = [
    {
      role: 'admin',
      title: t('role_superadmin_title') || 'Merchant / System Admin',
      desc: t('role_superadmin_desc') || 'Full store privileges: database configuration, payment gateways, staff accounts, and security audit logs.',
      badge: t('role_badge_primary_root') || 'Primary Owner',
      color: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: ShieldCheck,
      status: t('status_active_pretier') || 'Active Authority'
    },
    {
      role: 'manager',
      title: t('role_manager_title') || 'Store & Content Manager',
      desc: t('role_manager_desc') || 'Product catalog creation, pricing, category management, homepage CMS builder, and promotional coupons.',
      badge: t('role_badge_catalog_cms') || 'StoreManager',
      color: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: UserCog,
      status: t('status_provisioned') || 'Provisioned'
    },
    {
      role: 'finance',
      title: t('role_finance_title') || 'Finance & Accounts',
      desc: t('role_finance_desc') || 'Financial ledger oversight, bank slip payment verification, invoices, and operational revenue exports.',
      badge: t('role_badge_finance') || 'Finance',
      color: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: CreditCard,
      status: t('status_provisioned') || 'Provisioned'
    },
    {
      role: 'support',
      title: t('role_support_title') || 'Customer Support',
      desc: t('role_support_desc') || 'Customer directory assistance, inquiry responses, return status triage, and order lookup.',
      badge: t('role_badge_support') || 'CustomerSupport',
      color: 'bg-teal-50 text-teal-800 border-teal-200',
      icon: Headphones,
      status: t('status_provisioned') || 'Provisioned'
    },
    {
      role: 'fulfillment',
      title: t('role_fulfillment_title') || 'Order & Logistics Staff',
      desc: t('role_fulfillment_desc') || 'Order acceptance, dispatch tracking, invoice printing, courier updates, and fulfillment execution.',
      badge: t('role_badge_orders_shipping') || 'Staff (Orders)',
      color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      icon: Building2,
      status: t('status_provisioned') || 'Provisioned'
    },
    {
      role: 'inventory',
      title: t('role_inventory_title') || 'Inventory Supervisor',
      desc: t('role_inventory_desc') || 'Warehouse stock level adjustments, reorder threshold alerts, damaged stock logging, and supplier tracking.',
      badge: t('role_badge_stock_warehouse') || 'Staff (Stock)',
      color: 'bg-slate-100 text-slate-700 border-slate-300',
      icon: CheckCircle2,
      status: t('status_provisioned') || 'Provisioned'
    }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/85 p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-4">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Key className="w-4 h-4 text-emerald-700" />
            {t('staff_role_matrix_title') || 'Role Authorities & Access Permission Matrix'}
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('staff_role_matrix_sub') || 'Back-end operation roles configured for system authorization and action auditing trails.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {roles.map((r) => {
          const IconComp = r.icon;
          return (
            <div 
              key={r.role}
              className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2 flex flex-col justify-between text-left"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${r.color}`}>
                    {r.badge}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono font-medium">{r.status}</span>
                </div>
                <h5 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <IconComp className="w-3.5 h-3.5 text-slate-700" />
                  {r.title}
                </h5>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  {r.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
