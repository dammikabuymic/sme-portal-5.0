/**
 * Edge-Compatible Runtime Environment Helper
 * Safely extracts environment variables from Cloudflare Pages request context (c.env)
 * with fallback to process.env in local Node development environments.
 */

import { createRequestSecrets } from '../server/core/secrets';
import { resolveAppEnvironment } from '../server/core/environment';

export interface AppRuntimeEnvironment {
  NEON_DATABASE_URL?: string;
  JWT_SECRET?: string;
  GEMINI_API_KEY?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  PAYHERE_MERCHANT_ID?: string;
  PAYHERE_MERCHANT_SECRET?: string;
  PAYHERE_SECRET?: string;
  PAYHERE_WEBHOOK_SECRET?: string;
  WEBXPAY_PUBLIC_KEY?: string;
  WEBXPAY_SECRET?: string;
  WEBXPAY_SECRET_KEY?: string;
  GENIE_SECRET?: string;
  GENIE_API_KEY?: string;
  KOKO_MERCHANT_ID?: string;
  KOKO_SECRET?: string;
  KOKO_SECRET_KEY?: string;
  COURIER_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  SUPERADMIN_EMAIL?: string;
  SUPERADMIN_PASSWORD?: string;
  MERCHANT_ADMIN_EMAIL?: string;
  MERCHANT_ADMIN_PASSWORD?: string;
  CUSTOMER_EMAIL?: string;
  CUSTOMER_PASSWORD?: string;
  MERCHANT_TENANT_ID?: string;
  ENVIRONMENT?: string;
}

export function getRuntimeEnv(c?: any): AppRuntimeEnvironment {
  const edgeEnv = c?.get?.('requestSecrets') || c?.env;
  const secrets = createRequestSecrets(edgeEnv);

  const payhereSecret = secrets.PAYHERE_MERCHANT_SECRET || secrets.PAYHERE_SECRET;
  const webxpaySecret = secrets.WEBXPAY_SECRET_KEY || secrets.WEBXPAY_SECRET;
  const genieSecret = secrets.GENIE_API_KEY || secrets.GENIE_SECRET;
  const kokoSecret = secrets.KOKO_SECRET_KEY || secrets.KOKO_SECRET;

  return {
    NEON_DATABASE_URL: secrets.NEON_DATABASE_URL || secrets.DATABASE_URL,
    JWT_SECRET: secrets.JWT_SECRET,
    GEMINI_API_KEY: secrets.GEMINI_API_KEY,
    CLOUDINARY_CLOUD_NAME: secrets.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: secrets.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: secrets.CLOUDINARY_API_SECRET,
    PAYHERE_MERCHANT_ID: secrets.PAYHERE_MERCHANT_ID || secrets.PAYHERE_SANDBOX_MERCHANT_ID,
    PAYHERE_MERCHANT_SECRET: payhereSecret,
    PAYHERE_SECRET: payhereSecret,
    PAYHERE_WEBHOOK_SECRET: secrets.PAYHERE_WEBHOOK_SECRET,
    WEBXPAY_PUBLIC_KEY: secrets.WEBXPAY_PUBLIC_KEY,
    WEBXPAY_SECRET: webxpaySecret,
    WEBXPAY_SECRET_KEY: webxpaySecret,
    GENIE_SECRET: genieSecret,
    GENIE_API_KEY: genieSecret,
    KOKO_MERCHANT_ID: secrets.KOKO_MERCHANT_ID,
    KOKO_SECRET: kokoSecret,
    KOKO_SECRET_KEY: kokoSecret,
    COURIER_API_KEY: secrets.COURIER_API_KEY,
    TURNSTILE_SECRET_KEY: secrets.TURNSTILE_SECRET_KEY,
    SUPERADMIN_EMAIL: secrets.SUPERADMIN_EMAIL,
    SUPERADMIN_PASSWORD: secrets.SUPERADMIN_PASSWORD,
    MERCHANT_ADMIN_EMAIL: secrets.MERCHANT_ADMIN_EMAIL,
    MERCHANT_ADMIN_PASSWORD: secrets.MERCHANT_ADMIN_PASSWORD,
    CUSTOMER_EMAIL: secrets.CUSTOMER_EMAIL,
    CUSTOMER_PASSWORD: secrets.CUSTOMER_PASSWORD,
    MERCHANT_TENANT_ID: secrets.MERCHANT_TENANT_ID || secrets.TENANT_ID,
    ENVIRONMENT: (edgeEnv?.ENVIRONMENT && String(edgeEnv.ENVIRONMENT)) || resolveAppEnvironment(secrets)
  };
}
