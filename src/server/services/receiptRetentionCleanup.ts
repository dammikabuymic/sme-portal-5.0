import { getNeonSql, isUseNeon, getCachedDb, readDatabase, writeDatabase } from '../kernel';
import { getCloudinaryConfig, destroyCloudinaryAsset } from './cloudinaryService';
import {
  bankSlipMemoryStore,
  recordPaymentAuditEvent
} from './bankSlipService';
import { resolveCanonicalTenantId } from '../../utils/idGenerator';
import { assertStoreOnboardingCompleted, resolveTenantOnboardingState } from '../middleware/tenantGuard';
export { processExpiredOrphanUploads } from './receiptOrphanCleanup';

const RETENTION_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // 168 hours (7 UTC days)
const SETTLED_STATUSES = new Set(['PAID', 'VERIFIED', 'ACTIVATED_APPROVED', 'COMPLETED']);
const BLOCKED_FINANCIAL_STATUSES = new Set(['PENDING', 'REJECTED', 'DISPUTED', 'UNDER_INVESTIGATION', 'CHARGEBACK', 'REFUNDED']);

function shouldUsePostgres(): boolean {
  return Boolean(isUseNeon() && getNeonSql());
}

/**
 * Automated Dual-Gate 7-Day Retention Purge:
 * Destroys Cloudinary asset first, then overwrites slip_url='[DELETED_AFTER_RETENTION]' & logs audit event.
 */
