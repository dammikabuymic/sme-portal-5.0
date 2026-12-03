export interface SecretMetadata {
  key: string;
  category: 'Database' | 'Authentication' | 'Email & Notifications' | 'AI & Language' | 'Media & CDN' | 'Payments' | 'Logistics' | 'Security & Bot' | 'Central & SaaS';
  description: string;
  isSensitive: boolean;
  requiredInProduction: boolean;
  aliases?: string[];
}

export const KNOWN_SECRETS_SCHEMA: SecretMetadata[] = [
  // Database
  {
    key: 'NEON_DATABASE_URL',
    category: 'Database',
    description: 'PostgreSQL connection string for Neon Serverless database',
    isSensitive: true,
    requiredInProduction: true,
    aliases: ['DATABASE_URL', 'TARGET_DATABASE_URL']
  },
  // Authentication
  {
    key: 'JWT_SECRET',
    category: 'Authentication',
    description: 'Secret signing key for HS256 JWT edge session tokens',
    isSensitive: true,
    requiredInProduction: true
  },
  {
    key: 'SUPERADMIN_EMAIL',
    category: 'Authentication',
    description: 'Platform Super Administrator login email address',
    isSensitive: false,
    requiredInProduction: false,
    aliases: ['SUPER_ADMIN_EMAIL']
  },
  {
    key: 'SUPERADMIN_PASSWORD',
    category: 'Authentication',
    description: 'Authoritative Super Administrator initial access credential',
    isSensitive: true,
    requiredInProduction: false,
    aliases: ['SUPER_ADMIN_PASSWORD', 'SUPERADMIN_INITIAL_PASSWORD']
  },
  {
    key: 'MERCHANT_ADMIN_EMAIL',
    category: 'Authentication',
    description: 'Merchant Store Administrator login email address',
    isSensitive: false,
    requiredInProduction: false,
    aliases: ['ADMIN_EMAIL']
  },
  {
    key: 'MERCHANT_ADMIN_PASSWORD',
    category: 'Authentication',
    description: 'Merchant Store Administrator initial access credential',
    isSensitive: true,
    requiredInProduction: false,
    aliases: ['ADMIN_PASSWORD', 'MERCHANT_ADMIN_INITIAL_PASSWORD']
  },
  {
    key: 'STAFF_EMAIL',
    category: 'Authentication',
    description: 'Store Staff Member login email address override',
    isSensitive: false,
    requiredInProduction: false,
    aliases: ['MERCHANT_STAFF_EMAIL']
  },
  {
    key: 'STAFF_PASSWORD',
    category: 'Authentication',
    description: 'Store Staff Member initial access credential override',
    isSensitive: true,
    requiredInProduction: false,
    aliases: ['MERCHANT_STAFF_PASSWORD', 'STAFF_INITIAL_PASSWORD']
  },
  {
    key: 'CUSTOMER_EMAIL',
    category: 'Authentication',
    description: 'First testing Customer login email address override',
    isSensitive: false,
    requiredInProduction: false,
    aliases: ['TEST_CUSTOMER_EMAIL', 'FIRST_CUSTOMER_EMAIL']
  },
  {
    key: 'CUSTOMER_PASSWORD',
    category: 'Authentication',
    description: 'First testing Customer initial access credential override',
    isSensitive: true,
    requiredInProduction: false,
    aliases: ['TEST_CUSTOMER_PASSWORD', 'FIRST_CUSTOMER_PASSWORD', 'CUSTOMER_INITIAL_PASSWORD']
  },
  {
    key: 'MERCHANT_TENANT_ID',
    category: 'Authentication',
    description: 'Tenant identifier for merchant administrator scope',
    isSensitive: false,
    requiredInProduction: false,
    aliases: ['TENANT_ID']
  },
  // Media & CDN (Required in Phase 01 for protected bank-slip uploads & receipt delivery)
  {
    key: 'CLOUDINARY_CLOUD_NAME',
    category: 'Media & CDN',
    description: 'Cloudinary cloud namespace for image and media asset storage',
    isSensitive: false,
    requiredInProduction: true
  },
  {
    key: 'CLOUDINARY_API_KEY',
    category: 'Media & CDN',
    description: 'Cloudinary REST API key identifier',
    isSensitive: false,
    requiredInProduction: true
  },
  {
    key: 'CLOUDINARY_API_SECRET',
    category: 'Media & CDN',
    description: 'Cloudinary API secret key for media upload signatures',
    isSensitive: true,
    requiredInProduction: true
  },
  // Email & Notifications (Resend)
  {
    key: 'RESEND_API_KEY',
    category: 'Email & Notifications',
    description: 'Resend API key for server-side transactional, password reset, and admin email delivery',
    isSensitive: true,
    requiredInProduction: false,
    aliases: ['EMAIL_PROVIDER_KEY', 'RESEND_KEY']
  },
  {
    key: 'RESEND_FROM_EMAIL',
    category: 'Email & Notifications',
    description: 'Verified sender address (e.g. Store Support <noreply@yourdomain.com>) used for Resend emails',
    isSensitive: false,
    requiredInProduction: false,
    aliases: ['EMAIL_FROM', 'MAIL_FROM']
  },
  {
    key: 'RESEND_REPLY_TO',
    category: 'Email & Notifications',
    description: 'Default Reply-To email address for outgoing Resend communications',
    isSensitive: false,
    requiredInProduction: false
  },
  // AI & Translation
  {
    key: 'GEMINI_API_KEY',
    category: 'AI & Language',
    description: 'Google Gemini API key for server-side AI catalog localization',
    isSensitive: true,
    requiredInProduction: false
  },
  {
    key: 'CTS_ENABLED',
    category: 'AI & Language',
    description: 'Central Translation Service switch (true/false)',
    isSensitive: false,
    requiredInProduction: false
  },
  {
    key: 'CTS_URL',
    category: 'AI & Language',
    description: 'Central Translation Service gateway endpoint URL',
    isSensitive: false,
    requiredInProduction: false
  },
  {
    key: 'CTS_TIMEOUT',
    category: 'AI & Language',
    description: 'Timeout in milliseconds for CTS requests',
    isSensitive: false,
    requiredInProduction: false
  },
  {
    key: 'CTS_SYNC_INTERVAL',
    category: 'AI & Language',
    description: 'Background translation synchronization interval in seconds',
    isSensitive: false,
    requiredInProduction: false
  },
  // Payments
  {
    key: 'PAYHERE_MERCHANT_ID',
    category: 'Payments',
    description: 'PayHere Merchant ID for Sri Lankan LKR checkout processing',
    isSensitive: false,
    requiredInProduction: false,
    aliases: ['PAYHERE_SANDBOX_MERCHANT_ID']
  },
  {
    key: 'PAYHERE_MERCHANT_SECRET',
    category: 'Payments',
    description: 'PayHere merchant secret key for MD5 checkout and notify hash verification',
    isSensitive: true,
    requiredInProduction: false,
    aliases: ['PAYHERE_SECRET', 'PAYHERE_SANDBOX_SECRET']
  },
  {
    key: 'PAYHERE_WEBHOOK_SECRET',
    category: 'Payments',
    description: 'Dedicated secret key for PayHere webhook verification',
    isSensitive: true,
    requiredInProduction: false
  },
  {
    key: 'WEBXPAY_PUBLIC_KEY',
    category: 'Payments',
    description: 'WEBXPAY Gateway public identifier',
    isSensitive: false,
    requiredInProduction: false
  },
  {
    key: 'WEBXPAY_SECRET_KEY',
    category: 'Payments',
    description: 'WEBXPAY Gateway RSA/Secret signing key',
    isSensitive: true,
    requiredInProduction: false,
    aliases: ['WEBXPAY_SECRET']
  },
  {
    key: 'GENIE_API_KEY',
    category: 'Payments',
    description: 'Dialog Genie EzPay API authentication key',
    isSensitive: true,
    requiredInProduction: false,
    aliases: ['GENIE_SECRET']
  },
  {
    key: 'KOKO_MERCHANT_ID',
    category: 'Payments',
    description: 'Koko BNPL Merchant Identifier',
    isSensitive: false,
    requiredInProduction: false
  },
  {
    key: 'KOKO_SECRET_KEY',
    category: 'Payments',
    description: 'Koko BNPL HMAC secret key',
    isSensitive: true,
    requiredInProduction: false,
    aliases: ['KOKO_SECRET']
  },
  // Logistics
  {
    key: 'COURIER_API_KEY',
    category: 'Logistics',
    description: 'Courier dispatch integration API key',
    isSensitive: true,
    requiredInProduction: false
  },
  // Security & Bot
  {
    key: 'TURNSTILE_SECRET_KEY',
    category: 'Security & Bot',
    description: 'Cloudflare Turnstile bot verification secret key',
    isSensitive: true,
    requiredInProduction: false
  },
  {
    key: 'ALLOWED_ORIGINS',
    category: 'Security & Bot',
    description: 'Comma-delimited explicit CORS origin domain allowlist',
    isSensitive: false,
    requiredInProduction: false
  },
  // Central & SaaS
  {
    key: 'CENTRAL_SETUP_URL',
    category: 'Central & SaaS',
    description: 'Central licensing and provisioning orchestrator endpoint',
    isSensitive: false,
    requiredInProduction: false
  },
  {
    key: 'WEB_SETUP_TIER',
    category: 'Central & SaaS',
    description: 'Provisioned licensing tier (STANDARD, PRO, ENTERPRISE)',
    isSensitive: false,
    requiredInProduction: false
  },
  {
    key: 'CENTRAL_UPGRADE_SECRET',
    category: 'Central & SaaS',
    description: 'Secret authorization key for remote tier upgrade webhooks',
    isSensitive: true,
    requiredInProduction: false
  },
  {
    key: 'INSTALLATION_ID',
    category: 'Central & SaaS',
    description: 'Unique immutable installation identifier for this deployment',
    isSensitive: false,
    requiredInProduction: false
  }
];
