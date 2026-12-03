import { Migration } from '../migrations';

export const migration005ProviderIntegrations: Migration = {
  version: '005',
  name: 'provider_integrations_and_persistent_idempotency',
  up: async (sql: any) => {
    console.log('[Migration 005] Creating persistent webhook_events, payments, and shipments tables...');

    // 1. Webhook Events (Persistent Multi-Instance Idempotency Deduplication)
    await sql`
      CREATE TABLE IF NOT EXISTS webhook_events (
        id SERIAL PRIMARY KEY,
        provider VARCHAR(64) NOT NULL,
        event_id VARCHAR(128) NOT NULL,
        event_type VARCHAR(64) NOT NULL DEFAULT 'unknown',
        idempotency_key VARCHAR(128) NOT NULL UNIQUE,
        payload_hash VARCHAR(64),
        status VARCHAR(32) NOT NULL DEFAULT 'processing',
        failure_reason TEXT,
        request_id VARCHAR(128),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT unique_provider_event UNIQUE(provider, event_id)
      );
    `;

    // 2. Payments (Server-Authoritative Payment State Machine)
    await sql`
      CREATE TABLE IF NOT EXISTS payments (
        id SERIAL PRIMARY KEY,
        order_id VARCHAR(64) NOT NULL,
        provider VARCHAR(64) NOT NULL,
        transaction_id VARCHAR(128),
        amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
        currency VARCHAR(8) NOT NULL DEFAULT 'LKR',
        normalized_status VARCHAR(32) NOT NULL DEFAULT 'CREATED',
        signature_verified BOOLEAN NOT NULL DEFAULT false,
        idempotency_key VARCHAR(128),
        raw_status VARCHAR(64),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 3. Shipments (Normalized Logistics & Dispatch Tracking)
    await sql`
      CREATE TABLE IF NOT EXISTS shipments (
        id SERIAL PRIMARY KEY,
        order_id VARCHAR(64) NOT NULL,
        provider VARCHAR(64) NOT NULL,
        tracking_number VARCHAR(128) NOT NULL UNIQUE,
        tracking_url TEXT,
        status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
        shipping_cost_lkr NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
        is_cod BOOLEAN NOT NULL DEFAULT false,
        cod_amount_lkr NUMERIC(12, 2) DEFAULT 0.00,
        label_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    console.log('[Migration 005] Successfully created provider integration tables.');
  }
};
