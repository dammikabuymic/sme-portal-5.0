import React from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ShieldCheck
} from 'lucide-react';
import { Order } from '../../../../types';
import { BankSlipPreviewPane } from './BankSlipPreviewPane';
import { BankSlipReconciliationPane } from './BankSlipReconciliationPane';
import { useBankSlipReconciliation } from './useBankSlipReconciliation';

interface BankSlipLightboxModalProps {
  isOpen: boolean;
  order: Order;
  recordedAmount: number;
  payStatus: string;
  onClose: () => void;
  onOrderUpdated?: (patch: Partial<Order>, verificationInfo?: any) => void;
  onVerifyPayment?: () => void;
}

export const BankSlipLightboxModal: React.FC<BankSlipLightboxModalProps> = ({
  isOpen,
  order,
  recordedAmount,
  payStatus,
  onClose,
  onOrderUpdated
}) => {
  const recon = useBankSlipReconciliation({
    isOpen,
    order,
    recordedAmount,
    payStatus,
    onOrderUpdated
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="relative w-full max-w-6xl h-[92vh] bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-2xl flex flex-col font-sans text-xs">
        {/* Top Modal Header */}
        <div className="p-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 font-mono text-xs min-w-0">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-bold break-all">Bank Slip Reconciliation • Order #{order.id}</span>
            <span className="text-slate-500 hidden sm:inline">•</span>
            <span className="text-emerald-400 font-bold">
              Order Total: LKR {recon.authoritativeTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!recon.isPdf && !recon.isPurged && !recon.isRetentionExpired && (
              <div className="flex items-center gap-1 bg-slate-800 px-2 py-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => recon.setZoomScale(p => Math.max(p - 0.25, 0.5))}
                  className="p-1 hover:text-emerald-400 text-slate-300 transition cursor-pointer bg-transparent border-0"
                  title="Zoom Out (-25%)"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-mono px-1 min-w-[38px] text-center">
                  {Math.round(recon.zoomScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => recon.setZoomScale(p => Math.min(p + 0.25, 3.0))}
                  className="p-1 hover:text-emerald-400 text-slate-300 transition cursor-pointer bg-transparent border-0"
                  title="Zoom In (+25%)"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => recon.setZoomScale(1)}
                  className="p-1 hover:text-emerald-400 text-slate-300 transition cursor-pointer bg-transparent border-0"
                  title="Reset Zoom (100%)"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition border-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Split-View Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          <BankSlipPreviewPane
            orderId={order.id}
            rawUrl={recon.rawUrl}
            resolvedUrl={recon.resolvedUrl}
            isPurged={recon.isPurged}
            isRetentionExpired={recon.isRetentionExpired}
            isLoading={recon.isLoading}
            hasError={recon.hasError}
            errorMessage={recon.errorMessage}
            isPdf={recon.isPdf}
            zoomScale={recon.zoomScale}
            onRetry={() => recon.setRetryNonce(n => n + 1)}
          />

          <BankSlipReconciliationPane
            order={order}
            authData={recon.authData}
            isLoadingOrder={recon.isLoadingOrder}
            authoritativeTotal={recon.authoritativeTotal}
            isExactAmountMatch={recon.isExactAmountMatch}
            effectivePayStatus={recon.effectivePayStatus}
            isAlreadyVerified={recon.isAlreadyVerified}
            effectiveSlipId={recon.effectiveSlipId}
            slipsList={recon.slipsList}
            auditEvents={recon.auditEvents}
            referenceNo={recon.referenceNo}
            setReferenceNo={recon.setReferenceNo}
            depositAmount={recon.depositAmount}
            setDepositAmount={recon.setDepositAmount}
            depositDate={recon.depositDate}
            setDepositDate={recon.setDepositDate}
            bankName={recon.bankName}
            setBankName={recon.setBankName}
            branchName={recon.branchName}
            setBranchName={recon.setBranchName}
            statementMatchDate={recon.statementMatchDate}
            setStatementMatchDate={recon.setStatementMatchDate}
            isStatementMatched={recon.isStatementMatched}
            setIsStatementMatched={recon.setIsStatementMatched}
            notes={recon.notes}
            setNotes={recon.setNotes}
            actionError={recon.actionError}
            actionSuccess={recon.actionSuccess}
            showRejectBox={recon.showRejectBox}
            setShowRejectBox={recon.setShowRejectBox}
            rejectionReason={recon.rejectionReason}
            setRejectionReason={recon.setRejectionReason}
            isSavingRecon={recon.isSavingRecon}
            isVerifying={recon.isVerifying}
            isRejecting={recon.isRejecting}
            retentionHold={recon.retentionHold}
            isTogglingHold={recon.isTogglingHold}
            onSaveReconciliation={() => recon.handleSaveReconciliation()}
            onVerifyApprove={recon.handleVerifyApprove}
            onRejectSlip={recon.handleRejectSlip}
            onToggleRetentionHold={recon.handleToggleRetentionHold}
          />
        </div>
      </div>
    </div>
  );
};
