import { withDatabaseTransaction, DbTransactionClient } from '../../database/transaction';
import { getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { isCloudflareEdgeRuntime, isProductionEnvironment } from '../../core/environment';
import {
  normalizeBankReference,
  validateExactPaymentAmount,
  isValidSlipAttachment
} from '../bankSlipValidationService';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { resolveTenantOnboardingState } from '../../middleware/tenantGuard';
import {
  assertNonEmptyCallerTenant,
  assertOrderTenantAccessAndOnboarding,
  bankSlipMemoryStore,
  createServiceError,
  hasPaymentVerifyPermission,
  isSuperAdminUser,
  isUniqueViolation23505,
  selectCanonicalBankSlipRow,
  selectCanonicalPaymentRow,
  shouldUsePostgres,
  syncOrderInCachedDb,
  type BankSlipTransactionOptions,
  type InMemoryBankSlipRow,
  type InMemoryPaymentRow
} from './bankSlipCore';

export interface SaveReconciliationInput {
  orderId: string;
  referenceNo?: string;
  amountLkr?: number;
  bankName?: string;
  branchName?: string;
  depositDate?: string;
  statementMatchDate?: string;
  isStatementMatched: boolean;
  notes?: string;
}

export async function saveReconciliationData(
  caller: { id: string; email?: string; role: string; tenantId?: string },
  input: SaveReconciliationInput,
  options?: BankSlipTransactionOptions
) {
  if (isSuperAdminUser(caller.role)) {
    throw createServiceError(403, 'FORBIDDEN_SEPARATION_OF_DUTIES', 'SuperAdmin cannot perform merchant payment reconciliation.');
  }

  if (!hasPaymentVerifyPermission(caller.role)) {
    throw createServiceError(403, 'FORBIDDEN', 'Insufficient permissions: payment:verify privilege required.');
  }

  assertNonEmptyCallerTenant(caller);
  const callerTenant = resolveCanonicalTenantId(caller.tenantId!);
  const onboardingResolution = await resolveTenantOnboardingState(callerTenant);
  if (onboardingResolution.unavailable) {
    throw createServiceError(503, 'ONBOARDING_STATUS_UNAVAILABLE', onboardingResolution.message);
  }
  if (!onboardingResolution.completed) {
    throw createServiceError(403, 'STORE_SETUP_REQUIRED', 'Store setup must be completed before performing payment reconciliation.');
  }

  const failClosed = isProductionEnvironment(options?.secrets) || isCloudflareEdgeRuntime(options?.secrets);
  if (failClosed && !shouldUsePostgres()) {
    throw createServiceError(503, 'DATABASE_UNAVAILABLE', 'PostgreSQL/Neon database is required in production or Cloudflare runtime.');
  }

  return await withDatabaseTransaction(async (tx) => {
    if (failClosed && !tx.isTransactional) {
      throw createServiceError(503, 'TRANSACTION_UNAVAILABLE', 'A real database transaction is required for payment reconciliation.');
    }
    if (shouldUsePostgres()) {
      return await saveReconciliationPostgres(tx, caller, input);
    }
    return await saveReconciliationMemory(caller, input);
  }, { secrets: options?.secrets, createPoolFn: options?.createPoolFn });
}

async function saveReconciliationPostgres(
  tx: DbTransactionClient,
  caller: { id: string; email?: string; role: string; tenantId?: string },
  input: SaveReconciliationInput
) {
  const ordRes = await tx.query(`SELECT * FROM orders WHERE (id = $1 OR custom_id = $1) FOR UPDATE;`, [input.orderId]);
  if (ordRes.rows.length === 0) {
    throw createServiceError(404, 'ORDER_NOT_FOUND', `Order '${input.orderId}' not found.`);
  }
  const order = ordRes.rows[0];
  const rawOrderTenant = order.tenant_id || order.tenantId;
  if (!rawOrderTenant || !String(rawOrderTenant).trim()) {
    throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Order tenant context is missing or unresolved.');
  }
  const orderTenant = resolveCanonicalTenantId(rawOrderTenant);
  await assertOrderTenantAccessAndOnboarding(
    caller,
    orderTenant,
    'Store setup must be completed before performing payment reconciliation.'
  );
  const resolvedOrderId = String(order.id);
  const expectedAmount = Number(order.total || 0);

  if (input.amountLkr !== undefined) {
    const amtCheck = validateExactPaymentAmount(input.amountLkr, expectedAmount);
    if (!amtCheck.valid) {
      throw createServiceError(400, 'AMOUNT_MISMATCH', amtCheck.message || 'Amount mismatch.');
    }
  }

  const slipRes = await tx.query(
    `SELECT * FROM bank_slips WHERE order_id = $1 FOR UPDATE;`,
    [resolvedOrderId]
  );
  const canonicalSlip = selectCanonicalBankSlipRow(slipRes.rows);

  const payRes = await tx.query(
    `SELECT * FROM payments WHERE order_id = $1 FOR UPDATE;`,
    [resolvedOrderId]
  );
  const canonicalPay = selectCanonicalPaymentRow(payRes.rows);

  const effectiveRefRaw = input.referenceNo || canonicalSlip?.reference_no || canonicalPay?.payment_reference;
  let cleanRef = effectiveRefRaw ? String(effectiveRefRaw).trim().toUpperCase() : '';

  const effectiveMatchDate = input.statementMatchDate || input.depositDate || canonicalSlip?.deposit_date || new Date().toISOString();

  if (input.isStatementMatched) {
    if (!canonicalSlip || !isValidSlipAttachment(canonicalSlip.slip_url, canonicalSlip.status)) {
      throw createServiceError(400, 'MISSING_ATTACHMENT', 'Cannot mark statement matched without a valid non-rejected bank slip attachment.');
    }
    const refCheck = normalizeBankReference(effectiveRefRaw);
    if (!refCheck.valid) {
      throw createServiceError(400, 'INVALID_PAYMENT_REFERENCE', refCheck.message || 'Invalid bank reference.');
    }
    cleanRef = refCheck.normalized;

    const parsedDate = new Date(effectiveMatchDate);
    if (isNaN(parsedDate.getTime())) {
      throw createServiceError(400, 'INVALID_STATEMENT_DATE', 'A valid statement match date is required.');
    }
  } else if (effectiveRefRaw) {
    const refCheck = normalizeBankReference(effectiveRefRaw);
    if (!refCheck.valid) {
      throw createServiceError(400, 'INVALID_PAYMENT_REFERENCE', refCheck.message || 'Invalid bank reference.');
    }
    cleanRef = refCheck.normalized;
  }

  if (cleanRef) {
    const dupPay = await tx.query(
      `SELECT id FROM payments
       WHERE UPPER(TRIM(payment_reference)) = $1 AND order_id != $2
         AND UPPER(TRIM(COALESCE(status, ''))) != 'REJECTED'
         AND UPPER(TRIM(COALESCE(gateway, ''))) NOT IN ('PAYHERE','STRIPE','CARD_PAYHERE','GENIE','KOKO','WEBXPAY','ONLINE_GATEWAY','IPG')
       FOR UPDATE;`,
      [cleanRef, resolvedOrderId]
    );
    if (dupPay.rows.length > 0) {
      throw createServiceError(409, 'DUPLICATE_PAYMENT_REFERENCE', `Reference '${cleanRef}' is already used on another order.`);
    }

    const dupSlip = await tx.query(
      `SELECT id FROM bank_slips
       WHERE UPPER(TRIM(reference_no)) = $1 AND order_id != $2
         AND UPPER(TRIM(COALESCE(status, ''))) != 'REJECTED'
       FOR UPDATE;`,
      [cleanRef, resolvedOrderId]
    );
    if (dupSlip.rows.length > 0) {
      throw createServiceError(409, 'DUPLICATE_PAYMENT_REFERENCE', `Reference '${cleanRef}' is already used on another slip.`);
    }
  }

  const matchDateIso = input.isStatementMatched ? new Date(effectiveMatchDate).toISOString() : null;
  try {
    if (canonicalSlip) {
      await tx.query(
        `UPDATE bank_slips
         SET reference_no = COALESCE(NULLIF($1, ''), reference_no),
             deposit_ref_number = COALESCE(NULLIF($1, ''), deposit_ref_number),
             amount_lkr = COALESCE($2, amount_lkr),
             bank_name = COALESCE($3, bank_name),
             branch_name = COALESCE($4, branch_name),
             deposit_date = COALESCE($5, deposit_date),
             is_statement_matched = $6,
             statement_match_date = $7,
             notes = COALESCE($8, notes),
             updated_at = NOW()
         WHERE id = $9;`,
        [
          cleanRef,
          input.amountLkr !== undefined ? Math.round(Number(input.amountLkr)) : null,
          input.bankName || null,
          input.branchName || null,
          input.depositDate || null,
          Boolean(input.isStatementMatched),
          matchDateIso,
          input.notes !== undefined ? input.notes : null,
          canonicalSlip.id
        ]
      );
    }

    if (canonicalPay) {
      await tx.query(
        `UPDATE payments
         SET payment_reference = COALESCE(NULLIF($1, ''), payment_reference),
             amount_lkr = COALESCE($2, amount_lkr),
             is_statement_matched = $3,
             statement_match_date = $4,
             notes = COALESCE($5, notes),
             updated_at = NOW()
         WHERE id = $6;`,
        [
          cleanRef,
          input.amountLkr !== undefined ? Math.round(Number(input.amountLkr)) : null,
          Boolean(input.isStatementMatched),
          matchDateIso,
          input.notes !== undefined ? input.notes : null,
          canonicalPay.id
        ]
      );
    }
  } catch (err: any) {
    if (isUniqueViolation23505(err)) {
      throw createServiceError(409, 'DUPLICATE_PAYMENT_REFERENCE', `Bank reference '${cleanRef}' is already used by another order.`);
    }
    throw err;
  }

  const updatedDetails = {
    ...(typeof order.bank_slip_details === 'string' ? JSON.parse(order.bank_slip_details || '{}') : (order.bank_slip_details || {})),
    referenceNo: cleanRef || order.bank_slip_details?.referenceNo,
    depositAmount: input.amountLkr !== undefined ? Number(input.amountLkr) : expectedAmount,
    bankName: input.bankName || canonicalSlip?.bank_name || '',
    branchName: input.branchName || canonicalSlip?.branch_name || '',
    depositDate: input.depositDate || canonicalSlip?.deposit_date || '',
    isStatementMatched: Boolean(input.isStatementMatched),
    statementMatchDate: matchDateIso || undefined,
    notes: input.notes !== undefined ? input.notes : canonicalSlip?.notes
  };
  await tx.query(`UPDATE orders SET bank_slip_details = $1, updated_at = NOW() WHERE id = $2;`, [
    JSON.stringify(updatedDetails),
    resolvedOrderId
  ]);

  syncOrderInCachedDb(resolvedOrderId, { bankSlipDetails: updatedDetails });

  return {
    success: true,
    orderId: resolvedOrderId,
    isStatementMatched: Boolean(input.isStatementMatched),
    statementMatchDate: matchDateIso,
    referenceNo: cleanRef,
    bankSlipDetails: updatedDetails
  };
}

async function saveReconciliationMemory(
  _caller: { id: string; email?: string; role: string; tenantId?: string },
  input: SaveReconciliationInput
) {
  const db = getCachedDb() || readDatabase();
  const order = (db.orders || []).find((o: any) => o.id === input.orderId || o.customId === input.orderId);
  if (!order) {
    throw createServiceError(404, 'ORDER_NOT_FOUND', `Order '${input.orderId}' not found.`);
  }
  const rawOrderTenant = order.tenantId || order.tenant_id;
  if (!rawOrderTenant || !String(rawOrderTenant).trim()) {
    throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Order tenant context is missing or unresolved.');
  }
  const orderTenant = resolveCanonicalTenantId(rawOrderTenant);
  await assertOrderTenantAccessAndOnboarding(
    _caller,
    orderTenant,
    'Store setup must be completed before performing payment reconciliation.'
  );
  const resolvedOrderId = order.id;
  const expectedAmount = Number(order.total || 0);

  if (input.amountLkr !== undefined) {
    const amtCheck = validateExactPaymentAmount(input.amountLkr, expectedAmount);
    if (!amtCheck.valid) {
      throw createServiceError(400, 'AMOUNT_MISMATCH', amtCheck.message || 'Amount mismatch.');
    }
  }

  const orderSlips = Array.from(bankSlipMemoryStore.bankSlips.values()).filter((s) => s.order_id === resolvedOrderId);
  const canonicalSlip = selectCanonicalBankSlipRow(orderSlips) as InMemoryBankSlipRow | null;
  const orderPayments = Array.from(bankSlipMemoryStore.payments.values()).filter((p) => p.order_id === resolvedOrderId);
  const canonicalPay = selectCanonicalPaymentRow(orderPayments) as InMemoryPaymentRow | null;

  const effectiveRefRaw = input.referenceNo || canonicalSlip?.reference_no || canonicalPay?.payment_reference;
  let cleanRef = effectiveRefRaw ? String(effectiveRefRaw).trim().toUpperCase() : '';
  const effectiveMatchDate = input.statementMatchDate || input.depositDate || canonicalSlip?.deposit_date || new Date().toISOString();

  if (input.isStatementMatched) {
    if (!canonicalSlip || !isValidSlipAttachment(canonicalSlip.slip_url, canonicalSlip.status)) {
      throw createServiceError(400, 'MISSING_ATTACHMENT', 'Valid bank slip attachment is required to mark statement matched.');
    }
    const refCheck = normalizeBankReference(effectiveRefRaw);
    if (!refCheck.valid) {
      throw createServiceError(400, 'INVALID_PAYMENT_REFERENCE', refCheck.message || 'Invalid reference.');
    }
    cleanRef = refCheck.normalized;
    if (isNaN(new Date(effectiveMatchDate).getTime())) {
      throw createServiceError(400, 'INVALID_STATEMENT_DATE', 'Invalid statement match date.');
    }
  } else if (effectiveRefRaw) {
    const refCheck = normalizeBankReference(effectiveRefRaw);
    if (!refCheck.valid) {
      throw createServiceError(400, 'INVALID_PAYMENT_REFERENCE', refCheck.message || 'Invalid reference.');
    }
    cleanRef = refCheck.normalized;
  }

  if (cleanRef) {
    for (const s of bankSlipMemoryStore.bankSlips.values()) {
      if (s.order_id !== resolvedOrderId && s.reference_no.toUpperCase() === cleanRef && s.status !== 'REJECTED') {
        throw createServiceError(409, 'DUPLICATE_PAYMENT_REFERENCE', `Reference '${cleanRef}' is already used on another order.`);
      }
    }
  }

  const matchDateIso = input.isStatementMatched ? new Date(effectiveMatchDate).toISOString() : null;
  if (canonicalSlip) {
    if (cleanRef) {
      canonicalSlip.reference_no = cleanRef;
      canonicalSlip.deposit_ref_number = cleanRef;
    }
    if (input.amountLkr !== undefined) canonicalSlip.amount_lkr = Math.round(Number(input.amountLkr));
    if (input.bankName) canonicalSlip.bank_name = input.bankName;
    if (input.branchName !== undefined) canonicalSlip.branch_name = input.branchName;
    if (input.depositDate) canonicalSlip.deposit_date = input.depositDate;
    canonicalSlip.is_statement_matched = Boolean(input.isStatementMatched);
    canonicalSlip.statement_match_date = matchDateIso;
    if (input.notes !== undefined) canonicalSlip.notes = input.notes;
    canonicalSlip.updated_at = new Date().toISOString();
  }
  if (canonicalPay) {
    if (cleanRef) canonicalPay.payment_reference = cleanRef;
    if (input.amountLkr !== undefined) canonicalPay.amount_lkr = Math.round(Number(input.amountLkr));
    canonicalPay.is_statement_matched = Boolean(input.isStatementMatched);
    canonicalPay.statement_match_date = matchDateIso;
    if (input.notes !== undefined) canonicalPay.notes = input.notes;
    canonicalPay.updated_at = new Date().toISOString();
  }

  order.bankSlipDetails = {
    ...(order.bankSlipDetails || {}),
    referenceNo: cleanRef || order.bankSlipDetails?.referenceNo,
    depositAmount: input.amountLkr !== undefined ? Number(input.amountLkr) : expectedAmount,
    bankName: input.bankName || canonicalSlip?.bank_name || order.bankSlipDetails?.bankName || '',
    branchName: input.branchName !== undefined ? input.branchName : (order.bankSlipDetails?.branchName || ''),
    depositDate: input.depositDate || canonicalSlip?.deposit_date || order.bankSlipDetails?.depositDate || '',
    isStatementMatched: Boolean(input.isStatementMatched),
    statementMatchDate: matchDateIso || undefined,
    notes: input.notes !== undefined ? input.notes : order.bankSlipDetails?.notes
  };
  await writeDatabase(db);

  return {
    success: true,
    orderId: resolvedOrderId,
    isStatementMatched: Boolean(input.isStatementMatched),
    statementMatchDate: matchDateIso,
    referenceNo: cleanRef,
    bankSlipDetails: order.bankSlipDetails
  };
}
