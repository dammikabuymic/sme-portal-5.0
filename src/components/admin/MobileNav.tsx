import React from 'react';
import { 
  BarChart3, Truck, ShoppingBag, Settings, Layers, X, 
  Image as ImageIcon, Upload,
  LayoutTemplate, Globe, TrendingUp, Users, Activity,
  Radio, Sliders, CreditCard, Lock, Server, Cloud, Key,
  Palette, Paintbrush, Database, FileText, Link2, MessageSquare, RotateCcw, LifeBuoy,
  Mail, ShieldCheck, ArrowUpRight, LogOut
} from 'lucide-react';
import { StoreDatabase } from '../../types';
import { AdminViewMode } from '../../types/configSubtypes';
import { canAccessTab } from '../../utils/rbac';
import { isTabVisibleInAdminViewMode, isTabEnabledBySubscription, ResolvedAdminWorkspaceState } from '../../utils/adminViewMode';
import { AdminViewModeSwitcher } from './common/AdminViewModeSwitcher';

interface MobileNavProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  isMobileMoreOpen: boolean;
  setIsMobileMoreOpen: (isOpen: boolean) => void;
  db: StoreDatabase;
  t: (key: string) => string;
  setEditingProduct: (val: any) => void;
  setProductSubTab?: (val: any) => void;
  setConfigSubTab: (val: any) => void;
  superAdminSubTab?: string;
  setSuperAdminSubTab?: (val: string) => void;
  superAdminOnly?: boolean;
  onLogout?: () => void;
  effectiveViewMode?: AdminViewMode;
  workspaceState?: ResolvedAdminWorkspaceState;
  onChangeViewMode?: (mode: AdminViewMode) => void;
  isUpdatingViewMode?: boolean;
}

