import React from 'react';

export function FinanceCourierTable({ t = (k: string) => k }: { t?: (key: string) => string }) {
  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
      <h3 className="text-base font-black text-slate-800">{t('fin_courier_audit_title')}</h3>
      <p className="text-xs text-slate-500">{t('fin_courier_audit_desc')}</p>
    </div>
  );
}
