import { DbTransactionClient } from '../../database/transaction';
import {
  normalizeBankReference,
  validateExactPaymentAmount,
  isValidSlipAttachment
} from '../bankSlipValidationService';
import { generatePaymentId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  SETTLED_STATUS_SET,
  assertOrderTenantAccessAndOnboarding,
  createServiceError,
  nextSequenceNumber,
  recordPaymentAuditEvent,
  selectCanonicalBankSlipRow,
  selectCanonicalPaymentRow,
  syncOrderInCachedDb,
  triggerFaultIfConfigured
} from './bankSlipCore';
import type { AdminVerifyBankPaymentInput } from './bankSlipVerification';

export async function verifyBankPostgres(
  tx: DbTransactionClient,
  caller: { id: string; email?: string; role: string; tenantId?: string },
  input: AdminVerifyBankPaymentInput
) {
  const ordRes = await tx.query(`SELECT * FROM orders WHERE (id = $1 OR custom_id = $1) FOR UPDATE;`, [input.orderId]);
  if (ordRes.rows.length === 0) {
    throw createServiceError(404, 'ORDER_NOT_FOUND', `Order '${input.orderId}' not found.`);
  }
  const order = ordRes.rows[0];
  const resolvedOrderId = String(order.id);
  const rawTenant = order.tenant_id || order.tenantId;
  if (!rawTenant || !String(rawTenant).trim()) {
    throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Order tenant context is missing or unresolved.');
  }
  const resolvedTenant = resolveCanonicalTenantId(rawTenant);

  await assertOrderTenantAccessAndOnboarding(
    caller,
    resolvedTenant,
    'Store setup must be completed before verifying bank payment slips.'
  );

  const expectedAmount = Number(order.total || 0);

  const payRes = await tx.query(`SELECT * FROM payments WHERE order_id = $1 FOR UPDATE;`, [resolvedOrderId]);
  const canonicalPay = selectCanonicalPaymentRow(payRes.rows);

  const slipRes = await tx.query(`SELECT * FROM bank_slips WHERE order_id = $1 FOR UPDATE;`, [resolvedOrderId]);
  const canonicalSlip = selectCanonicalBankSlipRow(slipRes.rows);

  const ordPayStatus = String(order.payment_status || '').toUpperCase();
  const payStatus = String(canonicalPay?.status || '').toUpperCase();

  if (SETTLED_STATUS_SET.has(ordPayStatus) || SETTLED_STATUS_SET.has(payStatus)) {
    const fulfStatus = String(order.fulfillment_status || '').toUpperCase();
    if (['SUSPENDED', 'REVOKED', 'EXPIRED', 'EXHAUSTED', 'CANCELLED'].includes(fulfStatus)) {
      throw createServiceError(409, 'CONFLICT_FULFILLMENT_BLOCKED', 'Cannot reactivate revoked or cancelled order fulfillment.');
    }
    if (canonicalPay && (!SETTLED_STATUS_SET.has(ordPayStatus) || order.status === 'pending')) {
      await tx.query(
        `UPDATE orders SET payment_status = 'PAID', status = CASE WHEN status = 'pending' THEN 'processing' ELSE status END, updated_at = NOW() WHERE id = $1;`,
        [resolvedOrderId]
      );
    }
    return {
      success: true,
      idempotent: true,
      code: 'CONFLICT_ALREADY_VERIFIED',
      orderId: resolvedOrderId,
      paymentId: canonicalPay?.id || '',
      slipId: canonicalSlip?.id,
      receiptNumber: canonicalPay?.receipt_number,
      verificationNumber: canonicalPay?.verification_number,
      fulfillmentStatus: order.fulfillment_status || 'payment_verified'
    };
  }

  if (!canonicalSlip || !isValidSlipAttachment(canonicalSlip.slip_url, canonicalSlip.status)) {
    throw createServiceError(400, 'MISSING_ATTACHMENT', 'A valid non-rejected bank deposit slip attachment is required.');
  }

  const amtToVerify = input.approvedAmountLkr !== undefined ? input.approvedAmountLkr : canonicalSlip.amount_lkr;
  const amtCheck = validateExactPaymentAmount(amtToVerify, expectedAmount);
  if (!amtCheck.valid) {
    throw createServiceError(400, 'AMOUNT_MISMATCH', amtCheck.message || 'Deposited amount does not match order total.');
  }

  const slipAmtCheck = validateExactPaymentAmount(canonicalSlip.amount_lkr, expectedAmount);
  if (!slipAmtCheck.valid) {
    throw createServiceError(400, 'AMOUNT_MISMATCH', slipAmtCheck.message || 'Slip amount does not match order total.');
  }

  const isMatched = Boolean(canonicalSlip.is_statement_matched || canonicalPay?.is_statement_matched);
  if (!isMatched) {
    throw createServiceError(400, 'RECONCILIATION_REQUIRED', 'Bank statement reconciliation must be confirmed before payment verification.');
  }

  const refCheck = normalizeBankReference(canonicalSlip.reference_no || canonicalPay?.payment_reference);
  if (!refCheck.valid) {
    throw createServiceError(400, 'INVALID_PAYMENT_REFERENCE', refCheck.message || 'Normalized bank reference is required.');
  }
  const cleanRef = refCheck.normalized;

  const dupOther = await tx.query(
    `SELECT id FROM bank_slips WHERE UPPER(TRIM(reference_no)) = $1 AND order_id != $2 AND UPPER(TRIM(COALESCE(status, ''))) != 'REJECTED' FOR UPDATE;`,
    [cleanRef, resolvedOrderId]
  );
  if (dupOther.rows.length > 0) {
    throw createServiceError(409, 'DUPLICATE_PAYMENT_REFERENCE', `Reference '${cleanRef}' is already verified on another order.`);
  }

  const receiptNumber = canonicalPay?.receipt_number || (await nextSequenceNumber(tx, 'REC'));
  const verificationNumber = canonicalPay?.verification_number || (await nextSequenceNumber(tx, 'VER'));
  const verifiedBy = caller.email || caller.id;
  const statementMatchDate = canonicalSlip.statement_match_date || canonicalPay?.statement_match_date || new Date().toISOString();

  let paymentId = canonicalPay?.id;
  if (paymentId) {
    await tx.query(
      `UPDATE payments
       SET status = 'VERIFIED',
           normalized_status = 'PAID',
           payment_reference = $1,
           amount_lkr = $2,
           verified_by = $3,
           verified_at = NOW(),
           is_statement_matched = TRUE,
           statement_match_date = $4,
           receipt_number = $5,
           verification_number = $6,
           notes = COALESCE($7, notes),
           updated_at = NOW()
       WHERE id = $8;`,
      [cleanRef, Math.round(expectedAmount), verifiedBy, statementMatchDate, receiptNumber, verificationNumber, input.notes || null, paymentId]
    );
  } else {
    paymentId = generatePaymentId('bank_transfer');
    await tx.query(
      `INSERT INTO payments (
         id, payment_id, order_id, tenant_id, provider, gateway, payment_reference,
         transaction_id, amount, amount_lkr, currency, normalized_status, status,
         signature_verified, is_statement_matched, statement_match_date,
         verified_by, verified_at, receipt_number, verification_number, notes, created_at, updated_at
       ) VALUES (
         $1, $1, $2, $3, 'bank_transfer', 'BANK_TRANSFER', $4,
         $4, $5, $6, 'LKR', 'PAID', 'VERIFIED',
         TRUE, TRUE, $7, $8, NOW(), $9, $10, $11, NOW(), NOW()
       );`,
      [paymentId, resolvedOrderId, resolvedTenant, cleanRef, expectedAmount, Math.round(expectedAmount), statementMatchDate, verifiedBy, receiptNumber, verificationNumber, input.notes || null]
    );
  }

  triggerFaultIfConfigured('BEFORE_ORDER_UPDATE');

  const nextFulfillment = input.requireDualApproval ? 'pending_acceptance' : 'payment_verified';
  const nextOrderStatus = input.requireDualApproval ? 'pending' : (order.status === 'pending' ? 'processing' : order.status);
  const existingDetails = typeof order.bank_slip_details === 'string'
    ? JSON.parse(order.bank_slip_details || '{}')
    : (order.bank_slip_details || {});
  const updatedDetails = {
    ...existingDetails,
    verifiedBy,
    verifiedAt: new Date().toISOString(),
    receiptNumber,
    verificationNumber,
    isStatementMatched: true,
    statementMatchDate
  };

  await tx.query(
    `UPDATE orders
     SET payment_status = 'PAID',
         status = $1,
         fulfillment_status = $2,
         payment_verified_at = NOW(),
         bank_slip_details = $3,
         updated_at = NOW()
     WHERE id = $4;`,
    [nextOrderStatus, nextFulfillment, JSON.stringify(updatedDetails), resolvedOrderId]
  );

  await tx.query(
    `UPDATE bank_slips
     SET status = 'VERIFIED',
         verified_by = $1,
         verified_at = NOW(),
         is_statement_matched = TRUE,
         statement_match_date = $2,
         notes = COALESCE($3, notes),
         updated_at = NOW()
     WHERE id = $4;`,
    [verifiedBy, statementMatchDate, input.notes || null, canonicalSlip.id]
  );

  triggerFaultIfConfigured('BEFORE_INVENTORY_COMMIT');
  triggerFaultIfConfigured('BEFORE_ENTITLEMENT_INSERT');

  await tx.query(
    `WITH committed_items AS (
       UPDATE inventory_reservations
       SET status = 'COMMITTED', updated_at = CURRENT_TIMESTAMP
       WHERE order_id = $1 AND status = 'RESERVED'
       RETURNING product_id, quantity
     )
     UPDATE products p
     SET stock = GREATEST(0, p.stock - ci.total_qty)
     FROM (
       SELECT product_id, SUM(quantity)::int AS total_qty
       FROM committed_items
       GROUP BY product_id
     ) ci
     WHERE p.id = ci.product_id;`,
    [resolvedOrderId]
  );

  if (tx.isTransactional) {
    await tx.query(`SAVEPOINT sp_ref_track;`).catch(() => {});
  }
  try {
    await tx.query(
      `UPDATE referral_tracking SET status = 'confirmed' WHERE order_id = $1 AND status = 'pending';`,
      [resolvedOrderId]
    );
    if (tx.isTransactional) {
      await tx.query(`RELEASE SAVEPOINT sp_ref_track;`).catch(() => {});
    }
  } catch {
    if (tx.isTransactional) {
      await tx.query(`ROLLBACK TO SAVEPOINT sp_ref_track;`).catch(() => {});
    }
  }

  triggerFaultIfConfigured('BEFORE_AUDIT_INSERT');

  await recordPaymentAuditEvent(tx, {
    tenantId: resolvedTenant,
    orderId: resolvedOrderId,
    paymentId,
    slipId: canonicalSlip.id,
    eventType: 'PAYMENT_VERIFIED',
    actorId: caller.id,
    actorRole: caller.role,
    referenceNo: cleanRef,
    amountLkr: expectedAmount,
    fileHash: canonicalSlip.file_hash || null,
    metadata: {
      receiptNumber,
      verificationNumber,
      fulfillmentStatus: nextFulfillment
    }
  });

  syncOrderInCachedDb(resolvedOrderId, {
    payment_status: 'PAID',
    status: nextOrderStatus,
    fulfillment_status: nextFulfillment,
    paymentVerifiedAt: new Date().toISOString(),
    bankSlipDetails: updatedDetails
  });

  return {
    success: true,
    orderId: resolvedOrderId,
    paymentId,
    slipId: canonicalSlip.id,
    receiptNumber,
    verificationNumber,
    fulfillmentStatus: nextFulfillment
  };
}
