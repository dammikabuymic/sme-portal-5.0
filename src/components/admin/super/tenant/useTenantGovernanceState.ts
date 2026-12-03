import { useState, useEffect, useMemo } from 'react';
import { TenantContext, TenantFeatures } from '../../../../server/middleware/tenantGuard';
import { StoreDatabase } from '../../../../types';
import {
  CANONICAL_INDUSTRY_TYPES,
  IndustryType,
  getIndustryProfile,
  getMasterGroupForIndustry,
  registerRuntimeIndustryTemplates,
  listRuntimeIndustryTemplates
} from '../../../../data/industryProfiles';
import { applyIndustryGovernance } from './applyIndustryGovernance';
import { MerchantSiteSummary } from './TenantSiteSelector';
import { getPortalAuthHeaders } from '../../../../utils/superAdminAuthHeaders';

interface UseTenantGovernanceStateProps {
  onTriggerStatus?: (msg: string, type: 'success' | 'error' | 'info') => void;
  db?: StoreDatabase;
  onSaveDb?: (newDb: StoreDatabase) => void;
}

export function useTenantGovernanceState({
  onTriggerStatus,
  db,
  onSaveDb
}: UseTenantGovernanceStateProps) {
  const [activeViewTab, setActiveViewTab] = useState<'industry_governance' | 'saas_entitlements'>('industry_governance');
  const [selectedTenantId, setSelectedTenantId] = useState<string>('default-tenant');
  const [activeTenant, setActiveTenant] = useState<TenantContext | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const currentStoreIndustry = (db?.config?.industry as IndustryType) || 'spices_condiments';
  const [selectedIndustryKey, setSelectedIndustryKey] = useState<IndustryType>(currentStoreIndustry);
  const [activeGroupFilter, setActiveGroupFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [shouldSeedSampleData, setShouldSeedSampleData] = useState(true);
  const [shouldAdaptContent, setShouldAdaptContent] = useState(true);
  const [isApplyingIndustry, setIsApplyingIndustry] = useState(false);
  const [runtimeTick, setRuntimeTick] = useState(0);

  useEffect(() => {
    if (Array.isArray(db?.industryTemplates) && db.industryTemplates.length > 0) {
      registerRuntimeIndustryTemplates(db.industryTemplates);
      setRuntimeTick(t => t + 1);
    }
  }, [db?.industryTemplates]);

  useEffect(() => {
    let active = true;
    fetch('/api/industries', { credentials: 'include' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!active || !data) return;
        const list = Array.isArray(data.industries) ? data.industries : [];
        if (list.length > 0) {
          registerRuntimeIndustryTemplates(list);
          setRuntimeTick(t => t + 1);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (db?.config?.industry && db.config.industry !== selectedIndustryKey) {
      setSelectedIndustryKey(db.config.industry as IndustryType);
    }
  }, [db?.config?.industry]);

  const [remoteMerchants, setRemoteMerchants] = useState<MerchantSiteSummary[] | null>(null);

  const merchantSites: MerchantSiteSummary[] = useMemo(() => {
    if (remoteMerchants && remoteMerchants.length > 0) {
      return remoteMerchants;
    }
    return [
      {
        id: 'default-tenant',
        name: (typeof db?.config?.title === 'object' ? db.config.title.en : db?.config?.title) || 'Default Store',
        domain: db?.config?.hostingDomain || '',
        industry: (db?.config?.industry as IndustryType) || 'spices_condiments',
        planType: db?.config?.tier || 'free_trial',
        productsCount: (db?.products || []).length,
        categoriesCount: (db?.categories || []).length,
        status: 'active'
      }
    ];
  }, [remoteMerchants, db?.config?.title, db?.config?.hostingDomain, db?.config?.industry, db?.config?.tier, db?.products?.length, db?.categories?.length]);

  useEffect(() => {
    fetch('/api/v1/industries/merchants', {
      headers: getPortalAuthHeaders(),
      credentials: 'include'
    })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data?.success && Array.isArray(data.merchants)) {
          setRemoteMerchants(data.merchants);
        }
      })
      .catch(() => {});
  }, [db?.products?.length, db?.categories?.length, db?.config?.industry]);

  const fetchTenants = async () => {
    try {
      const res = await fetch('/api/v1/tenant/entitlements', {
        headers: getPortalAuthHeaders({ 'x-tenant-id': selectedTenantId }),
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        if (data.tenant) {
          setActiveTenant(data.tenant);
          return;
        }
      }
      // Fallback for expired-trial tenants where tenantContextMiddleware returns 402
      const wsRes = await fetch(`/api/v1/tenant/workspace-view?tenantId=${encodeURIComponent(selectedTenantId)}`, {
        headers: getPortalAuthHeaders({ 'x-tenant-id': selectedTenantId }),
        credentials: 'include'
      });
      if (wsRes.ok) {
        const wsData = await wsRes.json();
        if (wsData.tenant) {
          setActiveTenant(wsData.tenant);
        }
      }
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    fetchTenants();
  }, [selectedTenantId]);

  const handleFeatureToggle = (key: keyof TenantFeatures) => {
    if (!activeTenant) return;
    setActiveTenant({
      ...activeTenant,
      features: {
        ...activeTenant.features,
        [key]: !activeTenant.features[key]
      }
    });
  };

  const handleCourierToggle = (courierId: string) => {
    if (!activeTenant) return;
    const current = activeTenant.allowedCouriers || [];
    const exists = current.includes(courierId);
    const updated = exists
      ? current.filter(c => c !== courierId)
      : [...current, courierId];

    setActiveTenant({
      ...activeTenant,
      allowedCouriers: updated
    });
  };

  const handleAdd30DaysTrial = () => {
    if (!activeTenant) return;
    const baseMs = Math.max(Date.now(), new Date(activeTenant.trialEndsAt).getTime() || Date.now());
    const newExpiry = new Date(baseMs + 30 * 24 * 60 * 60 * 1000);
    setActiveTenant({
      ...activeTenant,
      trialEndsAt: newExpiry,
      adminViewLocked: false,
      features: {
        ...activeTenant.features,
        adminViewLocked: false
      }
    });
    setMessage('Added +30 days to Free Trial expiry. Click Save Quotas & View Policy to persist.');
  };

  const handleSaveEntitlements = async () => {
    if (!activeTenant) return;
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch('/api/v1/tenant/update', {
        method: 'POST',
        headers: getPortalAuthHeaders({ 'x-tenant-id': selectedTenantId }),
        credentials: 'include',
        body: JSON.stringify({ ...activeTenant, id: selectedTenantId })
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.success !== false) {
        const savedTenant = data?.tenant || activeTenant;
        setActiveTenant(savedTenant);
        if (db && onSaveDb && (selectedTenantId === 'default-tenant' || !db.config?.tenantId || db.config.tenantId === selectedTenantId)) {
          const existingLimits = db.config.featureLimits;
          const nextMode = savedTenant.adminViewMode || savedTenant.features?.adminViewMode || db.config.adminViewMode || 'basic';
          const nextMax = savedTenant.maxAdminViewMode || savedTenant.features?.maxAdminViewMode || db.config.adminWorkspacePolicy?.maxAllowedViewMode || 'complete';
          const nextLocked = savedTenant.adminViewLocked ?? savedTenant.features?.adminViewLocked ?? false;
          const nextCommitment = savedTenant.commitmentExtended ?? savedTenant.features?.commitmentExtended ?? (savedTenant.planType !== 'free_trial');
          onSaveDb({
            ...db,
            config: {
              ...db.config,
              adminViewMode: nextMode,
              adminWorkspacePolicy: {
                ...(db.config.adminWorkspacePolicy || {}),
                packagePlan: savedTenant.planType,
                maxAllowedViewMode: nextMax,
                lockedBySuperAdmin: nextLocked,
                lockedMode: nextLocked ? nextMode : undefined,
                commitmentExtended: nextCommitment,
                trialEndsAt: savedTenant.trialEndsAt ? new Date(savedTenant.trialEndsAt).toISOString() : undefined,
                updatedBy: 'SuperAdmin',
                updatedAt: new Date().toISOString()
              },
              featureLimits: {
                products: savedTenant.maxProducts,
                categories: existingLimits?.categories ?? 50,
                bankAccounts: existingLimits?.bankAccounts ?? 5,
                pickupLocations: existingLimits?.pickupLocations ?? 5,
                deliveryDistricts: existingLimits?.deliveryDistricts ?? 25,
                couriers: savedTenant.maxCouriers,
                adminUsers: existingLimits?.adminUsers ?? 5,
                variantsPerProduct: existingLimits?.variantsPerProduct,
                banners: savedTenant.maxBanners
              }
            }
          });
        }
        setMessage('Tenant entitlement settings saved successfully!');
        if (onTriggerStatus) onTriggerStatus('Tenant configuration updated', 'success');
      } else {
        const errMsg = data?.error || data?.message || `Failed to save tenant entitlements (${res.status})`;
        setMessage(errMsg);
        if (onTriggerStatus) onTriggerStatus(errMsg, 'error');
      }
    } catch (err: any) {
      const errMsg = err?.message || 'Network error saving tenant entitlements.';
      setMessage(errMsg);
      if (onTriggerStatus) onTriggerStatus(errMsg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredIndustries = useMemo(() => {
    const keys = new Set<string>(CANONICAL_INDUSTRY_TYPES);
    for (const tmpl of listRuntimeIndustryTemplates()) {
      const k = String(tmpl.id || tmpl.industry_id || tmpl.industry_key || '').trim();
      if (k) keys.add(k);
    }
    return (Array.from(keys) as IndustryType[]).filter((key) => {
      const profile = getIndustryProfile(key);
      if (!profile) return false;

      if (activeGroupFilter !== 'ALL' && profile.group !== activeGroupFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameEn = (profile.name?.en || '').toLowerCase();
        const descEn = (profile.description?.en || '').toLowerCase();
        const groupEn = (profile.group || '').toLowerCase();
        const keyMatch = key.toLowerCase();
        return (
          nameEn.includes(q) ||
          descEn.includes(q) ||
          groupEn.includes(q) ||
          keyMatch.includes(q)
        );
      }

      return true;
    });
  }, [activeGroupFilter, searchQuery, runtimeTick]);

  const selectedProfile = useMemo(() => getIndustryProfile(selectedIndustryKey), [selectedIndustryKey, runtimeTick]);
  const selectedMasterGroup = useMemo(() => getMasterGroupForIndustry(selectedIndustryKey), [selectedIndustryKey]);

  const handleApplyIndustryFromSuperAdmin = async () => {
    if (!db || !onSaveDb) {
      if (onTriggerStatus) onTriggerStatus('Database reference not available', 'error');
      return;
    }

    setIsApplyingIndustry(true);
    setMessage(null);

    try {
      const updatedDb = await applyIndustryGovernance({
        db,
        selectedIndustryKey,
        selectedTenantId,
        shouldSeedSampleData,
        shouldAdaptContent
      });

      onSaveDb(updatedDb);

      const successMsg = `Merchant Website (${selectedTenantId}) successfully updated to "${selectedProfile.name.en}" [${selectedProfile.group}]! Production seed data & storefront synced.`;
      setMessage(successMsg);
      if (onTriggerStatus) {
        onTriggerStatus(successMsg, 'success');
      }
    } catch (err: any) {
      const errTxt = `Failed to apply industry: ${err.message || err}`;
      setMessage(errTxt);
      if (onTriggerStatus) onTriggerStatus(errTxt, 'error');
    } finally {
      setIsApplyingIndustry(false);
    }
  };

  const daysRemaining = activeTenant ? Math.max(
    0,
    Math.ceil((new Date(activeTenant.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  ) : 30;

  return {
    activeViewTab,
    setActiveViewTab,
    selectedTenantId,
    setSelectedTenantId,
    activeTenant,
    setActiveTenant,
    saving,
    message,
    selectedIndustryKey,
    setSelectedIndustryKey,
    activeGroupFilter,
    setActiveGroupFilter,
    searchQuery,
    setSearchQuery,
    shouldSeedSampleData,
    setShouldSeedSampleData,
    shouldAdaptContent,
    setShouldAdaptContent,
    isApplyingIndustry,
    merchantSites,
    filteredIndustries,
    selectedProfile,
    selectedMasterGroup,
    daysRemaining,
    handleFeatureToggle,
    handleCourierToggle,
    handleAdd30DaysTrial,
    handleSaveEntitlements,
    handleApplyIndustryFromSuperAdmin
  };
}
