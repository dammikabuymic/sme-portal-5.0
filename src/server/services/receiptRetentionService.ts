import { getNeonSql, isUseNeon, getCachedDb, readDatabase } from '../kernel';
import {
  bankSlipMemoryStore,
  hasPaymentVerifyPermission,
  isSuperAdminUser,
  recordPaymentAuditEvent
} from './bankSlipService';
import { generateSystemId, resolveCanonicalTenantId } from '../../utils/idGenerator';
import { resolveTenantOnboardingState } from '../middleware/tenantGuard';
export { processEligibleReceiptCleanups, processExpiredOrphanUploads } from './receiptRetentionCleanup';

const RETENTION_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // 168 hours (7 UTC days)
const SETTLED_STATUSES = new Set(['PAID', 'VERIFIED', 'ACTIVATED_APPROVED', 'COMPLETED']);
const BLOCKED_FINANCIAL_STATUSES = new Set(['PENDING', 'REJECTED', 'DISPUTED', 'UNDER_INVESTIGATION', 'CHARGEBACK', 'REFUNDED']);

function shouldUsePostgres(): boolean {
  return Boolean(isUseNeon() && getNeonSql());
}

/**
 * Dual-Gate Retention Scheduler:
 * scheduled_deletion_at = MAX(payment_approved_at, completion_timestamp) + 168 hours (7 UTC days).
 */
