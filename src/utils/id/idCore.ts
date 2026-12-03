export const CANONICAL_SYSTEM_TENANT_ID = 'TNT-SYS-001';
export const CANONICAL_DEFAULT_TENANT_ID = 'TNT-DEF-001';

export const ID_PREFIX = {
  PRODUCT: 'PRD',
  VARIANT: 'VAR',
  VARIANT_CATEGORY: 'VCT',
  ATTRIBUTE: 'ATR',
  CATEGORY: 'CAT',
  ORDER: 'ORD',
  USER: 'USR',
  CUSTOMER: 'CST',
  STAFF: 'STF',
  COUPON: 'CPN',
  PROMOTER: 'PRM',
  PROMOTION_EVENT: 'PEV',
  REFERRAL_TRACK: 'TRK',
  INQUIRY: 'INQ',
  SUPPORT_TICKET: 'SUP',
  RETURN_REQUEST: 'RET',
  AUDIT_LOG: 'AUD',
  DEFECTIVE_LOG: 'DEF',
  PASSWORD_HISTORY: 'HST',
  SEED_BATCH: 'BCH',
  UPGRADE_REQUEST: 'UPG',
  MEDIA: 'MED',
  GLOSSARY: 'GLS',
  DISTRICT: 'DST',
  COURIER: 'CRR',
  PICKUP: 'PCK',
  BANK: 'BNK',
  NOTIFICATION: 'NTF',
  SUBSCRIBER: 'SUB',
  CAMPAIGN: 'CMP',
  MIGRATION_JOB: 'MIG',
  MIGRATION_AUDIT: 'MAL',
  MIGRATION_RECORD: 'MGR',
  BACKUP: 'BKP',
  QUEUE: 'QUE',
  CMS: 'CMS',
  ADJUSTMENT: 'ADJ',
  CTS: 'CTS',
  SLIDE: 'SLD',
  EVENT: 'EVT',
  FEATURE_FLAG: 'FFG',
  CONFIG: 'CFG',
  TEMPLATE: 'TPL',
  INDUSTRY: 'IND',
  INDUSTRY_TEMPLATE: 'IST',
  TENANT: 'TNT',
  TENANT_PROVIDER_CONFIG: 'TPC',
  TRANSLATION_GLOSSARY: 'TGL',
  TRANSLATION_CACHE: 'TLC',
  STATIC_TRANSLATION: 'STT',
  TRANSLATION_MEMORY: 'TLM',
  PAYMENT: 'PAY',
  SHIPMENT: 'SHP',
  RESERVATION: 'RSV',
  PAYMENT_AUDIT: 'PAL',
  WEBHOOK_EVENT: 'WHK',
  IDEMPOTENCY: 'IDM',
  RATE_LIMIT: 'RLC',
  REVIEW: 'REV',
  STORE_STATE: 'STR',
  SECRET: 'SEC',
  REQUEST: 'REQ',
  TOKEN: 'TOK'
} as const;

export type IdPrefix = (typeof ID_PREFIX)[keyof typeof ID_PREFIX] | string;

const PROVINCE_CODE_MAP: Record<string, string> = {
  western: 'WP',
  central: 'CP',
  southern: 'SG',
  northern: 'NP',
  eastern: 'EP',
  'north western': 'NW',
  'north-western': 'NW',
  'north central': 'NC',
  'north-central': 'NC',
  uva: 'UV',
  sabaragamuwa: 'SB'
};

const CITY_DISTRICT_CODE_MAP: Record<string, string> = {
  colombo: 'CMB',
  gampaha: 'GMP',
  kalutara: 'KLT',
  kandy: 'KND',
  matale: 'MTL',
  'nuwara eliya': 'NWE',
  galle: 'GAL',
  matara: 'MTR',
  hambantota: 'HMB',
  jaffna: 'JFN',
  kurunegala: 'KUR',
  anuradhapura: 'ANU',
  badulla: 'BAD',
  ratnapura: 'RAT',
  kegalle: 'KEG',
  puttalam: 'PUT',
  trincomalee: 'TRN',
  batticaloa: 'BAT',
  ampara: 'AMP'
};

