import React from 'react';
import { ArrowRightLeft, AlertTriangle, CheckCircle2, MessageSquare, Mail, Bell } from 'lucide-react';

interface FinancialAdjustmentReportProps {
  isAdditionalRequired: boolean;
  isExcessRefund: boolean;
  initialTotal: number;
  currentCalculatedTotal: number;
  adjustmentDelta: number;
  getWhatsAppLink: () => string;
  getEmailMailto: () => string;
  pushNotificationToDashboard: () => void;
}

export const FinancialAdjustmentReport: React.FC<FinancialAdjustmentReportProps> = ({
  isAdditionalRequired,
  isExcessRefund,
  initialTotal,
  currentCalculatedTotal,
  adjustmentDelta,
  getWhatsAppLink,
  getEmailMailto,
  pushNotificationToDashboard
}) => {
  return (
    <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-3.5 border border-slate-800 shadow-md text-left font-sans">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <ArrowRightLeft className="w-4 h-4 text-emerald-400 shrink-0" />
          <h5 className="text-xs font-black uppercase tracking-wider text-slate-200">
            Financial Payment Adjustment Report
          </h5>
        </div>
        
        {/* Status Badge */}
        {isAdditionalRequired ? (
          <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-amber-400" /> Additional Payment Due
          </span>
        ) : isExcessRefund ? (
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Excess Payment Refund Owed
          </span>
        ) : (
          <span className="bg-slate-800 text-slate-400 text-[9px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider">
            Balanced Invoice (No Delta)
          </span>
        )}
      </div>

      {/* Financial Figures Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
        <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60">
          <span className="text-[9px] font-extrabold text-slate-400 uppercase block">Original Total</span>
          <span className="text-xs font-mono font-bold text-slate-300 mt-0.5 block">LKR {initialTotal.toLocaleString()}</span>
        </div>
        <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60">
          <span className="text-[9px] font-extrabold text-slate-400 uppercase block">Revised Total</span>
          <span className="text-xs font-mono font-bold text-emerald-400 mt-0.5 block">LKR {currentCalculatedTotal.toLocaleString()}</span>
        </div>
        <div className={`p-2.5 rounded-xl border ${
          isAdditionalRequired ? 'bg-amber-950/40 border-amber-700/50 text-amber-300' :
          isExcessRefund ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300' :
          'bg-slate-800/80 border-slate-700/60 text-slate-300'
        }`}>
          <span className="text-[9px] font-extrabold uppercase block opacity-80">
            {isAdditionalRequired ? 'Additional Due' : isExcessRefund ? 'Excess Refund' : 'Net Delta'}
          </span>
          <span className="text-xs font-mono font-black mt-0.5 block">
            {isAdditionalRequired ? `+ LKR ${adjustmentDelta.toLocaleString()}` :
             isExcessRefund ? `- LKR ${Math.abs(adjustmentDelta).toLocaleString()}` :
             'LKR 0'}
          </span>
        </div>
      </div>

      {/* DIRECT CUSTOMER COMMUNICATION ACTIONS */}
      <div className="pt-2 border-t border-slate-800">
        <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
          Communicate Adjustment Direct to Customer:
        </p>
        <div className="flex flex-wrap items-center gap-2">
          
          {/* WhatsApp Direct Link */}
          <a
            href={getWhatsAppLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer no-underline"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Send via WhatsApp Direct</span>
          </a>

          {/* Email Direct Link */}
          <a
            href={getEmailMailto()}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer no-underline"
          >
            <Mail className="w-3.5 h-3.5 text-sky-400" />
            <span>Send Email Notice</span>
          </a>

          {/* User Dashboard Direct Notice */}
          <button
            type="button"
            onClick={pushNotificationToDashboard}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Push to User Dashboard</span>
          </button>

        </div>
      </div>
    </div>
  );
};
