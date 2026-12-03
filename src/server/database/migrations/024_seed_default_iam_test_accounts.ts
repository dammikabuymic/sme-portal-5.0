import { Migration } from '../migrations';
import { IAMService } from '../../services/iamService';
import { isProductionEnvironment } from '../../core/environment';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  CANONICAL_SYSTEM_TENANT_ID,
  generateCustomerId,
  generateUserId
} from '../../../utils/idGenerator';

/**
 * Migration 024: Seed Default IAM Accounts Only If Missing
 *
 * Checks `users` and `customers` table/row existence before inserting default
 * bootstrap accounts. Never overwrites existing user passwords or accounts, and
 * uses standardized logical primary keys on ID collision instead of Date.now().
 */
export const migration024SeedDefaultIamTestAccounts: Migration = {
  version: '024',
  name: 'seed_default_iam_test_accounts',
  up: async (sql: any) => {
    const tableExists = async (tableName: string): Promise<boolean> => {
      try {
        const rows = await sql`
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = ${tableName}
          LIMIT 1;
        `;
        return Array.isArray(rows) && rows.length > 0;
      } catch {
        return false;
      }
    };

    if (!(await tableExists('users'))) return;

    const isProd = isProductionEnvironment();
    const isTest = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';

    const envSuperEmail = (process.env.SUPERADMIN_EMAIL || process.env.SUPER_ADMIN_EMAIL)?.trim().toLowerCase();
    const envSuperPass = process.env.SUPERADMIN_PASSWORD || process.env.SUPER_ADMIN_PASSWORD || process.env.SUPERADMIN_INITIAL_PASSWORD;

    const envAdminEmail = (process.env.MERCHANT_ADMIN_EMAIL || process.env.ADMIN_EMAIL)?.trim().toLowerCase();
    const envAdminPass = process.env.MERCHANT_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || process.env.MERCHANT_ADMIN_INITIAL_PASSWORD;

    const envStaffEmail = (process.env.STAFF_EMAIL || process.env.MERCHANT_STAFF_EMAIL)?.trim().toLowerCase();
    const envStaffPass = process.env.STAFF_PASSWORD || process.env.MERCHANT_STAFF_PASSWORD || process.env.STAFF_INITIAL_PASSWORD;

    const envCustomerEmail = (process.env.CUSTOMER_EMAIL || process.env.TEST_CUSTOMER_EMAIL || process.env.FIRST_CUSTOMER_EMAIL)?.trim().toLowerCase();
    const envCustomerPass = process.env.CUSTOMER_PASSWORD || process.env.TEST_CUSTOMER_PASSWORD || process.env.FIRST_CUSTOMER_PASSWORD || process.env.CUSTOMER_INITIAL_PASSWORD;

    const existingUsersRows = await sql`SELECT id, email FROM users;`;
    const existingUsers: Array<{ id: string; email: string }> = Array.isArray(existingUsersRows) ? existingUsersRows : [];

    const insertUserIfMissing = async (acc: {
      preferredId: string;
      tenant_id: string;
      email: string;
      name: string;
      role: string;
      password: string;
      mustChange: boolean;
    }) => {
      const targetEmail = acc.email.trim().toLowerCase();
      const existingByEmail = existingUsers.find(
        (u) => String(u.email || '').trim().toLowerCase() === targetEmail
      );
      if (existingByEmail) return;

      const hash = await IAMService.hashPassword(acc.password);
      const idTaken = existingUsers.some((u) => u.id === acc.preferredId);
      const safeId = idTaken ? generateUserId(acc.role) : acc.preferredId;

      await sql`
        INSERT INTO users (id, tenant_id, email, name, role, password_hash, must_change_password, password_changed_at, is_active)
        VALUES (${safeId}, ${acc.tenant_id}, ${targetEmail}, ${acc.name}, ${acc.role}, ${hash}, ${acc.mustChange}, CURRENT_TIMESTAMP, TRUE)
        ON CONFLICT (email) DO NOTHING;
      `;
      existingUsers.push({ id: safeId, email: targetEmail });
    };

    if (isProd) {
      if (envSuperEmail && envSuperPass) {
        await insertUserIfMissing({
          preferredId: 'USR-SYS-0001',
          tenant_id: CANONICAL_SYSTEM_TENANT_ID,
          email: envSuperEmail,
          name: 'Platform Super Admin',
          role: 'SuperAdmin',
          password: envSuperPass,
          mustChange: true
        });
      }
      if (envAdminEmail && envAdminPass) {
        await insertUserIfMissing({
          preferredId: 'USR-ADM-0002',
          tenant_id: CANONICAL_DEFAULT_TENANT_ID,
          email: envAdminEmail,
          name: 'Ceylon Organics Admin',
          role: 'MerchantAdmin',
          password: envAdminPass,
          mustChange: true
        });
      }
      if (envStaffEmail && envStaffPass) {
        await insertUserIfMissing({
          preferredId: 'USR-STF-0003',
          tenant_id: CANONICAL_DEFAULT_TENANT_ID,
          email: envStaffEmail,
          name: 'Store Staff Member',
          role: 'Staff',
          password: envStaffPass,
          mustChange: true
        });
      }
      if (envCustomerEmail && envCustomerPass) {
        await insertUserIfMissing({
          preferredId: 'USR-CST-0004',
          tenant_id: CANONICAL_DEFAULT_TENANT_ID,
          email: envCustomerEmail,
          name: 'Anura Wijesinghe',
          role: 'Customer',
          password: envCustomerPass,
          mustChange: true
        });
      }
      await IAMService.syncEnvCredentialOverrides(sql, undefined, { forceCheckDb: true });
      return;
    }

    await insertUserIfMissing({
      preferredId: 'USR-ADM-0002',
      tenant_id: CANONICAL_DEFAULT_TENANT_ID,
      email: envAdminEmail || 'admin@ceylonorganics.com',
      name: 'Ceylon Organics Admin',
      role: 'MerchantAdmin',
      password: envAdminPass || (isTest ? 'test-admin-pass-2026' : 'Admin@2026!'),
      mustChange: true
    });

    const superPass = envSuperPass || (isTest ? 'test-superadmin-pass-2026' : 'SuperAdmin@2026!');
    const staffPass = envStaffPass || (isTest ? 'test-staff-pass-2026' : 'Staff@2026!');
    const customerPass = envCustomerPass || (isTest ? 'test-customer-pass-2026' : 'Customer@2026!');

    await insertUserIfMissing({
      preferredId: 'USR-SYS-0001',
      tenant_id: CANONICAL_SYSTEM_TENANT_ID,
      email: envSuperEmail || 'superadmin@ceylonorganics.com',
      name: 'Super Administrator',
      role: 'SuperAdmin',
      password: superPass,
      mustChange: true
    });

    await insertUserIfMissing({
      preferredId: 'USR-STF-0003',
      tenant_id: CANONICAL_DEFAULT_TENANT_ID,
      email: envStaffEmail || 'staff@ceylonorganics.com',
      name: 'Store Manager',
      role: 'Staff',
      password: staffPass,
      mustChange: true
    });

    const customerEmail = envCustomerEmail || 'anura@example.com';
    await insertUserIfMissing({
      preferredId: 'USR-CST-0004',
      tenant_id: CANONICAL_DEFAULT_TENANT_ID,
      email: customerEmail,
      name: 'Anura Wijesinghe',
      role: 'Customer',
      password: customerPass,
      mustChange: true
    });

    if (await tableExists('customers')) {
      const existingCustomersRows = await sql`SELECT id, email FROM customers;`;
      const existingCustomers: Array<{ id: string; email: string }> = Array.isArray(existingCustomersRows) ? existingCustomersRows : [];
      const custExists = existingCustomers.some(
        (c) => String(c.email || '').trim().toLowerCase() === customerEmail
      );
      if (!custExists) {
        const canonicalCustId = 'CST-CMB-0004';
        const custIdTaken = existingCustomers.some((c) => c.id === canonicalCustId);
        const safeCustId = custIdTaken ? generateCustomerId('CMB') : canonicalCustId;
        await sql`
          INSERT INTO customers (id, tenant_id, name, first_name, surname, email, phone, address, wishlist, created_at)
          VALUES (${safeCustId}, ${CANONICAL_DEFAULT_TENANT_ID}, 'Anura Wijesinghe', 'Anura', 'Wijesinghe', ${customerEmail}, '0771234567', 'Colombo, Sri Lanka', '[]'::jsonb, CURRENT_TIMESTAMP)
          ON CONFLICT (id) DO NOTHING;
        `;
      }
    }

    await IAMService.syncEnvCredentialOverrides(sql, undefined, { forceCheckDb: true });
  }
};
