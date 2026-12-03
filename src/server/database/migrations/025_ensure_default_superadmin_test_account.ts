import { Migration } from '../migrations';
import { IAMService } from '../../services/iamService';
import { isProductionEnvironment } from '../../core/environment';
import { CANONICAL_SYSTEM_TENANT_ID, generateUserId } from '../../../utils/idGenerator';

/**
 * Migration 025: Ensure Default SuperAdmin Account Only If Missing (Non-Production)
 *
 * Checks `users` table existence and avoids overwriting an already-built
 * `superadmin@ceylonorganics.com` account. Uses standardized logical ID on collision.
 */
export const migration025EnsureDefaultSuperadminTestAccount: Migration = {
  version: '025',
  name: 'ensure_default_superadmin_test_account',
  up: async (sql: any) => {
    const isProd = isProductionEnvironment();
    const isTest = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
    if (isProd || isTest) {
      return;
    }

    const tableRows = await sql`
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'users'
      LIMIT 1;
    `;
    if (!Array.isArray(tableRows) || tableRows.length === 0) {
      return;
    }

    const envSuperEmail = (process.env.SUPERADMIN_EMAIL || process.env.SUPER_ADMIN_EMAIL)?.trim().toLowerCase();
    const envSuperPass = process.env.SUPERADMIN_PASSWORD || process.env.SUPER_ADMIN_PASSWORD || process.env.SUPERADMIN_INITIAL_PASSWORD;
    const defaultEmail = envSuperEmail || 'superadmin@ceylonorganics.com';

    const existingUsersRows = await sql`SELECT id, email, role FROM users;`;
    const existingUsers: Array<{ id: string; email: string; role?: string }> = Array.isArray(existingUsersRows) ? existingUsersRows : [];
    const existingSuperAdmin = existingUsers.find(
      (u) => String(u.role || '').trim().toLowerCase() === 'superadmin' ||
             String(u.email || '').trim().toLowerCase() === defaultEmail
    );

    if (existingSuperAdmin) {
      // SuperAdmin already provisioned (e.g. via env override or migration 024); never inject a second default SuperAdmin
      return;
    }

    const hash = await IAMService.hashPassword(envSuperPass || 'SuperAdmin@2026!');
    const canonicalSuperId = 'USR-SYS-0001';
    const idTaken = existingUsers.some((u) => u.id === canonicalSuperId);
    const safeId = idTaken ? generateUserId('SYS') : canonicalSuperId;

    await sql`
      INSERT INTO users (id, tenant_id, email, name, role, password_hash, must_change_password, password_changed_at, is_active)
      VALUES (${safeId}, ${CANONICAL_SYSTEM_TENANT_ID}, ${defaultEmail}, 'Super Administrator', 'SuperAdmin', ${hash}, TRUE, CURRENT_TIMESTAMP, TRUE)
      ON CONFLICT (email) DO NOTHING;
    `;
  }
};
