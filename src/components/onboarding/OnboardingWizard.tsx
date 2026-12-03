import React, { useState, useEffect, useMemo } from 'react';
import { BusinessProfileStep } from './steps/BusinessProfileStep';
import { IndustrySelectionStep } from './steps/IndustrySelectionStep';
import { StoreSettingsStep } from './steps/StoreSettingsStep';
import { CatalogReviewStep } from './steps/CatalogReviewStep';
import { PaymentSetupStep } from './steps/PaymentSetupStep';
import { OnboardingLanguageSwitcher } from './OnboardingLanguageSwitcher';
import {
  OnboardingLanguage,
  getOnboardingT,
  getStoredOnboardingLanguage,
  setStoredOnboardingLanguage
} from './onboardingTranslations';
import {
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import {
  MaintenanceTenantSummary,
  ConfigRevisionRecord,
  STEP_DEFINITIONS,
  computeDraftDiffSummary
} from './onboardingWizardUtils';
import {
  OnboardingWizardHeader,
  MaintenanceTenantSelectorBar,
  OnboardingRevisionHistoryPanel,
  OnboardingProgressCard
} from './OnboardingWizardHeaderAndBars';
import { OnboardingMaintenanceReview } from './OnboardingMaintenanceReview';
import { useOnboardingWizardApi } from './useOnboardingWizardApi';

export type { MaintenanceTenantSummary, ConfigRevisionRecord };

interface OnboardingWizardProps {
  mode?: 'initial_setup' | 'superadmin_maintenance';
  initialTenantId?: string;
  tenantIdOverride?: string;
  language?: OnboardingLanguage;
  onChangeLanguage?: (lang: OnboardingLanguage) => void;
  onLogout?: () => void;
  onCompleteSetupReady?: () => void;
  onCloseMaintenance?: () => void;
  onMaintenanceSaved?: (result: any) => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  mode = 'initial_setup',
  initialTenantId,
  tenantIdOverride,
  language: propLanguage,
  onChangeLanguage,
  onLogout,
  onCompleteSetupReady,
  onCloseMaintenance,
  onMaintenanceSaved
}) => {
  const isMaintenance = mode === 'superadmin_maintenance';
  const [internalLanguage, setInternalLanguage] = useState<OnboardingLanguage>(() =>
    getStoredOnboardingLanguage(propLanguage || 'en')
  );

  useEffect(() => {
    if (propLanguage && propLanguage !== internalLanguage) {
      setInternalLanguage(propLanguage);
    }
  }, [propLanguage]);

  const activeLanguage = propLanguage || internalLanguage;
  const t = useMemo(() => getOnboardingT(activeLanguage), [activeLanguage]);

  const handleLanguageChange = (nextLang: OnboardingLanguage) => {
    setInternalLanguage(nextLang);
    setStoredOnboardingLanguage(nextLang);
    onChangeLanguage?.(nextLang);
  };

  const steps = useMemo(
    () => STEP_DEFINITIONS.map((s) => ({ id: s.id, label: t(s.key), icon: s.icon })),
    [t]
  );

  const api = useOnboardingWizardApi({
    isMaintenance,
    initialTenantId,
    tenantIdOverride,
    activeLanguage,
    steps,
    onCompleteSetupReady,
    onMaintenanceSaved,
    t
  });

  const pendingChanges = useMemo(
    () => (isMaintenance ? computeDraftDiffSummary(api.baselineDraft, api.draft, t) : []),
    [isMaintenance, api.baselineDraft, api.draft, t]
  );

  if (api.loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 text-white relative">
        <div className="absolute top-4 right-4">
          <OnboardingLanguageSwitcher language={activeLanguage} onChange={handleLanguageChange} variant="dark" compact />
        </div>
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mb-3" />
        <p className="text-xs font-semibold text-slate-300 text-center">
          {isMaintenance ? t('loading_maintenance') : t('loading_wizard')}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0f1d] flex flex-col font-sans text-slate-900 dark:text-slate-100">
      <OnboardingWizardHeader
        isMaintenance={isMaintenance}
        tenantMeta={api.tenantMeta}
        activeLanguage={activeLanguage}
        onChangeLanguage={handleLanguageChange}
        revisionsCount={api.revisions.length}
        onToggleRevisions={() => api.setShowRevisions((v) => !v)}
        onReloadTenant={() => api.loadTenantDraftAndRevisions(api.selectedTenantId)}
        onCloseMaintenance={onCloseMaintenance}
        onLogout={onLogout}
        t={t}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        {isMaintenance && (
          <MaintenanceTenantSelectorBar
            tenants={api.tenants}
            selectedTenantId={api.selectedTenantId}
            tenantMeta={api.tenantMeta}
            activeLanguage={activeLanguage}
            onSelectTenant={(nextId) => {
              api.setSelectedTenantId(nextId);
              api.loadTenantDraftAndRevisions(nextId);
            }}
            t={t}
          />
        )}

        {isMaintenance && api.showRevisions && (
          <OnboardingRevisionHistoryPanel
            revisions={api.revisions}
            activeLanguage={activeLanguage}
            t={t}
          />
        )}

        <OnboardingProgressCard
          steps={steps}
          currentStepIndex={api.currentStepIndex}
          isMaintenance={isMaintenance}
          onJumpToStep={(idx) => {
            api.setErrorState(null);
            api.setCurrentStepIndex(idx);
          }}
          t={t}
        />

        {api.resolvedSuccess && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs rounded-2xl flex items-center gap-3">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="leading-relaxed">{api.resolvedSuccess}</span>
          </div>
        )}

        {api.concurrencyConflict && (
          <div className="p-3.5 sm:p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-2 min-w-0 flex-1">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="leading-relaxed">{t('concurrency_conflict_msg')}</span>
            </div>
            <button
              type="button"
              onClick={() => api.loadTenantDraftAndRevisions(api.selectedTenantId)}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('reload_latest_btn')}
            </button>
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-8">
          {api.currentStepId === 'business_profile' && (
            <BusinessProfileStep
              data={api.draft.businessProfile || ({} as any)}
              onChange={(bp) => api.setDraft((d) => ({ ...d, businessProfile: bp }))}
              error={api.resolvedError || undefined}
              language={activeLanguage}
            />
          )}

          {api.currentStepId === 'industry_selection' && (
            <IndustrySelectionStep
              data={api.draft.industrySelection || ({} as any)}
              onChange={(ind) => api.setDraft((d) => ({ ...d, industrySelection: ind }))}
              error={api.resolvedError || undefined}
              language={activeLanguage}
            />
          )}

          {api.currentStepId === 'store_settings' && (
            <StoreSettingsStep
              data={api.draft.storeSettings || ({} as any)}
              onChange={(ss) => api.setDraft((d) => ({ ...d, storeSettings: ss }))}
              error={api.resolvedError || undefined}
              language={activeLanguage}
            />
          )}

          {api.currentStepId === 'catalog_review' && (
            <CatalogReviewStep
              data={api.draft.catalogReview || ({} as any)}
              onChange={(cr) => api.setDraft((d) => ({ ...d, catalogReview: cr }))}
              selectedIndustryId={api.draft.industrySelection?.industryId || 'spices_condiments'}
              error={api.resolvedError || undefined}
              language={activeLanguage}
            />
          )}

          {api.currentStepId === 'payment_setup' && (
            <div className="space-y-6">
              <PaymentSetupStep
                data={api.draft.paymentSetup || ({} as any)}
                onChange={(ps) => api.setDraft((d) => ({ ...d, paymentSetup: ps }))}
                error={api.resolvedError || undefined}
                language={activeLanguage}
              />

              {isMaintenance && (
                <OnboardingMaintenanceReview
                  tenantMeta={api.tenantMeta}
                  selectedTenantId={api.selectedTenantId}
                  activeLanguage={activeLanguage}
                  pendingChanges={pendingChanges}
                  changeReason={api.changeReason}
                  setChangeReason={api.setChangeReason}
                  confirmOverwrite={api.confirmOverwrite}
                  setConfirmOverwrite={api.setConfirmOverwrite}
                  t={t}
                />
              )}
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={api.handlePrev}
              disabled={api.currentStepIndex === 0 || api.saving || api.executingSetup}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                api.currentStepIndex === 0 ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer'
              }`}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{t('back_btn')}</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              {!isMaintenance && (
                <button
                  type="button"
                  onClick={() => api.saveCurrentDraft(api.currentStepIndex)}
                  disabled={api.saving || api.executingSetup}
                  className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {api.saving && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                  <span>{t('save_draft_btn')}</span>
                </button>
              )}

              {api.currentStepIndex < steps.length - 1 ? (
                <button
                  type="button"
                  onClick={api.handleNext}
                  disabled={api.saving || api.executingSetup}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {api.saving && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                  <span>{isMaintenance ? t('next_step_btn') : t('save_continue_btn')}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={api.handleFinalSubmit}
                  disabled={api.saving || api.executingSetup || (isMaintenance && (!api.confirmOverwrite || api.changeReason.trim().length < 5))}
                  className={`px-6 py-2.5 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                    isMaintenance ? 'bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {(api.saving || api.executingSetup) && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                  <span>
                    {isMaintenance
                      ? (api.executingSetup ? t('saving_configuration_btn') : t('confirm_overwrite_btn'))
                      : (api.executingSetup ? t('activating_store_btn') : t('complete_activate_btn'))}
                  </span>
                  <CheckCircle className="w-4 h-4 shrink-0" />
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
