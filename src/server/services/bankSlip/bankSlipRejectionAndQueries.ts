import { withDatabaseTransaction } from '../../database/transaction';
import { getNeonSql, getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { isCloudflareEdgeRuntime, isProductionEnvironment } from '../../core/environment';
import { InventoryReservationService } from '../inventoryReservationService';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { resolveTenantOnboardingState } from '../../middleware/tenantGuard';
import {
  SETTLED_STATUS_SET,
  assertNonEmptyCallerTenant,
  assertOrderTenantAccessAndOnboarding,
  bankSlipMemoryStore,
  createServiceError,
  hasPaymentVerifyPermission,
  hasReceiptViewPermission,
  isSuperAdminUser,
  recordPaymentAuditEvent,
  selectCanonicalBankSlipRow,
  selectCanonicalPaymentRow,
  shouldUsePostgres,
  syncOrderInCachedDb,
  type BankSlipTransactionOptions
} from './bankSlipCore';

export async function executeAtomicPaymentFailureOrReversal(
  caller: { id: string; email?: string; role: string; tenantId?: string },
  input: { orderId: string; rejectionReason: string },
  options?: BankSlipTransactionOptions
): Promise<{ success: boolean; orderId: string; status: 'REJECTED'; rejectionReason: string }> {
  if (isSuperAdminUser(caller.role)) {
    throw createServiceError(403, 'FORBIDDEN_SEPARATION_OF_DUTIES', 'SuperAdmin cannot reject bank payments.');
  }

  if (!hasPaymentVerifyPermission(caller.role)) {
    throw createServiceError(403, 'FORBIDDEN', 'Insufficient privileges to reject bank payment.');
  }

  const reason = String(input.rejectionReason || '').trim();
  if (!reason || reason.length < 3) {
    throw createServiceError(400, 'MISSING_REJECTION_REASON', 'A descriptive rejection reason is required.');
  }

  assertNonEmptyCallerTenant(caller);
  const callerTenant = resolveCanonicalTenantId(caller.tenantId!);
  const onboardingResolution = await resolveTenantOnboardingState(callerTenant);
  if (onboardingResolution.unavailable) {
    throw createServiceError(503, 'ONBOARDING_STATUS_UNAVAILABLE', onboardingResolution.message);
  }
  if (!onboardingResolution.completed) {
    throw createServiceError(403, 'STORE_SETUP_REQUIRED', 'Store setup must be completed before rejecting bank payment slips.');
  }

  const failClosed = isProductionEnvironment(options?.secrets) || isCloudflareEdgeRuntime(options?.secrets);
  if (failClosed && !shouldUsePostgres()) {
    throw createServiceError(503, 'DATABASE_UNAVAILABLE', 'PostgreSQL/Neon database is required in production or Cloudflare runtime.');
  }

  return await withDatabaseTransaction(async (tx) => {
    if (failClosed && !tx.isTransactional) {
      throw createServiceError(503, 'TRANSACTION_UNAVAILABLE', 'A real database transaction is required for payment rejection.');
    }
    if (shouldUsePostgres()) {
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
        'Store setup must be completed before rejecting bank payment slips.'
      );
      if (SETTLED_STATUS_SET.has(String(order.payment_status || '').toUpperCase())) {
        throw createServiceError(409, 'CONFLICT_ALREADY_VERIFIED', 'Cannot reject an already verified/paid order.');
      }

      const payRes = await tx.query(`SELECT * FROM payments WHERE order_id = $1 FOR UPDATE;`, [resolvedOrderId]);
      for (const p of payRes.rows) {
        if (SETTLED_STATUS_SET.has(String(p.status || '').toUpperCase())) {
          throw createServiceError(409, 'CONFLICT_ALREADY_VERIFIED', 'Cannot reject a verified payment.');
        }
      }

      await tx.query(
        `UPDATE payments SET status = 'REJECTED', normalized_status = 'FAILED', rejection_reason = $1, is_statement_matched = FALSE, updated_at = NOW() WHERE order_id = $2;`,
        [reason, resolvedOrderId]
      );
      await tx.query(
        `UPDATE bank_slips SET status = 'REJECTED', rejection_reason = $1, is_statement_matched = FALSE, updated_at = NOW() WHERE order_id = $2 AND status != 'REJECTED';`,
        [reason, resolvedOrderId]
      );
      const updatedDetails = {
        ...(typeof order.bank_slip_details === 'string' ? JSON.parse(order.bank_slip_details || '{}') : (order.bank_slip_details || {})),
        rejectionReason: reason,
        isStatementMatched: false
      };
      await tx.query(
        `UPDATE orders SET payment_status = 'REJECTED', fulfillment_status = 'pending', bank_slip_details = $1, updated_at = NOW() WHERE id = $2;`,
        [JSON.stringify(updatedDetails), resolvedOrderId]
      );

      await tx.query(
        `UPDATE inventory_reservations SET status = 'RELEASED', updated_at = CURRENT_TIMESTAMP WHERE order_id = $1 AND status = 'RESERVED';`,
        [resolvedOrderId]
      );

      await recordPaymentAuditEvent(tx, {
        tenantId: order.tenant_id,
        orderId: resolvedOrderId,
        eventType: 'PAYMENT_REJECTED',
        actorId: caller.id,
        actorRole: caller.role,
        metadata: { rejectionReason: reason }
      });

      syncOrderInCachedDb(resolvedOrderId, { payment_status: 'REJECTED', bankSlipDetails: updatedDetails });
      return { success: true, orderId: resolvedOrderId, status: 'REJECTED' as const, rejectionReason: reason };
    }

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
      caller,
      orderTenant,
      'Store setup must be completed before rejecting bank payment slips.'
    );

    if (SETTLED_STATUS_SET.has(String(order.payment_status || '').toUpperCase())) {
      throw createServiceError(409, 'CONFLICT_ALREADY_VERIFIED', 'Cannot reject an already verified/paid order.');
    }

    const now = new Date().toISOString();
    for (const p of bankSlipMemoryStore.payments.values()) {
      if (p.order_id === order.id) {
        if (SETTLED_STATUS_SET.has(p.status.toUpperCase())) {
          throw createServiceError(409, 'CONFLICT_ALREADY_VERIFIED', 'Cannot reject a verified payment.');
        }
        p.status = 'REJECTED';
        p.normalized_status = 'FAILED';
        p.rejection_reason = reason;
        p.is_statement_matched = false;
        p.updated_at = now;
      }
    }
    for (const s of bankSlipMemoryStore.bankSlips.values()) {
      if (s.order_id === order.id && s.status !== 'REJECTED') {
        s.status = 'REJECTED';
        s.rejection_reason = reason;
        s.is_statement_matched = false;
        s.updated_at = now;
      }
    }
    order.payment_status = 'REJECTED';
    order.bankSlipDetails = {
      ...(order.bankSlipDetails || {}),
      rejectionReason: reason,
      isStatementMatched: false
    };
    order.bankSlipHistory = Array.from(bankSlipMemoryStore.bankSlips.values())
      .filter((s) => s.order_id === order.id)
      .sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime());

    await InventoryReservationService.releaseInventoryReservation(order.id, 'PAYMENT_REJECTED');
    await writeDatabase(db);
    await recordPaymentAuditEvent(null, {
      tenantId: order.tenantId,
      orderId: order.id,
      eventType: 'PAYMENT_REJECTED',
      actorId: caller.id,
      actorRole: caller.role,
      metadata: { rejectionReason: reason }
    });

    return { success: true, orderId: order.id, status: 'REJECTED' as const, rejectionReason: reason };
  }, { secrets: options?.secrets, createPoolFn: options?.createPoolFn });
}

