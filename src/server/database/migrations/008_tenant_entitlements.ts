import { Migration } from '../migrations';

export const migration008TenantEntitlements: Migration = {
  version: '008',
  name: 'tenant_entitlements_and_saas_tiering',
  up: async (sql: any) => {
    console.log('[Migration 008] Creating tenants table and bank_slip_url in orders...');

    // 1. Tenants Table
    await sql`
      CREATE TABLE IF NOT EXISTS tenants (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        plan_type VARCHAR(32) NOT NULL DEFAULT 'free_trial',
        trial_ends_at TIMESTAMP NOT NULL,
        max_couriers INTEGER NOT NULL DEFAULT 1,
        max_products INTEGER NOT NULL DEFAULT 50,
        allowed_couriers JSONB NOT NULL DEFAULT '["koombiyo"]'::jsonb,
        allowed_payment_methods JSONB NOT NULL DEFAULT '["cod", "bank_transfer"]'::jsonb,
        features JSONB NOT NULL DEFAULT '{
          "onlineIpga": false,
          "whatsappCheckout": false,
          "codSmsOtp": false,
          "serviceBooking": false,
          "bnplWidgets": false,
          "b2bQuotes": false,
          "codRemittance": false,
          "customSmsGateway": false
        }'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 2. Add bank_slip_url and cod_otp_verified to orders table if not exist
    try {
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS bank_slip_url TEXT;`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS cod_otp_verified BOOLEAN DEFAULT false;`;
    } catch (e: any) {
      console.warn('[Migration 008] Note on orders table alteration:', e.message);
    }

    // 3. Seed default tenant record if not present
    const trial30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await sql`
      INSERT INTO tenants (id, name, plan_type, trial_ends_at, max_couriers, max_products, allowed_couriers, allowed_payment_methods, features)
      VALUES (
        'default-tenant',
        'Ceylon Organics SME Store',
        'free_trial',
        ${trial30Days},
        1,
        50,
        '["koombiyo"]'::jsonb,
        '["cod", "bank_transfer"]'::jsonb,
        '{
          "onlineIpga": false,
          "whatsappCheckout": false,
          "codSmsOtp": false,
          "serviceBooking": false,
          "bnplWidgets": false,
          "b2bQuotes": false,
          "codRemittance": false,
          "customSmsGateway": false
        }'::jsonb
      )
      ON CONFLICT (id) DO NOTHING;
    `;
  }
};
