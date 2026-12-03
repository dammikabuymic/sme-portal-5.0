import React from 'react';
import { CheckCircle, History, LogOut, RefreshCw, X } from 'lucide-react';
import { OnboardingLanguageSwitcher } from './OnboardingLanguageSwitcher';
import {
  OnboardingLanguage,
  formatOnboardingDateTime,
  translateOnboardingValue
} from './onboardingTranslations';
import { ConfigRevisionRecord, MaintenanceTenantSummary } from './onboardingWizardUtils';
import { OnboardingStepId } from './types';

interface OnboardingWizardHeaderProps {
  isMaintenance: boolean;
  tenantMeta: MaintenanceTenantSummary | null;
  activeLanguage: OnboardingLanguage;
  onChangeLanguage: (lang: OnboardingLanguage) => void;
  revisionsCount: number;
  onToggleRevisions: () => void;
  onReloadTenant: () => void;
  onCloseMaintenance?: () => void;
  onLogout?: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const OnboardingWizardHeader: React.FC<OnboardingWizardHeaderProps> = ({
  isMaintenance,
  tenantMeta,
  activeLanguage,
  onChangeLanguage,
  revisionsCount,
  onToggleRevisions,
  onReloadTenant,
  onCloseMaintenance,
  onLogout,
  t
}) => (
  <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
    <div className="flex items-center gap-3 min-w-0">
      <div className={`w-9 h-9 rounded-xl text-white flex items-center justify-center font-bold text-sm shrink-0 ${
        isMaintenance ? 'bg-slate-900 dark:bg-indigo-600' : 'bg-emerald-600'
      }`}>
        {isMaintenance ? 'SA' : 'CO'}
      </div>
      <div className="min-w-0">
        <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
          {isMaintenance ? t('wizard_title_maintenance') : t('wizard_title_initial')}
        </h1>
        {isMaintenance && tenantMeta ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">{tenantMeta.id}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[180px]">{tenantMeta.name}</span>
            <span aria-hidden="true">·</span>
            <span>{translateOnboardingValue('plan', tenantMeta.planType, activeLanguage)}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t('status_prefix')}{' '}
              {translateOnboardingValue('status', tenantMeta.onboardingStatus, activeLanguage)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {t('config_version_badge', { version: tenantMeta.configVersion })}
            </span>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('wizard_subtitle_initial')}</p>
        )}
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-2 shrink-0">
      <OnboardingLanguageSwitcher
        language={activeLanguage}
        onChange={onChangeLanguage}
        variant="adaptive"
      />

      {isMaintenance && (
        <>
          <button
            type="button"
            onClick={onToggleRevisions}
            className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            <span>{t('revisions_btn', { count: revisionsCount })}</span>
          </button>
          <button
            type="button"
            onClick={onReloadTenant}
            className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('reload_btn')}</span>
          </button>
          {onCloseMaintenance && (
            <button
              type="button"
              onClick={onCloseMaintenance}
              className="px-3 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t('close_btn')}</span>
            </button>
          )}
        </>
      )}

      {onLogout && !isMaintenance && (
        <button
          type="button"
          onClick={onLogout}
          className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t('sign_out_btn')}</span>
        </button>
      )}
    </div>
  </header>
);

interface MaintenanceTenantSelectorBarProps {
  tenants: MaintenanceTenantSummary[];
  selectedTenantId: string;
  tenantMeta: MaintenanceTenantSummary | null;
  activeLanguage: OnboardingLanguage;
  onSelectTenant: (nextId: string) => void;
  t: (key: string) => string;
}

export const MaintenanceTenantSelectorBar: React.FC<MaintenanceTenantSelectorBarProps> = ({
  tenants,
  selectedTenantId,
  tenantMeta,
  activeLanguage,
  onSelectTenant,
  t
}) => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div className="space-y-1">
      <label htmlFor="superadmin-tenant-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
        {t('authorized_vendor_tenant_label')}
      </label>
      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        {t('authorized_vendor_tenant_desc')}
      </p>
    </div>
    <select
      id="superadmin-tenant-select"
      value={selectedTenantId}
      onChange={(e) => onSelectTenant(e.target.value)}
      className="min-w-[260px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-100"
    >
      {tenants.length > 0 ? (
        tenants.map((tItem) => (
          <option key={tItem.id} value={tItem.id}>
            {tItem.name} ({tItem.id}) — {translateOnboardingValue('status', tItem.onboardingStatus, activeLanguage)}
          </option>
        ))
      ) : (
        <option value={selectedTenantId}>{tenantMeta?.name || selectedTenantId} ({selectedTenantId})</option>
      )}
    </select>
  </div>
);

