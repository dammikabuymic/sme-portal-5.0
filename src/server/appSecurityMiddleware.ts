import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { isProductionEnvironment } from './core/environment';
import { createRequestSecrets } from './core/secrets';
import { generateRequestId } from '../utils/idGenerator';

export function registerAppSecurityMiddleware(app: Hono): void {
  // Dynamic Cloudflare Pages context & Security Hardening Middleware (immutable per-request secrets)
  app.use('*', async (c, next) => {
    const requestSecrets = createRequestSecrets(c.env);
    c.set('requestSecrets' as never, requestSecrets as never);

    const reqId = c.req.header('X-Request-ID') || generateRequestId();
    c.header('X-Request-ID', reqId);
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'SAMEORIGIN');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    c.header('X-Permitted-Cross-Domain-Policies', 'none');
    const isProd = isProductionEnvironment(requestSecrets);
    const frameAncestors = (isProd && !requestSecrets.AIS_EMBED)
      ? (requestSecrets.ALLOWED_FRAME_ANCESTORS || "'self'")
      : "'self' https://aistudio.google.com https://ai.studio https://*.run.app";

    c.header(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self' 'unsafe-inline' https://accounts.google.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com; img-src 'self' data: blob: https://images.unsplash.com https://res.cloudinary.com https:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://*.neon.tech https://api.cloudinary.com https://generativelanguage.googleapis.com https://accounts.google.com https://*.run.app ws: wss:; frame-src 'self' blob: https://sandbox.payhere.lk https://www.payhere.lk https://www.google.com https://maps.google.com https://accounts.google.com; frame-ancestors ${frameAncestors};`
    );

    if (isProd && !requestSecrets.AIS_EMBED) {
      c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }

    return await next();
  });

  // Tightened Cross-Origin Resource Sharing (CORS) Middleware
  app.use('*', cors({
    origin: (origin, c) => {
      if (!origin) return null;
      try {
        const originUrl = new URL(origin);
        const host = originUrl.host.toLowerCase();
        const hostname = originUrl.hostname.toLowerCase();
        const reqSecrets = c?.get?.('requestSecrets' as never) || c?.env;

        // 1. Development & container preview environments: allow local and loopback
        const isProd = isProductionEnvironment(reqSecrets);
        if (!isProd && reqSecrets?.NODE_ENV !== 'production' && reqSecrets?.APP_ENV !== 'production') {
          return origin;
        }

        // 2. Google Cloud Run & AI Studio environments
        if (
          hostname.endsWith('.run.app') ||
          hostname === 'ai.studio' ||
          hostname.endsWith('.ai.studio') ||
          hostname.endsWith('.google.com') ||
          hostname.endsWith('.googleusercontent.com')
        ) {
          return origin;
        }

        // 3. Official store domains
        if (
          hostname === 'ceylonorganics.lk' ||
          hostname.endsWith('.ceylonorganics.lk')
        ) {
          return origin;
        }

        // 4. Localhost allowed ONLY in non-production environments
        if (!isProd && (hostname === 'localhost' || hostname === '127.0.0.1')) {
          return origin;
        }

        // 5. Same-origin check (exact request URL origin, reverse-proxy forwarded host, or .pages.dev preview host)
        try {
          if (c?.req?.url) {
            const reqUrlOrigin = new URL(c.req.url).origin.toLowerCase();
            if (origin.toLowerCase() === reqUrlOrigin) {
              return origin;
            }
          }
        } catch {}

        const reqHostHeader = (c?.req?.header('x-forwarded-host') || c?.req?.header('host') || '')
          .split(',')[0]
          .trim()
          .toLowerCase();
        const reqHostname = reqHostHeader ? reqHostHeader.split(':')[0] : '';
        if (reqHostHeader && (host === reqHostHeader || hostname === reqHostname)) {
          return origin;
        }

        // 6. Dedicated Cloudflare Pages deployment if configured via CF_PAGES_URL / VITE_APP_URL
        const appUrl =
          reqSecrets?.CF_PAGES_URL ||
          reqSecrets?.VITE_APP_URL ||
          reqSecrets?.PUBLIC_APP_URL ||
          process.env.CF_PAGES_URL ||
          process.env.VITE_APP_URL ||
          process.env.PUBLIC_APP_URL;
        if (appUrl) {
          try {
            const parsedApp = new URL(appUrl);
            const appHost = parsedApp.hostname.toLowerCase();
            if (
              appHost === hostname ||
              (appHost.endsWith('.pages.dev') && (hostname === appHost || hostname.endsWith('.' + appHost)))
            ) {
              return origin;
            }
          } catch {}
        }
        if (reqHostname.endsWith('.pages.dev') && (hostname === reqHostname || hostname.endsWith('.' + reqHostname))) {
          return origin;
        }

        // 7. Explicit environment allowlist
        const envOrigins = (reqSecrets?.ALLOWED_ORIGINS || process.env.ALLOWED_ORIGINS || '')
          .split(',')
          .map((o: string) => o.trim().toLowerCase())
          .filter(Boolean);
        if (envOrigins.includes(origin.toLowerCase()) || envOrigins.includes(host)) {
          return origin;
        }

        // 8. Unauthorized origin in production -> reject CORS
        return null;
      } catch {
        return null;
      }
    },
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: [
      'Content-Type',
      'Authorization',
      'X-Request-ID',
      'Idempotency-Key',
      'X-Webhook-Signature',
      'X-Signature',
      'x-tenant-id',
      'x-portal-scope',
      'X-Portal-Scope',
      'Accept',
      'Origin',
      'Cache-Control',
      'X-Requested-With'
    ],
    exposeHeaders: ['X-Request-ID', 'Content-Length'],
    credentials: true,
    maxAge: 86400,
  }));
}
