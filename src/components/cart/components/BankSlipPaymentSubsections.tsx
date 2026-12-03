import React from 'react';
import { Building2, Copy, Check, FileText, Clock } from 'lucide-react';
import { ConfigBankAccount } from '../../../types';

interface MerchantBankAccountsCardProps {
  bankAccounts: ConfigBankAccount[];
  grandTotal: number;
  referenceNo: string;
  copiedAccount: string | null;
  copiedRef: boolean;
  onCopy: (text: string, id: string) => void;
}

export const MerchantBankAccountsCard: React.FC<MerchantBankAccountsCardProps> = ({
  bankAccounts,
  grandTotal,
  referenceNo,
  copiedAccount,
  copiedRef,
  onCopy
}) => (
  <div className="bg-white rounded-xl p-3.5 border border-purple-200/80 shadow-2xs space-y-3">
    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
        <Building2 className="w-3.5 h-3.5 text-purple-600" />
        <span>Merchant Bank Account Details</span>
      </p>
      <span className="text-[10px] text-slate-500 font-mono">
        Amount: LKR {grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
      </span>
    </div>

    <div className="space-y-2.5">
      {bankAccounts.length === 0 ? (
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
          No bank accounts have been published yet. Please contact the store administrator before making a bank transfer.
        </div>
      ) : (
        bankAccounts.map((acc, idx) => (
          <div
            key={acc.id || idx}
            className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs space-y-1.5"
          >
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span>{acc.bankName}</span>
              {acc.branchName && (
                <span className="text-[11px] text-slate-500 font-normal">{acc.branchName}</span>
              )}
            </div>
            <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded border border-slate-200 font-mono text-xs">
              <div>
                <span className="text-slate-400 text-[10px] block font-sans">Account Number</span>
                <span className="font-bold text-purple-950 tracking-wider">{acc.accountNo}</span>
              </div>
              <button
                type="button"
                onClick={() => onCopy(acc.accountNo.replace(/\s+/g, ''), acc.id || String(idx))}
                className="p-1 rounded text-slate-400 hover:text-purple-700 hover:bg-purple-50 transition border-0 cursor-pointer flex items-center gap-1 text-[11px] font-sans font-semibold"
                title="Copy Account Number"
              >
                {copiedAccount === (acc.id || String(idx)) ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600 text-[10px]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span className="text-[10px]">Copy</span>
                  </>
                )}
              </button>
            </div>
            <div className="text-[11px] text-slate-600 flex items-center justify-between">
              <span>Beneficiary: <strong className="text-slate-800">{acc.holderName}</strong></span>
              {acc.swiftCode && (
                <span className="text-slate-400 font-mono text-[10px]">SWIFT: {acc.swiftCode}</span>
              )}
            </div>
          </div>
        ))
      )}
    </div>

    <div className="p-2.5 sm:p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
      <div className="space-y-0.5 min-w-0 flex-1">
        <span className="text-[10px] font-extrabold uppercase text-amber-800 block tracking-wider">
          Payment Reference (Required in transfer remarks)
        </span>
        <span className="font-mono font-black text-amber-950 text-xs break-all">{referenceNo}</span>
      </div>
      <button
        type="button"
        onClick={() => onCopy(referenceNo, 'ref')}
        className="px-2.5 py-1 rounded bg-amber-200/70 hover:bg-amber-200 text-amber-900 font-bold text-[11px] transition border-0 cursor-pointer flex items-center gap-1 shrink-0"
      >
        {copiedRef ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
        <span>{copiedRef ? 'Copied' : 'Copy Ref'}</span>
      </button>
    </div>
  </div>
);

interface BankSlipDetailsFormCardProps {
  depositDate: string;
  setDepositDate: (val: string) => void;
  depositAmount: number;
  setDepositAmount: (val: number) => void;
  bankName: string;
  setBankName: (val: string) => void;
  branchName: string;
  setBranchName: (val: string) => void;
  slipReferenceNo: string;
  setSlipReferenceNo: (val: string) => void;
  lastFourDigits: string;
  setLastFourDigits: (val: string) => void;
}

export const BankSlipDetailsFormCard: React.FC<BankSlipDetailsFormCardProps> = ({
  depositDate,
  setDepositDate,
  depositAmount,
  setDepositAmount,
  bankName,
  setBankName,
  branchName,
  setBranchName,
  slipReferenceNo,
  setSlipReferenceNo,
  lastFourDigits,
  setLastFourDigits
}) => (
  <div className="bg-white rounded-xl p-3.5 border border-purple-200/85 shadow-2xs space-y-3">
    <div className="border-b border-slate-100 pb-1.5 flex items-center justify-between">
      <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
        <FileText className="w-3.5 h-3.5 text-purple-600" />
        <span>Deposit & Transfer Information</span>
      </h4>
      <span className="text-[10px] text-slate-400 font-semibold">Slip Form</span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <div>
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Deposited / Transferred Date *
        </label>
        <input
          type="date"
          value={depositDate}
          onChange={(e) => setDepositDate(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600"
          required
        />
      </div>

      <div>
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Deposited Amount (LKR) *
        </label>
        <input
          type="number"
          value={depositAmount}
          onChange={(e) => setDepositAmount(Number(e.target.value))}
          min={1}
          step="0.01"
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600"
          placeholder="0.00"
          required
        />
      </div>

      <div>
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Bank Name *
        </label>
        <input
          type="text"
          value={bankName}
          onChange={(e) => setBankName(e.target.value)}
          placeholder="e.g. Commercial Bank, Sampath, BOC"
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600"
          required
        />
      </div>

      <div>
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Branch Name
        </label>
        <input
          type="text"
          value={branchName}
          onChange={(e) => setBranchName(e.target.value)}
          placeholder="e.g. Kollupitiya, Online Banking"
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600"
        />
      </div>

      <div className="sm:col-span-2">
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Bank Transaction / Receipt Reference Number *
        </label>
        <input
          type="text"
          value={slipReferenceNo}
          onChange={(e) => setSlipReferenceNo(e.target.value.toUpperCase())}
          placeholder="e.g. TXN-987654 or Bank Receipt No"
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600"
          required
        />
      </div>

      <div className="sm:col-span-2">
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Last 4 Digits of Sender Account (If Bank Transfer)
        </label>
        <input
          type="text"
          maxLength={4}
          value={lastFourDigits}
          onChange={(e) => setLastFourDigits(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
          placeholder="e.g. 4821 (Helps speed up reconciliation)"
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600 font-mono"
        />
      </div>
    </div>
  </div>
);

interface BankSlipLaterInstructionsBoxProps {
  isShippingEnabled: boolean;
  grandTotal: number;
  referenceNo: string;
  cleanPhone: string;
  contactPhone: string;
  contactEmail: string;
}

export const BankSlipLaterInstructionsBox: React.FC<BankSlipLaterInstructionsBoxProps> = ({
  isShippingEnabled,
  grandTotal,
  referenceNo,
  cleanPhone,
  contactPhone,
  contactEmail
}) => (
  <div className="space-y-3 animate-in fade-in">
    <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/90 text-xs text-amber-900 space-y-2">
      <div className="flex items-center gap-2 font-bold text-amber-950">
        <Clock className="w-4 h-4 text-amber-700 shrink-0" />
        <span>
          {isShippingEnabled
            ? 'You may proceed to confirm your order now'
            : 'You may proceed to confirm your reservation now'}
        </span>
      </div>
      <p className="text-[11px] text-amber-800 leading-relaxed">
        {isShippingEnabled
          ? 'Your order items will be placed on temporary reserve.'
          : 'Your reservation slot will be placed on temporary hold.'}{' '}
        You can transfer <strong>LKR {grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong> using the payment reference <strong>{referenceNo}</strong>.
      </p>
      <div className="pt-2 border-t border-amber-200/80 space-y-1 text-[11px]">
        <p className="font-semibold text-amber-950">How to submit your slip later:</p>
        <ul className="list-disc list-inside space-y-1 text-amber-900 pl-1">
          <li>
            <strong>Customer Dashboard:</strong> Open your account portal anytime, find this pending order, and click <em>"Upload Bank Slip"</em>.
          </li>
          {cleanPhone && (
            <li>
              <strong>Direct WhatsApp:</strong> Send your receipt to{' '}
              <a
                href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hi, I would like to share my bank deposit slip for Order Ref: ${referenceNo}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline text-amber-950 hover:text-emerald-800"
              >
                {contactPhone}
              </a>.
            </li>
          )}
          {contactEmail && (
            <li>
              <strong>Official Email:</strong> Send to{' '}
              <a
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Bank Slip for Order Ref: ${referenceNo}`)}`}
                className="font-bold underline text-amber-950 hover:text-indigo-800"
              >
                {contactEmail}
              </a>.
            </li>
          )}
        </ul>
      </div>
    </div>
  </div>
);
