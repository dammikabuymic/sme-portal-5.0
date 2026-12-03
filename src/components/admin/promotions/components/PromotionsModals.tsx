import React from 'react';
import { Sparkles, X, Printer } from 'lucide-react';

interface UpgradeModalProps {
  show: boolean;
  onClose: () => void;
  onTriggerUpgrade: () => void;
  t?: (key: string) => string;
}

export function UpgradeModal({ show, onClose, onTriggerUpgrade, t = (k: string) => k }: UpgradeModalProps) {
  if (!show) return null;
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-left">
      <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden p-6 space-y-5 animate-scale-up">
        <div className="w-12 h-12 bg-amber-100 text-amber-800 rounded-2xl flex items-center justify-center font-black text-xl">
          ⚡
        </div>

        <div className="space-y-1">
          <h3 className="text-base font-extrabold text-slate-900">{t('promo_upgrade_title') || 'Promotional Engine Capacity Limit'}</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t('promo_upgrade_desc') || 'The Free tier allows 1 active promotional banner and 2 active coupons. To activate additional concurrent marketing banners, upgrade your merchant subscription or request an allocation increase from your Platform Super Administrator.'}
          </p>
          <p className="text-[11px] text-slate-500 pt-1">
            {t('promo_upgrade_sub') || 'Super Admins can also configure custom banner limits directly in the Platform Console.'}
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <button
            type="button"
            onClick={onTriggerUpgrade}
            className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold text-xs py-3 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md border-0"
          >
            <Sparkles className="w-4 h-4 text-emerald-300" />
            <span>{t('promo_upgrade_submit_btn')}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2.5 rounded-xl transition cursor-pointer border-0"
          >
            {t('promo_continue_free_btn')}
          </button>
        </div>
      </div>
    </div>
  );
}

interface SettlementReceiptModalProps {
  receipt: any | null;
  onClose: () => void;
  t?: (key: string) => string;
}

export function SettlementReceiptModal({ receipt, onClose, t = (k: string) => k }: SettlementReceiptModalProps) {
  if (!receipt) return null;
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-left font-sans">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
          <div>
            <h3 className="font-bold text-slate-800 text-sm">{t('promo_voucher_title')}</h3>
            <p className="text-[10px] text-slate-400 font-mono">
              {t('promo_tx_ref_prefix')}{receipt.id ? receipt.id.slice(-8).toUpperCase() : Date.now().toString().slice(-8)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700 transition cursor-pointer border-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-left text-xs text-slate-700">
          <div className="bg-emerald-50/50 rounded-2xl border border-emerald-100 p-4 space-y-2">
            <p className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wide">{t('promo_partner_summary')}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-400 block">{t('promo_partner_name')}</span>
                <strong className="text-slate-900">{receipt.promoterName || receipt.promoter?.name}</strong>
              </div>
              <div>
                <span className="text-slate-400 block">{t('promo_ref_code_label')}</span>
                <strong className="text-blue-900 font-mono">{receipt.couponCode || receipt.referralCode}</strong>
              </div>
            </div>
          </div>

          <div className="border border-slate-100 rounded-2xl p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">{t('promo_net_settled')}</span>
              <span className="font-black text-emerald-800 text-sm font-mono">
                LKR {(receipt.commissionAmount || receipt.amountPaid || 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t('promo_status_label')}</span>
              <span className="font-extrabold text-emerald-700">{t('promo_settled_disbursed')}</span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-wrap gap-2 justify-end">
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-slate-900 hover:bg-slate-950 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-xs border-0"
          >
            <Printer className="w-3.5 h-3.5" /> {t('promo_print_receipt')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer border-0"
          >
            {t('promo_done_btn')}
          </button>
        </div>
      </div>
    </div>
  );
}

