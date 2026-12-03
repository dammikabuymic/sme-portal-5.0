import { getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { validateExactPaymentAmount } from '../bankSlipValidationService';
import { generatePaymentId, generateSystemId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  ONLINE_GATEWAY_SET,
  SETTLED_STATUS_SET,
  INVALID_ORDER_STATUS_SET,
  assertOrderTenantAccessAndOnboarding,
  bankSlipMemoryStore,
  createServiceError,
  hasPaymentVerifyPermission,
  recordPaymentAuditEvent,
  selectCanonicalBankSlipRow,
  selectCanonicalPaymentRow,
  type InMemoryBankSlipRow,
  type InMemoryPaymentRow,
  type InMemoryPendingUpload
} from './bankSlipCore';
import type { RegisterBankSlipInput } from './bankSlipRegistration';

export async function registerBankSlipMemory(
  caller: { id: string; email?: string; role: string; tenantId?: string },
  tenantId: string,
  cleanRef: string,
  depositorName: string,
  input: RegisterBankSlipInput
) {
  const db = getCachedDb() || readDatabase();
  const order = (db.orders || []).find((o: any) => o.id === input.orderId || o.customId === input.orderId);
  if (!order) {
    throw createServiceError(404, 'ORDER_NOT_FOUND', `Order '${input.orderId}' was not found.`);
  }
  const resolvedOrderId = order.id;
  const rawOrderTenant = order.tenantId || order.tenant_id;
  if (!rawOrderTenant || !String(rawOrderTenant).trim()) {
    throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Order tenant context is missing or unresolved.');
  }
  const orderTenant = resolveCanonicalTenantId(rawOrderTenant);
  await assertOrderTenantAccessAndOnboarding(
    caller,
    orderTenant,
    'Store setup must be completed before registering bank deposit slips.'
  );

  const isStaff = hasPaymentVerifyPermission(caller.role);
  const ownsById = Boolean(order.userId && caller.id && order.userId === caller.id);
  const ownsByEmail = Boolean(
    caller.email && order.customerEmail &&
    String(caller.email).toLowerCase().trim() === String(order.customerEmail).toLowerCase().trim()
  );
  if (!isStaff && !ownsById && !ownsByEmail) {
    throw createServiceError(403, 'ORDER_OWNERSHIP_MISMATCH', 'Access denied: you do not own this order.');
  }

  const methodUpper = String(order.paymentMethod || '').toUpperCase().trim();
  if (ONLINE_GATEWAY_SET.has(methodUpper)) {
    throw createServiceError(400, 'ONLINE_GATEWAY_SLIP_FORBIDDEN', 'Bank slips cannot be submitted for online payment gateway orders.');
  }

  const payStatusUpper = String(order.payment_status || '').toUpperCase();
  const ordStatusUpper = String(order.status || '').toUpperCase();
  if (SETTLED_STATUS_SET.has(payStatusUpper)) {
    throw createServiceError(409, 'CONFLICT_ALREADY_VERIFIED', 'Payment has already been verified and settled.');
  }
  if (INVALID_ORDER_STATUS_SET.has(payStatusUpper) || INVALID_ORDER_STATUS_SET.has(ordStatusUpper)) {
    throw createServiceError(400, 'INVALID_STATUS', `Order status '${order.status}' does not accept bank slip submissions.`);
  }

  const expectedAmount = Number(order.total || 0);
  const amountCheck = validateExactPaymentAmount(input.amountLkr, expectedAmount);
  if (!amountCheck.valid) {
    throw createServiceError(400, 'AMOUNT_MISMATCH', amountCheck.message || 'Amount mismatch.');
  }

  let matchedPending: InMemoryPendingUpload | undefined;
  if (input.uploadId) {
    matchedPending = bankSlipMemoryStore.pendingUploads.get(input.uploadId);
    if (!matchedPending) {
      throw createServiceError(404, 'UPLOAD_NOT_FOUND', `Upload record '${input.uploadId}' was not found.`);
    }
  } else if (input.cloudinaryPublicId) {
    matchedPending = Array.from(bankSlipMemoryStore.pendingUploads.values()).find(
      (u) => u.cloudinary_public_id === input.cloudinaryPublicId && u.user_id === caller.id
    );
  }

  if (matchedPending) {
    if (!isStaff && matchedPending.user_id !== caller.id) {
      throw createServiceError(403, 'UPLOAD_OWNERSHIP_MISMATCH', 'Upload belongs to another user.');
    }
    if (matchedPending.order_id && matchedPending.order_id !== resolvedOrderId) {
      throw createServiceError(409, 'UPLOAD_ORDER_CONFLICT', 'Upload is bound to a different order.');
    }
    if (matchedPending.status === 'REGISTERED') {
      const existing = Array.from(bankSlipMemoryStore.bankSlips.values()).find(
        (s) => s.order_id === resolvedOrderId && s.reference_no.toUpperCase() === cleanRef && s.status !== 'REJECTED'
      );
      if (existing && payStatusUpper === 'SLIP_SUBMITTED') {
        return {
          success: true,
          idempotent: true,
          orderId: resolvedOrderId,
          paymentId: existing.payment_id,
          slipId: existing.id,
          status: existing.status,
          referenceNo: cleanRef,
          slip: existing
        };
      }
      throw createServiceError(409, 'UPLOAD_ALREADY_REGISTERED', 'Upload asset has already been registered.');
    }
    if (matchedPending.status !== 'UPLOADED') {
      throw createServiceError(409, 'UPLOAD_NOT_REGISTERABLE', `Upload is in state '${matchedPending.status}'.`);
    }
    if (
      (input.cloudinaryPublicId && matchedPending.cloudinary_public_id !== input.cloudinaryPublicId) ||
      (matchedPending.cloudinary_url && input.slipUrl !== matchedPending.cloudinary_url)
    ) {
      throw createServiceError(422, 'UPLOAD_METADATA_MISMATCH', 'Submitted slip metadata mismatch.');
    }
  }

  for (const p of bankSlipMemoryStore.payments.values()) {
    if (
      p.order_id !== resolvedOrderId &&
      p.payment_reference?.toUpperCase().trim() === cleanRef &&
      p.status.toUpperCase() !== 'REJECTED' &&
      !ONLINE_GATEWAY_SET.has(p.gateway.toUpperCase())
    ) {
      throw createServiceError(409, 'DUPLICATE_PAYMENT_REFERENCE', `Bank reference '${cleanRef}' is already used on another order.`);
    }
  }
  for (const s of bankSlipMemoryStore.bankSlips.values()) {
    if (s.order_id !== resolvedOrderId && s.reference_no.toUpperCase().trim() === cleanRef && s.status.toUpperCase() !== 'REJECTED') {
      throw createServiceError(409, 'DUPLICATE_PAYMENT_REFERENCE', `Bank reference '${cleanRef}' is already attached to another order.`);
    }
  }

  const orderPayments = Array.from(bankSlipMemoryStore.payments.values()).filter((p) => p.order_id === resolvedOrderId);
  let payRow = selectCanonicalPaymentRow(orderPayments) as InMemoryPaymentRow | null;
  if (payRow && SETTLED_STATUS_SET.has(payRow.status.toUpperCase())) {
    throw createServiceError(409, 'CONFLICT_ALREADY_VERIFIED', 'Payment already verified.');
  }

  const now = new Date().toISOString();
  if (payRow && payRow.status.toUpperCase() !== 'REJECTED') {
    payRow.payment_reference = cleanRef;
    payRow.amount = expectedAmount;
    payRow.amount_lkr = Math.round(expectedAmount);
    payRow.status = 'SLIP_SUBMITTED';
    payRow.normalized_status = 'PENDING';
    payRow.is_statement_matched = false;
    payRow.statement_match_date = null;
    payRow.verified_by = null;
    payRow.verified_at = null;
    payRow.rejection_reason = null;
    payRow.updated_at = now;
  } else {
    const newPayId = generatePaymentId('bank_transfer');
    payRow = {
      id: newPayId,
      payment_id: newPayId,
      order_id: resolvedOrderId,
      tenant_id: resolveCanonicalTenantId(order.tenantId || tenantId),
      provider: 'bank_transfer',
      gateway: 'BANK_TRANSFER',
      payment_reference: cleanRef,
      amount: expectedAmount,
      amount_lkr: Math.round(expectedAmount),
      currency: 'LKR',
      normalized_status: 'PENDING',
      status: 'SLIP_SUBMITTED',
      signature_verified: false,
      is_statement_matched: false,
      statement_match_date: null,
      verified_by: null,
      verified_at: null,
      receipt_number: null,
      verification_number: null,
      rejection_reason: null,
      notes: input.notes || null,
      created_at: now,
      updated_at: now
    };
    bankSlipMemoryStore.payments.set(payRow.id, payRow);
  }

  const activeSlip = Array.from(bankSlipMemoryStore.bankSlips.values())
    .filter((s) => (s.order_id === resolvedOrderId || s.payment_id === payRow!.id) && s.status !== 'REJECTED')
    .sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime())[0];

  const isPdf = (input.fileMimeType === 'application/pdf') || (input.resourceType === 'raw') || input.slipUrl.toLowerCase().includes('.pdf');
  const resolvedResourceType: 'image' | 'raw' = input.resourceType === 'raw' || isPdf ? 'raw' : 'image';
  const resolvedFormat = input.format || (isPdf ? 'pdf' : 'png');
  const resolvedMime = input.fileMimeType || (isPdf ? 'application/pdf' : 'image/png');
  const depositDate = input.depositDate || now.slice(0, 10);
  const resolvedPublicId = input.cloudinaryPublicId || matchedPending?.cloudinary_public_id || '';

  let savedSlip: InMemoryBankSlipRow;
  if (activeSlip) {
    activeSlip.payment_id = payRow.id;
    activeSlip.user_id = order.userId || caller.id;
    activeSlip.depositor_name = depositorName;
    activeSlip.deposit_date = depositDate;
    activeSlip.bank_name = input.bankName || 'Bank Transfer';
    activeSlip.branch_name = input.branchName || '';
    activeSlip.last_four_digits = (input.lastFourDigits || '').slice(-4);
    activeSlip.destination_account = input.destinationAccount || '';
    activeSlip.reference_no = cleanRef;
    activeSlip.deposit_ref_number = cleanRef;
    activeSlip.amount_lkr = Math.round(Number(input.amountLkr));
    activeSlip.slip_url = input.slipUrl;
    activeSlip.cloudinary_public_id = resolvedPublicId;
    activeSlip.file_hash = input.fileHash || '';
    activeSlip.resource_type = resolvedResourceType;
    activeSlip.format = resolvedFormat;
    activeSlip.original_filename = input.originalFilename || (isPdf ? 'receipt.pdf' : 'receipt.png');
    activeSlip.file_mime_type = resolvedMime;
    activeSlip.status = 'SUBMITTED';
    activeSlip.is_statement_matched = false;
    activeSlip.statement_match_date = null;
    activeSlip.verified_by = null;
    activeSlip.verified_at = null;
    activeSlip.rejection_reason = null;
    activeSlip.notes = input.notes || null;
    activeSlip.receipt_deletion_status = 'PENDING_RETENTION';
    activeSlip.receipt_deletion_due_at = null;
    activeSlip.receipt_deleted_at = null;
    activeSlip.uploaded_at = now;
    activeSlip.updated_at = now;
    savedSlip = activeSlip;
  } else {
    savedSlip = {
      id: generateSystemId('BNK', 'SLIP'),
      deposit_ref_number: cleanRef,
      payment_id: payRow.id,
      order_id: resolvedOrderId,
      user_id: order.userId || caller.id,
      tenant_id: resolveCanonicalTenantId(order.tenantId || tenantId),
      depositor_name: depositorName,
      deposit_date: depositDate,
      bank_name: input.bankName || 'Bank Transfer',
      branch_name: input.branchName || '',
      last_four_digits: (input.lastFourDigits || '').slice(-4),
      destination_account: input.destinationAccount || '',
      reference_no: cleanRef,
      amount_lkr: Math.round(Number(input.amountLkr)),
      slip_url: input.slipUrl,
      cloudinary_public_id: resolvedPublicId,
      file_hash: input.fileHash || '',
      resource_type: resolvedResourceType,
      format: resolvedFormat,
      original_filename: input.originalFilename || (isPdf ? 'receipt.pdf' : 'receipt.png'),
      file_mime_type: resolvedMime,
      status: 'SUBMITTED',
      is_statement_matched: false,
      statement_match_date: null,
      verified_by: null,
      verified_at: null,
      rejection_reason: null,
      notes: input.notes || null,
      receipt_deletion_status: 'PENDING_RETENTION',
      receipt_deletion_due_at: null,
      receipt_deleted_at: null,
      retention_hold: false,
      retention_hold_reason: null,
      exam_completed_at: null,
      completed_at: null,
      qualifying_attempt_id: null,
      dispute_reason: null,
      uploaded_at: now,
      updated_at: now
    };
    bankSlipMemoryStore.bankSlips.set(savedSlip.id, savedSlip);
  }

  if (matchedPending) {
    matchedPending.status = 'REGISTERED';
    matchedPending.order_id = resolvedOrderId;
    matchedPending.registered_at = now;
    matchedPending.updated_at = now;
  }

  const slipDetails = {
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
    slipId: savedSlip.id,
    uploadId: matchedPending?.id,
    cloudinaryPublicId: resolvedPublicId,
    fileHash: input.fileHash || '',
    resourceType: resolvedResourceType,
    format: resolvedFormat,
    originalFilename: savedSlip.original_filename,
    fileMimeType: resolvedMime
  };

  order.payment_status = 'SLIP_SUBMITTED';
  order.bankSlipUrl = input.slipUrl;
  order.bankSlipTiming = 'now';
  order.bankSlipUploadedAt = now;
  order.bankSlipDetails = slipDetails;
  order.bankSlipHistory = Array.from(bankSlipMemoryStore.bankSlips.values())
    .filter((s) => s.order_id === resolvedOrderId)
    .sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime());

  await writeDatabase(db);

  await recordPaymentAuditEvent(null, {
    tenantId,
    orderId: resolvedOrderId,
    paymentId: payRow.id,
    slipId: savedSlip.id,
    eventType: 'SLIP_UPLOADED',
    actorId: caller.id,
    actorRole: caller.role,
    referenceNo: cleanRef,
    amountLkr: Number(input.amountLkr),
    fileHash: input.fileHash || null
  });

  return {
    success: true,
    orderId: resolvedOrderId,
    paymentId: payRow.id,
    slipId: savedSlip.id,
    status: 'SUBMITTED',
    referenceNo: cleanRef,
    slip: savedSlip
  };
}
