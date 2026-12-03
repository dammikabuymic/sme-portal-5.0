import { isUseNeon, getNeonSql, getCachedDb, readDatabase } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { PaginationOptions, PaginatedResult } from './paginationTypes';
import { CANONICAL_SYSTEM_TENANT_ID, generateStaffId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { assertStoreOnboardingCompleted } from '../../middleware/tenantGuard';

export interface StaffEntity {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  isActive: boolean;
  tenantId: string;
  createdAt: string;
}

export class StaffRepository {
  /**
   * List staff members with server-side pagination, cursor support, and tenant isolation
   */
  static async listStaff(
    tenantId: string = 'default-tenant',
    options: PaginationOptions & { search?: string; role?: string } = {}
  ): Promise<PaginatedResult<StaffEntity>> {
    const limit = options.limit && options.limit > 0 ? Math.min(options.limit, 100) : 50;
    const offset = options.offset && options.offset >= 0 ? options.offset : 0;

    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const searchPattern = options.search ? `%${options.search.toLowerCase()}%` : null;
        const roleFilter = options.role && options.role !== 'all' ? options.role : null;

        let countRows: any[];
        if (searchPattern && roleFilter) {
          countRows = await neonSql`
            SELECT COUNT(*)::int as count FROM staff
            WHERE tenant_id = ${dbTenantId}
              AND role = ${roleFilter}
              AND (LOWER(name) LIKE ${searchPattern} OR LOWER(email) LIKE ${searchPattern});
          `;
        } else if (roleFilter) {
          countRows = await neonSql`
            SELECT COUNT(*)::int as count FROM staff
            WHERE tenant_id = ${dbTenantId} AND role = ${roleFilter};
          `;
        } else if (searchPattern) {
          countRows = await neonSql`
            SELECT COUNT(*)::int as count FROM staff
            WHERE tenant_id = ${dbTenantId}
              AND (LOWER(name) LIKE ${searchPattern} OR LOWER(email) LIKE ${searchPattern});
          `;
        } else {
          countRows = await neonSql`
            SELECT COUNT(*)::int as count FROM staff
            WHERE tenant_id = ${dbTenantId};
          `;
        }
        const total = countRows?.[0]?.count || 0;

        let rows: any[];
        if (options.cursor) {
          const cursorVal = options.cursor;
          if (roleFilter) {
            rows = await neonSql`
              SELECT * FROM staff
              WHERE tenant_id = ${dbTenantId}
                AND role = ${roleFilter}
                AND (created_at < ${cursorVal} OR id < ${cursorVal})
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit};
            `;
          } else {
            rows = await neonSql`
              SELECT * FROM staff
              WHERE tenant_id = ${dbTenantId}
                AND (created_at < ${cursorVal} OR id < ${cursorVal})
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit};
            `;
          }
        } else {
          if (roleFilter) {
            rows = await neonSql`
              SELECT * FROM staff
              WHERE tenant_id = ${dbTenantId} AND role = ${roleFilter}
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit} OFFSET ${offset};
            `;
          } else {
            rows = await neonSql`
              SELECT * FROM staff
              WHERE tenant_id = ${dbTenantId}
              ORDER BY created_at DESC, id DESC
              LIMIT ${limit} OFFSET ${offset};
            `;
          }
        }

        const items: StaffEntity[] = rows.map((s: any) => ({
          id: s.id,
          name: s.name,
          email: s.email,
          role: s.role,
          active: Boolean(s.is_active ?? s.active ?? true),
          isActive: Boolean(s.is_active ?? s.active ?? true),
          tenantId: s.tenant_id || tenantId,
          createdAt: s.created_at ? new Date(s.created_at).toISOString() : new Date().toISOString()
        }));

        const lastItem = items[items.length - 1];
        return {
          items,
          total,
          limit,
          offset,
          nextCursor: items.length === limit && lastItem ? lastItem.createdAt : null,
          hasMore: offset + limit < total
        };
      } catch (err: any) {
        console.error('[StaffRepository] Error querying staff from Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to query staff from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const all = Array.isArray(db.staff) ? db.staff : [];
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    let filtered: StaffEntity[] = all
      .filter((s: any) => canonicalTenantId === CANONICAL_SYSTEM_TENANT_ID || resolveCanonicalTenantId(s.tenantId) === canonicalTenantId)
      .map((s: any): StaffEntity => ({
        id: s.id,
        name: s.name,
        email: s.email,
        role: s.role || 'Staff',
        active: Boolean(s.active ?? true),
        isActive: Boolean(s.active ?? true),
        tenantId: s.tenantId || tenantId,
        createdAt: s.createdAt || new Date().toISOString()
      }));

    if (options.role && options.role !== 'all') {
      filtered = filtered.filter((s: StaffEntity) => s.role.toLowerCase() === options.role!.toLowerCase());
    }
    if (options.search) {
      const q = options.search.toLowerCase();
      filtered = filtered.filter((s: StaffEntity) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q));
    }

    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);
    const lastItem = paginated[paginated.length - 1];

    return {
      items: paginated,
      total,
      limit,
      offset,
      nextCursor: paginated.length === limit && lastItem ? lastItem.createdAt : null,
      hasMore: offset + limit < total
    };
  }

  /**
   * Get single staff member by ID
   */
  static async getStaffById(id: string, tenantId: string = 'default-tenant'): Promise<StaffEntity | null> {
    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        const rows = await neonSql`
          SELECT * FROM staff WHERE id = ${id} AND tenant_id = ${dbTenantId} LIMIT 1;
        `;
        if (rows && rows.length > 0) {
          const s = rows[0];
          return {
            id: s.id,
            name: s.name,
            email: s.email,
            role: s.role,
            active: Boolean(s.is_active ?? s.active ?? true),
            isActive: Boolean(s.is_active ?? s.active ?? true),
            tenantId: s.tenant_id,
            createdAt: s.created_at ? new Date(s.created_at).toISOString() : new Date().toISOString()
          };
        }
        return null;
      } catch (err: any) {
        console.error('[StaffRepository] Error fetching staff by ID:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to get staff member from PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
    }

    const db = getCachedDb() || readDatabase();
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    const staff = (db.staff || []).find((s: any) => s.id === id && (canonicalTenantId === CANONICAL_SYSTEM_TENANT_ID || resolveCanonicalTenantId(s.tenantId) === canonicalTenantId));
    return staff ? { ...staff, isActive: Boolean(staff.active ?? true) } : null;
  }

  /**
   * Save or update staff member
   */
  static async saveStaff(staff: Partial<StaffEntity>, tenantId: string = 'default-tenant'): Promise<StaffEntity> {
    await assertStoreOnboardingCompleted(tenantId, 'saving staff profiles');
    const id = staff.id || generateStaffId();
    const name = staff.name || 'Staff Member';
    const email = (staff.email || '').toLowerCase().trim();
    const role = staff.role || 'Staff';
    const isActive = Boolean(staff.isActive ?? staff.active ?? true);
    const now = staff.createdAt || new Date().toISOString();

    const entity: StaffEntity = {
      id,
      name,
      email,
      role,
      active: isActive,
      isActive,
      tenantId,
      createdAt: now
    };

    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      const dbTenantId = resolveCanonicalTenantId(tenantId);
      try {
        await neonSql`
          INSERT INTO staff (id, name, email, role, active, is_active, tenant_id, created_at)
          VALUES (${id}, ${name}, ${email}, ${role}, ${isActive}, ${isActive}, ${dbTenantId}, CURRENT_TIMESTAMP)
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            email = EXCLUDED.email,
            role = EXCLUDED.role,
            active = EXCLUDED.active,
            is_active = EXCLUDED.is_active;
        `;
        return entity;
      } catch (err: any) {
        console.error('[StaffRepository] Error saving staff in Neon:', err.message);
        if (isProductionEnvironment()) {
          throw new Error('FAIL_CLOSED: Failed to persist staff in PostgreSQL: ' + err.message);
        }
      }
    } else if (isProductionEnvironment()) {
      throw new Error('FAIL_CLOSED: Authoritative PostgreSQL database connection required in production.');
    }

    const db = getCachedDb() || readDatabase();
    if (!Array.isArray(db.staff)) db.staff = [];
    const idx = db.staff.findIndex((s: any) => s.id === id);
    if (idx >= 0) {
      db.staff[idx] = entity;
    } else {
      db.staff.push(entity);
    }
    return entity;
  }
}
