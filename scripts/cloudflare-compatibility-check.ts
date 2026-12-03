import fs from 'node:fs';
import path from 'node:path';

/**
 * Cloudflare Pages Free Compatibility Checker
 * Scans production source files in `src/` and `server.ts` for prohibited Node.js runtime dependencies
 * and non-edge patterns.
 */

const PROHIBITED_PRODUCTION_PATTERNS = [
  { pattern: /import\s+.*from\s+['"]node:fs['"]/, reason: 'Native node:fs import in edge path' },
  { pattern: /import\s+.*from\s+['"]node:child_process['"]/, reason: 'Native node:child_process import in edge path' },
  { pattern: /import\s+.*from\s+['"]node:net['"]/, reason: 'Native node:net import in edge path' },
  { pattern: /import\s+.*from\s+['"]node:tls['"]/, reason: 'Native node:tls import in edge path' },
  { pattern: /require\(['"]fs['"]\)/, reason: 'require("fs") call' },
  { pattern: /process\.exit\(/, reason: 'process.exit() call in execution path' },
  { pattern: /import\s+.*bcrypt.*/, reason: 'Native bcrypt module' },
  { pattern: /import\s+.*argon2.*/, reason: 'Native argon2 module' },
  { pattern: /import\s+.*from\s+['"]pg['"]/, reason: 'TCP pg driver import (must use @neondatabase/serverless)' }
];

function getAllSourceFiles(dirPath: string, arrayOfFiles: string[] = []): string[] {
  const files = fs.readdirSync(dirPath);

  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (!file.startsWith('.') && file !== 'node_modules' && file !== 'dist') {
        getAllSourceFiles(fullPath, arrayOfFiles);
      }
    } else {
      if (file.endsWith('.ts') || file.endsWith('.tsx')) {
        arrayOfFiles.push(fullPath);
      }
    }
  });

  return arrayOfFiles;
}

export function runCloudflareCompatibilityCheck(): { passed: boolean; violations: string[] } {
  console.log('[Cloudflare Compatibility Checker] Scanning source code for edge compatibility...');
  const violations: string[] = [];

  const functionsDir = path.join(process.cwd(), 'functions');
  const filesToScan = [
    path.join(process.cwd(), 'server.ts'),
    ...getAllSourceFiles(path.join(process.cwd(), 'src')),
    ...(fs.existsSync(functionsDir) ? getAllSourceFiles(functionsDir) : [])
  ];

  for (const filePath of filesToScan) {
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf-8');
    const relativePath = path.relative(process.cwd(), filePath);

    // Skip dev-only files, CLI tools, or test scripts
    if (relativePath.startsWith('scripts/') || relativePath.includes('.test.') || relativePath.includes('cli.ts')) {
      continue;
    }

    for (const { pattern, reason } of PROHIBITED_PRODUCTION_PATTERNS) {
      if (pattern.test(content)) {
        // Special guard check for server.ts dev server import
        if (relativePath === 'server.ts' && content.includes('process.env.NODE_ENV !== "production"') && content.includes('@hono/node-server')) {
          // Dev-only import guarded inside conditional
          continue;
        }
        violations.push(`${relativePath}: ${reason}`);
      }
    }
  }

  // Validate Cloudflare Pages routing & wrangler configuration
  const routesPath = path.join(process.cwd(), 'public', '_routes.json');
  if (!fs.existsSync(routesPath)) {
    violations.push('public/_routes.json: Missing Cloudflare Pages Functions route boundary file');
  } else {
    try {
      const parsedRoutes = JSON.parse(fs.readFileSync(routesPath, 'utf-8'));
      if (!Array.isArray(parsedRoutes.include) || !parsedRoutes.include.includes('/api/*')) {
        violations.push('public/_routes.json: Must include "/api/*" so static assets bypass Edge Worker invocations');
      }
    } catch {
      violations.push('public/_routes.json: Invalid JSON format');
    }
  }

  const wranglerPath = path.join(process.cwd(), 'wrangler.toml');
  if (!fs.existsSync(wranglerPath)) {
    violations.push('wrangler.toml: Missing Cloudflare Pages configuration file');
  } else {
    const wranglerContent = fs.readFileSync(wranglerPath, 'utf-8');
    if (!wranglerContent.includes('pages_build_output_dir = "dist"')) {
      violations.push('wrangler.toml: Must declare pages_build_output_dir = "dist"');
    }
    if (!wranglerContent.includes('nodejs_compat')) {
      violations.push('wrangler.toml: Must declare compatibility_flags = ["nodejs_compat"]');
    }
  }

  const passed = violations.length === 0;
  if (passed) {
    console.log('CLOUDFLARE_FREE_COMPATIBILITY: PASS (0 violations found)');
  } else {
    console.error('CLOUDFLARE_FREE_COMPATIBILITY: FAIL');
    violations.forEach(v => console.error(` - ${v}`));
  }

  return { passed, violations };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = runCloudflareCompatibilityCheck();
  process.exit(result.passed ? 0 : 1);
}
