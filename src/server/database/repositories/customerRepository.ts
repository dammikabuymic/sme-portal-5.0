import { isUseNeon, getNeonSql, getCachedDb, readDatabase } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { PaginationOptions, PaginatedResult } from './paginationTypes';
import { parseJsonOrValue, mapRowToCustomerEntity } from './customerMapper';
import { listCustomersPaginated as queryCustomersPaginated } from './customerPagination';
import { CustomerEntity } from './customerTypes';
import { requestCustomerMobileChange, decideCustomerMobileChange } from './customerMobileLockHelpers';
import { saveCustomerRecord, toggleCustomerBlacklist, deleteCustomerRecord } from './customerMutationHelpers';
import { CANONICAL_SYSTEM_TENANT_ID, resolveCanonicalTenantId } from '../../../utils/idGenerator';

export { parseJsonOrValue, mapRowToCustomerEntity };
export type { CustomerEntity };

export class CustomerRepository {
  /**
   * List customers with server-side tenant isolation
   */
  static async listCustomers(
    tenantId: string = 'default-tenant',
    options: { search?: string } = {}
  ): Promise<CustomerEntity[]> {
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const rows = await neonSql`
          SELECT * FROM customers 
          WHERE tenant_id = ${dbTenantId}
          ORDER BY created_at DESC
        `;

        let list: CustomerEntity[] = rows.map((cust: any) => mapRowToCustomerEntity(cust, tenantId));

        if (options.search) {
          const q = options.search.toLowerCase();
          list = list.filter(c =>
            c.name.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q) ||
            (c.phone && c.phone.includes(q))
          );
        }

        return list;
      } catch (err: any) {
        console.error('[CustomerRepository] Error querying customers from Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to query customers from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    let list = Array.isArray(db.customers) ? [...db.customers] : [];
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    list = list.filter((c: any) => resolveCanonicalTenantId(c.tenantId) === canonicalTenantId);

    if (options.search) {
      const q = options.search.toLowerCase();
      list = list.filter((c: any) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q))
      );
    }

    return list;
  }

  /**
   * List customers with server-side pagination, cursor support, and tenant isolation
   */
  static async listCustomersPaginated(
    tenantId: string = "default-tenant",
    options: PaginationOptions & { search?: string } = {}
  ): Promise<PaginatedResult<CustomerEntity>> {
    return queryCustomersPaginated(tenantId, options);
  }

  /**
   * Get single customer by ID
   */
  static async getCustomerById(id: string, tenantId?: string): Promise<CustomerEntity | null> {
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = tenantId ? resolveCanonicalTenantId(tenantId) : undefined;
      try {
        const rows = (dbTenantId && dbTenantId !== CANONICAL_SYSTEM_TENANT_ID)
          ? await neonSql`SELECT * FROM customers WHERE id = ${id} AND tenant_id = ${dbTenantId} LIMIT 1`
          : await neonSql`SELECT * FROM customers WHERE id = ${id} LIMIT 1`;
        if (rows && rows.length > 0) {
          const cust = rows[0];
          return mapRowToCustomerEntity(cust, cust.tenant_id || tenantId);
        }
        return null;
      } catch (err: any) {
        console.error('[CustomerRepository] Error fetching customer by ID from Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to get customer from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const canonicalTenantId = tenantId ? resolveCanonicalTenantId(tenantId) : undefined;
    const cust = (db.customers || []).find((c: any) => c.id === id && (!canonicalTenantId || canonicalTenantId === CANONICAL_SYSTEM_TENANT_ID || resolveCanonicalTenantId(c.tenantId) === canonicalTenantId));
    return cust ? { ...cust } : null;
  }

  /**
   * Get single customer by email
   */
  static async getCustomerByEmail(email: string, tenantId?: string): Promise<CustomerEntity | null> {
    const normalizedEmail = email.toLowerCase().trim();
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = tenantId ? resolveCanonicalTenantId(tenantId) : undefined;
      try {
        const rows = (dbTenantId && dbTenantId !== CANONICAL_SYSTEM_TENANT_ID)
          ? await neonSql`SELECT * FROM customers WHERE LOWER(email) = ${normalizedEmail} AND tenant_id = ${dbTenantId} LIMIT 1`
          : await neonSql`SELECT * FROM customers WHERE LOWER(email) = ${normalizedEmail} LIMIT 1`;
        if (rows && rows.length > 0) {
          const cust = rows[0];
          return mapRowToCustomerEntity(cust, cust.tenant_id || tenantId);
        }
        return null;
      } catch (err: any) {
        console.error('[CustomerRepository] Error fetching customer by email from Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to get customer by email from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const canonicalTenantId = tenantId ? resolveCanonicalTenantId(tenantId) : undefined;
    const cust = (db.customers || []).find((c: any) => (c.email || '').toLowerCase().trim() === normalizedEmail && (!canonicalTenantId || canonicalTenantId === CANONICAL_SYSTEM_TENANT_ID || resolveCanonicalTenantId(c.tenantId) === canonicalTenantId));
    return cust ? { ...cust } : null;
  }

  /**
   * Create or update customer in PostgreSQL
   */
  static async saveCustomer(
    customer: Partial<CustomerEntity>,
    tenantId: string = 'default-tenant',
    options: { allowLockedPhoneChange?: boolean; relockPhoneAfterChange?: boolean } = {}
  ): Promise<CustomerEntity> {
    return saveCustomerRecord(
      customer,
      {
        getById: (id, tid) => this.getCustomerById(id, tid),
        getByEmail: (email, tid) => this.getCustomerByEmail(email, tid)
      },
      tenantId,
      options
    );
  }

  /**
   * Customer submits a request to change their locked mobile number
   */
  static async requestMobileChange(
    customerIdOrEmail: string,
    requestedPhone: string,
    reason: string,
    tenantId: string = 'default-tenant'
  ): Promise<CustomerEntity> {
    return requestCustomerMobileChange(
      customerIdOrEmail,
      requestedPhone,
      reason,
      {
        getById: (id, tid) => this.getCustomerById(id, tid),
        getByEmail: (email, tid) => this.getCustomerByEmail(email, tid)
      },
      tenantId
    );
  }

  /**
   * Admin reviews or controls a customer's mobile lock / change request
   */
  static async decideMobileChange(
    customerId: string,
    action: 'approve_apply' | 'approve_unlock' | 'reject' | 'lock' | 'clear' | 'reset',
    adminIdentity: string,
    tenantId: string = 'default-tenant',
    overridePhone?: string
  ): Promise<CustomerEntity> {
    return decideCustomerMobileChange(
      customerId,
      action,
      adminIdentity,
      (id, tid) => this.getCustomerById(id, tid),
      tenantId,
      overridePhone
    );
  }

  /**
   * Toggle blacklist status
   */
  static async toggleBlacklist(id: string, isBlacklisted: boolean, tenantId: string = 'default-tenant'): Promise<boolean> {
    return toggleCustomerBlacklist(id, isBlacklisted, tenantId);
  }

  /**
   * Delete customer
   */
  static async deleteCustomer(id: string, tenantId: string = 'default-tenant'): Promise<boolean> {
    return deleteCustomerRecord(id, tenantId);
  }
}
