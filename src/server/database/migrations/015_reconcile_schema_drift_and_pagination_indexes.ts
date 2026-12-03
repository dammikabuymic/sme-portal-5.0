import { Migration } from '../migrations';

export const migration015ReconcileSchemaDrift: Migration = {
  version: '015',
  name: 'reconcile_schema_drift_and_pagination_indexes',
  up: async (sql: any) => {
    console.log('[Migration 015] Reconciling schema drift and adding high-performance pagination indexes...');

    // Helper to check if a table exists
    const checkTable = async (tableName: string): Promise<boolean> => {
      const rows = await sql`
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = ${tableName}
        LIMIT 1;
      `;
      return rows && rows.length > 0;
    };

    // 1. Reconcile audit_logs table schema drift safely and idempotently
    if (await checkTable('audit_logs')) {
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_id VARCHAR(100);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS entity_type VARCHAR(100);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS entity_id VARCHAR(100);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_email VARCHAR(255);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_role VARCHAR(50);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS ip_address VARCHAR(50);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;

      // Backfill missing fields from legacy columns if present
      await sql`
        UPDATE audit_logs 
        SET user_email = username 
        WHERE user_email IS NULL AND username IS NOT NULL;
      `;
      await sql`
        UPDATE audit_logs 
        SET timestamp = created_at 
        WHERE timestamp IS NULL AND created_at IS NOT NULL;
      `;

      // Pagination & lookup indexes
      await sql`CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created_at ON audit_logs(tenant_id, created_at DESC, id DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(tenant_id, action);`;
    }

    // 2. Reconcile staff table schema drift
    if (await checkTable('staff')) {
      await sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;`;
      await sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`
        UPDATE staff 
        SET is_active = active 
        WHERE is_active IS NULL AND active IS NOT NULL;
      `;
      await sql`CREATE INDEX IF NOT EXISTS idx_staff_tenant_created_at ON staff(tenant_id, created_at DESC, id DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_staff_tenant_role ON staff(tenant_id, role);`;
    }

    // 3. Reconcile payments table schema drift
    if (await checkTable('payments')) {
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_id VARCHAR(128);`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS notes TEXT;`;
      await sql`CREATE INDEX IF NOT EXISTS idx_payments_tenant_created_at ON payments(tenant_id, created_at DESC, id DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_payments_tenant_status ON payments(tenant_id, normalized_status);`;
    }

    // 4. Products & Orders & Customers Cursor Pagination Indexes
    if (await checkTable('products')) {
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant_id_cursor ON products(tenant_id, id ASC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant_stock ON products(tenant_id, stock);`;
    }

    if (await checkTable('orders')) {
      await sql`CREATE INDEX IF NOT EXISTS idx_orders_tenant_created_at_id ON orders(tenant_id, created_at DESC, id DESC);`;
    }

    if (await checkTable('customers')) {
      await sql`CREATE INDEX IF NOT EXISTS idx_customers_tenant_created_at_id ON customers(tenant_id, created_at DESC, id DESC);`;
    }

    console.log('[Migration 015] Schema drift reconciled and pagination indexes established.');
  }
};
