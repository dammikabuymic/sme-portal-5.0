import { isUseNeon, getNeonSql, getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { CustomerEntity } from './customerTypes';
import { assertCustomerOnboardingCompleted } from './customerMobileLockHelpers';
import { generateCustomerId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { ensureCustomerMobileLockSchema } from '../migrations';

export async function saveCustomerRecord(
  customer: Partial<CustomerEntity>,
  lookups: {
    getById: (id: string, tenantId?: string) => Promise<CustomerEntity | null>;
    getByEmail: (email: string, tenantId?: string) => Promise<CustomerEntity | null>;
  },
  tenantId: string = 'default-tenant',
  options: { allowLockedPhoneChange?: boolean; relockPhoneAfterChange?: boolean } = {}
): Promise<CustomerEntity> {
  await assertCustomerOnboardingCompleted(tenantId);
  const id = customer.id || generateCustomerId();
  const existingById = customer.id ? await lookups.getById(customer.id, tenantId) : null;
  const existingByEmail = (!existingById && customer.email) ? await lookups.getByEmail(customer.email, tenantId) : null;
  const existing = existingById || existingByEmail;

  const firstName = customer.firstName ?? existing?.firstName ?? (customer.name ? customer.name.split(' ')[0] : 'Customer');
  const surname = customer.surname ?? existing?.surname ?? (customer.name && customer.name.includes(' ') ? customer.name.split(' ').slice(1).join(' ') : '');
  const name = customer.name || `${firstName} ${surname}`.trim();
  const email = customer.email || existing?.email || `customer-${id.toLowerCase()}@example.com`;
  const rawIncomingPhone = customer.phone !== undefined ? String(customer.phone).trim() : (existing?.phone || '');
  const rawExistingPhone = existing?.phone ? String(existing.phone).trim() : '';
  const { extractNormalizedPhone } = await import('../../../utils/customerFormatters');
  const incomingPhone = extractNormalizedPhone(rawIncomingPhone) || rawIncomingPhone;
  const existingPhone = extractNormalizedPhone(rawExistingPhone) || rawExistingPhone;

  if (
    !options.allowLockedPhoneChange &&
    existing &&
    existingPhone &&
    customer.phone !== undefined &&
    incomingPhone !== existingPhone
  ) {
    const isUnlocked = existing.mobileLocked === false || existing.mobileChangeStatus === 'approved';
    if (!isUnlocked) {
      const err: any = new Error('MOBILE_NUMBER_LOCKED: Your registered mobile number is locked. Please request an admin approval to change it.');
      err.code = 'MOBILE_NUMBER_LOCKED';
      err.status = 403;
      err.statusCode = 403;
      throw err;
    }
  }

  const phone = incomingPhone;
  const phoneActuallyChanged = Boolean(existing && existingPhone && phone !== existingPhone);
  const shouldRelock = options.relockPhoneAfterChange !== false && phoneActuallyChanged;

  const addrHomeNo = customer.addrHomeNo ?? existing?.addrHomeNo ?? '';
  const addrStreet = customer.addrStreet ?? existing?.addrStreet ?? '';
  const addrLine1 = customer.addrLine1 ?? existing?.addrLine1 ?? '';
  const addrLine2 = customer.addrLine2 ?? existing?.addrLine2 ?? '';
  const postalCode = customer.postalCode ?? existing?.postalCode ?? '';
  const address = customer.address || (addrHomeNo || addrStreet || addrLine1
    ? [addrHomeNo, addrStreet, addrLine1, addrLine2, postalCode ? `Postal Code: ${postalCode}` : ''].filter(Boolean).join(', ')
    : (existing?.address || ''));
  const wishlistJson = Array.isArray(customer.wishlist) ? customer.wishlist : (existing?.wishlist || []);
  const riskScore = Number(customer.riskScore ?? existing?.riskScore ?? 0);
  const isBlacklisted = Boolean(customer.isBlacklisted ?? existing?.isBlacklisted ?? false);
  const mobileLocked = shouldRelock
    ? true
    : (customer.mobileLocked !== undefined
      ? Boolean(customer.mobileLocked)
      : (existing?.mobileLocked !== undefined ? Boolean(existing.mobileLocked) : Boolean(phone)));
  const mobileChangeStatus = shouldRelock
    ? 'none'
    : (customer.mobileChangeStatus || existing?.mobileChangeStatus || 'none');
  const requestedPhone = shouldRelock ? undefined : (customer.requestedPhone ?? existing?.requestedPhone);
  const mobileChangeReason = shouldRelock ? undefined : (customer.mobileChangeReason ?? existing?.mobileChangeReason);
  const mobileChangeRequestedAt = shouldRelock ? undefined : (customer.mobileChangeRequestedAt ?? existing?.mobileChangeRequestedAt);
  const mobileChangeReviewedBy = customer.mobileChangeReviewedBy ?? existing?.mobileChangeReviewedBy;
  const mobileChangeReviewedAt = customer.mobileChangeReviewedAt ?? existing?.mobileChangeReviewedAt;
  const now = customer.createdAt || existing?.createdAt || new Date().toISOString();

  const resolvedId = existing?.id || id;

  const entity: CustomerEntity = {
    id: resolvedId,
    name,
    firstName,
    surname,
    email,
    phone,
    address,
    addrHomeNo,
    addrStreet,
    addrLine1,
    addrLine2,
    postalCode,
    wishlist: wishlistJson,
    riskScore,
    isBlacklisted,
    mobileLocked,
    mobileChangeStatus,
    requestedPhone,
    mobileChangeReason,
    mobileChangeRequestedAt,
    mobileChangeReviewedBy,
    mobileChangeReviewedAt,
    tenantId,
    createdAt: now
  };

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      await ensureCustomerMobileLockSchema(neonSql);
      await neonSql`
        INSERT INTO customers (
          id, name, first_name, surname, email, phone, address, addr_home_no, addr_street, addr_line1, addr_line2, postal_code, wishlist, risk_score, is_blacklisted,
          mobile_locked, mobile_change_status, requested_phone, mobile_change_reason, mobile_change_requested_at, mobile_change_reviewed_by, mobile_change_reviewed_at,
          tenant_id, created_at
        ) VALUES (
          ${resolvedId}, ${name}, ${firstName}, ${surname}, ${email}, ${phone}, ${address},
          ${addrHomeNo}, ${addrStreet}, ${addrLine1}, ${addrLine2}, ${postalCode},
          ${JSON.stringify(wishlistJson)}, ${riskScore}, ${isBlacklisted},
          ${mobileLocked}, ${mobileChangeStatus}, ${requestedPhone || null}, ${mobileChangeReason || null},
          ${mobileChangeRequestedAt ? new Date(mobileChangeRequestedAt) : null},
          ${mobileChangeReviewedBy || null},
          ${mobileChangeReviewedAt ? new Date(mobileChangeReviewedAt) : null},
          ${dbTenantId}, CURRENT_TIMESTAMP
        )
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          first_name = EXCLUDED.first_name,
          surname = EXCLUDED.surname,
          email = EXCLUDED.email,
          phone = EXCLUDED.phone,
          address = EXCLUDED.address,
          addr_home_no = EXCLUDED.addr_home_no,
          addr_street = EXCLUDED.addr_street,
          addr_line1 = EXCLUDED.addr_line1,
          addr_line2 = EXCLUDED.addr_line2,
          postal_code = EXCLUDED.postal_code,
          wishlist = EXCLUDED.wishlist,
          risk_score = EXCLUDED.risk_score,
          is_blacklisted = EXCLUDED.is_blacklisted,
          mobile_locked = EXCLUDED.mobile_locked,
          mobile_change_status = EXCLUDED.mobile_change_status,
          requested_phone = EXCLUDED.requested_phone,
          mobile_change_reason = EXCLUDED.mobile_change_reason,
          mobile_change_requested_at = EXCLUDED.mobile_change_requested_at,
          mobile_change_reviewed_by = EXCLUDED.mobile_change_reviewed_by,
          mobile_change_reviewed_at = EXCLUDED.mobile_change_reviewed_at;
      `;
      if (phoneActuallyChanged && email) {
        await neonSql`
          UPDATE users SET phone = ${phone}, name = ${name}, updated_at = CURRENT_TIMESTAMP
          WHERE LOWER(email) = ${email.toLowerCase().trim()};
        `.catch(() => {});
      }
    } catch (err: any) {
      console.error('[CustomerRepository] Error saving customer to Neon:', err.message);
      if (isProductionEnvironment()) {
        throw new Error('FAIL_CLOSED: Failed to save customer to PostgreSQL: ' + err.message);
      }
    }
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (!Array.isArray(db.customers)) db.customers = [];
  const idx = db.customers.findIndex((c: any) => c.id === resolvedId || (c.email && c.email.toLowerCase() === email.toLowerCase()));
  if (idx >= 0) {
    db.customers[idx] = { ...db.customers[idx], ...entity };
  } else {
    db.customers.unshift(entity);
  }
  if (phoneActuallyChanged && Array.isArray(db.users)) {
    db.users = db.users.map((u: any) => (u.email && u.email.toLowerCase() === email.toLowerCase()) ? { ...u, phone, name } : u);
  }
  await writeDatabase(db);

  return entity;
}

export async function toggleCustomerBlacklist(id: string, isBlacklisted: boolean, tenantId: string = 'default-tenant'): Promise<boolean> {
  await assertCustomerOnboardingCompleted(tenantId);
  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      await neonSql`
        UPDATE customers SET
          is_blacklisted = ${isBlacklisted},
          risk_score = ${isBlacklisted ? 100 : 0}
        WHERE id = ${id} AND tenant_id = ${dbTenantId};
      `;
    } catch (err: any) {
      console.error('[CustomerRepository] Error updating blacklist in Neon:', err.message);
      if (isProductionEnvironment()) {
        throw new Error('FAIL_CLOSED: Failed to update customer in PostgreSQL: ' + err.message);
      }
    }
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (Array.isArray(db.customers)) {
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    db.customers = db.customers.map((c: any) =>
      (c.id === id && resolveCanonicalTenantId(c.tenantId) === canonicalTenantId) ? { ...c, isBlacklisted, riskScore: isBlacklisted ? 100 : 0 } : c
    );
    await writeDatabase(db);
  }

  return true;
}

export async function deleteCustomerRecord(id: string, tenantId: string = 'default-tenant'): Promise<boolean> {
  await assertCustomerOnboardingCompleted(tenantId);
  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      await neonSql`
        DELETE FROM customers 
        WHERE id = ${id} AND tenant_id = ${dbTenantId};
      `;
    } catch (err: any) {
      console.error('[CustomerRepository] Error deleting customer from Neon:', err.message);
      if (isProductionEnvironment()) {
        throw new Error('FAIL_CLOSED: Failed to delete customer from PostgreSQL: ' + err.message);
      }
    }
  } else if (isProductionEnvironment()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (Array.isArray(db.customers)) {
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    db.customers = db.customers.filter((c: any) => !(c.id === id && resolveCanonicalTenantId(c.tenantId) === canonicalTenantId));
    await writeDatabase(db);
  }

  return true;
}
