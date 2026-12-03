import React from 'react';
import { Globe } from 'lucide-react';
import {
  ONBOARDING_LANGUAGES,
  OnboardingLanguage,
  getOnboardingT
} from './onboardingTranslations';

interface OnboardingLanguageSwitcherProps {
  language: OnboardingLanguage;
  onChange: (lang: OnboardingLanguage) => void;
  variant?: 'dark' | 'adaptive';
  compact?: boolean;
}

export const OnboardingLanguageSwitcher: React.FC<OnboardingLanguageSwitcherProps> = ({
  language,
  onChange,
  variant = 'adaptive',
  compact = false
}) => {
  const t = getOnboardingT(language);

  const containerClasses =
    variant === 'dark'
      ? 'inline-flex items-center gap-1 bg-slate-800 border border-slate-700 p-1 rounded-xl shrink-0 shadow-xs'
      : 'inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-1 rounded-xl shrink-0';

  const iconClasses =
    variant === 'dark'
      ? 'w-3.5 h-3.5 text-emerald-400 ml-1.5 mr-0.5 shrink-0'
      : 'w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 ml-1.5 mr-0.5 shrink-0';

  return (
    <div
      role="group"
      aria-label={t('language_selector_label')}
      className={containerClasses}
    >
      <Globe className={iconClasses} aria-hidden="true" />
      {ONBOARDING_LANGUAGES.map((opt) => {
        const isActive = language === opt.code;
        const buttonClasses = isActive
          ? variant === 'dark'
            ? 'bg-emerald-600 text-white shadow-xs'
            : 'bg-white dark:bg-emerald-600 text-slate-900 dark:text-white shadow-xs'
          : variant === 'dark'
            ? 'text-slate-300 hover:text-white hover:bg-slate-700/70'
            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60';

        return (
          <button
            key={opt.code}
            type="button"
            title={opt.title}
            aria-label={opt.title}
            aria-pressed={isActive}
            onClick={() => onChange(opt.code)}
            className={`${compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px]'} font-bold rounded-lg transition-all cursor-pointer border-0 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${buttonClasses}`}
          >
            {opt.shortLabel}
          </button>
        );
      })}
    </div>
  );
};