export async function getAuthoritativeOrderWithSlips(
  orderId: string,
  caller: { id: string; email?: string; role: string; tenantId?: string }
) {
  if (isSuperAdminUser(caller.role)) {
    throw createServiceError(403, 'FORBIDDEN_SEPARATION_OF_DUTIES', 'SuperAdmin cannot perform merchant or customer bank slip operations.');
  }

  let order: any = null;
  let slips: any[] = [];
  let payment: any = null;
  let auditEvents: any[] = [];

  if (shouldUsePostgres()) {
    const sql = getNeonSql();
    const ordRows = await sql`SELECT * FROM orders WHERE id = ${orderId} OR custom_id = ${orderId} LIMIT 1;`;
    if (ordRows && ordRows.length > 0) {
      order = ordRows[0];
      const rid = String(order.id);
      slips = await sql`SELECT * FROM bank_slips WHERE order_id = ${rid} ORDER BY uploaded_at DESC;`;
      const payRows = await sql`SELECT * FROM payments WHERE order_id = ${rid} ORDER BY updated_at DESC;`;
      payment = selectCanonicalPaymentRow(payRows);
      auditEvents = await sql`SELECT * FROM payment_audit_events WHERE order_id = ${rid} ORDER BY created_at DESC LIMIT 50;`;
    }
  } else {
    const db = getCachedDb() || readDatabase();
    order = (db.orders || []).find((o: any) => o.id === orderId || o.customId === orderId);
    if (order) {
      slips = Array.from(bankSlipMemoryStore.bankSlips.values())
        .filter((s) => s.order_id === order.id)
        .sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime());
      const payRows = Array.from(bankSlipMemoryStore.payments.values()).filter((p) => p.order_id === order.id);
      payment = selectCanonicalPaymentRow(payRows);
      auditEvents = bankSlipMemoryStore.auditEvents.filter((e) => e.order_id === order.id);
    }
  }

  if (!order) {
    throw createServiceError(404, 'ORDER_NOT_FOUND', `Order '${orderId}' not found.`);
  }

  const rawOrderTenant = order.tenant_id || order.tenantId;
  if (!rawOrderTenant || !String(rawOrderTenant).trim()) {
    throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Order tenant context is missing or unresolved.');
  }
  const orderTenant = resolveCanonicalTenantId(rawOrderTenant);
  await assertOrderTenantAccessAndOnboarding(
    caller,
    orderTenant,
    'Store setup must be completed before viewing order payment details.'
  );

  const isStaff = hasReceiptViewPermission(caller.role);
  const ordUserId = order.user_id || order.userId;
  const ordEmail = (order.customer_email || order.customerEmail || '').toLowerCase().trim();
  const callerEmail = (caller.email || '').toLowerCase().trim();
  const isOwner = Boolean((ordUserId && caller.id && ordUserId === caller.id) || (callerEmail && ordEmail && callerEmail === ordEmail));
  if (!isStaff && !isOwner) {
    throw createServiceError(403, 'FORBIDDEN', 'You do not have permission to view this order.');
  }

  return {
    order: {
      id: order.id,
      total: Number(order.total || 0),
      paymentMethod: order.payment_method || order.paymentMethod,
      payment_status: order.payment_status,
      fulfillment_status: order.fulfillment_status,
      status: order.status,
      customerName: order.customer_name || order.customerName,
      customerEmail: order.customer_email || order.customerEmail,
      bankSlipUrl: slips.find((s) => s.status !== 'REJECTED')?.slip_url || order.bank_slip_url || order.bankSlipUrl,
      bankSlipDetails: order.bank_slip_details || order.bankSlipDetails
    },
    canonicalSlip: selectCanonicalBankSlipRow(slips),
    slips,
    payment,
    auditEvents
  };
}
