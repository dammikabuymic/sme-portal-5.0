import { useState, useEffect } from 'react';
import { Order, BankSlipDetails } from '../../../../types';
import {
  fetchAuthoritativeOrderWithSlips,
  saveReconciliationApi,
  verifyBankPaymentApi,
  rejectBankPaymentApi,
  toggleRetentionHoldApi
} from '../../../../services/bankSlipClientService';
import { getLocalDateString } from '../../../../utils/orderUtils';
import { isPdfFile, isReceiptRetentionExpired } from '../../../../utils/bankSlipUrlHelper';
import { useAuthorizedReceiptUrl } from '../../../../hooks/useAuthorizedReceiptUrl';

interface UseBankSlipReconciliationProps {
  isOpen: boolean;
  order: Order;
  recordedAmount: number;
  payStatus: string;
  onOrderUpdated?: (patch: Partial<Order>, verificationInfo?: any) => void;
}

export function useBankSlipReconciliation({
  isOpen,
  order,
  recordedAmount,
  payStatus,
  onOrderUpdated
}: UseBankSlipReconciliationProps) {
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [retryNonce, setRetryNonce] = useState<number>(0);

  const [authData, setAuthData] = useState<any>(null);
  const [isLoadingOrder, setIsLoadingOrder] = useState<boolean>(false);

  const [referenceNo, setReferenceNo] = useState<string>(order.bankSlipDetails?.referenceNo || order.id);
  const [depositAmount, setDepositAmount] = useState<number>(recordedAmount || order.total);
  const [bankName, setBankName] = useState<string>(order.bankSlipDetails?.bankName || 'Commercial Bank');
  const [branchName, setBranchName] = useState<string>(order.bankSlipDetails?.branchName || '');
  const [depositDate, setDepositDate] = useState<string>(getLocalDateString(order.bankSlipDetails?.depositDate));
  const [statementMatchDate, setStatementMatchDate] = useState<string>(
    getLocalDateString(order.bankSlipDetails?.statementMatchDate)
  );
  const [isStatementMatched, setIsStatementMatched] = useState<boolean>(
    Boolean(order.bankSlipDetails?.isStatementMatched)
  );
  const [notes, setNotes] = useState<string>(order.bankSlipDetails?.notes || '');

  const [isSavingRecon, setIsSavingRecon] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [showRejectBox, setShowRejectBox] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [isRejecting, setIsRejecting] = useState<boolean>(false);
  const [retentionHold, setRetentionHold] = useState<boolean>(Boolean(order.bankSlipDetails?.retentionHold));
  const [isTogglingHold, setIsTogglingHold] = useState<boolean>(false);

  const [actionError, setActionError] = useState<string>('');
  const [actionSuccess, setActionSuccess] = useState<string>('');

  const rawUrl = authData?.order?.bankSlipUrl || order.bankSlipUrl;
  const deletionStatus =
    authData?.canonicalSlip?.receipt_deletion_status || order.bankSlipDetails?.receiptDeletionStatus;
  const isPurged = isReceiptRetentionExpired(rawUrl, deletionStatus);

  const {
    resolvedUrl,
    mimeType,
    isLoading,
    hasError,
    errorMessage,
    isRetentionExpired
  } = useAuthorizedReceiptUrl(isPurged ? undefined : rawUrl, retryNonce);

  const isPdf = isPdfFile(
    mimeType || authData?.canonicalSlip?.file_mime_type || order.bankSlipDetails?.fileMimeType,
    rawUrl
  );

  useEffect(() => {
    if (!isOpen || !order?.id) return;
    setActionError('');
    setActionSuccess('');
    setShowRejectBox(false);
    setRejectionReason('');
    setIsLoadingOrder(true);

    fetchAuthoritativeOrderWithSlips(order.id)
      .then((res) => {
        setAuthData(res);
        const slip = res.canonicalSlip;
        const pay = res.payment;
        setReferenceNo(slip?.reference_no || pay?.payment_reference || order.bankSlipDetails?.referenceNo || order.id);
        setDepositAmount(Number(slip?.amount_lkr || order.bankSlipDetails?.depositAmount || res.order?.total || order.total));
        setBankName(slip?.bank_name || order.bankSlipDetails?.bankName || 'Commercial Bank');
        setBranchName(slip?.branch_name || order.bankSlipDetails?.branchName || '');
        setDepositDate(getLocalDateString(slip?.deposit_date || order.bankSlipDetails?.depositDate));
        setStatementMatchDate(getLocalDateString(slip?.statement_match_date || pay?.statement_match_date));
        setIsStatementMatched(Boolean(slip?.is_statement_matched || pay?.is_statement_matched));
        setNotes(slip?.notes || pay?.notes || order.bankSlipDetails?.notes || '');
        setRetentionHold(Boolean(slip?.retention_hold));
      })
      .catch(() => {
        // Fallback smoothly to props order state if offline/snapshot only
      })
      .finally(() => {
        setIsLoadingOrder(false);
      });
  }, [isOpen, order?.id]);

  const authoritativeTotal = Number(authData?.order?.total ?? order.total ?? 0);
  const diffCents = Math.round(Number(depositAmount || 0) * 100) - Math.round(authoritativeTotal * 100);
  const isExactAmountMatch = diffCents === 0;

  const effectivePayStatus = String(
    authData?.order?.payment_status || payStatus || order.payment_status || 'pending'
  ).toUpperCase();
  const isAlreadyVerified = effectivePayStatus === 'PAID' || effectivePayStatus === 'VERIFIED' || effectivePayStatus === 'COMPLETED';
  const effectiveSlipId = authData?.canonicalSlip?.id || order.bankSlipDetails?.slipId;
  const slipsList: any[] = authData?.slips || order.bankSlipHistory || [];
  const auditEvents: any[] = authData?.auditEvents || [];

  const handleSaveReconciliation = async (forceMatched?: boolean): Promise<boolean> => {
    setActionError('');
    setActionSuccess('');
    setIsSavingRecon(true);
    const nextMatched = forceMatched !== undefined ? forceMatched : isStatementMatched;
    const matchDateToSend = nextMatched ? (statementMatchDate || getLocalDateString()) : undefined;

    try {
      const res = await saveReconciliationApi({
        orderId: order.id,
        referenceNo: referenceNo.trim().toUpperCase(),
        amountLkr: Number(depositAmount),
        bankName,
        branchName,
        depositDate,
        statementMatchDate: matchDateToSend,
        isStatementMatched: nextMatched,
        notes
      });

      setIsStatementMatched(nextMatched);
      if (matchDateToSend) setStatementMatchDate(matchDateToSend);
      setActionSuccess('Reconciliation details saved.');

      if (onOrderUpdated) {
        onOrderUpdated({
          bankSlipDetails: {
            ...(order.bankSlipDetails || ({} as BankSlipDetails)),
            ...(res.bankSlipDetails || {}),
            referenceNo: referenceNo.trim().toUpperCase(),
            depositAmount: Number(depositAmount),
            bankName,
            branchName,
            depositDate,
            isStatementMatched: nextMatched,
            statementMatchDate: matchDateToSend,
            notes
          }
        });
      }
      return true;
    } catch (err: any) {
      setActionError(err?.message || 'Failed to save reconciliation data.');
      return false;
    } finally {
      setIsSavingRecon(false);
    }
  };

  const handleVerifyApprove = async () => {
    setActionError('');
    setActionSuccess('');

    if (!isExactAmountMatch) {
      setActionError(
        `Cannot approve: deposited amount LKR ${Number(depositAmount).toFixed(2)} does not exactly match authoritative order total LKR ${authoritativeTotal.toFixed(2)}.`
      );
      return;
    }

    setIsVerifying(true);
    try {
      const savedOk = await handleSaveReconciliation(true);
      if (!savedOk) {
        setIsVerifying(false);
        return;
      }

      const verifyRes = await verifyBankPaymentApi({
        orderId: order.id,
        approvedAmountLkr: Number(depositAmount),
        notes
      });

      setActionSuccess(
        `Verified! Receipt ${verifyRes.receiptNumber || ''} • Verification ${verifyRes.verificationNumber || ''}`
      );

      if (onOrderUpdated) {
        onOrderUpdated(
          {
            payment_status: 'PAID',
            status: 'processing',
            fulfillment_status: (verifyRes.fulfillmentStatus as any) || 'payment_verified',
            paymentVerifiedAt: new Date().toISOString(),
            bankSlipDetails: {
              ...(order.bankSlipDetails || ({} as BankSlipDetails)),
              referenceNo: referenceNo.trim().toUpperCase(),
              depositAmount: Number(depositAmount),
              bankName,
              branchName,
              depositDate,
              isStatementMatched: true,
              statementMatchDate: statementMatchDate || getLocalDateString(),
              receiptNumber: verifyRes.receiptNumber,
              verificationNumber: verifyRes.verificationNumber,
              notes
            }
          },
          verifyRes
        );
      }

      const refreshed = await fetchAuthoritativeOrderWithSlips(order.id).catch(() => null);
      if (refreshed) setAuthData(refreshed);
    } catch (err: any) {
      setActionError(err?.message || 'Verification failed. Ensure reconciliation match and attachment are valid.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleRejectSlip = async () => {
    setActionError('');
    setActionSuccess('');
    if (!rejectionReason.trim() || rejectionReason.trim().length < 3) {
      setActionError('Please enter a clear rejection reason before rejecting the slip.');
      return;
    }

    setIsRejecting(true);
    try {
      await rejectBankPaymentApi({
        orderId: order.id,
        rejectionReason: rejectionReason.trim()
      });

      setIsStatementMatched(false);
      setShowRejectBox(false);
      setActionSuccess('Bank slip rejected and customer notification status updated.');

      if (onOrderUpdated) {
        onOrderUpdated({
          payment_status: 'REJECTED',
          fulfillment_status: 'pending',
          bankSlipDetails: {
            ...(order.bankSlipDetails || ({} as BankSlipDetails)),
            isStatementMatched: false,
            rejectionReason: rejectionReason.trim()
          }
        });
      }

      const refreshed = await fetchAuthoritativeOrderWithSlips(order.id).catch(() => null);
      if (refreshed) setAuthData(refreshed);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to reject bank slip.');
    } finally {
      setIsRejecting(false);
    }
  };

  const handleToggleRetentionHold = async () => {
    if (!effectiveSlipId) return;
    setActionError('');
    setIsTogglingHold(true);
    try {
      const nextHold = !retentionHold;
      await toggleRetentionHoldApi({
        slipId: effectiveSlipId,
        hold: nextHold,
        reason: nextHold ? 'Admin placed audit retention hold' : 'Admin released retention hold'
      });
      setRetentionHold(nextHold);
      setActionSuccess(nextHold ? '7-day automatic purge paused (Retention Hold active).' : 'Retention hold released.');
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update retention hold.');
    } finally {
      setIsTogglingHold(false);
    }
  };

  return {
    zoomScale,
    setZoomScale,
    setRetryNonce,
    authData,
    isLoadingOrder,
    rawUrl,
    isPurged,
    resolvedUrl,
    isLoading,
    hasError,
    errorMessage,
    isRetentionExpired,
    isPdf,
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
    bankName,
    setBankName,
    branchName,
    setBranchName,
    depositDate,
    setDepositDate,
    statementMatchDate,
    setStatementMatchDate,
    isStatementMatched,
    setIsStatementMatched,
    notes,
    setNotes,
    isSavingRecon,
    isVerifying,
    showRejectBox,
    setShowRejectBox,
    rejectionReason,
    setRejectionReason,
    isRejecting,
    retentionHold,
    isTogglingHold,
    actionError,
    actionSuccess,
    handleSaveReconciliation,
    handleVerifyApprove,
    handleRejectSlip,
    handleToggleRetentionHold
  };
}
