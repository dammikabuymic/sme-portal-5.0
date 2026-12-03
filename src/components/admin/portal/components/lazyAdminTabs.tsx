import React, { lazy } from 'react';

// Code-split all admin tabs on demand to avoid monolithic admin bundle
export const OverviewTab = lazy(() => import('../../OverviewTab'));
export const ProductsTab = lazy(() => import('../../ProductsTab'));
export const OrdersTab = lazy(() => import('../../OrdersTab'));
export const CmsTab = lazy(() => import('../../../CmsTab'));
export const PromotionsTab = lazy(() => import('../../PromotionsTab'));
export const ConfigurationTab = lazy(() => import('../../ConfigurationTab'));
export const CloudinaryTab = lazy(() => import('../../CloudinaryTab'));
export const GlossaryTab = lazy(() => import('../../GlossaryTab'));
export const InventoryTab = lazy(() => import('../../InventoryTab'));
export const CustomersTab = lazy(() => import('../../CustomersTab'));
export const InquiriesTab = lazy(() => import('../../InquiriesTab'));
export const ReturnsTab = lazy(() => import('../../ReturnsTab'));
export const AdminSupportTab = lazy(() => import('../../AdminSupportTab'));
export const StaffTab = lazy(() => import('../../StaffTab'));
export const FinanceTab = lazy(() => import('../../FinanceTab'));
export const ReportsTab = lazy(() => import('../../ReportsTab'));
export const TemplatesTab = lazy(() => import('../../TemplatesTab'));
export const SuperAdminTab = lazy(() => import('../../SuperAdminTab'));
export const AuditTab = lazy(() => import('../../AuditTab'));

export const AdminTabLoader: React.FC<{ label: string }> = ({ label }) => (
  <div className="min-h-[400px] flex items-center justify-center p-8 bg-white rounded-3xl border border-slate-200">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</span>
    </div>
  </div>
);
