import { Migration } from '../migrations';

export const migration014RelationalHardening: Migration = {
  version: '014',
  name: 'enterprise_relational_hardening_and_idempotency',
  up: async (sql: any) => {
    console.log('[Migration 014] Applying enterprise relational hardening, idempotency keys, and order indexes...');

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

    // 1. Distributed/Relational Idempotency Keys table (Self-contained, free, zero-cost)
    await sql`
      CREATE TABLE IF NOT EXISTS idempotency_keys (
        key VARCHAR(128) PRIMARY KEY,
        tenant_id VARCHAR(64) NOT NULL DEFAULT 'default-tenant',
        status VARCHAR(32) NOT NULL DEFAULT 'PROCESSING',
        response_payload JSONB,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMPTZ NOT NULL
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_idempotency_expires ON idempotency_keys(expires_at);`;

    // 2. High-performance order and audit log composite indexes
    if (await checkTable('orders')) {
      await sql`CREATE INDEX IF NOT EXISTS idx_orders_tenant_status ON orders(tenant_id, status, created_at DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_orders_tenant_customer ON orders(tenant_id, customer_email);`;
    }

    if (await checkTable('audit_logs')) {
      await sql`CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created ON audit_logs(tenant_id, created_at DESC);`;
    }

    console.log('[Migration 014] Enterprise relational hardening successfully applied.');
  }
};
