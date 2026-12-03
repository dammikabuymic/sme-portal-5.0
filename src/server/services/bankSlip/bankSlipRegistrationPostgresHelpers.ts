import { DbTransactionClient } from '../../database/transaction';
import { generateSystemId } from '../../../utils/idGenerator';
import { isUniqueViolation23505 } from './bankSlipCore';
import type { RegisterBankSlipInput } from './bankSlipRegistration';

export async function upsertBankSlipRowPostgres(params: {
  tx: DbTransactionClient;
  paymentId: string;
  resolvedOrderId: string;
  orderUserId: string;
  resolvedTenant: string;
  depositorName: string;
  depositDate: string;
  cleanRef: string;
  resolvedPublicId: string;
  resolvedResourceType: 'image' | 'raw';
  resolvedFormat: string;
  resolvedMime: string;
  isPdf: boolean;
  input: RegisterBankSlipInput;
}): Promise<{ slipId: string; savedSlipRow: any }> {
  const {
    tx, paymentId, resolvedOrderId, orderUserId, resolvedTenant,
    depositorName, depositDate, cleanRef, resolvedPublicId,
    resolvedResourceType, resolvedFormat, resolvedMime, isPdf, input
  } = params;

  const activeSlipRes = await tx.query(
    `SELECT * FROM bank_slips
     WHERE (order_id = $1 OR payment_id = $2) AND UPPER(TRIM(COALESCE(status, ''))) != 'REJECTED'
     ORDER BY uploaded_at DESC
     LIMIT 1
     FOR UPDATE;`,
    [resolvedOrderId, paymentId]
  );

  let slipId: string;
  let savedSlipRow: any;

  try {
    if (activeSlipRes.rows.length > 0) {
      slipId = activeSlipRes.rows[0].id;
      const updRes = await tx.query(
        `UPDATE bank_slips
         SET payment_id = $1,
             user_id = $2,
             tenant_id = $3,
             depositor_name = $4,
             deposit_date = $5,
             bank_name = $6,
             branch_name = $7,
             last_four_digits = $8,
             destination_account = $9,
             reference_no = $10,
             deposit_ref_number = $10,
             amount_lkr = $11,
             slip_url = $12,
             cloudinary_public_id = $13,
             file_hash = $14,
             resource_type = $15,
             format = $16,
             original_filename = $17,
             file_mime_type = $18,
             status = 'SUBMITTED',
             is_statement_matched = FALSE,
             statement_match_date = NULL,
             verified_by = NULL,
             verified_at = NULL,
             rejection_reason = NULL,
             notes = $19,
             receipt_deletion_status = 'PENDING_RETENTION',
             receipt_deletion_due_at = NULL,
             receipt_deleted_at = NULL,
             uploaded_at = NOW(),
             updated_at = NOW()
         WHERE id = $20
         RETURNING *;`,
        [
          paymentId,
          orderUserId,
          resolvedTenant,
          depositorName,
          depositDate,
          input.bankName || 'Bank Transfer',
          input.branchName || '',
          (input.lastFourDigits || '').slice(-4),
          input.destinationAccount || '',
          cleanRef,
          Math.round(Number(input.amountLkr)),
          input.slipUrl,
          resolvedPublicId,
          input.fileHash || '',
          resolvedResourceType,
          resolvedFormat,
          input.originalFilename || (isPdf ? 'receipt.pdf' : 'receipt.png'),
          resolvedMime,
          input.notes || null,
          slipId
        ]
      );
      savedSlipRow = updRes.rows[0];
    } else {
      slipId = generateSystemId('BNK', 'SLIP');
      const insRes = await tx.query(
        `INSERT INTO bank_slips (
           id, deposit_ref_number, payment_id, order_id, user_id, tenant_id,
           depositor_name, deposit_date, bank_name, branch_name, last_four_digits,
           destination_account, reference_no, amount_lkr, slip_url, cloudinary_public_id,
           file_hash, resource_type, format, original_filename, file_mime_type,
           status, is_statement_matched, statement_match_date, notes,
           receipt_deletion_status, uploaded_at, updated_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10, $11,
           $12, $2, $13, $14, $15,
           $16, $17, $18, $19, $20,
           'SUBMITTED', FALSE, NULL, $21,
           'PENDING_RETENTION', NOW(), NOW()
         )
         RETURNING *;`,
        [
          slipId,
          cleanRef,
          paymentId,
          resolvedOrderId,
          orderUserId,
          resolvedTenant,
          depositorName,
          depositDate,
          input.bankName || 'Bank Transfer',
          input.branchName || '',
          (input.lastFourDigits || '').slice(-4),
          input.destinationAccount || '',
          Math.round(Number(input.amountLkr)),
          input.slipUrl,
          resolvedPublicId,
          input.fileHash || '',
          resolvedResourceType,
          resolvedFormat,
          input.originalFilename || (isPdf ? 'receipt.pdf' : 'receipt.png'),
          resolvedMime,
          input.notes || null
        ]
      );
      savedSlipRow = insRes.rows[0];
    }
  } catch (err: any) {
    if (isUniqueViolation23505(err)) {
      throw Object.assign(new Error(`Bank reference '${cleanRef}' is already attached to another order.`), {
        statusCode: 409,
        code: 'DUPLICATE_PAYMENT_REFERENCE'
      });
    }
    throw err;
  }

  return { slipId, savedSlipRow };
}
