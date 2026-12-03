import React from 'react';
import { Tag, Sparkles, FileText } from 'lucide-react';
import { Customer } from '../../../../../types';

interface CustomerCrmPromosTabProps {
  cust: Customer;
  promoValueInput: number;
  setPromoValueInput: (val: number) => void;
  promoTypeInput: 'percentage' | 'fixed';
  setPromoTypeInput: (val: 'percentage' | 'fixed') => void;
  onGeneratePromo: (cust: Customer) => void;
  newCrmNote: string;
  setNewCrmNote: (note: string) => void;
  onSaveCrmNote: () => void;
  t?: (key: string) => string;
}

export const CustomerCrmPromosTab: React.FC<CustomerCrmPromosTabProps> = ({
  cust,
  promoValueInput,
  setPromoValueInput,
  promoTypeInput,
  setPromoTypeInput,
  onGeneratePromo,
  newCrmNote,
  setNewCrmNote,
  onSaveCrmNote,
  t = (k: string) => k
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left font-sans">
      <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
        <h5 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <Tag className="w-4 h-4 text-emerald-600" />
          {t('cust_gen_coupon_title')}
        </h5>
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="number"
              value={promoValueInput}
              onChange={(e) => setPromoValueInput(Number(e.target.value))}
              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
            />
            <select
              value={promoTypeInput}
              onChange={(e) => setPromoTypeInput(e.target.value as any)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold"
            >
              <option value="percentage">{t('cust_pct_off')}</option>
              <option value="fixed">{t('cust_lkr_off')}</option>
            </select>
          </div>
          <button
            onClick={() => onGeneratePromo(cust)}
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 border-0 shadow-xs cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> {t('cust_save_activate_coupon')}
          </button>
        </div>
      </div>

      <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
        <h5 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-indigo-600" />
          {t('cust_internal_notes_title')}
        </h5>
        <textarea
          rows={3}
          placeholder={t('cust_internal_notes_ph')}
          value={newCrmNote}
          onChange={(e) => setNewCrmNote(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs focus:outline-none"
        />
        <button
          onClick={onSaveCrmNote}
          className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition border-0 cursor-pointer"
        >
          {t('cust_save_crm_note')}
        </button>
      </div>
    </div>
  );
};
