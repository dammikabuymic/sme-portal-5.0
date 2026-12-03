import React, { useState, Suspense } from 'react';
import { Lock } from 'lucide-react';
import { StoreDatabase, Customer } from '../../../../types';
import { AdminActiveTab } from '../types';
import { AdminViewMode } from '../../../../types/configSubtypes';
import { getT, getRenderLocal } from '../../adminHelpers';
import { canAccessTab, getDefaultTabForRole } from '../../../../utils/rbac';
import { isTabVisibleInAdminViewMode, isTabEnabledBySubscription, ResolvedAdminWorkspaceState } from '../../../../utils/adminViewMode';
import { AccessDeniedScreen } from '../../common/AccessDeniedScreen';
import {
  OverviewTab,
  ProductsTab,
  OrdersTab,
  CmsTab,
  PromotionsTab,
  ConfigurationTab,
  CloudinaryTab,
  GlossaryTab,
  InventoryTab,
  CustomersTab,
  InquiriesTab,
  ReturnsTab,
  AdminSupportTab,
  StaffTab,
  FinanceTab,
  ReportsTab,
  TemplatesTab,
  SuperAdminTab,
  AuditTab,
  AdminTabLoader
} from './lazyAdminTabs';

interface AdminPortalTabRendererProps {
  activeTab: AdminActiveTab;
  setActiveTab: (tab: AdminActiveTab) => void;
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  superAdminOnly?: boolean;
  superAdminSubTab: string;
  setSuperAdminSubTab: (st: string) => void;
  configSubTab: any;
  setConfigSubTab: (st: any) => void;
  previewLayout?: string | null;
  setPreviewLayout?: (layout: string | null) => void;
  triggerStatus: (msg: string, type: 'success' | 'error') => void;
  isFeatureLimitReached?: (feature: any) => boolean;
  getFeatureLimit?: (feature: any) => number;
  triggerCentralUpgrade?: () => void;
  revertToDemoLimits?: () => void;
  setCentralLimits?: (limits: any) => void;
  onOpenOnboardingMaintenance?: (tenantId?: string) => void;
  globalSearchQuery?: string;
  quickProductIntent?: { key: number; product: any } | null;
  quickCmsIntent?: { key: number; tab: 'header' | 'sections' | 'home' | 'shop' | 'about' | 'contact' | 'footer' | 'images' | 'preloader' } | null;
  quickEditingCustomer?: Partial<Customer> | null;
  setQuickEditingCustomer?: (customer: Partial<Customer> | null) => void;
  quickInventoryIntent?: { key: number; adjustType: string } | null;
  effectiveViewMode?: AdminViewMode;
  workspaceState?: ResolvedAdminWorkspaceState;
  onChangeViewMode?: (mode: AdminViewMode) => void;
  isUpdatingViewMode?: boolean;
}

