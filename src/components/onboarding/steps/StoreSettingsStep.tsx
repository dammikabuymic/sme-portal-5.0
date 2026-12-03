import React from 'react';
import { StoreSettingsData } from '../types';
import { Globe, DollarSign, Languages, Mail } from 'lucide-react';
import { OnboardingLanguage, getOnboardingT } from '../onboardingTranslations';

interface StoreSettingsStepProps {
  data: StoreSettingsData;
  onChange: (data: StoreSettingsData) => void;
  error?: string;
  language?: OnboardingLanguage;
}

export const StoreSettingsStep: React.FC<StoreSettingsStepProps> = ({
  data,
  onChange,
  error,
  language = 'en'
}) => {
  const t = getOnboardingT(language);

  const updateField = (field: keyof StoreSettingsData, value: string) => {
    onChange({
      ...data,
      [field]: value
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('ss_title')}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          {t('ss_subtitle')}
        </p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs rounded-xl">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t('ss_store_name')} <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Globe className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              required
              value={data.storeName || ''}
              onChange={(e) => updateField('storeName', e.target.value)}
              placeholder={t('ss_store_name_ph')}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t('ss_currency')} <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <select
              value={data.defaultCurrency || 'LKR'}
              onChange={(e) => updateField('defaultCurrency', e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="LKR">{t('ss_currency_lkr')}</option>
              <option value="USD">{t('ss_currency_usd')}</option>
              <option value="EUR">{t('ss_currency_eur')}</option>
              <option value="GBP">{t('ss_currency_gbp')}</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t('ss_language')} <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Languages className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <select
              value={data.defaultLanguage || 'en'}
              onChange={(e) => updateField('defaultLanguage', e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="en">{t('ss_lang_en')}</option>
              <option value="si">{t('ss_lang_si')}</option>
              <option value="ta">{t('ss_lang_ta')}</option>
            </select>
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t('ss_support_email')} <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="email"
              required
              value={data.supportEmail || ''}
              onChange={(e) => updateField('supportEmail', e.target.value)}
              placeholder="support@ceylonorganics.lk"
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
