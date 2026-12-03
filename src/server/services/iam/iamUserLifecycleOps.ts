import { getNeonSql, isUseNeon } from '../../kernel';
import { memoryUsers, failedLoginAttempts } from './iamMemoryStore';
import { isProductionEnvironment } from '../../core/environment';
import { clearDistributedRateLimit } from '../../security/rateLimiter';

/**
 * List all registered IAM users, with optional filtering.
 */
export async function listUsers(filter?: { role?: string; tenantId?: string; excludeSuperAdmin?: boolean }) {
  const sql = getNeonSql();

  if (sql && isUseNeon()) {
    try {
      const rows = await sql`
        SELECT id, tenant_id, email, name, role, is_active, must_change_password, 
               password_changed_at, password_expires_at, created_at, locked_until, failed_login_attempts
        FROM users
        ORDER BY created_at ASC;
      `;

      let list = rows.map((r: any) => ({
        id: r.id,
        tenantId: r.tenant_id,
        email: r.email,
        name: r.name,
        role: r.role,
        isActive: r.is_active,
        mustChangePassword: r.must_change_password,
        passwordChangedAt: r.password_changed_at,
        passwordExpiresAt: r.password_expires_at,
        createdAt: r.created_at,
        isLocked: Boolean(r.locked_until && new Date(r.locked_until).getTime() > Date.now())
      }));

      if (filter?.role) {
        list = list.filter((u: any) => u.role.toLowerCase() === filter.role!.toLowerCase());
      }
      if (filter?.tenantId) {
        list = list.filter((u: any) => u.tenantId === filter.tenantId);
      }
      if (filter?.excludeSuperAdmin) {
        list = list.filter((u: any) => u.role !== 'SuperAdmin');
      }

      return list;
    } catch (err: any) {
      throw new Error('FAIL_CLOSED: Authoritative database error listing users: ' + err.message);
    }
  } else if (isProductionEnvironment() || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative database connection required to list users.');
  }

  let list = Array.from(memoryUsers.values()).map(u => ({
    id: u.id,
    tenantId: u.tenant_id,
    email: u.email,
    name: u.name,
    role: u.role,
    isActive: u.is_active,
    mustChangePassword: u.must_change_password,
    passwordChangedAt: u.password_changed_at,
    passwordExpiresAt: u.password_expires_at,
    createdAt: new Date().toISOString(),
    isLocked: false
  }));

  if (filter?.role) {
    list = list.filter(u => u.role.toLowerCase() === filter.role!.toLowerCase());
  }
  if (filter?.tenantId) {
    list = list.filter(u => u.tenantId === filter.tenantId);
  }
  if (filter?.excludeSuperAdmin) {
    list = list.filter(u => u.role !== 'SuperAdmin');
  }

  return list;
}

/**
 * Update an existing user profile (name, email, role, active status, tenantId).
 */
export async function updateUser(
  id: string,
  updates: { name?: string; email?: string; role?: string; isActive?: boolean; tenantId?: string; mustChangePassword?: boolean }
): Promise<{ success: boolean; error?: string; user?: any }> {
  const sql = getNeonSql();
  const isProd = isProductionEnvironment();

  if (sql && isUseNeon()) {
    try {
      const rows = await sql`SELECT * FROM users WHERE id = ${id} LIMIT 1;`;
      if (!rows || rows.length === 0) {
        return { success: false, error: 'User account not found.' };
      }
      const existing = rows[0];

      const newName = updates.name !== undefined ? updates.name : existing.name;
      const newEmail = updates.email !== undefined ? updates.email.toLowerCase().trim() : existing.email;
      const newRole = updates.role !== undefined ? updates.role : existing.role;
      const newActive = updates.isActive !== undefined ? updates.isActive : existing.is_active;
      const newTenant = updates.tenantId !== undefined ? updates.tenantId : existing.tenant_id;
      const newMustChange = updates.mustChangePassword !== undefined ? Boolean(updates.mustChangePassword) : Boolean(existing.must_change_password);

      await sql`
        UPDATE users
        SET name = ${newName},
            email = ${newEmail},
            role = ${newRole},
            is_active = ${newActive},
            tenant_id = ${newTenant},
            must_change_password = ${newMustChange},
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ${id};
      `;

      return {
        success: true,
        user: {
          id,
          name: newName,
          email: newEmail,
          role: newRole,
          isActive: newActive,
          tenantId: newTenant,
          mustChangePassword: newMustChange
        }
      };
    } catch (err: any) {
      throw new Error('FAIL_CLOSED: Authoritative database error updating user: ' + err.message);
    }
  } else if (isProd || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative database connection required to update users.');
  }

  // Memory fallback
  for (const [, memUser] of memoryUsers.entries()) {
    if (memUser.id === id) {
      if (updates.name !== undefined) memUser.name = updates.name;
      if (updates.email !== undefined) memUser.email = updates.email.toLowerCase().trim();
      if (updates.role !== undefined) memUser.role = updates.role as any;
      if (updates.isActive !== undefined) memUser.is_active = updates.isActive;
      if (updates.tenantId !== undefined) memUser.tenant_id = updates.tenantId;
      if (updates.mustChangePassword !== undefined) memUser.must_change_password = Boolean(updates.mustChangePassword);

      return {
        success: true,
        user: {
          id,
          name: memUser.name,
          email: memUser.email,
          role: memUser.role,
          isActive: memUser.is_active,
          tenantId: memUser.tenant_id,
          mustChangePassword: memUser.must_change_password
        }
      };
    }
  }

  return { success: false, error: 'User account not found.' };
}

