import { Migration } from '../migrations';

export const migration030BankSlipsAndUploads: Migration = {
  version: '030',
  name: 'bank_slips_pending_uploads_and_reconciliation',
  up: async (sql: any) => {
    // 1. pending_uploads table (Two-Phase Upload & Orphan Compensation Tracker)
    await sql`
      CREATE TABLE IF NOT EXISTS pending_uploads (
        id VARCHAR(100) PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        order_id VARCHAR(100),
        cloudinary_public_id VARCHAR(255) NOT NULL,
        cloudinary_url TEXT,
        resource_type VARCHAR(50) DEFAULT 'image',
        status VARCHAR(50) DEFAULT 'PENDING',
        last_error TEXT,
        claim_lease_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        registered_at TIMESTAMPTZ
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_pending_uploads_user_id ON pending_uploads(user_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_pending_uploads_public_id ON pending_uploads(cloudinary_public_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_pending_uploads_order_id ON pending_uploads(order_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_pending_uploads_status_created ON pending_uploads(status, created_at);`;

    // 2. bank_slips table (Submitted Evidence & Retention Metadata)
    await sql`
      CREATE TABLE IF NOT EXISTS bank_slips (
        id VARCHAR(100) PRIMARY KEY,
        custom_id VARCHAR(100),
        deposit_ref_number VARCHAR(100),
        payment_id VARCHAR(100),
        order_id VARCHAR(100),
        user_id VARCHAR(100),
        depositor_name VARCHAR(255),
        deposit_date VARCHAR(50),
        bank_name VARCHAR(150),
        destination_account VARCHAR(150),
        reference_no VARCHAR(150),
        amount_lkr INT DEFAULT 0,
        slip_url TEXT,
        cloudinary_public_id VARCHAR(255),
        file_hash VARCHAR(128),
        resource_type VARCHAR(50),
        format VARCHAR(20),
        original_filename VARCHAR(255),
        file_mime_type VARCHAR(100),
        status VARCHAR(50) DEFAULT 'SUBMITTED',
        is_statement_matched BOOLEAN DEFAULT FALSE,
        statement_match_date TIMESTAMPTZ,
        verified_by VARCHAR(255),
        notes TEXT,
        receipt_deletion_status VARCHAR(50) DEFAULT 'PENDING_RETENTION',
        receipt_deletion_due_at TIMESTAMPTZ,
        receipt_deleted_at TIMESTAMPTZ,
        retention_hold BOOLEAN DEFAULT FALSE,
        retention_hold_reason TEXT,
        exam_completed_at TIMESTAMPTZ,
        qualifying_attempt_id VARCHAR(100),
        dispute_reason TEXT,
        uploaded_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_bank_slips_order_id ON bank_slips(order_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bank_slips_user_id ON bank_slips(user_id);`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bank_slips_reference_no ON bank_slips(reference_no);`;

    // 3. Add reconciliation columns to payments if not present
    try {
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS is_statement_matched BOOLEAN DEFAULT FALSE;`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS statement_match_date TIMESTAMPTZ;`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS verified_by VARCHAR(255);`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS receipt_number VARCHAR(100);`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS verification_number VARCHAR(100);`;
      await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_reference VARCHAR(150);`;
    } catch {}

    // 4. Critical Partial Unique Indexes for concurrent reference reuse prevention
    try {
      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS unq_bank_slips_order_reference
        ON bank_slips (UPPER(TRIM(reference_no)))
        WHERE reference_no IS NOT NULL
          AND TRIM(reference_no) != ''
          AND UPPER(TRIM(COALESCE(status, ''))) != 'REJECTED';
      `;
    } catch (e: any) {
      console.warn('[Migration 030] unq_bank_slips_order_reference index notice:', e.message);
    }

    try {
      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS unq_payments_bank_reference
        ON payments (UPPER(TRIM(payment_reference)))
        WHERE payment_reference IS NOT NULL
          AND TRIM(payment_reference) != ''
          AND UPPER(TRIM(COALESCE(status, ''))) != 'REJECTED'
          AND UPPER(TRIM(COALESCE(gateway, ''))) NOT IN ('PAYHERE','STRIPE','CARD_PAYHERE','GENIE','KOKO','WEBXPAY','ONLINE_GATEWAY','IPG');
      `;
    } catch (e: any) {
      console.warn('[Migration 030] unq_payments_bank_reference index notice:', e.message);
    }

    // 5. Ensure store_database has store_key and uniqueness constraint
    try {
      await sql`ALTER TABLE store_database ADD COLUMN IF NOT EXISTS store_key VARCHAR(100) DEFAULT 'default';`;
      await sql`UPDATE store_database SET store_key = 'default' WHERE store_key IS NULL;`;
      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS unq_store_database_store_key
        ON store_database(store_key);
      `;
    } catch (e: any) {
      console.warn('[Migration 030] store_database store_key reconciliation notice:', e.message);
    }

    // 6. Ensure store_config has store_key, tenant_id, palettes and site_templates has is_user_selected
    try {
      await sql`ALTER TABLE store_config ADD COLUMN IF NOT EXISTS store_key VARCHAR(100) DEFAULT 'default';`;
      await sql`ALTER TABLE store_config ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) DEFAULT 'TNT-DEF-001';`;
      await sql`ALTER TABLE store_config ADD COLUMN IF NOT EXISTS light_palette JSONB DEFAULT '{}'::jsonb;`;
      await sql`ALTER TABLE store_config ADD COLUMN IF NOT EXISTS dark_palette JSONB DEFAULT '{}'::jsonb;`;
      await sql`UPDATE store_config SET store_key = 'default' WHERE store_key IS NULL AND id IN ('STR-CFG-DEF01', 'default');`;
      await sql`UPDATE store_config SET store_key = COALESCE(store_key, id) WHERE store_key IS NULL;`;
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS unq_store_config_store_key ON store_config(store_key);`;
      await sql`ALTER TABLE site_templates ADD COLUMN IF NOT EXISTS is_user_selected BOOLEAN DEFAULT FALSE;`;
    } catch (e: any) {
      console.warn('[Migration 030] store_config/site_templates reconciliation notice:', e.message);
    }
  }
};
