import { createRequestSecrets } from '../core/secrets';

const PLACEHOLDER_MARKERS = new Set([
  'mock',
  'placeholder',
  'changeme',
  'replace_me',
  'your_resend_api_key',
  're_xxxxxxxxx',
  're_test_placeholder'
]);

const EMAIL_RE = /^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]+$/;

export function isValidEmailAddress(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length > 254 || /[\r\n]/.test(trimmed)) return false;
  return EMAIL_RE.test(trimmed);
}

export function readResendConfig(contextEnv?: any): {
  apiKey: string;
  fromEmail: string;
  replyTo: string;
  isConfigured: boolean;
  hasCustomSender: boolean;
} {
  const env = createRequestSecrets(contextEnv);
  const rawKey = String(env.RESEND_API_KEY || env.EMAIL_PROVIDER_KEY || env.RESEND_KEY || '').trim();
  const lowerKey = rawKey.toLowerCase();
  const isConfigured =
    rawKey.length >= 8 &&
    !PLACEHOLDER_MARKERS.has(lowerKey) &&
    !lowerKey.startsWith('mock_') &&
    !lowerKey.startsWith('your_');

  const rawFrom = String(env.RESEND_FROM_EMAIL || env.EMAIL_FROM || env.MAIL_FROM || '').trim();
  const hasCustomSender = Boolean(rawFrom && !rawFrom.toLowerCase().includes('onboarding@resend.dev'));
  const fromEmail = rawFrom || 'Platform Notifications <onboarding@resend.dev>';
  const replyTo = String(env.RESEND_REPLY_TO || '').trim();

  return {
    apiKey: rawKey,
    fromEmail,
    replyTo,
    isConfigured,
    hasCustomSender
  };
}

export function sanitizeEmailTagValue(v: string): string {
  return String(v || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64) || 'general';
}

export function formatEmailFromHeader(configuredFrom: string, fromName?: string): string {
  if (!fromName || configuredFrom.includes('<')) {
    return configuredFrom;
  }
  const cleanName = fromName.replace(/[\r\n<>"]/g, '').trim();
  return cleanName ? `${cleanName} <${configuredFrom}>` : configuredFrom;
}
