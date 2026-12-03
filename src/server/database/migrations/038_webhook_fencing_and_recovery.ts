import { Migration } from '../migrations';

export const migration038WebhookFencingAndRecovery: Migration = {
  version: '038',
  name: 'webhook_fencing_and_recovery',
  up: async (sql: any) => {
    console.log('[Migration 038] Adding fencing tokens, leases, and retry classification to webhook_events...');

    try {
      await sql`
        ALTER TABLE webhook_events
        ADD COLUMN IF NOT EXISTS attempt_version BIGINT NOT NULL DEFAULT 1;
      `;
    } catch (err: any) {
      console.warn('[Migration 038] attempt_version column note:', err?.message);
    }

    try {
      await sql`
        ALTER TABLE webhook_events
        ADD COLUMN IF NOT EXISTS lease_expires_at TIMESTAMPTZ;
      `;
    } catch (err: any) {
      console.warn('[Migration 038] lease_expires_at column note:', err?.message);
    }

    try {
      await sql`
        ALTER TABLE webhook_events
        ADD COLUMN IF NOT EXISTS failure_classification VARCHAR(32);
      `;
    } catch (err: any) {
      console.warn('[Migration 038] failure_classification column note:', err?.message);
    }

    try {
      await sql`
        ALTER TABLE webhook_events
        ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0;
      `;
    } catch (err: any) {
      console.warn('[Migration 038] retry_count column note:', err?.message);
    }

    try {
      await sql`
        UPDATE webhook_events
        SET attempt_version = 1
        WHERE attempt_version IS NULL OR attempt_version < 1;
      `;
    } catch {}

    try {
      await sql`
        UPDATE webhook_events
        SET retry_count = 0
        WHERE retry_count IS NULL;
      `;
    } catch {}

    try {
      await sql`
        UPDATE webhook_events
        SET lease_expires_at = CURRENT_TIMESTAMP - INTERVAL '1 second'
        WHERE status = 'processing' AND lease_expires_at IS NULL;
      `;
    } catch (err: any) {
      console.warn('[Migration 038] Legacy processing lease backfill note:', err?.message);
    }

    try {
      await sql`
        CREATE INDEX IF NOT EXISTS idx_webhook_events_status_lease
        ON webhook_events(status, lease_expires_at);
      `;
    } catch (err: any) {
      console.warn('[Migration 038] Index creation note:', err?.message);
    }

    console.log('[Migration 038] Completed webhook_events fencing and retry recovery migration.');
  }
};
