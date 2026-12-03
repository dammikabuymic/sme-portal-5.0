import React from 'react';
import {
  CheckCircle2,
  Printer,
  FileText,
  Download,
  MessageSquare,
  ArrowRight,
  Home,
  Copy,
  Check,
  ShieldCheck,
  Calendar,
  CreditCard,
  Sparkles
} from 'lucide-react';
import { Order } from '../../types';

interface InvoiceSuccessBannerProps {
  order: Order;
  paymentTitle: string;
  paymentSubtitle: string;
  copiedOrderId: boolean;
  onCopyOrderId: () => void;
  isOnlinePayment: boolean;
  isBankTransfer: boolean;
  isShippingEnabled: boolean;
  payAtVenueLabel: string;
  estDeliveryDate: string;
  issuedDateFormatted: string;
}

export const InvoiceSuccessBanner: React.FC<InvoiceSuccessBannerProps> = ({
  order,
  paymentTitle,
  paymentSubtitle,
  copiedOrderId,
  onCopyOrderId,
  isOnlinePayment,
  isBankTransfer,
  isShippingEnabled,
  payAtVenueLabel,
  estDeliveryDate,
  issuedDateFormatted
}) => (
  <div className="bg-emerald-800 text-white rounded-2xl p-6 sm:p-7 shadow-md border border-emerald-700 print:hidden relative overflow-hidden">
    <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
      <div className="flex items-start sm:items-center gap-4">
        <div className="w-13 h-13 rounded-2xl bg-emerald-900 border-2 border-emerald-500 flex items-center justify-center shrink-0 shadow-md">
          <CheckCircle2 className="w-8 h-8 text-white drop-shadow-xs" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 id="invoice-modal-title" className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {paymentTitle}
            </h2>
            <Sparkles className="w-4 h-4 text-emerald-200 hidden sm:inline-block" />
          </div>
          <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed max-w-xl">
            {paymentSubtitle}
          </p>
        </div>
      </div>

      <div className="bg-emerald-950 border border-emerald-600 rounded-xl p-3 text-left sm:text-right shrink-0 w-full sm:w-auto shadow-inner">
        <span className="text-[10px] text-emerald-200 font-bold uppercase tracking-wider block">
          Reference Code
        </span>
        <div className="flex items-center justify-between sm:justify-end gap-2 mt-0.5">
          <span className="font-mono font-black text-white text-sm sm:text-base tracking-wider">
            {order.id}
          </span>
          <button
            type="button"
            onClick={onCopyOrderId}
            className="p-1.5 bg-emerald-900 hover:bg-emerald-800 rounded-lg text-emerald-200 hover:text-white transition cursor-pointer border border-emerald-700"
            title="Copy Order ID"
            aria-label="Copy Order ID"
          >
            {copiedOrderId ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
        {copiedOrderId && (
          <span className="text-[10px] text-emerald-300 font-semibold block sm:text-right">
            Copied to clipboard!
          </span>
        )}
      </div>
    </div>

    <div className="mt-5 pt-4 border-t border-emerald-700 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
      <div>
        <span className="text-[10px] text-emerald-200 font-medium block">Total Payable</span>
        <span className="font-mono font-bold text-white text-sm">
          Rs. {order.total.toLocaleString()}
        </span>
      </div>
      <div>
        <span className="text-[10px] text-emerald-200 font-medium block">Payment Status</span>
        <span className="font-bold text-emerald-100 flex items-center gap-1 mt-0.5">
          <CreditCard className="w-3.5 h-3.5 text-emerald-300" />
          {isOnlinePayment
            ? 'Paid & Verified'
            : isBankTransfer
            ? 'Slip Under Review'
            : (isShippingEnabled ? 'Pay on Delivery' : payAtVenueLabel)}
        </span>
      </div>
      <div>
        <span className="text-[10px] text-emerald-200 font-medium block">
          {isShippingEnabled ? 'Delivery Date' : 'Booking Issued Date'}
        </span>
        <span className="font-semibold text-white flex items-center gap-1 mt-0.5">
          <Calendar className="w-3.5 h-3.5 text-emerald-300" />
          {isShippingEnabled ? estDeliveryDate : issuedDateFormatted}
        </span>
      </div>
      <div>
        <span className="text-[10px] text-emerald-200 font-medium block">Security Check</span>
        <span className="font-semibold text-emerald-100 flex items-center gap-1 mt-0.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
          256-Bit Verified
        </span>
      </div>
    </div>
  </div>
);

interface InvoiceActionFooterProps {
  onPrint: () => void;
  onClose: () => void;
  onDownloadPdf: () => void;
  onDownloadInvoice: () => void;
  onSendSmsReceipt: () => void;
}

export const InvoiceActionFooter: React.FC<InvoiceActionFooterProps> = ({
  onPrint,
  onClose,
  onDownloadPdf,
  onDownloadInvoice,
  onSendSmsReceipt
}) => (
  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 print:hidden space-y-3">
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <button
        type="button"
        onClick={onPrint}
        id="invoice-print-btn"
        className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-xs py-3.5 rounded-xl transition shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer border-0"
      >
        <Printer className="w-4 h-4" />
        <span>Print Invoice</span>
      </button>

      <button
        type="button"
        onClick={onClose}
        id="invoice-return-home-btn"
        className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs py-3.5 rounded-xl transition shadow-sm flex items-center justify-center gap-2 cursor-pointer border-0"
      >
        <Home className="w-4 h-4" />
        <span>Return to Home</span>
      </button>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
      <button
        type="button"
        onClick={onDownloadPdf}
        id="invoice-download-pdf-btn"
        className="bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-900 dark:text-emerald-100 border border-emerald-300 dark:border-emerald-700 font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
      >
        <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
        <span>Download PDF</span>
      </button>

      <button
        type="button"
        onClick={onDownloadInvoice}
        id="invoice-download-btn"
        className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
      >
        <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
        <span>Download HTML</span>
      </button>

      <button
        type="button"
        onClick={onSendSmsReceipt}
        id="invoice-sms-btn"
        className="bg-amber-100 hover:bg-amber-200 dark:bg-amber-950 dark:hover:bg-amber-900 text-amber-900 dark:text-amber-100 border border-amber-300 dark:border-amber-700 font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        title="Send or share plaintext receipt via SMS or WhatsApp"
      >
        <MessageSquare className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
        <span>SMS / WhatsApp</span>
      </button>

      <button
        type="button"
        onClick={onClose}
        id="invoice-continue-bottom-btn"
        className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
      >
        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Continue Shopping</span>
      </button>
    </div>
  </div>
);
