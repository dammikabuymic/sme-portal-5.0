import React from 'react';
import { Clock, Eye, FileText, ShieldCheck, Upload } from 'lucide-react';
import { Order } from '../../../../types';
import { handleImageFallbackError } from '../../../../utils/lowBandwidthHelper';

interface BankSlipDetailsSummaryCardProps {
  o: Order;
  isPurged: boolean;
  isPdf: boolean;
  isVerified: boolean;
  isRejected: boolean;
  recordedAmount: number;
  authorizedThumbUrl?: string;
  onOpenLightbox: () => void;
  onEditSlip: () => void;
}

export const BankSlipDetailsSummaryCard: React.FC<BankSlipDetailsSummaryCardProps> = ({
  o,
  isPurged,
  isPdf,
  isVerified,
  isRejected,
  recordedAmount,
  authorizedThumbUrl,
  onOpenLightbox,
  onEditSlip
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {/* Protected Slip Thumbnail / Purged Banner */}
      <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-col items-center justify-center text-center">
        {isPurged ? (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 space-y-1.5 w-full">
            <Clock className="w-8 h-8 text-amber-600 mx-auto" />
            <p className="font-bold text-[11px]">Purged after 7-day retention window</p>
            <button
              type="button"
              onClick={onOpenLightbox}
              className="mt-1 px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] rounded-lg border-0 cursor-pointer"
            >
              View Audit & Reconciliation Log
            </button>
          </div>
        ) : isPdf ? (
          <div className="p-4 flex flex-col items-center">
            <FileText className="w-12 h-12 text-rose-500 mb-1" />
            <span className="font-bold text-[11px] text-slate-700">PDF Bank Document</span>
            <button
              type="button"
              onClick={onOpenLightbox}
              className="mt-2 px-3 py-1.5 bg-slate-900 text-white font-bold text-[10px] rounded-lg hover:bg-slate-800 transition flex items-center gap-1 border-0 cursor-pointer"
            >
              <Eye className="w-3 h-3" /> Open & Reconcile PDF
            </button>
          </div>
        ) : (
          <div className="relative group w-full flex flex-col items-center">
            <div
              onClick={onOpenLightbox}
              className="relative w-full h-36 bg-slate-100 rounded-lg overflow-hidden cursor-pointer border border-slate-200 flex items-center justify-center"
            >
              {authorizedThumbUrl ? (
                <img
                  src={authorizedThumbUrl}
                  alt="Customer Bank Deposit Slip"
                  className="w-full h-full object-contain hover:scale-105 transition-transform duration-200"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                />
              ) : (
                <span className="text-[11px] text-slate-400 font-mono">Loading preview...</span>
              )}
              <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-bold text-xs gap-1">
                <Eye className="w-4 h-4" /> Inspect & Reconcile
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenLightbox}
              className="mt-2 text-purple-700 font-bold text-[11px] hover:underline flex items-center gap-1 border-0 bg-transparent cursor-pointer"
            >
              <Eye className="w-3 h-3" /> Open Reconciliation Workbench
            </button>
          </div>
        )}
      </div>

      {/* Slip Extracted Details */}
      <div className="md:col-span-2 bg-white p-3 rounded-xl border border-slate-200 flex flex-col justify-between">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
          <div>
            <span className="text-slate-400 block">Deposit Amount</span>
            <span className="font-mono font-black text-slate-900 text-xs">
              LKR {recordedAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block">Bank Ref No</span>
            <span className="font-mono font-bold text-slate-800 break-all">
              {o.bankSlipDetails?.referenceNo || o.id}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Deposit Date</span>
            <span className="font-mono font-bold text-slate-800">
              {o.bankSlipDetails?.depositDate || 'N/A'}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block">Deposited Bank</span>
            <span className="font-bold text-slate-800 break-words">
              {o.bankSlipDetails?.bankName || 'Commercial Bank'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Statement Match</span>
            <span className={`font-bold ${o.bankSlipDetails?.isStatementMatched ? 'text-emerald-700' : 'text-amber-700'}`}>
              {o.bankSlipDetails?.isStatementMatched ? 'Confirmed' : 'Pending Check'}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block">Receipt No</span>
            <span className="font-mono font-bold text-slate-700 break-all">
              {o.bankSlipDetails?.receiptNumber || 'Pending'}
            </span>
          </div>
        </div>

        {isRejected && o.bankSlipDetails?.rejectionReason && (
          <div className="mt-2 p-2 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-rose-800">
            <strong>Rejection Reason:</strong> {o.bankSlipDetails.rejectionReason}
          </div>
        )}

        {/* Reconciliation Actions */}
        <div className="pt-3 mt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          {!isVerified && !isPurged && (
            <button
              type="button"
              onClick={onEditSlip}
              className="px-2.5 py-1 text-[11px] text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg font-bold transition border-0 cursor-pointer flex items-center gap-1"
            >
              <Upload className="w-3 h-3" /> Replace Slip
            </button>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onOpenLightbox}
              className={`px-3 py-1.5 font-black text-xs rounded-lg transition border-0 cursor-pointer flex items-center gap-1.5 shadow-xs ${
                isVerified
                  ? 'bg-slate-800 hover:bg-slate-900 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isVerified ? 'Inspect Verified Record' : 'Reconcile & Verify Payment'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