const PROVIDER_CODE_MAP: Record<string, string> = {
  payhere: 'PHR',
  koko: 'KOK',
  webxpay: 'WXP',
  genie: 'GEN',
  cod: 'COD',
  bank_transfer: 'BNK',
  pronto: 'PRN',
  domex: 'DMX',
  koombiyo: 'KMB',
  slpost: 'SLP'
};

const ROLE_CODE_MAP: Record<string, string> = {
  superadmin: 'SYS',
  merchantadmin: 'ADM',
  admin: 'ADM',
  staff: 'STF',
  manager: 'MGR',
  customer: 'CST'
};

const DEFAULT_SEGMENT_BY_PREFIX: Record<string, string> = {
  PRD: 'ITEM',
  VAR: 'OPT',
  VCT: 'VGRP',
  ATR: 'ATTR',
  CAT: 'CAT',
  USR: 'ACC',
  STF: 'STF',
  CPN: 'PRMO',
  PRM: 'AFF',
  PEV: 'CAMP',
  AUD: 'SYS',
  HST: 'PWD',
  GLS: 'TERM',
  DST: 'DIST',
  CRR: 'COUR',
  PCK: 'HUB',
  BNK: 'BNK',
  CMS: 'CNT',
  ADJ: 'ADJ',
  CTS: 'DICT',
  SLD: 'HERO',
  FFG: 'FLAG',
  CFG: 'CONF',
  TPL: 'THM',
  IND: 'IND',
  IST: 'TMPL',
  TNT: 'ORG',
  TPC: 'PRV',
  TGL: 'TRNS',
  TLC: 'CACH',
  STT: 'UI',
  TLM: 'MEM',
  PAY: 'TXN',
  SHP: 'TRK',
  PAL: 'TXN',
  WHK: 'EVT',
  IDM: 'REQ',
  RLC: 'API',
  REV: 'REV',
  STR: 'STAT',
  MGR: 'SCH',
  SEC: 'SEC',
  REQ: 'REQ',
  TOK: 'TOK',
  TM: 'MEM'
};

const DATE_SEGMENT_PREFIXES = new Set<string>([
  'ORD',
  'CST',
  'TRK',
  'INQ',
  'SUP',
  'RET',
  'DEF',
  'BCH',
  'UPG',
  'MED',
  'NTF',
  'SUB',
  'CMP',
  'MIG',
  'MAL',
  'BKP',
  'QUE',
  'EVT',
  'RSV'
]);

let monotonicCounter = 0;

