import React from 'react';
import { Settings, Landmark, Truck, MapPin, Map, Shield, Database, Sparkles, AlertCircle } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { ConfigurationTabProps } from './types';
import { useConfigurationTabState } from './useConfigurationTabState';
import { GeneralSubTab } from './components/GeneralSubTab';
import { BanksSubTab } from './components/BanksSubTab';
import { CouriersSubTab } from './components/CouriersSubTab';
import { PickupsSubTab } from './components/PickupsSubTab';
import { DistrictsSubTab } from './components/DistrictsSubTab';
import { LimitsSubTab } from './components/LimitsSubTab';
import { DataIntegritySubTab } from './components/DataIntegritySubTab';
import { VariantsSubTab } from './components/VariantsSubTab';
import ComprehensiveAuditMatrix from '../ComprehensiveAuditMatrix';
import { getT } from '../adminHelpers';
import { isConfigSubTabVisibleInAdminViewMode, isConfigSubTabEnabledBySubscription } from '../../../utils/adminViewMode';

export function ConfigurationTab(props: ConfigurationTabProps) {
  const {
    db,
    onSaveDb,
    triggerStatus,
    activeLanguage = 'en',
    onChangeLanguage,
    onLogout,
    initialSubTab = 'general',
    effectiveViewMode = 'complete',
    workspaceState,
    onChangeViewMode,
    isUpdatingViewMode = false
  } = props;

  const t = props.t || getT(activeLanguage);

  const state = useConfigurationTabState({
    db,
    onSaveDb,
    triggerStatus,
    activeLanguage,
    initialSubTab: props.configSubTab || initialSubTab,
    onSubTabChange: props.setConfigSubTab
  });

  const allSubTabs = [
    { id: 'general', label: t('config_general_localization') || 'General & Localization', icon: Settings },
    { id: 'variants', label: t('config_variant_matrix') || 'Variant Matrix', icon: Sparkles },
    { id: 'banks', label: t('config_bank_accounts') || 'Bank Accounts', icon: Landmark },
    { id: 'couriers', label: t('config_courier_partners') || 'Courier Partners', icon: Truck },
    { id: 'pickups', label: t('config_pickup_locations') || 'Pickup Locations', icon: MapPin },
    { id: 'districts', label: t('config_shipping_districts') || 'Shipping Districts', icon: Map },
    { id: 'limits', label: t('config_limits_licensing') || 'Limits & Licensing', icon: Shield },
    { id: 'data_integrity', label: t('config_data_integrity') || 'Data Integrity Monitor', icon: Database },
    { id: 'audit_matrix', label: t('config_system_audit_matrix') || 'System Audit Matrix', icon: AlertCircle },
  ];

  const subTabs = allSubTabs.filter(
    tab =>
      isConfigSubTabVisibleInAdminViewMode(tab.id, effectiveViewMode) &&
      isConfigSubTabEnabledBySubscription(tab.id, db.config)
  );
  const activeSubTab = subTabs.some(tab => tab.id === state.configSubTab)
    ? state.configSubTab
    : (subTabs[0]?.id || 'general');

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Configuration Header & SubTab Nav */}
      <div className="flex flex-wrap items-center justify-center sm:justify-between gap-3 sm:gap-4 bg-white p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/85 shadow-xs">
        <div className="flex flex-wrap justify-center sm:justify-start gap-1.5">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => state.setConfigSubTab(tab.id as any)}
                className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1.5 sm:gap-2 cursor-pointer border ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-3xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SubTab Views */}
      {activeSubTab === 'general' && (
        <GeneralSubTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          activeLanguage={activeLanguage}
          onChangeLanguage={onChangeLanguage}
          defaultCourier={state.defaultCourier}
          setDefaultCourier={state.setDefaultCourier}
          deliveryTimeframe={state.deliveryTimeframe}
          setDeliveryTimeframe={state.setDeliveryTimeframe}
          onLogout={onLogout}
        />
      )}

      {activeSubTab === 'banks' && (
        <BanksSubTab
          db={db}
          isFeatureLimitReached={state.isFeatureLimitReached}
          getFeatureLimit={state.getFeatureLimit}
          editingBankAccount={state.editingBankAccount}
          setEditingBankAccount={state.setEditingBankAccount}
          handleSaveBankAccount={state.handleSaveBankAccount}
          handleDeleteBankAccount={state.handleDeleteBankAccount}
          renderLocal={state.renderLocal}
        />
      )}

      {activeSubTab === 'couriers' && (
        <CouriersSubTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          isFeatureLimitReached={state.isFeatureLimitReached}
          getFeatureLimit={state.getFeatureLimit}
          editingCourier={state.editingCourier}
          setEditingCourier={state.setEditingCourier}
          handleSaveCourier={state.handleSaveCourier}
          handleDeleteCourier={state.handleDeleteCourier}
          renderLocal={state.renderLocal}
        />
      )}

      {activeSubTab === 'pickups' && (
        <PickupsSubTab
          db={db}
          isFeatureLimitReached={state.isFeatureLimitReached}
          getFeatureLimit={state.getFeatureLimit}
          editingPickupLocation={state.editingPickupLocation as any}
          setEditingPickupLocation={state.setEditingPickupLocation as any}
          handleSavePickupLocation={state.handleSavePickupLocation}
          handleDeletePickupLocation={state.handleDeletePickupLocation}
        />
      )}

      {activeSubTab === 'districts' && (
        <DistrictsSubTab
          db={db}
          triggerStatus={triggerStatus}
          renderLocal={state.renderLocal}
        />
      )}

      {activeSubTab === 'limits' && (
        <LimitsSubTab
          db={db}
          getFeatureLimit={state.getFeatureLimit}
          triggerStatus={triggerStatus}
          workspaceState={workspaceState}
          onChangeViewMode={onChangeViewMode}
          isUpdatingViewMode={isUpdatingViewMode}
        />
      )}

      {activeSubTab === 'data_integrity' && (
        <DataIntegritySubTab
          integrityData={state.integrityData}
          integrityLoading={state.integrityLoading}
          isSweeping={state.isSweeping}
          isSeeding={state.isSeeding}
          fetchIntegrityData={state.fetchIntegrityData}
          handleIntegritySweep={state.handleIntegritySweep}
          handleIntegritySeed={state.handleIntegritySeed}
        />
      )}

      {activeSubTab === 'variants' && (
        <VariantsSubTab
          db={db}
          onSaveDb={onSaveDb}
          triggerStatus={triggerStatus}
          setConfigSubTab={state.setConfigSubTab}
          editingVariantCategory={state.editingVariantCategory}
          setEditingVariantCategory={state.setEditingVariantCategory}
          editVariantOptionsText={state.editVariantOptionsText}
          setEditVariantOptionsText={state.setEditVariantOptionsText}
          showAddVariantModal={state.showAddVariantModal}
          setShowAddVariantModal={state.setShowAddVariantModal}
          newVariantName={state.newVariantName}
          setNewVariantName={state.setNewVariantName}
          newVariantIndustry={state.newVariantIndustry}
          setNewVariantIndustry={state.setNewVariantIndustry}
          newVariantIndustries={state.newVariantIndustries}
          setNewVariantIndustries={state.setNewVariantIndustries}
          newVariantOptionsText={state.newVariantOptionsText}
          setNewVariantOptionsText={state.setNewVariantOptionsText}
          showOtherVariants={state.showOtherVariants}
          setShowOtherVariants={state.setShowOtherVariants}
        />
      )}

      {activeSubTab === 'audit_matrix' && (
        <ComprehensiveAuditMatrix
          db={db}
          triggerStatus={triggerStatus}
          onUpgradeClick={() => state.setConfigSubTab('limits')}
        />
      )}
    </div>
  );
}

export default ConfigurationTab;
