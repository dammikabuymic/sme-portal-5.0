import React, { useState, useEffect } from 'react';
import {
  X,
  Building2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Phone,
  ShieldCheck
} from 'lucide-react';
import { StoreDatabase, Order, BankSlipDetails } from '../../../types';
import { BankSlipUploader, UploadedSlipMeta } from '../../cart/BankSlipUploader';
import { getLocalDateString } from '../../../utils/orderUtils';
import { registerBankSlipApi } from '../../../services/bankSlipClientService';
import {
  CustomerBankSlipAccountsBox,
  CustomerBankSlipFormFields,
  CustomerBankSlipHistoryBox
} from './CustomerBankSlipInfoSections';

interface CustomerBankSlipModalProps {
  order: Order | null;
  db: StoreDatabase;
  isOpen: boolean;
  onClose: () => void;
  onSaveSlip: (updatedOrder: Order) => void;
}

export const CustomerBankSlipModal: React.FC<CustomerBankSlipModalProps> = ({
  order,
  db,
  isOpen,
  onClose,
  onSaveSlip
}) => {
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [slipUrl, setSlipUrl] = useState<string>(order?.bankSlipUrl || '');
  const [slipMeta, setSlipMeta] = useState<UploadedSlipMeta | null>(null);
  const [referenceNo, setReferenceNo] = useState<string>(
    order?.bankSlipDetails?.referenceNo || order?.id || ''
  );
  const [depositorName, setDepositorName] = useState<string>(
    order?.bankSlipDetails?.depositorName || order?.customerName || ''
  );
  const [depositDate, setDepositDate] = useState<string>(
    getLocalDateString(order?.bankSlipDetails?.depositDate)
  );
  const [depositAmount, setDepositAmount] = useState<number>(
    order?.bankSlipDetails?.depositAmount || order?.total || 0
  );
  const [bankName, setBankName] = useState<string>(
    order?.bankSlipDetails?.bankName || (db?.config?.bankAccounts && db.config.bankAccounts[0]?.bankName) || 'Commercial Bank'
  );
  const [branchName, setBranchName] = useState<string>(
    order?.bankSlipDetails?.branchName || ''
  );
  const [lastFourDigits, setLastFourDigits] = useState<string>(
    order?.bankSlipDetails?.lastFourDigits || ''
  );
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (order) {
      const isRejected = String(order.payment_status || '').toUpperCase() === 'REJECTED';
      setSlipUrl(isRejected ? '' : (order.bankSlipUrl || ''));
      setSlipMeta(null);
      setReferenceNo(isRejected ? '' : (order.bankSlipDetails?.referenceNo || order.id));
      setDepositorName(order.bankSlipDetails?.depositorName || order.customerName || '');
      setDepositDate(getLocalDateString(order.bankSlipDetails?.depositDate));
      setDepositAmount(order.total || order.bankSlipDetails?.depositAmount || 0);
      setBankName(order.bankSlipDetails?.bankName || (db?.config?.bankAccounts && db.config.bankAccounts[0]?.bankName) || 'Commercial Bank');
      setBranchName(order.bankSlipDetails?.branchName || '');
      setLastFourDigits(order.bankSlipDetails?.lastFourDigits || '');
      setErrorMsg('');
    }
  }, [order?.id, isOpen]);

  if (!isOpen || !order) return null;

  const isRejectedOrder = String(order.payment_status || '').toUpperCase() === 'REJECTED';
  const rejectionReason = order.bankSlipDetails?.rejectionReason;

  const bankAccounts = db.config?.bankAccounts && db.config.bankAccounts.length > 0
    ? db.config.bankAccounts.filter(b => b.active !== false)
    : [
        {
          id: 'b-default',
          bankName: 'Commercial Bank of Ceylon',
          branchName: 'Kollupitiya Branch',
          accountNo: '1000 2938 4821',
          holderName: (typeof db.config?.title === 'string' ? db.config.title : (db.config?.title?.en ? `${db.config.title.en} (Pvt) Ltd` : 'Storefront (Pvt) Ltd')),
          swiftCode: 'CCEYLKX',
          active: true
        }
      ];

  const contactPhone = db.config?.contactPhone || '+94 77 123 4567';
  const cleanPhone = contactPhone.replace(/[^0-9]/g, '');

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    if (id === 'ref') {
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } else {
      setCopiedAccount(id);
      setTimeout(() => setCopiedAccount(null), 2000);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!slipUrl || slipUrl.startsWith('data:')) {
      setErrorMsg('Please wait for your deposit slip PNG, JPG, or PDF to finish uploading securely.');
      return;
    }

    if (!referenceNo.trim() || referenceNo.trim().length < 2) {
      setErrorMsg('Please enter the Bank Transaction / Receipt Reference Number shown on your deposit slip.');
      return;
    }

    if (!depositorName.trim() || depositorName.trim().length < 2) {
      setErrorMsg('Please enter the depositor name.');
      return;
    }

    if (!depositAmount || depositAmount <= 0) {
      setErrorMsg('Please specify a valid deposited amount.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerBankSlipApi({
        orderId: order.id,
        uploadId: slipMeta?.uploadId || order.bankSlipDetails?.uploadId || undefined,
        referenceNo: referenceNo.trim().toUpperCase(),
        amountLkr: Number(depositAmount),
        slipUrl,
        cloudinaryPublicId: slipMeta?.publicId || order.bankSlipDetails?.cloudinaryPublicId,
        depositorName: depositorName.trim(),
        depositDate,
        bankName: bankName.trim(),
        branchName: branchName.trim(),
        lastFourDigits: lastFourDigits.slice(-4),
        fileHash: slipMeta?.fileHash || order.bankSlipDetails?.fileHash,
        resourceType: slipMeta?.resourceType || (order.bankSlipDetails?.resourceType as 'image' | 'raw'),
        format: slipMeta?.format || order.bankSlipDetails?.format,
        originalFilename: slipMeta?.originalFilename || order.bankSlipDetails?.originalFilename,
        fileMimeType: slipMeta?.fileMimeType || order.bankSlipDetails?.fileMimeType
      });

      const slipDetails: BankSlipDetails = {
        depositDate,
        depositAmount: Number(depositAmount),
        bankName: bankName.trim(),
        branchName: branchName.trim(),
        lastFourDigits: lastFourDigits.slice(-4),
        referenceNo: result.referenceNo || referenceNo.trim().toUpperCase(),
        depositorName: depositorName.trim(),
        slipId: result.slipId,
        uploadId: slipMeta?.uploadId || undefined,
        cloudinaryPublicId: slipMeta?.publicId,
        fileHash: slipMeta?.fileHash,
        resourceType: slipMeta?.resourceType,
        format: slipMeta?.format,
        originalFilename: slipMeta?.originalFilename,
        fileMimeType: slipMeta?.fileMimeType,
        isStatementMatched: false
      };

      const updatedOrder: Order = {
        ...order,
        bankSlipUrl: slipUrl,
        bankSlipTiming: 'now',
        bankSlipUploadedAt: new Date().toISOString(),
        bankSlipDetails: slipDetails,
        payment_status: 'SLIP_SUBMITTED'
      };

      onSaveSlip(updatedOrder);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to register bank slip. Please verify the reference number and amount.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="modal-container bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(90dvh,calc(100dvh-3rem))] my-auto">
        {/* Modal Header */}
        <div className="flex items-start sm:items-center justify-between gap-2 p-4 sm:p-5 border-b border-slate-100 bg-purple-50/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-slate-900 break-words">
                {isRejectedOrder
                  ? 'Re-submit Corrected Bank Slip'
                  : order.bankSlipUrl
                    ? 'Update Bank Deposit Slip'
                    : 'Upload Bank Deposit Slip'}
              </h3>
              <p className="text-[11px] font-mono text-purple-800 break-words">
                Order #{order.id} • Exact Total: LKR {order.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition border-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 flex-1 min-h-0 overflow-y-auto">
          <CustomerBankSlipAccountsBox
            orderId={order.id}
            isRejectedOrder={isRejectedOrder}
            rejectionReason={rejectionReason}
            bankAccounts={bankAccounts}
            copiedAccount={copiedAccount}
            copiedRef={copiedRef}
            onCopy={copyToClipboard}
          />

          <CustomerBankSlipFormFields
            referenceNo={referenceNo}
            setReferenceNo={setReferenceNo}
            depositorName={depositorName}
            setDepositorName={setDepositorName}
            depositDate={depositDate}
            setDepositDate={setDepositDate}
            depositAmount={depositAmount}
            setDepositAmount={setDepositAmount}
            bankName={bankName}
            setBankName={setBankName}
            branchName={branchName}
            setBranchName={setBranchName}
            lastFourDigits={lastFourDigits}
            setLastFourDigits={setLastFourDigits}
          />

          {/* Slip Uploader */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5 text-purple-600" />
              <span>Attach Bank Receipt / Transfer Slip (PNG, JPG, PDF) *</span>
            </label>

            <BankSlipUploader
              orderId={order.id}
              currentSlipUrl={slipUrl}
              fileMimeType={slipMeta?.fileMimeType || order.bankSlipDetails?.fileMimeType}
              originalFilename={slipMeta?.originalFilename || order.bankSlipDetails?.originalFilename}
              deletionStatus={order.bankSlipDetails?.receiptDeletionStatus}
              onSlipUploaded={(url, meta) => {
                setSlipUrl(url);
                setSlipMeta(meta || null);
                setErrorMsg('');
              }}
              onClearSlip={() => {
                setSlipUrl('');
                setSlipMeta(null);
              }}
            />
          </div>

          {order.bankSlipHistory && order.bankSlipHistory.length > 0 && (
            <CustomerBankSlipHistoryBox history={order.bankSlipHistory} />
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          {/* Policy info */}
          <div className="p-3 bg-purple-50 rounded-xl border border-purple-100 text-[11px] text-purple-900 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
            <p>
              Your deposit receipt is stored securely with SHA-256 verification and automatically purged 7 days after fulfillment completion.
            </p>
          </div>

          <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
            <span>Prefer to send via WhatsApp?</span>
            <a
              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hi, here is my bank slip for Order Ref: ${order.id}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
            >
              <Phone className="w-3 h-3" /> WhatsApp: {contactPhone}
            </a>
          </div>

          {/* Modal Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 transition border-0 cursor-pointer whitespace-normal break-words max-w-full"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !slipUrl || slipUrl.startsWith('data:')}
              className="flex-1 min-w-0 py-2.5 px-3 bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition border-0 cursor-pointer flex items-center justify-center gap-2 shadow-xs whitespace-normal break-words max-w-full"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Bank Slip for Verification'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
