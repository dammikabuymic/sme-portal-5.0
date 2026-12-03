/**
 * Converts localized objects or plain values safely into VARCHAR/TEXT column values.
 */
export function toVarcharText(val: any, maxLength: number = 255): string | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed ? trimmed.slice(0, maxLength) : null;
  }
  if (typeof val === 'object') {
    const preferred = val.en || val.si || val.ta || Object.values(val).find((v) => typeof v === 'string');
    if (typeof preferred === 'string' && preferred.trim()) {
      return preferred.trim().slice(0, maxLength);
    }
    return JSON.stringify(val).slice(0, maxLength);
  }
  return String(val).slice(0, maxLength);
}

/**
 * Serializes product badges array/string safely to VARCHAR(255) for PostgreSQL.
 */
export function normalizeBadgesString(badges: any): string | null {
  if (badges === undefined || badges === null) return null;
  if (Array.isArray(badges)) {
    const joined = badges.map((b) => String(b || '').trim()).filter(Boolean).join(', ');
    return joined ? joined.slice(0, 255) : null;
  }
  if (typeof badges === 'string') {
    const trimmed = badges.trim();
    return trimmed ? trimmed.slice(0, 255) : null;
  }
  return toVarcharText(badges, 255);
}

/**
 * Idempotently reconciles missing tables/columns required by all 11 SQL seed files
 * without bumping REQUIRED_SCHEMA_VERSION beyond '031'.
 * Safe across both live PostgreSQL and test harness mocks.
 */
export async function ensureFullSeedSchema(sql: any): Promise<void> {
  if (!sql) return;

  try {
    await sql`
      CREATE TABLE IF NOT EXISTS media_assets (
        id VARCHAR(100) PRIMARY KEY,
        public_id VARCHAR(255) NOT NULL,
        url TEXT NOT NULL,
        secure_url TEXT NOT NULL,
        format VARCHAR(20),
        bytes INTEGER,
        width INTEGER,
        height INTEGER,
        folder VARCHAR(100) DEFAULT 'ceylon-organics',
        tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
  } catch {
    // Safe no-op in restricted/mock harness runtimes
  }

  const statements = [
    () => sql`ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001';`,
    () => sql`ALTER TABLE districts ADD COLUMN IF NOT EXISTS province VARCHAR(100) DEFAULT 'Western';`,
    () => sql`ALTER TABLE districts ADD COLUMN IF NOT EXISTS delivery_available BOOLEAN DEFAULT TRUE;`,
    () => sql`ALTER TABLE districts ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(12,2) DEFAULT 350;`,
    () => sql`ALTER TABLE districts ADD COLUMN IF NOT EXISTS delivery_charge NUMERIC(12,2) DEFAULT 350;`,
    () => sql`ALTER TABLE districts ADD COLUMN IF NOT EXISTS delivery_time VARCHAR(100) DEFAULT '2-3 Days';`,
    () => sql`ALTER TABLE districts ADD COLUMN IF NOT EXISTS estimated_days VARCHAR(100) DEFAULT '2-3 Days';`,
    () => sql`ALTER TABLE districts ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;`,
    () => sql`ALTER TABLE districts ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001';`,
    () => sql`ALTER TABLE couriers ADD COLUMN IF NOT EXISTS tracking_url TEXT;`,
    () => sql`ALTER TABLE couriers ADD COLUMN IF NOT EXISTS tracking_url_template TEXT;`,
    () => sql`ALTER TABLE couriers ADD COLUMN IF NOT EXISTS base_rate NUMERIC(12,2) DEFAULT 350;`,
    () => sql`ALTER TABLE couriers ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;`,
    () => sql`ALTER TABLE couriers ADD COLUMN IF NOT EXISTS rates JSONB;`,
    () => sql`ALTER TABLE couriers ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001';`,
    () => sql`ALTER TABLE pickup_locations ADD COLUMN IF NOT EXISTS city VARCHAR(100) DEFAULT 'Colombo';`,
    () => sql`ALTER TABLE pickup_locations ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;`,
    () => sql`ALTER TABLE pickup_locations ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001';`,
    () => sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS phone VARCHAR(50);`,
    () => sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT TRUE;`,
    () => sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;`,
    () => sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) NOT NULL DEFAULT 'TNT-DEF-001';`,
    () => sql`ALTER TABLE translation_glossary ADD COLUMN IF NOT EXISTS id VARCHAR(100);`,
    () => sql`ALTER TABLE translation_cache ADD COLUMN IF NOT EXISTS id VARCHAR(100);`,
    () => sql`ALTER TABLE static_translations ADD COLUMN IF NOT EXISTS id VARCHAR(100);`,
    () => sql`ALTER TABLE translation_memory ADD COLUMN IF NOT EXISTS source VARCHAR(50) NOT NULL DEFAULT 'manual';`,
    () => sql`ALTER TABLE translation_memory ADD COLUMN IF NOT EXISTS translation_source VARCHAR(50);`,
    () => sql`ALTER TABLE translation_memory ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1;`,
    () => sql`ALTER TABLE site_templates ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb;`,
    () => sql`ALTER TABLE site_templates ADD COLUMN IF NOT EXISTS content_config JSONB DEFAULT '{}'::jsonb;`,
    () => sql`UPDATE site_templates SET id = 'TPL-02-MIN' WHERE id = 'TPL-02-MNM' OR (template_id = 'minimalist' AND id != 'TPL-02-MIN');`
  ];

  await Promise.allSettled(statements.map((runStmt) => runStmt()));
}
