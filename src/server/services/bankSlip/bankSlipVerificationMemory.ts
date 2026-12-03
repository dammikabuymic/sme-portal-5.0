import { DbTransactionClient } from '../../database/transaction';
import { getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import {
  normalizeBankReference,
  validateExactPaymentAmount,
  isValidSlipAttachment
} from '../bankSlipValidationService';
import { InventoryReservationService } from '../inventoryReservationService';
import { generatePaymentId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  SETTLED_STATUS_SET,
  assertOrderTenantAccessAndOnboarding,
  bankSlipMemoryStore,
  createServiceError,
  nextSequenceNumber,
  recordPaymentAuditEvent,
  selectCanonicalBankSlipRow,
  selectCanonicalPaymentRow,
  triggerFaultIfConfigured,
  type InMemoryBankSlipRow,
  type InMemoryPaymentRow
} from './bankSlipCore';
import type { AdminVerifyBankPaymentInput } from './bankSlipVerification';

export async function verifyBankMemory(
  tx: DbTransactionClient,
  caller: { id: string; email?: string; role: string; tenantId?: string },
  input: AdminVerifyBankPaymentInput
) {
  const db = getCachedDb() || readDatabase();
  const ordIdx = (db.orders || []).findIndex((o: any) => o.id === input.orderId || o.customId === input.orderId);
  if (ordIdx < 0) {
    throw createServiceError(404, 'ORDER_NOT_FOUND', `Order '${input.orderId}' not found.`);
  }

  const rawOrderTenant = db.orders[ordIdx].tenantId || db.orders[ordIdx].tenant_id;
  if (!rawOrderTenant || !String(rawOrderTenant).trim()) {
    throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Order tenant context is missing or unresolved.');
  }
  const orderTenant = resolveCanonicalTenantId(rawOrderTenant);
  await assertOrderTenantAccessAndOnboarding(
    caller,
    orderTenant,
    'Store setup must be completed before verifying bank payment slips.'
  );

  const orderSnap = JSON.parse(JSON.stringify(db.orders[ordIdx]));
  const paymentsSnap = new Map(
    Array.from(bankSlipMemoryStore.payments.entries()).map(([k, v]) => [k, { ...v }])
  );
  const slipsSnap = new Map(
    Array.from(bankSlipMemoryStore.bankSlips.entries()).map(([k, v]) => [k, { ...v }])
  );
  const auditLenSnap = bankSlipMemoryStore.auditEvents.length;

  try {
    const order = db.orders[ordIdx];
    const resolvedOrderId = order.id;
    const expectedAmount = Number(order.total || 0);

    const orderPayments = Array.from(bankSlipMemoryStore.payments.values()).filter((p) => p.order_id === resolvedOrderId);
    const canonicalPay = selectCanonicalPaymentRow(orderPayments) as InMemoryPaymentRow | null;
    const orderSlips = Array.from(bankSlipMemoryStore.bankSlips.values()).filter((s) => s.order_id === resolvedOrderId);
    const canonicalSlip = selectCanonicalBankSlipRow(orderSlips) as InMemoryBankSlipRow | null;

    if (SETTLED_STATUS_SET.has(String(order.payment_status || '').toUpperCase()) || (canonicalPay && SETTLED_STATUS_SET.has(canonicalPay.status.toUpperCase()))) {
      const fStatus = String(order.fulfillment_status || '').toUpperCase();
      if (['SUSPENDED', 'REVOKED', 'EXPIRED', 'EXHAUSTED', 'CANCELLED'].includes(fStatus)) {
        throw createServiceError(409, 'CONFLICT_FULFILLMENT_BLOCKED', 'Cannot reactivate revoked or cancelled order fulfillment.');
      }
      return {
        success: true,
        idempotent: true,
        code: 'CONFLICT_ALREADY_VERIFIED',
        orderId: resolvedOrderId,
        paymentId: canonicalPay?.id || '',
        slipId: canonicalSlip?.id,
        receiptNumber: canonicalPay?.receipt_number || undefined,
        verificationNumber: canonicalPay?.verification_number || undefined,
        fulfillmentStatus: order.fulfillment_status || 'payment_verified'
      };
    }

    if (!canonicalSlip || !isValidSlipAttachment(canonicalSlip.slip_url, canonicalSlip.status)) {
      throw createServiceError(400, 'MISSING_ATTACHMENT', 'Valid bank deposit slip attachment is required.');
    }

    const amtToVerify = input.approvedAmountLkr !== undefined ? input.approvedAmountLkr : canonicalSlip.amount_lkr;
    const amtCheck = validateExactPaymentAmount(amtToVerify, expectedAmount);
    if (!amtCheck.valid) {
      throw createServiceError(400, 'AMOUNT_MISMATCH', amtCheck.message || 'Amount mismatch.');
    }

    if (!canonicalSlip.is_statement_matched && !canonicalPay?.is_statement_matched) {
      throw createServiceError(400, 'RECONCILIATION_REQUIRED', 'Bank statement reconciliation must be confirmed first.');
    }

    const refCheck = normalizeBankReference(canonicalSlip.reference_no || canonicalPay?.payment_reference);
    if (!refCheck.valid) {
      throw createServiceError(400, 'INVALID_PAYMENT_REFERENCE', refCheck.message || 'Invalid bank reference.');
    }

    const receiptNumber = canonicalPay?.receipt_number || (await nextSequenceNumber(tx, 'REC'));
    const verificationNumber = canonicalPay?.verification_number || (await nextSequenceNumber(tx, 'VER'));
    const verifiedBy = caller.email || caller.id;
    const now = new Date().toISOString();

    let paymentId = canonicalPay?.id;
    if (canonicalPay) {
      canonicalPay.status = 'VERIFIED';
      canonicalPay.normalized_status = 'PAID';
      canonicalPay.verified_by = verifiedBy;
      canonicalPay.verified_at = now;
      canonicalPay.is_statement_matched = true;
      canonicalPay.receipt_number = receiptNumber;
      canonicalPay.verification_number = verificationNumber;
      canonicalPay.updated_at = now;
    } else {
      paymentId = generatePaymentId('bank_transfer');
      bankSlipMemoryStore.payments.set(paymentId, {
        id: paymentId,
        payment_id: paymentId,
        order_id: resolvedOrderId,
        tenant_id: resolveCanonicalTenantId(order.tenantId),
        provider: 'bank_transfer',
        gateway: 'BANK_TRANSFER',
        payment_reference: refCheck.normalized,
        amount: expectedAmount,
        amount_lkr: Math.round(expectedAmount),
        currency: 'LKR',
        normalized_status: 'PAID',
        status: 'VERIFIED',
        signature_verified: true,
        is_statement_matched: true,
        statement_match_date: canonicalSlip.statement_match_date || now,
        verified_by: verifiedBy,
        verified_at: now,
        receipt_number: receiptNumber,
        verification_number: verificationNumber,
        rejection_reason: null,
        notes: input.notes || null,
        created_at: now,
        updated_at: now
      });
    }

    triggerFaultIfConfigured('BEFORE_ORDER_UPDATE');

    const nextFulfillment = input.requireDualApproval ? 'pending_acceptance' : 'payment_verified';
    order.payment_status = 'PAID';
    order.status = input.requireDualApproval ? 'pending' : (order.status === 'pending' ? 'processing' : order.status);
    order.fulfillment_status = nextFulfillment;
    order.paymentVerifiedAt = now;
    order.bankSlipDetails = {
      ...(order.bankSlipDetails || {}),
      verifiedBy,
      verifiedAt: now,
      receiptNumber,
      verificationNumber,
      isStatementMatched: true
    };

    canonicalSlip.status = 'VERIFIED';
    canonicalSlip.verified_by = verifiedBy;
    canonicalSlip.verified_at = now;
    canonicalSlip.is_statement_matched = true;
    canonicalSlip.updated_at = now;

    triggerFaultIfConfigured('BEFORE_INVENTORY_COMMIT');
    triggerFaultIfConfigured('BEFORE_ENTITLEMENT_INSERT');
    await InventoryReservationService.commitInventoryReservation(resolvedOrderId);

    triggerFaultIfConfigured('BEFORE_AUDIT_INSERT');
    await recordPaymentAuditEvent(null, {
      tenantId: order.tenantId,
      orderId: resolvedOrderId,
      paymentId: paymentId!,
      slipId: canonicalSlip.id,
      eventType: 'PAYMENT_VERIFIED',
      actorId: caller.id,
      actorRole: caller.role,
      referenceNo: refCheck.normalized,
      amountLkr: expectedAmount,
      fileHash: canonicalSlip.file_hash,
      metadata: { receiptNumber, verificationNumber, fulfillmentStatus: nextFulfillment }
    });

    await writeDatabase(db);
    return {
      success: true,
      orderId: resolvedOrderId,
      paymentId: paymentId!,
      slipId: canonicalSlip.id,
      receiptNumber,
      verificationNumber,
      fulfillmentStatus: nextFulfillment
    };
  } catch (err) {
    db.orders[ordIdx] = orderSnap;
    bankSlipMemoryStore.payments.clear();
    for (const [k, v] of paymentsSnap.entries()) bankSlipMemoryStore.payments.set(k, v);
    bankSlipMemoryStore.bankSlips.clear();
    for (const [k, v] of slipsSnap.entries()) bankSlipMemoryStore.bankSlips.set(k, v);
    bankSlipMemoryStore.auditEvents.length = auditLenSnap;
    throw err;
  }
}
