import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { OnboardingDraft } from './types';
import { OnboardingLanguage, translateOnboardingValue } from './onboardingTranslations';
import {
  MaintenanceTenantSummary,
  ConfigRevisionRecord,
  MessageState,
  STEP_DEFINITIONS,
  DEFAULT_DRAFT,
  getOnboardingAuthHeaders,
  createSetupIdempotencyKey
} from './onboardingWizardUtils';

interface UseOnboardingWizardApiParams {
  isMaintenance: boolean;
  initialTenantId?: string;
  tenantIdOverride?: string;
  activeLanguage: OnboardingLanguage;
  steps: Array<{ id: any; label: string; icon: any }>;
  onCompleteSetupReady?: () => void;
  onMaintenanceSaved?: (result: any) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export function useOnboardingWizardApi({
  isMaintenance,
  initialTenantId,
  tenantIdOverride,
  activeLanguage,
  steps,
  onCompleteSetupReady,
  onMaintenanceSaved,
  t
}: UseOnboardingWizardApiParams) {
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [draft, setDraft] = useState<OnboardingDraft>(DEFAULT_DRAFT);
  const [baselineDraft, setBaselineDraft] = useState<OnboardingDraft | null>(null);
  const [tenants, setTenants] = useState<MaintenanceTenantSummary[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(initialTenantId || 'TNT-DEF-001');
  const [tenantMeta, setTenantMeta] = useState<MaintenanceTenantSummary | null>(null);
  const [revisions, setRevisions] = useState<ConfigRevisionRecord[]>([]);
  const [showRevisions, setShowRevisions] = useState<boolean>(false);
  const [confirmOverwrite, setConfirmOverwrite] = useState<boolean>(false);
  const [changeReason, setChangeReason] = useState<string>('');
  const [concurrencyConflict, setConcurrencyConflict] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [executingSetup, setExecutingSetup] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<MessageState | null>(null);
  const [successState, setSuccessState] = useState<MessageState | null>(null);
  const setupIdempotencyKeyRef = React.useRef<string>(createSetupIdempotencyKey());

  const currentStepId = steps[currentStepIndex].id;

  const resolvedError = useMemo(() => (
    errorState
      ? errorState.key ? t(errorState.key, errorState.params) : errorState.raw || null
      : null
  ), [errorState, t]);

  const resolvedSuccess = useMemo(() => (
    successState
      ? successState.key ? t(successState.key, successState.params) : successState.raw || null
      : null
  ), [successState, t]);

  const loadTenantDraftAndRevisions = useCallback(async (targetTenantId?: string) => {
    const activeTenant = isMaintenance ? (targetTenantId || selectedTenantId) : (tenantIdOverride || undefined);
    try {
      setLoading(true);
      setErrorState(null);
      setConcurrencyConflict(false);

      const querySuffix = activeTenant ? `?tenantId=${encodeURIComponent(activeTenant)}` : '';
      const res = await fetch(`/api/v1/onboarding/draft${querySuffix}`, {
        method: 'GET',
        headers: getOnboardingAuthHeaders(activeTenant),
        credentials: 'include'
      });
      const json = await res.json().catch(() => ({}));

      if (!isMaintenance && json?.code === 'ONBOARDING_ALREADY_COMPLETED') {
        await onCompleteSetupReady?.();
        return;
      }

      if (!res.ok || !json?.success) {
        setErrorState(json?.error ? { raw: json.error } : { key: 'err_load_config' });
        return;
      }

      const hydratedDraft: OnboardingDraft = {
        ...DEFAULT_DRAFT,
        ...(json.draft || {}),
        businessProfile: { ...DEFAULT_DRAFT.businessProfile, ...(json.draft?.businessProfile || {}) },
        industrySelection: { ...DEFAULT_DRAFT.industrySelection, ...(json.draft?.industrySelection || {}) },
        storeSettings: { ...DEFAULT_DRAFT.storeSettings, ...(json.draft?.storeSettings || {}) },
        catalogReview: {
          ...DEFAULT_DRAFT.catalogReview,
          ...(json.draft?.catalogReview || {}),
          ...(isMaintenance && json.tenant?.onboardingStatus === 'COMPLETED' ? { confirmedReview: true } : {})
        },
        paymentSetup: { ...DEFAULT_DRAFT.paymentSetup, ...(json.draft?.paymentSetup || {}) }
      };

      setDraft(hydratedDraft);
      setBaselineDraft(JSON.parse(JSON.stringify(hydratedDraft)));
      if (json.tenant) {
        setTenantMeta(json.tenant);
      }

      if (!isMaintenance && json.currentStep) {
        const idx = STEP_DEFINITIONS.findIndex((s) => s.id === json.currentStep);
        if (idx >= 0) setCurrentStepIndex(idx);
      } else if (isMaintenance) {
        setCurrentStepIndex(0);
        setConfirmOverwrite(false);
        setChangeReason('');
        const revRes = await fetch(`/api/v1/onboarding/revisions?limit=25${activeTenant ? `&tenantId=${encodeURIComponent(activeTenant)}` : ''}`, {
          method: 'GET',
          headers: getOnboardingAuthHeaders(activeTenant),
          credentials: 'include'
        });
        const revJson = await revRes.json().catch(() => ({}));
        if (revRes.ok && revJson?.success && Array.isArray(revJson.revisions)) {
          setRevisions(revJson.revisions);
        }
      }
    } catch (err: any) {
      setErrorState(err?.message ? { raw: err.message } : { key: 'err_retrieve_config' });
    } finally {
      setLoading(false);
    }
  }, [isMaintenance, onCompleteSetupReady, selectedTenantId, tenantIdOverride]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (isMaintenance) {
        try {
          const tenantsRes = await fetch('/api/v1/onboarding/tenants', {
            method: 'GET',
            headers: getOnboardingAuthHeaders(),
            credentials: 'include'
          });
          const tenantsJson = await tenantsRes.json().catch(() => ({}));
          if (!active) return;
          if (tenantsRes.ok && tenantsJson?.success && Array.isArray(tenantsJson.tenants)) {
            setTenants(tenantsJson.tenants);
            const fallbackId = tenantsJson.tenants[0]?.id || 'TNT-DEF-001';
            const chosenId = initialTenantId && tenantsJson.tenants.some((tItem: MaintenanceTenantSummary) => tItem.id === initialTenantId)
              ? initialTenantId
              : (initialTenantId || fallbackId);
            setSelectedTenantId(chosenId);
            await loadTenantDraftAndRevisions(chosenId);
            return;
          }
        } catch {}
      }
      if (active) {
        await loadTenantDraftAndRevisions(isMaintenance ? selectedTenantId : undefined);
      }
    };
    init();
    return () => { active = false; };
  }, [isMaintenance, initialTenantId]);