export async function processEligibleReceiptCleanups(options: {
  nowMs?: number;
  destroyFn?: typeof destroyCloudinaryAsset;
  tenantId?: string;
} = {}): Promise<{ processed: number; deleted: number; skipped: number; errors: number }> {
  if (options.tenantId !== undefined) {
    await assertStoreOnboardingCompleted(options.tenantId, 'running receipt retention cleanup');
  }

  const nowMs = options.nowMs ?? Date.now();
  const destroyImpl = options.destroyFn || destroyCloudinaryAsset;
  const cloudCheck = getCloudinaryConfig();
  let processed = 0;
  let deleted = 0;
  let skipped = 0;
  let errors = 0;

  if (!cloudCheck.configured || !cloudCheck.config) {
    return { processed: 0, deleted: 0, skipped: 0, errors: 0 };
  }

  const canonicalFilterTenant = options.tenantId ? resolveCanonicalTenantId(options.tenantId) : null;

  if (shouldUsePostgres()) {
    const sql = getNeonSql();
    const candidates = await sql`
      SELECT bs.*, o.payment_status AS order_payment_status, o.delivered_at AS order_delivered_at, o.payment_verified_at AS order_verified_at
      FROM bank_slips bs
      JOIN orders o ON o.id = bs.order_id
      WHERE bs.receipt_deletion_status != 'DELETED'
        AND bs.slip_url IS NOT NULL
        AND bs.slip_url != '[DELETED_AFTER_RETENTION]'
        AND bs.receipt_deletion_due_at IS NOT NULL;
    `;

    for (const slip of candidates) {
      if (canonicalFilterTenant && resolveCanonicalTenantId(slip.tenant_id) !== canonicalFilterTenant) {
        continue;
      }
      if (!slip.tenant_id || !String(slip.tenant_id).trim()) {
        skipped++;
        continue;
      }
      processed++;
      const tenantState = await resolveTenantOnboardingState(resolveCanonicalTenantId(slip.tenant_id));
      if (!tenantState.completed) {
        skipped++;
        continue;
      }

      const orderPayStatus = String(slip.order_payment_status || '').toUpperCase();
      const slipStatus = String(slip.status || '').toUpperCase();
      const approvedAt = slip.order_verified_at || slip.verified_at;
      const completedAt = slip.exam_completed_at || slip.completed_at || slip.order_delivered_at;

      if (
        slip.retention_hold ||
        slip.dispute_reason ||
        !SETTLED_STATUSES.has(orderPayStatus) ||
        slipStatus !== 'VERIFIED' ||
        !approvedAt ||
        !completedAt
      ) {
        skipped++;
        continue;
      }

      const dualGateDueMs = Math.max(new Date(approvedAt).getTime(), new Date(completedAt).getTime()) + RETENTION_WINDOW_MS;
      const recordedDueMs = new Date(slip.receipt_deletion_due_at).getTime();
      if (nowMs < Math.max(dualGateDueMs, recordedDueMs)) {
        skipped++;
        continue;
      }

      try {
        if (slip.cloudinary_public_id) {
          const rType = slip.resource_type === 'raw' ? 'raw' : 'image';
          const res = await destroyImpl(slip.cloudinary_public_id, cloudCheck.config, { resourceType: rType });
          if (res.result !== 'ok' && res.result !== 'not found') {
            throw new Error(`Cloudinary destroy returned ${res.result}`);
          }
        }

        await sql`
          UPDATE bank_slips
          SET slip_url = '[DELETED_AFTER_RETENTION]',
              receipt_deletion_status = 'DELETED',
              receipt_deleted_at = NOW(),
              updated_at = NOW()
          WHERE id = ${slip.id};
        `;

        await sql`
          UPDATE orders
          SET bank_slip_url = '[DELETED_AFTER_RETENTION]',
              updated_at = NOW()
          WHERE id = ${slip.order_id} AND bank_slip_url = ${slip.slip_url};
        `;

        await sql`
          UPDATE receipt_cleanup_queue
          SET status = 'COMPLETED', processed_at = NOW(), updated_at = NOW()
          WHERE slip_id = ${slip.id};
        `;

        await recordPaymentAuditEvent(null, {
          tenantId: slip.tenant_id,
          orderId: slip.order_id,
          paymentId: slip.payment_id,
          slipId: slip.id,
          eventType: 'RECEIPT_AUTOMATICALLY_DELETED',
          actorId: 'SYSTEM_RETENTION_WORKER',
          actorRole: 'SYSTEM',
          referenceNo: slip.reference_no,
          fileHash: slip.file_hash,
          metadata: {
            payment_verified_at: approvedAt,
            qualifying_attempt_id: slip.qualifying_attempt_id || null,
            completed_at: completedAt
          }
        });
        deleted++;
      } catch (err: any) {
        errors++;
        try {
          await sql`
            UPDATE receipt_cleanup_queue
            SET attempts = attempts + 1, last_error = ${err.message}, updated_at = NOW()
            WHERE slip_id = ${slip.id};
          `;
        } catch {}
      }
    }
    return { processed, deleted, skipped, errors };
  }

  // Memory mode
  const db = getCachedDb() || readDatabase();
  for (const slip of bankSlipMemoryStore.bankSlips.values()) {
    if (canonicalFilterTenant && resolveCanonicalTenantId(slip.tenant_id) !== canonicalFilterTenant) {
      continue;
    }
    if (slip.receipt_deletion_status === 'DELETED' || slip.slip_url === '[DELETED_AFTER_RETENTION]' || !slip.receipt_deletion_due_at) {
      continue;
    }
    if (!slip.tenant_id || !String(slip.tenant_id).trim()) {
      skipped++;
      continue;
    }
    processed++;
    const tenantState = await resolveTenantOnboardingState(resolveCanonicalTenantId(slip.tenant_id));
    if (!tenantState.completed) {
      skipped++;
      continue;
    }
    const order = (db?.orders || []).find((o: any) => o.id === slip.order_id);
    const orderPayStatus = String(order?.payment_status || '').toUpperCase();
    const approvedAt = order?.paymentVerifiedAt || slip.verified_at;
    const completedAt = slip.exam_completed_at || slip.completed_at || order?.deliveredAt;

    if (
      slip.retention_hold ||
      slip.dispute_reason ||
      BLOCKED_FINANCIAL_STATUSES.has(orderPayStatus) ||
      !SETTLED_STATUSES.has(orderPayStatus) ||
      slip.status !== 'VERIFIED' ||
      !approvedAt ||
      !completedAt
    ) {
      skipped++;
      continue;
    }

    const dualGateDueMs = Math.max(new Date(approvedAt).getTime(), new Date(completedAt).getTime()) + RETENTION_WINDOW_MS;
    const recordedDueMs = new Date(slip.receipt_deletion_due_at).getTime();
    if (nowMs < Math.max(dualGateDueMs, recordedDueMs)) {
      skipped++;
      continue;
    }

    try {
      if (slip.cloudinary_public_id) {
        const res = await destroyImpl(slip.cloudinary_public_id, cloudCheck.config, { resourceType: slip.resource_type });
        if (res.result !== 'ok' && res.result !== 'not found') {
          throw new Error(`Cloudinary destroy returned ${res.result}`);
        }
      }
      slip.slip_url = '[DELETED_AFTER_RETENTION]';
      slip.receipt_deletion_status = 'DELETED';
      slip.receipt_deleted_at = new Date(nowMs).toISOString();
      slip.updated_at = new Date(nowMs).toISOString();
      if (order && order.bankSlipUrl) {
        order.bankSlipUrl = '[DELETED_AFTER_RETENTION]';
      }
      await writeDatabase(db);

      await recordPaymentAuditEvent(null, {
        tenantId: slip.tenant_id,
        orderId: slip.order_id,
        paymentId: slip.payment_id,
        slipId: slip.id,
        eventType: 'RECEIPT_AUTOMATICALLY_DELETED',
        actorId: 'SYSTEM_RETENTION_WORKER',
        actorRole: 'SYSTEM',
        referenceNo: slip.reference_no,
        fileHash: slip.file_hash,
        metadata: {
          payment_verified_at: approvedAt,
          qualifying_attempt_id: slip.qualifying_attempt_id
        }
      });
      deleted++;
    } catch {
      errors++;
    }
  }

  return { processed, deleted, skipped, errors };
}