export default function MobileNav({
  activeTab,
  setActiveTab,
  isMobileMoreOpen,
  setIsMobileMoreOpen,
  db,
  t,
  setEditingProduct,
  setProductSubTab,
  setConfigSubTab,
  superAdminSubTab,
  setSuperAdminSubTab,
  superAdminOnly = false,
  onLogout,
  effectiveViewMode = 'basic',
  workspaceState,
  onChangeViewMode,
  isUpdatingViewMode = false
}: MobileNavProps) {
  const superAdminModules = [
    { tab: 'superadmin', subTab: 'central_mgmt', icon: Radio, label: 'Central Server Bridge', color: 'text-indigo-600 bg-indigo-50' },
    { tab: 'superadmin', subTab: 'merchant_onboarding', icon: Link2, label: 'Merchant Onboarding & URLs', color: 'text-emerald-600 bg-emerald-50' },
    { tab: 'superadmin', subTab: 'tenant_entitlements', icon: ShieldCheck, label: 'Tenant Websites & Industries', color: 'text-emerald-600 bg-emerald-50' },
    { tab: 'superadmin', subTab: 'support_desk', icon: LifeBuoy, label: 'Admin Support & Inquiries', color: 'text-sky-600 bg-sky-50' },
    { tab: 'superadmin', subTab: 'direct_communications', icon: Mail, label: 'Direct Email & Broadcasts', color: 'text-emerald-600 bg-emerald-50' },
    { tab: 'superadmin', subTab: 'central_import', icon: Upload, label: 'CMS Catalog Importer', color: 'text-sky-600 bg-sky-50' },
    { tab: 'superadmin', subTab: 'feature_engine', icon: Sliders, label: 'Feature Engine & Tiers', color: 'text-amber-600 bg-amber-50' },
    { tab: 'superadmin', subTab: 'upgrade_requests', icon: ArrowUpRight, label: 'Plan Upgrade Requests', color: 'text-amber-600 bg-amber-50' },
    { tab: 'superadmin', subTab: 'provider_adapters', icon: CreditCard, label: 'Provider Adapters', color: 'text-emerald-600 bg-emerald-50' },
    { tab: 'superadmin', subTab: 'database_mgmt', icon: Database, label: 'Database & Migrations', color: 'text-indigo-600 bg-indigo-50' },
    { tab: 'superadmin', subTab: 'admin_profiles', icon: ShieldCheck, label: 'Store Admin Accounts', color: 'text-sky-600 bg-sky-50' },
    { tab: 'superadmin', subTab: 'staff_allocation', icon: Users, label: 'Staff Allocations', color: 'text-indigo-600 bg-indigo-50' },
    { tab: 'superadmin', subTab: 'telemetry', icon: Activity, label: 'Security & Telemetry', color: 'text-rose-600 bg-rose-50' },
    { tab: 'superadmin', subTab: 'privacy_guard', icon: Lock, label: 'Merchant Privacy Guard', color: 'text-emerald-600 bg-emerald-50' },
    { tab: 'superadmin', subTab: 'hosting_domains', icon: Globe, label: 'Custom Domains', color: 'text-purple-600 bg-purple-50' },
    { tab: 'superadmin', subTab: 'cloudflare_edge', icon: Server, label: 'Cloudflare Edge Check', color: 'text-amber-600 bg-amber-50' },
    { tab: 'superadmin', subTab: 'git_deploy', icon: Cloud, label: 'Git Deploy Pipeline', color: 'text-sky-600 bg-sky-50' },
    { tab: 'superadmin', subTab: 'env_config', icon: Key, label: 'Runtime Env Config', color: 'text-emerald-600 bg-emerald-50' },
  ];

  const storeModules = [
    { tab: 'overview', icon: BarChart3, label: t('dashboard_overview') || 'Overview', color: 'text-emerald-600 bg-emerald-50' },
    { tab: 'orders', icon: Truck, label: t('customer_orders') || 'Orders', color: 'text-indigo-600 bg-indigo-50' },
    { tab: 'returns', icon: RotateCcw, label: t('returns_rma_management') || 'Returns & RMA', color: 'text-amber-600 bg-amber-50' },
    { tab: 'products', icon: ShoppingBag, label: t('products_registry') || 'Products', color: 'text-sky-600 bg-sky-50', extraAction: () => { setEditingProduct(null); setProductSubTab?.('products'); } },
    { tab: 'inventory', icon: Database, label: t('inventory_stock') || 'Inventory', color: 'text-amber-600 bg-amber-50' },
    { tab: 'customers', icon: Users, label: t('customer_directory') || 'Customers', color: 'text-teal-600 bg-teal-50' },
    { tab: 'inquiries', icon: MessageSquare, label: t('customer_inquiries') || 'Customer Inquiries', color: 'text-emerald-600 bg-emerald-50' },
    { tab: 'finance', icon: CreditCard, label: t('financial_ledger') || 'Financial Ledger', color: 'text-emerald-600 bg-emerald-50' },
    { tab: 'select_template', icon: Palette, label: t('select_modify_template') || 'Template Management', color: 'text-purple-600 bg-purple-50' },
    { tab: 'customize_template', icon: Paintbrush, label: t('customize_template_theme') || 'Theme & Style Customizer', color: 'text-amber-500 bg-amber-50' },
    { tab: 'cms', icon: Layers, label: t('homepage_cms_builder') || 'CMS Builder', color: 'text-pink-600 bg-pink-50' },
    { tab: 'page_sections', icon: LayoutTemplate, label: t('page_sections_management') || 'Page Sections', color: 'text-cyan-600 bg-cyan-50' },
    { tab: 'cloudinary', icon: ImageIcon, label: t('media_cloud_library') || 'Media Cloud Library', color: 'text-indigo-600 bg-indigo-50' },
    { tab: 'glossary', icon: Globe, label: t('glossary_translations') || 'Glossary & Terms', color: 'text-teal-600 bg-teal-50' },
    { tab: 'promotions', icon: TrendingUp, label: t('marketing_coupons') || 'Promotions', color: 'text-amber-600 bg-amber-50' },
    { tab: 'reports', icon: FileText, label: t('analytics_and_management_reports') || 'Operation Reports', color: 'text-cyan-600 bg-cyan-50' },
    { tab: 'staff', icon: Users, label: t('staff_access') || 'Staff & Role Access', color: 'text-blue-600 bg-blue-50' },
    { tab: 'configuration', icon: Settings, label: t('system_configuration') || 'Configuration', color: 'text-slate-600 bg-slate-100', extraAction: () => setConfigSubTab('general') },
    { tab: 'audit', icon: Activity, label: t('system_audit_trail') || 'Audit Trail', color: 'text-rose-600 bg-rose-50' },
    { tab: 'platform_support', icon: LifeBuoy, label: t('platform_support') || 'Platform Support', color: 'text-indigo-600 bg-indigo-50' },
  ];

  const rawUser = typeof window !== 'undefined' ? sessionStorage.getItem('currentUser') : null;
  let userRole = 'MerchantAdmin';
  try {
    if (rawUser) {
      userRole = JSON.parse(rawUser)?.role || userRole;
    } else {
      userRole = (typeof window !== 'undefined' ? sessionStorage.getItem('csrlmpLicensePlan') : null) || userRole;
    }
  } catch {}

  const ordersList = Array.isArray(db.orders) ? db.orders : [];
  const pendingOrdersCount = ordersList.filter(o => o.status === 'pending').length;

  const currentModulesList = superAdminOnly
    ? superAdminModules
    : storeModules.filter(m =>
        canAccessTab(userRole, m.tab) &&
        isTabVisibleInAdminViewMode(m.tab, effectiveViewMode, userRole) &&
        isTabEnabledBySubscription(m.tab, db.config, undefined, userRole)
      );

  return (
    <>
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200/80 z-50 px-2 py-2 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] safe-bottom">
        <div className="grid grid-cols-5 gap-1">
          {superAdminOnly ? (
            <>
              <button
                type="button"
                onClick={() => { if (setSuperAdminSubTab) setSuperAdminSubTab('central_mgmt'); setActiveTab('superadmin'); setIsMobileMoreOpen(false); }}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer border-0 bg-transparent ${activeTab === 'superadmin' && superAdminSubTab === 'central_mgmt' ? 'text-indigo-700 bg-indigo-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <Radio className="w-5 h-5 shrink-0 text-indigo-600" />
                <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">Central Bridge</span>
              </button>
              <button
                type="button"
                onClick={() => { if (setSuperAdminSubTab) setSuperAdminSubTab('feature_engine'); setActiveTab('superadmin'); setIsMobileMoreOpen(false); }}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer border-0 bg-transparent ${activeTab === 'superadmin' && superAdminSubTab === 'feature_engine' ? 'text-indigo-700 bg-indigo-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <Sliders className="w-5 h-5 shrink-0 text-amber-500" />
                <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">Feature Tiers</span>
              </button>
              <button
                type="button"
                onClick={() => { if (setSuperAdminSubTab) setSuperAdminSubTab('provider_adapters'); setActiveTab('superadmin'); setIsMobileMoreOpen(false); }}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer border-0 bg-transparent ${activeTab === 'superadmin' && superAdminSubTab === 'provider_adapters' ? 'text-indigo-700 bg-indigo-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <CreditCard className="w-5 h-5 shrink-0 text-emerald-600" />
                <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">Adapters</span>
              </button>
              <button
                type="button"
                onClick={() => { if (setSuperAdminSubTab) setSuperAdminSubTab('telemetry'); setActiveTab('superadmin'); setIsMobileMoreOpen(false); }}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer border-0 bg-transparent ${activeTab === 'superadmin' && superAdminSubTab === 'telemetry' ? 'text-indigo-700 bg-indigo-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <Activity className="w-5 h-5 shrink-0 text-rose-500" />
                <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">Telemetry</span>
              </button>
              <button
                type="button"
                onClick={() => setIsMobileMoreOpen(!isMobileMoreOpen)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer relative border-0 bg-transparent ${isMobileMoreOpen ? 'text-indigo-700 bg-indigo-100/80 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <Layers className="w-5 h-5 shrink-0" />
                <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">More</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                aria-label={t('overview_short') || 'Overview'}
                aria-current={activeTab === 'overview' ? 'page' : undefined}
                onClick={() => { setActiveTab('overview'); setIsMobileMoreOpen(false); }}
                className={`min-h-[48px] flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer border-0 bg-transparent focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${activeTab === 'overview' ? 'text-emerald-700 bg-emerald-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <BarChart3 className="w-5 h-5 shrink-0" />
                <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">{t('overview_short') || 'Overview'}</span>
              </button>
              <button
                type="button"
                aria-label={`${t('orders_short') || 'Orders'}${pendingOrdersCount > 0 ? `, ${pendingOrdersCount} pending` : ''}`}
                aria-current={activeTab === 'orders' ? 'page' : undefined}
                onClick={() => { setActiveTab('orders'); setIsMobileMoreOpen(false); }}
                className={`min-h-[48px] flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer relative border-0 bg-transparent focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${activeTab === 'orders' ? 'text-emerald-700 bg-emerald-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <Truck className="w-5 h-5 shrink-0" />
                {pendingOrdersCount > 0 && (
                  <span className="absolute top-1 right-2.5 bg-rose-500 text-white text-[8px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-black leading-none">
                    {pendingOrdersCount}
                  </span>
                )}
                <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">{t('orders_short') || 'Orders'}</span>
              </button>
              <button
                type="button"
                aria-label={t('products_short') || 'Products'}
                aria-current={activeTab === 'products' ? 'page' : undefined}
                onClick={() => { setActiveTab('products'); setEditingProduct(null); setProductSubTab?.('products'); setIsMobileMoreOpen(false); }}
                className={`min-h-[48px] flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer border-0 bg-transparent focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${activeTab === 'products' ? 'text-emerald-700 bg-emerald-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <ShoppingBag className="w-5 h-5 shrink-0" />
                <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">{t('products_short') || 'Products'}</span>
              </button>
              {canAccessTab(userRole, 'configuration') ? (
                <button
                  type="button"
                  aria-label={t('settings_short') || 'Settings'}
                  aria-current={activeTab === 'configuration' ? 'page' : undefined}
                  onClick={() => { setActiveTab('configuration'); setConfigSubTab('general'); setIsMobileMoreOpen(false); }}
                  className={`min-h-[48px] flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer border-0 bg-transparent focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${activeTab === 'configuration' ? 'text-emerald-700 bg-emerald-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  <Settings className="w-5 h-5 shrink-0" />
                  <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">{t('settings_short') || 'Settings'}</span>
                </button>
              ) : canAccessTab(userRole, 'finance') ? (
                <button
                  type="button"
                  aria-label={t('financial_ledger') || 'Finance'}
                  aria-current={activeTab === 'finance' ? 'page' : undefined}
                  onClick={() => { setActiveTab('finance'); setIsMobileMoreOpen(false); }}
                  className={`min-h-[48px] flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer border-0 bg-transparent focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${activeTab === 'finance' ? 'text-emerald-700 bg-emerald-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  <CreditCard className="w-5 h-5 shrink-0" />
                  <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">Finance</span>
                </button>
              ) : canAccessTab(userRole, 'inquiries') ? (
                <button
                  type="button"
                  aria-label={t('customer_inquiries') || 'Inquiries'}
                  aria-current={activeTab === 'inquiries' ? 'page' : undefined}
                  onClick={() => { setActiveTab('inquiries'); setIsMobileMoreOpen(false); }}
                  className={`min-h-[48px] flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer border-0 bg-transparent focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${activeTab === 'inquiries' ? 'text-emerald-700 bg-emerald-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  <MessageSquare className="w-5 h-5 shrink-0" />
                  <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">Inquiries</span>
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={t('inventory_stock') || 'Inventory'}
                  aria-current={activeTab === 'inventory' ? 'page' : undefined}
                  onClick={() => { setActiveTab('inventory'); setIsMobileMoreOpen(false); }}
                  className={`min-h-[48px] flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer border-0 bg-transparent focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${activeTab === 'inventory' ? 'text-emerald-700 bg-emerald-50/60 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  <Database className="w-5 h-5 shrink-0" />
                  <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">Inventory</span>
                </button>
              )}
              <button
                type="button"
                aria-label={t('more_short') || 'More modules'}
                aria-expanded={isMobileMoreOpen}
                onClick={() => setIsMobileMoreOpen(!isMobileMoreOpen)}
                className={`min-h-[48px] flex flex-col items-center justify-center py-1.5 rounded-xl transition-all cursor-pointer relative border-0 bg-transparent focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-hidden ${isMobileMoreOpen ? 'text-emerald-700 bg-emerald-100/80 font-bold' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <Layers className="w-5 h-5 shrink-0" />
                <span className="text-[9px] font-bold mt-1 whitespace-normal break-words leading-tight text-center max-w-full px-0.5">{t('more_short') || 'More'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile More Actions Bottom Sheet / Modal Overlay */}
      {isMobileMoreOpen && (
        <div className="lg:hidden fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex flex-col justify-end transition-all duration-300">
          <div className="absolute inset-0" onClick={() => setIsMobileMoreOpen(false)} />
          <div className="bg-white rounded-t-3xl max-h-[85vh] overflow-y-auto relative z-10 p-5 shadow-2xl border-t border-slate-100 flex flex-col pb-24">
            {/* Grab Bar Indicator */}
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-4 shrink-0" />
            
            <div className="flex items-center justify-between mb-4 shrink-0">
              <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase">
                {superAdminOnly ? 'Platform Service Consoles' : (t('administrative_modules') || 'Store Administrative Modules')}
              </h3>
              <button 
                type="button"
                onClick={() => setIsMobileMoreOpen(false)}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition cursor-pointer border-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!superAdminOnly && workspaceState && onChangeViewMode && (
              <div className="mb-4 p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <span className="text-[11px] font-semibold text-slate-700">Workspace View</span>
                <AdminViewModeSwitcher
                  workspaceState={workspaceState}
                  onSelectMode={onChangeViewMode}
                  isUpdating={isUpdatingViewMode}
                  compact
                />
              </div>
            )}

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3 pb-8 text-left">
              {currentModulesList.map((item: any, idx) => {
                const IconComp = item.icon;
                const isActive = activeTab === item.tab && (!item.subTab || superAdminSubTab === item.subTab);
                return (
                  <button
                    key={`${item.tab}-${item.subTab || idx}`}
                    type="button"
                    onClick={() => {
                      if (item.subTab && setSuperAdminSubTab) {
                        setSuperAdminSubTab(item.subTab);
                      }
                      setActiveTab(item.tab as any);
                      if (item.extraAction) item.extraAction();
                      setIsMobileMoreOpen(false);
                    }}
                    className={`min-w-0 p-3.5 sm:p-4 rounded-2xl border transition-all flex flex-col items-start gap-2.5 text-left cursor-pointer bg-transparent ${isActive ? 'bg-indigo-50/70 border-indigo-300 font-bold' : 'bg-slate-50/70 border-slate-100/50 hover:bg-slate-100/80'}`}
                  >
                    <div className={`p-2 rounded-xl ${item.color}`}>
                      <IconComp className="w-5 h-5 shrink-0" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 leading-tight break-words whitespace-normal max-w-full">{item.label}</span>
                  </button>
                );
              })}
            </div>
            
            {/* Quick stats & action inside the slide menu */}
            {!superAdminOnly && (
              <div className="bg-emerald-950 text-white rounded-2xl p-4 mt-2 shrink-0 text-left">
                <p className="text-[10px] text-emerald-300 font-bold uppercase tracking-widest">{t('storage_overview') || 'Storage Overview'}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-emerald-100">{t('cloud_assets_label') || 'Cloud Assets'}</span>
                  <span className="text-xs font-bold">{(db.config.uploadedImages || []).length} / 20</span>
                </div>
                <div className="h-1 w-full bg-emerald-900 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-emerald-400" style={{ width: `${Math.min(100, ((db.config.uploadedImages || []).length / 20) * 100)}%` }} />
                </div>
              </div>
            )}

            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileMoreOpen(false);
                  onLogout();
                }}
                className="w-full mt-4 py-3 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition shrink-0"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{t('sign_out') || 'Log Out'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
