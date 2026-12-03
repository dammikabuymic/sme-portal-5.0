import assert from 'node:assert';
import { createApp, resetDbInitializationState } from '../../src/server/app';
import {
  bindSecretsToProcessEnv,
  createRequestSecrets,
  getMaskedSecretInventory,
  validateSecrets,
  verifySecretConfigurationIsolated
} from '../../src/server/core/secrets';
import { isProductionEnvironment, resolveAppEnvironment } from '../../src/server/core/environment';
import { REQUIRED_SCHEMA_VERSION } from '../../src/server/database/migrations';
import { getCloudinaryConfig } from '../../src/server/services/cloudinaryService';
import { verifyBankSlipUploadPreconditions } from '../../src/server/services/bankSlipValidationService';
import { EdgeAuthService } from '../../src/services/authService';
import { getRuntimeEnv } from '../../src/config/runtimeEnv';
import {
  isUseNeon,
  setUseNeon,
  getNeonSql,
  setNeonSql,
  getCachedDb,
  setCachedDb
} from '../../src/server/kernel';

function createHealthyMockSql(version: string = REQUIRED_SCHEMA_VERSION) {
  return async (strings: TemplateStringsArray, ..._values: any[]) => {
    const sqlText = strings.join(' ').toLowerCase();
    if (sqlText.includes('select 1')) {
      return [{ ping: 1 }];
    }
    if (sqlText.includes('from schema_migrations')) {
      return [
        {
          id: 1,
          version,
          name: `migration_${version}`,
          executed_at: new Date().toISOString(),
          checksum: 'chk-038',
          execution_time_ms: 4
        }
      ];
    }
    if (sqlText.includes('from users') && sqlText.includes('is_active')) {
      return [{ is_active: true }];
    }
    return [];
  };
}