/**
 * Delete user account with safety guards preventing SuperAdmin deletion.
 */
export async function deleteUser(id: string): Promise<{ success: boolean; error?: string }> {
  const sql = getNeonSql();

  if (sql && isUseNeon()) {
    try {
      const rows = await sql`SELECT id, role FROM users WHERE id = ${id} LIMIT 1;`;
      if (!rows || rows.length === 0) {
        return { success: false, error: 'User not found.' };
      }
      if (rows[0].role === 'SuperAdmin') {
        return { success: false, error: 'SuperAdmin account cannot be deleted.' };
      }

      await sql`DELETE FROM users WHERE id = ${id};`;
      return { success: true };
    } catch (err: any) {
      throw new Error('FAIL_CLOSED: Authoritative database error deleting user: ' + err.message);
    }
  } else if (isProductionEnvironment() || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative database connection required to delete users.');
  }

  for (const [key, memUser] of memoryUsers.entries()) {
    if (memUser.id === id) {
      if (memUser.role === 'SuperAdmin') {
        return { success: false, error: 'SuperAdmin account cannot be deleted.' };
      }
      memoryUsers.delete(key);
      return { success: true };
    }
  }

  return { success: false, error: 'User not found.' };
}

/**
 * Unlock a locked user account (SuperAdmin only operation).
 * Clears locked_until timestamp and resets failed login attempts to 0.
 */
export async function unlockUser(id: string, unlockedBy: string): Promise<{ success: boolean; user?: any; error?: string }> {
  const sql = getNeonSql();

  if (sql && isUseNeon()) {
    try {
      const rows = await sql`
        SELECT id, email, name, role, tenant_id, is_active, locked_until, failed_login_attempts
        FROM users
        WHERE id = ${id}
        LIMIT 1;
      `;
      if (!rows || rows.length === 0) {
        return { success: false, error: 'User not found.' };
      }

      await sql`
        UPDATE users
        SET locked_until = NULL,
            failed_login_attempts = 0
        WHERE id = ${id};
      `;

      const userEmail = rows[0].email;
      if (userEmail) {
        const normEmail = userEmail.toLowerCase().trim();
        failedLoginAttempts.delete(normEmail);
        await clearDistributedRateLimit(`rl:login-email:${normEmail}`).catch(() => {});
      }

      return {
        success: true,
        user: {
          id: rows[0].id,
          email: rows[0].email,
          name: rows[0].name,
          role: rows[0].role,
          tenantId: rows[0].tenant_id,
          isActive: rows[0].is_active,
          isLocked: false,
          lockedUntil: null
        }
      };
    } catch (err: any) {
      throw new Error('FAIL_CLOSED: Authoritative database error unlocking user: ' + err.message);
    }
  } else if (isProductionEnvironment() || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative database connection required to unlock users.');
  }

  for (const memUser of memoryUsers.values()) {
    if (memUser.id === id) {
      memUser.locked_until = null;
      memUser.failed_login_attempts = 0;
      const normEmail = memUser.email.toLowerCase().trim();
      failedLoginAttempts.delete(normEmail);
      await clearDistributedRateLimit(`rl:login-email:${normEmail}`).catch(() => {});
      return {
        success: true,
        user: {
          id: memUser.id,
          email: memUser.email,
          name: memUser.name,
          role: memUser.role,
          tenantId: memUser.tenant_id,
          isActive: memUser.is_active,
          isLocked: false,
          lockedUntil: null
        }
      };
    }
  }

  return { success: false, error: 'User not found.' };
}
