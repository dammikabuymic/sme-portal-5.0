import React from 'react';
import { Building2, Copy, Check, AlertTriangle, History, FileText } from 'lucide-react';
import { ConfigBankAccount, BankSlipHistoryItem } from '../../../types';

interface CustomerBankSlipAccountsBoxProps {
  orderId: string;
  isRejectedOrder: boolean;
  rejectionReason?: string;
  bankAccounts: ConfigBankAccount[];
  copiedAccount: string | null;
  copiedRef: boolean;
  onCopy: (text: string, id: string) => void;
}

export const CustomerBankSlipAccountsBox: React.FC<CustomerBankSlipAccountsBoxProps> = ({
  orderId,
  isRejectedOrder,
  rejectionReason,
  bankAccounts,
  copiedAccount,
  copiedRef,
  onCopy
}) => (
  <>
    {isRejectedOrder && (
      <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-900 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-rose-950">Previous Payment Slip Rejected</p>
          <p className="text-[11px] text-rose-800 mt-0.5">
            {rejectionReason || 'The previous deposit receipt could not be verified against our bank statement. Please submit a clear PNG, JPG, or PDF slip with the accurate transaction reference.'}
          </p>
        </div>
      </div>
    )}

    <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-slate-800 flex items-center gap-1.5 min-w-0 break-words">
          <Building2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
          <span>Deposit to Corporate Bank Account:</span>
        </span>
        <span className="text-[10px] text-slate-500 font-mono break-words">Order: {orderId}</span>
      </div>

      {bankAccounts.map((acc, idx) => (
        <div key={acc.id || idx} className="p-2.5 bg-white rounded-xl border border-slate-200 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1 font-bold text-slate-900">
            <span className="break-words">{acc.bankName}</span>
            {acc.branchName && <span className="text-[11px] text-slate-500 font-normal break-words">{acc.branchName}</span>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono bg-slate-50 px-2 py-1 rounded border border-slate-100">
            <span className="text-purple-950 font-bold tracking-wider break-words">{acc.accountNo}</span>
            <button
              type="button"
              onClick={() => onCopy(acc.accountNo.replace(/\s+/g, ''), acc.id || String(idx))}
              className="text-[10px] text-purple-700 hover:underline font-bold flex items-center gap-1 border-0 cursor-pointer bg-transparent shrink-0"
            >
              {copiedAccount === (acc.id || String(idx)) ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span className="text-emerald-600">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <div className="text-[11px] text-slate-500 flex flex-wrap justify-between gap-1">
            <span className="break-words">Beneficiary: <strong className="text-slate-800">{acc.holderName}</strong></span>
            {acc.swiftCode && <span className="font-mono text-[10px] break-words">SWIFT: {acc.swiftCode}</span>}
          </div>
        </div>
      ))}

      <div className="p-2 bg-amber-50 rounded-lg border border-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] text-amber-900 min-w-0 break-words">
          <span>Order Reference: </span>
          <strong className="font-mono text-amber-950">{orderId}</strong>
        </div>
        <button
          type="button"
          onClick={() => onCopy(orderId, 'ref')}
          className="px-2 py-0.5 bg-amber-200/70 hover:bg-amber-200 text-amber-950 text-[10px] font-bold rounded border-0 cursor-pointer flex items-center gap-1 shrink-0"
        >
          {copiedRef ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
          <span>{copiedRef ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
    </div>
  </>
);

interface CustomerBankSlipFormFieldsProps {
  referenceNo: string;
  setReferenceNo: (val: string) => void;
  depositorName: string;
  setDepositorName: (val: string) => void;
  depositDate: string;
  setDepositDate: (val: string) => void;
  depositAmount: number;
  setDepositAmount: (val: number) => void;
  bankName: string;
  setBankName: (val: string) => void;
  branchName: string;
  setBranchName: (val: string) => void;
  lastFourDigits: string;
  setLastFourDigits: (val: string) => void;
}

export const CustomerBankSlipFormFields: React.FC<CustomerBankSlipFormFieldsProps> = ({
  referenceNo,
  setReferenceNo,
  depositorName,
  setDepositorName,
  depositDate,
  setDepositDate,
  depositAmount,
  setDepositAmount,
  bankName,
  setBankName,
  branchName,
  setBranchName,
  lastFourDigits,
  setLastFourDigits
}) => (
  <div className="space-y-3 bg-white p-3.5 rounded-2xl border border-slate-200">
    <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
      <FileText className="w-3.5 h-3.5 text-purple-600" />
      <span>Deposit Slip Metadata</span>
    </h4>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <div className="sm:col-span-2">
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Bank Transaction / Receipt Reference Number *
        </label>
        <input
          type="text"
          value={referenceNo}
          onChange={(e) => setReferenceNo(e.target.value.toUpperCase())}
          placeholder="e.g. TXN-984312 or Receipt No"
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600"
          required
        />
      </div>

      <div className="sm:col-span-2">
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Depositor Full Name *
        </label>
        <input
          type="text"
          value={depositorName}
          onChange={(e) => setDepositorName(e.target.value)}
          placeholder="Account holder / depositor name"
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600"
          required
        />
      </div>

      <div>
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Deposit Date *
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
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600"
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
          placeholder="e.g. Commercial Bank"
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
          placeholder="e.g. Kollupitiya"
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600"
        />
      </div>

      <div className="sm:col-span-2">
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Last 4 Digits of Sender Account
        </label>
        <input
          type="text"
          maxLength={4}
          value={lastFourDigits}
          onChange={(e) => setLastFourDigits(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
          placeholder="e.g. 4821 (optional)"
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-purple-600"
        />
      </div>
    </div>
  </div>
);

export const CustomerBankSlipHistoryBox: React.FC<{ history: BankSlipHistoryItem[] }> = ({ history }) => (
  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-1.5">
    <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
      <History className="w-3.5 h-3.5 text-slate-500" />
      <span>Previous Submissions</span>
    </p>
    <div className="space-y-1 max-h-28 overflow-y-auto">
      {history.map((item) => (
        <div key={item.id} className="text-[11px] bg-white p-2 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 break-words">
            <span className="font-mono font-bold text-slate-800 break-words">{item.referenceNo || 'Ref N/A'}</span>
            {item.rejectionReason && (
              <span className="block text-[10px] text-rose-700 break-words">Rejected: {item.rejectionReason}</span>
            )}
          </div>
          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
            item.status === 'VERIFIED'
              ? 'bg-emerald-100 text-emerald-800'
              : item.status === 'REJECTED'
                ? 'bg-rose-100 text-rose-800'
                : 'bg-purple-100 text-purple-800'
          }`}>
            {item.status}
          </span>
        </div>
      ))}
    </div>
  </div>
);
