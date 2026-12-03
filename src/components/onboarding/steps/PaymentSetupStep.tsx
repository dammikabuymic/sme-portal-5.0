import React from 'react';
import { PaymentSetupData } from '../types';
import { CreditCard, Landmark, Wallet, ShieldCheck } from 'lucide-react';
import { OnboardingLanguage, getOnboardingT } from '../onboardingTranslations';

interface PaymentSetupStepProps {
  data: PaymentSetupData;
  onChange: (data: PaymentSetupData) => void;
  error?: string;
  language?: OnboardingLanguage;
}

export const PaymentSetupStep: React.FC<PaymentSetupStepProps> = ({
  data,
  onChange,
  error,
  language = 'en'
}) => {
  const t = getOnboardingT(language);

  const updateField = (field: keyof PaymentSetupData, value: string) => {
    onChange({
      ...data,
      [field]: value
    });
  };

  const paymentMethods = [
    { id: 'bank_transfer', name: t('ps_method_bank_name'), icon: Landmark, desc: t('ps_method_bank_desc') },
    { id: 'cod', name: t('ps_method_cod_name'), icon: Wallet, desc: t('ps_method_cod_desc') },
    { id: 'gateway', name: t('ps_method_gateway_name'), icon: CreditCard, desc: t('ps_method_gateway_desc') }
  ];

  const selectedMethod = data.paymentMethod || 'bank_transfer';

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('ps_title')}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
          {t('ps_subtitle')}
        </p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs rounded-xl">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {t('ps_primary_method')} <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-1 gap-3">
          {paymentMethods.map((m) => {
            const Icon = m.icon;
            const isSelected = selectedMethod === m.id;

            return (
              <div
                key={m.id}
                onClick={() => updateField('paymentMethod', m.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{m.name}</h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed">{m.desc}</p>
                  </div>
                </div>
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  isSelected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 dark:border-slate-700'
                }`}>
                  {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedMethod === 'bank_transfer' && (
        <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{t('ps_bank_prefs_title')}</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">{t('ps_bank_name_label')}</label>
              <input
                type="text"
                value={data.bankName || ''}
                onChange={(e) => updateField('bankName', e.target.value)}
                placeholder={t('ps_bank_name_ph')}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">{t('ps_account_holder_label')}</label>
              <input
                type="text"
                value={data.accountHolder || ''}
                onChange={(e) => updateField('accountHolder', e.target.value)}
                placeholder={t('ps_account_holder_ph')}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>
      )}

      <div className="p-3 bg-slate-100 dark:bg-slate-800/60 rounded-xl flex items-center gap-2.5 text-[11px] text-slate-600 dark:text-slate-300">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span className="leading-relaxed">{t('ps_security_note')}</span>
      </div>
    </div>
  );
};
