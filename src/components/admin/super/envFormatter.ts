export type CloudflareEnvTarget = 'production' | 'preview';

export interface EnvConfigurationValues {
  APP_ENV: string;
  NODE_ENV: string;
  JWT_SECRET: string;
  SUPERADMIN_EMAIL: string;
  SUPERADMIN_PASSWORD: string;
  MERCHANT_ADMIN_EMAIL: string;
  MERCHANT_ADMIN_PASSWORD: string;
  MERCHANT_TENANT_ID: string;
  STAFF_EMAIL: string;
  STAFF_PASSWORD: string;
  CUSTOMER_EMAIL: string;
  CUSTOMER_PASSWORD: string;
  PAYHERE_MERCHANT_ID: string;
  PAYHERE_MERCHANT_SECRET: string;
  PAYHERE_WEBHOOK_SECRET: string;
  WEBXPAY_PUBLIC_KEY: string;
  WEBXPAY_SECRET_KEY: string;
  GENIE_API_KEY: string;
  KOKO_MERCHANT_ID: string;
  KOKO_SECRET_KEY: string;
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
  ALLOW_MOCK_CLOUDINARY: string;
  NEON_DATABASE_URL: string;
  ALLOW_STARTUP_MIGRATIONS: string;
  RESEND_API_KEY: string;
  RESEND_FROM_EMAIL: string;
  RESEND_REPLY_TO: string;
  GEMINI_API_KEY: string;
  CTS_ENABLED: string;
  CTS_URL: string;
  CTS_TIMEOUT: string;
  CTS_SYNC_INTERVAL: string;
  CTS_API_VERSION: string;
  CTS_RETRY_COUNT: string;
  CENTRAL_SETUP_URL: string;
  WEB_SETUP_TIER: string;
  CENTRAL_UPGRADE_SECRET: string;
  ALLOWED_ORIGINS: string;
  [key: string]: string;
}

