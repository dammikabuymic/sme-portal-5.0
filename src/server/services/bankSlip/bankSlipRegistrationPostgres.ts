import { DbTransactionClient } from '../../database/transaction';
import { validateExactPaymentAmount } from '../bankSlipValidationService';
import { generatePaymentId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  ONLINE_GATEWAY_SET,
  SETTLED_STATUS_SET,
  INVALID_ORDER_STATUS_SET,
  assertOrderTenantAccessAndOnboarding,
  createServiceError,
  hasPaymentVerifyPermission,
  isUniqueViolation23505,
  recordPaymentAuditEvent,
  selectCanonicalPaymentRow,
  syncOrderInCachedDb
} from './bankSlipCore';
import { upsertBankSlipRowPostgres } from './bankSlipRegistrationPostgresHelpers';
import type { RegisterBankSlipInput } from './bankSlipRegistration';

export async function registerBankSlipPostgres(
  tx: DbTransactionClient,
  caller: { id: string; email?: string; role: string; tenantId?: string },
  _tenantId: string,
  cleanRef: string,
  depositorName: string,
  input: RegisterBankSlipInput
) {
  const orderRes = await tx.query(
    `SELECT * FROM orders WHERE (id = $1 OR custom_id = $1) FOR UPDATE;`,
    [input.orderId]
  );
  if (orderRes.rows.length === 0) {
    throw createServiceError(404, 'ORDER_NOT_FOUND', `Order '${input.orderId}' was not found.`);
  }
  const order = orderRes.rows[0];
  const resolvedOrderId = String(order.id);
  const rawOrderTenant = order.tenant_id || order.tenantId;
  if (!rawOrderTenant || !String(rawOrderTenant).trim()) {
    throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Order tenant context is missing or unresolved.');
  }
  const resolvedTenant = resolveCanonicalTenantId(rawOrderTenant);
  await assertOrderTenantAccessAndOnboarding(
    caller,
    resolvedTenant,
    'Store setup must be completed before registering bank deposit slips.'
  );

  const isStaff = hasPaymentVerifyPermission(caller.role);
  const ownsById = Boolean(order.user_id && caller.id && order.user_id === caller.id);
  const ownsByEmail = Boolean(
    caller.email &&
    order.customer_email &&
    String(caller.email).toLowerCase().trim() === String(order.customer_email).toLowerCase().trim()
  );
  if (!isStaff && !ownsById && !ownsByEmail) {
    throw createServiceError(403, 'ORDER_OWNERSHIP_MISMATCH', 'Access denied: you do not own this order.');
  }

  const methodUpper = String(order.payment_method || '').toUpperCase().trim();
  if (ONLINE_GATEWAY_SET.has(methodUpper)) {
    throw createServiceError(400, 'ONLINE_GATEWAY_SLIP_FORBIDDEN', 'Bank slips cannot be submitted for online payment gateway orders.');
  }

  const orderPayStatusUpper = String(order.payment_status || '').toUpperCase().trim();
  const orderStatusUpper = String(order.status || '').toUpperCase().trim();
  if (SETTLED_STATUS_SET.has(orderPayStatusUpper)) {
    throw createServiceError(409, 'CONFLICT_ALREADY_VERIFIED', 'Payment has already been verified and settled.');
  }
  if (INVALID_ORDER_STATUS_SET.has(orderPayStatusUpper) || INVALID_ORDER_STATUS_SET.has(orderStatusUpper)) {
    throw createServiceError(400, 'INVALID_STATUS', `Order status '${order.status}' does not accept bank slip submissions.`);
  }

  const expectedAmount = Number(order.total || 0);
  const amountCheck = validateExactPaymentAmount(input.amountLkr, expectedAmount);
  if (!amountCheck.valid) {
    throw createServiceError(400, 'AMOUNT_MISMATCH', amountCheck.message || 'Amount mismatch.');
  }

  let matchedPending: any = null;
  if (input.uploadId) {
    const uplRes = await tx.query(`SELECT * FROM pending_uploads WHERE id = $1 FOR UPDATE;`, [input.uploadId]);
    if (uplRes.rows.length === 0) {
      throw createServiceError(404, 'UPLOAD_NOT_FOUND', `Upload record '${input.uploadId}' was not found.`);
    }
    matchedPending = uplRes.rows[0];
  } else if (input.cloudinaryPublicId) {
    const uplRes = await tx.query(
      `SELECT * FROM pending_uploads WHERE cloudinary_public_id = $1 AND user_id = $2 ORDER BY created_at DESC LIMIT 1 FOR UPDATE;`,
      [input.cloudinaryPublicId, caller.id]
    );
    if (uplRes.rows.length > 0) matchedPending = uplRes.rows[0];
  }

  if (matchedPending) {
    if (!isStaff && matchedPending.user_id !== caller.id) {
      throw createServiceError(403, 'UPLOAD_OWNERSHIP_MISMATCH', 'Upload belongs to another user.');
    }
    if (matchedPending.order_id && matchedPending.order_id !== resolvedOrderId) {
      throw createServiceError(409, 'UPLOAD_ORDER_CONFLICT', 'Upload is bound to a different order.');
    }
    const uplStatus = String(matchedPending.status || '').toUpperCase();
    if (uplStatus === 'REGISTERED') {
      const existingSlipCheck = await tx.query(
        `SELECT * FROM bank_slips WHERE order_id = $1 AND UPPER(TRIM(reference_no)) = $2 AND status != 'REJECTED' LIMIT 1;`,
        [resolvedOrderId, cleanRef]
      );
      if (existingSlipCheck.rows.length > 0 && orderPayStatusUpper === 'SLIP_SUBMITTED') {
        const s = existingSlipCheck.rows[0];
        return {
          success: true,
          idempotent: true,
          orderId: resolvedOrderId,
          paymentId: s.payment_id,
          slipId: s.id,
          status: s.status,
          referenceNo: cleanRef,
          slip: s
        };
      }
      throw createServiceError(409, 'UPLOAD_ALREADY_REGISTERED', 'Upload asset has already been registered.');
    }
    if (uplStatus !== 'UPLOADED') {
      throw createServiceError(409, 'UPLOAD_NOT_REGISTERABLE', `Upload is in state '${uplStatus}' and cannot be registered.`);
    }

    if (
      (input.cloudinaryPublicId && matchedPending.cloudinary_public_id !== input.cloudinaryPublicId) ||
      (matchedPending.cloudinary_url && input.slipUrl !== matchedPending.cloudinary_url)
    ) {
      throw createServiceError(422, 'UPLOAD_METADATA_MISMATCH', 'Submitted slip URL or public ID does not match verified Phase-2 upload.');
    }
  }

  const dupPay = await tx.query(
    `SELECT id, order_id FROM payments
     WHERE UPPER(TRIM(payment_reference)) = $1
       AND order_id != $2
       AND UPPER(TRIM(COALESCE(status, ''))) != 'REJECTED'
       AND UPPER(TRIM(COALESCE(gateway, ''))) NOT IN ('PAYHERE','STRIPE','CARD_PAYHERE','GENIE','KOKO','WEBXPAY','ONLINE_GATEWAY','IPG')
     FOR UPDATE;`,
    [cleanRef, resolvedOrderId]
  );
  if (dupPay.rows.length > 0) {
    throw createServiceError(409, 'DUPLICATE_PAYMENT_REFERENCE', `Bank reference '${cleanRef}' is already used on another active payment.`);
  }

  const dupSlip = await tx.query(
    `SELECT id, order_id FROM bank_slips
     WHERE UPPER(TRIM(reference_no)) = $1
       AND order_id != $2
       AND UPPER(TRIM(COALESCE(status, ''))) != 'REJECTED'
     FOR UPDATE;`,
    [cleanRef, resolvedOrderId]
  );
  if (dupSlip.rows.length > 0) {
    throw createServiceError(409, 'DUPLICATE_PAYMENT_REFERENCE', `Bank reference '${cleanRef}' is already attached to another order.`);
  }

  const payRowsRes = await tx.query(
    `SELECT * FROM payments WHERE order_id = $1 FOR UPDATE;`,
    [resolvedOrderId]
  );
  const canonicalPay = selectCanonicalPaymentRow(payRowsRes.rows);
  if (canonicalPay && SETTLED_STATUS_SET.has(String(canonicalPay.status || '').toUpperCase())) {
    throw createServiceError(409, 'CONFLICT_ALREADY_VERIFIED', 'Canonical payment for this order is already verified.');
  }

  let paymentId: string;
  try {
    if (canonicalPay && String(canonicalPay.status || '').toUpperCase() !== 'REJECTED') {
      paymentId = canonicalPay.id;
      await tx.query(
        `UPDATE payments
         SET gateway = 'BANK_TRANSFER',
             provider = 'bank_transfer',
             payment_reference = $1,
             amount = $2,
             amount_lkr = $3,
             status = 'SLIP_SUBMITTED',
             normalized_status = 'PENDING',
             is_statement_matched = FALSE,
             statement_match_date = NULL,
             verified_by = NULL,
             verified_at = NULL,
             rejection_reason = NULL,
             updated_at = NOW()
         WHERE id = $4;`,
        [cleanRef, expectedAmount, Math.round(expectedAmount), paymentId]
      );
    } else {
      paymentId = generatePaymentId('bank_transfer');
      await tx.query(
        `INSERT INTO payments (
           id, payment_id, order_id, tenant_id, provider, gateway, payment_reference,
           transaction_id, amount, amount_lkr, currency, normalized_status, status,
           signature_verified, is_statement_matched, statement_match_date, notes, created_at, updated_at
         ) VALUES (
           $1, $1, $2, $3, 'bank_transfer', 'BANK_TRANSFER', $4,
           $4, $5, $6, 'LKR', 'PENDING', 'SLIP_SUBMITTED',
           FALSE, FALSE, NULL, $7, NOW(), NOW()
         );`,
        [paymentId, resolvedOrderId, resolvedTenant, cleanRef, expectedAmount, Math.round(expectedAmount), input.notes || 'Bank slip submitted']
      );
    }
  } catch (err: any) {
    if (isUniqueViolation23505(err)) {
      throw createServiceError(409, 'DUPLICATE_PAYMENT_REFERENCE', `Bank reference '${cleanRef}' is already registered on another active order.`);
    }
    throw err;
  }

  const isPdf = (input.fileMimeType === 'application/pdf') || (input.resourceType === 'raw') || input.slipUrl.toLowerCase().includes('.pdf');
  const resolvedResourceType = input.resourceType === 'raw' || isPdf ? 'raw' : 'image';
  const resolvedFormat = input.format || (isPdf ? 'pdf' : 'png');
  const resolvedMime = input.fileMimeType || (isPdf ? 'application/pdf' : 'image/png');
  const resolvedPublicId = input.cloudinaryPublicId || matchedPending?.cloudinary_public_id || '';
  const depositDate = input.depositDate || new Date().toISOString().slice(0, 10);

  const { slipId, savedSlipRow } = await upsertBankSlipRowPostgres({
    tx,
    paymentId,
    resolvedOrderId,
    orderUserId: order.user_id || caller.id,
    resolvedTenant,
    depositorName,
    depositDate,
    cleanRef,
    resolvedPublicId,
    resolvedResourceType,
    resolvedFormat,
    resolvedMime,
    isPdf,
    input
  });

  if (matchedPending) {
    await tx.query(
      `UPDATE pending_uploads
       SET status = 'REGISTERED',
           order_id = $1,
           registered_at = NOW(),
           updated_at = NOW()
       WHERE id = $2;`,
      [resolvedOrderId, matchedPending.id]
    );
  }

  const slipDetailsJson = {
    depositDate,
    depositAmount: Number(input.amountLkr),
    bankName: input.bankName || 'Bank Transfer',
    branchName: input.branchName || '',
    lastFourDigits: (input.lastFourDigits || '').slice(-4),
    referenceNo: cleanRef,
    destinationAccount: input.destinationAccount || '',
    depositorName,
    notes: input.notes || '',
    isStatementMatched: false,
    slipId,
    uploadId: matchedPending?.id,
    cloudinaryPublicId: resolvedPublicId,
    fileHash: input.fileHash || '',
    resourceType: resolvedResourceType,
    format: resolvedFormat,
    originalFilename: input.originalFilename || '',
    fileMimeType: resolvedMime
  };

  await tx.query(
    `UPDATE orders
     SET payment_status = 'SLIP_SUBMITTED',
         bank_slip_url = $1,
         bank_slip_timing = 'now',
         bank_slip_uploaded_at = NOW(),
         bank_slip_details = $2,
         updated_at = NOW()
     WHERE id = $3;`,
    [input.slipUrl, JSON.stringify(slipDetailsJson), resolvedOrderId]
  );

  await recordPaymentAuditEvent(tx, {
    tenantId: resolvedTenant,
    orderId: resolvedOrderId,
    paymentId,
    slipId,
    eventType: 'SLIP_UPLOADED',
    actorId: caller.id,
    actorRole: caller.role,
    referenceNo: cleanRef,
    amountLkr: Number(input.amountLkr),
    fileHash: input.fileHash || null,
    metadata: {
      uploadId: matchedPending?.id || null,
      resourceType: resolvedResourceType,
      format: resolvedFormat,
      fileMimeType: resolvedMime
    }
  });

  syncOrderInCachedDb(resolvedOrderId, {
    payment_status: 'SLIP_SUBMITTED',
    bankSlipUrl: input.slipUrl,
    bankSlipTiming: 'now',
    bankSlipUploadedAt: new Date().toISOString(),
    bankSlipDetails: slipDetailsJson
  });

  return {
    success: true,
    orderId: resolvedOrderId,
    paymentId,
    slipId,
    status: 'SUBMITTED',
    referenceNo: cleanRef,
    slip: savedSlipRow
  };
}
