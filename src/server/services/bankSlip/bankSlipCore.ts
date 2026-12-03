import { DbTransactionClient } from '../../database/transaction';
import { getNeonSql, isUseNeon, getCachedDb, readDatabase } from '../../kernel';
import {
  generatePaymentAuditId,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';
import { normalizeRole } from '../../../utils/rbac';
import { resolveTenantOnboardingState } from '../../middleware/tenantGuard';

export const ONLINE_GATEWAY_SET = new Set([
  'PAYHERE', 'STRIPE', 'CARD_PAYHERE', 'GENIE', 'KOKO', 'WEBXPAY', 'ONLINE_GATEWAY', 'IPG', 'CARD'
]);

export const SETTLED_STATUS_SET = new Set(['PAID', 'VERIFIED', 'ACTIVATED_APPROVED', 'COMPLETED']);
export const INVALID_ORDER_STATUS_SET = new Set(['REFUNDED', 'CANCELLED']);

export interface BankSlipServiceError extends Error {
  statusCode: number;
  code: string;
}

export interface BankSlipTransactionOptions {
  secrets?: Record<string, any> | null;
  createPoolFn?: (connectionString: string) => any;
}

export function createServiceError(statusCode: number, code: string, message: string): BankSlipServiceError {
  const err = new Error(message) as BankSlipServiceError;
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

export function isSuperAdminUser(role?: string | null): boolean {
  if (!role) return false;
  const cleaned = String(role).trim().toLowerCase().replace(/[\s_-]+/g, '');
  return cleaned === 'superadmin';
}

export function assertNonEmptyCallerTenant(caller: { role: string; tenantId?: string }): void {
  if (isSuperAdminUser(caller.role)) return;
  if (!caller.tenantId || String(caller.tenantId).trim() === '') {
    throw createServiceError(403, 'INVALID_TENANT_CREDENTIALS', 'Caller tenant identifier is missing or empty.');
  }
}

export async function assertOrderTenantAccessAndOnboarding(
  caller: { role: string; tenantId?: string },
  orderTenant: string,
  actionMessage: string
): Promise<void> {
  if (isSuperAdminUser(caller.role)) {
    throw createServiceError(403, 'FORBIDDEN_SEPARATION_OF_DUTIES', 'SuperAdmin cannot perform merchant or customer bank slip operations.');
  }
  assertNonEmptyCallerTenant(caller);
  if (!orderTenant || !String(orderTenant).trim()) {
    throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Order tenant context is missing or unresolved.');
  }
  if (caller.tenantId && resolveCanonicalTenantId(caller.tenantId) !== resolveCanonicalTenantId(orderTenant)) {
    throw createServiceError(403, 'CROSS_TENANT_FORBIDDEN', 'Access denied: Order belongs to another merchant tenant.');
  }
  const onboardingResolution = await resolveTenantOnboardingState(orderTenant);
  if (onboardingResolution.unavailable) {
    throw createServiceError(503, 'ONBOARDING_STATUS_UNAVAILABLE', onboardingResolution.message);
  }
  if (!onboardingResolution.completed) {
    throw createServiceError(403, 'STORE_SETUP_REQUIRED', actionMessage);
  }
}

/**
 * RBAC check for payment:verify & bank reconciliation.
 * Explicitly blocks SUPER_ADMIN (Separation of Duties) and unprivileged roles.
 */
export function hasPaymentVerifyPermission(role?: string | null): boolean {
  if (!role) return false;
  if (isSuperAdminUser(role)) return false;
  const cleaned = String(role).trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (cleaned === 'customer' || cleaned === 'customersupport') return false;
  const norm = normalizeRole(role);
  return norm === 'MerchantAdmin' || norm === 'Finance' || norm === 'StoreManager';
}

export function hasReceiptViewPermission(role?: string | null): boolean {
  return hasPaymentVerifyPermission(role);
}

export interface InMemoryPendingUpload {
  id: string;
  user_id: string;
  order_id: string | null;
  cloudinary_public_id: string;
  cloudinary_url: string | null;
  resource_type: 'image' | 'raw';
  status: 'PENDING' | 'UPLOADED' | 'REGISTERED' | 'FAILED' | 'CLEANUP_PROCESSING' | 'CLEANED';
  last_error: string | null;
  claim_lease_at: string | null;
  created_at: string;
  updated_at: string;
  registered_at: string | null;
  folder?: string;
}

export interface InMemoryBankSlipRow {
  id: string;
  custom_id?: string | null;
  deposit_ref_number?: string | null;
  payment_id: string;
  order_id: string;
  user_id: string;
  tenant_id: string;
  depositor_name: string;
  deposit_date: string;
  bank_name: string;
  branch_name: string;
  last_four_digits: string;
  destination_account: string;
  reference_no: string;
  amount_lkr: number;
  slip_url: string;
  cloudinary_public_id: string;
  file_hash: string;
  resource_type: 'image' | 'raw';
  format: string;
  original_filename: string;
  file_mime_type: string;
  status: 'SUBMITTED' | 'VERIFIED' | 'REJECTED';
  is_statement_matched: boolean;
  statement_match_date: string | null;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  notes: string | null;
  receipt_deletion_status: string;
  receipt_deletion_due_at: string | null;
  receipt_deleted_at: string | null;
  retention_hold: boolean;
  retention_hold_reason: string | null;
  exam_completed_at: string | null;
  completed_at: string | null;
  qualifying_attempt_id: string | null;
  dispute_reason: string | null;
  uploaded_at: string;
  updated_at: string;
}

export interface InMemoryPaymentRow {
  id: string;
  payment_id: string;
  order_id: string;
  tenant_id: string;
  provider: string;
  gateway: string;
  payment_reference: string | null;
  amount: number;
  amount_lkr: number;
  currency: string;
  normalized_status: string;
  status: string;
  signature_verified: boolean;
  is_statement_matched: boolean;
  statement_match_date: string | null;
  verified_by: string | null;
  verified_at: string | null;
  receipt_number: string | null;
  verification_number: string | null;
  rejection_reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const bankSlipMemoryStore = {
  pendingUploads: new Map<string, InMemoryPendingUpload>(),
  bankSlips: new Map<string, InMemoryBankSlipRow>(),
  payments: new Map<string, InMemoryPaymentRow>(),
  auditEvents: [] as any[],
  cleanupQueue: new Map<string, any>(),
  sequences: new Map<string, number>(),
  referrals: [] as any[]
};

export function resetBankSlipMemoryStore() {
  bankSlipMemoryStore.pendingUploads.clear();
  bankSlipMemoryStore.bankSlips.clear();
  bankSlipMemoryStore.payments.clear();
  bankSlipMemoryStore.auditEvents.length = 0;
  bankSlipMemoryStore.cleanupQueue.clear();
  bankSlipMemoryStore.sequences.clear();
  bankSlipMemoryStore.referrals.length = 0;
}

export function shouldUsePostgres(): boolean {
  return Boolean(isUseNeon() && getNeonSql());
}

export type TransactionFaultPoint =
  | 'BEFORE_ORDER_UPDATE'
  | 'BEFORE_INVENTORY_COMMIT'
  | 'BEFORE_ENTITLEMENT_INSERT'
  | 'BEFORE_AUDIT_INSERT';

let activeFaultHook: ((point: TransactionFaultPoint) => void) | null = null;
export function setTestTransactionFaultHook(fn: ((point: TransactionFaultPoint) => void) | null) {
  if (process.env.NODE_ENV !== 'test') return;
  activeFaultHook = fn;
}

export function triggerFaultIfConfigured(point: TransactionFaultPoint) {
  if (process.env.NODE_ENV === 'test' && activeFaultHook) {
    activeFaultHook(point);
  }
}

export function isUniqueViolation23505(err: any): boolean {
  if (!err) return false;
  if (err.code === '23505') return true;
  const msg = String(err.message || '').toLowerCase();
  return msg.includes('23505') || msg.includes('duplicate key value violates unique constraint') || msg.includes('unq_bank_slips_order_reference') || msg.includes('unq_payments_bank_reference');
}

export function selectCanonicalPaymentRow(rows: any[]): any | null {
  if (!rows || rows.length === 0) return null;
  const priority = (status?: string): number => {
    const s = String(status || '').toUpperCase();
    if (s === 'VERIFIED' || s === 'PAID') return 4;
    if (s === 'SLIP_SUBMITTED' || s === 'SUBMITTED') return 3;
    if (s === 'PENDING') return 2;
    if (s === 'REJECTED') return 1;
    return 0;
  };
  return [...rows].sort((a, b) => {
    const diff = priority(b.status) - priority(a.status);
    if (diff !== 0) return diff;
    return new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime();
  })[0];
}

export function selectCanonicalBankSlipRow(rows: any[]): any | null {
  if (!rows || rows.length === 0) return null;
  const priority = (status?: string): number => {
    const s = String(status || '').toUpperCase();
    if (s === 'VERIFIED') return 4;
    if (s === 'SUBMITTED') return 3;
    if (s === 'PENDING') return 2;
    if (s === 'REJECTED') return 1;
    return 0;
  };
  return [...rows].sort((a, b) => {
    const diff = priority(b.status) - priority(a.status);
    if (diff !== 0) return diff;
    return new Date(b.uploaded_at || b.updated_at || 0).getTime() - new Date(a.uploaded_at || a.updated_at || 0).getTime();
  })[0];
}

export async function nextSequenceNumber(tx: DbTransactionClient, prefix: 'REC' | 'VER'): Promise<string> {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const seqKey = `${prefix}-${datePart}`;
  if (shouldUsePostgres()) {
    const res = await tx.query<{ last_val: number }>(
      `INSERT INTO receipt_verification_sequences (seq_key, last_val, updated_at)
       VALUES ($1, 1, NOW())
       ON CONFLICT (seq_key) DO UPDATE SET last_val = receipt_verification_sequences.last_val + 1, updated_at = NOW()
       RETURNING last_val;`,
      [seqKey]
    );
    const val = Number(res.rows[0]?.last_val || 1);
    return `${seqKey}-${String(val).padStart(4, '0')}`;
  }
  const nextVal = (bankSlipMemoryStore.sequences.get(seqKey) || 0) + 1;
  bankSlipMemoryStore.sequences.set(seqKey, nextVal);
  return `${seqKey}-${String(nextVal).padStart(4, '0')}`;
}

export async function recordPaymentAuditEvent(
  tx: DbTransactionClient | null,
  event: {
    tenantId?: string;
    orderId?: string | null;
    paymentId?: string | null;
    slipId?: string | null;
    eventType: string;
    actorId?: string | null;
    actorRole?: string | null;
    referenceNo?: string | null;
    amountLkr?: number | null;
    fileHash?: string | null;
    metadata?: any;
  }
): Promise<void> {
  const id = generatePaymentAuditId(event.eventType);
  const tenantId = resolveCanonicalTenantId(event.tenantId);

  if (shouldUsePostgres()) {
    const runner = tx
      ? (q: string, p: any[]) => tx.query(q, p)
      : async (q: string, p: any[]) => {
          const neonSql = getNeonSql();
          if (neonSql?.query) await neonSql.query(q, p);
          return { rows: [] };
        };
    await runner(
      `INSERT INTO payment_audit_events (
         id, tenant_id, order_id, payment_id, slip_id, event_type,
         actor_id, actor_role, reference_no, amount_lkr, file_hash, metadata, created_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW());`,
      [
        id,
        tenantId,
        event.orderId || null,
        event.paymentId || null,
        event.slipId || null,
        event.eventType,
        event.actorId || null,
        event.actorRole || null,
        event.referenceNo || null,
        event.amountLkr !== undefined && event.amountLkr !== null ? Math.round(Number(event.amountLkr)) : null,
        event.fileHash || null,
        JSON.stringify(event.metadata || {})
      ]
    );
    return;
  }

  bankSlipMemoryStore.auditEvents.unshift({
    id,
    tenant_id: tenantId,
    order_id: event.orderId || null,
    payment_id: event.paymentId || null,
    slip_id: event.slipId || null,
    event_type: event.eventType,
    actor_id: event.actorId || null,
    actor_role: event.actorRole || null,
    reference_no: event.referenceNo || null,
    amount_lkr: event.amountLkr ?? null,
    file_hash: event.fileHash || null,
    metadata: event.metadata || {},
    created_at: new Date().toISOString()
  });
}

export function syncOrderInCachedDb(orderId: string, patch: Record<string, any>) {
  try {
    const db = getCachedDb();
    if (db && Array.isArray(db.orders)) {
      const idx = db.orders.findIndex((o: any) => o.id === orderId);
      if (idx >= 0) {
        db.orders[idx] = { ...db.orders[idx], ...patch };
      }
    }
  } catch {}
}

export async function removePurchasedItemsFromWishlist(orderId: string) {
  const db = getCachedDb() || readDatabase();
  const order = (db?.orders || []).find((o: any) => o.id === orderId);
  if (!order || !Array.isArray(order.items) || order.items.length === 0) return;

  const purchasedIds = new Set(order.items.map((it: any) => String(it.productId || it.id || '')));
  if (shouldUsePostgres() && order.customerEmail) {
    const sql = getNeonSql();
    try {
      const rows = await sql`SELECT id, wishlist FROM customers WHERE LOWER(TRIM(email)) = ${String(order.customerEmail).toLowerCase().trim()} LIMIT 1;`;
      if (rows && rows.length > 0 && Array.isArray(rows[0].wishlist)) {
        const nextWishlist = rows[0].wishlist.filter((pid: any) => !purchasedIds.has(String(pid)));
        await sql`UPDATE customers SET wishlist = ${JSON.stringify(nextWishlist)} WHERE id = ${rows[0].id};`;
      }
    } catch {}
  }
}
