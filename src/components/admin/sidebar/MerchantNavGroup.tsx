import React from 'react';
import { 
  BarChart3, 
  Truck, 
  ShoppingBag, 
  Database, 
  Users, 
  TrendingUp, 
  Layers, 
  Settings, 
  Activity, 
  Sparkles, 
  FileText,
  CreditCard,
  Palette,
  Paintbrush,
  Image as ImageIcon,
  Globe,
  ShieldCheck,
  LayoutTemplate,
  MessageSquare,
  RotateCcw,
  LifeBuoy
} from 'lucide-react';
import { SidebarProps } from './types';
import { canAccessTab } from '../../../utils/rbac';
import { isTabVisibleInAdminViewMode, isTabEnabledBySubscription } from '../../../utils/adminViewMode';

export const MerchantNavGroup: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  setEditingProduct,
  setConfigSubTab,
  db,
  t,
  triggerCentralUpgrade,
  effectiveViewMode = 'basic'
}) => {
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
  const unreadInquiriesCount = (db.inquiries || []).filter(i => i.status === 'unread').length;
  const pendingReturnsCount = (db.returnRequests || []).filter(r => r.status === 'requested' || r.status === 'under_review').length;

  const canShow = (tabId: string) =>
    canAccessTab(userRole, tabId) &&
    isTabVisibleInAdminViewMode(tabId, effectiveViewMode, userRole) &&
    isTabEnabledBySubscription(tabId, db.config, undefined, userRole);

  const hasStorefrontDesignSection =
    canShow('select_template') ||
    canShow('customize_template') ||
    canShow('cms') ||
    canShow('page_sections') ||
    canShow('cloudinary') ||
    canShow('glossary');

  const hasMarketingAnalyticsSection =
    canShow('promotions') || canShow('reports');

  return (
    <div className="space-y-4">
      {/* SECTION 1: STORE OPERATIONS */}
      <div className="space-y-1">
        <p className="text-[10px] font-black text-emerald-400 uppercase tracking-wider px-3 mb-1">
          {t('section_store_operations') || 'STORE OPERATIONS'}
        </p>
        
        {canShow('overview') && (
          <button 
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'overview' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <span>{t('dashboard_overview') || 'Dashboard Overview'}</span>
          </button>
        )}

        {canShow('orders') && (
          <button 
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer relative ${activeTab === 'orders' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Truck className="w-4 h-4 text-indigo-400" />
            <span>{t('customer_orders') || 'Customer Orders'}</span>
            {pendingOrdersCount > 0 && (
              <span className="ml-auto bg-amber-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-black">
                {pendingOrdersCount}
              </span>
            )}
          </button>
        )}

        {canShow('returns') && (
          <button 
            type="button"
            onClick={() => setActiveTab('returns' as any)}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer relative ${activeTab === 'returns' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <RotateCcw className="w-4 h-4 text-amber-400" />
            <span>{t('returns_rma_management') || 'Returns & RMA'}</span>
            {pendingReturnsCount > 0 && (
              <span className="ml-auto bg-amber-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-black">
                {pendingReturnsCount}
              </span>
            )}
          </button>
        )}

        {canShow('products') && (
          <button 
            type="button"
            onClick={() => { setActiveTab('products'); setEditingProduct(null); }}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'products' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <ShoppingBag className="w-4 h-4 text-rose-400" />
            <span>{t('products_registry') || 'Products Registry'}</span>
          </button>
        )}

        {canShow('inventory') && (
          <button 
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'inventory' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Database className="w-4 h-4 text-amber-400" />
            <span>{t('inventory_stock') || 'Inventory Stock'}</span>
          </button>
        )}

        {canShow('customers') && (
          <button 
            type="button"
            onClick={() => setActiveTab('customers')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'customers' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Users className="w-4 h-4 text-teal-400" />
            <span>{t('customer_directory') || 'Customer Directory'}</span>
          </button>
        )}

        {canShow('inquiries') && (
          <button 
            type="button"
            onClick={() => setActiveTab('inquiries' as any)}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer relative ${activeTab === 'inquiries' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            <span>{t('customer_inquiries') || 'Customer Inquiries'}</span>
            {unreadInquiriesCount > 0 && (
              <span className="ml-auto bg-emerald-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-black">
                {unreadInquiriesCount}
              </span>
            )}
          </button>
        )}

        {canShow('finance') && (
          <button 
            type="button"
            onClick={() => setActiveTab('finance')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'finance' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <CreditCard className="w-4 h-4 text-emerald-400" />
            <span>{t('financial_ledger') || 'Financial Ledger & Banking'}</span>
          </button>
        )}
      </div>

      {/* SECTION 2: STOREFRONT & DESIGN (TEMPLATE MANAGEMENT) */}
      {hasStorefrontDesignSection && (
      <div className="space-y-1">
        <p className="text-[10px] font-black text-purple-400 uppercase tracking-wider px-3 mb-1">
          {t('section_storefront_design') || 'STOREFRONT & DESIGN'}
        </p>

        {canShow('select_template') && (
          <button 
            type="button"
            onClick={() => setActiveTab('select_template')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'select_template' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Palette className="w-4 h-4 text-purple-400" />
            <span>{t('select_modify_template') || 'Template Management'}</span>
            <span className="ml-auto text-[9px] bg-purple-950/80 text-purple-300 font-mono px-1.5 py-0.5 rounded border border-purple-800/50">
              10
            </span>
          </button>
        )}

        {canShow('customize_template') && (
          <button 
            type="button"
            onClick={() => setActiveTab('customize_template')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'customize_template' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Paintbrush className="w-4 h-4 text-amber-400" />
            <span>{t('customize_template_theme') || 'Theme & Style Customizer'}</span>
          </button>
        )}

        {canShow('cms') && (
          <button 
            type="button"
            onClick={() => setActiveTab('cms')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'cms' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Layers className="w-4 h-4 text-pink-400" />
            <span>{t('homepage_cms_builder') || 'Homepage CMS Builder'}</span>
          </button>
        )}
        {canShow('page_sections') && (
          <button 
            type="button"
            onClick={() => setActiveTab('page_sections')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'page_sections' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <LayoutTemplate className="w-4 h-4 text-cyan-400" />
            <span>{t('page_sections_management') || 'Page Sections (Enable/Disable)'}</span>
          </button>
        )}

        {canShow('cloudinary') && (
          <button 
            type="button"
            onClick={() => setActiveTab('cloudinary')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'cloudinary' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <ImageIcon className="w-4 h-4 text-indigo-400" />
            <span>{t('media_cloud_library') || 'Media Cloud Library'}</span>
          </button>
        )}

        {canShow('glossary') && (
          <button 
            type="button"
            onClick={() => setActiveTab('glossary')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'glossary' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Globe className="w-4 h-4 text-teal-400" />
            <span>{t('glossary_translations') || 'Glossary & Translations'}</span>
          </button>
        )}
      </div>
      )}

      {/* SECTION 3: MARKETING & ANALYTICS */}
      {hasMarketingAnalyticsSection && (
      <div className="space-y-1">
        <p className="text-[10px] font-black text-amber-400 uppercase tracking-wider px-3 mb-1">
          {t('section_marketing_analytics') || 'MARKETING & ANALYTICS'}
        </p>

        {canShow('promotions') && (
          <button 
            type="button"
            onClick={() => setActiveTab('promotions')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'promotions' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <span>{t('marketing_coupons') || 'Marketing, Promos & Banners'}</span>
            <span className="ml-auto text-[9px] bg-amber-950/80 text-amber-300 font-mono px-1.5 py-0.5 rounded border border-amber-800/50" title="Active promotional banners">
              📢 {(db.announcements || []).filter(b => b.isActive !== false).length}
            </span>
          </button>
        )}

        {canShow('reports') && (
          <button 
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'reports' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <FileText className="w-4 h-4 text-cyan-400" />
            <span>{t('analytics_and_management_reports') || 'Operation & Reports'}</span>
          </button>
        )}
      </div>
      )}

      {/* SECTION 4: ADMINISTRATION & SECURITY */}
      <div className="space-y-1">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-3 mb-1">
          {t('section_administration_system') || 'ADMINISTRATION & SYSTEM'}
        </p>

        {canShow('staff') && (
          <button 
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'staff' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>{t('staff_access') || 'Staff & Role Access'}</span>
          </button>
        )}

        {canShow('configuration') && (
          <button 
            type="button"
            onClick={() => { 
              setActiveTab('configuration'); 
              if (setConfigSubTab) setConfigSubTab('general'); 
            }}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'configuration' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Settings className="w-4 h-4 text-slate-400" />
            <span>{t('system_configuration') || 'System Configuration'}</span>
          </button>
        )}

        {canShow('audit') && (
          <button 
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'audit' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Activity className="w-4 h-4 text-rose-500" />
            <span>{t('system_audit_trail') || 'System Audit Trail'}</span>
          </button>
        )}

        {canShow('platform_support') && (
          <button 
            type="button"
            onClick={() => setActiveTab('platform_support' as any)}
            className={`w-full text-left flex items-center gap-3 px-3.5 py-2 text-xs font-bold rounded-lg transition-all border-0 cursor-pointer ${activeTab === 'platform_support' ? 'bg-slate-800 text-white border-l-4 border-emerald-500 font-extrabold shadow-sm' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <LifeBuoy className="w-4 h-4 text-indigo-400" />
            <span>{t('platform_support') || 'Platform Support Desk'}</span>
          </button>
        )}

        {canShow('configuration') && (
          <div className="pt-3 px-1">
            <button 
              type="button"
              onClick={triggerCentralUpgrade}
              className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 text-[10px] font-black py-2 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer uppercase border-0 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-950" />
              {t('upgrade_to_enterprise') || 'Upgrade to Enterprise'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