export async function scheduleReceiptRetentionIfEligible(
  orderId: string,
  options: { completionTimestamp?: string | Date | null } = {}
): Promise<{ scheduled: boolean; scheduledAt?: string; reason?: string }> {
  const now = new Date();

  if (shouldUsePostgres()) {
    const sql = getNeonSql();
    const ordRows = await sql`SELECT * FROM orders WHERE id = ${orderId} LIMIT 1;`;
    if (!ordRows || ordRows.length === 0) return { scheduled: false, reason: 'ORDER_NOT_FOUND' };
    const order = ordRows[0];

    const rawTenant = order.tenant_id || order.tenantId;
    if (!rawTenant || !String(rawTenant).trim()) {
      return { scheduled: false, reason: 'UNRESOLVED_TENANT' };
    }
    const orderOnboarding = await resolveTenantOnboardingState(resolveCanonicalTenantId(rawTenant));
    if (orderOnboarding.unavailable) {
      return { scheduled: false, reason: 'ONBOARDING_STATUS_UNAVAILABLE' };
    }
    if (!orderOnboarding.completed) {
      return { scheduled: false, reason: 'STORE_SETUP_REQUIRED' };
    }

    const slipRows = await sql`
      SELECT * FROM bank_slips
      WHERE order_id = ${orderId} AND UPPER(TRIM(COALESCE(status, ''))) = 'VERIFIED'
      ORDER BY uploaded_at DESC LIMIT 1;
    `;
    if (!slipRows || slipRows.length === 0) return { scheduled: false, reason: 'NO_VERIFIED_SLIP' };
    const slip = slipRows[0];

    if (slip.retention_hold || slip.dispute_reason) {
      return { scheduled: false, reason: 'RETENTION_HOLD_ACTIVE' };
    }
    if (slip.receipt_deletion_status === 'DELETED') {
      return { scheduled: false, reason: 'ALREADY_DELETED' };
    }

    const payStatus = String(order.payment_status || '').toUpperCase();
    if (!SETTLED_STATUSES.has(payStatus) || BLOCKED_FINANCIAL_STATUSES.has(payStatus)) {
      return { scheduled: false, reason: 'FINANCIAL_STATUS_NOT_SETTLED' };
    }

    const approvedAtRaw = order.payment_verified_at || slip.verified_at;
    const completionRaw = options.completionTimestamp || slip.exam_completed_at || slip.completed_at || order.delivered_at || approvedAtRaw;
    if (!approvedAtRaw || !completionRaw) {
      return { scheduled: false, reason: 'DUAL_GATE_TIMESTAMPS_INCOMPLETE' };
    }

    const approvedMs = new Date(approvedAtRaw).getTime();
    const completedMs = new Date(completionRaw).getTime();
    const gateMaxMs = Math.max(approvedMs, completedMs);
    const dueAtIso = new Date(gateMaxMs + RETENTION_WINDOW_MS).toISOString();

    await sql`
      UPDATE bank_slips
      SET receipt_deletion_due_at = ${dueAtIso},
          receipt_deletion_status = CASE WHEN receipt_deletion_status = 'DELETED' THEN 'DELETED' ELSE 'SCHEDULED' END,
          completed_at = COALESCE(completed_at, ${new Date(completedMs).toISOString()}),
          updated_at = NOW()
      WHERE id = ${slip.id};
    `;

    const queueId = generateSystemId('QUE', 'RET');
    await sql`
      INSERT INTO receipt_cleanup_queue (
        id, slip_id, order_id, tenant_id, cloudinary_public_id,
        resource_type, scheduled_deletion_at, status, created_at, updated_at
      ) VALUES (
        ${queueId}, ${slip.id}, ${orderId}, ${rawTenant},
        ${slip.cloudinary_public_id || ''}, ${slip.resource_type || 'image'},
        ${dueAtIso}, 'PENDING', NOW(), NOW()
      )
      ON CONFLICT (slip_id) DO UPDATE SET
        scheduled_deletion_at = EXCLUDED.scheduled_deletion_at,
        updated_at = NOW();
    `;

    return { scheduled: true, scheduledAt: dueAtIso };
  }

  // Memory fallback
  const db = getCachedDb() || readDatabase();
  const order = (db.orders || []).find((o: any) => o.id === orderId);
  if (!order) return { scheduled: false, reason: 'ORDER_NOT_FOUND' };

  const rawTenant = order.tenantId || order.tenant_id;
  if (!rawTenant || !String(rawTenant).trim()) {
    return { scheduled: false, reason: 'UNRESOLVED_TENANT' };
  }
  const orderOnboarding = await resolveTenantOnboardingState(resolveCanonicalTenantId(rawTenant));
  if (orderOnboarding.unavailable) {
    return { scheduled: false, reason: 'ONBOARDING_STATUS_UNAVAILABLE' };
  }
  if (!orderOnboarding.completed) {
    return { scheduled: false, reason: 'STORE_SETUP_REQUIRED' };
  }

  const slip = Array.from(bankSlipMemoryStore.bankSlips.values())
    .find((s) => s.order_id === orderId && s.status === 'VERIFIED');
  if (!slip) return { scheduled: false, reason: 'NO_VERIFIED_SLIP' };
  if (slip.retention_hold || slip.dispute_reason) return { scheduled: false, reason: 'RETENTION_HOLD_ACTIVE' };

  const payStatus = String(order.payment_status || '').toUpperCase();
  if (!SETTLED_STATUSES.has(payStatus)) return { scheduled: false, reason: 'FINANCIAL_STATUS_NOT_SETTLED' };

  const approvedAtRaw = order.paymentVerifiedAt || slip.verified_at;
  const completionRaw = options.completionTimestamp || slip.exam_completed_at || slip.completed_at || order.deliveredAt || approvedAtRaw;
  if (!approvedAtRaw || !completionRaw) return { scheduled: false, reason: 'DUAL_GATE_TIMESTAMPS_INCOMPLETE' };

  const gateMaxMs = Math.max(new Date(approvedAtRaw).getTime(), new Date(completionRaw).getTime());
  const dueAtIso = new Date(gateMaxMs + RETENTION_WINDOW_MS).toISOString();

  slip.receipt_deletion_due_at = dueAtIso;
  if (slip.receipt_deletion_status !== 'DELETED') {
    slip.receipt_deletion_status = 'SCHEDULED';
  }
  slip.completed_at = new Date(completionRaw).toISOString();
  slip.updated_at = now.toISOString();

  bankSlipMemoryStore.cleanupQueue.set(slip.id, {
    id: generateSystemId('QUE', 'RET'),
    slip_id: slip.id,
    order_id: orderId,
    cloudinary_public_id: slip.cloudinary_public_id,
    resource_type: slip.resource_type,
    scheduled_deletion_at: dueAtIso,
    status: 'PENDING'
  });

  return { scheduled: true, scheduledAt: dueAtIso };
}

/**
 * Toggle retention hold on a bank slip (blocks automated purge during disputes or audits).
 */
