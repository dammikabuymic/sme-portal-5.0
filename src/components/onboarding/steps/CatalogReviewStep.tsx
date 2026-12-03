import React from 'react';
import { CatalogReviewData } from '../types';
import { PackageOpen, ShieldAlert } from 'lucide-react';
import { OnboardingLanguage, getOnboardingT } from '../onboardingTranslations';

interface CatalogReviewStepProps {
  data: CatalogReviewData;
  onChange: (data: CatalogReviewData) => void;
  selectedIndustryId: string;
  error?: string;
  language?: OnboardingLanguage;
}

export const CatalogReviewStep: React.FC<CatalogReviewStepProps> = ({
  data,
  onChange,
  selectedIndustryId,
  error,
  language = 'en'
}) => {
  const t = getOnboardingT(language);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('cr_title')}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          {t('cr_subtitle')}
        </p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs rounded-xl">
          {error}
        </div>
      )}

      <div className="p-5 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent border border-emerald-500/20 rounded-2xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <PackageOpen className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">{t('cr_overview_title')}</h4>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {t('cr_selected_industry_id')}{' '}
              <code className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                {selectedIndustryId || t('cr_not_selected')}
              </code>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <div className="p-3 bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{t('cr_card1_tag')}</div>
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{t('cr_card1_title')}</div>
            <p className="text-[11px] text-slate-500 leading-relaxed">{t('cr_card1_desc')}</p>
          </div>

          <div className="p-3 bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{t('cr_card2_tag')}</div>
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{t('cr_card2_title')}</div>
            <p className="text-[11px] text-slate-500 leading-relaxed">{t('cr_card2_desc')}</p>
          </div>

          <div className="p-3 bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{t('cr_card3_tag')}</div>
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{t('cr_card3_title')}</div>
            <p className="text-[11px] text-slate-500 leading-relaxed">{t('cr_card3_desc')}</p>
          </div>
        </div>
      </div>

      <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-800 dark:text-amber-300 space-y-1">
          <p className="font-semibold">{t('cr_draft_notice_title')}</p>
          <p className="leading-relaxed">
            {t('cr_draft_notice_desc')}
          </p>
        </div>
      </div>

      <div className="pt-2">
        <label className="flex items-center gap-3 cursor-pointer p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
          <input
            type="checkbox"
            checked={Boolean(data.confirmedReview)}
            onChange={(e) => onChange({ confirmedReview: e.target.checked })}
            className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 shrink-0"
          />
          <div className="text-xs">
            <span className="font-bold text-slate-900 dark:text-white">{t('cr_confirm_title')}</span>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{t('cr_confirm_desc')}</p>
          </div>
        </label>
      </div>
    </div>
  );
};
