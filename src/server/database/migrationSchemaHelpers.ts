import { ensureFullSeedSchema } from './seedManifest';
import type { MigrationRecord } from './migrationRegistry';

export const ADVISORY_LOCK_ID = 84729103;

export function createPoolClientSql(client: any): any {
  const sqlFn: any = async (strings: TemplateStringsArray | string, ...values: any[]) => {
    if (typeof strings === 'string') {
      const res = await client.query(strings, Array.isArray(values[0]) ? values[0] : values);
      return Array.isArray(res) ? res : (res?.rows || []);
    }
    const queryText = strings.reduce((prev, curr, i) => prev + '$' + i + curr);
    const res = await client.query(queryText, values);
    return Array.isArray(res) ? res : (res?.rows || []);
  };
  sqlFn.query = async (text: string, params: any[] = []) => {
    const res = await client.query(text, params);
    return Array.isArray(res) ? res : (res?.rows || []);
  };
  return sqlFn;
}

export function isMissingRelationError(err: any): boolean {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return code === '42P01' || msg.includes('does not exist') || msg.includes('no such table');
}

export async function ensureStoreDatabaseSchema(sql: any): Promise<void> {
  if (!sql) return;
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS store_database (
        id VARCHAR(100) PRIMARY KEY,
        store_key VARCHAR(100) NOT NULL UNIQUE DEFAULT 'default',
        data JSONB NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
  } catch {}

  try {
    await sql`
      ALTER TABLE store_database 
      ADD COLUMN IF NOT EXISTS store_key VARCHAR(100) DEFAULT 'default';
    `;
  } catch {}

  try {
    await sql`
      UPDATE store_database 
      SET store_key = 'default' 
      WHERE store_key IS NULL;
    `;
  } catch {}

  try {
    await sql`
      DELETE FROM store_database a USING store_database b
      WHERE a.ctid < b.ctid AND COALESCE(a.store_key, 'default') = COALESCE(b.store_key, 'default');
    `;
  } catch {}

  try {
    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS unq_store_database_store_key 
      ON store_database(store_key);
    `;
  } catch {}
}

export async function ensureStoreConfigurationSchema(sql: any): Promise<void> {
  if (!sql) return;
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS store_config (
        id VARCHAR(100) PRIMARY KEY,
        store_key VARCHAR(100) UNIQUE DEFAULT 'default',
        tenant_id VARCHAR(64) DEFAULT 'TNT-DEF-001',
        data JSONB NOT NULL,
        light_palette JSONB DEFAULT '{}'::jsonb,
        dark_palette JSONB DEFAULT '{}'::jsonb,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
  } catch {}

  await Promise.allSettled([
    sql`ALTER TABLE store_config ADD COLUMN IF NOT EXISTS store_key VARCHAR(100) DEFAULT 'default';`,
    sql`ALTER TABLE store_config ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) DEFAULT 'TNT-DEF-001';`,
    sql`ALTER TABLE store_config ADD COLUMN IF NOT EXISTS light_palette JSONB DEFAULT '{}'::jsonb;`,
    sql`ALTER TABLE store_config ADD COLUMN IF NOT EXISTS dark_palette JSONB DEFAULT '{}'::jsonb;`,
    sql`ALTER TABLE site_templates ADD COLUMN IF NOT EXISTS is_user_selected BOOLEAN DEFAULT FALSE;`
  ]);

  try {
    await sql`
      UPDATE store_config
      SET store_key = 'default'
      WHERE store_key IS NULL AND id IN ('STR-CFG-DEF01', 'default');
    `;
  } catch {}
  try {
    await sql`
      UPDATE store_config
      SET store_key = COALESCE(store_key, id)
      WHERE store_key IS NULL;
    `;
  } catch {}
  try {
    await sql`
      DELETE FROM store_config a USING store_config b
      WHERE a.ctid < b.ctid AND COALESCE(a.store_key, a.id) = COALESCE(b.store_key, b.id);
    `;
  } catch {}
  try {
    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS unq_store_config_store_key
      ON store_config(store_key);
    `;
  } catch {}
}