  const saveCurrentDraft = async (targetStepIndex = currentStepIndex, overrideDraft = draft): Promise<boolean> => {
    try {
      setSaving(true);
      setErrorState(null);
      setSuccessState(null);

      const stepId = steps[targetStepIndex].id;
      const targetId = isMaintenance ? selectedTenantId : (tenantIdOverride || undefined);
      const res = await fetch('/api/v1/onboarding/draft', {
        method: 'PUT',
        headers: getOnboardingAuthHeaders(targetId),
        credentials: 'include',
        body: JSON.stringify({
          ...(targetId ? { tenantId: targetId } : {}),
          draftData: overrideDraft,
          currentStep: stepId
        })
      });

      const json = await res.json();
      if (!isMaintenance && json?.code === 'ONBOARDING_ALREADY_COMPLETED') {
        await onCompleteSetupReady?.();
        return false;
      }
      if (!json.success) {
        setErrorState(json.error ? { raw: json.error } : { key: 'err_save_draft' });
        return false;
      }

      setSuccessState({ key: 'draft_saved_success' });
      setTimeout(() => setSuccessState(null), 3000);
      return true;
    } catch (err: any) {
      setErrorState(err?.message ? { raw: err.message } : { key: 'err_network_save_draft' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const validateCurrentStep = (): boolean => {
    setErrorState(null);
    if (currentStepId === 'business_profile') {
      const bp = draft.businessProfile;
      if (!bp?.businessName || !bp?.displayName || !bp?.contactEmail || !bp?.contactPhone || !bp?.address || !bp?.city) {
        setErrorState({ key: 'err_business_profile_required' });
        return false;
      }
    } else if (currentStepId === 'industry_selection') {
      if (!draft.industrySelection?.industryId) {
        setErrorState({ key: 'err_industry_required' });
        return false;
      }
    } else if (currentStepId === 'store_settings') {
      const ss = draft.storeSettings;
      if (!ss?.storeName || !ss?.supportEmail) {
        setErrorState({ key: 'err_store_settings_required' });
        return false;
      }
    } else if (currentStepId === 'catalog_review') {
      const cr = draft.catalogReview;
      if (!cr?.confirmedReview) {
        setErrorState({ key: 'err_catalog_confirm_required' });
        return false;
      }
    }
    return true;
  };

  const handleNext = async () => {
    if (!validateCurrentStep()) return;
    const nextIndex = Math.min(steps.length - 1, currentStepIndex + 1);
    if (isMaintenance) {
      setCurrentStepIndex(nextIndex);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const saved = await saveCurrentDraft(nextIndex);
    if (saved) {
      setCurrentStepIndex(nextIndex);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrev = () => {
    setCurrentStepIndex(Math.max(0, currentStepIndex - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinalSubmit = async () => {
    if (saving || executingSetup) return;
    if (!validateCurrentStep()) return;

    if (isMaintenance) {
      if (changeReason.trim().length < 5) {
        setErrorState({ key: 'err_change_reason_required' });
        return;
      }
      if (!confirmOverwrite) {
        setErrorState({ key: 'err_overwrite_confirm_required' });
        return;
      }

      try {
        setExecutingSetup(true);
        setErrorState(null);
        setSuccessState(null);
        setConcurrencyConflict(false);

        const res = await fetch('/api/v1/onboarding/maintenance', {
          method: 'POST',
          headers: getOnboardingAuthHeaders(selectedTenantId),
          credentials: 'include',
          body: JSON.stringify({
            tenantId: selectedTenantId,
            draftData: draft,
            confirmOverwrite: true,
            reason: changeReason.trim(),
            expectedConfigVersion: tenantMeta?.configVersion
          })
        });

        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json?.success) {
          if (res.status === 409 || json?.code === 'CONCURRENT_MODIFICATION_CONFLICT') {
            setConcurrencyConflict(true);
          }
          setErrorState(json?.error ? { raw: json.error } : { key: 'err_apply_maintenance' });
          return;
        }

        const result = json.maintenanceResult;
        setBaselineDraft(JSON.parse(JSON.stringify(draft)));
        setConfirmOverwrite(false);
        setChangeReason('');
        if (result) {
          setTenantMeta((prev) => prev ? {
            ...prev,
            configVersion: result.configVersion,
            onboardingStatus: result.onboardingStatus
          } : prev);
          setTenants((prev) => prev.map((tItem) =>
            tItem.id === selectedTenantId
              ? { ...tItem, configVersion: result.configVersion, onboardingStatus: result.onboardingStatus }
              : tItem
          ));
        }

        try {
          const revRes = await fetch(`/api/v1/onboarding/revisions?limit=25&tenantId=${encodeURIComponent(selectedTenantId)}`, {
            method: 'GET',
            headers: getOnboardingAuthHeaders(selectedTenantId),
            credentials: 'include'
          });
          const revJson = await revRes.json().catch(() => ({}));
          if (revRes.ok && revJson?.success && Array.isArray(revJson.revisions)) {
            setRevisions(revJson.revisions);
          }
        } catch {}

        setSuccessState({
          key: 'maintenance_saved_success',
          params: {
            version: result?.revisionVersion || '—',
            status: translateOnboardingValue('status', result?.onboardingStatus || tenantMeta?.onboardingStatus, activeLanguage)
          }
        });
        onMaintenanceSaved?.(result);
      } catch (err: any) {
        setErrorState(err?.message ? { raw: err.message } : { key: 'err_network_maintenance' });
      } finally {
        setExecutingSetup(false);
      }
      return;
    }

    const saved = await saveCurrentDraft(currentStepIndex);
    if (!saved) return;

    try {
      setExecutingSetup(true);
      setErrorState(null);
      setSuccessState(null);

      const idempotencyKey = setupIdempotencyKeyRef.current;
      const targetId = tenantIdOverride || undefined;
      const res = await fetch('/api/v1/onboarding/setup', {
        method: 'POST',
        headers: {
          ...getOnboardingAuthHeaders(targetId),
          'x-idempotency-key': idempotencyKey
        },
        credentials: 'include',
        body: JSON.stringify({ idempotencyKey, ...(targetId ? { tenantId: targetId } : {}) })
      });

      const json = await res.json().catch(() => ({}));
      const errText = String(json?.error || '');

      if (res.ok && json.success) {
        setSuccessState({ key: 'setup_completed_activating' });
        await onCompleteSetupReady?.();
        return;
      }

      if (json?.code === 'ONBOARDING_ALREADY_COMPLETED' || errText.includes('ONBOARDING_ALREADY_COMPLETED')) {
        await onCompleteSetupReady?.();
        return;
      }

      setErrorState(json?.error ? { raw: json.error } : { key: 'err_finalize_setup' });
    } catch (err: any) {
      setErrorState(err?.message ? { raw: err.message } : { key: 'err_network_finalize' });
    } finally {
      setExecutingSetup(false);
    }
  };

  return {
    currentStepIndex, setCurrentStepIndex, currentStepId,
    draft, setDraft, baselineDraft,
    tenants, selectedTenantId, setSelectedTenantId,
    tenantMeta, revisions, showRevisions, setShowRevisions,
    confirmOverwrite, setConfirmOverwrite, changeReason, setChangeReason,
    concurrencyConflict, loading, saving, executingSetup,
    resolvedError, resolvedSuccess, setErrorState,
    loadTenantDraftAndRevisions, saveCurrentDraft, handleNext, handlePrev, handleFinalSubmit
  };
}
