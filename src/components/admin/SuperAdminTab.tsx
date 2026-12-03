import React, { useState, useMemo } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { StoreDatabase } from '../../types';
import { getSuperAdminCategories } from './super/superAdminCategories';
import { SuperAdminHeader } from './super/SuperAdminHeader';
import { SuperAdminNavPills } from './super/SuperAdminNavPills';

// Sub-components
import CentralManagement from './super/CentralManagement';
import CentralImport from './super/CentralImport';
import WebsiteHosting from './super/WebsiteHosting';
import CloudflareTest from './super/CloudflareTest';
import FeatureEngine from './super/FeatureEngine';
import GitDeploy from './super/GitDeploy';
import EnvVariables from './super/EnvVariables';
import BackupAdmins from './super/BackupAdmins';
import Telemetry from './super/Telemetry';
import PrivacyGuard from './super/PrivacyGuard';
import ProviderIntegrations from './super/ProviderIntegrations';
import { TenantManagementModal } from './super/TenantManagementModal';
import AdminProfilesManagement from './super/AdminProfilesManagement';
import DatabaseManagement from './super/DatabaseManagement';
import MerchantOnboardingManager from './super/MerchantOnboardingManager';
import SuperAdminSupportDesk from './super/SuperAdminSupportDesk';
import UpgradeRequestsManager from './super/UpgradeRequestsManager';
import { DirectCommunicationsPanel } from './common/DirectCommunicationsPanel';

interface SuperAdminTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: any) => void;
  setCentralLimits: (limits: any) => void;
  superAdminSubTab?: string;
  setSuperAdminSubTab?: (subTab: string) => void;
  setActiveTab?: (tab: any) => void;
  onOpenOnboardingMaintenance?: (tenantId?: string) => void;
}

export default function SuperAdminTab({ 
  db, 
  onSaveDb, 
  triggerStatus, 
  setCentralLimits,
  superAdminSubTab,
  setSuperAdminSubTab,
  onOpenOnboardingMaintenance,
}: SuperAdminTabProps) {
  const [localSubTab, setLocalSubTab] = useState<string>('central_mgmt');
  
  const activeSubTab = superAdminSubTab || localSubTab;
  const handleSubTabChange = (tabId: string) => {
    if (setSuperAdminSubTab) {
      setSuperAdminSubTab(tabId);
    } else {
      setLocalSubTab(tabId);
    }
  };

  const currentTier = db.config?.tier || 'ENTERPRISE_UNLIMITED';
  const categories = useMemo(() => getSuperAdminCategories(db.staff?.length || 0, currentTier), [db.staff?.length, currentTier]);

  const activeItemInfo = useMemo(() => {
    for (const cat of categories) {
      const item = cat.items.find(i => i.id === activeSubTab);
      if (item) return { category: cat, item };
    }
    return { category: categories[0], item: categories[0].items[0] };
  }, [categories, activeSubTab]);

  return (
    <div className="space-y-6 text-slate-800 font-sans">
      <SuperAdminHeader />

      <SuperAdminNavPills
        categories={categories}
        activeSubTab={activeSubTab}
        handleSubTabChange={handleSubTabChange}
        activeItemLabel={activeItemInfo.item.label}
      />

      <div className="space-y-3.5 sm:space-y-4 text-left">
        <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 font-sans text-center sm:text-left">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-[11px] sm:text-xs text-slate-400 font-bold">
              <span>Super Admin</span>
              <span>/</span>
              <span className="text-indigo-600 font-extrabold break-words">{activeItemInfo.category.title}</span>
              <span>/</span>
              <span className="text-slate-800 font-extrabold break-words">{activeItemInfo.item.label}</span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex flex-wrap items-center justify-center sm:justify-start gap-2 break-words">
              {React.createElement(activeItemInfo.item.icon, { className: "w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 shrink-0" })}
              <span>{activeItemInfo.item.label}</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
            {onOpenOnboardingMaintenance && (
              <button
                type="button"
                onClick={() => onOpenOnboardingMaintenance('TNT-DEF-001')}
                className="px-2.5 sm:px-3 py-1 sm:py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition-colors whitespace-normal sm:whitespace-nowrap text-center sm:text-left cursor-pointer"
              >
                Onboarding Maintenance
              </button>
            )}
            <span className="text-[11px] sm:text-xs font-bold text-slate-600 bg-slate-100 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border border-slate-200 flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap text-center sm:text-left">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              Module Active
            </span>
          </div>
        </div>

        <div className="transition-all duration-200">
          {activeSubTab === 'admin_profiles' && <AdminProfilesManagement db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} />}
          {activeSubTab === 'database_mgmt' && <DatabaseManagement db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} />}
          {activeSubTab === 'merchant_onboarding' && (
            <MerchantOnboardingManager
              triggerStatus={triggerStatus}
              onOpenOnboardingMaintenance={onOpenOnboardingMaintenance}
            />
          )}
          {activeSubTab === 'support_desk' && (
            <SuperAdminSupportDesk triggerStatus={triggerStatus} />
          )}
          {activeSubTab === 'direct_communications' && (
            <DirectCommunicationsPanel mode="superadmin" triggerStatus={triggerStatus} />
          )}
          {activeSubTab === 'tenant_entitlements' && (
            <TenantManagementModal
              db={db}
              onSaveDb={onSaveDb}
              onTriggerStatus={triggerStatus}
              onOpenOnboardingMaintenance={onOpenOnboardingMaintenance}
            />
          )}
          {activeSubTab === 'central_mgmt' && (
            <CentralManagement
              db={db}
              onSaveDb={onSaveDb}
              triggerStatus={triggerStatus}
              setCentralLimits={setCentralLimits}
              onOpenOnboardingMaintenance={onOpenOnboardingMaintenance}
            />
          )}
          {activeSubTab === 'central_import' && <CentralImport db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} />}
          {activeSubTab === 'feature_engine' && <FeatureEngine db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} setCentralLimits={setCentralLimits} />}
          {activeSubTab === 'upgrade_requests' && <UpgradeRequestsManager db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} setCentralLimits={setCentralLimits} />}
          {activeSubTab === 'provider_adapters' && <ProviderIntegrations db={db} triggerStatus={triggerStatus} />}
          {activeSubTab === 'staff_allocation' && <BackupAdmins db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} />}
          {activeSubTab === 'telemetry' && <Telemetry db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} />}
          {activeSubTab === 'privacy_guard' && <PrivacyGuard db={db} triggerStatus={triggerStatus} />}
          {activeSubTab === 'hosting_domains' && <WebsiteHosting db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} />}
          {activeSubTab === 'cloudflare_edge' && <CloudflareTest db={db} onSaveDb={onSaveDb} triggerStatus={triggerStatus} hostingDomain={db.config.hostingDomain || ''} />}
          {activeSubTab === 'git_deploy' && <GitDeploy triggerStatus={triggerStatus} />}
          {activeSubTab === 'env_config' && <EnvVariables triggerStatus={triggerStatus} />}
        </div>
      </div>
    </div>
  );
}