export async function toggleRetentionHold(
  caller: { id: string; role: string; tenantId?: string },
  input: { slipId: string; hold: boolean; reason?: string }
) {
  if (isSuperAdminUser(caller.role)) {
    const err: any = new Error('Access denied: SuperAdmin cannot perform merchant payment operations.');
    err.statusCode = 403;
    err.code = 'FORBIDDEN_SEPARATION_OF_DUTIES';
    throw err;
  }

  if (!hasPaymentVerifyPermission(caller.role)) {
    const err: any = new Error('Forbidden: payment:verify privilege required to toggle retention hold.');
    err.statusCode = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  if (!caller.tenantId || String(caller.tenantId).trim() === '') {
    const err: any = new Error('Forbidden: invalid merchant tenant identifier.');
    err.statusCode = 403;
    err.code = 'INVALID_TENANT_CREDENTIALS';
    throw err;
  }

  const eventType = input.hold ? 'RETENTION_HOLD_APPLIED' : 'RETENTION_HOLD_RELEASED';

  if (shouldUsePostgres()) {
    const sql = getNeonSql();
    const rows = await sql`SELECT * FROM bank_slips WHERE id = ${input.slipId} LIMIT 1;`;
    if (!rows || rows.length === 0) {
      const err: any = new Error(`Slip '${input.slipId}' not found.`);
      err.statusCode = 404;
      err.code = 'SLIP_NOT_FOUND';
      throw err;
    }
    const slip = rows[0];

    if (!slip.tenant_id || !String(slip.tenant_id).trim()) {
      const err: any = new Error('Access denied: Bank slip tenant context is missing or unresolved.');
      err.statusCode = 403;
      err.code = 'CROSS_TENANT_FORBIDDEN';
      throw err;
    }

    if (resolveCanonicalTenantId(caller.tenantId) !== resolveCanonicalTenantId(slip.tenant_id)) {
      const err: any = new Error('Access denied: Bank slip belongs to another merchant tenant.');
      err.statusCode = 403;
      err.code = 'CROSS_TENANT_FORBIDDEN';
      throw err;
    }

    const onboardingResolution = await resolveTenantOnboardingState(slip.tenant_id);
    if (onboardingResolution.unavailable) {
      const err: any = new Error(onboardingResolution.message);
      err.statusCode = 503;
      err.code = 'ONBOARDING_STATUS_UNAVAILABLE';
      throw err;
    }
    if (!onboardingResolution.completed) {
      const err: any = new Error('Store setup must be completed before modifying retention hold status.');
      err.statusCode = 403;
      err.code = 'STORE_SETUP_REQUIRED';
      throw err;
    }

    await sql`
      UPDATE bank_slips
      SET retention_hold = ${Boolean(input.hold)},
          retention_hold_reason = ${input.hold ? (input.reason || 'Administrative review hold') : null},
          updated_at = NOW()
      WHERE id = ${input.slipId};
    `;
    await recordPaymentAuditEvent(null, {
      tenantId: slip.tenant_id,
      orderId: slip.order_id,
      paymentId: slip.payment_id,
      slipId: slip.id,
      eventType,
      actorId: caller.id,
      actorRole: caller.role,
      metadata: { reason: input.reason || null }
    });
    return { success: true, slipId: input.slipId, retentionHold: Boolean(input.hold) };
  }

  const slip = bankSlipMemoryStore.bankSlips.get(input.slipId);
  if (!slip) {
    const err: any = new Error(`Slip '${input.slipId}' not found.`);
    err.statusCode = 404;
    err.code = 'SLIP_NOT_FOUND';
    throw err;
  }

  if (!slip.tenant_id || !String(slip.tenant_id).trim()) {
    const err: any = new Error('Access denied: Bank slip tenant context is missing or unresolved.');
    err.statusCode = 403;
    err.code = 'CROSS_TENANT_FORBIDDEN';
    throw err;
  }

  if (resolveCanonicalTenantId(caller.tenantId) !== resolveCanonicalTenantId(slip.tenant_id)) {
    const err: any = new Error('Access denied: Bank slip belongs to another merchant tenant.');
    err.statusCode = 403;
    err.code = 'CROSS_TENANT_FORBIDDEN';
    throw err;
  }

  const onboardingResolution = await resolveTenantOnboardingState(slip.tenant_id);
  if (onboardingResolution.unavailable) {
    const err: any = new Error(onboardingResolution.message);
    err.statusCode = 503;
    err.code = 'ONBOARDING_STATUS_UNAVAILABLE';
    throw err;
  }
  if (!onboardingResolution.completed) {
    const err: any = new Error('Store setup must be completed before modifying retention hold status.');
    err.statusCode = 403;
    err.code = 'STORE_SETUP_REQUIRED';
    throw err;
  }

  slip.retention_hold = Boolean(input.hold);
  slip.retention_hold_reason = input.hold ? (input.reason || 'Administrative review hold') : null;
  slip.updated_at = new Date().toISOString();
  await recordPaymentAuditEvent(null, {
    tenantId: slip.tenant_id,
    orderId: slip.order_id,
    paymentId: slip.payment_id,
    slipId: slip.id,
    eventType,
    actorId: caller.id,
    actorRole: caller.role,
    metadata: { reason: input.reason || null }
  });
  return { success: true, slipId: input.slipId, retentionHold: Boolean(input.hold) };
}


