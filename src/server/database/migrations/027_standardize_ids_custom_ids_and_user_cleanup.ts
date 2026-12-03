import { Migration } from '../migrations';

/**
 * Migration 027: Standardized Primary IDs, Editable Custom Business IDs, & Users Table Cleanup
 *
 * Strictly adheres to check-before-build and non-repetitive idempotent execution:
 * 1. Checks table/column existence via `information_schema` before creating or altering schemas.
 * 2. Adds `custom_id VARCHAR(100)` + partial unique indexes `(tenant_id, custom_id) WHERE custom_id IS NOT NULL`
 *    to `products`, `categories`, `coupons`, `referral_promoters`, and `promotion_events`.
 * 3. Creates normalized `promotion_events` table only if it does not already exist.
 * 4. Cleans up unstructured, malformed, duplicate, timestamp-cloned, and leaked synthetic test records
 *    from `users` (plus orphaned `password_history` and synthetic test `customers` rows) without removing
 *    legitimate merchant, staff, bootstrap, or real customer accounts.
 * 5. Safely advances serial sequences where applicable using tagged-template SQL.
 */

const VALID_EMAIL_PATTERN = '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$';

export const migration027StandardizeIdsCustomIdsAndUserCleanup: Migration = {
  version: '027',
  name: 'standardize_ids_custom_ids_and_user_cleanup',
  up: async (sql: any) => {
    console.log('[Migration 027] Applying custom_id schema, promotion_events table, and users table cleanup...');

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

    const columnExists = async (tableName: string, columnName: string): Promise<boolean> => {
      try {
        const rows = await sql`
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = ${tableName}
            AND column_name = ${columnName}
          LIMIT 1;
        `;
        return Array.isArray(rows) && rows.length > 0;
      } catch {
        return false;
      }
    };

    const indexExists = async (indexName: string): Promise<boolean> => {
      try {
        const rows = await sql`
          SELECT 1 FROM pg_indexes
          WHERE schemaname = 'public' AND indexname = ${indexName}
          LIMIT 1;
        `;
        return Array.isArray(rows) && rows.length > 0;
      } catch {
        return false;
      }
    };

    // 1. Ensure promotion_events table exists (only create if absent)
    if (!(await tableExists('promotion_events'))) {
      await sql`
        CREATE TABLE IF NOT EXISTS promotion_events (
          id VARCHAR(100) PRIMARY KEY,
          custom_id VARCHAR(100),
          tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant',
          title JSONB NOT NULL,
          subtitle JSONB,
          message JSONB,
          badge JSONB,
          banner_image TEXT,
          coupon_code VARCHAR(100),
          promoter_id VARCHAR(100),
          start_date TIMESTAMP,
          end_date TIMESTAMP,
          is_active BOOLEAN DEFAULT TRUE,
          target_page VARCHAR(50) DEFAULT 'all',
          bg_gradient VARCHAR(255),
          text_color VARCHAR(50),
          link_url TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `;
    } else {
      if (!(await columnExists('promotion_events', 'custom_id'))) {
        await sql`ALTER TABLE promotion_events ADD COLUMN IF NOT EXISTS custom_id VARCHAR(100);`;
      }
      if (!(await columnExists('promotion_events', 'tenant_id'))) {
        await sql`ALTER TABLE promotion_events ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      }
    }

    try {
      if (!(await indexExists('idx_promotion_events_tenant'))) {
        await sql`CREATE INDEX IF NOT EXISTS idx_promotion_events_tenant ON promotion_events(tenant_id);`;
      }
      if (!(await indexExists('uq_promotion_events_tenant_custom_id'))) {
        await sql`
          CREATE UNIQUE INDEX IF NOT EXISTS uq_promotion_events_tenant_custom_id
          ON promotion_events(tenant_id, custom_id)
          WHERE custom_id IS NOT NULL;
        `;
      }
    } catch (e: any) {
      console.warn('[Migration 027] promotion_events index check notice:', e.message);
    }

    // 2. Check & add tenant_id + custom_id + partial unique indexes explicitly using tagged-template SQL
    if (await tableExists('products')) {
      if (!(await columnExists('products', 'tenant_id'))) {
        await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      }
      if (!(await columnExists('products', 'custom_id'))) {
        await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS custom_id VARCHAR(100);`;
      }
      if (!(await indexExists('uq_products_tenant_custom_id'))) {
        try {
          await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_products_tenant_custom_id ON products(tenant_id, custom_id) WHERE custom_id IS NOT NULL;`;
        } catch (e: any) {
          console.warn('[Migration 027] products custom_id index notice:', e.message);
        }
      }
    }

    if (await tableExists('categories')) {
      if (!(await columnExists('categories', 'tenant_id'))) {
        await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      }
      if (!(await columnExists('categories', 'custom_id'))) {
        await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS custom_id VARCHAR(100);`;
      }
      if (!(await indexExists('uq_categories_tenant_custom_id'))) {
        try {
          await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_tenant_custom_id ON categories(tenant_id, custom_id) WHERE custom_id IS NOT NULL;`;
        } catch (e: any) {
          console.warn('[Migration 027] categories custom_id index notice:', e.message);
        }
      }
    }

    if (await tableExists('coupons')) {
      if (!(await columnExists('coupons', 'tenant_id'))) {
        await sql`ALTER TABLE coupons ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      }
      if (!(await columnExists('coupons', 'custom_id'))) {
        await sql`ALTER TABLE coupons ADD COLUMN IF NOT EXISTS custom_id VARCHAR(100);`;
      }
      if (!(await indexExists('uq_coupons_tenant_custom_id'))) {
        try {
          await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_coupons_tenant_custom_id ON coupons(tenant_id, custom_id) WHERE custom_id IS NOT NULL;`;
        } catch (e: any) {
          console.warn('[Migration 027] coupons custom_id index notice:', e.message);
        }
      }
    }

    if (await tableExists('referral_promoters')) {
      if (!(await columnExists('referral_promoters', 'tenant_id'))) {
        await sql`ALTER TABLE referral_promoters ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      }
      if (!(await columnExists('referral_promoters', 'custom_id'))) {
        await sql`ALTER TABLE referral_promoters ADD COLUMN IF NOT EXISTS custom_id VARCHAR(100);`;
      }
      if (!(await indexExists('uq_referral_promoters_tenant_custom_id'))) {
        try {
          await sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_referral_promoters_tenant_custom_id ON referral_promoters(tenant_id, custom_id) WHERE custom_id IS NOT NULL;`;
        } catch (e: any) {
          console.warn('[Migration 027] referral_promoters custom_id index notice:', e.message);
        }
      }
    }

    // 3. Clean up unnecessary/unstructured/synthetic sample data in `users` table
    if (await tableExists('users')) {
      try {
        // 3a. Remove synthetic regression test users, invalid/malformed email rows, and timestamp-suffixed duplicate clones
        await sql`
          DELETE FROM users
          WHERE email IS NULL
             OR TRIM(email) = ''
             OR TRIM(email) !~ ${VALID_EMAIL_PATTERN}
             OR role IS NULL
             OR TRIM(role) = ''
             OR name IS NULL
             OR TRIM(name) = ''
             OR LOWER(TRIM(email)) LIKE 'history-%@ceylonorganics.com'
             OR LOWER(TRIM(email)) LIKE 'lockout-%@ceylonorganics.com'
             OR LOWER(TRIM(email)) LIKE 'gate1-cust-%@ceylonorganics.com'
             OR LOWER(TRIM(email)) LIKE 'gate2-admin-%@ceylonorganics.com'
             OR LOWER(TRIM(email)) = 'deactivated-staff@ceylonorganics.com'
             OR LOWER(TRIM(email)) LIKE 'test-%@example.com'
             OR LOWER(TRIM(email)) LIKE 'sample-%@%'
             OR id ~ '^usr-(superadmin|merchant-admin|staff-manager|cust-anura)-[0-9]+$'
             OR tenant_id LIKE 'test-%'
             OR tenant_id IN ('tenant-concurrency-test', 'tenant-retry-test', 'tenant-stock-concur-test');
        `;

        // 3b. Deduplicate any remaining case-insensitive email collisions (keep canonical or earliest valid account)
        await sql`
          DELETE FROM users u
          USING (
            SELECT id,
                   ROW_NUMBER() OVER (
                     PARTITION BY LOWER(TRIM(email))
                     ORDER BY
                       CASE WHEN id IN ('usr-superadmin', 'usr-merchant-admin', 'usr-staff-manager', 'usr-cust-anura') THEN 0 ELSE 1 END,
                       created_at ASC NULLS LAST,
                       id ASC
                   ) AS rn
            FROM users
          ) dup
          WHERE u.id = dup.id AND dup.rn > 1;
        `;

        // 3c. Clean up synthetic test records from customers & orphaned password_history rows
        if (await tableExists('password_history')) {
          await sql`
            DELETE FROM password_history ph
            WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id = ph.user_id);
          `;
        }

        if (await tableExists('customers')) {
          await sql`
            DELETE FROM customers
            WHERE email IS NULL
               OR TRIM(email) = ''
               OR TRIM(email) !~ ${VALID_EMAIL_PATTERN}
               OR LOWER(TRIM(email)) LIKE 'gate1-cust-%@ceylonorganics.com'
               OR LOWER(TRIM(email)) LIKE 'test-%@example.com'
               OR id ~ '^usr-cust-anura-[0-9]+$'
               OR tenant_id LIKE 'test-%'
               OR tenant_id IN ('tenant-concurrency-test', 'tenant-retry-test', 'tenant-stock-concur-test');
          `;
        }
      } catch (e: any) {
        console.warn('[Migration 027] users table cleanup notice:', e.message);
      }
    }

    // 4. Safely re-align serial sequences on tables that use SERIAL primary keys using tagged-template SQL
    const syncSerial = async (fn: () => Promise<any>) => {
      try {
        await fn();
      } catch {
        // Safe skip when sequence or table does not have serial id
      }
    };

    if (await tableExists('schema_migrations')) {
      await syncSerial(() => sql`SELECT setval(pg_get_serial_sequence('schema_migrations', 'id'), COALESCE((SELECT MAX(id) FROM schema_migrations), 1), true);`);
    }
    if (await tableExists('payments')) {
      await syncSerial(() => sql`SELECT setval(pg_get_serial_sequence('payments', 'id'), COALESCE((SELECT MAX(id) FROM payments), 1), true);`);
    }
    if (await tableExists('payment_audit_logs')) {
      await syncSerial(() => sql`SELECT setval(pg_get_serial_sequence('payment_audit_logs', 'id'), COALESCE((SELECT MAX(id) FROM payment_audit_logs), 1), true);`);
    }
    if (await tableExists('webhook_events')) {
      await syncSerial(() => sql`SELECT setval(pg_get_serial_sequence('webhook_events', 'id'), COALESCE((SELECT MAX(id) FROM webhook_events), 1), true);`);
    }
    if (await tableExists('inventory_reservations')) {
      await syncSerial(() => sql`SELECT setval(pg_get_serial_sequence('inventory_reservations', 'id'), COALESCE((SELECT MAX(id) FROM inventory_reservations), 1), true);`);
    }
    if (await tableExists('shipments')) {
      await syncSerial(() => sql`SELECT setval(pg_get_serial_sequence('shipments', 'id'), COALESCE((SELECT MAX(id) FROM shipments), 1), true);`);
    }
    if (await tableExists('tenant_provider_configs')) {
      await syncSerial(() => sql`SELECT setval(pg_get_serial_sequence('tenant_provider_configs', 'id'), COALESCE((SELECT MAX(id) FROM tenant_provider_configs), 1), true);`);
    }

    console.log('[Migration 027] Completed ID standardization schema, custom_id uniqueness, and users cleanup.');
  }
};
