import React from 'react';
import {
  Building2,
  ShieldCheck,
  Layers,
  CheckCircle2
} from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { TenantSiteSelector } from './tenant/TenantSiteSelector';
import { TenantIndustryGovernanceTab } from './tenant/TenantIndustryGovernanceTab';
import { TenantEntitlementsTab } from './tenant/TenantEntitlementsTab';
import { useTenantGovernanceState } from './tenant/useTenantGovernanceState';

interface TenantManagementModalProps {
  onTriggerStatus?: (msg: string, type: 'success' | 'error' | 'info') => void;
  db?: StoreDatabase;
  onSaveDb?: (newDb: StoreDatabase) => void;
  onOpenOnboardingMaintenance?: (tenantId?: string) => void;
}

export const TenantManagementModal: React.FC<TenantManagementModalProps> = ({
  onTriggerStatus,
  db,
  onSaveDb,
  onOpenOnboardingMaintenance
}) => {
  const gov = useTenantGovernanceState({ onTriggerStatus, db, onSaveDb });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xl border border-indigo-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-400" />
            <h2 className="text-xl font-bold tracking-tight">Super Admin Merchant Websites & Industry Control</h2>
          </div>
          <p className="text-xs text-indigo-200 max-w-2xl leading-relaxed">
            Central governance across merchant portals: configure 31 SME industry profiles across 8 master groups, trigger production seed data generation, and control multi-tenant entitlements.
          </p>
        </div>

        {/* Tab Switcher Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-white/10 p-1.5 rounded-xl border border-white/10 w-full md:w-auto">
          <button
            type="button"
            onClick={() => gov.setActiveViewTab('industry_governance')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              gov.activeViewTab === 'industry_governance'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-indigo-200 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>31 Industry Profiles & Seed</span>
          </button>
          <button
            type="button"
            onClick={() => gov.setActiveViewTab('saas_entitlements')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              gov.activeViewTab === 'saas_entitlements'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-indigo-200 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Tenant Quotas & Limits</span>
          </button>
        </div>
      </div>

      {gov.message && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{gov.message}</span>
        </div>
      )}

      {/* Multi-Tenant Merchant Website Directory Bar */}
      <TenantSiteSelector
        merchantSites={gov.merchantSites}
        selectedTenantId={gov.selectedTenantId}
        onSelectTenant={gov.setSelectedTenantId}
      />

      {onOpenOnboardingMaintenance && (
        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            Reopen the 5-step vendor onboarding & configuration wizard in SuperAdmin maintenance mode for <strong className="font-mono text-slate-900">{gov.selectedTenantId}</strong> without resetting onboarding status.
          </div>
          <button
            type="button"
            onClick={() => onOpenOnboardingMaintenance(gov.selectedTenantId)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold whitespace-normal sm:whitespace-nowrap text-center cursor-pointer"
          >
            Reopen Onboarding Wizard
          </button>
        </div>
      )}

      {/* VIEW TAB 1: INDUSTRY GOVERNANCE & SEED DATA */}
      {gov.activeViewTab === 'industry_governance' && (
        <TenantIndustryGovernanceTab
          selectedProfile={gov.selectedProfile}
          selectedMasterGroup={gov.selectedMasterGroup}
          selectedIndustryKey={gov.selectedIndustryKey}
          setSelectedIndustryKey={gov.setSelectedIndustryKey}
          activeGroupFilter={gov.activeGroupFilter}
          setActiveGroupFilter={gov.setActiveGroupFilter}
          searchQuery={gov.searchQuery}
          setSearchQuery={gov.setSearchQuery}
          filteredIndustries={gov.filteredIndustries}
          shouldSeedSampleData={gov.shouldSeedSampleData}
          setShouldSeedSampleData={gov.setShouldSeedSampleData}
          shouldAdaptContent={gov.shouldAdaptContent}
          setShouldAdaptContent={gov.setShouldAdaptContent}
          isApplyingIndustry={gov.isApplyingIndustry}
          selectedTenantId={gov.selectedTenantId}
          onApplyIndustry={gov.handleApplyIndustryFromSuperAdmin}
        />
      )}

      {/* VIEW TAB 2: SAAS ENTITLEMENTS, QUOTAS & FEATURE FLAGS */}
      {gov.activeViewTab === 'saas_entitlements' && (
        <TenantEntitlementsTab
          activeTenant={gov.activeTenant}
          setActiveTenant={gov.setActiveTenant}
          daysRemaining={gov.daysRemaining}
          saving={gov.saving}
          onAdd30DaysTrial={gov.handleAdd30DaysTrial}
          onSaveEntitlements={gov.handleSaveEntitlements}
          onFeatureToggle={gov.handleFeatureToggle}
          onCourierToggle={gov.handleCourierToggle}
        />
      )}
    </div>
  );
};
