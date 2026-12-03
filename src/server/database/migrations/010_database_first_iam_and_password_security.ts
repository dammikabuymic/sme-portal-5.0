import { Migration } from '../migrations';
import { IAMService } from '../../services/iamService';

/**
 * Migration 010: Database-First IAM & Password Security
 * 
 * Establishes authoritative PostgreSQL IAM user registry, credential hashes,
 * password lifecycle tracking, password history, failed login tracking,
 * lockout timestamps, and configurable password policy.
 */
export const migration010DatabaseFirstIAM: Migration = {
  version: '010',
  name: 'database_first_iam_and_password_security',
  up: async (sql: any) => {
    console.log('[Migration 010] Creating authoritative IAM users, password history, and policy tables...');

    // 1. Authoritative IAM users table
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(100) PRIMARY KEY,
        tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant',
        email VARCHAR(255) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        must_change_password BOOLEAN DEFAULT FALSE,
        password_changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        password_expires_at TIMESTAMP,
        failed_login_attempts INTEGER DEFAULT 0,
        locked_until TIMESTAMP,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // Ensure columns exist if table was previously created
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER DEFAULT 0;`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP;`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_expires_at TIMESTAMP;`;

    // Safe migration of legacy roles: migrate 'Admin' -> 'MerchantAdmin' without touching passwords or accounts
    await sql`
      UPDATE users 
      SET role = 'MerchantAdmin' 
      WHERE role = 'Admin';
    `;

    // 2. Indexes for high-performance authentication lookups
    await sql`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_users_tenant_role ON users(tenant_id, role);`;

    // 3. Password history table (prevent reuse of last 5 passwords)
    await sql`
      CREATE TABLE IF NOT EXISTS password_history (
        id VARCHAR(100) PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_password_history_user ON password_history(user_id, created_at DESC);`;

    // 4. Ensure password expiry policy exists in system_configuration
    const configExists = await sql`
      SELECT config_value FROM system_configuration WHERE config_key = 'PASSWORD_EXPIRY_DAYS';
    `;
    if (!configExists || configExists.length === 0) {
      await sql`
        INSERT INTO system_configuration (config_key, config_value, last_updated)
        VALUES ('PASSWORD_EXPIRY_DAYS', '90', CURRENT_TIMESTAMP)
        ON CONFLICT (config_key) DO NOTHING;
      `;
    }

    // 5. Seed authoritative database users if users table is empty
    // All bootstrap users have must_change_password = true (requiring first-login password change)
    const existingUsers = await sql`SELECT COUNT(*)::int as count FROM users;`;
    if (!existingUsers || existingUsers[0].count === 0) {
      console.log('[Migration 010] Seeding initial database-backed IAM users with mandatory first-login password change...');

      // Secure bootstrap credential generation (no hardcoded passwords embedded in migrations)
      const generateBootstrapSecret = async () => {
        const { generateRawUuid } = await import('../../../utils/idGenerator');
        return `Boot#${generateRawUuid().replace(/-/g, '').slice(0, 14)}!`;
      };

      const superadminEmail = (process.env.SUPERADMIN_EMAIL || process.env.SUPER_ADMIN_EMAIL || 'superadmin@ceylonorganics.com').trim().toLowerCase();
      const adminEmail = (process.env.MERCHANT_ADMIN_EMAIL || process.env.ADMIN_EMAIL || 'admin@ceylonorganics.com').trim().toLowerCase();
      const staffEmail = (process.env.STAFF_EMAIL || 'staff@ceylonorganics.com').trim().toLowerCase();
      const customerEmail = (process.env.CUSTOMER_EMAIL || process.env.TEST_CUSTOMER_EMAIL || process.env.FIRST_CUSTOMER_EMAIL || 'anura@example.com').trim().toLowerCase();

      const superadminPassword = process.env.SUPERADMIN_INITIAL_PASSWORD || process.env.SUPERADMIN_PASSWORD || process.env.SUPER_ADMIN_PASSWORD || (process.env.NODE_ENV === 'test' ? 'test-superadmin-pass-2026' : await generateBootstrapSecret());
      const adminPassword = process.env.MERCHANT_ADMIN_INITIAL_PASSWORD || process.env.MERCHANT_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'test' ? 'test-admin-pass-2026' : await generateBootstrapSecret());
      const staffPassword = process.env.STAFF_INITIAL_PASSWORD || process.env.STAFF_PASSWORD || (process.env.NODE_ENV === 'test' ? 'test-staff-pass-2026' : await generateBootstrapSecret());
      const customerPassword = process.env.CUSTOMER_INITIAL_PASSWORD || process.env.CUSTOMER_PASSWORD || process.env.TEST_CUSTOMER_PASSWORD || process.env.FIRST_CUSTOMER_PASSWORD || (process.env.NODE_ENV === 'test' ? 'test-customer-pass-2026' : await generateBootstrapSecret());

      const superadminHash = await IAMService.hashPassword(superadminPassword);
      const adminHash = await IAMService.hashPassword(adminPassword);
      const staffHash = await IAMService.hashPassword(staffPassword);
      const customerHash = await IAMService.hashPassword(customerPassword);

      const initialUsers = [
        {
          id: 'USR-00000000-0000-4000-8000-000000000001',
          tenant_id: 'system',
          email: superadminEmail,
          name: 'Super Administrator',
          role: 'SuperAdmin',
          password_hash: superadminHash,
          must_change_password: true
        },
        {
          id: 'USR-00000000-0000-4000-8000-000000000002',
          tenant_id: 'default-tenant',
          email: adminEmail,
          name: 'Ceylon Organics Admin',
          role: 'MerchantAdmin',
          password_hash: adminHash,
          must_change_password: true
        },
        {
          id: 'USR-00000000-0000-4000-8000-000000000003',
          tenant_id: 'default-tenant',
          email: staffEmail,
          name: 'Store Manager',
          role: 'Staff',
          password_hash: staffHash,
          must_change_password: true
        },
        {
          id: 'USR-00000000-0000-4000-8000-000000000004',
          tenant_id: 'default-tenant',
          email: customerEmail,
          name: 'Anura Wijesinghe',
          role: 'Customer',
          password_hash: customerHash,
          must_change_password: true
        }
      ];

      for (const u of initialUsers) {
        await sql`
          INSERT INTO users (id, tenant_id, email, name, role, password_hash, must_change_password, password_changed_at, is_active)
          VALUES (${u.id}, ${u.tenant_id}, ${u.email}, ${u.name}, ${u.role}, ${u.password_hash}, ${u.must_change_password}, CURRENT_TIMESTAMP, TRUE)
          ON CONFLICT (email) DO NOTHING;
        `;
      }
    }

    console.log('[Migration 010] Database-first IAM and password security migration applied successfully.');
  }
};
