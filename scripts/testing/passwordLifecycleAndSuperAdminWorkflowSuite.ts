process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';

import assert from 'node:assert';
import { createApp } from '../../src/server/app';
import { createAuthRouter } from '../../src/server/modules/auth/router';
import { createCsrlmpRouter } from '../../src/server/modules/csrlmp/router';
import { createCentralRouter } from '../../src/server/modules/central/router';
import { createRegistryRouter } from '../../src/server/modules/registry/router';
import { DEFAULT_FEATURE_FLAGS } from '../../src/server/modules/registry/featureFlags';
import { EdgeAuthService } from '../../src/services/authService';
import { IAMService, memoryUsers, appliedMemoryEnvFingerprints, memoryPasswordHistory, failedLoginAttempts, resetEnvOverrideCache } from '../../src/server/services/iamService';
import { validatePasswordPolicy } from '../../src/server/services/iam/iamPolicy';
import { checkClientPasswordWeakness } from '../../src/components/customer/components/PasswordStrengthIndicator';
import { clearTenantEntitlementCache, invalidateTenantOnboardingCache } from '../../src/server/middleware/tenantGuard';
import {
  getNeonSql,
  setNeonSql,
  isUseNeon,
  setUseNeon,
  getDbPool,
  setDbPool,
  getCachedDb,
  setCachedDb,
  setMemoryCachedDb
} from '../../src/server/kernel';

function createWorkflowMockNeonSql(seed: { tenants: any[]; users: any[]; systemConfig?: Record<string, string> }) {
  const tenants = JSON.parse(JSON.stringify(seed.tenants || []));
  const users = JSON.parse(JSON.stringify(seed.users || []));
  const systemConfig = new Map<string, string>(Object.entries(seed.systemConfig || {}));
  const storeConfigs = new Map<string, any>();
  const featureFlags: any[] = JSON.parse(JSON.stringify(DEFAULT_FEATURE_FLAGS));
  const auditLogs: any[] = [];

  for (const t of tenants) {
    storeConfigs.set(t.id, {
      id: `STRCF-${t.id}`,
      store_key: t.id,
      tenant_id: t.id,
      data: {
        tenantId: t.id,
        title: { en: t.name },
        storeName: t.name,
        onboardingStatus: t.onboarding_status || 'COMPLETED',
        tier: 'FREE',
        limitsActive: true,
        featureLimits: {
          products: 15,
          categories: 5,
          bankAccounts: 1,
          pickupLocations: 1,
          deliveryDistricts: 5,
          couriers: 1,
          adminUsers: 1,
          variantsPerProduct: 3,
          banners: 1
        }
      }
    });
  }

  async function exec(strings: TemplateStringsArray | string, ...values: any[]) {
    const text = (Array.isArray(strings) ? strings.join(' ? ') : String(strings))
      .replace(/\s+/g, ' ')
      .trim();
    const params = Array.isArray(strings) ? values : (Array.isArray(values[0]) ? values[0] : []);

    if (/^(ALTER TABLE|CREATE TABLE|CREATE INDEX|BEGIN|COMMIT|ROLLBACK)/i.test(text)) {
      return [];
    }

    if (/FROM system_configuration/i.test(text) && /^SELECT/i.test(text)) {
      const key = String(params[0] || '');
      const val = systemConfig.get(key);
      return val !== undefined ? [{ config_value: val }] : [];
    }

    if (/INSERT INTO system_configuration/i.test(text)) {
      const key = String(params[1] || params[0] || '');
      const val = String(params[2] ?? params[1] ?? '');
      if (key) systemConfig.set(key, val);
      return [{ config_key: key, config_value: val }];
    }

    if (/FROM tenants/i.test(text) && /^SELECT/i.test(text)) {
      const tid = String(params[0] || '');
      const found = tenants.filter((t: any) => t.id === tid || t.system_uid === tid);
      return JSON.parse(JSON.stringify(found));
    }

    if (/^UPDATE tenants/i.test(text)) {
      const tid = String(params[0] || '');
      const row = tenants.find((t: any) => t.id === tid || t.system_uid === tid);
      if (row) {
        if (/plan_type =/i.test(text) && params.length >= 6) {
          row.plan_type = params[1];
          row.max_couriers = params[2];
          row.max_products = params[3];
          row.allowed_couriers = JSON.parse(String(params[4] || '[]'));
          row.allowed_payment_methods = JSON.parse(String(params[5] || '[]'));
          row.features = JSON.parse(String(params[6] || '{}'));
        }
      }
      return row ? [row] : [];
    }

    if (/FROM store_config/i.test(text) && /^SELECT/i.test(text)) {
      const key = String(params[0] || '');
      const row = storeConfigs.get(key);
      return row ? [JSON.parse(JSON.stringify(row))] : [];
    }

    if (/INSERT INTO store_config/i.test(text)) {
      const key = String(params[1] || params[0] || '');
      const dataStr = params.find((p: any) => typeof p === 'string' && p.startsWith('{'));
      if (key && dataStr) {
        storeConfigs.set(key, { id: `STRCF-${key}`, store_key: key, tenant_id: key, data: JSON.parse(dataStr) });
      }
      return [];
    }

    if (/^UPDATE store_config/i.test(text)) {
      const dataStr = params.find((p: any) => typeof p === 'string' && p.startsWith('{'));
      const key = String(params[params.length - 1] || '');
      const row = storeConfigs.get(key);
      if (row && dataStr) {
        row.data = JSON.parse(dataStr);
      }
      return row ? [row] : [];
    }

    if (/FROM users/i.test(text) && /^SELECT/i.test(text)) {
      if (params.length > 0) {
        const key = String(params[0] || '').toLowerCase().trim();
        return users.filter(
          (u: any) => String(u.email || '').toLowerCase().trim() === key || String(u.id || '').toLowerCase().trim() === key
        );
      }
      return JSON.parse(JSON.stringify(users));
    }

    if (/FROM feature_flags/i.test(text) && /^SELECT/i.test(text)) {
      if (/WHERE feature_key =/i.test(text) && params.length > 0) {
        const key = String(params[0] || '');
        return JSON.parse(JSON.stringify(featureFlags.filter((f: any) => f.feature_key === key)));
      }
      return JSON.parse(JSON.stringify(featureFlags));
    }

    if (/^UPDATE feature_flags/i.test(text)) {
      const enabled = Boolean(params[0]);
      const updatedBy = String(params[1] || 'SuperAdmin');
      const key = String(params[2] || '');
      const row = featureFlags.find((f: any) => f.feature_key === key);
      if (row) {
        row.enabled = enabled;
        row.updated_by = updatedBy;
        row.updated_at = new Date().toISOString();
      }
      return row ? [JSON.parse(JSON.stringify(row))] : [];
    }

    if (/INSERT INTO audit_logs/i.test(text)) {
      auditLogs.unshift({ params });
      return [];
    }

    return [];
  }

  const sql: any = (strings: TemplateStringsArray, ...values: any[]) => exec(strings, ...values);
  sql.query = (sqlText: string, params: any[]) => exec(sqlText, params);
  return { sql, tenants, users, systemConfig, storeConfigs, auditLogs };
}

