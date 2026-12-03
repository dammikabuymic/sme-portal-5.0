import { logSanitizedEvent } from '../../kernel';
import { verifyPassword } from './iamCrypto';
import { memoryUsers } from './iamMemoryStore';

/**
 * Known factory/bootstrap default passwords used across migrations, seeds, and test fixtures.
 * Accounts retaining any of these passwords MUST change their password before full portal access
 * and CANNOT choose any of these values as a new password.
 */
export const FACTORY_DEFAULT_PASSWORDS: readonly string[] = [
  'SuperAdmin@2026!',
  'Admin@2026!',
  'Staff@2026!',
  'Customer@2026!',
  'test-superadmin-pass-2026',
  'test-admin-pass-2026',
  'test-staff-pass-2026',
  'test-customer-pass-2026'
];

const FACTORY_DEFAULT_PASSWORD_SET = new Set<string>(FACTORY_DEFAULT_PASSWORDS);

const CANONICAL_BOOTSTRAP_USER_IDS = new Set<string>([
  'USR-SYS-0001',
  'USR-ADM-0002',
  'USR-STF-0003',
  'USR-CST-0004',
  'USR-00000000-0000-4000-8000-000000000001',
  'USR-00000000-0000-4000-8000-000000000002',
  'USR-00000000-0000-4000-8000-000000000003',
  'USR-00000000-0000-4000-8000-000000000004',
  'usr-superadmin',
  'usr-admin-01',
  'usr-staff-01',
  'USR-CST-0001'
]);

export function isFactoryDefaultPassword(candidate?: string | null): boolean {
  return typeof candidate === 'string' && candidate.length > 0 && FACTORY_DEFAULT_PASSWORD_SET.has(candidate);
}

function getOrderedDefaultsForRole(role?: string): string[] {
  switch (role) {
    case 'SuperAdmin':
      return ['SuperAdmin@2026!', 'test-superadmin-pass-2026', ...FACTORY_DEFAULT_PASSWORDS.filter((p) => !p.includes('SuperAdmin') && !p.includes('superadmin'))];
    case 'MerchantAdmin':
      return ['Admin@2026!', 'test-admin-pass-2026', ...FACTORY_DEFAULT_PASSWORDS.filter((p) => p !== 'Admin@2026!' && p !== 'test-admin-pass-2026')];
    case 'StoreManager':
    case 'Finance':
    case 'CustomerSupport':
    case 'Staff':
      return ['Staff@2026!', 'test-staff-pass-2026', 'Admin@2026!', 'test-admin-pass-2026', ...FACTORY_DEFAULT_PASSWORDS.filter((p) => !['Staff@2026!', 'test-staff-pass-2026', 'Admin@2026!', 'test-admin-pass-2026'].includes(p))];
    case 'Customer':
      return ['Customer@2026!', 'test-customer-pass-2026', ...FACTORY_DEFAULT_PASSWORDS.filter((p) => p !== 'Customer@2026!' && p !== 'test-customer-pass-2026')];
    default:
      return [...FACTORY_DEFAULT_PASSWORDS];
  }
}

export async function hasAnyFactoryDefaultPasswordHash(storedHash?: string | null, role?: string): Promise<boolean> {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const candidates = getOrderedDefaultsForRole(role);
  for (const pwd of candidates) {
    if (await verifyPassword(pwd, storedHash)) {
      return true;
    }
  }
  return false;
}

/**
 * Reconciles active PostgreSQL users whose `must_change_password` flag is FALSE
 * even though their stored password hash still matches a factory default credential.
 */
export async function reconcileFactoryDefaultCredentialsPostgres(sql: any): Promise<string[]> {
  if (!sql) return [];
  const repaired: string[] = [];
  try {
    const rows = await sql`
      SELECT id, email, role, password_hash, must_change_password, is_active
      FROM users
      WHERE COALESCE(is_active, TRUE) = TRUE
        AND COALESCE(must_change_password, FALSE) = FALSE
      ORDER BY CASE WHEN role = 'Customer' THEN 1 ELSE 0 END ASC
      LIMIT 100;
    `;
    const list: any[] = Array.isArray(rows) ? rows : [];
    for (const row of list) {
      if (!row?.id || !row?.password_hash || row.must_change_password !== false) continue;

      const stillFactoryDefault = await hasAnyFactoryDefaultPasswordHash(String(row.password_hash), String(row.role || ''));
      if (!stillFactoryDefault) continue;

      await sql`
        UPDATE users
        SET must_change_password = TRUE,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ${row.id};
      `;
      repaired.push(String(row.email || row.id));
      logSanitizedEvent(
        'info',
        'iam_factory_default_prompt_enforced',
        `Activated mandatory first-login password change for ${row.role} (${row.id}) retaining factory default password`,
        { userId: row.id, role: row.role }
      );
    }
  } catch (err: any) {
    // Non-fatal if table does not exist yet during early bootstrap
    if (!String(err?.message || '').toLowerCase().includes('does not exist')) {
      console.warn('[IAMDefaultGuard] Postgres reconciliation warning:', err?.message || err);
    }
  }
  return repaired;
}

/**
 * Reconciles in-memory user registry records whose `must_change_password` flag is false
 * while still retaining a factory default password hash.
 */
export async function reconcileFactoryDefaultCredentialsMemory(): Promise<string[]> {
  const repaired: string[] = [];
  for (const [, user] of memoryUsers.entries()) {
    if (!user?.is_active || user.must_change_password !== false) continue;
    const stillFactoryDefault = await hasAnyFactoryDefaultPasswordHash(user.password_hash, user.role);
    if (!stillFactoryDefault) continue;
    user.must_change_password = true;
    repaired.push(String(user.email || user.id));
  }
  return repaired;
}
