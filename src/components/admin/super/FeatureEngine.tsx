import React, { useState, useEffect } from 'react';
import { StoreDatabase } from '../../../types';
import { LicenseManager } from './featureEngine/LicenseManager';
import { ModuleFlagsRegistry } from './featureEngine/ModuleFlagsRegistry';
import { ResourceLimitsPanel } from './featureEngine/ResourceLimitsPanel';
import { getPortalAuthHeaders } from '../../../utils/superAdminAuthHeaders';

interface FeatureEngineProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
  setCentralLimits: (limits: any) => void;
}

export default function FeatureEngine({ db, onSaveDb, triggerStatus, setCentralLimits }: FeatureEngineProps) {
  // Subscription / License state
  const [subscriptionTier, setSubscriptionTier] = useState<string>(db.config.tier || 'DEMO_LOCKED');
  const [licenseKeyInput, setLicenseKeyInput] = useState(db.config.licenseKey || '');
  const [limitsActive, setLimitsActive] = useState<boolean>(db.config.limitsActive ?? true);

  // Features activation
  const [enableAiDescriptions, setEnableAiDescriptions] = useState(db.config.enableAiDescriptions ?? true);
  const [enableAutoTranslation, setEnableAutoTranslation] = useState(db.config.enableAutoTranslation ?? true);
  const [enableRiskProfiling, setEnableRiskProfiling] = useState(db.config.enableRiskProfiling ?? true);
  const [enableWhatsappSlip, setEnableWhatsappSlip] = useState(db.config.enableWhatsappSlip ?? true);
  const [enableBulkCourier, setEnableBulkCourier] = useState(db.config.enableBulkCourier ?? true);
  const [enableAuditCsv, setEnableAuditCsv] = useState(db.config.enableAuditCsv ?? true);

  // Feature limit inputs
  const [featureLimitsProducts, setFeatureLimitsProducts] = useState(db.config.featureLimits?.products || 15);
  const [featureLimitsCategories, setFeatureLimitsCategories] = useState(db.config.featureLimits?.categories || 4);
  const [featureLimitsBankAccounts, setFeatureLimitsBankAccounts] = useState(db.config.featureLimits?.bankAccounts || 1);
  const [featureLimitsPickupLocations, setFeatureLimitsPickupLocations] = useState(db.config.featureLimits?.pickupLocations || 1);
  const [featureLimitsDeliveryDistricts, setFeatureLimitsDeliveryDistricts] = useState(db.config.featureLimits?.deliveryDistricts || 5);
  const [featureLimitsCouriers, setFeatureLimitsCouriers] = useState(db.config.featureLimits?.couriers || 1);
  const [featureLimitsAdminUsers, setFeatureLimitsAdminUsers] = useState(db.config.featureLimits?.adminUsers || 1);
  const [featureLimitsVariants, setFeatureLimitsVariants] = useState(db.config.featureLimits?.variantsPerProduct || 2);
  const [featureLimitsBanners, setFeatureLimitsBanners] = useState(db.config.featureLimits?.banners || 1);

  // Storefront restriction options
  const [maintenanceMode, setMaintenanceMode] = useState(db.config.maintenanceMode ?? false);
  const [maintenanceMessage, setMaintenanceMessage] = useState(db.config.maintenanceMessage || 'This storefront is undergoing scheduled server catalog synchronisation. Please visit us back shortly.');
  const [maxSingleOrderLimit, setMaxSingleOrderLimit] = useState(db.config.maxSingleOrderLimit || 500000);
  const [restrictToRegisteredDistrictsOnly, setRestrictToRegisteredDistrictsOnly] = useState(db.config.restrictToRegisteredDistrictsOnly ?? true);
  const [enableCod, setEnableCod] = useState(db.config.enableCod ?? true);

  // Controlled Module Registry Feature Flags State
  const [featureFlags, setFeatureFlags] = useState<any[]>(db.config?.featureFlags || []);
  const [isLoadingFlags, setIsLoadingFlags] = useState(false);

  useEffect(() => {
    fetch('/api/admin/features', {
      headers: getPortalAuthHeaders(),
      credentials: 'include'
    })
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.flags)) {
          setFeatureFlags(data.flags);
        }
      })
      .catch(err => console.warn('Feature flags load warning:', err.message));
  }, []);

  const handleToggleFlag = async (featureKey: string, newEnabledState: boolean) => {
    try {
      setIsLoadingFlags(true);
      const res = await fetch(`/api/admin/features/${featureKey}`, {
        method: 'PUT',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ enabled: newEnabledState, updatedBy: 'SuperAdmin' })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        triggerStatus(data.error || 'Action blocked for feature flag toggle', 'error');
        setIsLoadingFlags(false);
        return;
      }

      if (data.allFlags) {
        setFeatureFlags(data.allFlags);
        const updatedDb = {
          ...db,
          config: {
            ...db.config,
            featureFlags: data.allFlags
          }
        };
        onSaveDb(updatedDb);
      }

      triggerStatus(data.message || `Feature '${featureKey}' updated`, 'success');
    } catch (err: any) {
      triggerStatus(`Failed to toggle feature flag: ${err.message}`, 'error');
    } finally {
      setIsLoadingFlags(false);
    }
  };

  const handleResetFlags = async () => {
    try {
      setIsLoadingFlags(true);
      const res = await fetch('/api/admin/features/reset', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        triggerStatus(data.error || 'Failed to reset feature flags.', 'error');
        return;
      }
      if (data.flags) {
        setFeatureFlags(data.flags);
        const updatedDb = {
          ...db,
          config: { ...db.config, featureFlags: data.flags }
        };
        onSaveDb(updatedDb);
        triggerStatus('Module Registry feature flags reset to baseline defaults.', 'success');
      }
    } catch (err: any) {
      triggerStatus(`Reset failed: ${err.message}`, 'error');
    } finally {
      setIsLoadingFlags(false);
    }
  };

  const handleSubscriptionTierChange = (tier: string) => {
    setSubscriptionTier(tier);
    if (tier === 'FREE' || tier === 'T1') {
      setLimitsActive(true);
      setFeatureLimitsProducts(15);
      setFeatureLimitsCategories(4);
      setFeatureLimitsBankAccounts(1);
      setFeatureLimitsPickupLocations(1);
      setFeatureLimitsDeliveryDistricts(5);
      setFeatureLimitsCouriers(1);
      setFeatureLimitsAdminUsers(1);
      setFeatureLimitsVariants(2);
      setFeatureLimitsBanners(1);
      
      setEnableAiDescriptions(false);
      setEnableAutoTranslation(false);
      setEnableRiskProfiling(false);
      setEnableWhatsappSlip(false);
      setEnableBulkCourier(false);
      setEnableAuditCsv(false);
    } else if (tier === 'STANDARD' || tier === 'T2') {
      setLimitsActive(true);
      setFeatureLimitsProducts(250);
      setFeatureLimitsCategories(20);
      setFeatureLimitsBankAccounts(5);
      setFeatureLimitsPickupLocations(3);
      setFeatureLimitsDeliveryDistricts(15);
      setFeatureLimitsCouriers(3);
      setFeatureLimitsAdminUsers(3);
      setFeatureLimitsVariants(5);
      setFeatureLimitsBanners(3);
      
      setEnableAiDescriptions(true);
      setEnableAutoTranslation(true);
      setEnableRiskProfiling(false);
      setEnableWhatsappSlip(true);
      setEnableBulkCourier(true);
      setEnableAuditCsv(false);
    } else if (tier === 'ENTERPRISE_UNLIMITED' || tier === 'T3') {
      setLimitsActive(false);
      setFeatureLimitsProducts(10000);
      setFeatureLimitsCategories(100);
      setFeatureLimitsBankAccounts(10);
      setFeatureLimitsPickupLocations(10);
      setFeatureLimitsDeliveryDistricts(25);
      setFeatureLimitsCouriers(6);
      setFeatureLimitsAdminUsers(10);
      setFeatureLimitsVariants(20);
      setFeatureLimitsBanners(50);

      setEnableAiDescriptions(true);
      setEnableAutoTranslation(true);
      setEnableRiskProfiling(true);
      setEnableWhatsappSlip(true);
      setEnableBulkCourier(true);
      setEnableAuditCsv(true);
    }
  };

  const mapTierToPlanType = (tier: string): string => {
    if (tier === 'ENTERPRISE_UNLIMITED' || tier === 'T3' || tier === 'custom') return 'custom';
    if (tier === 'STANDARD' || tier === 'T2' || tier === 'pro') return 'pro';
    if (tier === 'basic') return 'basic';
    return 'free_trial';
  };

  const handleSaveFeatureEngineSettings = async () => {
    const isEnterpriseKey = licenseKeyInput.trim().toUpperCase().startsWith('CO-ENT-');
    const finalLimitsActive = isEnterpriseKey ? false : limitsActive;
    const finalTier = isEnterpriseKey ? 'ENTERPRISE_UNLIMITED' : subscriptionTier;
    const planType = mapTierToPlanType(finalTier);

    if (isEnterpriseKey) {
      setLimitsActive(false);
      setSubscriptionTier('ENTERPRISE_UNLIMITED');
    }

    const nextFeatureLimits = {
      products: featureLimitsProducts,
      categories: featureLimitsCategories,
      bankAccounts: featureLimitsBankAccounts,
      pickupLocations: featureLimitsPickupLocations,
      deliveryDistricts: featureLimitsDeliveryDistricts,
      couriers: featureLimitsCouriers,
      adminUsers: featureLimitsAdminUsers,
      variantsPerProduct: featureLimitsVariants,
      banners: featureLimitsBanners
    };

    try {
      const res = await fetch('/api/v1/csrlmp/feature-engine', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          tier: finalTier,
          planType,
          limitsActive: finalLimitsActive,
          licenseKey: licenseKeyInput.trim(),
          featureLimits: nextFeatureLimits,
          enableAiDescriptions,
          enableAutoTranslation,
          enableRiskProfiling,
          enableWhatsappSlip,
          enableBulkCourier,
          enableAuditCsv,
          maintenanceMode,
          maintenanceMessage,
          maxSingleOrderLimit,
          restrictToRegisteredDistrictsOnly,
          enableCod
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        triggerStatus(data?.error || 'Failed to save Feature Engine settings on server.', 'error');
        return;
      }

      const resolvedLimits = { ...nextFeatureLimits, ...(data.limits || {}) };
      const updatedDb: StoreDatabase = {
        ...db,
        config: {
          ...db.config,
          ...(data.config || {}),
          limitsActive: data.limitsActive ?? finalLimitsActive,
          tier: (data.tier || finalTier) as any,
          licenseKey: licenseKeyInput.trim(),
          enableAiDescriptions,
          enableAutoTranslation,
          enableRiskProfiling,
          enableWhatsappSlip,
          enableBulkCourier,
          enableAuditCsv,
          featureLimits: resolvedLimits,
          maintenanceMode,
          maintenanceMessage,
          maxSingleOrderLimit,
          restrictToRegisteredDistrictsOnly,
          enableCod
        }
      };
      onSaveDb(updatedDb);
      setCentralLimits(resolvedLimits);

      if (isEnterpriseKey && db.config.tier !== 'ENTERPRISE_UNLIMITED') {
        triggerStatus('License validated! Core engine upgraded to Enterprise Edition.', 'success');
      } else {
        triggerStatus(`Central Feature Engine configurations persisted for plan: ${data.tier || finalTier}!`, 'success');
      }
    } catch (err: any) {
      triggerStatus(err?.message || 'Network error while saving Feature Engine settings.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <LicenseManager
            db={db}
            onSaveDb={onSaveDb}
            triggerStatus={triggerStatus}
            subscriptionTier={subscriptionTier}
            setSubscriptionTier={setSubscriptionTier}
            licenseKeyInput={licenseKeyInput}
            setLicenseKeyInput={setLicenseKeyInput}
            limitsActive={limitsActive}
            setLimitsActive={setLimitsActive}
            handleSubscriptionTierChange={handleSubscriptionTierChange}
            handleSaveFeatureEngineSettings={handleSaveFeatureEngineSettings}
          />

          <ModuleFlagsRegistry
            featureFlags={featureFlags}
            isLoadingFlags={isLoadingFlags}
            handleToggleFlag={handleToggleFlag}
            handleResetFlags={handleResetFlags}
          />
        </div>

        <ResourceLimitsPanel
          limitsActive={limitsActive}
          setLimitsActive={setLimitsActive}
          featureLimitsProducts={featureLimitsProducts}
          setFeatureLimitsProducts={setFeatureLimitsProducts}
          featureLimitsCategories={featureLimitsCategories}
          setFeatureLimitsCategories={setFeatureLimitsCategories}
          featureLimitsBankAccounts={featureLimitsBankAccounts}
          setFeatureLimitsBankAccounts={setFeatureLimitsBankAccounts}
          featureLimitsPickupLocations={featureLimitsPickupLocations}
          setFeatureLimitsPickupLocations={setFeatureLimitsPickupLocations}
          featureLimitsDeliveryDistricts={featureLimitsDeliveryDistricts}
          setFeatureLimitsDeliveryDistricts={setFeatureLimitsDeliveryDistricts}
          featureLimitsCouriers={featureLimitsCouriers}
          setFeatureLimitsCouriers={setFeatureLimitsCouriers}
          featureLimitsAdminUsers={featureLimitsAdminUsers}
          setFeatureLimitsAdminUsers={setFeatureLimitsAdminUsers}
          featureLimitsVariants={featureLimitsVariants}
          setFeatureLimitsVariants={setFeatureLimitsVariants}
          featureLimitsBanners={featureLimitsBanners}
          setFeatureLimitsBanners={setFeatureLimitsBanners}
          maintenanceMode={maintenanceMode}
          setMaintenanceMode={setMaintenanceMode}
          maintenanceMessage={maintenanceMessage}
          setMaintenanceMessage={setMaintenanceMessage}
          maxSingleOrderLimit={maxSingleOrderLimit}
          setMaxSingleOrderLimit={setMaxSingleOrderLimit}
          restrictToRegisteredDistrictsOnly={restrictToRegisteredDistrictsOnly}
          setRestrictToRegisteredDistrictsOnly={setRestrictToRegisteredDistrictsOnly}
          enableCod={enableCod}
          setEnableCod={setEnableCod}
        />
      </div>
    </div>
  );
}
