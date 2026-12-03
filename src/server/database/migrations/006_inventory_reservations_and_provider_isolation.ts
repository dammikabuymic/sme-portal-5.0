import { Migration } from '../migrations';

export const migration006InventoryReservationsAndIsolation: Migration = {
  version: '006',
  name: 'inventory_reservations_and_tenant_provider_isolation',
  up: async (sql: any) => {
    console.log('[Migration 006] Creating inventory_reservations, tenant_provider_configs, and payment_audit_logs tables...');

    // 1. Inventory Reservations Table
    await sql`
      CREATE TABLE IF NOT EXISTS inventory_reservations (
        id SERIAL PRIMARY KEY,
        order_id VARCHAR(64) NOT NULL,
        tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
        product_id VARCHAR(64) NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        status VARCHAR(32) NOT NULL DEFAULT 'RESERVED', -- RESERVED, COMMITTED, RELEASED, EXPIRED
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 2. Tenant Provider Configurations Table
    await sql`
      CREATE TABLE IF NOT EXISTS tenant_provider_configs (
        id SERIAL PRIMARY KEY,
        tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
        provider_id VARCHAR(64) NOT NULL,
        category VARCHAR(32) NOT NULL DEFAULT 'payment', -- payment, logistics
        environment VARCHAR(16) NOT NULL DEFAULT 'sandbox', -- sandbox, production
        merchant_id VARCHAR(128),
        secret_reference VARCHAR(256), -- Reference or encrypted value
        enabled BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT unique_tenant_provider UNIQUE(tenant_id, provider_id, environment)
      );
    `;

    // 3. Payment Audit Logs Table
    await sql`
      CREATE TABLE IF NOT EXISTS payment_audit_logs (
        id SERIAL PRIMARY KEY,
        payment_id VARCHAR(128) NOT NULL,
        order_id VARCHAR(64) NOT NULL,
        tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
        previous_state VARCHAR(32) NOT NULL,
        new_state VARCHAR(32) NOT NULL,
        provider_id VARCHAR(64) NOT NULL,
        transaction_id VARCHAR(128),
        request_id VARCHAR(128),
        webhook_event_id VARCHAR(128),
        actor VARCHAR(64) NOT NULL DEFAULT 'SYSTEM',
        reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 4. Performance & Integrity Indices
    const indexStatements = [
      sql`CREATE INDEX IF NOT EXISTS idx_inv_res_order ON inventory_reservations(order_id);`,
      sql`CREATE INDEX IF NOT EXISTS idx_inv_res_expires ON inventory_reservations(status, expires_at);`,
      sql`CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);`,
      sql`CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);`,
      sql`CREATE INDEX IF NOT EXISTS idx_webhook_key ON webhook_events(idempotency_key);`,
      sql`CREATE INDEX IF NOT EXISTS idx_payment_audit_order ON payment_audit_logs(order_id);`
    ];

    for (const stmt of indexStatements) {
      try {
        await stmt;
      } catch (idxErr: any) {
        console.warn('[Migration 006] Index creation note:', idxErr.message);
      }
    }

    console.log('[Migration 006] Successfully applied Migration 006.');
  }
};