export async function runStep07dSecretsAndReadinessSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  // 1. First request to a cold isolate is /api/v1/ready
  await test('STEP 07D-1: First request to a cold isolate is /api/v1/ready and initializes DB cleanly', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    let initCalls = 0;

    try {
      setUseNeon(false);
      setNeonSql(null);

      const app = createApp({
        initDb: async (ctxEnv) => {
          initCalls++;
          assert.strictEqual(ctxEnv?.NEON_DATABASE_URL, 'postgresql://cold:pass@ep-cold.neon.tech/neondb');
          setNeonSql(createHealthyMockSql(REQUIRED_SCHEMA_VERSION));
          setUseNeon(true);
        }
      });

      const res = await app.request(
        '/api/v1/ready',
        { method: 'GET' },
        {
          APP_ENV: 'production',
          NEON_DATABASE_URL: 'postgresql://cold:pass@ep-cold.neon.tech/neondb'
        }
      );

      assert.strictEqual(res.status, 200, 'Cold-start /api/v1/ready must initialize DB and return 200');
      const body: any = await res.json();
      assert.strictEqual(body.status, 'ready');
      assert.strictEqual(body.databaseReady, true);
      assert.strictEqual(body.schemaCompatible, true);
      assert.strictEqual(body.migrationVersion, REQUIRED_SCHEMA_VERSION);
      assert.strictEqual(initCalls, 1, 'Cold init must run on the very first readiness request');

      // Second request reuses initialized state without re-running migrations
      const res2 = await app.request('/api/v1/ready', { method: 'GET' }, { APP_ENV: 'production' });
      assert.strictEqual(res2.status, 200);
      assert.strictEqual(initCalls, 1);
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  // 2. First request to a cold isolate is /api/v1/health
  await test('STEP 07D-2: First request to a cold isolate is /api/v1/health and initializes DB cleanly', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    let initCalls = 0;

    try {
      setUseNeon(false);
      setNeonSql(null);

      const app = createApp({
        initDb: async () => {
          initCalls++;
          setNeonSql(createHealthyMockSql(REQUIRED_SCHEMA_VERSION));
          setUseNeon(true);
        }
      });

      const res = await app.request(
        '/api/v1/health',
        { method: 'GET' },
        {
          ENVIRONMENT: 'production',
          NEON_DATABASE_URL: 'postgresql://cold:pass@ep-health.neon.tech/neondb'
        }
      );

      assert.strictEqual(res.status, 200, 'Cold-start /api/v1/health must initialize DB and return 200');
      const body: any = await res.json();
      assert.strictEqual(body.status, 'ok');
      assert.strictEqual(body.database?.connected, true);
      assert.strictEqual(body.database?.useNeon, true);
      assert.strictEqual(body.migrations?.status, 'up_to_date');
      assert.strictEqual(body.migrations?.recordedVersion, REQUIRED_SCHEMA_VERSION);
      assert.strictEqual(initCalls, 1);
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  // 3. Database unavailable produces the correct readiness failure (including real cold fail-closed + recovery)
  await test('STEP 07D-3: Database unavailable produces 503 readiness failure and allows recovery on retry', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAppEnv = process.env.APP_ENV;
    const prevNeonUrl = process.env.NEON_DATABASE_URL;
    const prevDbUrl = process.env.DATABASE_URL;

    try {
      // 3A. Cold real app.ts production boot with missing DB URL fails closed with 503
      resetDbInitializationState();
      setUseNeon(false);
      setNeonSql(null);
      delete process.env.NEON_DATABASE_URL;
      delete process.env.DATABASE_URL;

      const coldFailApp = createApp();
      const failRes = await coldFailApp.request(
        '/api/v1/ready',
        { method: 'GET' },
        { APP_ENV: 'production' }
      );
      assert.strictEqual(failRes.status, 503, 'Production readiness must return 503 when DB is unavailable');
      const failBody: any = await failRes.json();
      assert.strictEqual(failBody.status, 'not_ready');
      assert.strictEqual(failBody.databaseReady, false);
      assert.strictEqual(failBody.schemaCompatible, false);

      // 3B. Cold isolate where first init throws, then DB recovers on second readiness call
      let attempt = 0;
      const recoveringApp = createApp({
        initDb: async () => {
          attempt++;
          if (attempt === 1) {
            setUseNeon(false);
            setNeonSql(null);
            throw new Error('Transient Neon outage');
          }
          setNeonSql(createHealthyMockSql(REQUIRED_SCHEMA_VERSION));
          setUseNeon(true);
        }
      });

      const firstRes = await recoveringApp.request('/api/v1/ready', { method: 'GET' }, { APP_ENV: 'production' });
      assert.strictEqual(firstRes.status, 503, 'Transient DB init failure must produce 503 not_ready');

      const secondRes = await recoveringApp.request('/api/v1/ready', { method: 'GET' }, { APP_ENV: 'production' });
      assert.strictEqual(secondRes.status, 200, 'Readiness must recover to 200 once DB comes online');
    } finally {
      resetDbInitializationState();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;
      if (prevAppEnv === undefined) delete process.env.APP_ENV;
      else process.env.APP_ENV = prevAppEnv;
      if (prevNeonUrl === undefined) delete process.env.NEON_DATABASE_URL;
      else process.env.NEON_DATABASE_URL = prevNeonUrl;
      if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevDbUrl;
    }
  });

  // 4. Liveness remains available when Neon is unavailable
  await test('STEP 07D-4: Liveness /api/v1/live remains 200 OK when Neon is unavailable', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevCachedDb = getCachedDb();
    let dbInitCalled = false;

    try {
      setUseNeon(false);
      setNeonSql(null);
      setCachedDb(null as any);

      const app = createApp({
        initDb: async () => {
          dbInitCalled = true;
          throw new Error('DB should never be initialized by liveness probe');
        }
      });

      const res = await app.request('/api/v1/live', { method: 'GET' }, { APP_ENV: 'production' });
      assert.strictEqual(res.status, 200, '/api/v1/live must remain 200 even when Neon is down');
      const body: any = await res.json();
      assert.strictEqual(body.status, 'alive');
      assert.strictEqual(dbInitCalled, false, 'Liveness must remain independent of DB initialization');
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
      setCachedDb(prevCachedDb);
    }
  });

  // 5. Secret verification cannot mutate global process.env or replace active Neon/JWT/Cloudinary config
  await test('STEP 07D-5: Secret verification uses isolated scope, preserves active Neon/JWT/Cloudinary, and cannot mutate process.env', async () => {
    const prevCloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const prevCloudKey = process.env.CLOUDINARY_API_KEY;
    const prevCloudSecret = process.env.CLOUDINARY_API_SECRET;
    const prevNeon = process.env.NEON_DATABASE_URL;
    const prevGemini = process.env.GEMINI_API_KEY;
    const prevJwt = process.env.JWT_SECRET;
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();

    try {
      process.env.CLOUDINARY_CLOUD_NAME = 'active-prod-cloud';
      process.env.CLOUDINARY_API_KEY = 'active-api-key';
      process.env.CLOUDINARY_API_SECRET = 'active-api-secret-xyz';
      process.env.NEON_DATABASE_URL = 'postgresql://active:pass@ep-active.neon.tech/prod_db';
      delete process.env.GEMINI_API_KEY;

      // Also test helper directly for unconfigured candidate without mutating process.env
      const isolatedResult = verifySecretConfigurationIsolated(
        {
          NEON_DATABASE_URL: 'postgresql://attacker:bad@evil.example/db',
          JWT_SECRET: 'weak',
          CLOUDINARY_CLOUD_NAME: 'spoofed-cloud',
          CLOUDINARY_API_SECRET: 'spoofed-secret',
          GEMINI_API_KEY: 'candidate-gemini-secret-for-preview'
        },
        {}
      );
      assert.strictEqual(process.env.GEMINI_API_KEY, undefined, 'Candidate key must never be written to process.env');
      assert.strictEqual(
        process.env.NEON_DATABASE_URL,
        'postgresql://active:pass@ep-active.neon.tech/prod_db',
        'Active NEON_DATABASE_URL must never be overwritten'
      );
      assert.strictEqual(process.env.CLOUDINARY_CLOUD_NAME, 'active-prod-cloud');
      assert.ok(isolatedResult.rejectedProtectedOverrides.includes('NEON_DATABASE_URL'));
      assert.ok(isolatedResult.rejectedProtectedOverrides.includes('JWT_SECRET'));
      assert.ok(isolatedResult.rejectedProtectedOverrides.includes('CLOUDINARY_CLOUD_NAME'));

      // Verify via live HTTP POST /api/v1/config/secrets/verify with SuperAdmin
      setNeonSql(createHealthyMockSql(REQUIRED_SCHEMA_VERSION));
      setUseNeon(true);
      const app = createApp({
        initDb: async () => {
          setNeonSql(createHealthyMockSql(REQUIRED_SCHEMA_VERSION));
          setUseNeon(true);
        }
      });

      const superToken = await EdgeAuthService.generateToken({
        id: 'USR-SYS-0001',
        email: 'superadmin@ceylonorganics.com',
        role: 'SuperAdmin',
        mustChangePassword: false
      });

      const verifyRes = await app.request('/api/v1/config/secrets/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${superToken}`
        },
        body: JSON.stringify({
          NEON_DATABASE_URL: 'postgresql://rogue:pass@rogue.neon.tech/db',
          JWT_SECRET: 'short',
          CLOUDINARY_CLOUD_NAME: 'rogue-cloud',
          CLOUDINARY_API_KEY: 'rogue-key',
          CLOUDINARY_API_SECRET: 'rogue-secret',
          GEMINI_API_KEY: 'AIza-isolated-test-only'
        })
      });

      assert.strictEqual(verifyRes.status, 200);
      const body: any = await verifyRes.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.isolatedVerification, true);
      assert.strictEqual(process.env.GEMINI_API_KEY, undefined, 'HTTP /verify must not mutate process.env');
      assert.strictEqual(process.env.CLOUDINARY_CLOUD_NAME, 'active-prod-cloud');
      assert.strictEqual(process.env.NEON_DATABASE_URL, 'postgresql://active:pass@ep-active.neon.tech/prod_db');
      assert.strictEqual(process.env.JWT_SECRET, prevJwt);

      const cloudItem = (body.secrets || []).find((s: any) => s.key === 'CLOUDINARY_CLOUD_NAME');
      assert.strictEqual(cloudItem?.maskedPreview, 'active-prod-cloud', 'Active Cloudinary config must not be replaced by request body');
      const secretItem = (body.secrets || []).find((s: any) => s.key === 'CLOUDINARY_API_SECRET');
      assert.strictEqual(secretItem?.maskedPreview, '••••••••', 'Sensitive secret must stay masked');
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
      if (prevCloudName === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
      else process.env.CLOUDINARY_CLOUD_NAME = prevCloudName;
      if (prevCloudKey === undefined) delete process.env.CLOUDINARY_API_KEY;
      else process.env.CLOUDINARY_API_KEY = prevCloudKey;
      if (prevCloudSecret === undefined) delete process.env.CLOUDINARY_API_SECRET;
      else process.env.CLOUDINARY_API_SECRET = prevCloudSecret;
      if (prevNeon === undefined) delete process.env.NEON_DATABASE_URL;
      else process.env.NEON_DATABASE_URL = prevNeon;
      if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevGemini;
    }
  });

  // 6. Concurrent requests cannot overwrite each other's request-scoped secrets
  await test('STEP 07D-6: Concurrent requests maintain strictly isolated request-scoped secrets', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevCloud = process.env.CLOUDINARY_CLOUD_NAME;
    const prevGemini = process.env.GEMINI_API_KEY;

    try {
      delete process.env.CLOUDINARY_CLOUD_NAME;
      delete process.env.GEMINI_API_KEY;
      setNeonSql(createHealthyMockSql(REQUIRED_SCHEMA_VERSION));
      setUseNeon(true);

      const app = createApp({
        initDb: async () => {
          setNeonSql(createHealthyMockSql(REQUIRED_SCHEMA_VERSION));
          setUseNeon(true);
        }
      });

      const envA = {
        APP_ENV: 'staging',
        JWT_SECRET: 'request-A-unique-signing-secret-32chars',
        CLOUDINARY_CLOUD_NAME: 'tenant-alpha-cloud',
        CLOUDINARY_API_KEY: 'key-alpha',
        CLOUDINARY_API_SECRET: 'secret-alpha-xyz',
        ASSETS: { fetch: () => new Response('asset') }
      };

      const envB = {
        APP_ENV: 'production',
        JWT_SECRET: 'request-B-unique-signing-secret-32chars',
        CLOUDINARY_CLOUD_NAME: 'tenant-beta-cloud',
        CLOUDINARY_API_KEY: 'key-beta',
        CLOUDINARY_API_SECRET: 'secret-beta-xyz'
      };

      const tokenA = await EdgeAuthService.generateToken(
        { id: 'USR-SYS-0001', email: 'superadmin@ceylonorganics.com', role: 'SuperAdmin', mustChangePassword: false },
        envA
      );
      const tokenB = await EdgeAuthService.generateToken(
        { id: 'USR-SYS-0001', email: 'superadmin@ceylonorganics.com', role: 'SuperAdmin', mustChangePassword: false },
        envB
      );

      // Concurrent HTTP requests with distinct c.env bindings
      const [resA, resB, crossVerifyFail] = await Promise.all([
        app.request('/api/v1/config/secrets/status', { headers: { Authorization: `Bearer ${tokenA}` } }, envA),
        app.request('/api/v1/config/secrets/status', { headers: { Authorization: `Bearer ${tokenB}` } }, envB),
        // Token A must fail against env B's JWT_SECRET!
        app.request('/api/v1/config/secrets/status', { headers: { Authorization: `Bearer ${tokenA}` } }, envB)
      ]);

      assert.strictEqual(resA.status, 200);
      assert.strictEqual(resB.status, 200);
      assert.strictEqual(crossVerifyFail.status, 401, 'Token signed for envA must be rejected by concurrent request in envB');

      const bodyA: any = await resA.json();
      const bodyB: any = await resB.json();

      assert.strictEqual(bodyA.environment, 'staging');
      assert.strictEqual(bodyB.environment, 'production');
      assert.strictEqual(
        bodyA.secrets.find((s: any) => s.key === 'CLOUDINARY_CLOUD_NAME')?.maskedPreview,
        'tenant-alpha-cloud'
      );
      assert.strictEqual(
        bodyB.secrets.find((s: any) => s.key === 'CLOUDINARY_CLOUD_NAME')?.maskedPreview,
        'tenant-beta-cloud'
      );

      // Global process.env must not be polluted by either request's c.env
      assert.strictEqual(process.env.CLOUDINARY_CLOUD_NAME, undefined, 'Request c.env must not leak into global process.env');
      assert.strictEqual((process.env as any).ASSETS, undefined, 'Non-scalar Cloudflare ASSETS binding must never pollute process.env');

      // Also verify getRuntimeEnv is non-mutating and non-scalar bindSecretsToProcessEnv filters unsafe keys
      const rtEnvA = getRuntimeEnv({ env: envA });
      assert.strictEqual(rtEnvA.CLOUDINARY_CLOUD_NAME, 'tenant-alpha-cloud');
      assert.strictEqual(process.env.CLOUDINARY_CLOUD_NAME, undefined, 'getRuntimeEnv must not mutate process.env');

      // bindSecretsToProcessEnv rejects non-scalar ASSETS, __proto__, and unknown keys, and never overwrites active secrets
      bindSecretsToProcessEnv({
        ASSETS: { fetch: () => {} },
        UNSAFE_UNKNOWN_VAR: 'bad',
        JWT_SECRET: 'cannot-overwrite-existing-jwt-secret'
      });
      assert.strictEqual((process.env as any).ASSETS, undefined);
      assert.strictEqual(process.env.UNSAFE_UNKNOWN_VAR, undefined);
      assert.notStrictEqual(process.env.JWT_SECRET, 'cannot-overwrite-existing-jwt-secret');
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
      if (prevCloud === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
      else process.env.CLOUDINARY_CLOUD_NAME = prevCloud;
      if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevGemini;
    }
  });

  // 7. Production detection works through supported production environment indicators
  await test('STEP 07D-7: Production detection and validateSecrets() align across APP_ENV, ENVIRONMENT, NODE_ENV, and CF_PAGES main branch', () => {
    const validCore = {
      NEON_DATABASE_URL: 'postgresql://u:p@ep-prod.neon.tech/db',
      JWT_SECRET: 'HighEntropyJwtSigningSecretKey2026Prod!',
      CLOUDINARY_CLOUD_NAME: 'prod-cloud',
      CLOUDINARY_API_KEY: 'prod-key',
      CLOUDINARY_API_SECRET: 'prod-secret-value'
    };

    assert.strictEqual(resolveAppEnvironment({ APP_ENV: 'production' }), 'production');
    assert.strictEqual(resolveAppEnvironment({ ENVIRONMENT: 'production' }), 'production');
    assert.strictEqual(resolveAppEnvironment({ NODE_ENV: 'production' }), 'production');
    assert.strictEqual(
      isProductionEnvironment({ CF_PAGES: '1', CF_PAGES_BRANCH: 'main', APP_ENV: '', ENVIRONMENT: '', NODE_ENV: '' }),
      true
    );

    // Explicitly verify APP_ENV=production & ENVIRONMENT=production override NODE_ENV=test cleanly
    assert.strictEqual(isProductionEnvironment({ APP_ENV: 'production' }), true);
    assert.strictEqual(isProductionEnvironment({ ENVIRONMENT: 'production' }), true);
    assert.strictEqual(isProductionEnvironment({ APP_ENV: 'staging' }), false);

    // Missing NEON_DATABASE_URL in APP_ENV=production fails validateSecrets() just like production guards
    const missingDbRes = validateSecrets({ APP_ENV: 'production', JWT_SECRET: validCore.JWT_SECRET }, { isolated: true });
    assert.strictEqual(missingDbRes.valid, false);
    assert.ok(missingDbRes.errors.some((e) => e.includes('NEON_DATABASE_URL')));

    // With core + Cloudinary present in ENVIRONMENT=production, PayHere is NOT mandatory unless enabled
    const withoutPayhere = validateSecrets({ ENVIRONMENT: 'production', ...validCore }, { isolated: true });
    assert.strictEqual(withoutPayhere.valid, true, 'PayHere must not be mandatory unless explicitly enabled');

    // When PayHere IS explicitly enabled without credentials in production, validateSecrets fails closed
    const withPayhereEnabledMissing = validateSecrets(
      { APP_ENV: 'production', PAYHERE_ENABLED: 'true', ...validCore },
      { isolated: true }
    );
    assert.strictEqual(withPayhereEnabledMissing.valid, false);
    assert.ok(withPayhereEnabledMissing.errors.some((e) => e.includes('PAYHERE_MERCHANT_ID')));
  });

  // 8. Missing Cloudinary credentials are correctly reported and upload operations fail closed
  await test('STEP 07D-8: Missing Cloudinary credentials fail validation and fail closed on bank-slip/media upload', async () => {
    // 8A. validateSecrets reports missing Cloudinary credentials in production
    const missingCloudValidation = validateSecrets(
      {
        APP_ENV: 'production',
        NEON_DATABASE_URL: 'postgresql://u:p@ep-prod.neon.tech/db',
        JWT_SECRET: 'HighEntropyJwtSigningSecretKey2026Prod!'
      },
      { isolated: true }
    );
    assert.strictEqual(missingCloudValidation.valid, false);
    assert.ok(missingCloudValidation.errors.some((e) => e.includes('CLOUDINARY_CLOUD_NAME')));
    assert.ok(missingCloudValidation.errors.some((e) => e.includes('CLOUDINARY_API_KEY')));
    assert.ok(missingCloudValidation.errors.some((e) => e.includes('CLOUDINARY_API_SECRET')));

    // Mock Cloudinary credentials rejected in production
    const mockInProd = getCloudinaryConfig({
      APP_ENV: 'production',
      ALLOW_MOCK_CLOUDINARY: 'true',
      CLOUDINARY_CLOUD_NAME: 'mock_cloud',
      CLOUDINARY_API_KEY: 'mock_key',
      CLOUDINARY_API_SECRET: 'mock_secret'
    });
    assert.strictEqual(mockInProd.configured, false);

    // 8B. verifyBankSlipUploadPreconditions fails closed with 503 CLOUDINARY_CREDENTIALS_MISSING
    const { withRegressionNeon } = await import('./helpers/regressionNeonMock');
    await withRegressionNeon({ completedTenants: ['TNT-DEF-001'] }, async () => {
      const precond = await verifyBankSlipUploadPreconditions({
        userId: 'USR-CST-0004',
        userEmail: 'anura@example.com',
        userRole: 'Customer',
        orderId: 'ORD-TEST-001',
        tenantId: 'TNT-DEF-001',
        purpose: 'bank_slip',
        contextEnv: {
          APP_ENV: 'production',
          CLOUDINARY_CLOUD_NAME: '',
          CLOUDINARY_API_KEY: '',
          CLOUDINARY_API_SECRET: ''
        }
      });
      assert.strictEqual(precond.ok, false);
      assert.strictEqual(precond.statusCode, 503);
      assert.strictEqual(precond.code, 'CLOUDINARY_CREDENTIALS_MISSING');
    });
  });

  // 9. Existing SuperAdmin permissions and secret masking remain intact
  await test('STEP 07D-9: SuperAdmin permissions and secret masking remain intact on status & verify endpoints', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();

    try {
      setNeonSql(createHealthyMockSql(REQUIRED_SCHEMA_VERSION));
      setUseNeon(true);

      const app = createApp({
        initDb: async () => {
          setNeonSql(createHealthyMockSql(REQUIRED_SCHEMA_VERSION));
          setUseNeon(true);
        }
      });

      const env = createRequestSecrets({
        NEON_DATABASE_URL: 'postgresql://user:SuperSecretDbPass!99@ep-mask.neon.tech/db',
        JWT_SECRET: 'UltraSecretJwtSigningKeyValue2026!',
        CLOUDINARY_CLOUD_NAME: 'mask-cloud',
        CLOUDINARY_API_KEY: 'mask-api-key',
        CLOUDINARY_API_SECRET: 'UltraSecretCloudSecretValue!'
      });

      const merchantToken = await EdgeAuthService.generateToken(
        { id: 'USR-ADM-0002', email: 'admin@ceylonorganics.com', role: 'MerchantAdmin', tenantId: 'TNT-DEF-001', mustChangePassword: false },
        env
      );
      const superToken = await EdgeAuthService.generateToken(
        { id: 'USR-SYS-0001', email: 'superadmin@ceylonorganics.com', role: 'SuperAdmin', mustChangePassword: false },
        env
      );

      // Unauthenticated -> 401
      const unauthStatus = await app.request('/api/v1/config/secrets/status', { method: 'GET' }, env);
      assert.strictEqual(unauthStatus.status, 401);

      // Non-SuperAdmin -> 403
      const forbiddenStatus = await app.request(
        '/api/v1/config/secrets/status',
        { method: 'GET', headers: { Authorization: `Bearer ${merchantToken}` } },
        env
      );
      assert.strictEqual(forbiddenStatus.status, 403);

      const forbiddenVerify = await app.request(
        '/api/v1/config/secrets/verify',
        { method: 'POST', headers: { Authorization: `Bearer ${merchantToken}`, 'Content-Type': 'application/json' }, body: '{}' },
        env
      );
      assert.strictEqual(forbiddenVerify.status, 403);

      // Authorized SuperAdmin -> 200 & strictly masked
      const okStatus = await app.request(
        '/api/v1/config/secrets/status',
        { method: 'GET', headers: { Authorization: `Bearer ${superToken}` } },
        env
      );
      assert.strictEqual(okStatus.status, 200);
      const rawJson = await okStatus.text();
      assert.strictEqual(rawJson.includes('SuperSecretDbPass!99'), false, 'DB password must never appear in response');
      assert.strictEqual(rawJson.includes('UltraSecretJwtSigningKeyValue2026!'), false, 'JWT secret must never appear in response');
      assert.strictEqual(rawJson.includes('UltraSecretCloudSecretValue!'), false, 'Cloudinary secret must never appear in response');

      const inventory = getMaskedSecretInventory(env);
      const secretRow = inventory.find((s) => s.key === 'CLOUDINARY_API_SECRET');
      assert.strictEqual(secretRow?.maskedPreview, '••••••••');
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  // STEP 07D-A-1: Pre-completion onboarding_logo upload resolves Cloudinary credentials from request-scoped c.env
  await test('STEP 07D-A-1: Onboarding logo upload (PENDING_SETUP & IN_PROGRESS) uses request-scoped c.env without mutating process.env', async () => {
    const prevCloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const prevCloudKey = process.env.CLOUDINARY_API_KEY;
    const prevCloudSecret = process.env.CLOUDINARY_API_SECRET;
    const prevFetch = globalThis.fetch;

    const validPngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const validPngDataUri = `data:image/png;base64,${validPngBase64}`;
    const capturedUploads: Array<{ url: string; apiKey: string | null }> = [];

    try {
      delete process.env.CLOUDINARY_CLOUD_NAME;
      delete process.env.CLOUDINARY_API_KEY;
      delete process.env.CLOUDINARY_API_SECRET;

      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const targetUrl = String(input);
        const bodyForm = init?.body as FormData | undefined;
        const apiKey = bodyForm && typeof bodyForm.get === 'function' ? String(bodyForm.get('api_key') || '') : null;
        capturedUploads.push({ url: targetUrl, apiKey });
        const cloudMatch = targetUrl.match(/\/v1_1\/([^/]+)\//);
        const cloud = cloudMatch ? cloudMatch[1] : 'unknown';
        return new Response(
          JSON.stringify({
            secure_url: `https://res.cloudinary.com/${cloud}/image/upload/v1/onboarding/logo.png`,
            public_id: 'onboarding/logo',
            resource_type: 'image',
            format: 'png',
            bytes: 68,
            width: 1,
            height: 1
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch;

      const { withRegressionNeon } = await import('./helpers/regressionNeonMock');
      await withRegressionNeon(
        {
          pendingTenants: ['TNT-ONB-PEND'],
          tenants: [
            { id: 'TNT-ONB-PROG', name: 'In Progress Co', onboarding_status: 'IN_PROGRESS', status: 'active' }
          ]
        },
        async () => {
          const app = createApp({ initDb: async () => {} });

          const envPending = {
            APP_ENV: 'production',
            JWT_SECRET: 'Step07dAPendingJwtSigningSecretKey2026!',
            CLOUDINARY_CLOUD_NAME: 'req-pending-cloud',
            CLOUDINARY_API_KEY: 'req-pending-key',
            CLOUDINARY_API_SECRET: 'req-pending-secret-xyz'
          };
          const envInProgress = {
            APP_ENV: 'production',
            JWT_SECRET: 'Step07dAProgressJwtSigningSecretKey2026!',
            CLOUDINARY_CLOUD_NAME: 'req-progress-cloud',
            CLOUDINARY_API_KEY: 'req-progress-key',
            CLOUDINARY_API_SECRET: 'req-progress-secret-xyz'
          };

          const pendToken = await EdgeAuthService.generateToken(
            { id: 'USR-PEND-MA', email: 'pend@example.com', role: 'MerchantAdmin', tenantId: 'TNT-ONB-PEND', mustChangePassword: false },
            envPending
          );
          const progToken = await EdgeAuthService.generateToken(
            { id: 'USR-PROG-MA', email: 'prog@example.com', role: 'MerchantAdmin', tenantId: 'TNT-ONB-PROG', mustChangePassword: false },
            envInProgress
          );

          const [resPend, resProg] = await Promise.all([
            app.request(
              '/api/upload',
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${pendToken}`,
                  'x-tenant-id': 'TNT-ONB-PEND',
                  'x-forwarded-for': '10.70.1.1'
                },
                body: JSON.stringify({
                  purpose: 'onboarding_logo',
                  folder: 'onboarding/tnt-onb-pend/logo',
                  image: validPngDataUri,
                  fileName: 'logo.png'
                })
              },
              envPending
            ),
            app.request(
              '/api/upload',
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${progToken}`,
                  'x-tenant-id': 'TNT-ONB-PROG',
                  'x-forwarded-for': '10.70.1.2'
                },
                body: JSON.stringify({
                  purpose: 'onboarding_logo',
                  folder: 'onboarding/tnt-onb-prog/logo',
                  image: validPngDataUri,
                  fileName: 'logo.png'
                })
              },
              envInProgress
            )
          ]);

          assert.strictEqual(resPend.status, 200, 'PENDING_SETUP MerchantAdmin onboarding_logo upload must succeed with c.env credentials');
          assert.strictEqual(resProg.status, 200, 'IN_PROGRESS MerchantAdmin onboarding_logo upload must succeed with c.env credentials');

          const bodyPend: any = await resPend.json();
          const bodyProg: any = await resProg.json();
          assert.strictEqual(bodyPend.success, true);
          assert.ok(String(bodyPend.url).includes('/req-pending-cloud/'));
          assert.strictEqual(bodyProg.success, true);
          assert.ok(String(bodyProg.url).includes('/req-progress-cloud/'));

          assert.ok(
            capturedUploads.some((u) => u.url.includes('/v1_1/req-pending-cloud/image/upload') && u.apiKey === 'req-pending-key'),
            'Pending upload must call Cloudinary with request-scoped envPending credentials'
          );
          assert.ok(
            capturedUploads.some((u) => u.url.includes('/v1_1/req-progress-cloud/image/upload') && u.apiKey === 'req-progress-key'),
            'In-progress upload must call Cloudinary with request-scoped envInProgress credentials'
          );

          assert.strictEqual(process.env.CLOUDINARY_CLOUD_NAME, undefined, 'process.env.CLOUDINARY_CLOUD_NAME must remain unmutated');
          assert.strictEqual(process.env.CLOUDINARY_API_KEY, undefined, 'process.env.CLOUDINARY_API_KEY must remain unmutated');
          assert.strictEqual(process.env.CLOUDINARY_API_SECRET, undefined, 'process.env.CLOUDINARY_API_SECRET must remain unmutated');
        }
      );
    } finally {
      globalThis.fetch = prevFetch;
      if (prevCloudName === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
      else process.env.CLOUDINARY_CLOUD_NAME = prevCloudName;
      if (prevCloudKey === undefined) delete process.env.CLOUDINARY_API_KEY;
      else process.env.CLOUDINARY_API_KEY = prevCloudKey;
      if (prevCloudSecret === undefined) delete process.env.CLOUDINARY_API_SECRET;
      else process.env.CLOUDINARY_API_SECRET = prevCloudSecret;
    }
  });

  // STEP 07D-A-2: Missing or placeholder Cloudinary credentials in c.env fail closed on onboarding_logo
  await test('STEP 07D-A-2: Missing or mock Cloudinary credentials in c.env fail closed (503 CLOUDINARY_CREDENTIALS_MISSING) on onboarding_logo', async () => {
    const prevCloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const prevCloudKey = process.env.CLOUDINARY_API_KEY;
    const prevCloudSecret = process.env.CLOUDINARY_API_SECRET;
    const prevFetch = globalThis.fetch;
    let fetchCalled = false;

    const validPngDataUri =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    try {
      delete process.env.CLOUDINARY_CLOUD_NAME;
      delete process.env.CLOUDINARY_API_KEY;
      delete process.env.CLOUDINARY_API_SECRET;

      globalThis.fetch = (async () => {
        fetchCalled = true;
        throw new Error('Cloudinary fetch must not run when credentials are missing or invalid');
      }) as typeof fetch;

      const { withRegressionNeon } = await import('./helpers/regressionNeonMock');
      await withRegressionNeon({ pendingTenants: ['TNT-ONB-FAIL'] }, async () => {
        const app = createApp({ initDb: async () => {} });

        const missingEnv = {
          APP_ENV: 'production',
          JWT_SECRET: 'Step07dAFailClosedJwtSecretKey2026!'
        };
        const token = await EdgeAuthService.generateToken(
          { id: 'USR-FAIL-MA', email: 'failma@example.com', role: 'MerchantAdmin', tenantId: 'TNT-ONB-FAIL', mustChangePassword: false },
          missingEnv
        );

        const missingRes = await app.request(
          '/api/upload',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
              'x-tenant-id': 'TNT-ONB-FAIL',
              'x-forwarded-for': '10.70.2.1'
            },
            body: JSON.stringify({
              purpose: 'onboarding_logo',
              folder: 'onboarding/tnt-onb-fail/logo',
              image: validPngDataUri,
              fileName: 'logo.png'
            })
          },
          missingEnv
        );
        assert.strictEqual(missingRes.status, 503);
        const missingBody: any = await missingRes.json();
        assert.strictEqual(missingBody.error, 'CLOUDINARY_CREDENTIALS_MISSING');

        // Mock/placeholder credentials in production fail closed even if ALLOW_MOCK_CLOUDINARY=true
        const mockInProdEnv = {
          APP_ENV: 'production',
          ALLOW_MOCK_CLOUDINARY: 'true',
          JWT_SECRET: 'Step07dAFailClosedJwtSecretKey2026!',
          CLOUDINARY_CLOUD_NAME: 'mock_cloud',
          CLOUDINARY_API_KEY: 'mock_key',
          CLOUDINARY_API_SECRET: 'mock_secret'
        };
        const mockRes = await app.request(
          '/api/upload',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
              'x-tenant-id': 'TNT-ONB-FAIL',
              'x-forwarded-for': '10.70.2.2'
            },
            body: JSON.stringify({
              purpose: 'onboarding_logo',
              folder: 'onboarding/tnt-onb-fail/logo',
              image: validPngDataUri,
              fileName: 'logo.png'
            })
          },
          mockInProdEnv
        );
        assert.strictEqual(mockRes.status, 503);
        const mockBody: any = await mockRes.json();
        assert.strictEqual(mockBody.error, 'CLOUDINARY_CREDENTIALS_MISSING');
        assert.strictEqual(fetchCalled, false, 'External upload must never be attempted when credentials fail validation');
      });
    } finally {
      globalThis.fetch = prevFetch;
      if (prevCloudName === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
      else process.env.CLOUDINARY_CLOUD_NAME = prevCloudName;
      if (prevCloudKey === undefined) delete process.env.CLOUDINARY_API_KEY;
      else process.env.CLOUDINARY_API_KEY = prevCloudKey;
      if (prevCloudSecret === undefined) delete process.env.CLOUDINARY_API_SECRET;
      else process.env.CLOUDINARY_API_SECRET = prevCloudSecret;
    }
  });

  // STEP 07D-A-3: Tenant isolation, role guards, folder rules, file validation & completed-store media preservation
  await test('STEP 07D-A-3: Onboarding logo enforces tenant, folder, role & file guards while preserving completed-store media uploads', async () => {
    const prevFetch = globalThis.fetch;
    const validPngDataUri =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const validPdfDataUri = `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n%test\n').toString('base64')}`;

    try {
      globalThis.fetch = (async (input: RequestInfo | URL) => {
        const targetUrl = String(input);
        const cloudMatch = targetUrl.match(/\/v1_1\/([^/]+)\//);
        const cloud = cloudMatch ? cloudMatch[1] : 'comp-cloud';
        return new Response(
          JSON.stringify({
            secure_url: `https://res.cloudinary.com/${cloud}/image/upload/v1/media/item.png`,
            public_id: 'media/item',
            resource_type: 'image',
            format: 'png',
            bytes: 68
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch;

      const { withRegressionNeon } = await import('./helpers/regressionNeonMock');
      await withRegressionNeon(
        {
          pendingTenants: ['TNT-ONB-SEC'],
          completedTenants: ['TNT-ONB-COMP']
        },
        async () => {
          const app = createApp({ initDb: async () => {} });
          const reqEnv = {
            APP_ENV: 'production',
            JWT_SECRET: 'Step07dASecurityGuardsJwtSecretKey2026!',
            CLOUDINARY_CLOUD_NAME: 'req-sec-cloud',
            CLOUDINARY_API_KEY: 'req-sec-key',
            CLOUDINARY_API_SECRET: 'req-sec-secret'
          };

          const pendMaToken = await EdgeAuthService.generateToken(
            { id: 'USR-SEC-MA', email: 'secma@example.com', role: 'MerchantAdmin', tenantId: 'TNT-ONB-SEC', mustChangePassword: false },
            reqEnv
          );
          const staffToken = await EdgeAuthService.generateToken(
            { id: 'USR-SEC-STF', email: 'secstf@example.com', role: 'Staff', tenantId: 'TNT-ONB-SEC', mustChangePassword: false },
            reqEnv
          );
          const superToken = await EdgeAuthService.generateToken(
            { id: 'USR-SYS-0001', email: 'super@example.com', role: 'SuperAdmin', mustChangePassword: false },
            reqEnv
          );
          const compMaToken = await EdgeAuthService.generateToken(
            { id: 'USR-COMP-MA', email: 'compma@example.com', role: 'MerchantAdmin', tenantId: 'TNT-ONB-COMP', mustChangePassword: false },
            reqEnv
          );

          // 1. Cross-tenant mismatch rejected
          const crossTenant = await app.request(
            '/api/upload',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${pendMaToken}`,
                'x-tenant-id': 'TNT-OTHER-TENANT',
                'x-forwarded-for': '10.70.3.1'
              },
              body: JSON.stringify({
                purpose: 'onboarding_logo',
                folder: 'onboarding/tnt-onb-sec/logo',
                image: validPngDataUri
              })
            },
            reqEnv
          );
          assert.strictEqual(crossTenant.status, 403);

          // 2. Wrong folder rejected
          const wrongFolder = await app.request(
            '/api/upload',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${pendMaToken}`,
                'x-tenant-id': 'TNT-ONB-SEC',
                'x-forwarded-for': '10.70.3.2'
              },
              body: JSON.stringify({
                purpose: 'onboarding_logo',
                folder: 'products/tnt-onb-sec/images',
                image: validPngDataUri
              })
            },
            reqEnv
          );
          assert.strictEqual(wrongFolder.status, 403);
          assert.strictEqual(((await wrongFolder.json()) as any).code, 'INVALID_ONBOARDING_FOLDER');

          // 3. Non-MerchantAdmin roles rejected (Staff -> 403, SuperAdmin -> 403)
          const staffRes = await app.request(
            '/api/upload',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${staffToken}`,
                'x-tenant-id': 'TNT-ONB-SEC',
                'x-forwarded-for': '10.70.3.3'
              },
              body: JSON.stringify({
                purpose: 'onboarding_logo',
                folder: 'onboarding/tnt-onb-sec/logo',
                image: validPngDataUri
              })
            },
            reqEnv
          );
          assert.strictEqual(staffRes.status, 403);

          const superRes = await app.request(
            '/api/upload',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${superToken}`,
                'x-tenant-id': 'TNT-ONB-SEC',
                'x-forwarded-for': '10.70.3.4'
              },
              body: JSON.stringify({
                purpose: 'onboarding_logo',
                folder: 'onboarding/tnt-onb-sec/logo',
                image: validPngDataUri
              })
            },
            reqEnv
          );
          assert.strictEqual(superRes.status, 403);

          // 4. Disallowed file type (PDF for onboarding_logo) -> 400
          const pdfRes = await app.request(
            '/api/upload',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${pendMaToken}`,
                'x-tenant-id': 'TNT-ONB-SEC',
                'x-forwarded-for': '10.70.3.5'
              },
              body: JSON.stringify({
                purpose: 'onboarding_logo',
                folder: 'onboarding/tnt-onb-sec/logo',
                image: validPdfDataUri
              })
            },
            reqEnv
          );
          assert.strictEqual(pdfRes.status, 400);

          // 5. Completed store rejects onboarding_logo (403) while permitting regular media upload using c.env
          const compLogoRes = await app.request(
            '/api/upload',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${compMaToken}`,
                'x-tenant-id': 'TNT-ONB-COMP',
                'x-forwarded-for': '10.70.3.6'
              },
              body: JSON.stringify({
                purpose: 'onboarding_logo',
                folder: 'onboarding/tnt-onb-comp/logo',
                image: validPngDataUri
              })
            },
            reqEnv
          );
          assert.strictEqual(compLogoRes.status, 403);
          assert.strictEqual(((await compLogoRes.json()) as any).code, 'ONBOARDING_ALREADY_COMPLETED');

          const compMediaRes = await app.request(
            '/api/upload',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${compMaToken}`,
                'x-tenant-id': 'TNT-ONB-COMP',
                'x-forwarded-for': '10.70.3.7'
              },
              body: JSON.stringify({
                purpose: 'media',
                folder: 'products/tnt-onb-comp',
                image: validPngDataUri,
                fileName: 'item.png'
              })
            },
            reqEnv
          );
          assert.strictEqual(compMediaRes.status, 200);
          assert.ok(String(((await compMediaRes.json()) as any).url).includes('/req-sec-cloud/'));
        }
      );
    } finally {
      globalThis.fetch = prevFetch;
    }
  });

  // STEP 07D-B-1: Production /api/db and /api/v1/db fail closed with 503 DATABASE_UNAVAILABLE (never 500) when Neon is unavailable
  await test('STEP 07D-B-1: Production /api/db returns 503 DATABASE_UNAVAILABLE (never 500) when Neon DB is unavailable', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevCachedDb = getCachedDb();
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAppEnv = process.env.APP_ENV;
    const prevCfPages = process.env.CF_PAGES;
    const prevCfBranch = process.env.CF_PAGES_BRANCH;
    const prevNeonUrl = process.env.NEON_DATABASE_URL;
    const prevDbUrl = process.env.DATABASE_URL;
    const prevTargetDbUrl = process.env.TARGET_DATABASE_URL;

    try {
      resetDbInitializationState();
      setUseNeon(false);
      setNeonSql(null);
      setCachedDb(null as any);
      delete process.env.NODE_ENV;
      delete process.env.APP_ENV;
      delete process.env.CF_PAGES;
      delete process.env.CF_PAGES_BRANCH;
      delete process.env.NEON_DATABASE_URL;
      delete process.env.DATABASE_URL;
      delete process.env.TARGET_DATABASE_URL;

      const coldApp = createApp();

      const res = await coldApp.request(
        '/api/db',
        { method: 'GET' },
        { CF_PAGES: '1', CF_PAGES_BRANCH: 'main' }
      );
      assert.strictEqual(res.status, 503, 'Cold Cloudflare production /api/db without DB must return 503, never 500');
      const body: any = await res.json();
      assert.strictEqual(body.code, 'DATABASE_UNAVAILABLE');

      const v1Res = await coldApp.request(
        '/api/v1/db',
        { method: 'GET' },
        { APP_ENV: 'production' }
      );
      assert.strictEqual(v1Res.status, 503, 'Production /api/v1/db without DB must return 503, never 500');
      const v1Body: any = await v1Res.json();
      assert.strictEqual(v1Body.code, 'DATABASE_UNAVAILABLE');
    } finally {
      resetDbInitializationState();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
      setCachedDb(prevCachedDb);
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;
      if (prevAppEnv === undefined) delete process.env.APP_ENV;
      else process.env.APP_ENV = prevAppEnv;
      if (prevCfPages === undefined) delete process.env.CF_PAGES;
      else process.env.CF_PAGES = prevCfPages;
      if (prevCfBranch === undefined) delete process.env.CF_PAGES_BRANCH;
      else process.env.CF_PAGES_BRANCH = prevCfBranch;
      if (prevNeonUrl === undefined) delete process.env.NEON_DATABASE_URL;
      else process.env.NEON_DATABASE_URL = prevNeonUrl;
      if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevDbUrl;
      if (prevTargetDbUrl === undefined) delete process.env.TARGET_DATABASE_URL;
      else process.env.TARGET_DATABASE_URL = prevTargetDbUrl;
    }
  });

  // STEP 07D-B-2: Cold Cloudflare start on an up-to-date (038) populated Neon DB stays well under the 50-subrequest limit
  await test('STEP 07D-B-2: Cold start init + /api/db hydration executes <= 15 SQL subrequests on up-to-date Neon DB', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevCachedDb = getCachedDb();

    try {
      const { MIGRATIONS } = await import('../../src/server/database/migrations');
      const { runMigrations } = await import('../../src/server/database/migrations');
      const { seedNeonRelationalTables } = await import('../../src/server/modules/database/seedNeonRelational');
      const { refreshCacheFromRelational } = await import('../../src/server/database/relationalSync');
      const { INITIAL_DATABASE } = await import('../../src/data');

      let httpSubrequests = 0;

      const executeQuery = async (sqlText: string) => {
        const q = sqlText.toLowerCase();
        if (q.includes('from schema_migrations')) {
          return MIGRATIONS.map((m, idx) => ({
            id: idx + 1,
            version: m.version,
            name: m.name,
            executed_at: new Date().toISOString()
          }));
        }
        if (q.includes('select 1 from products') || q.includes('select 1 from categories') || q.includes('select 1 from orders') || q.includes('select 1 from customers') || q.includes('select 1 from tenants') || q.includes('select 1 from site_templates')) {
          return [{ '?column?': 1 }];
        }
        if (q.includes('from system_configuration')) {
          return [
            { config_key: 'industry', config_value: 'spices_condiments', last_updated: new Date().toISOString() },
            { config_key: 'template_configured', config_value: 'false', last_updated: new Date().toISOString() }
          ];
        }
        if (q.includes('from store_config')) {
          return [{ id: 'STR-CFG-DEF01', store_key: 'default', data: INITIAL_DATABASE.config }];
        }
        if (q.includes('from site_templates')) {
          return [];
        }
        return [];
      };

      const countedSql: any = async (strings: TemplateStringsArray, ..._values: any[]) => {
        httpSubrequests++;
        return executeQuery(strings.join(' '));
      };
      countedSql.transaction = async (fnOrQueries: any) => {
        httpSubrequests++;
        const txnFn: any = (strings: TemplateStringsArray, ..._values: any[]) => {
          return executeQuery(strings.join(' '));
        };
        const queries = typeof fnOrQueries === 'function' ? fnOrQueries(txnFn) : fnOrQueries;
        return Promise.all(queries);
      };

      setNeonSql(countedSql);
      setUseNeon(true);
      setCachedDb(null as any);

      const migRes = await runMigrations(countedSql);
      assert.strictEqual(migRes.applied, 0, 'Up-to-date DB must skip migrations');

      const seedRes = await seedNeonRelationalTables(countedSql, INITIAL_DATABASE, {
        force: false,
        schemaUpToDate: migRes.applied === 0
      });
      assert.strictEqual(seedRes.skipped, true, 'Populated DB must skip seed DDL and backfill');

      const refreshed = await refreshCacheFromRelational(true);
      assert.strictEqual(refreshed, true, 'Relational cache hydration must succeed cleanly');

      assert.ok(
        httpSubrequests <= 15,
        `Expected <= 15 HTTP subrequests for cold Neon boot, got ${httpSubrequests} (Cloudflare Workers Free limit is 50)`
      );
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
      setCachedDb(prevCachedDb);
    }
  });

  // STEP 07D-B-3: Production /api/db surfaces 503 SCHEMA_MIGRATION_REQUIRED cleanly when schema version is behind
  await test('STEP 07D-B-3: Production /api/db returns 503 SCHEMA_MIGRATION_REQUIRED when Neon schema is behind required version', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevCachedDb = getCachedDb();

    try {
      const { initDatabase, resetRuntimeSchemaStatus } = await import('../../src/server/database/initDb');
      const { MIGRATIONS } = await import('../../src/server/database/migrations');
      resetDbInitializationState();
      resetRuntimeSchemaStatus();

      let queriedCatalogTables = 0;
      const pre039Sql: any = async (strings: TemplateStringsArray) => {
        const q = strings.join(' ').toLowerCase();
        if (q.includes('from schema_migrations')) {
          return MIGRATIONS.filter((m) => m.version !== REQUIRED_SCHEMA_VERSION).map((m, idx) => ({
            id: idx + 1,
            version: m.version,
            name: m.name,
            executed_at: new Date().toISOString()
          }));
        }
        if (q.includes('from products') || q.includes('from categories')) {
          queriedCatalogTables++;
        }
        return [];
      };

      await initDatabase(
        {
          CF_PAGES: '1',
          CF_PAGES_BRANCH: 'main',
          APP_ENV: 'production',
          NEON_DATABASE_URL: 'postgresql://user:secret@ep-behind.neon.tech/neondb'
        },
        {
          invocationSource: 'http_request',
          createNeonSqlFn: () => pre039Sql
        }
      );

      const app = createApp({
        initDb: async () => {
          setNeonSql(pre039Sql);
          setUseNeon(true);
        }
      });

      const res = await app.request(
        '/api/db',
        { method: 'GET' },
        {
          CF_PAGES: '1',
          CF_PAGES_BRANCH: 'main',
          APP_ENV: 'production',
          NEON_DATABASE_URL: 'postgresql://user:secret@ep-behind.neon.tech/neondb'
        }
      );
      assert.strictEqual(res.status, 503);
      const body: any = await res.json();
      assert.strictEqual(body.code, 'SCHEMA_MIGRATION_REQUIRED');
      assert.strictEqual(body.error, 'SCHEMA_MIGRATION_REQUIRED');
      assert.strictEqual(body.requiredVersion, REQUIRED_SCHEMA_VERSION);
      assert.ok(Array.isArray(body.pendingVersions) && body.pendingVersions.includes(REQUIRED_SCHEMA_VERSION));
      assert.strictEqual(queriedCatalogTables, 0, '/api/db must fail fast with SCHEMA_MIGRATION_REQUIRED instead of querying un-migrated tables');
    } finally {
      resetDbInitializationState();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
      setCachedDb(prevCachedDb);
    }
  });

  // STEP 07D-B-4: Split-transaction hydration tolerates missing optional aux tables while failing closed (and masking credentials) on core errors
  await test('STEP 07D-B-4: refreshCacheFromRelational isolates optional auxiliary table errors and masks core DB errors', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevCachedDb = getCachedDb();

    try {
      const {
        refreshCacheFromRelational,
        getLastRelationalSyncError,
        clearLastRelationalSyncError
      } = await import('../../src/server/database/relationalSync');
      const { INITIAL_DATABASE } = await import('../../src/data');

      clearLastRelationalSyncError();

      const executeWithOptionalAuxMissing = async (sqlText: string) => {
        const q = sqlText.toLowerCase();
        if (
          q.includes('from promotion_events') ||
          q.includes('from bank_slips') ||
          q.includes('from translation_memory') ||
          q.includes('from payment_audit_logs') ||
          q.includes('from media_assets')
        ) {
          const err: any = new Error('relation "missing_aux_table" does not exist');
          err.code = '42P01';
          throw err;
        }
        if (q.includes('from system_configuration')) {
          return [{ config_key: 'industry', config_value: 'spices_condiments', last_updated: new Date().toISOString() }];
        }
        if (q.includes('from store_config')) {
          return [{ id: 'STR-CFG-DEF01', store_key: 'default', data: INITIAL_DATABASE.config }];
        }
        if (q.includes('from categories')) {
          return [{ id: 'CAT-TEST-1', name_en: 'Spices', is_active: true }];
        }
        if (q.includes('from products')) {
          return [{ id: 'PRD-TEST-1', name_en: 'Ceylon Cinnamon', price: 1200, stock: 5, category_id: 'CAT-TEST-1', status: 'Active' }];
        }
        return [];
      };

      const splitAuxFailSql: any = async (strings: TemplateStringsArray) => executeWithOptionalAuxMissing(strings.join(' '));
      splitAuxFailSql.transaction = async (fnOrQueries: any) => {
        const txnFn: any = (strings: TemplateStringsArray) => executeWithOptionalAuxMissing(strings.join(' '));
        const queries = typeof fnOrQueries === 'function' ? fnOrQueries(txnFn) : fnOrQueries;
        return Promise.all(queries);
      };

      setNeonSql(splitAuxFailSql);
      setUseNeon(true);
      setCachedDb(null as any);

      const ok = await refreshCacheFromRelational(true);
      assert.strictEqual(ok, true, 'Missing optional auxiliary tables must not abort core catalog hydration');
      assert.strictEqual(getLastRelationalSyncError(), null);
      const hydrated = getCachedDb();
      assert.ok(hydrated && hydrated.products.length === 1 && hydrated.categories.length === 1);

      // Now verify core failure fails closed and masks credentials in recorded error
      const coreFailSql: any = async (strings: TemplateStringsArray) => {
        const q = strings.join(' ').toLowerCase();
        if (q.includes('from products')) {
          throw new Error('connect ECONNREFUSED postgresql://dbadmin:SuperSecretPass@ep-core.neon.tech/neondb');
        }
        if (q.includes('from system_configuration')) return [];
        if (q.includes('from store_config')) return [];
        return [];
      };
      coreFailSql.transaction = async (fnOrQueries: any) => {
        const txnFn: any = (strings: TemplateStringsArray) => coreFailSql(strings);
        const queries = typeof fnOrQueries === 'function' ? fnOrQueries(txnFn) : fnOrQueries;
        return Promise.all(queries);
      };

      setNeonSql(coreFailSql);
      setCachedDb(null as any);
      const failed = await refreshCacheFromRelational(true);
      assert.strictEqual(failed, false, 'Core products/connectivity failure must fail closed');
      const syncErr = getLastRelationalSyncError() || '';
      assert.ok(syncErr.includes('ECONNREFUSED'), 'Sync error should preserve safe diagnostic code');
      assert.ok(!syncErr.includes('SuperSecretPass'), 'Sync error must mask database credentials');
    } finally {
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
      setCachedDb(prevCachedDb);
    }
  });

  // STEP 07D-B-5: Cold Cloudflare Pages http_request init + /api/db must NOT scan users table for PBKDF2 reconciliation
  await test('STEP 07D-B-5: Cold Cloudflare http_request init + /api/db skips heavy users PBKDF2 reconciliation scans', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevCachedDb = getCachedDb();

    try {
      const { initDatabase, resetRuntimeSchemaStatus } = await import('../../src/server/database/initDb');
      const { MIGRATIONS } = await import('../../src/server/database/migrations');
      const { INITIAL_DATABASE } = await import('../../src/data');
      resetDbInitializationState();
      resetRuntimeSchemaStatus();

      let userTableQueries = 0;
      const runQuery = async (sqlText: string) => {
        const q = sqlText.toLowerCase();
        if (q.includes('from users')) {
          userTableQueries++;
        }
        if (q.includes('from schema_migrations')) {
          return MIGRATIONS.map((m, idx) => ({
            id: idx + 1,
            version: m.version,
            name: m.name,
            executed_at: new Date().toISOString()
          }));
        }
        if (q.includes('from system_configuration')) {
          return [{ config_key: 'industry', config_value: 'spices_condiments', last_updated: new Date().toISOString() }];
        }
        if (q.includes('from store_config')) {
          return [{ id: 'STR-CFG-DEF01', store_key: 'default', data: INITIAL_DATABASE.config }];
        }
        return [];
      };

      const coldCfSql: any = async (strings: TemplateStringsArray) => runQuery(strings.join(' '));
      coldCfSql.transaction = async (fnOrQueries: any) => {
        const txnFn: any = (strings: TemplateStringsArray) => runQuery(strings.join(' '));
        const queries = typeof fnOrQueries === 'function' ? fnOrQueries(txnFn) : fnOrQueries;
        return Promise.all(queries);
      };

      const cfEnv = {
        CF_PAGES: '1',
        CF_PAGES_BRANCH: 'main',
        APP_ENV: 'production',
        NEON_DATABASE_URL: 'postgresql://user:secret@ep-cf.neon.tech/neondb',
        MERCHANT_ADMIN_EMAIL: 'admin@ceylonorganics.com',
        MERCHANT_ADMIN_PASSWORD: 'StrongAdminPassword!123'
      };

      await initDatabase(cfEnv, {
        invocationSource: 'http_request',
        createNeonSqlFn: () => coldCfSql
      });

      const app = createApp({
        initDb: async () => {
          setNeonSql(coldCfSql);
          setUseNeon(true);
        }
      });

      const res = await app.request('/api/db', { method: 'GET' }, cfEnv);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(userTableQueries, 0, 'Non-auth Cloudflare cold boot + /api/db must not query users table or run PBKDF2 scans');
    } finally {
      resetDbInitializationState();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
      setCachedDb(prevCachedDb);
    }
  });
}
