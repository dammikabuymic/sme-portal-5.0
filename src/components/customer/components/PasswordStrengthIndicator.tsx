import React from 'react';

export interface PasswordCriteria {
  length: boolean;
  upper: boolean;
  lower: boolean;
  number: boolean;
  symbol: boolean;
}

export function checkPasswordCriteria(password: string): PasswordCriteria {
  return {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`#]/.test(password)
  };
}

export function isPasswordValid(password: string): boolean {
  const criteria = checkPasswordCriteria(password);
  return criteria.length && criteria.upper && criteria.lower && criteria.number && criteria.symbol;
}

function normalizeLeetspeakClient(input: string): string {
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

const CLIENT_FACTORY_DEFAULT_PASSWORDS = new Set([
  'SuperAdmin@2026!',
  'Admin@2026!',
  'Staff@2026!',
  'Customer@2026!',
  'test-superadmin-pass-2026',
  'test-admin-pass-2026',
  'test-staff-pass-2026',
  'test-customer-pass-2026'
]);

export function checkClientPasswordWeakness(
  password: string,
  userContext?: { email?: string; name?: string }
): string | null {
  if (!password) return null;
  if (CLIENT_FACTORY_DEFAULT_PASSWORDS.has(password)) {
    return 'Default system passwords cannot be reused. Please choose a unique personal password.';
  }
  if (password.length > 128) {
    return 'Password must not exceed 128 characters.';
  }

  const lower = password.toLowerCase();
  const leetLower = normalizeLeetspeakClient(password);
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
  if (vulnerableSubstrings.some((v) => lower.includes(v) || leetLower.includes(v))) {
    return 'Password contains a breached or predictable pattern. Please choose a stronger combination.';
  }

  const weakExactCores = new Set([
    'password', 'pass', 'admin', 'admln', 'administrator', 'superadmin', 'root',
    'ceylon', 'omnistore', 'welcome', 'changeme', 'letmein', 'qwerty', 'qwert',
    'default', 'test', 'iloveyou', 'monkey', 'dragon', 'sunshine',
    'princess', 'master', 'shadow', 'trustno'
  ]);
  if (weakExactCores.has(alphaCore) || weakExactCores.has(leetAlphaCore)) {
    return 'Password is too similar to a commonly breached dictionary word. Please choose a stronger combination.';
  }

  if (/(.)\1{3,}/i.test(password)) {
    return 'Password must not repeat the same character 4 or more times in a row.';
  }

  if (userContext?.email) {
    const localPart = String(userContext.email).split('@')[0].trim().toLowerCase();
    const isShortAllowedWithLongPass = localPart.length < 6 && password.length >= 16 && alphaCore !== localPart;
    if (localPart.length >= 4 && !isShortAllowedWithLongPass && lower.includes(localPart)) {
      return 'Password must not contain your email username.';
    }
  }

  if (userContext?.name) {
    const nameTokens = String(userContext.name)
      .toLowerCase()
      .split(/[\s._-]+/)
      .filter((t) => t.length >= 4 && !EXCLUDED_CONTEXT_ROLE_WORDS.has(t));
    if (nameTokens.some((t) => (t.length >= 6 || password.length < 16 || alphaCore === t) && lower.includes(t))) {
      return 'Password must not contain parts of your name.';
    }
  }

  return null;
}

interface PasswordStrengthIndicatorProps {
  checks: PasswordCriteria;
  isStrong: boolean;
}

export const PasswordStrengthIndicator: React.FC<PasswordStrengthIndicatorProps> = ({ checks, isStrong }) => {
  return (
    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/70 space-y-1.5">
      <div className="text-[11px] font-bold text-slate-600 flex items-center justify-between">
        <span>Security Requirements:</span>
        <span className={isStrong ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
          {isStrong ? 'Strong & Secure ✓' : 'Requirements pending'}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 transition ${
          checks.length ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200/70 text-slate-500'
        }`}>
          {checks.length ? '✓' : '•'} 8+ Chars
        </span>
        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 transition ${
          checks.upper ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200/70 text-slate-500'
        }`}>
          {checks.upper ? '✓' : '•'} Capital (A-Z)
        </span>
        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 transition ${
          checks.lower ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200/70 text-slate-500'
        }`}>
          {checks.lower ? '✓' : '•'} Simple (a-z)
        </span>
        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 transition ${
          checks.number ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200/70 text-slate-500'
        }`}>
          {checks.number ? '✓' : '•'} Number (0-9)
        </span>
        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 transition ${
          checks.symbol ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200/70 text-slate-500'
        }`}>
          {checks.symbol ? '✓' : '•'} Symbol (!@#$)
        </span>
      </div>
    </div>
  );
};
