import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Save,
  XCircle,
  Lock,
  Unlock,
  History
} from 'lucide-react';
import { Order } from '../../../../types';

interface BankSlipReconciliationPaneProps {
  order: Order;
  authData: any;
  isLoadingOrder: boolean;
  authoritativeTotal: number;
  isExactAmountMatch: boolean;
  effectivePayStatus: string;
  isAlreadyVerified: boolean;
  effectiveSlipId?: string;
  slipsList: any[];
  auditEvents: any[];
  referenceNo: string;
  setReferenceNo: (val: string) => void;
  depositAmount: number;
  setDepositAmount: (val: number) => void;
  depositDate: string;
  setDepositDate: (val: string) => void;
  bankName: string;
  setBankName: (val: string) => void;
  branchName: string;
  setBranchName: (val: string) => void;
  statementMatchDate: string;
  setStatementMatchDate: (val: string) => void;
  isStatementMatched: boolean;
  setIsStatementMatched: (val: boolean) => void;
  notes: string;
  setNotes: (val: string) => void;
  actionError: string;
  actionSuccess: string;
  showRejectBox: boolean;
  setShowRejectBox: React.Dispatch<React.SetStateAction<boolean>>;
  rejectionReason: string;
  setRejectionReason: (val: string) => void;
  isSavingRecon: boolean;
  isVerifying: boolean;
  isRejecting: boolean;
  retentionHold: boolean;
  isTogglingHold: boolean;
  onSaveReconciliation: () => Promise<boolean>;
  onVerifyApprove: () => Promise<void>;
  onRejectSlip: () => Promise<void>;
  onToggleRetentionHold: () => Promise<void>;
}

