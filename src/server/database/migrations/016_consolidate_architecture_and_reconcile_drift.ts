import { Migration } from '../migrations';

export const migration016ConsolidateArchitecture: Migration = {
  version: '016',
  name: 'consolidate_architecture_and_reconcile_drift',
  up: async (sql: any) => {
    console.log('[Migration 016] Consolidating architecture, reconciling schema drift, and applying performance indexes...');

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
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS id VARCHAR(100);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_id VARCHAR(100);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS username VARCHAR(255);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_email VARCHAR(255);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_role VARCHAR(50);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS entity_type VARCHAR(100);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS entity_id VARCHAR(100);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS ip_address VARCHAR(50);`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`;
      await sql`ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`;

      // Safely relax NOT NULL constraints that might exist from static schema definitions
      try {
        await sql`ALTER TABLE audit_logs ALTER COLUMN user_email DROP NOT NULL;`;
      } catch {}
      try {
        await sql`ALTER TABLE audit_logs ALTER COLUMN user_role DROP NOT NULL;`;
      } catch {}
      try {
        await sql`ALTER TABLE audit_logs ALTER COLUMN details DROP NOT NULL;`;
      } catch {}

      // Cross-populate legacy fields bidirectionally
      await sql`
        UPDATE audit_logs 
        SET username = COALESCE(user_email, 'System') 
        WHERE username IS NULL;
      `;
      await sql`
        UPDATE audit_logs 
        SET user_email = username 
        WHERE user_email IS NULL AND username IS NOT NULL;
      `;
      await sql`
        UPDATE audit_logs 
        SET created_at = COALESCE(timestamp, CURRENT_TIMESTAMP) 
        WHERE created_at IS NULL;
      `;
      await sql`
        UPDATE audit_logs 
        SET timestamp = COALESCE(created_at, CURRENT_TIMESTAMP) 
        WHERE timestamp IS NULL;
      `;

      // Indexes for cursor pagination & tenant filtering
      await sql`CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created_at ON audit_logs(tenant_id, created_at DESC, id DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_ts ON audit_logs(tenant_id, timestamp DESC, id DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(tenant_id, action);`;
    }

    // 2. Reconcile staff table schema drift
    if (await checkTable('staff')) {
      await sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT TRUE;`;
      await sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;`;
      await sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`;
      await sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`;

      // Bidirectional sync between active and is_active
      await sql`
        UPDATE staff 
        SET active = is_active 
        WHERE active IS NULL AND is_active IS NOT NULL;
      `;
      await sql`
        UPDATE staff 
        SET is_active = active 
        WHERE is_active IS NULL AND active IS NOT NULL;
      `;

      await sql`CREATE INDEX IF NOT EXISTS idx_staff_tenant_created_at ON staff(tenant_id, created_at DESC, id DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_staff_tenant_role ON staff(tenant_id, role);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_staff_tenant_email ON staff(tenant_id, email);`;
    }

    // 3. Reconcile payments table schema drift
    if (await checkTable('payments')) {
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_id VARCHAR(128);`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant';`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS notes TEXT;`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`;

      await sql`
        UPDATE payments 
        SET payment_id = transaction_id 
        WHERE payment_id IS NULL AND transaction_id IS NOT NULL;
      `;

      await sql`CREATE INDEX IF NOT EXISTS idx_payments_tenant_created_at ON payments(tenant_id, created_at DESC, id DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_payments_tenant_status ON payments(tenant_id, normalized_status);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(tenant_id, order_id);`;
    }

    // 4. Reconcile orders table schema drift
    if (await checkTable('orders')) {
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS bank_slip_url TEXT;`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS cod_otp_verified BOOLEAN DEFAULT false;`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'pending';`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS fulfillment_status VARCHAR(50) DEFAULT 'pending_acceptance';`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS status_history JSONB;`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`;

      await sql`CREATE INDEX IF NOT EXISTS idx_orders_tenant_created_at_id ON orders(tenant_id, created_at DESC, id DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_orders_tenant_status ON orders(tenant_id, status, created_at DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_orders_tenant_fulfillment_status ON orders(tenant_id, fulfillment_status, created_at DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_orders_tenant_customer ON orders(tenant_id, customer_email);`;
    }

    // 5. Reconcile customers & products table schema drift
    if (await checkTable('customers')) {
      await sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`;
      await sql`CREATE INDEX IF NOT EXISTS idx_customers_tenant_created_at_id ON customers(tenant_id, created_at DESC, id DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_customers_tenant_email ON customers(tenant_id, email);`;
    }

    if (await checkTable('products')) {
      await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`;
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant_id_cursor ON products(tenant_id, id ASC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant_category ON products(tenant_id, category_id);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_products_tenant_stock ON products(tenant_id, stock);`;
    }

    if (await checkTable('categories')) {
      await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`;
      await sql`CREATE INDEX IF NOT EXISTS idx_categories_tenant_id ON categories(tenant_id, id ASC);`;
    }

    console.log('[Migration 016] Consolidated architecture and reconciled schema drift successfully.');
  }
};