function getCurrentYYMM(): string {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${yy}${mm}`;
}

export function extractDomainCode(rawInput?: string | null, fallback: string = 'GEN', maxLen: number = 4): string {
  if (!rawInput || typeof rawInput !== 'string') {
    return fallback.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, maxLen) || 'GEN';
  }
  const lower = rawInput.trim().toLowerCase();
  if (CITY_DISTRICT_CODE_MAP[lower]) return CITY_DISTRICT_CODE_MAP[lower];
  if (PROVINCE_CODE_MAP[lower]) return PROVINCE_CODE_MAP[lower];
  if (PROVIDER_CODE_MAP[lower]) return PROVIDER_CODE_MAP[lower];
  if (ROLE_CODE_MAP[lower]) return ROLE_CODE_MAP[lower];

  const words = rawInput
    .replace(/[^a-zA-Z0-9\s_-]/g, ' ')
    .split(/[\s_-]+/)
    .map((w) => w.trim().toUpperCase())
    .filter((w) => w.length > 0 && w !== 'CEYLON' && w !== 'ORGANIC' && w !== 'THE' && w !== 'AND');

  const candidate = words.length > 0 ? words[0] : rawInput.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const clean = candidate.replace(/[^A-Z0-9]/g, '').slice(0, maxLen);
  return clean.length >= 2 ? clean : (fallback.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, maxLen) || 'GEN');
}

function getBase36CryptoRandom(length: number): string {
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const cryptoObj = typeof globalThis !== 'undefined' ? (globalThis as any).crypto : undefined;
  let out = '';
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    cryptoObj.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function computeDeterministicBase36(seedKey: string, length: number = 6): string {
  const input = String(seedKey || 'default');
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ((ch << 5) | i), 0x85ebca6b) >>> 0;
  }
  for (let r = 0; r < 4; r++) {
    h1 = Math.imul(h1 ^ (h2 >>> 13), 0x85ebca6b) >>> 0;
    h2 = Math.imul(h2 ^ (h1 >>> 11), 0xc2b2ae35) >>> 0;
  }
  const combined = `${h1.toString(36).toUpperCase().padStart(7, '0')}${h2.toString(36).toUpperCase().padStart(7, '0')}`;
  return combined.slice(0, length);
}

export function resolveCanonicalTenantId(tenantId?: string | null): string {
  if (!tenantId) return CANONICAL_DEFAULT_TENANT_ID;
  const trimmed = String(tenantId).trim();
  if (
    !trimmed ||
    trimmed === 'default-tenant' ||
    trimmed === 'default' ||
    trimmed === 'test' ||
    trimmed === 'test-tenant' ||
    trimmed === 'TNT-00000000-0000-4000-8000-000000000002'
  ) {
    return CANONICAL_DEFAULT_TENANT_ID;
  }
  if (trimmed === 'system' || trimmed === 'TNT-00000000-0000-4000-8000-000000000001') {
    return CANONICAL_SYSTEM_TENANT_ID;
  }
  return trimmed;
}

export function isDefaultTenantIdentifier(tenantId?: string | null): boolean {
  if (!tenantId) return true;
  const trimmed = String(tenantId).trim();
  return (
    trimmed === '' ||
    trimmed === 'default-tenant' ||
    trimmed === 'default' ||
    trimmed === 'test' ||
    trimmed === 'test-tenant' ||
    trimmed === CANONICAL_DEFAULT_TENANT_ID
  );
}

export function generateRawUuid(): string {
  const cryptoObj = typeof globalThis !== 'undefined' ? (globalThis as any).crypto : undefined;

  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID().toLowerCase();
  }

  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    cryptoObj.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
  }

  const bytes = new Array<number>(16);
  for (let i = 0; i < 16; i++) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function generateSystemId(prefix: IdPrefix, descriptor?: string): string {
  const cleanPrefix =
    String(prefix || 'SYS')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5) || 'SYS';

  const fallbackSegment = DATE_SEGMENT_PREFIXES.has(cleanPrefix)
    ? getCurrentYYMM()
    : (DEFAULT_SEGMENT_BY_PREFIX[cleanPrefix] || 'GEN');

  const segment = descriptor ? extractDomainCode(descriptor, fallbackSegment, 6) : fallbackSegment;

  monotonicCounter = (monotonicCounter + 1) % 1296;
  const seq2 = monotonicCounter.toString(36).toUpperCase().padStart(2, '0');
  const rand4 = getBase36CryptoRandom(4);

  return `${cleanPrefix}-${segment}-${seq2}${rand4}`;
}

export function generateDeterministicSystemId(prefix: IdPrefix, seedKey: string, descriptor?: string): string {
  const cleanPrefix =
    String(prefix || 'SYS')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5) || 'SYS';

  const fallbackSegment = DATE_SEGMENT_PREFIXES.has(cleanPrefix)
    ? getCurrentYYMM()
    : (DEFAULT_SEGMENT_BY_PREFIX[cleanPrefix] || 'GEN');

  const segment = descriptor
    ? extractDomainCode(descriptor, fallbackSegment, 6)
    : extractDomainCode(seedKey, fallbackSegment, 4);

  const hash6 = computeDeterministicBase36(`${cleanPrefix}:${seedKey}`, 6);
  return `${cleanPrefix}-${segment}-${hash6}`;
}