export async function ensureCustomerMobileLockSchema(sql: any): Promise<void> {
  if (!sql) return;
  await Promise.allSettled([
    sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS mobile_locked BOOLEAN DEFAULT TRUE;`,
    sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS mobile_change_status VARCHAR(32) DEFAULT 'none';`,
    sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS requested_phone VARCHAR(50);`,
    sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS mobile_change_reason TEXT;`,
    sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS mobile_change_requested_at TIMESTAMP;`,
    sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS mobile_change_reviewed_by VARCHAR(255);`,
    sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS mobile_change_reviewed_at TIMESTAMP;`
  ]);
}

export async function ensureSupportAndInquiriesSchema(sql: any): Promise<void> {
  if (!sql) return;
  await Promise.allSettled([
    sql`ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS request_type VARCHAR(32) DEFAULT 'inquiry';`,
    sql`ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS category VARCHAR(64) DEFAULT 'general';`,
    sql`ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS priority VARCHAR(32) DEFAULT 'normal';`,
    sql`ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS order_id VARCHAR(100);`,
    sql`ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS user_id VARCHAR(100);`,
    sql`ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS thread_messages JSONB DEFAULT '[]'::jsonb;`,
    sql`CREATE INDEX IF NOT EXISTS idx_inquiries_user_id ON contact_inquiries(user_id);`,
    sql`CREATE INDEX IF NOT EXISTS idx_inquiries_order_id ON contact_inquiries(order_id);`,
    sql`
      CREATE TABLE IF NOT EXISTS admin_support_tickets (
        id VARCHAR(100) PRIMARY KEY,
        ticket_number VARCHAR(64),
        tenant_id VARCHAR(64) NOT NULL,
        tenant_name VARCHAR(255),
        admin_user_id VARCHAR(100),
        admin_name VARCHAR(255) NOT NULL,
        admin_email VARCHAR(255) NOT NULL,
        request_type VARCHAR(32) DEFAULT 'support',
        category VARCHAR(64) NOT NULL DEFAULT 'technical',
        priority VARCHAR(32) NOT NULL DEFAULT 'normal',
        status VARCHAR(50) NOT NULL DEFAULT 'open',
        subject VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        internal_notes TEXT,
        reply_message TEXT,
        thread_messages JSONB DEFAULT '[]'::jsonb,
        last_replied_at TIMESTAMP,
        last_replied_by VARCHAR(255),
        resolved_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `
  ]);
  await Promise.allSettled([
    sql`CREATE INDEX IF NOT EXISTS idx_admin_support_tenant ON admin_support_tickets(tenant_id);`,
    sql`CREATE INDEX IF NOT EXISTS idx_admin_support_status ON admin_support_tickets(status);`,
    sql`CREATE INDEX IF NOT EXISTS idx_admin_support_created_at ON admin_support_tickets(created_at DESC);`
  ]);
}

export async function ensureMigrationTable(sql: any): Promise<void> {
  await Promise.all([
    ensureStoreDatabaseSchema(sql),
    ensureStoreConfigurationSchema(sql),
    ensureCustomerMobileLockSchema(sql),
    ensureSupportAndInquiriesSchema(sql),
    ensureFullSeedSchema(sql),
    sql`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        version VARCHAR(50) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        checksum VARCHAR(64),
        execution_time_ms INTEGER
      );
    `
  ]);

  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations_lock (
      id INT PRIMARY KEY,
      locked BOOLEAN NOT NULL DEFAULT FALSE,
      locked_by VARCHAR(128),
      locked_at TIMESTAMPTZ,
      expires_at TIMESTAMPTZ
    );
  `;
  await sql`
    INSERT INTO schema_migrations_lock (id, locked)
    VALUES (1, FALSE)
    ON CONFLICT (id) DO NOTHING;
  `;
}

export async function acquireMigrationLock(sql: any, lockHolderId: string, ttlSeconds: number = 120): Promise<boolean> {
  const expiresAtIso = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  const result = await sql`
    UPDATE schema_migrations_lock
    SET locked = TRUE,
        locked_by = ${lockHolderId},
        locked_at = CURRENT_TIMESTAMP,
        expires_at = ${expiresAtIso}
    WHERE id = 1 AND (locked = FALSE OR expires_at < CURRENT_TIMESTAMP)
    RETURNING locked;
  `;
  if (!result || result.length === 0) {
    return false;
  }
  return result[0].locked === true;
}

export async function releaseMigrationLock(sql: any, lockHolderId: string): Promise<void> {
  try {
    await sql`
      UPDATE schema_migrations_lock
      SET locked = FALSE,
          locked_by = NULL,
          expires_at = NULL
      WHERE id = 1 AND locked_by = ${lockHolderId};
    `;
  } catch (err: any) {
    console.warn('[Database Migration] Table lock release error:', err.message);
  }
}

export async function getExecutedMigrations(sql: any, options?: { skipEnsure?: boolean }): Promise<MigrationRecord[]> {
  if (!options?.skipEnsure) {
    await ensureMigrationTable(sql);
  }
  const rows = await sql`
    SELECT id, version, name, executed_at, checksum, execution_time_ms
    FROM schema_migrations
    ORDER BY version ASC;
  `;
  return rows.map((r: any) => ({
    id: typeof r.id === 'number' || /^\d+$/.test(String(r.id)) ? Number(r.id) : String(r.id || ''),
    version: String(r.version || ''),
    name: String(r.name || ''),
    executed_at: r.executed_at ? new Date(r.executed_at).toISOString() : new Date().toISOString(),
    checksum: r.checksum ? String(r.checksum) : undefined,
    execution_time_ms: r.execution_time_ms ? Number(r.execution_time_ms) : undefined
  })).filter((r: any) => Boolean(r.version && r.version !== 'undefined' && r.version !== '000'));
}
