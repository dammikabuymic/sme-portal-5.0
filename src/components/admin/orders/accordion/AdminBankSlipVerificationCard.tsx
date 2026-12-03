import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Clock,
  ShieldCheck,
  MessageCircle
} from 'lucide-react';
import { StoreDatabase, Order, BankSlipDetails } from '../../../../types';
import { BankSlipLightboxModal } from './BankSlipLightboxModal';
import { ManualBankSlipEditor } from './ManualBankSlipEditor';
import { BankSlipDetailsSummaryCard } from './BankSlipDetailsSummaryCard';
import { UploadedSlipMeta } from '../../../cart/BankSlipUploader';
import { useAuthorizedReceiptUrl } from '../../../../hooks/useAuthorizedReceiptUrl';
import { isPdfFile, isReceiptRetentionExpired } from '../../../../utils/bankSlipUrlHelper';
import { registerBankSlipApi } from '../../../../services/bankSlipClientService';

interface AdminBankSlipVerificationCardProps {
  db: StoreDatabase;
  o: Order;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  handleStatusTransition: (
    order: Order,
    nextFulfillmentStatus: Order['fulfillment_status'],
    nextStatus: Order['status'],
    logNote: string
  ) => Promise<void>;
}

export const AdminBankSlipVerificationCard: React.FC<AdminBankSlipVerificationCardProps> = ({
  db,
  o,
  onSaveDb,
  triggerStatus,
  handleStatusTransition
}) => {
  const [showLightbox, setShowLightbox] = useState(false);
  const [isEditingSlip, setIsEditingSlip] = useState(false);
  const [manualSlipUrl, setManualSlipUrl] = useState(o.bankSlipUrl || '');
  const [manualSlipMeta, setManualSlipMeta] = useState<UploadedSlipMeta | null>(null);
  const [referenceNo, setReferenceNo] = useState<string>(o.bankSlipDetails?.referenceNo || o.id);
  const [depositorName, setDepositorName] = useState<string>(o.bankSlipDetails?.depositorName || o.customerName || '');
  const [depositAmount, setDepositAmount] = useState<number>(o.bankSlipDetails?.depositAmount || o.total);
  const [depositDate, setDepositDate] = useState<string>(
    o.bankSlipDetails?.depositDate || (o.bankSlipUploadedAt ? o.bankSlipUploadedAt.split('T')[0] : new Date().toISOString().split('T')[0])
  );
  const [bankName, setBankName] = useState<string>(o.bankSlipDetails?.bankName || 'Commercial Bank');
  const [branchName, setBranchName] = useState<string>(o.bankSlipDetails?.branchName || '');
  const [isSavingManual, setIsSavingManual] = useState(false);

  const payStatusRaw = String(o.payment_status || (o.bankSlipUrl ? 'SLIP_SUBMITTED' : 'pending'));
  const payUpper = payStatusRaw.toUpperCase();
  const isVerified = payUpper === 'PAID' || payUpper === 'VERIFIED' || payUpper === 'COMPLETED';
  const isRejected = payUpper === 'REJECTED';
  const isPurged = isReceiptRetentionExpired(o.bankSlipUrl, o.bankSlipDetails?.receiptDeletionStatus);
  const hasSlip = Boolean(o.bankSlipUrl) && !isPurged;
  const isPdf = isPdfFile(o.bankSlipDetails?.fileMimeType, o.bankSlipUrl);

  const { resolvedUrl: authorizedThumbUrl } = useAuthorizedReceiptUrl(
    hasSlip && !isPdf ? o.bankSlipUrl : undefined
  );

  const recordedAmount = o.bankSlipDetails?.depositAmount ?? (hasSlip ? o.total : 0);
  const diffAmount = recordedAmount - o.total;
  const isExactMatch = Math.abs(diffAmount) < 0.01;

  const handleOrderUpdated = async (patch: Partial<Order>, verificationInfo?: any) => {
    const updatedOrders = (db.orders || []).map(ord => {
      if (ord.id === o.id) {
        return { ...ord, ...patch } as Order;
      }
      return ord;
    });
    onSaveDb({ ...db, orders: updatedOrders });

    if (verificationInfo) {
      await handleStatusTransition(
        o,
        (verificationInfo.fulfillmentStatus as any) || 'payment_verified',
        'processing',
        `Admin verified bank deposit slip (${verificationInfo.receiptNumber || ''}). Payment confirmed for LKR ${o.total.toLocaleString()}.`
      );
      triggerStatus(`Bank payment verified for Order ${o.id}`, 'success');
    } else if (patch.payment_status === 'REJECTED') {
      triggerStatus(`Bank deposit slip rejected for Order ${o.id}`, 'error');
    } else {
      triggerStatus(`Reconciliation updated for Order ${o.id}`, 'success');
    }
  };

  const handleSaveManualSlip = async () => {
    if (!manualSlipUrl || manualSlipUrl.startsWith('data:')) {
      triggerStatus('Please attach and finish uploading a valid PNG, JPG, or PDF bank slip first', 'error');
      return;
    }

    setIsSavingManual(true);
    try {
      const regRes = await registerBankSlipApi({
        orderId: o.id,
        uploadId: manualSlipMeta?.uploadId || undefined,
        referenceNo: (referenceNo || o.id).trim().toUpperCase(),
        amountLkr: Number(depositAmount),
        slipUrl: manualSlipUrl,
        cloudinaryPublicId: manualSlipMeta?.publicId,
        depositorName: depositorName.trim() || o.customerName || 'Customer',
        depositDate,
        bankName,
        branchName,
        fileHash: manualSlipMeta?.fileHash,
        resourceType: manualSlipMeta?.resourceType,
        format: manualSlipMeta?.format,
        originalFilename: manualSlipMeta?.originalFilename,
        fileMimeType: manualSlipMeta?.fileMimeType
      });

      const details: BankSlipDetails = {
        depositDate,
        depositAmount: Number(depositAmount),
        bankName,
        branchName,
        referenceNo: regRes.referenceNo || referenceNo.trim().toUpperCase(),
        depositorName: depositorName.trim() || o.customerName,
        slipId: regRes.slipId,
        uploadId: manualSlipMeta?.uploadId || undefined,
        cloudinaryPublicId: manualSlipMeta?.publicId,
        fileHash: manualSlipMeta?.fileHash,
        resourceType: manualSlipMeta?.resourceType,
        format: manualSlipMeta?.format,
        originalFilename: manualSlipMeta?.originalFilename,
        fileMimeType: manualSlipMeta?.fileMimeType,
        isStatementMatched: false
      };

      const updatedOrders = (db.orders || []).map(ord => {
        if (ord.id === o.id) {
          return {
            ...ord,
            bankSlipUrl: manualSlipUrl,
            bankSlipTiming: 'now',
            bankSlipUploadedAt: new Date().toISOString(),
            bankSlipDetails: details,
            payment_status: 'SLIP_SUBMITTED'
          } as Order;
        }
        return ord;
      });

      onSaveDb({ ...db, orders: updatedOrders });
      setIsEditingSlip(false);
      triggerStatus(`Bank slip saved for Order ${o.id}`, 'success');
    } catch (err: any) {
      triggerStatus(err?.message || 'Failed to save bank slip', 'error');
    } finally {
      setIsSavingManual(false);
    }
  };

  const cleanPhone = (o.customerPhone || '').replace(/[^0-9]/g, '');
  const bankAccount = db.config?.bankAccounts && db.config.bankAccounts[0];
  const reminderMessage = `Hello ${o.customerName}, regarding your Order #${o.id} of LKR ${o.total.toLocaleString()}: please complete your bank transfer to our ${bankAccount?.bankName || 'Commercial Bank'} Account #${bankAccount?.accountNo || '1000 2938 4821'} and reply with your deposit slip so we can dispatch your goods. Thank you!`;

  return (
    <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3 font-sans text-xs">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
              <span>Bank Transfer Payment Reconciliation</span>
              {isVerified ? (
                <span className="bg-emerald-100 text-emerald-800 font-black text-[10px] px-2 py-0.5 rounded-full flex items-center gap-0.5">
                  <CheckCircle2 className="w-3 h-3" /> Verified
                </span>
              ) : isRejected ? (
                <span className="bg-rose-100 text-rose-800 font-black text-[10px] px-2 py-0.5 rounded-full flex items-center gap-0.5">
                  <AlertTriangle className="w-3 h-3" /> Rejected
                </span>
              ) : hasSlip ? (
                <span className="bg-purple-100 text-purple-800 font-black text-[10px] px-2 py-0.5 rounded-full flex items-center gap-0.5">
                  <Clock className="w-3 h-3" /> Slip Awaiting Verification
                </span>
              ) : (
                <span className="bg-amber-100 text-amber-800 font-black text-[10px] px-2 py-0.5 rounded-full flex items-center gap-0.5">
                  <AlertTriangle className="w-3 h-3" /> {isPurged ? 'Purged After Retention' : 'Slip Pending'}
                </span>
              )}
            </h4>
            <p className="text-[10px] text-slate-500">
              Cross-verify receipt document against bank statement before authorizing fulfillment.
            </p>
          </div>
        </div>

        {/* Verification Summary Chip */}
        <div className="flex items-center gap-2">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block">Order Total</span>
            <span className="font-black text-slate-900 text-xs">
              LKR {o.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>

          {(hasSlip || isPurged) && o.bankSlipDetails?.depositAmount && (
            <div className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${
              isExactMatch
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : diffAmount < 0
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-sky-50 border-sky-200 text-sky-800'
            }`}>
              {isExactMatch ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Exact Value Match</span>
                </>
              ) : diffAmount < 0 ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                  <span>Short by LKR {Math.abs(diffAmount).toLocaleString()}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
                  <span>Overpaid LKR {diffAmount.toLocaleString()}</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {(hasSlip || isPurged) && !isEditingSlip ? (
        <BankSlipDetailsSummaryCard
          o={o}
          isPurged={isPurged}
          isPdf={isPdf}
          isVerified={isVerified}
          isRejected={isRejected}
          recordedAmount={recordedAmount}
          authorizedThumbUrl={authorizedThumbUrl}
          onOpenLightbox={() => setShowLightbox(true)}
          onEditSlip={() => {
            setManualSlipUrl(o.bankSlipUrl || '');
            setIsEditingSlip(true);
          }}
        />
      ) : (
        /* No Slip Yet OR Manual Editing Mode */
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-800">
                  {isEditingSlip ? 'Update Bank Slip on Customer Behalf' : 'Customer Selected "Will update bank slip later"'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {isEditingSlip
                    ? 'Attach or update the bank deposit receipt (PNG, JPG, PDF) and enter transaction reference.'
                    : 'The customer has not yet uploaded their bank deposit slip for this order.'}
                </p>
              </div>
            </div>

            {!isEditingSlip && (
              <div className="flex items-center gap-2">
                {cleanPhone && (
                  <a
                    href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(reminderMessage)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold hover:bg-emerald-100 transition flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>WhatsApp Reminder</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setIsEditingSlip(true)}
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition border-0 cursor-pointer flex items-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Attach Slip Now</span>
                </button>
              </div>
            )}
          </div>

          {isEditingSlip && (
            <ManualBankSlipEditor
              orderId={o.id}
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
              manualSlipUrl={manualSlipUrl}
              setManualSlipUrl={(url, meta) => {
                setManualSlipUrl(url);
                setManualSlipMeta(meta || null);
              }}
              isSaving={isSavingManual}
              onCancel={() => setIsEditingSlip(false)}
              onSave={() => void handleSaveManualSlip()}
            />
          )}
        </div>
      )}

      {/* Split-View Lightbox & Reconciliation Modal */}
      <BankSlipLightboxModal
        isOpen={showLightbox}
        order={o}
        recordedAmount={recordedAmount}
        payStatus={payStatusRaw}
        onClose={() => setShowLightbox(false)}
        onOrderUpdated={(patch, info) => void handleOrderUpdated(patch, info)}
      />
    </div>
  );
};
