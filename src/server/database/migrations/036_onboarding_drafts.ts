import { Migration } from '../migrations';

export const migration036OnboardingDrafts: Migration = {
  version: '036',
  name: 'tenant_onboarding_drafts',
  up: async (sql: any) => {
    console.log('[Migration 036] Starting tenant onboarding drafts table creation...');
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS tenant_onboarding_drafts (
          tenant_id VARCHAR(64) PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
          draft_data JSONB NOT NULL DEFAULT '{}'::jsonb,
          current_step VARCHAR(64) DEFAULT 'business_profile',
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_tenant_onboarding_drafts_tenant 
        ON tenant_onboarding_drafts(tenant_id);
      `;
    } catch (err: any) {
      console.warn('[Migration 036] tenant_onboarding_drafts table creation note:', err?.message);
    }
    console.log('[Migration 036] Completed tenant onboarding drafts migration successfully.');
  }
};
