import React, { useState, useEffect } from 'react';
import {
  Building2,
  Upload,
  Clock,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { StoreDatabase, BankSlipDetails } from '../../../types';
import { BankSlipUploader, UploadedSlipMeta } from '../BankSlipUploader';
import { getLocalDateString } from '../../../utils/orderUtils';
import { getFulfillmentLabels } from '../../../utils/industry/storefrontModeHelper';
import {
  MerchantBankAccountsCard,
  BankSlipDetailsFormCard,
  BankSlipLaterInstructionsBox
} from './BankSlipPaymentSubsections';

interface BankSlipPaymentSectionProps {
  db: StoreDatabase;
  grandTotal: number;
  bankSlipUrl?: string;
  onBankSlipUploaded?: (url: string, meta?: UploadedSlipMeta) => void;
  bankSlipTiming: 'now' | 'later';
  setBankSlipTiming: (timing: 'now' | 'later') => void;
  bankSlipDetails?: BankSlipDetails;
  setBankSlipDetails?: (details: BankSlipDetails) => void;
  referenceNo: string;
  isShippingEnabled?: boolean;
  industryId?: string;
}

export const BankSlipPaymentSection: React.FC<BankSlipPaymentSectionProps> = ({
  db,
  grandTotal,
  bankSlipUrl,
  onBankSlipUploaded,
  bankSlipTiming,
  setBankSlipTiming,
  bankSlipDetails,
  setBankSlipDetails,
  referenceNo,
  isShippingEnabled = true,
  industryId
}) => {
  const serviceLabels = getFulfillmentLabels(industryId, isShippingEnabled);
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Form states for bank slip data entry
  const [depositDate, setDepositDate] = useState<string>(() => {
    return getLocalDateString(bankSlipDetails?.depositDate);
  });
  const [depositAmount, setDepositAmount] = useState<number>(() => {
    return bankSlipDetails?.depositAmount || grandTotal;
  });
  const [bankName, setBankName] = useState<string>(() => {
    return bankSlipDetails?.bankName || (db.config?.bankAccounts && db.config.bankAccounts[0]?.bankName) || '';
  });
  const [branchName, setBranchName] = useState<string>(() => {
    return bankSlipDetails?.branchName || '';
  });
  const [lastFourDigits, setLastFourDigits] = useState<string>(() => {
    return bankSlipDetails?.lastFourDigits || '';
  });
  const [slipReferenceNo, setSlipReferenceNo] = useState<string>(() => {
    return bankSlipDetails?.referenceNo || '';
  });

  // Keep grandTotal synced if not edited
  useEffect(() => {
    if (!bankSlipDetails?.depositAmount && grandTotal > 0) {
      setDepositAmount(grandTotal);
    }
  }, [grandTotal, bankSlipDetails]);

  // Sync to parent when fields change
  useEffect(() => {
    if (setBankSlipDetails) {
      setBankSlipDetails({
        ...(bankSlipDetails || {}),
        depositDate,
        depositAmount: Number(depositAmount) || grandTotal,
        bankName,
        branchName,
        lastFourDigits: lastFourDigits.slice(-4),
        referenceNo: (slipReferenceNo || referenceNo).trim().toUpperCase()
      });
    }
  }, [depositDate, depositAmount, bankName, branchName, lastFourDigits, slipReferenceNo, referenceNo, grandTotal, setBankSlipDetails]);

  const bankAccounts = db.config?.bankAccounts && db.config.bankAccounts.length > 0
    ? db.config.bankAccounts.filter(b => b.active !== false)
    : [];

  const contactEmail = db.config?.contactEmail || (db.config as any)?.email || '';
  const contactPhone = db.config?.contactPhone || (db.config as any)?.phone || '';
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

  return (
    <div className="space-y-4 p-4 rounded-2xl bg-purple-50/60 border border-purple-200/80 text-left">
      {/* Timing Mode Switcher */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-black text-purple-950 uppercase tracking-wider flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-purple-700" />
            <span>Direct Bank Transfer Options</span>
          </label>
          <span className="text-[10px] font-bold text-purple-700 bg-purple-100/90 px-2 py-0.5 rounded-full">
            Payment Verification
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            id="slip-timing-now-btn"
            onClick={() => setBankSlipTiming('now')}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              bankSlipTiming === 'now'
                ? 'bg-white border-purple-600 shadow-xs ring-1 ring-purple-600'
                : 'bg-white/60 hover:bg-white border-purple-200/90 text-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-purple-600" />
                <span>Will update slip now</span>
              </span>
              {bankSlipTiming === 'now' && (
                <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />
              )}
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Attach receipt image now for immediate admin verification.
            </p>
          </button>

          <button
            type="button"
            id="slip-timing-later-btn"
            onClick={() => setBankSlipTiming('later')}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              bankSlipTiming === 'later'
                ? 'bg-white border-purple-600 shadow-xs ring-1 ring-purple-600'
                : 'bg-white/60 hover:bg-white border-purple-200/90 text-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Will update slip later</span>
              </span>
              {bankSlipTiming === 'later' && (
                <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />
              )}
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              {isShippingEnabled
                ? 'Confirm order now; transfer & upload slip within 24 hours.'
                : 'Confirm reservation now; transfer & upload deposit slip within 24 hours.'}
            </p>
          </button>
        </div>
      </div>

      <MerchantBankAccountsCard
        bankAccounts={bankAccounts}
        grandTotal={grandTotal}
        referenceNo={referenceNo}
        copiedAccount={copiedAccount}
        copiedRef={copiedRef}
        onCopy={copyToClipboard}
      />

      {/* Conditional Branching based on timing selection */}
      {bankSlipTiming === 'now' ? (
        <div className="space-y-3.5 animate-in fade-in">
          {/* Admin Verification Notice */}
          <div className="p-3 bg-purple-100/60 border border-purple-200 rounded-xl text-xs text-purple-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-bold block text-purple-950">Bank Statement Reconciliation Policy:</span>
              <span>
                {isShippingEnabled
                  ? `Our administrative accounts desk will verify your uploaded bank slip and reference details against the bank statement and order value (LKR ${grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}) before dispatching items.`
                  : serviceLabels.bankSlipReconcileNotice}
              </span>
            </div>
          </div>

          <BankSlipDetailsFormCard
            depositDate={depositDate}
            setDepositDate={setDepositDate}
            depositAmount={depositAmount}
            setDepositAmount={setDepositAmount}
            bankName={bankName}
            setBankName={setBankName}
            branchName={branchName}
            setBranchName={setBranchName}
            slipReferenceNo={slipReferenceNo}
            setSlipReferenceNo={setSlipReferenceNo}
            lastFourDigits={lastFourDigits}
            setLastFourDigits={setLastFourDigits}
          />

          {/* Slip Image Uploader */}
          <div className="bg-white rounded-xl p-3.5 border border-purple-200/85 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-purple-600" />
                <span>Upload Bank Deposit Slip / Receipt Document *</span>
              </label>
              {bankSlipUrl ? (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Attached
                </span>
              ) : (
                <span className="text-[10px] text-rose-600 font-bold bg-rose-50 px-1.5 py-0.5 rounded">
                  Required to Confirm
                </span>
              )}
            </div>

            {onBankSlipUploaded && (
              <BankSlipUploader
                currentSlipUrl={bankSlipUrl}
                deferUploadIfUnauthenticated={true}
                fileMimeType={bankSlipDetails?.fileMimeType}
                originalFilename={bankSlipDetails?.originalFilename}
                onSlipUploaded={(url, meta) => {
                  if (setBankSlipDetails && meta) {
                    setBankSlipDetails({
                      ...(bankSlipDetails || {
                        depositDate,
                        depositAmount: Number(depositAmount) || grandTotal,
                        bankName,
                        branchName,
                        lastFourDigits: lastFourDigits.slice(-4),
                        referenceNo: (slipReferenceNo || referenceNo).trim().toUpperCase()
                      }),
                      uploadId: meta.uploadId || undefined,
                      cloudinaryPublicId: meta.publicId,
                      fileHash: meta.fileHash,
                      resourceType: meta.resourceType,
                      format: meta.format,
                      originalFilename: meta.originalFilename,
                      fileMimeType: meta.fileMimeType
                    });
                  }
                  onBankSlipUploaded(url, meta);
                }}
                onClearSlip={() => onBankSlipUploaded('')}
              />
            )}

            {!bankSlipUrl && (
              <p className="text-[11px] text-slate-500 italic">
                {isShippingEnabled
                  ? '* Please attach your transfer confirmation receipt (PNG, JPG, or PDF). Order cannot process to confirmation without attaching the receipt.'
                  : '* Please attach your transfer confirmation receipt (PNG, JPG, or PDF). Reservation cannot process to confirmation without attaching the receipt.'}
              </p>
            )}
          </div>
        </div>
      ) : (
        <BankSlipLaterInstructionsBox
          isShippingEnabled={isShippingEnabled}
          grandTotal={grandTotal}
          referenceNo={referenceNo}
          cleanPhone={cleanPhone}
          contactPhone={contactPhone}
          contactEmail={contactEmail}
        />
      )}
    </div>
  );
};