export const BankSlipReconciliationPane: React.FC<BankSlipReconciliationPaneProps> = ({
  order,
  authData,
  isLoadingOrder,
  authoritativeTotal,
  isExactAmountMatch,
  effectivePayStatus,
  isAlreadyVerified,
  effectiveSlipId,
  slipsList,
  auditEvents,
  referenceNo,
  setReferenceNo,
  depositAmount,
  setDepositAmount,
  depositDate,
  setDepositDate,
  bankName,
  setBankName,
  branchName,
  setBranchName,
  statementMatchDate,
  setStatementMatchDate,
  isStatementMatched,
  setIsStatementMatched,
  notes,
  setNotes,
  actionError,
  actionSuccess,
  showRejectBox,
  setShowRejectBox,
  rejectionReason,
  setRejectionReason,
  isSavingRecon,
  isVerifying,
  isRejecting,
  retentionHold,
  isTogglingHold,
  onSaveReconciliation,
  onVerifyApprove,
  onRejectSlip,
  onToggleRetentionHold
}) => (
  <div className="lg:col-span-5 bg-white dark:bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 p-4 sm:p-5 overflow-y-auto space-y-4">
    {/* Cross-check Banner */}
    <div className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
      isExactAmountMatch
        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
        : 'bg-rose-50 border-rose-200 text-rose-900'
    }`}>
      <div className="flex items-center gap-2 min-w-0">
        {isExactAmountMatch ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        ) : (
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
        )}
        <div className="min-w-0">
          <p className="font-bold text-xs">
            {isExactAmountMatch ? 'Exact Invoice Amount Match' : 'Amount Discrepancy Detected'}
          </p>
          <p className="text-[11px] opacity-85 break-words">
            Invoice: LKR {authoritativeTotal.toFixed(2)} vs Slip: LKR {Number(depositAmount || 0).toFixed(2)}
          </p>
        </div>
      </div>
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
        isAlreadyVerified
          ? 'bg-emerald-200 text-emerald-950'
          : effectivePayStatus === 'REJECTED'
            ? 'bg-rose-200 text-rose-950'
            : 'bg-purple-200 text-purple-950'
      }`}>
        {effectivePayStatus}
      </span>
    </div>

    {isLoadingOrder && (
      <p className="text-[11px] text-slate-400 font-mono">Refreshing authoritative order state...</p>
    )}

    {/* Reconciliation Edit Form */}
    <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
        <h4 className="font-bold text-slate-800 text-xs">Statement Reconciliation Details</h4>
        {authData?.payment?.receipt_number && (
          <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded break-all">
            {authData.payment.receipt_number}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="sm:col-span-2">
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Bank Reference No *</label>
          <input
            type="text"
            disabled={isAlreadyVerified}
            value={referenceNo}
            onChange={e => setReferenceNo(e.target.value.toUpperCase())}
            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold disabled:opacity-60"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Deposit Amount (LKR) *</label>
          <input
            type="number"
            step="0.01"
            disabled={isAlreadyVerified}
            value={depositAmount}
            onChange={e => setDepositAmount(Number(e.target.value))}
            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold disabled:opacity-60"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Deposit Date</label>
          <input
            type="date"
            disabled={isAlreadyVerified}
            value={depositDate}
            onChange={e => setDepositDate(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs disabled:opacity-60"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Bank Name</label>
          <input
            type="text"
            disabled={isAlreadyVerified}
            value={bankName}
            onChange={e => setBankName(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs disabled:opacity-60"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Branch</label>
          <input
            type="text"
            disabled={isAlreadyVerified}
            value={branchName}
            onChange={e => setBranchName(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs disabled:opacity-60"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Statement Match Date</label>
          <input
            type="date"
            disabled={isAlreadyVerified}
            value={statementMatchDate}
            onChange={e => setStatementMatchDate(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs disabled:opacity-60"
          />
        </div>

        <div className="flex items-end pb-1">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 select-none">
            <input
              type="checkbox"
              disabled={isAlreadyVerified}
              checked={isStatementMatched}
              onChange={e => setIsStatementMatched(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>Bank Statement Matched</span>
          </label>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Internal Finance Notes</label>
          <textarea
            rows={2}
            disabled={isAlreadyVerified}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Reconciliation remarks or bank statement trace ID..."
            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs disabled:opacity-60"
          />
        </div>
      </div>
    </div>

    {actionError && (
      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <span className="font-semibold">{actionError}</span>
      </div>
    )}

    {actionSuccess && (
      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-start gap-2">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <span className="font-semibold">{actionSuccess}</span>
      </div>
    )}

    {/* Inline Reject Reason Drawer */}
    {showRejectBox && !isAlreadyVerified && (
      <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl space-y-2">
        <label className="block text-[11px] font-bold text-rose-900">
          Rejection Reason (Visible to Customer) *
        </label>
        <textarea
          rows={2}
          value={rejectionReason}
          onChange={e => setRejectionReason(e.target.value)}
          placeholder="e.g. Blurry deposit slip, wrong transfer reference, or deposit not visible on bank statement"
          className="w-full bg-white border border-rose-300 rounded-lg px-2.5 py-1.5 text-xs"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowRejectBox(false)}
            className="px-3 py-1.5 bg-white text-slate-700 font-bold rounded-lg text-xs border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isRejecting}
            onClick={() => void onRejectSlip()}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs border-0 cursor-pointer"
          >
            {isRejecting ? 'Rejecting...' : 'Confirm Reject Slip'}
          </button>
        </div>
      </div>
    )}

    {/* Primary Action Buttons */}
    {!isAlreadyVerified ? (
      <div className="space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isSavingRecon || isVerifying}
            onClick={() => void onSaveReconciliation()}
            className="py-2.5 px-3 bg-slate-200 hover:bg-slate-300 disabled:opacity-50 text-slate-900 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSavingRecon ? 'Saving...' : 'Save Reconciliation'}</span>
          </button>

          <button
            type="button"
            disabled={isVerifying || isSavingRecon}
            onClick={() => setShowRejectBox(v => !v)}
            className="py-2.5 px-3 bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border-0 cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Reject Slip</span>
          </button>
        </div>

        <button
          type="button"
          disabled={isVerifying || isSavingRecon}
          onClick={() => void onVerifyApprove()}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 border-0 cursor-pointer shadow-sm"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isVerifying ? 'Verifying & Unlocking Fulfillment...' : 'Verify & Approve Payment'}</span>
        </button>
      </div>
    ) : (
      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-emerald-900">
          <p className="font-bold">Payment Approved &amp; Settled</p>
          <p className="text-[11px] font-mono">
            {authData?.payment?.verification_number || order.bankSlipDetails?.verificationNumber || 'Verified'}
          </p>
        </div>
        {effectiveSlipId && (
          <button
            type="button"
            disabled={isTogglingHold}
            onClick={() => void onToggleRetentionHold()}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border-0 cursor-pointer ${
              retentionHold
                ? 'bg-amber-600 text-white hover:bg-amber-700'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {retentionHold ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            <span>{retentionHold ? 'Hold Active' : 'Retention Hold'}</span>
          </button>
        )}
      </div>
    )}

    {/* Submission & Audit History */}
    {(slipsList.length > 0 || auditEvents.length > 0) && (
      <div className="pt-2 border-t border-slate-200 space-y-2">
        <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-slate-500" />
          <span>Verification &amp; Audit Timeline</span>
        </p>
        <div className="space-y-1.5 max-h-40 overflow-y-auto">
          {auditEvents.map((ev: any) => (
            <div key={ev.id} className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] flex flex-wrap items-center justify-between gap-2">
              <div className="break-words min-w-0">
                <span className="font-bold text-slate-800">{ev.event_type}</span>
                {ev.reference_no && (
                  <span className="font-mono text-slate-500 ml-1.5 break-all">({ev.reference_no})</span>
                )}
              </div>
              <span className="text-[10px] text-slate-400 font-mono shrink-0">
                {ev.created_at ? new Date(ev.created_at).toLocaleDateString() : ''}
              </span>
            </div>
          ))}
          {auditEvents.length === 0 && slipsList.map((s: any) => (
            <div key={s.id} className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-slate-800">{s.reference_no || s.referenceNo}</span>
              <span className="text-[10px] font-bold uppercase text-slate-600">{s.status}</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
);
