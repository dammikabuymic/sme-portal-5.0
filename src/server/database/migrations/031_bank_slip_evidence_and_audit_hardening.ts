import { Migration } from '../migrations';

export const migration031BankSlipEvidenceHardening: Migration = {
  version: '031',
  name: 'bank_slip_evidence_and_audit_hardening',
  up: async (sql: any) => {
    // 1. Harden payments table columns for gateway, amount_lkr, status, and reconciliation tracking
    const paymentAlterStatements = [
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS custom_id VARCHAR(100);`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS gateway VARCHAR(64);`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_reference VARCHAR(150);`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS amount_lkr INT DEFAULT 0;`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'PENDING';`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS rejection_reason TEXT;`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS is_statement_matched BOOLEAN DEFAULT FALSE;`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS statement_match_date TIMESTAMPTZ;`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS verified_by VARCHAR(255);`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS receipt_number VARCHAR(100);`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS verification_number VARCHAR(100);`,
      () => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();`
    ];
    for (const stmt of paymentAlterStatements) {
      try { await stmt(); } catch {}
    }

    // Backfill canonical payments fields safely where NULL
    try {
      await sql`
        UPDATE payments
        SET
          gateway = COALESCE(gateway, UPPER(COALESCE(provider, 'COD'))),
          amount_lkr = CASE WHEN COALESCE(amount_lkr, 0) = 0 AND amount IS NOT NULL THEN ROUND(amount)::int ELSE COALESCE(amount_lkr, 0) END,
          status = COALESCE(
            status,
            CASE
              WHEN UPPER(COALESCE(normalized_status, '')) = 'PAID' THEN 'VERIFIED'
              WHEN UPPER(COALESCE(normalized_status, '')) = 'FAILED' THEN 'REJECTED'
              ELSE 'PENDING'
            END
          )
        WHERE gateway IS NULL OR status IS NULL OR amount_lkr IS NULL;
      `;
    } catch {}

    // 2. Harden orders table with bank slip summary and dual-gate retention timestamps
    const orderAlterStatements = [
      () => sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS custom_id VARCHAR(100);`,
      () => sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS bank_slip_url TEXT;`,
      () => sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS bank_slip_timing VARCHAR(20);`,
      () => sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS bank_slip_uploaded_at TIMESTAMPTZ;`,
      () => sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS bank_slip_details JSONB;`,
      () => sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_verified_at TIMESTAMPTZ;`,
      () => sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;`,
      () => sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();`
    ];
    for (const stmt of orderAlterStatements) {
      try { await stmt(); } catch {}
    }

    // 3. Harden bank_slips table with tenant isolation, branch, last4, rejection & verification timestamps
    const bankSlipAlterStatements = [
      () => sql`ALTER TABLE bank_slips ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) DEFAULT 'TNT-DEF-001';`,
      () => sql`ALTER TABLE bank_slips ADD COLUMN IF NOT EXISTS branch_name VARCHAR(150);`,
      () => sql`ALTER TABLE bank_slips ADD COLUMN IF NOT EXISTS last_four_digits VARCHAR(10);`,
      () => sql`ALTER TABLE bank_slips ADD COLUMN IF NOT EXISTS rejection_reason TEXT;`,
      () => sql`ALTER TABLE bank_slips ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;`,
      () => sql`ALTER TABLE bank_slips ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;`
    ];
    for (const stmt of bankSlipAlterStatements) {
      try { await stmt(); } catch {}
    }
    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_bank_slips_tenant_id ON bank_slips(tenant_id);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_bank_slips_status_due ON bank_slips(receipt_deletion_status, receipt_deletion_due_at);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_bank_slips_public_id ON bank_slips(cloudinary_public_id);`;
    } catch {}

    // 4. Create immutable payment_audit_events table
    await sql`
      CREATE TABLE IF NOT EXISTS payment_audit_events (
        id VARCHAR(100) PRIMARY KEY,
        tenant_id VARCHAR(64) DEFAULT 'TNT-DEF-001',
        order_id VARCHAR(100),
        payment_id VARCHAR(100),
        slip_id VARCHAR(100),
        event_type VARCHAR(80) NOT NULL,
        actor_id VARCHAR(150),
        actor_role VARCHAR(64),
        reference_no VARCHAR(150),
        amount_lkr INT,
        file_hash VARCHAR(128),
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;
    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_payment_audit_events_order ON payment_audit_events(order_id, created_at DESC);`;
      await sql`CREATE INDEX IF NOT EXISTS idx_payment_audit_events_type ON payment_audit_events(event_type, created_at DESC);`;
    } catch {}

    // 5. Create receipt_cleanup_queue table for scheduled 7-day retention tracking
    await sql`
      CREATE TABLE IF NOT EXISTS receipt_cleanup_queue (
        id VARCHAR(100) PRIMARY KEY,
        slip_id VARCHAR(100) NOT NULL UNIQUE,
        order_id VARCHAR(100) NOT NULL,
        tenant_id VARCHAR(64) DEFAULT 'TNT-DEF-001',
        cloudinary_public_id VARCHAR(255) NOT NULL,
        resource_type VARCHAR(50) DEFAULT 'image',
        scheduled_deletion_at TIMESTAMPTZ NOT NULL,
        status VARCHAR(50) DEFAULT 'PENDING',
        attempts INT DEFAULT 0,
        last_error TEXT,
        processed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;
    try {
      await sql`CREATE INDEX IF NOT EXISTS idx_receipt_cleanup_queue_due ON receipt_cleanup_queue(status, scheduled_deletion_at);`;
    } catch {}

    // 6. Sequential counter table for authoritative REC-* and VER-* numbers
    await sql`
      CREATE TABLE IF NOT EXISTS receipt_verification_sequences (
        seq_key VARCHAR(100) PRIMARY KEY,
        last_val INT NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;

    // 7. Re-create critical partial unique indexes now that payments.status & payments.gateway exist reliably
    try {
      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS unq_bank_slips_order_reference
        ON bank_slips (UPPER(TRIM(reference_no)))
        WHERE reference_no IS NOT NULL
          AND TRIM(reference_no) != ''
          AND UPPER(TRIM(COALESCE(status, ''))) != 'REJECTED';
      `;
    } catch (e: any) {
      console.warn('[Migration 031] unq_bank_slips_order_reference notice:', e.message);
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
      console.warn('[Migration 031] unq_payments_bank_reference notice:', e.message);
    }
  }
};
