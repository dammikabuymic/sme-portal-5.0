import React from 'react';
import { Loader2, Lock, AlertCircle, Home, LogIn, CheckCircle2 } from 'lucide-react';
import { OnboardingLanguageSwitcher } from './OnboardingLanguageSwitcher';
import { OnboardingLanguage } from './onboardingTranslations';

interface VendorInviteVerifyingScreenProps {
  language: OnboardingLanguage;
  onChangeLanguage: (lang: OnboardingLanguage) => void;
  t: (key: string) => string;
}

export const VendorInviteVerifyingScreen: React.FC<VendorInviteVerifyingScreenProps> = ({
  language,
  onChangeLanguage,
  t
}) => (
  <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 font-sans relative">
    <div className="absolute top-4 right-4">
      <OnboardingLanguageSwitcher language={language} onChange={onChangeLanguage} variant="dark" compact />
    </div>
    <Loader2 className="w-9 h-9 animate-spin text-emerald-500 mb-4" />
    <h1 className="text-base font-bold text-center">{t('invite_verifying_title')}</h1>
    <p className="text-xs text-slate-400 mt-1 text-center">{t('invite_verifying_subtitle')}</p>
  </div>
);

interface VendorInviteErrorScreenProps {
  verifyError: { code?: string; messageKey?: string; message?: string };
  language: OnboardingLanguage;
  onChangeLanguage: (lang: OnboardingLanguage) => void;
  onExitToHome: () => void;
  onOpenAdminLogin: () => void;
  t: (key: string) => string;
}

export const VendorInviteErrorScreen: React.FC<VendorInviteErrorScreenProps> = ({
  verifyError,
  language,
  onChangeLanguage,
  onExitToHome,
  onOpenAdminLogin,
  t
}) => {
  const isCompleted = verifyError.code === 'ONBOARDING_ALREADY_COMPLETED';
  const resolvedErrorMsg = verifyError.messageKey ? t(verifyError.messageKey) : (verifyError.message || t('invite_invalid_fallback'));
  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-2xl text-center">
        <div className="flex justify-end">
          <OnboardingLanguageSwitcher language={language} onChange={onChangeLanguage} variant="dark" compact />
        </div>

        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto border ${
          isCompleted
            ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
            : 'bg-rose-600/20 text-rose-400 border-rose-500/30'
        }`}>
          {isCompleted ? <Lock className="w-7 h-7" /> : <AlertCircle className="w-7 h-7" />}
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold tracking-tight">
            {isCompleted ? t('invite_completed_title') : t('invite_unavailable_title')}
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">{resolvedErrorMsg}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={onExitToHome}
            className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer border border-slate-700"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>{t('go_to_home')}</span>
          </button>
          {isCompleted && (
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{t('login_as_admin')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface InvitePasswordRulesBoxProps {
  rules: {
    length: boolean;
    upper: boolean;
    lower: boolean;
    digit: boolean;
    special: boolean;
    matches: boolean;
  };
  t: (key: string) => string;
}

export const InvitePasswordRulesBox: React.FC<InvitePasswordRulesBoxProps> = ({ rules, t }) => (
  <div className="p-3.5 bg-slate-800 border border-slate-700 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
    {[
      { ok: rules.length, label: t('pw_rule_length') },
      { ok: rules.upper, label: t('pw_rule_upper') },
      { ok: rules.lower, label: t('pw_rule_lower') },
      { ok: rules.digit, label: t('pw_rule_digit') },
      { ok: rules.special, label: t('pw_rule_special') },
      { ok: rules.matches, label: t('pw_rule_matches') }
    ].map((item) => (
      <div key={item.label} className={`flex items-center gap-1.5 ${item.ok ? 'text-emerald-300 font-medium' : 'text-slate-200'}`}>
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{item.label}</span>
      </div>
    ))}
  </div>
);

interface InvitePasswordFieldProps {
  id: string;
  label: string;
  required: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  show: boolean;
  onToggleShow: () => void;
  showAriaLabel: string;
  hideAriaLabel: string;
  showIcon: React.ReactNode;
  hideIcon: React.ReactNode;
}

export const InvitePasswordField: React.FC<InvitePasswordFieldProps> = ({
  id,
  label,
  required,
  value,
  onChange,
  placeholder,
  show,
  onToggleShow,
  showAriaLabel,
  hideAriaLabel,
  showIcon,
  hideIcon
}) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="block text-xs font-semibold text-slate-100">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-3.5 pr-10 py-2.5 bg-slate-800 border border-slate-600 rounded-xl text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
      />
      <button
        type="button"
        aria-label={show ? hideAriaLabel : showAriaLabel}
        onClick={onToggleShow}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white cursor-pointer bg-transparent border-0 p-0.5"
      >
        {show ? hideIcon : showIcon}
      </button>
    </div>
  </div>
);
