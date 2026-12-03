import React from 'react';
import { Copy, Check, Building2 } from 'lucide-react';
import { Order, StoreDatabase } from '../../types';

interface InvoiceBankTransferBoxProps {
  primaryBank: {
    bankName: string;
    accountNo: string;
    holderName: string;
  };
  copied: boolean;
  copyBankDetails: () => void;
  db: StoreDatabase;
  order: Order;
}

export function InvoiceBankTransferBox({
  primaryBank,
  copied,
  copyBankDetails,
  db,
  order
}: InvoiceBankTransferBoxProps) {
  return (
    <div className="bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 space-y-3 font-sans print:border print:border-emerald-200 print:bg-emerald-50 shadow-xs">
      <div className="flex items-center justify-between">
        <h5 className="text-xs font-extrabold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5 uppercase tracking-wide">
          <Building2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          <span>Primary Corporate Bank Account</span>
        </h5>
        <button 
          type="button"
          onClick={copyBankDetails}
          className="text-[11px] text-emerald-800 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-emerald-100 font-bold flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 px-3 py-1.5 rounded-lg transition-all shadow-xs hover:shadow cursor-pointer print:hidden"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy Account Details'}</span>
        </button>
      </div>
      
      <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed font-medium">
        If you have selected <strong>Bank Transfer / Slip Deposit</strong>, please remit the grand total to our official corporate account below and submit your transfer confirmation slip.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 shadow-xs">
        <div>
          <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Bank Name</p>
          <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">{primaryBank.bankName}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Account Number</p>
          <p className="text-xs font-mono font-black text-slate-900 dark:text-emerald-400 mt-0.5 tracking-wider">{primaryBank.accountNo}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Account Holder</p>
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">{primaryBank.holderName}</p>
        </div>
      </div>

      <div className="text-xs text-emerald-800 dark:text-emerald-300 space-y-1 pt-1 border-t border-emerald-200 dark:border-emerald-800">
        <p className="font-bold flex items-center gap-1">
          <span>ℹ️ Verification Instructions:</span>
        </p>
        <p className="text-[11px] leading-relaxed">
          Please reply with your payment slip or receipt screenshot to <strong className="text-emerald-950 dark:text-emerald-200">{db.config.contactEmail || 'support@storefront.lk'}</strong> or WhatsApp <strong className="text-emerald-950 dark:text-emerald-200">{db.config.contactPhone || '+94 77 123 4567'}</strong> referencing Invoice Number <strong className="font-mono text-emerald-950 dark:text-emerald-200">{order.id}</strong>.
        </p>
      </div>
    </div>
  );
}
