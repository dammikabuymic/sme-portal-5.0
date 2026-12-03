if (typeof process === 'undefined') {
  (globalThis as any).process = {
    env: {},
    release: { name: 'cloudflare' },
    cwd: () => '.'
  };
}

import { app, ensureDbInitialized } from './src/server/app';
import { readDatabase, writeDatabase } from './src/server/kernel';
import { TranslationQueue } from './src/translation/TranslationQueue';
import { TranslationSync } from './src/translation/TranslationSync';

const PORT = Number((typeof process !== 'undefined' && process.env?.PORT) || 3000);

// Background Jobs (Node.js runtime only - disabled on Edge & Serverless)
// Schema migrations are disabled by default during server startup unless ALLOW_STARTUP_MIGRATIONS=true
ensureDbInitialized(undefined, { invocationSource: 'startup' }).then(() => {
  const isEdgeOrServerless = Boolean(
    (typeof process !== 'undefined' && (process.env?.CF_PAGES || process.env?.VERCEL)) ||
    typeof (globalThis as any).WebSocketPair !== 'undefined' ||
    typeof (globalThis as any).EdgeRuntime !== 'undefined' ||
    (typeof process !== 'undefined' && process.release?.name === 'cloudflare')
  );

  if (!isEdgeOrServerless && typeof process !== 'undefined' && process.release?.name === 'node' && !process.env.CF_PAGES && process.env.NODE_ENV !== 'test') {
    setInterval(async () => {
      try {
        const db = readDatabase();
        await TranslationQueue.processQueue(db, () => writeDatabase(db));
      } catch (err: any) {
        // Translation submission resilient fallback
      }
    }, 30000);

    const syncInterval = Number(process.env.CTS_SYNC_INTERVAL || 86400) * 1000;
    setInterval(async () => {
      try {
        const db = readDatabase();
        await TranslationSync.dailySync(db, () => writeDatabase(db));
      } catch (err: any) {
        // Translation sync resilient fallback
      }
    }, syncInterval);

    setTimeout(async () => {
      try {
        const db = readDatabase();
        await TranslationSync.startupSync(db, () => writeDatabase(db));
      } catch (err: any) {
        // Startup sync resilient fallback
      }
    }, 5000);

    // Hourly 7-day bank slip retention purge & stale orphan upload cleaner (Node runtime only)
    setInterval(async () => {
      try {
        const { processEligibleReceiptCleanups, processExpiredOrphanUploads } = await import('./src/server/services/receiptRetentionService');
        await processEligibleReceiptCleanups();
        await processExpiredOrphanUploads();
      } catch (err: any) {
        // Retention job resilient fallback
      }
    }, 3600 * 1000);
  }
}).catch(err => {
  console.error('[Ceylon Organics] Background DB init error:', err);
});

// Vite Dev Server / Static Serve Integration for Node.js
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' ||
    (typeof __filename !== 'undefined' && __filename.includes('server.cjs')) ||
    (typeof process !== 'undefined' && Array.isArray(process.argv) && process.argv.some(arg => arg.includes('server.cjs')));

  if (typeof process !== 'undefined' && !process.env.CF_PAGES && process.env.NODE_ENV !== 'test') {
    try {
      const { getRequestListener } = await import('@hono/node-server');
      const http = await import('node:http');
      const path = await import('node:path');
      const fs = await import('node:fs');

      const honoListener = getRequestListener(app.fetch);

      let vite: any = null;
      if (!isProd) {
        const { createServer: createViteServer } = await import('vite');
        vite = await createViteServer({
          server: { middlewareMode: true, hmr: false, allowedHosts: true },
          appType: 'spa',
        });
      }

      const server = http.createServer((req, res) => {
        const url = req.url || '/';
        let pathname = url;
        try {
          pathname = new URL(url, 'http://localhost').pathname.replace(/^\/+/, '/');
        } catch {}

        // 1. All API routes are handled by Hono
        if (pathname === '/api' || pathname.startsWith('/api/')) {
          Promise.resolve(honoListener(req, res)).catch((err: any) => {
            if (!res.headersSent) {
              res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ success: false, error: 'API_HANDLER_ERROR', message: err?.message || 'Internal Server Error' }));
            }
          });
          return;
        }

        // 2. In development, let Vite serve assets and inject the SPA
        if (!isProd && vite) {
          return vite.middlewares(req, res, async () => {
            try {
              const indexPath = path.resolve(process.cwd(), 'index.html');
              if (fs.existsSync(indexPath)) {
                let html = fs.readFileSync(indexPath, 'utf-8');
                html = await vite.transformIndexHtml(url, html);
                res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                return res.end(html);
              }
            } catch (err: any) {
              vite.ssrFixStacktrace?.(err);
              console.error('[Vite HTML Transform Error]:', err);
            }
            return honoListener(req, res);
          });
        }

        // 3. In production, serve static files from dist
        if (isProd) {
          const distPath = path.resolve(process.cwd(), 'dist');
          const cleanUrl = url.split('?')[0];
          const filePath = path.join(distPath, cleanUrl === '/' ? 'index.html' : cleanUrl);

          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            const ext = path.extname(filePath).toLowerCase();
            const mimeTypes: Record<string, string> = {
              '.html': 'text/html; charset=utf-8',
              '.js': 'application/javascript; charset=utf-8',
              '.css': 'text/css; charset=utf-8',
              '.json': 'application/json; charset=utf-8',
              '.png': 'image/png',
              '.jpg': 'image/jpeg',
              '.jpeg': 'image/jpeg',
              '.svg': 'image/svg+xml',
              '.ico': 'image/x-icon',
              '.woff': 'font/woff',
              '.woff2': 'font/woff2'
            };
            res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
            return fs.createReadStream(filePath).pipe(res);
          }

          // SPA fallback to dist/index.html
          const indexPath = path.join(distPath, 'index.html');
          if (fs.existsSync(indexPath)) {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            return fs.createReadStream(indexPath).pipe(res);
          }
        }

        return honoListener(req, res);
      });

      server.on('error', (err: any) => {
        console.error('[Ceylon Organics] Server error:', err.message);
      });

      server.listen(PORT, '0.0.0.0', () => {
        console.log(`[Ceylon Organics] Server listening on http://0.0.0.0:${PORT}`);
        console.log(`  ➜  Local:   http://localhost:${PORT}/`);
        console.log(`  ➜  Network: http://0.0.0.0:${PORT}/`);
      });
    } catch (err: any) {
      console.error('[Node Server] Failed to serve:', err.message);
    }
  }
}

const isEdgeRuntime = Boolean(
  (typeof process !== 'undefined' && (process.env?.CF_PAGES || process.env?.VERCEL)) ||
  typeof (globalThis as any).WebSocketPair !== 'undefined' ||
  typeof (globalThis as any).EdgeRuntime !== 'undefined' ||
  (typeof process !== 'undefined' && process.release?.name === 'cloudflare')
);

if (!isEdgeRuntime && typeof process !== 'undefined' && process.release?.name === 'node' && !process.env.CF_PAGES && process.env.NODE_ENV !== 'test') {
  startServer();
}

export { app, ensureDbInitialized };
export default app;
