import React from 'react';
import { OnboardingLanguage, translateOnboardingValue } from './onboardingTranslations';
import { MaintenanceTenantSummary } from './onboardingWizardUtils';

interface OnboardingMaintenanceReviewProps {
  tenantMeta: MaintenanceTenantSummary | null;
  selectedTenantId: string;
  activeLanguage: OnboardingLanguage;
  pendingChanges: Array<{ label: string; before: string; after: string }>;
  changeReason: string;
  setChangeReason: (val: string) => void;
  confirmOverwrite: boolean;
  setConfirmOverwrite: (val: boolean) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const OnboardingMaintenanceReview: React.FC<OnboardingMaintenanceReviewProps> = ({
  tenantMeta,
  selectedTenantId,
  activeLanguage,
  pendingChanges,
  changeReason,
  setChangeReason,
  confirmOverwrite,
  setConfirmOverwrite,
  t
}) => (
  <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
    <div className="space-y-2">
      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
        {t('maintenance_review_title')}
      </h4>
      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        {t('maintenance_review_desc', {
          status: translateOnboardingValue('status', tenantMeta?.onboardingStatus, activeLanguage)
        })}
      </p>
      {pendingChanges.length > 0 ? (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {pendingChanges.map((row) => (
            <div key={row.label} className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">{row.label}</span>
              <span className="text-slate-500">
                {row.before} → <strong className="text-slate-900 dark:text-white">{row.after}</strong>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-500">{t('no_field_diffs')}</p>
      )}
    </div>

    <div className="space-y-1.5">
      <label htmlFor="maintenance-change-reason" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
        {t('change_reason_label')}
      </label>
      <textarea
        id="maintenance-change-reason"
        rows={2}
        value={changeReason}
        onChange={(e) => setChangeReason(e.target.value)}
        placeholder={t('change_reason_placeholder')}
        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </div>

    <label className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
      <input
        type="checkbox"
        checked={confirmOverwrite}
        onChange={(e) => setConfirmOverwrite(e.target.checked)}
        className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300 shrink-0"
      />
      <span className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
        {t('confirm_overwrite_text', {
          tenantName: tenantMeta?.name || selectedTenantId,
          tenantId: selectedTenantId
        })}
      </span>
    </label>
  </div>
);
