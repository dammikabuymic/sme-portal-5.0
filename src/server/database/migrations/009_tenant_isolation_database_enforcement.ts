import { Migration } from '../migrations';

export const migration009TenantIsolation: Migration = {
  version: '009',
  name: 'tenant_isolation_and_indexing_enforcement',
  up: async (sql: any) => {
    console.log('[Migration 009] Enforcing tenant_id columns and indexes across all database tables...');

    // 1. Ensure tenant_id exists with default on core operational tables
    const checkTable = async (t: string) => {
      try {
        const res = await sql`
          SELECT 1 FROM information_schema.tables 
          WHERE table_schema = 'public' AND table_name = ${t};
        `;
        return res && res.length > 0;
      } catch {
        return false;
      }
    };

    if (await checkTable('products')) {
      await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant ON products(tenant_id);`;
    }
    if (await checkTable('categories')) {
      await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`CREATE INDEX IF NOT EXISTS idx_categories_tenant ON categories(tenant_id);`;
    }
    if (await checkTable('orders')) {
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`CREATE INDEX IF NOT EXISTS idx_orders_tenant ON orders(tenant_id);`;
    }
    if (await checkTable('customers')) {
      await sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`CREATE INDEX IF NOT EXISTS idx_customers_tenant ON customers(tenant_id);`;
    }
    if (await checkTable('staff')) {
      await sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`CREATE INDEX IF NOT EXISTS idx_staff_tenant ON staff(tenant_id);`;
    }
    if (await checkTable('couriers')) {
      await sql`ALTER TABLE couriers ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`CREATE INDEX IF NOT EXISTS idx_couriers_tenant ON couriers(tenant_id);`;
    }
    if (await checkTable('pickup_locations')) {
      await sql`ALTER TABLE pickup_locations ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
    }
    if (await checkTable('coupons')) {
      await sql`ALTER TABLE coupons ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`CREATE INDEX IF NOT EXISTS idx_coupons_tenant ON coupons(tenant_id);`;
    }
    if (await checkTable('audit_logs')) {
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant ON audit_logs(tenant_id);`;
    }
    if (await checkTable('inventory_reservations')) {
      await sql`ALTER TABLE inventory_reservations ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`CREATE INDEX IF NOT EXISTS idx_reservations_tenant ON inventory_reservations(tenant_id);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_reservations_product ON inventory_reservations(product_id, status, expires_at);`;
    }

    console.log('[Migration 009] Tenant isolation constraints and indexes verified.');
  }
};

