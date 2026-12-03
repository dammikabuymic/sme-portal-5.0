import React from 'react';
import {
  Download,
  FileText,
  AlertCircle,
  Clock
} from 'lucide-react';
import { downloadProtectedReceipt } from '../../../../hooks/useAuthorizedReceiptUrl';
import { handleImageFallbackError } from '../../../../utils/lowBandwidthHelper';

interface BankSlipPreviewPaneProps {
  orderId: string;
  rawUrl?: string;
  resolvedUrl?: string | null;
  isPurged: boolean;
  isRetentionExpired: boolean;
  isLoading: boolean;
  hasError: boolean;
  errorMessage?: string | null;
  isPdf: boolean;
  zoomScale: number;
  onRetry: () => void;
}

export const BankSlipPreviewPane: React.FC<BankSlipPreviewPaneProps> = ({
  orderId,
  rawUrl,
  resolvedUrl,
  isPurged,
  isRetentionExpired,
  isLoading,
  hasError,
  errorMessage,
  isPdf,
  zoomScale,
  onRetry
}) => (
  <div className="lg:col-span-7 bg-slate-950/95 p-4 flex flex-col items-center justify-center relative overflow-auto min-h-[300px]">
    {isPurged || isRetentionExpired ? (
      <div className="bg-amber-950/90 border border-amber-700/70 p-6 rounded-2xl max-w-md text-center space-y-2.5 text-amber-100">
        <Clock className="w-9 h-9 text-amber-400 mx-auto" />
        <p className="font-bold text-sm text-amber-200">Purged after 7-day retention window</p>
        <p className="text-xs text-amber-300/90 leading-relaxed">
          The bank receipt binary was automatically destroyed 7 UTC days after payment verification &amp; completion per financial data retention policy. All audit metadata remains preserved on the right panel.
        </p>
      </div>
    ) : !rawUrl ? (
      <div className="text-slate-400 text-center space-y-2">
        <FileText className="w-10 h-10 mx-auto opacity-50" />
        <p className="font-semibold">No bank deposit slip attachment found.</p>
      </div>
    ) : isLoading ? (
      <div className="flex flex-col items-center justify-center text-white space-y-2">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-mono">Streaming authenticated receipt from secure proxy...</p>
      </div>
    ) : hasError ? (
      <div className="bg-amber-50 border border-amber-200 p-6 rounded-2xl max-w-md text-center space-y-3 text-amber-900">
        <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
        <p className="font-bold">Unable to load secure receipt preview</p>
        {errorMessage && <p className="text-[11px] text-amber-800">{errorMessage}</p>}
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={onRetry}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition border-0 cursor-pointer"
          >
            Retry Preview
          </button>
          <button
            type="button"
            onClick={() => void downloadProtectedReceipt(rawUrl, `Deposit_Receipt_${orderId}${isPdf ? '.pdf' : '.png'}`)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs transition border-0 cursor-pointer flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Download Receipt
          </button>
        </div>
      </div>
    ) : resolvedUrl ? (
      isPdf ? (
        <div className="w-full h-full min-h-[380px] flex flex-col gap-3">
          <iframe
            src={resolvedUrl}
            title={`PDF Receipt ${orderId}`}
            className="w-full flex-1 rounded-xl border border-slate-700 bg-white"
          />
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => void downloadProtectedReceipt(rawUrl, `Deposit_Receipt_${orderId}.pdf`)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 border-0 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Download PDF Document
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-between gap-3">
          <div className="flex-1 w-full overflow-auto flex items-center justify-center p-2">
            <img
              src={resolvedUrl}
              alt={`Bank Slip Order #${orderId}`}
              style={{
                transform: `scale(${zoomScale})`,
                transformOrigin: 'center center',
                transition: 'transform 0.15s ease-out'
              }}
              referrerPolicy="no-referrer"
              onError={handleImageFallbackError}
              className="max-h-[66vh] w-auto object-contain rounded shadow-lg bg-white"
            />
          </div>
          <button
            type="button"
            onClick={() => void downloadProtectedReceipt(rawUrl, `Deposit_Receipt_${orderId}.png`)}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 border-0 cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5" /> Download Slip Image
          </button>
        </div>
      )
    ) : null}
  </div>
);
