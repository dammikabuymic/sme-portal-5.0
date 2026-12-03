import { useState, useEffect, useMemo, useCallback } from 'react';
import { AdminPortalProps, AdminActiveTab } from './types';
import { AdminViewMode } from '../../../types/configSubtypes';
import {
  resolveAdminWorkspaceState,
  ResolvedAdminWorkspaceState,
  isTabVisibleInAdminViewMode,
  isTabEnabledBySubscription,
  isConfigSubTabVisibleInAdminViewMode,
  isConfigSubTabEnabledBySubscription
} from '../../../utils/adminViewMode';
import { getDefaultTabForRole } from '../../../utils/rbac';

export function useAdminPortalState({ db, onSaveDb, superAdminOnly = false }: AdminPortalProps) {
  const [activeTab, setActiveTab] = useState<AdminActiveTab>(superAdminOnly ? 'superadmin' : 'overview');
  const [superAdminSubTab, setSuperAdminSubTab] = useState<string>('central_mgmt');
  const [configSubTab, setConfigSubTab] = useState<'banks' | 'couriers' | 'pickups' | 'districts' | 'general' | 'limits' | 'data_integrity' | 'variants' | 'audit_matrix'>('general');
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);

  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [onboardingStatus, setOnboardingStatus] = useState<string>('COMPLETED');
  const [isOnboardingLoading, setIsOnboardingLoading] = useState<boolean>(!superAdminOnly);
  const [serverWorkspaceState, setServerWorkspaceState] = useState<ResolvedAdminWorkspaceState | null>(null);
  const [isUpdatingViewMode, setIsUpdatingViewMode] = useState<boolean>(false);

  const getCurrentRole = (): string => {
    if (superAdminOnly) return 'SuperAdmin';
    try {
      const raw = typeof window !== 'undefined' ? sessionStorage.getItem('currentUser') : null;
      if (raw) return JSON.parse(raw)?.role || 'MerchantAdmin';
    } catch {}
    return 'MerchantAdmin';
  };

  useEffect(() => {
    if (superAdminOnly) {
      setIsOnboardingLoading(false);
      return;
    }
    let currentRole = '';
    try {
      currentRole = JSON.parse(sessionStorage.getItem('currentUser') || '{}')?.role || '';
    } catch {}
    const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || sessionStorage.getItem('token') || '';
    if (currentRole === 'Customer' || currentRole === 'SuperAdmin' || (!token && (sessionStorage.getItem('customerToken') || sessionStorage.getItem('logged_customer')))) {
      setIsOnboardingLoading(false);
      return;
    }

    let active = true;
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    fetch('/api/v1/onboarding/status', {
      headers,
      credentials: 'include'
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (!active || !data) return;
        if (data.onboardingStatus) {
          setOnboardingStatus(data.onboardingStatus);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsOnboardingLoading(false);
      });

    fetch('/api/v1/tenant/workspace-view', {
      headers,
      credentials: 'include',
      cache: 'no-store'
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (!active || !data?.success || !data.workspaceState) return;
        setServerWorkspaceState(data.workspaceState);
      })
      .catch(() => {});

    return () => { active = false; };
  }, [superAdminOnly]);

  const triggerStatus = useCallback((text: string, type: 'success' | 'error') => {
    setStatusMsg({ text, type });
    setTimeout(() => setStatusMsg(null), 4000);
  }, []);

  const [isSyncingLimits, setIsSyncingLimits] = useState(false);
  const [centralLimits, setCentralLimits] = useState<{
    products: number;
    categories: number;
    bankAccounts: number;
    pickupLocations: number;
    deliveryDistricts: number;
    couriers: number;
    adminUsers: number;
  }>({
    products: db.config.featureLimits?.products ?? 15,
    categories: db.config.featureLimits?.categories ?? 4,
    bankAccounts: db.config.featureLimits?.bankAccounts ?? 1,
    pickupLocations: db.config.featureLimits?.pickupLocations ?? 1,
    deliveryDistricts: db.config.featureLimits?.deliveryDistricts ?? 3,
    couriers: db.config.featureLimits?.couriers ?? 1,
    adminUsers: db.config.featureLimits?.adminUsers ?? 1
  });

  const syncCentralLimits = async (silent = false) => {
    try {
      if (!silent) setIsSyncingLimits(true);
      const res = await fetch('/api/v1/csrlmp/limits');
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object' && !Array.isArray(data) && Object.keys(data).length > 0) {
          const mergedLimits = { ...(db.config.featureLimits || {}), ...data };
          setCentralLimits(mergedLimits as any);
          const updatedDb = { ...db, config: { ...db.config, featureLimits: mergedLimits } };
          onSaveDb(updatedDb);
        }
        if (!silent) triggerStatus('Central limits updated successfully.', 'success');
      }
    } catch {
      if (!silent) triggerStatus('Sync failed: Central System is offline.', 'error');
    } finally {
      if (!silent) setIsSyncingLimits(false);
    }
  };

  useEffect(() => {
    syncCentralLimits(true);
  }, []);

  const workspaceState: ResolvedAdminWorkspaceState = useMemo(() => {
    if (serverWorkspaceState) {
      return resolveAdminWorkspaceState({
        config: {
          ...db.config,
          adminWorkspacePolicy: {
            ...(db.config?.adminWorkspacePolicy || {}),
            packagePlan: serverWorkspaceState.packagePlan,
            maxAllowedViewMode: serverWorkspaceState.maxAllowedMode,
            lockedBySuperAdmin: serverWorkspaceState.isLockedBySuperAdmin,
            lockedMode: serverWorkspaceState.isLockedBySuperAdmin ? serverWorkspaceState.activeMode : undefined,
            commitmentExtended: serverWorkspaceState.commitmentExtended,
            trialEndsAt: serverWorkspaceState.trialEndsAt || undefined
          },
          adminViewMode: serverWorkspaceState.activeMode
        },
        tenant: {
          planType: serverWorkspaceState.packagePlan,
          trialEndsAt: serverWorkspaceState.trialEndsAt,
          adminViewMode: serverWorkspaceState.activeMode,
          maxAdminViewMode: serverWorkspaceState.maxAllowedMode,
          adminViewLocked: serverWorkspaceState.isLockedBySuperAdmin,
          commitmentExtended: serverWorkspaceState.commitmentExtended
        }
      });
    }
    return resolveAdminWorkspaceState({ config: db.config });
  }, [db.config, serverWorkspaceState]);

  // Keep activeTab & configSubTab valid when switching or locking workspace view mode
  useEffect(() => {
    if (superAdminOnly) return;
    const role = getCurrentRole();
    const mode = workspaceState.activeMode;
    if (!isTabVisibleInAdminViewMode(activeTab, mode, role)) {
      const fallback = getDefaultTabForRole(role) as AdminActiveTab;
      setActiveTab(isTabVisibleInAdminViewMode(fallback, mode, role) && isTabEnabledBySubscription(fallback, db.config, undefined, role) ? fallback : 'overview');
    }
    if (!isConfigSubTabVisibleInAdminViewMode(configSubTab, mode, role) || !isConfigSubTabEnabledBySubscription(configSubTab, db.config, role)) {
      setConfigSubTab('general');
    }
  }, [superAdminOnly, workspaceState.activeMode, activeTab, configSubTab, db.config]);

  const handleChangeAdminViewMode = useCallback(async (nextMode: AdminViewMode) => {
    if (superAdminOnly || isUpdatingViewMode) return;
    if (nextMode === workspaceState.activeMode) return;

    const token = typeof window !== 'undefined'
      ? (sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || sessionStorage.getItem('token') || '')
      : '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    setIsUpdatingViewMode(true);
    try {
      const res = await fetch('/api/v1/tenant/workspace-view', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ viewMode: nextMode })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        if (json?.workspaceState) {
          setServerWorkspaceState(json.workspaceState);
        }
        triggerStatus(
          json?.error || `Unable to switch to '${nextMode}' view within your current entitlement.`,
          'error'
        );
        return;
      }

      if (json.workspaceState) {
        setServerWorkspaceState(json.workspaceState);
      }
      const appliedMode: AdminViewMode = json.adminViewMode || json.workspaceState?.activeMode || nextMode;
      onSaveDb({
        ...db,
        config: {
          ...db.config,
          adminViewMode: appliedMode
        }
      });

      const role = getCurrentRole();
      if (!isTabVisibleInAdminViewMode(activeTab, appliedMode, role)) {
        setActiveTab('overview');
      }
      if (!isConfigSubTabVisibleInAdminViewMode(configSubTab, appliedMode, role) || !isConfigSubTabEnabledBySubscription(configSubTab, db.config, role)) {
        setConfigSubTab('general');
      }

      const labelMap: Record<AdminViewMode, string> = {
        basic: 'Basic Function View',
        moderate: 'Moderate Function View',
        complete: 'Advance (Complete) Function View'
      };
      triggerStatus(`Workspace switched to ${labelMap[appliedMode]}.`, 'success');
    } catch (err: any) {
      triggerStatus(err?.message || 'Failed to update workspace view mode.', 'error');
    } finally {
      setIsUpdatingViewMode(false);
    }
  }, [superAdminOnly, isUpdatingViewMode, workspaceState.activeMode, db, onSaveDb, activeTab, configSubTab, triggerStatus]);

  const getFeatureLimit = (feature: any): number => {
    if (db.config.limitsActive === false) return Infinity;
    const limits = db.config.featureLimits || centralLimits;
    if (limits && (limits as any)[feature] !== undefined) {
      return (limits as any)[feature]!;
    }
    return 999;
  };

  const isFeatureLimitReached = (feature: any): boolean => {
    const limit = getFeatureLimit(feature);
    if (limit === Infinity) return false;
    let count = 0;
    if (feature === 'products') count = (db.products || []).length;
    else if (feature === 'categories') count = (db.categories || []).length;
    else if (feature === 'bankAccounts') count = (db.config.bankAccounts || []).length;
    else if (feature === 'pickupLocations') count = (db.pickupLocations || []).length;
    else if (feature === 'deliveryDistricts') count = (db.districts || []).length;
    else if (feature === 'couriers') count = (db.couriers || []).length;
    else if (feature === 'adminUsers') count = (db.staff || []).length;
    return count >= limit;
  };

  return {
    activeTab, setActiveTab,
    superAdminSubTab, setSuperAdminSubTab,
    configSubTab, setConfigSubTab,
    isMobileMoreOpen, setIsMobileMoreOpen,
    isCreateMenuOpen, setIsCreateMenuOpen,
    statusMsg, triggerStatus,
    centralLimits, setCentralLimits, isSyncingLimits, syncCentralLimits,
    getFeatureLimit, isFeatureLimitReached,
    onboardingStatus, isOnboardingLoading,
    workspaceState, isUpdatingViewMode, handleChangeAdminViewMode
  };
}
