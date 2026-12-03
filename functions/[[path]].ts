import { handle } from 'hono/cloudflare-pages';
import app from '../src/server/app';
import { bindSecretsToProcessEnv } from '../src/server/core/secrets';

let edgeEnvBootBound = false;

export const onRequest = async (context: any) => {
  try {
    const url = new URL(context.request.url);

    // 1. Static asset bypass: Non-API requests pass directly to Cloudflare Pages static CDN
    if (!url.pathname.startsWith('/api')) {
      return context.next();
    }

    // 2. Bind edge environment secrets once per isolate boot and set edge runtime marker
    if (typeof process !== 'undefined' && process.env && !process.env.CF_PAGES) {
      process.env.CF_PAGES = '1';
    }
    if (!edgeEnvBootBound && context?.env) {
      bindSecretsToProcessEnv(context.env);
      edgeEnvBootBound = true;
    }

    // 3. Delegate to Hono application router (per-request secrets remain isolated via c.env; HTTP path never runs migrations)
    return await handle(app)(context);
  } catch (err: any) {
    console.error('[Cloudflare Pages Function Exception]:', err.message || err);
    return new Response(JSON.stringify({
      success: false,
      error: 'EDGE_FUNCTION_ERROR',
      message: 'An edge execution error occurred.'
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store, no-cache'
      }
    });
  }
};