export function AdminPortalTabRenderer({
  activeTab,
  setActiveTab,
  db,
  onSaveDb,
  activeLanguage,
  superAdminOnly = false,
  superAdminSubTab,
  setSuperAdminSubTab,
  configSubTab,
  setConfigSubTab,
  previewLayout,
  setPreviewLayout,
  triggerStatus,
  isFeatureLimitReached,
  getFeatureLimit,
  triggerCentralUpgrade,
  revertToDemoLimits,
  setCentralLimits,
  onOpenOnboardingMaintenance,
  globalSearchQuery = '',
  quickProductIntent,
  quickCmsIntent,
  quickEditingCustomer,
  setQuickEditingCustomer,
  quickInventoryIntent,
  effectiveViewMode = 'basic',
  workspaceState,
  onChangeViewMode,
  isUpdatingViewMode = false
}: AdminPortalTabRendererProps) {
  const [riskBlacklist, setRiskBlacklist] = useState<{ phones: string[]; emails: string[] }>({
    phones: ['0770000000', '0711111111'],
    emails: ['fakebuyer@gmail.com', 'scammer@ceylon.com']
  });
  const [selectedCustomerRef, setSelectedCustomerRef] = useState<Customer | null>(null);
  const [localEditingCustomer, setLocalEditingCustomer] = useState<Partial<Customer> | null>(null);
  const editingCustomer = quickEditingCustomer !== undefined ? quickEditingCustomer : localEditingCustomer;
  const setEditingCustomer = setQuickEditingCustomer || setLocalEditingCustomer;
  const [cmsExpandOtherLangs, setCmsExpandOtherLangs] = useState(false);

  const t = getT(activeLanguage);
  const renderLocal = getRenderLocal(activeLanguage);

  const getLocalVal = (field: any, lang: string) => {
    if (!field) return '';
    if (typeof field === 'string') return field;
    return field[lang] || field.en || '';
  };

  // Authoritative RBAC Access Enforcement
  const rawUser = typeof window !== 'undefined' ? sessionStorage.getItem('currentUser') : null;
  let userRole = 'MerchantAdmin';
  try {
    if (rawUser) {
      userRole = JSON.parse(rawUser)?.role || userRole;
    } else {
      userRole = (typeof window !== 'undefined' ? sessionStorage.getItem('csrlmpLicensePlan') : null) || userRole;
    }
  } catch {}

  if (superAdminOnly) {
    userRole = 'SuperAdmin';
  }

  const allowed = canAccessTab(userRole, activeTab);
  if (!allowed) {
    return (
      <AccessDeniedScreen
        userRole={userRole}
        tabName={activeTab}
        onNavigateDefault={() => setActiveTab(getDefaultTabForRole(userRole) as any)}
        t={!superAdminOnly ? t : undefined}
      />
    );
  }

  const fallbackUpgrade = triggerCentralUpgrade || (() => {
    setActiveTab('configuration');
    setConfigSubTab('limits');
  });

  const renderOverview = () => (
    <OverviewTab
      db={db}
      onSaveDb={onSaveDb}
      activeLanguage={activeLanguage}
      setActiveTab={setActiveTab}
      triggerStatus={triggerStatus}
      triggerCentralUpgrade={fallbackUpgrade}
      revertToDemoLimits={revertToDemoLimits || (() => {})}
      setConfigSubTab={setConfigSubTab}
      effectiveViewMode={effectiveViewMode}
    />
  );

  if (!superAdminOnly && !isTabVisibleInAdminViewMode(activeTab, effectiveViewMode, userRole)) {
    return renderOverview();
  }

  if (!superAdminOnly && !isTabEnabledBySubscription(activeTab, db.config, undefined, userRole)) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 text-center max-w-xl mx-auto my-8 shadow-xs space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-slate-900">Module Disabled by Subscription Plan</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            The <strong className="capitalize">{activeTab.replace(/_/g, ' ')}</strong> module is not enabled under your active subscription feature flags. Subscription entitlements overwrite all workspace function views.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('configuration');
              setConfigSubTab('limits');
            }}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer border-0"
          >
            View Subscription &amp; Limits
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer border-0"
          >
            Back to Overview
          </button>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
    case 'overview':
      return renderOverview();

    case 'products':
    case 'categories':
      return (
        <ProductsTab
          db={db}
          onSaveDb={onSaveDb}
          activeLanguage={activeLanguage}
          triggerStatus={triggerStatus}
          externalSearchQuery={globalSearchQuery}
          quickProductIntent={quickProductIntent}
          initialSubTab={activeTab === 'categories' ? 'categories' : 'products'}
        />
      );

    case 'orders':
      return (
        <OrdersTab
          db={db}
          onSaveDb={onSaveDb}
          activeLanguage={activeLanguage}
          triggerStatus={triggerStatus}
          riskBlacklist={riskBlacklist}
          setRiskBlacklist={setRiskBlacklist}
          selectedCustomerRef={selectedCustomerRef}
          setSelectedCustomerRef={setSelectedCustomerRef}
          externalSearchQuery={globalSearchQuery}
        />
      );

    case 'cms':
      return (
        <CmsTab
          key="cms"
          db={db}
          onSaveDb={onSaveDb}
          getLocalVal={getLocalVal}
          cmsExpandOtherLangs={cmsExpandOtherLangs}
          setCmsExpandOtherLangs={setCmsExpandOtherLangs}
          triggerStatus={triggerStatus}
          t={t}
          activeLanguage={activeLanguage}
          quickCmsIntent={quickCmsIntent}
        />
      );

    case 'page_sections':
      return (
        <CmsTab
          key="page_sections"
          db={db}
          onSaveDb={onSaveDb}
          getLocalVal={getLocalVal}
          cmsExpandOtherLangs={cmsExpandOtherLangs}
          setCmsExpandOtherLangs={setCmsExpandOtherLangs}
          triggerStatus={triggerStatus}
          t={t}
          activeLanguage={activeLanguage}
          initialTab="sections"
        />
      );

    case 'promotions':
      return <PromotionsTab db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} activeLanguage={activeLanguage} t={t} />;

    case 'configuration':
    case 'settings':
    case 'shipping':
      return (
        <ConfigurationTab
          db={db}
          onSaveDb={onSaveDb}
          configSubTab={configSubTab}
          setConfigSubTab={setConfigSubTab}
          activeLanguage={activeLanguage}
          triggerStatus={triggerStatus}
          t={t}
          renderLocal={renderLocal}
          effectiveViewMode={effectiveViewMode}
          workspaceState={workspaceState}
          onChangeViewMode={onChangeViewMode}
          isUpdatingViewMode={isUpdatingViewMode}
        />
      );

    case 'cloudinary':
      return <CloudinaryTab db={db} onSaveDb={onSaveDb} activeLanguage={activeLanguage} triggerStatus={triggerStatus} t={t} renderLocal={renderLocal} />;

    case 'glossary':
      return <GlossaryTab db={db} onSaveDb={onSaveDb} activeLanguage={activeLanguage} triggerStatus={triggerStatus} t={t} renderLocal={renderLocal} />;

    case 'inventory':
      return (
        <InventoryTab
          db={db}
          onSaveDb={onSaveDb}
          activeLanguage={activeLanguage}
          t={t}
          triggerStatus={triggerStatus}
          renderLocal={renderLocal}
          externalSearchQuery={globalSearchQuery}
          quickAdjustIntent={quickInventoryIntent}
        />
      );

    case 'customers':
      return (
        <CustomersTab
          db={db}
          onSaveDb={onSaveDb}
          activeLanguage={activeLanguage}
          triggerStatus={triggerStatus}
          riskBlacklist={riskBlacklist}
          setRiskBlacklist={setRiskBlacklist}
          editingCustomer={editingCustomer}
          setEditingCustomer={setEditingCustomer}
          t={t}
          externalSearchQuery={globalSearchQuery}
        />
      );

    case 'inquiries':
      return (
        <InquiriesTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          activeLanguage={activeLanguage}
          t={t}
          externalSearchQuery={globalSearchQuery}
        />
      );

    case 'returns':
      return (
        <ReturnsTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          activeLanguage={activeLanguage}
          t={t}
          externalSearchQuery={globalSearchQuery}
        />
      );

    case 'platform_support':
      return <AdminSupportTab db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} activeLanguage={activeLanguage} t={t} />;

    case 'staff':
      return (
        <StaffTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          isFeatureLimitReached={isFeatureLimitReached || (() => false)}
          getFeatureLimit={getFeatureLimit || (() => 99)}
          t={t}
          activeLanguage={activeLanguage}
          renderLocal={renderLocal}
        />
      );

    case 'finance':
      return <FinanceTab db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} renderLocal={renderLocal} t={t} activeLanguage={activeLanguage} />;

    case 'reports':
      return <ReportsTab db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} activeLanguage={activeLanguage} renderLocal={renderLocal} t={t} />;

    case 'select_template':
    case 'customize_template':
      return (
        <TemplatesTab
          db={db}
          onSaveDb={onSaveDb}
          activeLanguage={activeLanguage}
          t={t}
          renderLocal={renderLocal}
          triggerStatus={triggerStatus}
          previewLayout={previewLayout}
          setPreviewLayout={setPreviewLayout}
          activeTab={activeTab === 'customize_template' ? 'customize_template' : 'select_template'}
          setActiveTab={setActiveTab}
        />
      );

    case 'superadmin':
      if (!superAdminOnly) return renderOverview();
      return (
        <SuperAdminTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          superAdminSubTab={superAdminSubTab}
          setSuperAdminSubTab={setSuperAdminSubTab}
          setCentralLimits={setCentralLimits || (() => {})}
          onOpenOnboardingMaintenance={onOpenOnboardingMaintenance}
        />
      );

    case 'audit':
      return <AuditTab db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} t={t} activeLanguage={activeLanguage} renderLocal={renderLocal} />;

    default:
      return renderOverview();
    }
  };

  return (
    <Suspense fallback={<AdminTabLoader label={superAdminOnly ? 'Loading Console Workspace...' : (t('loading_console_workspace') || 'Loading Console Workspace...')} />}>
      {renderContent()}
    </Suspense>
  );
}
