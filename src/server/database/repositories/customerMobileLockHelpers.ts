import { isUseNeon, getNeonSql, getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { CustomerEntity } from './customerTypes';
import { CANONICAL_SYSTEM_TENANT_ID, generateAuditLogId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { resolveTenantOnboardingState } from '../../middleware/tenantGuard';
import { ensureCustomerMobileLockSchema } from '../migrations';

export async function assertCustomerOnboardingCompleted(tenantId: string = 'default-tenant'): Promise<void> {
  const canonicalTenant = resolveCanonicalTenantId(tenantId);
  if (canonicalTenant === CANONICAL_SYSTEM_TENANT_ID) return;
  const resolution = await resolveTenantOnboardingState(canonicalTenant);
  if (resolution.unavailable) {
    const err: any = new Error(resolution.message);
    err.code = 'ONBOARDING_STATUS_UNAVAILABLE';
    err.status = 503;
    err.statusCode = 503;
    throw err;
  }
  if (!resolution.completed) {
    const err: any = new Error('STORE_SETUP_REQUIRED: Store setup must be completed before performing customer mutations.');
    err.code = 'STORE_SETUP_REQUIRED';
    err.status = 403;
    err.statusCode = 403;
    throw err;
  }
}

export async function requestCustomerMobileChange(
  customerIdOrEmail: string,
  requestedPhone: string,
  reason: string,
  lookups: {
    getById: (id: string, tenantId?: string) => Promise<CustomerEntity | null>;
    getByEmail: (email: string, tenantId?: string) => Promise<CustomerEntity | null>;
  },
  tenantId: string = 'default-tenant'
): Promise<CustomerEntity> {
  await assertCustomerOnboardingCompleted(tenantId);
  const cleanPhone = String(requestedPhone || '').trim();
  const cleanReason = String(reason || '').trim();
  const existing = customerIdOrEmail.includes('@')
    ? await lookups.getByEmail(customerIdOrEmail, tenantId)
    : await lookups.getById(customerIdOrEmail, tenantId);
  if (!existing) {
    const err: any = new Error('CUSTOMER_NOT_FOUND: Customer profile not found.');
    err.code = 'CUSTOMER_NOT_FOUND';
    err.status = 404;
    err.statusCode = 404;
    throw err;
  }

  const requestedAt = new Date().toISOString();
  const updated: CustomerEntity = {
    ...existing,
    mobileChangeStatus: 'pending',
    requestedPhone: cleanPhone,
    mobileChangeReason: cleanReason || 'Customer requested mobile number update',
    mobileChangeRequestedAt: requestedAt
  };

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    await ensureCustomerMobileLockSchema(neonSql);
    await neonSql`
      UPDATE customers SET
        mobile_change_status = 'pending',
        requested_phone = ${cleanPhone},
        mobile_change_reason = ${updated.mobileChangeReason},
        mobile_change_requested_at = ${new Date(requestedAt)}
      WHERE id = ${existing.id} AND tenant_id = ${dbTenantId};
    `;
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (!Array.isArray(db.customers)) db.customers = [];
  const idx = db.customers.findIndex((c: any) => c.id === existing.id);
  if (idx >= 0) db.customers[idx] = { ...db.customers[idx], ...updated };
  else db.customers.unshift(updated);
  await writeDatabase(db);

  return updated;
}

export async function decideCustomerMobileChange(
  customerId: string,
  action: 'approve_apply' | 'approve_unlock' | 'reject' | 'lock' | 'clear' | 'reset',
  adminIdentity: string,
  getById: (id: string, tenantId?: string) => Promise<CustomerEntity | null>,
  tenantId: string = 'default-tenant',
  overridePhone?: string
): Promise<CustomerEntity> {
  await assertCustomerOnboardingCompleted(tenantId);
  const existing = await getById(customerId, tenantId);
  if (!existing) {
    const err: any = new Error(`CUSTOMER_NOT_FOUND: Customer '${customerId}' not found.`);
    err.code = 'CUSTOMER_NOT_FOUND';
    err.status = 404;
    err.statusCode = 404;
    throw err;
  }

  const reviewedAt = new Date().toISOString();
  let nextPhone = existing.phone || '';
  let nextLocked = existing.mobileLocked !== false;
  let nextStatus: 'none' | 'pending' | 'approved' | 'rejected' = existing.mobileChangeStatus || 'none';
  let nextRequestedPhone = existing.requestedPhone;
  let nextReason: string | undefined = existing.mobileChangeReason;
  let nextRequestedAt: string | undefined = existing.mobileChangeRequestedAt;

  if (action === 'approve_apply') {
    const candidatePhone = String(overridePhone || existing.requestedPhone || '').trim();
    if (!candidatePhone) {
      const err: any = new Error('MISSING_REQUESTED_PHONE: No requested phone number found to apply.');
      err.code = 'MISSING_REQUESTED_PHONE';
      err.status = 400;
      err.statusCode = 400;
      throw err;
    }
    nextPhone = candidatePhone;
    nextLocked = true;
    nextStatus = 'none';
    nextRequestedPhone = undefined;
    nextReason = undefined;
    nextRequestedAt = undefined;
  } else if (action === 'approve_unlock') {
    nextLocked = false;
    nextStatus = 'approved';
  } else if (action === 'reject') {
    nextLocked = true;
    nextStatus = 'rejected';
  } else if (action === 'lock') {
    nextLocked = true;
    if (nextStatus === 'approved') nextStatus = 'none';
  } else if (action === 'clear' || action === 'reset') {
    nextLocked = true;
    nextStatus = 'none';
    nextRequestedPhone = undefined;
    nextReason = undefined;
    nextRequestedAt = undefined;
  }

  const isCleared = action === 'clear' || action === 'reset';

  const updated: CustomerEntity = {
    ...existing,
    phone: nextPhone,
    mobileLocked: nextLocked,
    mobileChangeStatus: nextStatus,
    requestedPhone: nextRequestedPhone,
    mobileChangeReason: nextReason,
    mobileChangeRequestedAt: nextRequestedAt,
    mobileChangeReviewedBy: isCleared ? undefined : adminIdentity,
    mobileChangeReviewedAt: isCleared ? undefined : reviewedAt
  };

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    await ensureCustomerMobileLockSchema(neonSql);
    await neonSql`
      UPDATE customers SET
        phone = ${nextPhone},
        mobile_locked = ${nextLocked},
        mobile_change_status = ${nextStatus},
        requested_phone = ${nextRequestedPhone || null},
        mobile_change_reason = ${nextReason || null},
        mobile_change_requested_at = ${nextRequestedAt ? new Date(nextRequestedAt) : null},
        mobile_change_reviewed_by = ${isCleared ? null : adminIdentity},
        mobile_change_reviewed_at = ${isCleared ? null : new Date(reviewedAt)}
      WHERE id = ${existing.id} AND tenant_id = ${dbTenantId};
    `;
    if (action === 'approve_apply' && existing.email) {
      await neonSql`
        UPDATE users SET phone = ${nextPhone}, updated_at = CURRENT_TIMESTAMP
        WHERE LOWER(email) = ${existing.email.toLowerCase().trim()};
      `.catch(() => {});
    }
    await neonSql`
      INSERT INTO audit_logs (id, user_email, username, action, details, tenant_id, created_at)
      VALUES (
        ${generateAuditLogId()},
        ${adminIdentity},
        ${adminIdentity},
        'CUSTOMER_MOBILE_LOCK_DECISION',
        ${`Action '${action}' for customer ${existing.email} (${existing.id}). Phone: ${nextPhone || 'unchanged'}. Locked: ${nextLocked}. Status: ${nextStatus}.`},
        ${dbTenantId},
        CURRENT_TIMESTAMP
      );
    `.catch(() => {});
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (!Array.isArray(db.customers)) db.customers = [];
  const idx = db.customers.findIndex((c: any) => c.id === existing.id);
  if (idx >= 0) db.customers[idx] = { ...db.customers[idx], ...updated };
  if (action === 'approve_apply' && Array.isArray(db.users) && existing.email) {
    db.users = db.users.map((u: any) => (u.email && u.email.toLowerCase() === existing.email.toLowerCase()) ? { ...u, phone: nextPhone } : u);
  }
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  db.auditLogs.unshift({
    id: generateAuditLogId(),
    user: adminIdentity,
    action: 'CUSTOMER_MOBILE_LOCK_DECISION',
    details: `Action '${action}' for customer ${existing.email} (${existing.id}). Phone: ${nextPhone || 'unchanged'}. Locked: ${nextLocked}. Status: ${nextStatus}.`,
    timestamp: reviewedAt
  });
  await writeDatabase(db);

  return updated;
}
