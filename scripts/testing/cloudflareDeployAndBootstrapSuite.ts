import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import { createRequestSecrets } from '../../src/server/core/secrets';
import { formatEnvFile } from '../../src/components/admin/super/envFormatter';
import {
  createDefaultEnvValues,
  formatWranglerBulkJson,
  parseEnvImportPayload
} from '../../src/components/admin/super/envImportParser';
import { convertEnvTextForCloudflare } from '../cloudflare-env-tools';
import { runBuildDatabaseBootstrap } from '../cloudflare-db-bootstrap';
import { REQUIRED_SCHEMA_VERSION } from '../../src/server/database/migrations';
import {
  isUseNeon,
  setUseNeon,
  getNeonSql,
  setNeonSql
} from '../../src/server/kernel';

function createHealthyInspectMockSql(version: string = REQUIRED_SCHEMA_VERSION) {
  return async (strings: TemplateStringsArray) => {
    const text = strings.join(' ').toLowerCase();
    if (text.includes('select 1')) return [{ ping: 1 }];
    if (text.includes('from schema_migrations')) {
      return [{ id: 1, version, name: `migration_${version}`, executed_at: new Date().toISOString(), checksum: 'chk', execution_time_ms: 1 }];
    }
    if (text.includes('from users') && text.includes('is_active')) return [{ is_active: true }];
    return [];
  };
}

export async function runCloudflareDeployAndBootstrapSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  // 1. Verify .env / .dev.vars / JSON import & Cloudflare Production/Preview export formatting
  await test('CF-DEPLOY-1: .env / .dev.vars / JSON import parses URLs, aliases, and Production vs Preview targets cleanly', () => {
    const sampleProdEnv = [
      '# Production Cloudflare setup',
      'APP_ENV=production',
      'export JWT_SECRET="SuperHighEntropyProductionJwtKey2026!#$"',
      'DATABASE_URL=postgresql://admin:P@ss=word123@ep-prod-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require',
      'MERCHANT_ADMIN_EMAIL=admin@ceylonorganics.com',
      'RESEND_API_KEY=re_prod_key_999',
      'UNKNOWN_TRACKING_VAR=ignore_me'
    ].join('\n');

    const parsedProd = parseEnvImportPayload(sampleProdEnv);
    assert.strictEqual(parsedProd.format, 'dotenv');
    assert.strictEqual(parsedProd.detectedTarget, 'production');
    assert.strictEqual(
      parsedProd.values.NEON_DATABASE_URL,
      'postgresql://admin:P@ss=word123@ep-prod-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require',
      'Must preserve = signs inside query parameters and resolve DATABASE_URL alias'
    );
    assert.strictEqual(parsedProd.values.JWT_SECRET, 'SuperHighEntropyProductionJwtKey2026!#$');
    assert.strictEqual(parsedProd.values.MERCHANT_ADMIN_EMAIL, 'admin@ceylonorganics.com');
    assert.strictEqual(parsedProd.values.RESEND_API_KEY, 're_prod_key_999');
    assert.ok(parsedProd.unknownKeys.includes('UNKNOWN_TRACKING_VAR'));

    // Preview JSON payload
    const previewJson = JSON.stringify({
      vars: {
        APP_ENV: 'staging',
        NEON_DATABASE_URL: 'postgresql://preview:pass@ep-preview.neon.tech/previewdb?sslmode=require',
        ALLOW_MOCK_CLOUDINARY: 'true',
        JWT_SECRET: 'PreviewBranchJwtSigningSecretKey2026!'
      }
    });
    const parsedPreview = parseEnvImportPayload(previewJson);
    assert.strictEqual(parsedPreview.format, 'json');
    assert.strictEqual(parsedPreview.detectedTarget, 'preview');
    assert.strictEqual(parsedPreview.values.ALLOW_MOCK_CLOUDINARY, 'true');

    // Formatted .env & wrangler bulk JSON round-trip cleanly
    const prodDefaults = { ...createDefaultEnvValues('production'), ...parsedProd.values };
    const formattedEnv = formatEnvFile(prodDefaults, 'production');
    assert.ok(formattedEnv.includes('APP_ENV=production'));
    assert.ok(formattedEnv.includes('NEON_DATABASE_URL=postgresql://admin:P@ss=word123@ep-prod-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require'));

    const wranglerJson = formatWranglerBulkJson(prodDefaults, 'production');
    const parsedWrangler = JSON.parse(wranglerJson);
    assert.strictEqual(parsedWrangler.APP_ENV, 'production');
    assert.strictEqual(parsedWrangler.RESEND_API_KEY, 're_prod_key_999');

    const cliConverted = convertEnvTextForCloudflare(sampleProdEnv, { format: 'json' });
    assert.strictEqual(cliConverted.target, 'production');
    assert.ok(cliConverted.importedKeys.includes('NEON_DATABASE_URL'));
  });

  // 2. Verify build-time DB bootstrap skips safely without DB URL or on SKIP flag, and auto-migrates + seeds a new DB URL
  await test('CF-DEPLOY-2: Build DB bootstrap skips safely when unset and auto-migrates + seeds when new DB URL is configured', async () => {
    const skipUnset = await runBuildDatabaseBootstrap({ env: {} });
    assert.strictEqual(skipUnset.executed, false);
    assert.strictEqual(skipUnset.skippedReason, 'NO_DATABASE_URL_CONFIGURED');

    const skipPlaceholder = await runBuildDatabaseBootstrap({
      env: { NEON_DATABASE_URL: 'postgresql://user:pass@ep-example.us-east-2.aws.neon.tech/neondb' }
    });
    assert.strictEqual(skipPlaceholder.executed, false);
    assert.strictEqual(skipPlaceholder.skippedReason, 'PLACEHOLDER_DATABASE_URL');

    const skipFlag = await runBuildDatabaseBootstrap({
      env: {
        NEON_DATABASE_URL: 'postgresql://real:pass@ep-real.neon.tech/neondb',
        SKIP_DB_BOOTSTRAP_ON_BUILD: 'true'
      }
    });
    assert.strictEqual(skipFlag.executed, false);
    assert.strictEqual(skipFlag.skippedReason, 'SKIP_DB_BOOTSTRAP_ON_BUILD_ENABLED');

    let migrateCalls = 0;
    let seedCalls = 0;
    let iamCalls = 0;
    let poolEnded = false;

    const okResult = await runBuildDatabaseBootstrap({
      env: {
        NEON_DATABASE_URL: 'postgresql://newuser:secret@ep-fresh-db.us-east-2.aws.neon.tech/neondb?sslmode=require',
        MERCHANT_ADMIN_EMAIL: 'admin@ceylonorganics.com'
      },
      createSqlFn: () => async () => [],
      createPoolFn: () => ({
        end: async () => {
          poolEnded = true;
        }
      }),
      runMigrationsFn: async () => {
        migrateCalls++;
        return { applied: 39, currentVersion: REQUIRED_SCHEMA_VERSION, totalApplied: 39 } as any;
      },
      seedFn: async (_sql, _initialDb, opts) => {
        seedCalls++;
        assert.strictEqual(opts?.force, false, 'Build bootstrap must use non-destructive idempotent seeding (force=false)');
        assert.strictEqual(opts?.schemaUpToDate, true);
        return { skipped: false, reason: 'seeded_initial_tables' } as any;
      },
      syncIamFn: async () => {
        iamCalls++;
      }
    });

    assert.strictEqual(okResult.executed, true);
    assert.strictEqual(okResult.appliedMigrations, 39);
    assert.strictEqual(okResult.currentVersion, REQUIRED_SCHEMA_VERSION);
    assert.strictEqual(okResult.seeded, true);
    assert.strictEqual(migrateCalls, 1);
    assert.strictEqual(seedCalls, 1);
    assert.strictEqual(iamCalls, 1);
    assert.strictEqual(poolEnded, true);
  });

  // 3. Verify POST /api/v1/db/inspect-target enforces SuperAdmin auth, rejects invalid URLs, and masks credentials
  await test('CF-DEPLOY-3: POST /api/v1/db/inspect-target enforces SuperAdmin RBAC and contains zero DDL/DML migration calls', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    try {
      const diagSource = fs.readFileSync(
        path.resolve(process.cwd(), 'src/server/modules/database/databaseDiagnosticsRoutes.ts'),
        'utf8'
      );
      assert.strictEqual(
        /\brunMigrations\b/.test(diagSource),
        false,
        'databaseDiagnosticsRoutes.ts must never invoke runMigrations from HTTP handlers'
      );

      setNeonSql(createHealthyInspectMockSql(REQUIRED_SCHEMA_VERSION));
      setUseNeon(true);

      const app = createApp({
        initDb: async () => {
          setNeonSql(createHealthyInspectMockSql(REQUIRED_SCHEMA_VERSION));
          setUseNeon(true);
        }
      });
      const env = createRequestSecrets({
        APP_ENV: 'production',
        JWT_SECRET: 'CloudflareInspectTargetJwtSecretKey2026!!'
      });

      const unauth = await app.request(
        '/api/v1/db/inspect-target',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ databaseUrl: 'postgresql://u:p@ep-test.neon.tech/db' })
        },
        env
      );
      assert.strictEqual(unauth.status, 401);

      const merchantToken = await EdgeAuthService.generateToken(
        { id: 'USR-ADM-0002', email: 'admin@ceylonorganics.com', role: 'MerchantAdmin', tenantId: 'TNT-DEF-001', mustChangePassword: false },
        env
      );
      const forbidden = await app.request(
        '/api/v1/db/inspect-target',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${merchantToken}`
          },
          body: JSON.stringify({ databaseUrl: 'postgresql://u:p@ep-test.neon.tech/db' })
        },
        env
      );
      assert.strictEqual(forbidden.status, 403);

      const superToken = await EdgeAuthService.generateToken(
        { id: 'USR-SYS-0001', email: 'superadmin@ceylonorganics.com', role: 'SuperAdmin', mustChangePassword: false },
        env
      );
      const invalidUrlRes = await app.request(
        '/api/v1/db/inspect-target',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${superToken}`
          },
          body: JSON.stringify({ databaseUrl: 'mysql://invalid-protocol/db' })
        },
        env
      );
      assert.strictEqual(invalidUrlRes.status, 400);
      const invalidBody: any = await invalidUrlRes.json();
      assert.strictEqual(invalidBody.code, 'INVALID_DATABASE_URL');
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  // 4. Verify Cloudflare Pages build scripts, dependencies, and config files are properly configured
  await test('CF-DEPLOY-4: package.json build & build:page and Cloudflare Pages config files are aligned', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
    assert.ok(pkg.scripts.build.includes('vite build') && pkg.scripts.build.includes('cloudflare-db-bootstrap.ts'));
    assert.ok(pkg.scripts['build:page'].includes('vite build') && pkg.scripts['build:page'].includes('cloudflare-db-bootstrap.ts'));
    assert.ok(pkg.scripts['cf:check']);

    for (const buildPkg of ['vite', '@vitejs/plugin-react', '@tailwindcss/vite', 'tailwindcss', 'tsx', 'esbuild', 'typescript']) {
      assert.ok(
        pkg.dependencies?.[buildPkg],
        `${buildPkg} must be in dependencies so Cloudflare Pages installs with NODE_ENV=production do not skip it`
      );
    }

    const routes = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'public/_routes.json'), 'utf8'));
    assert.ok(Array.isArray(routes.include) && routes.include.includes('/api/*'));

    const wrangler = fs.readFileSync(path.resolve(process.cwd(), 'wrangler.toml'), 'utf8');
    assert.ok(wrangler.includes('pages_build_output_dir = "dist"'));
    assert.ok(wrangler.includes('nodejs_compat'));
  });

  // 5. Verify real build-time DB bootstrap overwrites factory default passwords across all 4 roles even with stale flags/fingerprints/roles
  await test('CF-DEPLOY-5: Build DB bootstrap overwrites factory defaults with env secrets across all 4 roles and surfaces IAM errors', async () => {
    const { IAMService, resetEnvOverrideCache } = await import('../../src/server/services/iamService');
    const { sha256Hex } = await import('../../src/server/services/iam/iamEnvOverrideSpecs');
    resetEnvOverrideCache();

    const targetEnv: Record<string, string> = {
      NEON_DATABASE_URL: 'postgresql://realuser:realpass@ep-build-test.us-east-2.aws.neon.tech/neondb?sslmode=require',
      SUPERADMIN_EMAIL: 'superadmin@ceylonorganics.com',
      SUPERADMIN_PASSWORD: 'BuildSuperSecret#2026!',
      MERCHANT_ADMIN_EMAIL: 'admin@ceylonorganics.com',
      MERCHANT_ADMIN_PASSWORD: 'BuildAdminSecret#2026!',
      STAFF_EMAIL: 'staff@ceylonorganics.com',
      MERCHANT_STAFF_PASSWORD: 'BuildStaffSecret#2026!',
      CUSTOMER_EMAIL: 'anura@example.com',
      CUSTOMER_PASSWORD: 'BuildCustSecret#2026!'
    };

    const usersTable: any[] = [
      {
        id: 'USR-SYS-0001',
        tenant_id: 'system',
        email: 'superadmin@ceylonorganics.com',
        name: 'Super Admin',
        role: 'SuperAdmin',
        password_hash: await IAMService.hashPassword('SuperAdmin@2026!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-ADM-0002',
        tenant_id: 'default-tenant',
        email: 'admin@ceylonorganics.com',
        name: 'Store Admin',
        role: 'Admin', // legacy role name
        password_hash: await IAMService.hashPassword('Admin@2026!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-STF-0003',
        tenant_id: 'default-tenant',
        email: 'staff@ceylonorganics.com',
        name: 'Store Staff',
        role: 'Staff',
        password_hash: await IAMService.hashPassword('Staff@2026!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-CST-0004',
        tenant_id: 'default-tenant',
        email: 'anura@example.com',
        name: 'Anura Wijesinghe',
        role: 'Customer',
        password_hash: await IAMService.hashPassword('Customer@2026!'),
        must_change_password: false,
        is_active: true
      }
    ];

    // Seed stale fingerprints matching targetEnv even though DB still holds factory default hashes
    const sysConfig = new Map<string, string>();
    const staleSpecs = [
      ['ENV_OVERRIDE_FP_SUPERADMIN', 'SUPERADMIN', 'superadmin@ceylonorganics.com', 'BuildSuperSecret#2026!'],
      ['ENV_OVERRIDE_FP_MERCHANT_ADMIN', 'MERCHANT_ADMIN', 'admin@ceylonorganics.com', 'BuildAdminSecret#2026!'],
      ['ENV_OVERRIDE_FP_STAFF', 'STAFF', 'staff@ceylonorganics.com', 'BuildStaffSecret#2026!'],
      ['ENV_OVERRIDE_FP_FIRST_CUSTOMER', 'FIRST_CUSTOMER', 'anura@example.com', 'BuildCustSecret#2026!']
    ];
    for (const [cfgKey, specKey, em, pw] of staleSpecs) {
      sysConfig.set(cfgKey, await sha256Hex(`v1|${specKey}|${em}|P:${pw}`));
    }

    const pgSql: any = async (strings: TemplateStringsArray, ...values: any[]) => {
      const text = strings.join(' ? ').replace(/\s+/g, ' ').trim().toLowerCase();
      if (text.includes('from information_schema.tables')) {
        return [{ table_name: 'users' }, { table_name: 'system_configuration' }, { table_name: 'customers' }];
      }
      if (text.includes('from system_configuration') && text.includes('config_key = any')) {
        const keys: string[] = Array.isArray(values[0]) ? values[0] : [];
        return keys.filter((k) => sysConfig.has(k)).map((k) => ({ config_key: k, config_value: sysConfig.get(k) }));
      }
      if (text.startsWith('insert into system_configuration')) {
        sysConfig.set(String(values[1]), String(values[2]));
        return [];
      }
      if (text.includes('from password_history')) {
        return [];
      }
      if (text.includes('from users') && text.includes("lower(trim(role)) = 'superadmin'")) {
        return usersTable.filter((u) => String(u.role || '').trim().toLowerCase() === 'superadmin');
      }
      if (text.includes('from users') && text.includes("lower(trim(role)) in ('merchantadmin', 'admin')")) {
        const aliases = (Array.isArray(values[0]) ? values[0] : values).map((v: any) => String(v || '').toLowerCase());
        return usersTable.filter(
          (u) =>
            ['merchantadmin', 'admin'].includes(String(u.role || '').trim().toLowerCase()) &&
            aliases.includes(String(u.tenant_id || '').toLowerCase())
        );
      }
      if (text.includes('from users') && text.includes('= any')) {
        const flat = values.flat().map((v: any) => String(v || '').toLowerCase());
        return usersTable.filter((u) => flat.includes(u.id.toLowerCase()) || flat.includes(u.email.toLowerCase()));
      }
      if (text.includes('from users') && text.includes('where coalesce(is_active')) {
        return usersTable.filter((u) => u.is_active && u.must_change_password === false);
      }
      if (text.startsWith('delete from users where id = ?')) {
        const id = String(values[0]);
        const idx = usersTable.findIndex((u) => u.id === id);
        if (idx >= 0) usersTable.splice(idx, 1);
        return [];
      }
      if (text.startsWith('update users set email = ?')) {
        const id = String(values[values.length - 1]);
        const row = usersTable.find((u) => u.id === id);
        if (row) {
          row.email = String(values[0]).toLowerCase();
          row.role = values[1];
          row.password_hash = values[2];
          row.must_change_password = Boolean(values[3]);
          if (values.length >= 6 && text.includes('tenant_id = ?')) {
            row.tenant_id = values[4];
          }
          row.is_active = true;
        }
        return [];
      }
      if (text.startsWith('update users set must_change_password = true')) {
        const id = String(values[0]);
        const row = usersTable.find((u) => u.id === id);
        if (row) row.must_change_password = true;
        return [];
      }
      if (text.includes('from customers')) return [];
      if (text.startsWith('insert into customers')) return [];
      return [];
    };

    const bootRes = await runBuildDatabaseBootstrap({
      env: targetEnv,
      createSqlFn: () => pgSql,
      createPoolFn: () => ({ end: async () => {} }),
      runMigrationsFn: async () => ({ applied: 0, currentVersion: REQUIRED_SCHEMA_VERSION, totalApplied: 39 } as any),
      seedFn: async () => ({ skipped: true, reason: 'already_seeded' } as any)
    });

    assert.strictEqual(bootRes.executed, true);
    assert.deepStrictEqual(
      (bootRes.iamSyncedSpecs || []).slice().sort(),
      ['FIRST_CUSTOMER', 'MERCHANT_ADMIN', 'STAFF', 'SUPERADMIN']
    );

    const checks = [
      ['superadmin@ceylonorganics.com', 'SuperAdmin', 'BuildSuperSecret#2026!', 'SuperAdmin@2026!'],
      ['admin@ceylonorganics.com', 'MerchantAdmin', 'BuildAdminSecret#2026!', 'Admin@2026!'],
      ['staff@ceylonorganics.com', 'Staff', 'BuildStaffSecret#2026!', 'Staff@2026!'],
      ['anura@example.com', 'Customer', 'BuildCustSecret#2026!', 'Customer@2026!']
    ];
    for (const [email, expectedRole, envPass, defaultPass] of checks) {
      const row = usersTable.find((u) => u.email === email);
      assert.ok(row, `${email} must exist in users table`);
      assert.strictEqual(row.role, expectedRole, `${email} role must be normalized to ${expectedRole}`);
      assert.strictEqual(row.must_change_password, true, `${email} must require first-login password change`);
      assert.strictEqual(await IAMService.verifyPassword(envPass, row.password_hash), true, `${email} must accept build env secret`);
      assert.strictEqual(await IAMService.verifyPassword(defaultPass, row.password_hash), false, `${email} must reject overwritten factory default`);
    }

    // Verify runBuildDatabaseBootstrap fails closed if IAM sync throws an unexpected error
    await assert.rejects(
      () =>
        runBuildDatabaseBootstrap({
          env: targetEnv,
          createSqlFn: () => pgSql,
          createPoolFn: () => ({ end: async () => {} }),
          runMigrationsFn: async () => ({ applied: 0, currentVersion: REQUIRED_SCHEMA_VERSION, totalApplied: 39 } as any),
          seedFn: async () => ({ skipped: true, reason: 'already_seeded' } as any),
          syncIamFn: async () => {
            throw new Error('DB_WRITE_DENIED');
          }
        }),
      /DB_WRITE_DENIED/
    );
    resetEnvOverrideCache();
  });

  // 6. Verify build-time env secrets overwrite pre-existing custom-email & legacy admin/superadmin/staff/customer credentials,
  // disable/delete old credentials, enforce password change on first login, and close the loop permanently after change
  await test('CF-DEPLOY-6: Build DB bootstrap overwrites existing custom-email & legacy credentials across all 4 roles and closes loop after password change', async () => {
    const { IAMService, resetEnvOverrideCache, memoryUsers, memoryPasswordHistory, failedLoginAttempts } = await import('../../src/server/services/iamService');
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevUsers = new Map(memoryUsers);
    const prevHistory = new Map(memoryPasswordHistory);
    const prevAttempts = new Map(failedLoginAttempts);

    const buildEnv: Record<string, string> = {
      APP_ENV: 'production',
      JWT_SECRET: 'BuildOverwriteJwtSecretKey2026!@#$',
      NEON_DATABASE_URL: 'postgresql://realuser:realpass@ep-build-overwrite.us-east-2.aws.neon.tech/neondb?sslmode=require',
      SUPERADMIN_EMAIL: 'new-super@vaultstore.lk',
      SUPERADMIN_PASSWORD: 'BuildNewSuper#2026!',
      SUPERADMIN_INITIAL_PASSWORD: 'StaleSuperInitPassword#99!',
      MERCHANT_ADMIN_EMAIL: 'new-admin@vaultstore.lk',
      MERCHANT_ADMIN_PASSWORD: 'BuildNewAdmin#2026!',
      MERCHANT_ADMIN_INITIAL_PASSWORD: 'StaleAdminInitPassword#99!',
      STAFF_EMAIL: 'new-staff@vaultstore.lk',
      STAFF_PASSWORD: 'BuildNewStaff#2026!',
      STAFF_INITIAL_PASSWORD: 'StaleStaffInitPassword#99!',
      CUSTOMER_EMAIL: 'new-cust@vaultstore.lk',
      CUSTOMER_PASSWORD: 'BuildNewCust#2026!',
      CUSTOMER_INITIAL_PASSWORD: 'StaleCustInitPassword#99!'
    };

    const usersTable: any[] = [
      {
        id: 'USR-OLD-SUPER-99',
        tenant_id: 'TNT-SYS-001',
        email: 'old-super@legacy.lk',
        name: 'Previous SuperAdmin',
        role: 'SuperAdmin',
        password_hash: await IAMService.hashPassword('OldSuperPass#111!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-OLD-ADM-99',
        tenant_id: 'TNT-DEF-001',
        email: 'old-owner@legacy.lk',
        name: 'Previous Admin',
        role: 'Admin',
        password_hash: await IAMService.hashPassword('OldAdminPass#111!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'usr-merchant-admin',
        tenant_id: 'default-tenant',
        email: 'admin@ceylonorganics.lk',
        name: 'Seed Admin LK',
        role: 'MerchantAdmin',
        password_hash: await IAMService.hashPassword('SeedAdminPass#111!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'usr-staff-manager',
        tenant_id: 'TNT-DEF-001',
        email: 'manager@ceylonorganics.lk',
        name: 'Seed Operations Manager',
        role: 'Staff',
        password_hash: await IAMService.hashPassword('OldStaffPass#111!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'usr-cust-anura',
        tenant_id: 'TNT-DEF-001',
        email: 'customer@ceylonorganics.com',
        name: 'Old Test Customer',
        role: 'Customer',
        password_hash: await IAMService.hashPassword('OldCustPass#111!'),
        must_change_password: false,
        is_active: true
      }
    ];
    const staffTable: any[] = [
      { id: 'STF-ADM-0001', email: 'admin@ceylonorganics.lk', role: 'MerchantAdmin', active: true, is_active: true, tenant_id: 'TNT-DEF-001' },
      { id: 'STF-MGR-0002', email: 'manager@ceylonorganics.lk', role: 'Staff', active: true, is_active: true, tenant_id: 'TNT-DEF-001' }
    ];
    const customersTable: any[] = [
      { id: 'CST-CMB-0004', email: 'customer@ceylonorganics.com', tenant_id: 'TNT-DEF-001' }
    ];
    const passwordHistoryTable: any[] = [];
    const sysConfig = new Map<string, string>();

    const pgSql: any = async (strings: TemplateStringsArray, ...values: any[]) => {
      const q = strings.join(' ? ').replace(/\s+/g, ' ').trim();
      const qLower = q.toLowerCase();

      if (qLower.includes('from information_schema.tables')) {
        return [
          { table_name: 'users' },
          { table_name: 'system_configuration' },
          { table_name: 'customers' },
          { table_name: 'staff' }
        ];
      }
      if (qLower.includes('from system_configuration')) {
        if (qLower.includes('config_key = any')) {
          const keys: string[] = Array.isArray(values[0]) ? values[0] : [];
          return keys.filter((k) => sysConfig.has(k)).map((k) => ({ config_key: k, config_value: sysConfig.get(k) }));
        }
        const key = String(values[0] || '');
        return sysConfig.has(key) ? [{ config_key: key, config_value: sysConfig.get(key) }] : [];
      }
      if (qLower.startsWith('insert into system_configuration')) {
        sysConfig.set(String(values[1]), String(values[2]));
        return [];
      }
      if (qLower.startsWith('insert into password_history')) {
        passwordHistoryTable.push({ id: values[0], user_id: values[1], password_hash: values[2], created_at: new Date().toISOString() });
        return [];
      }
      if (qLower.startsWith('delete from password_history')) return [];
      if (qLower.includes('from password_history')) {
        const uid = String(values[0] || '');
        return passwordHistoryTable.filter((h) => h.user_id === uid).slice().reverse();
      }
      if (qLower.includes('from users') && qLower.includes("lower(trim(role)) = 'superadmin'")) {
        return usersTable.filter((u) => String(u.role || '').trim().toLowerCase() === 'superadmin');
      }
      if (qLower.includes('from users') && qLower.includes("lower(trim(role)) in ('merchantadmin', 'admin')")) {
        const aliases = (Array.isArray(values[0]) ? values[0] : values).map((v: any) => String(v || '').toLowerCase());
        return usersTable.filter(
          (u) =>
            ['merchantadmin', 'admin'].includes(String(u.role || '').trim().toLowerCase()) &&
            aliases.includes(String(u.tenant_id || '').toLowerCase())
        );
      }
      if (qLower.includes('from users') && qLower.includes('where id = ? or lower(trim(email)) = ?')) {
        const idVal = String(values[0] || '');
        const emailVal = String(values[1] || '').toLowerCase();
        return usersTable.filter((u) => u.id === idVal || String(u.email).toLowerCase() === emailVal);
      }
      if (qLower.includes('from users') && qLower.includes('lower(trim(email)) = ?')) {
        const em = String(values[0] || '').toLowerCase();
        return usersTable.filter((u) => String(u.email).toLowerCase() === em);
      }
      if (qLower.includes('from users') && qLower.includes('= any')) {
        const flat = values.flat().map((v: any) => String(v || '').toLowerCase());
        return usersTable.filter((u) => flat.includes(String(u.id).toLowerCase()) || flat.includes(String(u.email).toLowerCase()));
      }
      if (qLower.includes('from users') && qLower.includes('where coalesce(is_active')) {
        return usersTable.filter((u) => u.is_active && u.must_change_password === false);
      }
      if (qLower.startsWith('delete from users where id = ?')) {
        const uid = String(values[0]);
        // Simulate FK constraint blocking deletion of USR-OLD-ADM-99 so disabled/scrambled fallback is also exercised!
        if (uid === 'USR-OLD-ADM-99') {
          throw new Error('update or delete on table "users" violates foreign key constraint');
        }
        const idx = usersTable.findIndex((u) => u.id === uid);
        if (idx >= 0) usersTable.splice(idx, 1);
        return [];
      }
      if (qLower.startsWith('update users set email = ?') && qLower.includes('is_active = false')) {
        const uid = String(values[values.length - 1]);
        const row = usersTable.find((u) => u.id === uid);
        if (row) {
          row.email = String(values[0]).toLowerCase();
          row.password_hash = values[1];
          row.must_change_password = true;
          row.is_active = false;
        }
        return [];
      }
      if (qLower.startsWith('update users set email = ?')) {
        const uid = String(values[values.length - 1]);
        const row = usersTable.find((u) => u.id === uid);
        if (row) {
          row.email = String(values[0]).toLowerCase();
          row.role = values[1];
          row.password_hash = values[2];
          row.must_change_password = Boolean(values[3]);
          if (values.length >= 6 && qLower.includes('tenant_id = ?')) row.tenant_id = values[4];
          row.failed_login_attempts = 0;
          row.locked_until = null;
          row.is_active = true;
        }
        return [];
      }
      if (qLower.startsWith('update users set password_hash = ?') && qLower.includes('must_change_password = false')) {
        const [newHash, expiresAt, uid] = values;
        const row = usersTable.find((u) => u.id === uid);
        if (row) {
          row.password_hash = newHash;
          row.must_change_password = false;
          row.password_changed_at = new Date().toISOString();
          row.password_expires_at = expiresAt;
          row.failed_login_attempts = 0;
          row.locked_until = null;
        }
        return [];
      }
      if (qLower.startsWith('update users set failed_login_attempts = 0')) {
        const row = usersTable.find((u) => u.id === values[0]);
        if (row) {
          row.failed_login_attempts = 0;
          row.locked_until = null;
        }
        return [];
      }
      if (qLower.startsWith('update users set must_change_password = true')) {
        const row = usersTable.find((u) => u.id === values[0]);
        if (row) row.must_change_password = true;
        return [];
      }
      if (qLower.includes('from staff')) {
        const staffId = String(values[0] || '');
        const emails = (Array.isArray(values[1]) ? values[1] : []).map((e: any) => String(e || '').toLowerCase());
        return staffTable.filter((s) => s.id === staffId || emails.includes(String(s.email).toLowerCase()));
      }
      if (qLower.startsWith('update staff set email = ?')) {
        const st = staffTable.find((s) => s.id === values[1]);
        if (st) {
          st.email = String(values[0]).toLowerCase();
          st.active = true;
          st.is_active = true;
        }
        return [];
      }
      if (qLower.includes('from customers')) {
        const custId = String(values[0] || '');
        const emails = (Array.isArray(values[1]) ? values[1] : []).map((e: any) => String(e || '').toLowerCase());
        return customersTable.filter((c) => c.id === custId || emails.includes(String(c.email).toLowerCase()));
      }
      if (qLower.startsWith('update customers set email = ?')) {
        const c = customersTable.find((cu) => cu.id === values[1]);
        if (c) c.email = String(values[0]).toLowerCase();
        return [];
      }
      return [];
    };

    try {
      resetEnvOverrideCache();
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      failedLoginAttempts.clear();
      setNeonSql(pgSql);
      setUseNeon(true);

      const bootRes = await runBuildDatabaseBootstrap({
        env: buildEnv,
        createSqlFn: () => pgSql,
        createPoolFn: () => ({ end: async () => {} }),
        runMigrationsFn: async () => ({ applied: 0, currentVersion: REQUIRED_SCHEMA_VERSION, totalApplied: 39 } as any),
        seedFn: async () => ({ skipped: true, reason: 'already_seeded' } as any)
      });

      assert.strictEqual(bootRes.executed, true);
      assert.deepStrictEqual(
        (bootRes.iamSyncedSpecs || []).slice().sort(),
        ['FIRST_CUSTOMER', 'MERCHANT_ADMIN', 'STAFF', 'SUPERADMIN']
      );

      // Old credentials must be deleted or disabled across all 4 roles
      const oldCredChecks: Array<[string, string]> = [
        ['old-super@legacy.lk', 'OldSuperPass#111!'],
        ['old-owner@legacy.lk', 'OldAdminPass#111!'],
        ['admin@ceylonorganics.lk', 'SeedAdminPass#111!'],
        ['manager@ceylonorganics.lk', 'OldStaffPass#111!'],
        ['customer@ceylonorganics.com', 'OldCustPass#111!']
      ];
      for (const [oldEmail, oldPass] of oldCredChecks) {
        const authRes = await IAMService.authenticateUser(oldEmail, oldPass, buildEnv);
        assert.strictEqual(authRes.success, false, `Legacy credential ${oldEmail} must fail authentication after build overwrite`);
      }

      // Stale _INITIAL_PASSWORD aliases must NOT work
      assert.strictEqual((await IAMService.authenticateUser('new-admin@vaultstore.lk', 'StaleAdminInitPassword#99!', buildEnv)).success, false);

      // Staff and customers tables synced to new emails
      assert.strictEqual(staffTable.find((s) => s.id === 'STF-ADM-0001')?.email, 'new-admin@vaultstore.lk');
      assert.strictEqual(staffTable.find((s) => s.id === 'STF-MGR-0002')?.email, 'new-staff@vaultstore.lk');
      assert.strictEqual(customersTable.find((c) => c.id === 'CST-CMB-0004')?.email, 'new-cust@vaultstore.lk');

      // New credentials authenticate with mustChangePassword = true, then close loop permanently after password change
      const roleFlows = [
        { email: 'new-super@vaultstore.lk', envPass: 'BuildNewSuper#2026!', personalPass: 'PersonalNewSuper#9911!', role: 'SuperAdmin' },
        { email: 'new-admin@vaultstore.lk', envPass: 'BuildNewAdmin#2026!', personalPass: 'PersonalNewAdmin#9912!', role: 'MerchantAdmin' },
        { email: 'new-staff@vaultstore.lk', envPass: 'BuildNewStaff#2026!', personalPass: 'PersonalNewStaff#9913!', role: 'Staff' },
        { email: 'new-cust@vaultstore.lk', envPass: 'BuildNewCust#2026!', personalPass: 'PersonalNewCust#9914!', role: 'Customer' }
      ];

      for (const rf of roleFlows) {
        const firstLogin = await IAMService.authenticateUser(rf.email, rf.envPass, buildEnv);
        assert.strictEqual(firstLogin.success, true, `${rf.role} must log in with overwritten env username + password`);
        assert.strictEqual(firstLogin.user?.mustChangePassword, true, `${rf.role} must be required to change password after env overwrite`);

        const changed = await IAMService.changePassword(rf.email, rf.envPass, rf.personalPass, rf.personalPass, buildEnv);
        assert.strictEqual(changed.success, true, `${rf.role} password change must succeed`);
        assert.strictEqual(changed.user?.mustChangePassword, false, `${rf.role} mustChangePassword flag must clear`);

        // Old env password must now be rejected (loop closed against leakage)
        const leakedProbe = await IAMService.authenticateUser(rf.email, rf.envPass, buildEnv);
        assert.strictEqual(leakedProbe.success, false, `${rf.role} must reject initial env secret after password change`);
      }

      // Subsequent re-sync / cold restart with identical env vars must NOT overwrite changed personal passwords or re-prompt
      resetEnvOverrideCache();
      const postChangeSync = await IAMService.syncEnvCredentialOverrides(pgSql, buildEnv, { forceCheckDb: true });
      assert.strictEqual(postChangeSync.syncedSpecs.length, 0, 'Loop must stay closed across restarts when env secrets have not changed');

      for (const rf of roleFlows) {
        const nextLogin = await IAMService.authenticateUser(rf.email, rf.personalPass, buildEnv);
        assert.strictEqual(nextLogin.success, true, `${rf.role} must keep personal password after restart sync`);
        assert.strictEqual(nextLogin.user?.mustChangePassword, false, `${rf.role} must NEVER re-prompt after password change`);
      }
    } finally {
      memoryUsers.clear();
      for (const [k, v] of prevUsers.entries()) memoryUsers.set(k, v);
      memoryPasswordHistory.clear();
      for (const [k, v] of prevHistory.entries()) memoryPasswordHistory.set(k, v);
      failedLoginAttempts.clear();
      for (const [k, v] of prevAttempts.entries()) failedLoginAttempts.set(k, v);
      resetEnvOverrideCache();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  // 7. Verify TNT-DEF-001 normalization (including non-TNT-DEF-xxx formats), stale-fingerprint DB password overwrite,
  // TNT-DEF-002 new-tenant creation without touching TNT-DEF-001, single global SuperAdmin, and protection of real customers / extra staff
  await test('CF-DEPLOY-7: Tenant scoping (TNT-DEF-001 overwrite vs TNT-DEF-xxx create), stale-FP repair, and real user preservation in PostgreSQL', async () => {
    const { IAMService, resetEnvOverrideCache, memoryUsers, memoryPasswordHistory, failedLoginAttempts } = await import('../../src/server/services/iamService');
    const { sha256Hex } = await import('../../src/server/services/iam/iamEnvOverrideSpecs');
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevUsers = new Map(memoryUsers);
    const prevHistory = new Map(memoryPasswordHistory);
    const prevAttempts = new Map(failedLoginAttempts);

    const tenantsTable: any[] = [
      { id: 'TNT-DEF-001', system_uid: 'TNT-DEF-001', name: 'Primary Store' }
    ];
    const usersTable: any[] = [
      {
        id: 'USR-SYS-0001',
        tenant_id: 'TNT-SYS-001',
        email: 'legacy-super@store1.lk',
        name: 'Primary SuperAdmin',
        role: 'SuperAdmin',
        password_hash: await IAMService.hashPassword('OldSuperSecret#111!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-ADM-0002',
        tenant_id: 'TNT-DEF-001',
        email: 'admin@store1.lk',
        name: 'Store 1 Admin',
        role: 'MerchantAdmin',
        password_hash: await IAMService.hashPassword('OldStore1Admin#111!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-STF-0003',
        tenant_id: 'TNT-DEF-001',
        email: 'staff@store1.lk',
        name: 'Store 1 Staff',
        role: 'Staff',
        password_hash: await IAMService.hashPassword('OldStore1Staff#111!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-EXTRA-STAFF-10',
        tenant_id: 'TNT-DEF-001',
        email: 'cashier-extra@store1.lk',
        name: 'Extra Cashier',
        role: 'Staff',
        password_hash: await IAMService.hashPassword('ExtraCashier#2026!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-CST-0004',
        tenant_id: 'TNT-DEF-001',
        email: 'testcust@store1.lk',
        name: 'Store 1 Test Customer',
        role: 'Customer',
        password_hash: await IAMService.hashPassword('OldStore1Cust#111!'),
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-REAL-BUYER-88',
        tenant_id: 'TNT-DEF-001',
        email: 'real-buyer@gmail.com',
        name: 'Real Buyer',
        role: 'Customer',
        password_hash: await IAMService.hashPassword('RealBuyerPass#2026!'),
        must_change_password: false,
        is_active: true
      }
    ];
    const staffTable: any[] = [
      { id: 'STF-ADM-0001', email: 'admin@store1.lk', role: 'MerchantAdmin', active: true, is_active: true, tenant_id: 'TNT-DEF-001' },
      { id: 'STF-MGR-0002', email: 'staff@store1.lk', role: 'Staff', active: true, is_active: true, tenant_id: 'TNT-DEF-001' }
    ];
    const customersTable: any[] = [
      { id: 'CST-CMB-0004', email: 'testcust@store1.lk', tenant_id: 'TNT-DEF-001' }
    ];
    const passwordHistoryTable: any[] = [];
    const sysConfig = new Map<string, string>();

    const pgSql: any = async (strings: TemplateStringsArray, ...values: any[]) => {
      const q = strings.join(' ? ').replace(/\s+/g, ' ').trim();
      const qLower = q.toLowerCase();

      if (qLower.includes('from information_schema.tables')) {
        return [
          { table_name: 'users' },
          { table_name: 'system_configuration' },
          { table_name: 'customers' },
          { table_name: 'staff' },
          { table_name: 'tenants' }
        ];
      }
      if (qLower.startsWith('insert into tenants')) {
        const tid = String(values[0]);
        if (!tenantsTable.some((t) => t.id === tid)) {
          tenantsTable.push({ id: tid, system_uid: tid, name: values[2] || tid });
        }
        return [];
      }
      if (qLower.includes('from system_configuration')) {
        if (qLower.includes('config_key = any')) {
          const keys: string[] = Array.isArray(values[0]) ? values[0] : [];
          return keys.filter((k) => sysConfig.has(k)).map((k) => ({ config_key: k, config_value: sysConfig.get(k) }));
        }
        const key = String(values[0] || '');
        return sysConfig.has(key) ? [{ config_key: key, config_value: sysConfig.get(key) }] : [];
      }
      if (qLower.startsWith('insert into system_configuration')) {
        sysConfig.set(String(values[1]), String(values[2]));
        return [];
      }
      if (qLower.startsWith('insert into password_history')) {
        passwordHistoryTable.push({ id: values[0], user_id: values[1], password_hash: values[2], created_at: new Date().toISOString() });
        return [];
      }
      if (qLower.startsWith('delete from password_history')) return [];
      if (qLower.includes('from password_history')) {
        const uid = String(values[0] || '');
        return passwordHistoryTable.filter((h) => h.user_id === uid).slice().reverse();
      }
      if (qLower.includes('from users') && qLower.includes("lower(trim(role)) = 'superadmin'")) {
        return usersTable.filter((u) => String(u.role || '').trim().toLowerCase() === 'superadmin');
      }
      if (qLower.includes('from users') && qLower.includes("lower(trim(role)) in ('merchantadmin', 'admin')")) {
        const aliases = (Array.isArray(values[0]) ? values[0] : values).map((v: any) => String(v || '').toLowerCase());
        return usersTable.filter(
          (u) =>
            ['merchantadmin', 'admin'].includes(String(u.role || '').trim().toLowerCase()) &&
            aliases.includes(String(u.tenant_id || '').toLowerCase())
        );
      }
      if (qLower.includes('from users') && qLower.includes('where id = ? or lower(trim(email)) = ?')) {
        const idVal = String(values[0] || '');
        const emailVal = String(values[1] || '').toLowerCase();
        return usersTable.filter((u) => u.id === idVal || String(u.email).toLowerCase() === emailVal);
      }
      if (qLower.includes('from users') && qLower.includes('lower(trim(email)) = ?')) {
        const em = String(values[0] || '').toLowerCase();
        return usersTable.filter((u) => String(u.email).toLowerCase() === em);
      }
      if (qLower.includes('from users') && qLower.includes('= any')) {
        const flat = values.flat().map((v: any) => String(v || '').toLowerCase());
        return usersTable.filter((u) => flat.includes(String(u.id).toLowerCase()) || flat.includes(String(u.email).toLowerCase()));
      }
      if (qLower.startsWith('delete from users where id = ?')) {
        const idx = usersTable.findIndex((u) => u.id === String(values[0]));
        if (idx >= 0) usersTable.splice(idx, 1);
        return [];
      }
      if (qLower.startsWith('insert into users')) {
        const row = {
          id: values[0],
          tenant_id: values[1],
          email: String(values[2]).toLowerCase(),
          name: values[3],
          role: values[4],
          password_hash: values[5],
          must_change_password: Boolean(values[6]),
          failed_login_attempts: 0,
          locked_until: null,
          is_active: true
        };
        const idx = usersTable.findIndex((u) => u.id === row.id);
        if (idx >= 0) usersTable[idx] = row;
        else usersTable.push(row);
        return [row];
      }
      if (qLower.startsWith('update users set email = ?')) {
        const uid = String(values[values.length - 1]);
        const row = usersTable.find((u) => u.id === uid);
        if (row) {
          row.email = String(values[0]).toLowerCase();
          row.role = values[1];
          row.password_hash = values[2];
          row.must_change_password = Boolean(values[3]);
          if (values.length >= 6 && qLower.includes('tenant_id = ?')) row.tenant_id = values[4];
          row.failed_login_attempts = 0;
          row.locked_until = null;
          row.is_active = true;
        }
        return [];
      }
      if (qLower.startsWith('update users set password_hash = ?') && qLower.includes('must_change_password = false')) {
        const [newHash, expiresAt, uid] = values;
        const row = usersTable.find((u) => u.id === uid);
        if (row) {
          row.password_hash = newHash;
          row.must_change_password = false;
          row.password_expires_at = expiresAt;
          row.failed_login_attempts = 0;
          row.locked_until = null;
        }
        return [];
      }
      if (qLower.startsWith('update users set failed_login_attempts = 0')) {
        const row = usersTable.find((u) => u.id === values[0]);
        if (row) {
          row.failed_login_attempts = 0;
          row.locked_until = null;
        }
        return [];
      }
      if (qLower.includes('from staff')) {
        const staffId = String(values[0] || '');
        const emails = (Array.isArray(values[1]) ? values[1] : []).map((e: any) => String(e || '').toLowerCase());
        return staffTable.filter((s) => s.id === staffId || emails.includes(String(s.email).toLowerCase()));
      }
      if (qLower.startsWith('update staff set email = ?')) {
        const st = staffTable.find((s) => s.id === values[1]);
        if (st) st.email = String(values[0]).toLowerCase();
        return [];
      }
      if (qLower.includes('from customers')) {
        const custId = String(values[0] || '');
        const emails = (Array.isArray(values[1]) ? values[1] : []).map((e: any) => String(e || '').toLowerCase());
        return customersTable.filter((c) => c.id === custId || emails.includes(String(c.email).toLowerCase()));
      }
      if (qLower.startsWith('update customers set email = ?')) {
        const c = customersTable.find((cu) => cu.id === values[1]);
        if (c) c.email = String(values[0]).toLowerCase();
        return [];
      }
      if (qLower.startsWith('insert into customers')) {
        customersTable.push({ id: values[0], tenant_id: values[1], email: String(values[5]).toLowerCase() });
        return [];
      }
      return [];
    };

    try {
      resetEnvOverrideCache();
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      failedLoginAttempts.clear();
      setNeonSql(pgSql);
      setUseNeon(true);

      // Part 1: Non-TNT-DEF-xxx tenant format ('legacy-custom-id') MUST normalize to TNT-DEF-001 and overwrite existing
      // Store 1 accounts even if system_configuration has a stale ENV_OVERRIDE_FP_MERCHANT_ADMIN (without _CONSUMED / password_history)!
      const envPart1: Record<string, string> = {
        APP_ENV: 'production',
        JWT_SECRET: 'TenantScopeJwtSecret2026!@#$%^&*',
        MERCHANT_TENANT_ID: 'legacy-custom-id',
        SUPERADMIN_EMAIL: 'root-super@platform.lk',
        SUPERADMIN_PASSWORD: 'RootSuperEnv#2026!',
        MERCHANT_ADMIN_EMAIL: 'owner-v2@store1.lk',
        ADMIN_PASSWORD: 'Store1NewEnvAdmin#2026!',
        MERCHANT_ADMIN_INITIAL_PASSWORD: 'StaleAdminInitAlias#999!',
        STAFF_EMAIL: 'staff-v2@store1.lk',
        STAFF_PASSWORD: 'Store1NewEnvStaff#2026!',
        CUSTOMER_EMAIL: 'cust-v2@store1.lk',
        CUSTOMER_PASSWORD: 'Store1NewEnvCust#2026!'
      };

      // Seed stale fingerprint matching target admin cred without _CONSUMED or password_history (root cause check)
      sysConfig.set(
        'ENV_OVERRIDE_FP_MERCHANT_ADMIN',
        await sha256Hex('v1|MERCHANT_ADMIN|owner-v2@store1.lk|P:Store1NewEnvAdmin#2026!')
      );

      // Also verify that BEFORE sync even completes, authenticateUser rejects old Store 1 DB password & blocks stale credential!
      const staleProbeBeforeSync = await IAMService.authenticateUser('admin@store1.lk', 'OldStore1Admin#111!', envPart1);
      assert.strictEqual(staleProbeBeforeSync.success, false, 'Old DB admin password must be rejected when unconsumed env secret governs TNT-DEF-001');

      const syncRes1 = await IAMService.syncEnvCredentialOverrides(pgSql, envPart1, { forceCheckDb: true });
      assert.deepStrictEqual(
        syncRes1.syncedSpecs.slice().sort(),
        ['FIRST_CUSTOMER', 'STAFF', 'SUPERADMIN'],
        'Remaining specs sync cleanly while MERCHANT_ADMIN was already synced on stale probe'
      );
      assert.ok(syncRes1.skippedSpecs.includes('MERCHANT_ADMIN'), 'MERCHANT_ADMIN is skipped after immediate stale-probe sync');

      // New overwritten Store 1 credentials succeed with mustChangePassword = true & tenant TNT-DEF-001
      const s1AdminLogin = await IAMService.authenticateUser('owner-v2@store1.lk', 'Store1NewEnvAdmin#2026!', envPart1);
      assert.strictEqual(s1AdminLogin.success, true);
      assert.strictEqual(s1AdminLogin.user?.tenantId, 'TNT-DEF-001');
      assert.strictEqual(s1AdminLogin.user?.mustChangePassword, true);
      assert.strictEqual(await IAMService.authenticateUser('owner-v2@store1.lk', 'StaleAdminInitAlias#999!', envPart1).then((r) => r.success), false);

      // Complete password change for Store 1 admin so it owns TNT-DEF-001
      const s1AdminChange = await IAMService.changePassword('owner-v2@store1.lk', 'Store1NewEnvAdmin#2026!', 'Store1PersonalAdmin#9911!', 'Store1PersonalAdmin#9911!', envPart1);
      assert.strictEqual(s1AdminChange.success, true);

      // Verify staff + test customer overwritten while extra staff & real customer remain intact
      assert.strictEqual((await IAMService.authenticateUser('staff@store1.lk', 'OldStore1Staff#111!', envPart1)).success, false);
      assert.strictEqual((await IAMService.authenticateUser('staff-v2@store1.lk', 'Store1NewEnvStaff#2026!', envPart1)).success, true);
      assert.strictEqual((await IAMService.authenticateUser('testcust@store1.lk', 'OldStore1Cust#111!', envPart1)).success, false);
      assert.strictEqual((await IAMService.authenticateUser('cust-v2@store1.lk', 'Store1NewEnvCust#2026!', envPart1)).success, true);

      assert.strictEqual((await IAMService.authenticateUser('cashier-extra@store1.lk', 'ExtraCashier#2026!', envPart1)).success, true, 'Extra merchant-added staff must NOT be overwritten');
      assert.strictEqual((await IAMService.authenticateUser('real-buyer@gmail.com', 'RealBuyerPass#2026!', envPart1)).success, true, 'Real registered customer must NOT be overwritten');

      // Only 1 SuperAdmin exists globally
      assert.strictEqual(usersTable.filter((u) => u.role === 'SuperAdmin').length, 1);

      // Part 2: Setting MERCHANT_TENANT_ID='TNT-DEF-002' MUST create brand-new admin/staff/customer under TNT-DEF-002
      // without disturbing TNT-DEF-001's Store 1 accounts, while still overwriting global SuperAdmin!
      resetEnvOverrideCache();
      const envPart2: Record<string, string> = {
        APP_ENV: 'production',
        JWT_SECRET: 'TenantScopeJwtSecret2026!@#$%^&*',
        MERCHANT_TENANT_ID: 'TNT-DEF-002',
        SUPERADMIN_EMAIL: 'root-super-rotated@platform.lk',
        SUPERADMIN_PASSWORD: 'RootSuperRotated#2026!',
        MERCHANT_ADMIN_EMAIL: 'admin@store2.lk',
        MERCHANT_ADMIN_PASSWORD: 'Store2EnvAdmin#2026!',
        STAFF_EMAIL: 'staff@store2.lk',
        STAFF_PASSWORD: 'Store2EnvStaff#2026!',
        CUSTOMER_EMAIL: 'cust@store2.lk',
        CUSTOMER_PASSWORD: 'Store2EnvCust#2026!'
      };

      const syncRes2 = await IAMService.syncEnvCredentialOverrides(pgSql, envPart2, { forceCheckDb: true });
      assert.deepStrictEqual(syncRes2.syncedSpecs.slice().sort(), ['FIRST_CUSTOMER', 'MERCHANT_ADMIN', 'STAFF', 'SUPERADMIN']);
      assert.ok(tenantsTable.some((t) => t.id === 'TNT-DEF-002'), 'Custom TNT-DEF-002 tenant row must be provisioned automatically');

      // New Store 2 users log in under TNT-DEF-002 with mustChangePassword = true
      const s2Admin = await IAMService.authenticateUser('admin@store2.lk', 'Store2EnvAdmin#2026!', envPart2);
      assert.strictEqual(s2Admin.success, true);
      assert.strictEqual(s2Admin.user?.tenantId, 'TNT-DEF-002');
      assert.strictEqual(s2Admin.user?.mustChangePassword, true);

      const s2Staff = await IAMService.authenticateUser('staff@store2.lk', 'Store2EnvStaff#2026!', envPart2);
      assert.strictEqual(s2Staff.success, true);
      assert.strictEqual(s2Staff.user?.tenantId, 'TNT-DEF-002');
      assert.strictEqual(s2Staff.user?.mustChangePassword, true);

      const s2Cust = await IAMService.authenticateUser('cust@store2.lk', 'Store2EnvCust#2026!', envPart2);
      assert.strictEqual(s2Cust.success, true);
      assert.strictEqual(s2Cust.user?.tenantId, 'TNT-DEF-002');
      assert.strictEqual(s2Cust.user?.mustChangePassword, true);

      // Existing TNT-DEF-001 admin & extra users remain 100% untouched!
      const s1StillValid = await IAMService.authenticateUser('owner-v2@store1.lk', 'Store1PersonalAdmin#9911!', envPart2);
      assert.strictEqual(s1StillValid.success, true, 'TNT-DEF-001 admin must stay completely untouched when TNT-DEF-002 is configured');
      assert.strictEqual(s1StillValid.user?.tenantId, 'TNT-DEF-001');
      assert.strictEqual((await IAMService.authenticateUser('cashier-extra@store1.lk', 'ExtraCashier#2026!', envPart2)).success, true);
      assert.strictEqual((await IAMService.authenticateUser('real-buyer@gmail.com', 'RealBuyerPass#2026!', envPart2)).success, true);

      // Single global SuperAdmin was overwritten (old SuperAdmin rejected, only 1 SuperAdmin row)
      assert.strictEqual((await IAMService.authenticateUser('root-super@platform.lk', 'RootSuperEnv#2026!', envPart2)).success, false);
      const globalSuperRotated = await IAMService.authenticateUser('root-super-rotated@platform.lk', 'RootSuperRotated#2026!', envPart2);
      assert.strictEqual(globalSuperRotated.success, true);
      assert.strictEqual(globalSuperRotated.user?.mustChangePassword, true);
      assert.strictEqual(usersTable.filter((u) => u.role === 'SuperAdmin').length, 1);
    } finally {
      memoryUsers.clear();
      for (const [k, v] of prevUsers.entries()) memoryUsers.set(k, v);
      memoryPasswordHistory.clear();
      for (const [k, v] of prevHistory.entries()) memoryPasswordHistory.set(k, v);
      failedLoginAttempts.clear();
      for (const [k, v] of prevAttempts.entries()) failedLoginAttempts.set(k, v);
      resetEnvOverrideCache();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  // 8. Verify password-only ADMIN_PASSWORD overwrite, tracked STAFF/FIRST_CUSTOMER email rotation,
  // and HTTP Edge appGuardsMiddleware login enforcement in memory/local runtime
  await test('CF-DEPLOY-8: HTTP auth login middleware syncs env credentials on demand, replaces custom DB email on password-only overwrite, and rotates tracked emails', async () => {
    const { IAMService, resetEnvOverrideCache, memoryUsers, memoryPasswordHistory, failedLoginAttempts } = await import('../../src/server/services/iamService');
    const { createApp } = await import('../../src/server/app');
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevUsers = new Map(memoryUsers);
    const prevHistory = new Map(memoryPasswordHistory);
    const prevAttempts = new Map(failedLoginAttempts);

    try {
      setUseNeon(false);
      setNeonSql(null);
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      failedLoginAttempts.clear();
      resetEnvOverrideCache();

      // Seed custom-email Store 1 admin + real extra staff + real customer
      await IAMService.seedTestUser({
        id: 'USR-OLD-OWNER',
        email: 'custom-owner@ceylonshop.lk',
        name: 'Custom Owner',
        role: 'MerchantAdmin',
        password: 'OldCustomOwnerPass#111!',
        mustChangePassword: false,
        tenantId: 'TNT-DEF-001'
      });
      await IAMService.seedTestUser({
        id: 'USR-EXTRA-STF-99',
        email: 'extra-staff@ceylonshop.lk',
        name: 'Extra Staff',
        role: 'Staff',
        password: 'ExtraStaffPass#2026!',
        mustChangePassword: false,
        tenantId: 'TNT-DEF-001'
      });

      const app = createApp({ initDb: async () => {} });

      // Step 1: Env sets MERCHANT_ADMIN_EMAIL + ADMIN_PASSWORD + STAFF + FIRST_CUSTOMER on HTTP login request
      const env1: Record<string, string> = {
        JWT_SECRET: 'HttpEdgeSyncJwtSecret2026!@#$%^&',
        MERCHANT_TENANT_ID: 'TNT-DEF-001',
        MERCHANT_ADMIN_EMAIL: 'new-admin@ceylonshop.lk',
        ADMIN_PASSWORD: 'EdgeAdminSecret#2026!',
        STAFF_EMAIL: 'temp-staff-1@ceylonshop.lk',
        STAFF_PASSWORD: 'EdgeStaffSecret#2026!',
        CUSTOMER_EMAIL: 'temp-cust-1@ceylonshop.lk',
        CUSTOMER_PASSWORD: 'EdgeCustSecret#2026!'
      };

      // Old owner password rejected directly over HTTP /api/v1/auth/login because middleware syncs on demand
      const oldHttpRes = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.95.1.1' },
        body: JSON.stringify({ email: 'custom-owner@ceylonshop.lk', password: 'OldCustomOwnerPass#111!', portalScope: 'admin' })
      }, env1);
      assert.strictEqual(oldHttpRes.status, 401);

      // Overwritten env admin logs in over HTTP with mustChangePassword = true
      const newHttpRes = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.95.1.2' },
        body: JSON.stringify({ email: 'new-admin@ceylonshop.lk', password: 'EdgeAdminSecret#2026!', portalScope: 'admin' })
      }, env1);
      assert.strictEqual(newHttpRes.status, 200);
      const newHttpJson: any = await newHttpRes.json();
      assert.strictEqual(newHttpJson.user?.mustChangePassword, true);

      // Step 2: Rotate STAFF_EMAIL and set MERCHANT_ADMIN_EMAIL unset with password-only ADMIN_PASSWORD override
      const env2: Record<string, string> = {
        JWT_SECRET: 'HttpEdgeSyncJwtSecret2026!@#$%^&',
        MERCHANT_TENANT_ID: 'TNT-DEF-001',
        ADMIN_PASSWORD: 'PasswordOnlyAdmin#2026!',
        STAFF_EMAIL: 'temp-staff-2@ceylonshop.lk',
        STAFF_PASSWORD: 'EdgeStaffRotated#2026!'
      };
      await IAMService.syncEnvCredentialOverrides(null, env2, { forceCheckDb: true });

      assert.strictEqual((await IAMService.authenticateUser('temp-staff-1@ceylonshop.lk', 'EdgeStaffSecret#2026!', env2)).success, false, 'Previous tracked test staff email must be disabled on rotation');
      assert.strictEqual((await IAMService.authenticateUser('temp-staff-2@ceylonshop.lk', 'EdgeStaffRotated#2026!', env2)).success, true);
      assert.strictEqual((await IAMService.authenticateUser('extra-staff@ceylonshop.lk', 'ExtraStaffPass#2026!', env2)).success, true, 'Extra merchant-added staff must stay active');
      assert.strictEqual((await IAMService.authenticateUser('new-admin@ceylonshop.lk', 'EdgeAdminSecret#2026!', env2)).success, false);
      assert.strictEqual((await IAMService.authenticateUser('admin@ceylonorganics.com', 'PasswordOnlyAdmin#2026!', env2)).success, true);
    } finally {
      memoryUsers.clear();
      for (const [k, v] of prevUsers.entries()) memoryUsers.set(k, v);
      memoryPasswordHistory.clear();
      for (const [k, v] of prevHistory.entries()) memoryPasswordHistory.set(k, v);
      failedLoginAttempts.clear();
      for (const [k, v] of prevAttempts.entries()) failedLoginAttempts.set(k, v);
      resetEnvOverrideCache();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });
}