interface OnboardingRevisionHistoryPanelProps {
  revisions: ConfigRevisionRecord[];
  activeLanguage: OnboardingLanguage;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const OnboardingRevisionHistoryPanel: React.FC<OnboardingRevisionHistoryPanelProps> = ({
  revisions,
  activeLanguage,
  t
}) => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm font-bold text-slate-900 dark:text-white">{t('preserved_revisions_title')}</h2>
      <span className="text-xs text-slate-500 font-mono tabular-nums">
        {t('revisions_recorded_count', { count: revisions.length })}
      </span>
    </div>
    {revisions.length === 0 ? (
      <p className="text-xs text-slate-500 py-3">{t('no_revisions_recorded')}</p>
    ) : (
      <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
        {revisions.map((rev) => (
          <div key={rev.id} className="py-3 space-y-1 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                <span className="font-mono tabular-nums">v{rev.revisionVersion}</span>
                <span aria-hidden="true">·</span>
                <span>{translateOnboardingValue('operationMode', rev.operationMode, activeLanguage)}</span>
                <span aria-hidden="true">·</span>
                <span>{rev.actorEmail || rev.actorId}</span>
              </div>
              <span className="text-slate-500 font-mono tabular-nums">
                {formatOnboardingDateTime(rev.createdAt, activeLanguage)}
              </span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              {t('reason_prefix')} {rev.changeReason}
            </p>
            <p className="text-slate-500">
              {t('status_snapshot_label', {
                status: translateOnboardingValue('status', rev.onboardingStatusSnapshot, activeLanguage),
                count: rev.changedFields.length
              })}
              {rev.changedFields.length > 0 ? ` (${rev.changedFields.map((f) => f.field).join(', ')})` : ''}
            </p>
          </div>
        ))}
      </div>
    )}
  </div>
);

interface OnboardingProgressCardProps {
  steps: Array<{ id: OnboardingStepId; label: string; icon: any }>;
  currentStepIndex: number;
  isMaintenance: boolean;
  onJumpToStep: (idx: number) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const OnboardingProgressCard: React.FC<OnboardingProgressCardProps> = ({
  steps,
  currentStepIndex,
  isMaintenance,
  onJumpToStep,
  t
}) => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
        {t('step_counter', { current: currentStepIndex + 1, total: steps.length })}{' '}
        <strong className="text-emerald-600 dark:text-emerald-400">{steps[currentStepIndex].label}</strong>
      </span>
      <span className="text-xs font-semibold text-slate-400 font-mono tabular-nums">
        {t('percent_complete', { percent: Math.round(((currentStepIndex + 1) / steps.length) * 100) })}
      </span>
    </div>
    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
      <div
        className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
        style={{ width: `${((currentStepIndex + 1) / steps.length) * 100}%` }}
      />
    </div>

    <div className="hidden md:flex items-center justify-between gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
      {steps.map((s, idx) => {
        const isPassed = idx < currentStepIndex;
        const isCurrent = idx === currentStepIndex;

        return (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              if (isMaintenance) {
                onJumpToStep(idx);
              }
            }}
            className={`flex items-center gap-2 text-left bg-transparent border-0 p-0 ${isMaintenance ? 'cursor-pointer' : 'cursor-default'}`}
          >
            <div className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold transition-all shrink-0 ${
              isPassed ? 'bg-emerald-600 text-white' : isCurrent ? 'bg-emerald-600/20 text-emerald-600 border border-emerald-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
            }`}>
              {isPassed ? <CheckCircle className="w-4 h-4" /> : idx + 1}
            </div>
            <span className={`text-xs font-medium hidden lg:inline leading-tight ${isCurrent ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500'}`}>
              {s.label}
            </span>
          </button>
        );
      })}
    </div>
  </div>
);
