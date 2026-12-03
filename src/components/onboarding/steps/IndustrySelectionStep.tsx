import React, { useEffect, useState } from 'react';
import { IndustrySelectionData, IndustryTemplate } from '../types';
import { Store, CheckCircle2, Loader2, Cpu, ShieldCheck } from 'lucide-react';
import {
  OnboardingLanguage,
  getOnboardingT,
  localizeOnboardingRecordField,
  translateOnboardingValue
} from '../onboardingTranslations';

interface IndustrySelectionStepProps {
  data: IndustrySelectionData;
  onChange: (data: IndustrySelectionData) => void;
  error?: string;
  language?: OnboardingLanguage;
}

export const IndustrySelectionStep: React.FC<IndustrySelectionStepProps> = ({
  data,
  onChange,
  error,
  language = 'en'
}) => {
  const t = getOnboardingT(language);
  const [templates, setTemplates] = useState<IndustryTemplate[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchTemplates = async () => {
      try {
        setLoading(true);
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        try {
          const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken');
          if (token) headers['Authorization'] = `Bearer ${token}`;
        } catch {}

        const res = await fetch('/api/v1/onboarding/templates', {
          method: 'GET',
          headers,
          credentials: 'include'
        });
        const json = await res.json();
        if (!isMounted) return;

        if (json.success && Array.isArray(json.templates)) {
          setTemplates(json.templates);
          if (!data.industryId && json.templates.length > 0) {
            onChange({ industryId: json.templates[0].id });
          }
        } else {
          setFetchError(json.error || t('ind_load_err'));
        }
      } catch (err: any) {
        if (isMounted) {
          setFetchError(err.message || t('ind_network_err'));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchTemplates();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('ind_title')}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          {t('ind_subtitle')}
        </p>
      </div>

      {(error || fetchError) && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs rounded-xl">
          {error || fetchError}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <p className="text-xs font-medium text-slate-500">{t('ind_loading')}</p>
        </div>
      ) : templates.length === 0 ? (
        <div className="p-6 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs rounded-xl text-center">
          {t('ind_empty')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tmpl) => {
            const isSelected = data.industryId === tmpl.id;
            const nameStr = localizeOnboardingRecordField(tmpl.name, language, 'Industry');
            const descStr = localizeOnboardingRecordField(tmpl.description, language, '');

            return (
              <div
                key={tmpl.id}
                onClick={() => onChange({ industryId: tmpl.id })}
                className={`relative p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-500 shadow-sm ring-2 ring-emerald-500/20'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}>
                        <Store className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{nameStr}</h4>
                        <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{tmpl.groupId}</span>
                      </div>
                    </div>
                    {isSelected && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-2 leading-relaxed">
                    {descStr}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <Cpu className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    {t('ind_workflow_label')}{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {translateOnboardingValue('workflow', tmpl.workflowType, language)}
                    </strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    {t('ind_pricing_label')}{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {translateOnboardingValue('pricing', tmpl.pricingModel, language)}
                    </strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
