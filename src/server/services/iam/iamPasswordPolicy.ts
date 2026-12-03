import { getNeonSql, isUseNeon } from '../../kernel';
import { verifyPassword } from './iamCrypto';
import { memoryPasswordHistory } from './iamMemoryStore';
import { isFactoryDefaultPassword } from './iamDefaultCredentialGuard';

/**
 * Validates password complexity policy:
 * - At least 8 characters in length
 * - Combination of capital (A-Z) and simple (a-z) letters
 * - At least one numeric digit (0-9)
 * - At least one special symbol (!@#$%^&* etc.)
 * - Cannot be identical to current password
 * - Cannot be vulnerable common password
 */
function normalizeLeetspeak(input: string): string {
  const s = input.toLowerCase();
  const map: Record<string, string> = {
    '@': 'a',
    '0': 'o',
    '1': 'i',
    '!': 'i',
    '|': 'i',
    '3': 'e',
    '$': 's',
    '5': 's',
    '7': 't',
    '4': 'a',
    '9': 'g'
  };
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const mapped = map[ch];
    if (!mapped) {
      out += ch;
      continue;
    }
    const prev = i > 0 ? s[i - 1] : '';
    const next = i < s.length - 1 ? s[i + 1] : '';
    const prevIsAlpha = /[a-z]/.test(prev);
    const nextIsAlpha = /[a-z]/.test(next);

    if (ch === '@' || ch === '!' || ch === '|' || ch === '$') {
      out += nextIsAlpha ? mapped : ' ';
    } else {
      out += (prevIsAlpha || nextIsAlpha) ? mapped : ch;
    }
  }
  return out;
}

const EXCLUDED_CONTEXT_ROLE_WORDS = new Set([
  'admin', 'super', 'superadmin', 'administrator', 'staff', 'customer',
  'owner', 'manager', 'store', 'merchant', 'platform', 'user', 'users',
  'account', 'vendor', 'gate14', 'test', 'demo', 'default'
]);

export function validatePasswordPolicy(
  newPassword: string,
  currentPassword?: string,
  userContext?: { email?: string; name?: string }
): { valid: boolean; error?: string } {
  if (currentPassword && newPassword === currentPassword) {
    return { valid: false, error: 'New password must be different from the current password.' };
  }
  if (isFactoryDefaultPassword(newPassword)) {
    return { valid: false, error: 'Default system passwords cannot be chosen as a new password. Please choose a unique personal password.' };
  }
  if (!newPassword || newPassword.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters in length.' };
  }
  if (newPassword.length > 128) {
    return { valid: false, error: 'Password must not exceed 128 characters.' };
  }
  if (!/[A-Z]/.test(newPassword)) {
    return { valid: false, error: 'Password must include at least one capital letter (A-Z).' };
  }
  if (!/[a-z]/.test(newPassword)) {
    return { valid: false, error: 'Password must include at least one simple lowercase letter (a-z).' };
  }
  if (!/[0-9]/.test(newPassword)) {
    return { valid: false, error: 'Password must include at least one number (0-9).' };
  }
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`#]/.test(newPassword)) {
    return { valid: false, error: 'Password must include at least one special symbol (e.g. !@#$%^&*).' };
  }

  const lower = newPassword.toLowerCase();
  const leetLower = normalizeLeetspeak(newPassword);
  const alphaCore = lower.replace(/[^a-z]/g, '');
  const leetAlphaCore = leetLower.replace(/[^a-z]/g, '');

  const vulnerableSubstrings = [
    'password', 'passw0rd',
    '1234', '2345', '3456', '4567', '5678', '6789', '7890',
    '9876', '8765', '7654', '6543', '5432', '4321', '3210',
    'admin123', 'superadmin123', 'ceylon123', 'omnistore123', 'welcome123',
    'qwerty', 'qwert', 'asdfgh', 'zxcvbn', 'abcdef', 'letmein', 'changeme',
    'iloveyou', 'trustno1', 'abc123', 'test123', 'pass123', 'default123'
  ];
  if (vulnerableSubstrings.some(v => lower.includes(v) || leetLower.includes(v))) {
    return { valid: false, error: 'Password contains a breached or predictable pattern. Please choose a stronger combination.' };
  }

  const weakExactCores = new Set([
    'password', 'pass', 'admin', 'admln', 'administrator', 'superadmin', 'root',
    'ceylon', 'omnistore', 'welcome', 'changeme', 'letmein', 'qwerty', 'qwert',
    'default', 'test', 'iloveyou', 'monkey', 'dragon', 'sunshine',
    'princess', 'master', 'shadow', 'trustno'
  ]);
  if (weakExactCores.has(alphaCore) || weakExactCores.has(leetAlphaCore)) {
    return { valid: false, error: 'Password is too similar to a commonly breached dictionary word. Please choose a stronger combination.' };
  }

  if (/(.)\1{3,}/i.test(newPassword)) {
    return { valid: false, error: 'Password must not repeat the same character 4 or more times in a row.' };
  }

  if (userContext?.email) {
    const localPart = String(userContext.email).split('@')[0].trim().toLowerCase();
    const isShortAllowedWithLongPass = localPart.length < 6 && newPassword.length >= 16 && alphaCore !== localPart;
    if (localPart.length >= 4 && !isShortAllowedWithLongPass && lower.includes(localPart)) {
      return { valid: false, error: 'Password must not contain your email username.' };
    }
  }
  if (userContext?.name) {
    const nameTokens = String(userContext.name)
      .toLowerCase()
      .split(/[\s._-]+/)
      .filter(t => t.length >= 4 && !EXCLUDED_CONTEXT_ROLE_WORDS.has(t));
    if (nameTokens.some(t => (t.length >= 6 || newPassword.length < 16 || alphaCore === t) && lower.includes(t))) {
      return { valid: false, error: 'Password must not contain parts of your name.' };
    }
  }

  return { valid: true };
}

/**
 * Checks if candidate new password matches any of the user's current or historical hashes within the past 1 year (365 days).
 */
export async function checkPasswordHistory(userId: string, newPassword: string, currentHash: string): Promise<boolean> {
  if (await verifyPassword(newPassword, currentHash)) {
    return false;
  }

  const oneYearAgoMs = Date.now() - 365 * 24 * 60 * 60 * 1000;
  const sql = getNeonSql();
  if (!sql || !isUseNeon()) {
    const history = memoryPasswordHistory.get(userId) || [];
    for (const item of history) {
      const hash = typeof item === 'string' ? item : item.hash;
      const createdAt = typeof item === 'string' ? Date.now() : item.createdAt;
      if (createdAt >= oneYearAgoMs) {
        if (await verifyPassword(newPassword, hash)) {
          return false;
        }
      }
    }
    return true;
  }

  try {
    const rows = await sql`
      SELECT password_hash FROM password_history
      WHERE user_id = ${userId}
        AND created_at >= NOW() - INTERVAL '1 year'
      ORDER BY created_at DESC;
    `;
    for (const row of rows) {
      if (await verifyPassword(newPassword, row.password_hash)) {
        return false;
      }
    }
    return true;
  } catch (err: any) {
    console.warn('[IAMPolicy] Error checking password history:', err.message);
    return true;
  }
}