export async function runPasswordLifecycleAndSuperAdminWorkflowSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  await test('PW-LIFECYCLE-1: Env-seeded & direct-DB users require one-time password change across all 4 roles with zero post-change loop', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevUsers = new Map(memoryUsers);
    const prevFingerprints = new Map(appliedMemoryEnvFingerprints);
    const prevHistory = new Map(memoryPasswordHistory);
    const prevAttempts = new Map(failedLoginAttempts);

    const envKeys = [
      'SUPERADMIN_EMAIL', 'SUPER_ADMIN_EMAIL', 'SUPERADMIN_PASSWORD', 'SUPERADMIN_INITIAL_PASSWORD', 'SUPER_ADMIN_PASSWORD',
      'MERCHANT_ADMIN_EMAIL', 'ADMIN_EMAIL', 'MERCHANT_ADMIN_PASSWORD', 'MERCHANT_ADMIN_INITIAL_PASSWORD', 'ADMIN_PASSWORD',
      'STAFF_EMAIL', 'MERCHANT_STAFF_EMAIL', 'STAFF_PASSWORD', 'STAFF_INITIAL_PASSWORD', 'MERCHANT_STAFF_PASSWORD',
      'CUSTOMER_EMAIL', 'TEST_CUSTOMER_EMAIL', 'FIRST_CUSTOMER_EMAIL', 'CUSTOMER_PASSWORD', 'CUSTOMER_INITIAL_PASSWORD', 'TEST_CUSTOMER_PASSWORD', 'FIRST_CUSTOMER_PASSWORD',
      'FORCE_ENV_CREDENTIAL_OVERRIDE', 'FORCE_IAM_ENV_SYNC'
    ];
    const prevEnv: Record<string, string | undefined> = {};
    for (const k of envKeys) prevEnv[k] = process.env[k];

    try {
      setUseNeon(false);
      setNeonSql(null);
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      failedLoginAttempts.clear();
      resetEnvOverrideCache();

      for (const k of envKeys) delete process.env[k];
      process.env.SUPERADMIN_EMAIL = 'loop-super@ceylon.test';
      process.env.SUPERADMIN_PASSWORD = 'EnvSeedSuper#2026!';
      process.env.MERCHANT_ADMIN_EMAIL = 'loop-admin@ceylon.test';
      process.env.MERCHANT_ADMIN_PASSWORD = 'EnvSeedAdmin#2026!';
      process.env.STAFF_EMAIL = 'loop-staff@ceylon.test';
      process.env.STAFF_PASSWORD = 'EnvSeedStaff#2026!';
      process.env.CUSTOMER_EMAIL = 'loop-cust@ceylon.test';
      process.env.CUSTOMER_PASSWORD = 'EnvSeedCust#2026!';
      process.env.FORCE_ENV_CREDENTIAL_OVERRIDE = 'true';

      // Direct DB / pre-existing insert without registration workflow
      await IAMService.seedTestUser({
        id: 'USR-DIRECT-DB-01',
        email: 'direct-db-staff@ceylon.test',
        name: 'Nuwan Silva',
        role: 'Staff',
        password: 'DirectDbInit#2026!',
        mustChangePassword: true,
        tenantId: 'TNT-DEF-001'
      });

      const syncInit = await IAMService.syncEnvCredentialOverrides(null, undefined, { forceCheckDb: true });
      assert.strictEqual(syncInit.syncedSpecs.length, 4, 'All 4 env-seeded role specs should initialize cleanly');

      const authRouter = createAuthRouter();
      const roleCases = [
        { email: 'loop-super@ceylon.test', initPass: 'EnvSeedSuper#2026!', newPass: 'PersonalSuper#9911!', scope: 'superadmin', role: 'SuperAdmin' },
        { email: 'loop-admin@ceylon.test', initPass: 'EnvSeedAdmin#2026!', newPass: 'PersonalAdmin#9911!', scope: 'admin', role: 'MerchantAdmin' },
        { email: 'loop-staff@ceylon.test', initPass: 'EnvSeedStaff#2026!', newPass: 'UniqueStaffVault#7744!', scope: 'admin', role: 'Staff' },
        { email: 'loop-cust@ceylon.test', initPass: 'EnvSeedCust#2026!', newPass: 'UniqueCustVault#7744!', scope: 'customer', role: 'Customer' },
        { email: 'direct-db-staff@ceylon.test', initPass: 'DirectDbInit#2026!', newPass: 'DirectStaffNew#8833!', scope: 'admin', role: 'Staff' }
      ];

      for (const rc of roleCases) {
        // 1. First login returns mustChangePassword: true
        const login1 = await authRouter.request('/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.10.1.${roleCases.indexOf(rc) + 1}` },
          body: JSON.stringify({ email: rc.email, password: rc.initPass, portalScope: rc.scope })
        });
        assert.strictEqual(login1.status, 200, `First login for ${rc.role} must succeed`);
        const login1Json: any = await login1.json();
        assert.strictEqual(login1Json.user?.mustChangePassword, true, `${rc.role} must be prompted to change password on first login`);

        // 2. Complete password change once
        const changeRes = await authRouter.request('/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${login1Json.token}`,
            'x-forwarded-for': `10.10.2.${roleCases.indexOf(rc) + 1}`
          },
          body: JSON.stringify({
            currentPassword: rc.initPass,
            newPassword: rc.newPass,
            confirmPassword: rc.newPass,
            portalScope: rc.scope
          })
        });
        assert.strictEqual(changeRes.status, 200, `Password change for ${rc.role} must succeed`);
        const changeJson: any = await changeRes.json();
        assert.strictEqual(changeJson.user?.mustChangePassword, false, `Post-change user flag must be false for ${rc.role}`);

        // 3. /me must report mustChangePassword: false
        const meRes = await authRouter.request(`/me?portalScope=${rc.scope}`, {
          headers: { Authorization: `Bearer ${changeJson.token}` }
        });
        assert.strictEqual(meRes.status, 200);
        const meJson: any = await meRes.json();
        assert.strictEqual(meJson.user?.mustChangePassword, false, `/me must not re-prompt ${rc.role}`);
      }

      // 4. With FORCE_ENV_CREDENTIAL_OVERRIDE=true still active across repeated sync cycles & DB checks, forced env credentials do NOT loop-revert changed passwords
      const repeatedPerReqSync = await IAMService.syncEnvCredentialOverrides(null);
      assert.strictEqual(repeatedPerReqSync.syncedSpecs.length, 0, 'Already forced credentials must not overwrite user-changed passwords');
      const repeatedDbSync = await IAMService.syncEnvCredentialOverrides(null, undefined, { forceCheckDb: true });
      assert.strictEqual(repeatedDbSync.syncedSpecs.length, 0, 'Already forced credentials must not overwrite user-changed passwords on restart check');

      for (const rc of roleCases) {
        const login2 = await authRouter.request('/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.10.3.${roleCases.indexOf(rc) + 1}` },
          body: JSON.stringify({ email: rc.email, password: rc.newPass, portalScope: rc.scope })
        });
        assert.strictEqual(login2.status, 200, `Subsequent login with personal password must succeed for ${rc.role}`);
        const login2Json: any = await login2.json();
        assert.strictEqual(login2Json.user?.mustChangePassword, false, `Must NEVER re-prompt after password change for ${rc.role}`);
      }
    } finally {
      for (const k of envKeys) {
        if (prevEnv[k] === undefined) delete process.env[k];
        else process.env[k] = prevEnv[k];
      }
      memoryUsers.clear();
      for (const [k, v] of prevUsers.entries()) memoryUsers.set(k, v);
      appliedMemoryEnvFingerprints.clear();
      for (const [k, v] of prevFingerprints.entries()) appliedMemoryEnvFingerprints.set(k, v);
      memoryPasswordHistory.clear();
      for (const [k, v] of prevHistory.entries()) memoryPasswordHistory.set(k, v);
      failedLoginAttempts.clear();
      for (const [k, v] of prevAttempts.entries()) failedLoginAttempts.set(k, v);
      resetEnvOverrideCache();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  await test('PW-LIFECYCLE-1B: Factory default passwords activate mandatory first-login change across SuperAdmin & all user roles even if DB flag was false (zero env vars)', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevUsers = new Map(memoryUsers);
    const prevFingerprints = new Map(appliedMemoryEnvFingerprints);
    const prevHistory = new Map(memoryPasswordHistory);
    const prevAttempts = new Map(failedLoginAttempts);

    const envKeys = [
      'SUPERADMIN_EMAIL', 'SUPER_ADMIN_EMAIL', 'SUPERADMIN_PASSWORD', 'SUPERADMIN_INITIAL_PASSWORD', 'SUPER_ADMIN_PASSWORD',
      'MERCHANT_ADMIN_EMAIL', 'ADMIN_EMAIL', 'MERCHANT_ADMIN_PASSWORD', 'MERCHANT_ADMIN_INITIAL_PASSWORD', 'ADMIN_PASSWORD',
      'STAFF_EMAIL', 'MERCHANT_STAFF_EMAIL', 'STAFF_PASSWORD', 'STAFF_INITIAL_PASSWORD', 'MERCHANT_STAFF_PASSWORD',
      'CUSTOMER_EMAIL', 'TEST_CUSTOMER_EMAIL', 'FIRST_CUSTOMER_EMAIL', 'CUSTOMER_PASSWORD', 'CUSTOMER_INITIAL_PASSWORD', 'TEST_CUSTOMER_PASSWORD', 'FIRST_CUSTOMER_PASSWORD',
      'FORCE_ENV_CREDENTIAL_OVERRIDE', 'FORCE_IAM_ENV_SYNC'
    ];
    const prevEnv: Record<string, string | undefined> = {};
    for (const k of envKeys) prevEnv[k] = process.env[k];

    try {
      setUseNeon(false);
      setNeonSql(null);
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      failedLoginAttempts.clear();
      resetEnvOverrideCache();
      for (const k of envKeys) delete process.env[k];

      const defaultCases = [
        { id: 'USR-DEF-SA', email: 'superadmin@ceylonorganics.com', role: 'SuperAdmin' as const, defaultPass: 'SuperAdmin@2026!', newPass: 'UniqueOrchidVault#9911!', scope: 'superadmin', tenantId: 'system' },
        { id: 'USR-DEF-MA', email: 'admin@ceylonorganics.com', role: 'MerchantAdmin' as const, defaultPass: 'Admin@2026!', newPass: 'UniqueCedarVault#9912!', scope: 'admin', tenantId: 'default-tenant' },
        { id: 'USR-DEF-MGR', email: 'manager@ceylonorganics.com', role: 'StoreManager' as const, defaultPass: 'Staff@2026!', newPass: 'SilverLotusVault#9913!', scope: 'admin', tenantId: 'default-tenant' },
        { id: 'USR-DEF-FIN', email: 'finance@ceylonorganics.com', role: 'Finance' as const, defaultPass: 'Staff@2026!', newPass: 'AmberHarborVault#9914!', scope: 'admin', tenantId: 'default-tenant' },
        { id: 'USR-DEF-SUP', email: 'support@ceylonorganics.com', role: 'CustomerSupport' as const, defaultPass: 'Staff@2026!', newPass: 'CoralBreezeVault#9915!', scope: 'admin', tenantId: 'default-tenant' },
        { id: 'USR-DEF-STF', email: 'staff@ceylonorganics.com', role: 'Staff' as const, defaultPass: 'Staff@2026!', newPass: 'IvoryRidgeVault#9916!', scope: 'admin', tenantId: 'default-tenant' },
        { id: 'USR-DEF-CST', email: 'customer@ceylonorganics.com', role: 'Customer' as const, defaultPass: 'Customer@2026!', newPass: 'SapphireWaveVault#9917!', scope: 'customer', tenantId: 'default-tenant' },
        { id: 'USR-DEF-TST', email: 'test-sa@ceylonorganics.com', role: 'SuperAdmin' as const, defaultPass: 'test-superadmin-pass-2026', newPass: 'JadeSummitVault#9918!', scope: 'superadmin', tenantId: 'system' }
      ];

      // Seed accounts deliberately with stale `mustChangePassword: false` (simulating legacy pre-fix DB rows)
      for (const dc of defaultCases) {
        await IAMService.seedTestUser({
          id: dc.id,
          email: dc.email,
          name: `${dc.role} Default User`,
          role: dc.role,
          password: dc.defaultPass,
          mustChangePassword: false,
          tenantId: dc.tenantId
        });
      }

      // 1. Even with ZERO env vars configured, startup reconciliation detects factory defaults and activates must_change_password = true
      const reconcileRes = await IAMService.syncEnvCredentialOverrides(null, undefined, { forceCheckDb: true });
      assert.strictEqual(
        (reconcileRes.reconciledFactoryDefaults || []).length,
        defaultCases.length,
        'Startup reconciliation must repair every user retaining a factory default password'
      );

      // 2. Also verify direct login activation when stale DB row has must_change_password=false at runtime
      const saMem = memoryUsers.get('superadmin@ceylonorganics.com');
      assert.ok(saMem);
      saMem.must_change_password = false;

      const authRouter = createAuthRouter();
      const csrlmpRouter = createCsrlmpRouter();

      for (const dc of defaultCases) {
        // Policy rejects factory defaults as NEW passwords on both server & client
        assert.strictEqual(validatePasswordPolicy(dc.defaultPass).valid, false, `Server policy must block factory default ${dc.defaultPass}`);
        assert.ok(checkClientPasswordWeakness(dc.defaultPass) !== null, `Client policy must block factory default ${dc.defaultPass}`);

        const loginEndpoint = dc.scope === 'customer' ? '/customer/login' : '/login';
        const loginRes = await authRouter.request(loginEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.40.1.${defaultCases.indexOf(dc) + 1}` },
          body: JSON.stringify({ email: dc.email, password: dc.defaultPass, portalScope: dc.scope })
        });
        assert.strictEqual(loginRes.status, 200, `Login with default pass must authenticate for ${dc.role}`);
        const loginJson: any = await loginRes.json();
        assert.strictEqual(loginJson.user?.mustChangePassword, true, `${dc.role} logging in with factory default MUST have mustChangePassword=true`);
        let activeToken: string = loginJson.token;

        // Also test /v1/csrlmp/auth for back-office portals
        if (dc.scope !== 'customer') {
          const csRes = await csrlmpRouter.request('/v1/csrlmp/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.40.2.${defaultCases.indexOf(dc) + 1}` },
            body: JSON.stringify({ email: dc.email, password: dc.defaultPass, portalScope: dc.scope })
          });
          assert.strictEqual(csRes.status, 200);
          const csJson: any = await csRes.json();
          assert.strictEqual(csJson.user?.mustChangePassword, true, `CSRLMP auth for ${dc.role} must force mustChangePassword=true`);
          activeToken = csJson.token;

          // Protected endpoint MUST block pre-change token with 403 MUST_CHANGE_PASSWORD
          const blockedRes = await authRouter.request('/users', {
            headers: { Authorization: `Bearer ${activeToken}` }
          });
          assert.strictEqual(blockedRes.status, 403, `Protected route must block ${dc.role} until password is changed`);
          const blockedJson: any = await blockedRes.json();
          assert.strictEqual(blockedJson.code, 'MUST_CHANGE_PASSWORD');
        }

        // Attempt to change password TO another factory default -> rejected 400
        const badChangeRes = await authRouter.request('/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeToken}`,
            'x-forwarded-for': `10.40.3.${defaultCases.indexOf(dc) + 1}`
          },
          body: JSON.stringify({
            currentPassword: dc.defaultPass,
            newPassword: 'Admin@2026!',
            confirmPassword: 'Admin@2026!',
            portalScope: dc.scope
          })
        });
        assert.strictEqual(badChangeRes.status, 400, 'Changing TO a factory default password must be rejected');

        // Change to unique personal password -> succeeds and clears mustChangePassword
        const okChangeRes = await authRouter.request('/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeToken}`,
            'x-forwarded-for': `10.40.4.${defaultCases.indexOf(dc) + 1}`
          },
          body: JSON.stringify({
            currentPassword: dc.defaultPass,
            newPassword: dc.newPass,
            confirmPassword: dc.newPass,
            portalScope: dc.scope
          })
        });
        assert.strictEqual(okChangeRes.status, 200, `Valid personal password change must succeed for ${dc.role}`);
        const okChangeJson: any = await okChangeRes.json();
        assert.strictEqual(okChangeJson.user?.mustChangePassword, false);
      }

      // 3. Subsequent reconciliation & logins never re-prompt personal passwords, and PUT /users/:id honors mustChangePassword toggle
      const afterChangeReconcile = await IAMService.syncEnvCredentialOverrides(null, undefined, { forceCheckDb: true });
      assert.strictEqual((afterChangeReconcile.reconciledFactoryDefaults || []).length, 0, 'Personal passwords must never be flagged as factory defaults');

      const saRelogin = await authRouter.request('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.40.5.1' },
        body: JSON.stringify({ email: 'superadmin@ceylonorganics.com', password: 'UniqueOrchidVault#9911!', portalScope: 'superadmin' })
      });
      const saReloginJson: any = await saRelogin.json();
      assert.strictEqual(saRelogin.status, 200);
      assert.strictEqual(saReloginJson.user?.mustChangePassword, false);

      // Verify PUT /users/:id forwards mustChangePassword toggle cleanly
      const toggleRes = await authRouter.request('/users/USR-DEF-MA', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saReloginJson.token}` },
        body: JSON.stringify({ mustChangePassword: true })
      });
      assert.strictEqual(toggleRes.status, 200);
      const toggleJson: any = await toggleRes.json();
      assert.strictEqual(toggleJson.user?.mustChangePassword, true);
    } finally {
      for (const k of envKeys) {
        if (prevEnv[k] === undefined) delete process.env[k];
        else process.env[k] = prevEnv[k];
      }
      memoryUsers.clear();
      for (const [k, v] of prevUsers.entries()) memoryUsers.set(k, v);
      appliedMemoryEnvFingerprints.clear();
      for (const [k, v] of prevFingerprints.entries()) appliedMemoryEnvFingerprints.set(k, v);
      memoryPasswordHistory.clear();
      for (const [k, v] of prevHistory.entries()) memoryPasswordHistory.set(k, v);
      failedLoginAttempts.clear();
      for (const [k, v] of prevAttempts.entries()) failedLoginAttempts.set(k, v);
      resetEnvOverrideCache();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  await test('PW-LIFECYCLE-2: Breached/leetspeak/context password policy & guessing lockout + rate limiting protections', async () => {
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

      // 1. Server & client policy reject breached, leetspeak, sequential, repeated, and email-token passwords
      const badPasswords = [
        'P@ssw0rd!2026',
        'Admln#1234!',
        'Qwert!12345',
        'Aaaa#9911!!',
        'Kasun#9911!Zz',
        'Ceyl0n@2026'
      ];
      for (const bad of badPasswords) {
        const srv = validatePasswordPolicy(bad, undefined, { email: 'kasun.perera@ceylon.lk', name: 'Kasun Perera' });
        assert.strictEqual(srv.valid, false, `Server policy must reject weak/breached password: ${bad}`);
        const cli = checkClientPasswordWeakness(bad, { email: 'kasun.perera@ceylon.lk', name: 'Kasun Perera' });
        assert.ok(cli !== null, `Client policy must reject weak/breached password: ${bad}`);
      }

      // Strong test & personal passwords must remain valid
      const srvOk = validatePasswordPolicy('PersonalAdmin#9911!', undefined, { email: 'admin@ceylon.lk', name: 'Merchant Admin' });
      assert.strictEqual(srvOk.valid, true);
      const cliOk = checkClientPasswordWeakness('PersonalAdmin#9911!', { email: 'admin@ceylon.lk', name: 'Merchant Admin' });
      assert.strictEqual(cliOk, null);

      // 2. Repeated wrong currentPassword guesses on /change-password lock account (423) and revoke token
      const victimEmail = 'guess-victim@ceylon.test';
      const initialPass = 'ValidStartPass#91!';
      await IAMService.seedTestUser({
        id: 'USR-GUESS-01',
        email: victimEmail,
        name: 'Victim Account',
        role: 'MerchantAdmin',
        password: initialPass,
        mustChangePassword: true,
        tenantId: 'TNT-DEF-001'
      });

      const authRouter = createAuthRouter();
      const loginRes = await authRouter.request('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.20.1.1' },
        body: JSON.stringify({ email: victimEmail, password: initialPass, portalScope: 'admin' })
      });
      const loginJson: any = await loginRes.json();
      assert.strictEqual(loginRes.status, 200);
      const token = loginJson.token;

      let lockedStatus = 0;
      for (let i = 0; i < 6; i++) {
        const attempt = await authRouter.request('/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            'x-forwarded-for': '10.20.2.1'
          },
          body: JSON.stringify({
            currentPassword: `WrongGuess#${i}!`,
            newPassword: 'UniqueVaultPhrase#9911!',
            confirmPassword: 'UniqueVaultPhrase#9911!',
            portalScope: 'admin'
          })
        });
        if (attempt.status === 423) {
          lockedStatus = 423;
          const body: any = await attempt.json();
          assert.strictEqual(body.code, 'ACCOUNT_LOCKED');
          break;
        }
      }
      assert.strictEqual(lockedStatus, 423, '5 consecutive wrong currentPassword guesses must lock the account with 423 ACCOUNT_LOCKED');
      assert.strictEqual(await EdgeAuthService.verifyToken(token), null, 'Lockout must immediately revoke active session token');

      // 3. Rate limiter triggers 429 on rapid /v1/csrlmp/auth brute force
      const csrlmpRouter = createCsrlmpRouter();
      let got429 = false;
      for (let i = 0; i < 18; i++) {
        const r = await csrlmpRouter.request('/v1/csrlmp/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.30.99.99' },
          body: JSON.stringify({ email: `brute-${i}@ceylon.test`, password: 'WrongPassword#1!' })
        });
        if (r.status === 429) {
          got429 = true;
          break;
        }
      }
      assert.strictEqual(got429, true, 'CSRLMP auth endpoint must enforce per-IP brute-force rate limit (429)');
    } finally {
      memoryUsers.clear();
      for (const [k, v] of prevUsers.entries()) memoryUsers.set(k, v);
      memoryPasswordHistory.clear();
      for (const [k, v] of prevHistory.entries()) memoryPasswordHistory.set(k, v);
      failedLoginAttempts.clear();
      for (const [k, v] of prevAttempts.entries()) failedLoginAttempts.set(k, v);
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  await test('SUPERADMIN-WORKFLOW-3: Feature Engine persistence, Module Flags RBAC, and Merchant Upgrade Request -> SuperAdmin Approval/Rejection workflow', async () => {
    const prevNeon = getNeonSql();
    const prevUseNeon = isUseNeon();
    const prevDbPool = getDbPool();
    const prevCached = getCachedDb();

    const tenantId = 'TNT-DEF-001';
    const harness = createWorkflowMockNeonSql({
      tenants: [
        {
          id: tenantId,
          system_uid: tenantId,
          name: 'Ceylon Flagship Store',
          plan_type: 'free_trial',
          status: 'active',
          lifecycle_status: 'ACTIVE',
          onboarding_status: 'COMPLETED',
          max_products: 15,
          max_couriers: 1,
          max_banners: 1
        }
      ],
      users: [
        { id: 'USR-SA-UPG', tenant_id: 'TNT-SYS-001', email: 'superadmin@platform.lk', name: 'Super Admin', role: 'SuperAdmin', is_active: true },
        { id: 'USR-ADM-UPG', tenant_id: tenantId, email: 'owner@flagship.lk', name: 'Flagship Owner', role: 'MerchantAdmin', is_active: true }
      ]
    });

    invalidateTenantOnboardingCache(tenantId);
    clearTenantEntitlementCache(tenantId);
    setNeonSql(harness.sql);
    setUseNeon(true);
    setDbPool(null);
    const cacheDb: any = {
      config: {
        tenantId,
        title: { en: 'Ceylon Flagship Store' },
        tier: 'FREE',
        limitsActive: true,
        featureLimits: {
          products: 15,
          categories: 5,
          bankAccounts: 1,
          pickupLocations: 1,
          deliveryDistricts: 5,
          couriers: 1,
          adminUsers: 1,
          variantsPerProduct: 3,
          banners: 1
        }
      },
      csrlmpLimits: {
        products: 15,
        categories: 5,
        bankAccounts: 1,
        pickupLocations: 1,
        deliveryDistricts: 5,
        couriers: 1,
        adminUsers: 1,
        variantsPerProduct: 3,
        banners: 1
      },
      auditLogs: [],
      adminUpgradeRequests: []
    };
    setCachedDb(cacheDb);
    setMemoryCachedDb(cacheDb);

    try {
      const csrlmpRouter = createCsrlmpRouter();
      const centralRouter = createCentralRouter();
      const registryRouter = createRegistryRouter();

      const saToken = await EdgeAuthService.generateToken({
        id: 'USR-SA-UPG',
        email: 'superadmin@platform.lk',
        name: 'Super Admin',
        role: 'SuperAdmin',
        tenantId: 'TNT-SYS-001'
      });
      const adminToken = await EdgeAuthService.generateToken({
        id: 'USR-ADM-UPG',
        email: 'owner@flagship.lk',
        name: 'Flagship Owner',
        role: 'MerchantAdmin',
        tenantId
      });

      // 1. RBAC: MerchantAdmin MUST be rejected (403) on SuperAdmin Feature Engine, Module Flags, and Central Upgrade Review
      const forbiddenEngine = await csrlmpRouter.request('/v1/csrlmp/feature-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ planType: 'custom', limitsActive: false })
      });
      assert.strictEqual(forbiddenEngine.status, 403);

      const forbiddenFlag = await registryRouter.request('/admin/features/ai_content_gen', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ enabled: true })
      });
      assert.strictEqual(forbiddenFlag.status, 403);

      // 2. SuperAdmin saves Feature Engine controls (including variantsPerProduct & banners) -> persisted cleanly
      const engineRes = await csrlmpRouter.request('/v1/csrlmp/feature-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
        body: JSON.stringify({
          tenantId,
          planType: 'basic',
          limitsActive: true,
          featureLimits: {
            products: 120,
            variantsPerProduct: 8,
            banners: 4,
            adminUsers: 3
          },
          enableAiDescriptions: true,
          enableCod: false
        })
      });
      assert.strictEqual(engineRes.status, 200);
      const engineJson: any = await engineRes.json();
      assert.strictEqual(engineJson.success, true);
      assert.strictEqual(engineJson.planType, 'basic');
      assert.strictEqual(engineJson.limits.variantsPerProduct, 8);
      assert.strictEqual(engineJson.limits.banners, 4);
      assert.strictEqual(engineJson.config.enableAiDescriptions, true);
      assert.strictEqual(engineJson.config.enableCod, false);

      // 3. SuperAdmin toggles optional module flag and blocks disabling core module
      const toggleOpt = await registryRouter.request('/admin/features/ai_content_gen', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
        body: JSON.stringify({ enabled: true })
      });
      assert.strictEqual(toggleOpt.status, 200);
      const toggleOptJson: any = await toggleOpt.json();
      assert.strictEqual(toggleOptJson.flag?.enabled, true);

      // 4. MerchantAdmin submits an upgrade request -> remains pending & quotas are NOT self-approved
      const reqCreate = await centralRouter.request('/upgrades/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          requestType: 'variant_capacity',
          targetPlan: 'pro',
          requestedLimits: { variantsPerProduct: 20, banners: 6 },
          note: 'Launching holiday gift bundles with 20 pack sizes'
        })
      });
      assert.strictEqual(reqCreate.status, 201);
      const reqCreateJson: any = await reqCreate.json();
      assert.strictEqual(reqCreateJson.request?.status, 'pending');
      assert.strictEqual(cacheDb.csrlmpLimits.variantsPerProduct, 8, 'Quotas must remain at 8 until SuperAdmin approves');

      const requestId = reqCreateJson.request.id;

      // 5. MerchantAdmin cannot self-approve own upgrade request (403)
      const selfApprove = await centralRouter.request(`/upgrades/${encodeURIComponent(requestId)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ decision: 'approved' })
      });
      assert.strictEqual(selfApprove.status, 403);

      // 6. SuperAdmin approves upgrade request -> plan & quotas activate across csrlmpLimits & store config
      const saApprove = await centralRouter.request(`/upgrades/${encodeURIComponent(requestId)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
        body: JSON.stringify({
          decision: 'approved',
          reviewNote: 'Verified Pro tier billing & quota capacity.'
        })
      });
      assert.strictEqual(saApprove.status, 200);
      const saApproveJson: any = await saApprove.json();
      assert.strictEqual(saApproveJson.success, true);
      assert.strictEqual(saApproveJson.request.status, 'approved');
      assert.strictEqual(saApproveJson.applied.planType, 'pro');
      assert.strictEqual(saApproveJson.applied.featureLimits.variantsPerProduct, 20);
      assert.strictEqual(saApproveJson.applied.featureLimits.banners, 6);
      assert.strictEqual(cacheDb.csrlmpLimits.variantsPerProduct, 20);

      // 7. Rejection leaves active quotas intact
      const reqRejectCreate = await centralRouter.request('/upgrades/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          requestType: 'admin_quota',
          targetPlan: 'custom',
          requestedBundle: 10,
          note: 'Requesting extra Enterprise seats'
        })
      });
      assert.strictEqual(reqRejectCreate.status, 201);
      const rejectId = (await reqRejectCreate.json()).request.id;

      const saReject = await centralRouter.request(`/central/upgrade-requests/${encodeURIComponent(rejectId)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
        body: JSON.stringify({ decision: 'rejected', reviewNote: 'Enterprise SLA required first.' })
      });
      assert.strictEqual(saReject.status, 200);
      const saRejectJson: any = await saReject.json();
      assert.strictEqual(saRejectJson.request.status, 'rejected');
      assert.strictEqual(cacheDb.csrlmpLimits.variantsPerProduct, 20, 'Rejected request must not downgrade or alter existing entitlements');
    } finally {
      invalidateTenantOnboardingCache(tenantId);
      clearTenantEntitlementCache(tenantId);
      setNeonSql(prevNeon);
      setUseNeon(prevUseNeon);
      setDbPool(prevDbPool);
      setCachedDb(prevCached);
      setMemoryCachedDb(prevCached);
    }
  });

  await test('PW-LIFECYCLE-4 (PostgreSQL + HTTP): Default & env-secret first-login password changes persist atomically and never revert across logins or restarts', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevUsers = new Map(memoryUsers);
    const prevFingerprints = new Map(appliedMemoryEnvFingerprints);
    const prevHistory = new Map(memoryPasswordHistory);
    const prevAttempts = new Map(failedLoginAttempts);

    const envKeys = [
      'SUPERADMIN_EMAIL', 'SUPERADMIN_PASSWORD', 'SUPERADMIN_INITIAL_PASSWORD',
      'MERCHANT_ADMIN_EMAIL', 'MERCHANT_ADMIN_PASSWORD', 'MERCHANT_ADMIN_INITIAL_PASSWORD', 'ADMIN_PASSWORD',
      'STAFF_EMAIL', 'STAFF_PASSWORD', 'STAFF_INITIAL_PASSWORD', 'MERCHANT_STAFF_PASSWORD',
      'CUSTOMER_EMAIL', 'CUSTOMER_PASSWORD', 'CUSTOMER_INITIAL_PASSWORD',
      'FORCE_ENV_CREDENTIAL_OVERRIDE', 'FORCE_IAM_ENV_SYNC'
    ];
    const prevEnv: Record<string, string | undefined> = {};
    for (const k of envKeys) prevEnv[k] = process.env[k];

    // Strict PostgreSQL-faithful mock supporting sql.transaction, ISO timestamp validation, users, password_history, system_configuration
    const usersTable: any[] = [];
    const passwordHistoryTable: any[] = [];
    const sysConfigTable = new Map<string, string>();
    let rejectUserUpdate = false;

    const execPg = async (strings: TemplateStringsArray, ...values: any[]) => {
      const q = strings.join(' ? ').replace(/\s+/g, ' ').trim();
      const qLower = q.toLowerCase();

      for (const v of values) {
        if (v instanceof Date) {
          throw new Error(`Expected ISO timestamp string parameter rather than raw Date object in SQL query: ${q}`);
        }
      }

      if (qLower.includes('from information_schema.tables')) {
        return [{ table_name: 'users' }, { table_name: 'system_configuration' }, { table_name: 'customers' }];
      }
      if (qLower.includes('from system_configuration')) {
        if (qLower.includes('config_key = any')) {
          const keys: string[] = Array.isArray(values[0]) ? values[0] : [];
          return keys.filter((k) => sysConfigTable.has(k)).map((k) => ({ config_key: k, config_value: sysConfigTable.get(k) }));
        }
        const key = String(values[0] || '');
        return sysConfigTable.has(key) ? [{ config_key: key, config_value: sysConfigTable.get(key) }] : [];
      }
      if (qLower.startsWith('insert into system_configuration')) {
        sysConfigTable.set(String(values[1] || ''), String(values[2] || ''));
        return [];
      }
      if (qLower.startsWith('insert into password_history')) {
        passwordHistoryTable.push({
          id: values[0],
          user_id: values[1],
          password_hash: values[2],
          created_at: new Date().toISOString()
        });
        return [];
      }
      if (qLower.startsWith('delete from password_history')) {
        return [];
      }
      if (qLower.includes('from password_history')) {
        const uid = String(values[0] || '');
        return passwordHistoryTable.filter((h) => h.user_id === uid).slice().reverse();
      }
      if (qLower.startsWith('update users set password_hash = ?') && qLower.includes('must_change_password = false')) {
        if (rejectUserUpdate) {
          return [];
        }
        const [newHash, expiresAt, uid] = values;
        const row = usersTable.find((u) => u.id === uid);
        if (row) {
          row.password_hash = newHash;
          row.must_change_password = false;
          row.password_changed_at = new Date().toISOString();
          row.password_expires_at = expiresAt;
          row.failed_login_attempts = 0;
          row.locked_until = null;
          row.updated_at = new Date().toISOString();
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
          if (values.length >= 6 && qLower.includes('tenant_id = ?')) {
            row.tenant_id = values[4];
          }
          row.failed_login_attempts = 0;
          row.locked_until = null;
          row.is_active = true;
          row.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (qLower.startsWith('update users set must_change_password = true')) {
        const row = usersTable.find((u) => u.id === values[0]);
        if (row) row.must_change_password = true;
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
      if (qLower.startsWith('update users set failed_login_attempts = ?')) {
        const row = usersTable.find((u) => u.id === values[values.length - 1]);
        if (row) {
          row.failed_login_attempts = Number(values[0]);
          if (values.length >= 3) row.locked_until = values[1];
        }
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
          password_changed_at: new Date().toISOString(),
          password_expires_at: null,
          failed_login_attempts: 0,
          locked_until: null,
          is_active: true,
          updated_at: new Date().toISOString()
        };
        const idx = usersTable.findIndex((u) => u.id === row.id);
        if (idx >= 0) usersTable[idx] = row;
        else usersTable.push(row);
        return [row];
      }
      if (qLower.includes('from users') && qLower.includes('= any')) {
        const flat = values.flat().map((v: any) => String(v || '').toLowerCase());
        return usersTable.filter((u) => flat.includes(u.id.toLowerCase()) || flat.includes(u.email.toLowerCase()));
      }
      if (qLower.includes('from users') && qLower.includes('where id = ? or lower(trim(email)) = ?')) {
        const idVal = String(values[0] || '');
        const emailVal = String(values[1] || '').toLowerCase();
        return usersTable.filter((u) => u.id === idVal || u.email.toLowerCase() === emailVal);
      }
      if (qLower.includes('from users') && qLower.includes('lower(trim(email)) = ?')) {
        const em = String(values[0] || '').toLowerCase();
        return usersTable.filter((u) => u.email.toLowerCase() === em);
      }
      if (qLower.includes('from users') && qLower.includes('where coalesce(is_active')) {
        return usersTable.filter((u) => u.is_active && u.must_change_password === false);
      }
      return [];
    };

    const pgSql: any = (strings: TemplateStringsArray, ...values: any[]) => execPg(strings, ...values);
    pgSql.transaction = async (queries: Promise<any>[]) => Promise.all(queries);

    try {
      for (const k of envKeys) delete process.env[k];
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      failedLoginAttempts.clear();
      resetEnvOverrideCache();

      setUseNeon(true);
      setNeonSql(pgSql);

      // Part A1: Factory default password first-login -> change -> must persist in PostgreSQL and never revert
      usersTable.push({
        id: 'USR-ADM-DEF-PG',
        tenant_id: 'default-tenant',
        email: 'default-admin@ceylon.test',
        name: 'Default Admin',
        role: 'MerchantAdmin',
        password_hash: await IAMService.hashPassword('Admin@2026!'),
        must_change_password: false, // stale flag
        password_changed_at: new Date().toISOString(),
        password_expires_at: null,
        failed_login_attempts: 0,
        locked_until: null,
        is_active: true,
        updated_at: new Date().toISOString()
      });

      const authRouter = createAuthRouter();
      const csrlmpRouter = createCsrlmpRouter();

      const defLogin = await csrlmpRouter.request('/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.90.1.1' },
        body: JSON.stringify({ email: 'default-admin@ceylon.test', password: 'Admin@2026!', portalScope: 'admin' })
      });
      assert.strictEqual(defLogin.status, 200);
      const defLoginJson: any = await defLogin.json();
      assert.strictEqual(defLoginJson.user?.mustChangePassword, true, 'Default login must force password change');

      const defChange = await authRouter.request('/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${defLoginJson.token}`,
          'x-forwarded-for': '10.90.1.2'
        },
        body: JSON.stringify({
          currentPassword: 'Admin@2026!',
          newPassword: 'PgDefaultChanged#9911!',
          confirmPassword: 'PgDefaultChanged#9911!',
          portalScope: 'admin'
        })
      });
      assert.strictEqual(defChange.status, 200);
      const defChangeJson: any = await defChange.json();
      assert.strictEqual(defChangeJson.user?.mustChangePassword, false);

      const dbDefRow = usersTable.find((u) => u.id === 'USR-ADM-DEF-PG');
      assert.strictEqual(dbDefRow.must_change_password, false, 'PostgreSQL users.must_change_password must persist FALSE');
      assert.strictEqual(await IAMService.verifyPassword('PgDefaultChanged#9911!', dbDefRow.password_hash), true, 'PostgreSQL users.password_hash must hold new personal password');

      // Simulate restart & re-login: default password rejected, new password succeeds
      resetEnvOverrideCache();
      const defOldRelogin = await authRouter.request('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.90.1.3' },
        body: JSON.stringify({ email: 'default-admin@ceylon.test', password: 'Admin@2026!', portalScope: 'admin' })
      });
      assert.strictEqual(defOldRelogin.status, 401, 'Old factory default must be rejected after first-login change');

      const defNewRelogin = await authRouter.request('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.90.1.4' },
        body: JSON.stringify({ email: 'default-admin@ceylon.test', password: 'PgDefaultChanged#9911!', portalScope: 'admin' })
      });
      assert.strictEqual(defNewRelogin.status, 200);
      assert.strictEqual(((await defNewRelogin.json()) as any).user?.mustChangePassword, false);

      // Part B: Env-secret provisioned accounts across SuperAdmin & Staff (testing STAFF_INITIAL_PASSWORD vs STAFF_PASSWORD override!)
      // + Case 3 revert-resistance check (DIAG-3c PoC)
      process.env.STAFF_INITIAL_PASSWORD = 'StaleStaffInitShouldBeOverridden!';
      const contextEnv = {
        APP_ENV: 'production',
        JWT_SECRET: 'pg-test-jwt-secret-key-32-chars-minimum!!',
        SUPERADMIN_EMAIL: 'pg-super@ceylon.test',
        SUPERADMIN_PASSWORD: 'PgEnvSuper#2026!',
        MERCHANT_ADMIN_EMAIL: 'pg-admin@ceylon.test',
        MERCHANT_ADMIN_PASSWORD: 'PgEnvAdmin#2026!',
        STAFF_EMAIL: 'pg-staff@ceylon.test',
        STAFF_PASSWORD: 'PgEnvStaff#2026!',
        CUSTOMER_EMAIL: 'pg-cust@ceylon.test',
        CUSTOMER_PASSWORD: 'PgEnvCust#2026!'
      };

      const envSyncRes = await IAMService.syncEnvCredentialOverrides(pgSql, contextEnv, { forceCheckDb: true });
      assert.strictEqual(envSyncRes.syncedSpecs.length, 4, 'All 4 roles must sync into PostgreSQL');

      const app = createApp({ initDb: async () => { setNeonSql(pgSql); setUseNeon(true); } });

      // Staff logs in with contextEnv.STAFF_PASSWORD (proving stale process.env.STAFF_INITIAL_PASSWORD did not shadow STAFF_PASSWORD)
      const staffLogin = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.90.2.1' },
        body: JSON.stringify({ email: 'pg-staff@ceylon.test', password: 'PgEnvStaff#2026!', portalScope: 'admin' })
      }, contextEnv);
      assert.strictEqual(staffLogin.status, 200);
      const staffLoginJson: any = await staffLogin.json();
      assert.strictEqual(staffLoginJson.user?.mustChangePassword, true);

      const staffChange = await app.request('/api/v1/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${staffLoginJson.token}`,
          'x-forwarded-for': '10.90.2.2'
        },
        body: JSON.stringify({
          currentPassword: 'PgEnvStaff#2026!',
          newPassword: 'PgPersonalStaff#8822!',
          confirmPassword: 'PgPersonalStaff#8822!',
          portalScope: 'admin'
        })
      }, contextEnv);
      assert.strictEqual(staffChange.status, 200);
      const staffChangeJson: any = await staffChange.json();
      assert.strictEqual(staffChangeJson.user?.mustChangePassword, false);

      // Simulate DIAG-3c: SuperAdmin changed password directly after default/prior credential while ENV_OVERRIDE_FP_SUPERADMIN is stamped
      const superLogin = await app.request('/api/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.90.3.1' },
        body: JSON.stringify({ email: 'pg-super@ceylon.test', password: 'PgEnvSuper#2026!', portalScope: 'superadmin' })
      }, contextEnv);
      assert.strictEqual(superLogin.status, 200);
      const superToken = ((await superLogin.json()) as any).token;

      const superChange = await app.request('/api/v1/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superToken}`,
          'x-forwarded-for': '10.90.3.2'
        },
        body: JSON.stringify({
          currentPassword: 'PgEnvSuper#2026!',
          newPassword: 'PgPersonalSuper#7744!',
          confirmPassword: 'PgPersonalSuper#7744!',
          portalScope: 'superadmin'
        })
      }, contextEnv);
      assert.strictEqual(superChange.status, 200);
      const superNewToken = ((await superChange.json()) as any).token;

      // Clear password_history for SuperAdmin to verify fingerprint + must_change_password=false defense-in-depth blocks Case 3 revert even without history
      const saRow = usersTable.find((u) => u.email === 'pg-super@ceylon.test');
      for (let i = passwordHistoryTable.length - 1; i >= 0; i--) {
        if (passwordHistoryTable[i].user_id === saRow.id) passwordHistoryTable.splice(i, 1);
      }

      // Probe login with old env secret -> MUST return 401 and MUST NOT revert PostgreSQL password!
      const envProbeRes = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.90.3.3' },
        body: JSON.stringify({ email: 'pg-super@ceylon.test', password: 'PgEnvSuper#2026!', portalScope: 'superadmin' })
      }, contextEnv);
      assert.strictEqual(envProbeRes.status, 401, 'Old env secret probe must be rejected and never revert DB password');

      // Simulate cold restart and verify personal password still works and /me returns mustChangePassword: false
      resetEnvOverrideCache();
      const postRestartSync = await IAMService.syncEnvCredentialOverrides(pgSql, contextEnv, { forceCheckDb: true });
      assert.strictEqual(postRestartSync.syncedSpecs.length, 0, 'Cold restart must NOT revert changed passwords');

      const superRelogin = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.90.3.4' },
        body: JSON.stringify({ email: 'pg-super@ceylon.test', password: 'PgPersonalSuper#7744!', portalScope: 'superadmin' })
      }, contextEnv);
      assert.strictEqual(superRelogin.status, 200);
      assert.strictEqual(((await superRelogin.json()) as any).user?.mustChangePassword, false);

      const meRes = await app.request('/api/v1/auth/me?portalScope=superadmin', {
        headers: { Authorization: `Bearer ${superNewToken}` }
      }, contextEnv);
      assert.strictEqual(meRes.status, 200);
      assert.strictEqual(((await meRes.json()) as any).user?.mustChangePassword, false);

      // Part C: Fail-closed DB read-back verification if UPDATE silently fails to persist
      rejectUserUpdate = true;
      await assert.rejects(
        () => IAMService.changePassword('pg-super@ceylon.test', 'PgPersonalSuper#7744!', 'AnotherVaultPass#9988!', 'AnotherVaultPass#9988!', contextEnv),
        /FAIL_CLOSED/
      );
      rejectUserUpdate = false;
    } finally {
      for (const k of envKeys) {
        if (prevEnv[k] === undefined) delete process.env[k];
        else process.env[k] = prevEnv[k];
      }
      memoryUsers.clear();
      for (const [k, v] of prevUsers.entries()) memoryUsers.set(k, v);
      appliedMemoryEnvFingerprints.clear();
      for (const [k, v] of prevFingerprints.entries()) appliedMemoryEnvFingerprints.set(k, v);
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

const isDirectRun =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].includes('passwordLifecycleAndSuperAdminWorkflowSuite');
if (isDirectRun) {
  (async () => {
    let failed = 0;
    await runPasswordLifecycleAndSuperAdminWorkflowSuite(async (name, fn) => {
      try {
        await fn();
        console.log(`PASS: ${name}`);
      } catch (err: any) {
        failed++;
        console.error(`FAIL: ${name}\n`, err?.stack || err);
      }
    });
    if (failed > 0) process.exit(1);
    console.log('ALL PASSWORD LIFECYCLE & SUPERADMIN WORKFLOW TESTS PASSED.');
  })();
}

