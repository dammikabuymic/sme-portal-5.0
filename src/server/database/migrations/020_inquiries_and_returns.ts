import { Migration } from '../migrations';

export const migration020InquiriesAndReturns: Migration = {
  version: '020',
  name: 'inquiries_and_returns_workflows',
  up: async (sql: any) => {
    // 1. contact_inquiries table
    await sql`
      CREATE TABLE IF NOT EXISTS contact_inquiries (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        subject VARCHAR(255),
        message TEXT NOT NULL,
        status VARCHAR(50) DEFAULT 'unread',
        admin_notes TEXT,
        reply_message TEXT,
        replied_at TIMESTAMP,
        replied_by VARCHAR(255),
        is_email_delivered BOOLEAN DEFAULT FALSE,
        tenant_id VARCHAR(64) DEFAULT 'default-tenant',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    await sql`CREATE INDEX IF NOT EXISTS idx_inquiries_tenant ON contact_inquiries(tenant_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inquiries_status ON contact_inquiries(status)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON contact_inquiries(created_at DESC)`;

    // 2. return_requests table
    await sql`
      CREATE TABLE IF NOT EXISTS return_requests (
        id VARCHAR(100) PRIMARY KEY,
        order_id VARCHAR(100) NOT NULL,
        customer_email VARCHAR(255) NOT NULL,
        customer_name VARCHAR(255),
        items JSONB NOT NULL,
        reason TEXT NOT NULL,
        customer_notes TEXT,
        admin_notes TEXT,
        rejection_reason TEXT,
        estimated_refund NUMERIC(12,2) NOT NULL DEFAULT 0,
        confirmed_refund NUMERIC(12,2) DEFAULT 0,
        status VARCHAR(50) NOT NULL DEFAULT 'requested',
        refund_status VARCHAR(50) NOT NULL DEFAULT 'pending',
        is_restocked BOOLEAN DEFAULT FALSE,
        evidence_images JSONB,
        tenant_id VARCHAR(64) DEFAULT 'default-tenant',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    await sql`CREATE INDEX IF NOT EXISTS idx_returns_tenant ON return_requests(tenant_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_returns_order_id ON return_requests(order_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_returns_customer_email ON return_requests(customer_email)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_returns_status ON return_requests(status)`;
  }
};
