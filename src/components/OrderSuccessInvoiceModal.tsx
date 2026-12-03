import React, { useState, useEffect } from 'react';
import {
  X,
  MapPin,
  Phone,
  Mail
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Order, StoreDatabase } from '../types';
import { formatPlaintextSmsOrder } from '../utils/lowBandwidthHelper';
import { generateInvoiceHtml } from './invoice/InvoiceHtmlGenerator';
import { InvoiceBankTransferBox } from './invoice/InvoiceBankTransferBox';
import { InvoicePrintStyles } from './invoice/InvoicePrintStyles';
import { InvoiceItemsAndTotals } from './invoice/InvoiceItemsAndTotals';
import { InvoiceTrackingPanel } from './invoice/InvoiceTrackingPanel';
import { InvoiceSuccessBanner, InvoiceActionFooter } from './invoice/InvoiceModalSections';
import { isShippingLogisticsEnabled, getFulfillmentLabels } from '../utils/industry/storefrontModeHelper';

interface OrderSuccessInvoiceModalProps {
  order: Order;
  db: StoreDatabase;
  onClose: () => void;
  primaryColor?: string;
  layout?: string;
}

export default function OrderSuccessInvoiceModal({
  order,
  db,
  onClose,
  primaryColor = '#047857'
}: OrderSuccessInvoiceModalProps) {
  const [copiedBank, setCopiedBank] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [showFullTracking, setShowFullTracking] = useState(false);

  const resolveLocal = (val: any): string => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    return val.en || val.si || val.ta || '';
  };

  const resolvedTitle = resolveLocal(db.config?.title) || 'Storefront';
  const resolvedTagline = resolveLocal(db.config?.tagline) || 'Verified Direct Storefront';
  const brandInitials = (() => {
    const parts = resolvedTitle.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return resolvedTitle.substring(0, 2).toUpperCase() || 'ST';
  })();

  const primaryBank = db.config?.bankAccounts && db.config.bankAccounts.length > 0
    ? db.config.bankAccounts[0]
    : {
        bankName: 'Bank of Ceylon (BOC)',
        accountNo: '884392812',
        holderName: `${resolvedTitle} Pvt Ltd`
      };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = origOverflow;
    };
  }, [onClose]);

  const handlePrint = () => {
    window.print();
  };

  const handleSendSmsReceipt = () => {
    const storeTitle = resolvedTitle;
    const msg = formatPlaintextSmsOrder(order, storeTitle);
    const triggerWa = (text: string) => {
      const link = document.createElement('a');
      link.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    };

    if (navigator.share) {
      navigator.share({ title: `Order #${order.id} Receipt`, text: msg }).catch(() => {
        triggerWa(msg);
      });
    } else {
      triggerWa(msg);
    }
  };

  const copyBankDetails = () => {
    const text = `🏦 Bank Transfer Details:\nBank: ${primaryBank.bankName}\nAccount No: ${primaryBank.accountNo}\nAccount Holder: ${primaryBank.holderName}\nAmount to Transfer: Rs. ${order.total.toLocaleString()}`;
    navigator.clipboard.writeText(text);
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 2000);
  };

  const copyOrderId = () => {
    navigator.clipboard.writeText(order.id);
    setCopiedOrderId(true);
    setTimeout(() => setCopiedOrderId(false), 2000);
  };

  const handleDownloadInvoice = () => {
    const htmlContent = generateInvoiceHtml(order, db, primaryColor, primaryBank, resolveLocal);
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Invoice-${order.id}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = async () => {
    try {
      const element = document.getElementById('invoice-print-area');
      if (!element) return;

      const isDark = document.documentElement.classList.contains('dark');
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        onclone: (clonedDoc) => {
          const clonedArea = clonedDoc.getElementById('invoice-print-area');
          if (clonedArea) {
            clonedArea.style.maxHeight = 'none';
            clonedArea.style.overflow = 'visible';
          }
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`Invoice-${order.id}.pdf`);
    } catch (err) {
      console.error('PDF export failed, falling back to HTML download:', err);
      handleDownloadInvoice();
    }
  };

  const isShippingEnabled = isShippingLogisticsEnabled(db.config);
  const fulfillmentLabels = getFulfillmentLabels(db.config?.industry || db.config?.industrySector, isShippingEnabled);
  const isOnlinePayment = order.paymentMethod === 'card';
  const isBankTransfer = order.paymentMethod === 'bank_transfer';

  const paymentTitle = isOnlinePayment
    ? (isShippingEnabled ? 'Payment Confirmed & Order Placed!' : 'Payment Confirmed & Reservation Booked!')
    : isBankTransfer
    ? (order.bankSlipUrl
      ? (isShippingEnabled ? 'Order Placed & Payment Slip Submitted!' : 'Reservation Placed & Payment Slip Submitted!')
      : (isShippingEnabled ? 'Order Placed • Bank Transfer' : 'Reservation Placed • Bank Transfer'))
    : (isShippingEnabled ? 'Order Confirmed • Cash on Delivery' : `Reservation Confirmed • ${fulfillmentLabels.payAtVenueLabel}`);

  const paymentSubtitle = isOnlinePayment
    ? `Your online transaction has been verified. Thank you for ${isShippingEnabled ? 'shopping' : 'booking'} with ${resolvedTitle}.`
    : isBankTransfer
    ? (order.bankSlipUrl
      ? 'We have received your payment deposit receipt. Our finance team will verify it shortly.'
      : (isShippingEnabled
        ? 'Please remit the grand total to our official corporate account below to dispatch your order.'
        : 'Please remit the grand total to our corporate account below to confirm your reserved slot.'))
    : (isShippingEnabled
      ? 'Your order is confirmed. Please have the cash amount ready upon delivery.'
      : `Your reservation is confirmed (${fulfillmentLabels.payAtVenueLabel}).`);

  const estDeliveryDate = new Date(new Date(order.createdAt).getTime() + (3 * 24 * 60 * 60 * 1000)).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  const issuedDateFormatted = new Date(order.createdAt).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div
      id="invoice-print-area-wrapper"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[60] overflow-y-auto bg-slate-200 dark:bg-[#0b1120] flex justify-center py-3 px-2 sm:py-6 sm:px-6 print:p-0 print:bg-white print:block print:relative"
    >
      <InvoicePrintStyles />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-modal-title"
        id="invoice-print-area"
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-300 dark:border-slate-700 relative my-auto animate-fade-in print:shadow-none print:border-none print:rounded-none print:w-full print:max-w-full print:bg-white print:text-black"
      >
        <div className="h-2 rounded-t-2xl print:hidden transition-colors" style={{ backgroundColor: primaryColor }} />

        <button
          id="invoice-modal-close-top"
          onClick={onClose}
          aria-label="Close invoice dialog"
          className="absolute top-4 right-4 p-2 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition print:hidden cursor-pointer z-20 focus-visible:ring-2 focus-visible:ring-emerald-500"
          title="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-4 sm:p-6 md:p-8 space-y-6 max-h-none!">
          <InvoiceSuccessBanner
            order={order}
            paymentTitle={paymentTitle}
            paymentSubtitle={paymentSubtitle}
            copiedOrderId={copiedOrderId}
            onCopyOrderId={copyOrderId}
            isOnlinePayment={isOnlinePayment}
            isBankTransfer={isBankTransfer}
            isShippingEnabled={isShippingEnabled}
            payAtVenueLabel={fulfillmentLabels.payAtVenueLabel}
            estDeliveryDate={estDeliveryDate}
            issuedDateFormatted={issuedDateFormatted}
          />

          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
            <div>
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-base shadow-sm"
                  style={{ backgroundColor: primaryColor }}
                >
                  {brandInitials}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                    {resolvedTitle}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                    {resolvedTagline}
                  </p>
                </div>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-3 space-y-1">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{db.config.contactAddress || 'Colombo, Sri Lanka'}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{db.config.contactPhone || '+94 11 234 5678'}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{db.config.contactEmail || 'support@storefront.lk'}</span>
                </p>
              </div>
            </div>

            <div className="sm:text-right space-y-1">
              <h4 className="text-2xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">
                INVOICE
              </h4>
              <p className="text-xs font-mono text-slate-600 dark:text-slate-400">
                Invoice No: <strong className="text-slate-900 dark:text-slate-100">{order.id}</strong>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Date: {new Date(order.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                {isShippingEnabled ? `Est. Delivery: ${estDeliveryDate}` : `Booking Ref: ${order.id}`}
              </p>
              <div className="pt-1">
                <span className={`inline-block text-[11px] font-bold px-3 py-1 rounded-lg uppercase ${
                  isOnlinePayment
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                    : isBankTransfer
                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                    : 'bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-300 border border-blue-300 dark:border-blue-700'
                }`}>
                  {isOnlinePayment
                    ? 'Payment Confirmed'
                    : isBankTransfer
                    ? 'Bank Transfer • Verification'
                    : (isShippingEnabled ? 'Cash on Delivery' : fulfillmentLabels.payAtVenueLabel)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
            <div>
              <h5 className="text-[11px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <span>Customer / Bill To</span>
              </h5>
              <div className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">{order.customerName}</p>
                <p className="flex items-center gap-1 font-mono">
                  <Phone className="w-3 h-3 text-slate-400" />
                  <span>{order.customerPhone}</span>
                </p>
                <p className="flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" />
                  <span>{order.customerEmail}</span>
                </p>
              </div>
            </div>
            <div>
              <h5 className="text-[11px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <span>{isShippingEnabled ? 'Fulfillment & Delivery' : 'Service & Venue Arrangement'}</span>
              </h5>
              <div className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                <p className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                  {isShippingEnabled
                    ? (order.district === 'Store Pickup' ? '🏪 Self Collection (Click & Collect)' : '🚚 Home Courier Dispatch')
                    : (order.district === 'Store Pickup' || order.district === 'Pickup'
                        ? (fulfillmentLabels.primaryFulfillmentValue === 'pickup' ? fulfillmentLabels.primaryOptionLabel : fulfillmentLabels.secondaryOptionLabel)
                        : (fulfillmentLabels.primaryFulfillmentValue === 'delivery' ? fulfillmentLabels.primaryOptionLabel : fulfillmentLabels.secondaryOptionLabel))}
                </p>
                <p className="leading-relaxed text-slate-600 dark:text-slate-400">
                  {order.shippingAddress}
                </p>
                <div className="pt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Payment Mode:</span>
                  <strong className="text-slate-800 dark:text-slate-200 uppercase font-sans">
                    {order.paymentMethod.replace('_', ' ')}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <InvoiceItemsAndTotals order={order} resolveLocal={resolveLocal} />

          <InvoiceBankTransferBox
            primaryBank={primaryBank}
            copied={copiedBank}
            copyBankDetails={copyBankDetails}
            db={db}
            order={order}
          />

          <InvoiceTrackingPanel
            order={order}
            isOnlinePayment={isOnlinePayment}
            isBankTransfer={isBankTransfer}
            estDeliveryDate={estDeliveryDate}
            showFullTracking={showFullTracking}
            onToggleTracking={() => setShowFullTracking(prev => !prev)}
          />

          <InvoiceActionFooter
            onPrint={handlePrint}
            onClose={onClose}
            onDownloadPdf={handleDownloadPdf}
            onDownloadInvoice={handleDownloadInvoice}
            onSendSmsReceipt={handleSendSmsReceipt}
          />
        </div>
      </div>
    </div>
  );
}