function formatEnvLine(key: string, val?: string): string {
  const raw = val ?? '';
  if (!raw) return `${key}=`;
  if (/[\s#"']/.test(raw)) {
    return `${key}="${raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }
  return `${key}=${raw}`;
}

/**
 * Formats an environment variable dictionary into a standardized .env file string representation.
 */
export function formatEnvFile(
  envValues: EnvConfigurationValues,
  target: CloudflareEnvTarget = 'production'
): string {
  const effectiveAppEnv = envValues.APP_ENV || (target === 'production' ? 'production' : 'staging');
  const effectiveNodeEnv = envValues.NODE_ENV || 'production';

  const lines = [
    `# Ceylon Organics — Cloudflare Pages (${target === 'production' ? 'Production (main)' : 'Preview / Local .dev.vars'}) Environment`,
    formatEnvLine('APP_ENV', effectiveAppEnv),
    formatEnvLine('NODE_ENV', effectiveNodeEnv),
    '',
    '# JWT Session Secret (Fail-closed in production)',
    formatEnvLine('JWT_SECRET', envValues.JWT_SECRET),
    '',
    '# Super Admin Server Authentication',
    formatEnvLine('SUPERADMIN_EMAIL', envValues.SUPERADMIN_EMAIL),
    formatEnvLine('SUPERADMIN_PASSWORD', envValues.SUPERADMIN_PASSWORD),
    '',
    '# Merchant Admin, Staff & First Customer Credentials',
    formatEnvLine('MERCHANT_ADMIN_EMAIL', envValues.MERCHANT_ADMIN_EMAIL),
    formatEnvLine('MERCHANT_ADMIN_PASSWORD', envValues.MERCHANT_ADMIN_PASSWORD),
    formatEnvLine('MERCHANT_TENANT_ID', envValues.MERCHANT_TENANT_ID),
    formatEnvLine('STAFF_EMAIL', envValues.STAFF_EMAIL),
    formatEnvLine('STAFF_PASSWORD', envValues.STAFF_PASSWORD),
    formatEnvLine('CUSTOMER_EMAIL', envValues.CUSTOMER_EMAIL),
    formatEnvLine('CUSTOMER_PASSWORD', envValues.CUSTOMER_PASSWORD),
    '',
    '# Neon Database PostgreSQL URL (Auto-migrates & seeds on build)',
    formatEnvLine('NEON_DATABASE_URL', envValues.NEON_DATABASE_URL),
    formatEnvLine('ALLOW_STARTUP_MIGRATIONS', envValues.ALLOW_STARTUP_MIGRATIONS || 'false'),
    '',
    '# Cloudinary API Credentials',
    formatEnvLine('CLOUDINARY_CLOUD_NAME', envValues.CLOUDINARY_CLOUD_NAME),
    formatEnvLine('CLOUDINARY_API_KEY', envValues.CLOUDINARY_API_KEY),
    formatEnvLine('CLOUDINARY_API_SECRET', envValues.CLOUDINARY_API_SECRET),
    formatEnvLine('ALLOW_MOCK_CLOUDINARY', envValues.ALLOW_MOCK_CLOUDINARY || (target === 'preview' ? 'true' : 'false')),
    '',
    '# Resend Transactional Email API (Server Side Only)',
    formatEnvLine('RESEND_API_KEY', envValues.RESEND_API_KEY),
    formatEnvLine('RESEND_FROM_EMAIL', envValues.RESEND_FROM_EMAIL),
    formatEnvLine('RESEND_REPLY_TO', envValues.RESEND_REPLY_TO),
    '',
    '# Payment Provider Credentials (PayHere, WEBXPAY, Genie, Koko)',
    formatEnvLine('PAYHERE_MERCHANT_ID', envValues.PAYHERE_MERCHANT_ID),
    formatEnvLine('PAYHERE_MERCHANT_SECRET', envValues.PAYHERE_MERCHANT_SECRET),
    formatEnvLine('PAYHERE_WEBHOOK_SECRET', envValues.PAYHERE_WEBHOOK_SECRET),
    formatEnvLine('WEBXPAY_PUBLIC_KEY', envValues.WEBXPAY_PUBLIC_KEY),
    formatEnvLine('WEBXPAY_SECRET_KEY', envValues.WEBXPAY_SECRET_KEY),
    formatEnvLine('GENIE_API_KEY', envValues.GENIE_API_KEY),
    formatEnvLine('KOKO_MERCHANT_ID', envValues.KOKO_MERCHANT_ID),
    formatEnvLine('KOKO_SECRET_KEY', envValues.KOKO_SECRET_KEY),
    '',
    '# Gemini API Key (Server Side Only)',
    formatEnvLine('GEMINI_API_KEY', envValues.GEMINI_API_KEY),
    '',
    '# Central Translation Service (CTS) Integration',
    formatEnvLine('CTS_ENABLED', envValues.CTS_ENABLED || 'true'),
    formatEnvLine('CTS_URL', envValues.CTS_URL),
    formatEnvLine('CTS_TIMEOUT', envValues.CTS_TIMEOUT || '2000'),
    formatEnvLine('CTS_SYNC_INTERVAL', envValues.CTS_SYNC_INTERVAL || '86400'),
    formatEnvLine('CTS_API_VERSION', envValues.CTS_API_VERSION || 'v1'),
    formatEnvLine('CTS_RETRY_COUNT', envValues.CTS_RETRY_COUNT || '2'),
    '',
    '# Central Server Web Setup, Licensing & Origin Security',
    formatEnvLine('CENTRAL_SETUP_URL', envValues.CENTRAL_SETUP_URL),
    formatEnvLine('WEB_SETUP_TIER', envValues.WEB_SETUP_TIER || 'STANDARD'),
    formatEnvLine('CENTRAL_UPGRADE_SECRET', envValues.CENTRAL_UPGRADE_SECRET),
    formatEnvLine('ALLOWED_ORIGINS', envValues.ALLOWED_ORIGINS)
  ];

  return lines.join('\n');
}
