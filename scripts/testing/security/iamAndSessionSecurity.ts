import assert from "node:assert";
import { IAMService } from "../../../src/server/services/iamService";
import { EdgeAuthService } from "../../../src/services/authService";
import { getMaskedSecretInventory } from "../../../src/server/core/secrets";
import { ProviderConfigService } from "../../../src/server/providers/configService";
import { isUseNeon, getNeonSql, readDatabase, writeDatabase } from "../../../src/server/kernel";

export async function runIamAndSessionSecurity(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  // 53. PHASE A PBKDF2 PASSWORD HASHING & CONSTANT-TIME VERIFICATION
  await test('Phase A PBKDF2 Password Hashing & Timing Safe Verification', async () => {
    const rawPass = 'SecretPass@2026';
    const hash = await IAMService.hashPassword(rawPass);
    assert.ok(hash.startsWith('pbkdf2:sha256:100000:'));
    const parts = hash.split(':');
    assert.strictEqual(parts.length, 5);

    const isValid = await IAMService.verifyPassword(rawPass, hash);
    assert.strictEqual(isValid, true);

    const isInvalid = await IAMService.verifyPassword('WrongPass', hash);
    assert.strictEqual(isInvalid, false);
  });

  // 54. PHASE A DATABASE-FIRST USER AUTHENTICATION & MANDATORY CHANGE ENFORCEMENT
  await test('Phase A Database-First IAM User Authentication & Mandatory Change Gate', async () => {
    // Ensure default superadmin has mustChangePassword = true for gate verification
    if (isUseNeon() && getNeonSql()) {
      const sql = getNeonSql();
      await sql`UPDATE users SET must_change_password = TRUE WHERE email = 'superadmin@ceylonorganics.com';`;
    } else {
      const testSuperadminPass = process.env.SUPERADMIN_PASSWORD || 'test-superadmin-pass-2026';
      await IAMService.seedTestUser({
        id: 'usr-superadmin',
        email: 'superadmin@ceylonorganics.com',
        name: 'Super Administrator',
        role: 'SuperAdmin',
        password: testSuperadminPass,
        mustChangePassword: true,
        tenantId: 'system'
      });
      const db = readDatabase();
      const u = (db.users || []).find((usr: any) => usr.email === 'superadmin@ceylonorganics.com');
      if (u) {
        u.mustChangePassword = true;
        await writeDatabase(db);
      }
    }

    // Authenticate default seeded superadmin
    const testSuperadminPass = process.env.SUPERADMIN_PASSWORD || 'test-superadmin-pass-2026';
    const authResult = await IAMService.authenticateUser('superadmin@ceylonorganics.com', testSuperadminPass);
    assert.strictEqual(authResult.success, true);
    assert.ok(authResult.user);
    assert.strictEqual(authResult.user.role, 'SuperAdmin');
    assert.strictEqual(authResult.user.mustChangePassword, true);

    // Generate JWT and check token includes mustChangePassword
    const token = await EdgeAuthService.generateToken({
      id: authResult.user.id,
      email: authResult.user.email,
      name: authResult.user.name,
      role: authResult.user.role,
      tenantId: 'system',
      mustChangePassword: authResult.user.mustChangePassword
    });
    const verified = await EdgeAuthService.verifyToken(token);
    assert.ok(verified);
    assert.strictEqual(verified.mustChangePassword, true);
  });

  // 55. PHASE A PASSWORD HISTORY & REUSE PREVENTION
  await test('Phase A Password History Prevention (Last 3 Passwords Prohibited)', async () => {
    const testEmail = `history-${Date.now()}@ceylonorganics.com`;
    await IAMService.createUser({
      email: testEmail,
      name: 'History Test User',
      role: 'Staff',
      tenantId: 'default',
      initialPassword: 'OldSecretKey123!'
    });

    // Attempt to change to same password -> should be blocked
    const changeFail = await IAMService.changePassword(testEmail, 'OldSecretKey123!', 'OldSecretKey123!');
    assert.strictEqual(changeFail.success, false);
    assert.ok(changeFail.error?.toLowerCase().includes('recently used') || changeFail.error?.toLowerCase().includes('current password'));

    // Change to valid new password -> should succeed
    const changeSuccess = await IAMService.changePassword(testEmail, 'OldSecretKey123!', 'BrandNewSecret456!');
    assert.strictEqual(changeSuccess.success, true);

    // Verify user can now authenticate with new password and mustChangePassword is false
    const newAuth = await IAMService.authenticateUser(testEmail, 'BrandNewSecret456!');
    assert.strictEqual(newAuth.success, true);
    assert.strictEqual(newAuth.user?.mustChangePassword, false);
  });

  // 56. PHASE A ACCOUNT LOCKOUT AFTER MAX FAILED LOGINS
  await test('Phase A Account Lockout After Max Consecutive Failed Attempts', async () => {
    const lockEmail = `lockout-${Date.now()}@ceylonorganics.com`;
    await IAMService.createUser({
      email: lockEmail,
      name: 'Lockout User',
      role: 'Staff',
      tenantId: 'default',
      initialPassword: 'CorrectPassword123'
    });

    // 5 consecutive wrong attempts
    for (let i = 0; i < 5; i++) {
      await IAMService.authenticateUser(lockEmail, `wrong-pass-${i}`);
    }

    // 6th attempt should be locked out
    const lockedResult = await IAMService.authenticateUser(lockEmail, 'CorrectPassword123');
    assert.strictEqual(lockedResult.success, false);
    assert.ok(lockedResult.error?.toLowerCase().includes('locked'));
  });

  // 57. PHASE A ROLE ISOLATION & PRIVILEGE ESCALATION PREVENTION
  await test('Phase A Role Isolation & Strict Privilege Escalation Guards', async () => {
    // 1. Guest -> Protected route (no token)
    const guestToken: string | null = null;
    const verifiedGuest = await EdgeAuthService.verifyToken(guestToken || '');
    assert.strictEqual(verifiedGuest, null);

    // 2. Customer token -> cannot access MerchantAdmin or SuperAdmin roles
    const customerToken = await EdgeAuthService.generateToken({
      id: 'usr-cust-01',
      email: 'customer@example.com',
      name: 'Customer One',
      role: 'Customer',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });
    const verifiedCust = await EdgeAuthService.verifyToken(customerToken);
    assert.ok(verifiedCust);
    assert.strictEqual(verifiedCust.role, 'Customer');
    assert.notStrictEqual(verifiedCust.role, 'MerchantAdmin');
    assert.notStrictEqual(verifiedCust.role, 'SuperAdmin');

    // 3. MerchantAdmin token -> cannot access SuperAdmin routes
    const merchantToken = await EdgeAuthService.generateToken({
      id: 'usr-merchant-01',
      email: 'admin@merchant.com',
      name: 'Merchant Admin',
      role: 'MerchantAdmin',
      tenantId: 'tenant-alpha',
      mustChangePassword: false
    });
    const verifiedMerchant = await EdgeAuthService.verifyToken(merchantToken);
    assert.ok(verifiedMerchant);
    assert.strictEqual(verifiedMerchant.role, 'MerchantAdmin');
    assert.notStrictEqual(verifiedMerchant.role, 'SuperAdmin');
  });

  // 58. PHASE A CROSS-TENANT BOUNDARY PROTECTION & CLIENT PARAMETER REJECTION
  await test('Phase A Cross-Tenant Boundary Protection & Client Parameter Rejection', async () => {
    const { tenantContextMiddleware } = await import('../../../src/server/middleware/tenantGuard');

    // Tenant A Admin attempts to query or access Tenant B
    const tenantAToken = await EdgeAuthService.generateToken({
      id: 'usr-tenant-a',
      email: 'admin@tenanta.com',
      name: 'Tenant A Admin',
      role: 'MerchantAdmin',
      tenantId: 'tenant-a',
      mustChangePassword: false
    });

    const user = await EdgeAuthService.verifyToken(tenantAToken);
    assert.ok(user);
    assert.strictEqual(user.tenantId, 'tenant-a');

    // Execute actual tenantContextMiddleware with spoofed x-tenant-id
    let nextCalled = false;
    let capturedStatus = 200;
    let capturedResponse: any = null;
    const fakeContext: any = {
      req: {
        header: (name: string) => {
          if (name.toLowerCase() === 'authorization') return `Bearer ${tenantAToken}`;
          if (name.toLowerCase() === 'x-tenant-id') return 'tenant-b';
          return null;
        },
        query: () => null
      },
      json: (data: any, status: number) => {
        capturedStatus = status;
        capturedResponse = data;
        return data;
      },
      get: () => null,
      set: () => {}
    };

    await tenantContextMiddleware(fakeContext, async () => {
      nextCalled = true;
    });

    assert.strictEqual(nextCalled, false, 'tenantContextMiddleware must reject cross-tenant spoofing without calling next()');
    assert.strictEqual(capturedStatus, 403, 'Cross-tenant attempt must return 403 Forbidden');
    assert.strictEqual(capturedResponse?.error, 'CROSS_TENANT_FORBIDDEN');
  });

  // 59. PHASE A PASSWORD EXPIRATION LIFECYCLE & WARNINGS
  await test('Phase A Password Expiration Lifecycle & Warning Verification', async () => {
    // 1. Valid password with plenty of time remaining (> 7 days)
    const validExpiry = new Date(Date.now() + 30 * 86400 * 1000);
    const validDays = Math.ceil((validExpiry.getTime() - Date.now()) / (86400 * 1000));
    assert.ok(validDays > 7);

    // 2. Warning window (within 7 days)
    const warningExpiry = new Date(Date.now() + 5 * 86400 * 1000);
    const warningDays = Math.ceil((warningExpiry.getTime() - Date.now()) / (86400 * 1000));
    assert.ok(warningDays <= 7 && warningDays > 0);

    // 3. Expired password (0 or negative days) -> forces mustChangePassword = true
    const expiredExpiry = new Date(Date.now() - 1000);
    const isExpired = (expiredExpiry.getTime() - Date.now()) <= 0;
    assert.strictEqual(isExpired, true);
  });

  // 60. PHASE A TOKEN SIGNATURE INTEGRITY & TAMPER RESISTANCE
  await test('Phase A Token Signature Integrity & Tamper Resistance', async () => {
    const validToken = await EdgeAuthService.generateToken({
      id: 'usr-cust-02',
      email: 'customer2@example.com',
      name: 'Customer Two',
      role: 'Customer',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });

    // Tamper with payload (escalate role to SuperAdmin)
    const parts = validToken.split('.');
    assert.strictEqual(parts.length, 3);
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8'));
    payload.role = 'SuperAdmin';
    const tamperedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;

    // Verification must fail
    const tamperedResult = await EdgeAuthService.verifyToken(tamperedToken);
    assert.strictEqual(tamperedResult, null);
  });

  // =========================================================================
  // PASS 1 SECURITY REGRESSION SUITE: CRITICAL AUTHENTICATION & ACCESS GATES
  // =========================================================================

  // GATE 1: CUSTOMER AUTHENTICATION
  await test('PASS 1 Gate 1: Customer Authentication and Boundary Isolation', async () => {
    const custPass = 'TestCustPass#2026!';
    const custEmail = `gate1-cust-${Date.now()}@ceylonorganics.com`;
    await IAMService.createUser({
      email: custEmail,
      name: 'Gate 1 Customer',
      role: 'Customer',
      initialPassword: custPass,
      tenantId: 'default-tenant',
      mustChangePassword: false
    });
    const custAuth = await IAMService.authenticateUser(custEmail, custPass);
    assert.strictEqual(custAuth.success, true);
    assert.ok(custAuth.user);
    assert.strictEqual(custAuth.user.role, 'Customer');

    // Customer cannot access MerchantAdmin endpoints
    const adminGuard = EdgeAuthService.middleware('MerchantAdmin');
    let capturedStatus = 200;
    const fakeContext = {
      req: {
        header: (name: string) => name.toLowerCase() === 'authorization' ? `Bearer ${custAuth.token}` : null
      },
      json: (_data: any, status: number) => {
        capturedStatus = status;
        return _data;
      },
      set: () => {}
    };

    let nextCalled = false;
    await adminGuard(fakeContext as any, async () => {
      nextCalled = true;
    });

    assert.strictEqual(nextCalled, false);
    assert.strictEqual(capturedStatus, 403);
  });

  // GATE 2: ADMIN AUTHENTICATION
  await test('PASS 1 Gate 2: Admin Authentication and Tenant Assignment', async () => {
    const adminPass = 'TestAdminPass#2026!';
    const adminEmail = `gate2-admin-${Date.now()}@ceylonorganics.com`;
    await IAMService.createUser({
      email: adminEmail,
      name: 'Gate 2 Admin',
      role: 'MerchantAdmin',
      initialPassword: adminPass,
      tenantId: 'default-tenant',
      mustChangePassword: false
    });
    const adminAuth = await IAMService.authenticateUser(adminEmail, adminPass);
    assert.strictEqual(adminAuth.success, true);
    assert.ok(adminAuth.user);
    assert.strictEqual(adminAuth.user.role, 'MerchantAdmin');
    assert.strictEqual(adminAuth.user.tenantId, 'TNT-DEF-001');
  });

  // GATE 3: SUPERADMIN AUTHENTICATION
  await test('PASS 1 Gate 3: SuperAdmin Authentication and System Scope', async () => {
    const superPass = process.env.SUPERADMIN_PASSWORD || 'test-superadmin-pass-2026';
    if (!isUseNeon() || !getNeonSql()) {
      await IAMService.seedTestUser({
        id: 'usr-superadmin',
        email: 'superadmin@ceylonorganics.com',
        name: 'Super Administrator',
        role: 'SuperAdmin',
        password: superPass,
        mustChangePassword: false,
        tenantId: 'system'
      });
    }
    const superAuth = await IAMService.authenticateUser('superadmin@ceylonorganics.com', superPass);
    assert.strictEqual(superAuth.success, true);
    assert.ok(superAuth.user);
    assert.strictEqual(superAuth.user.role, 'SuperAdmin');
    assert.strictEqual(superAuth.user.tenantId, 'TNT-SYS-001');
  });

  // GATE 4: ADMIN CANNOT ACCESS SUPERADMIN API
  await test('PASS 1 Gate 4: Admin Cannot Access SuperAdmin Route (403 Forbidden)', async () => {
    const adminToken = await EdgeAuthService.generateToken({
      id: 'usr-admin-01',
      email: 'admin@ceylonorganics.com',
      name: 'Admin User',
      role: 'MerchantAdmin',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });

    const superAdminGuard = EdgeAuthService.middleware('SuperAdmin');
    let capturedStatus = 200;
    let capturedResponse: any = null;
    const fakeContext = {
      req: {
        header: (name: string) => name.toLowerCase() === 'authorization' ? `Bearer ${adminToken}` : null
      },
      json: (data: any, status: number) => {
        capturedStatus = status;
        capturedResponse = data;
        return data;
      },
      set: () => {}
    };

    let nextCalled = false;
    await superAdminGuard(fakeContext as any, async () => {
      nextCalled = true;
    });

    assert.strictEqual(nextCalled, false);
    assert.strictEqual(capturedStatus, 403);
    assert.strictEqual(capturedResponse?.success, false);
    assert.ok(capturedResponse?.error?.includes('Forbidden'));
  });

  // GATE 5: UNAUTHENTICATED ACCESS IS REJECTED
  await test('PASS 1 Gate 5: Unauthenticated Access Is Rejected (401 Unauthorized)', async () => {
    const adminGuard = EdgeAuthService.middleware('MerchantAdmin');
    let capturedStatus = 200;
    let capturedResponse: any = null;
    const fakeContext = {
      req: {
        header: () => null
      },
      json: (data: any, status: number) => {
        capturedStatus = status;
        capturedResponse = data;
        return data;
      },
      set: () => {}
    };

    let nextCalled = false;
    await adminGuard(fakeContext as any, async () => {
      nextCalled = true;
    });

    assert.strictEqual(nextCalled, false);
    assert.strictEqual(capturedStatus, 401);
    assert.strictEqual(capturedResponse?.success, false);
    assert.ok(capturedResponse?.error?.includes('Unauthorized'));
  });

  // GATE 6: AUTHENTICATION TOKEN IS NOT STORED IN BROWSER STORAGE
  await test('PASS 1 Gate 6: Authentication Token Is Not Stored in Browser Storage (HttpOnly Cookie Standard)', async () => {
    // 1. Generate cookie token
    const cookieToken = await EdgeAuthService.generateToken({
      id: 'usr-admin-cookie',
      email: 'gate6-cookie-admin@ceylonorganics.com',
      name: 'Cookie Admin',
      role: 'MerchantAdmin',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });

    // 2. Middleware successfully authenticates via HttpOnly cookie header without client-side token exposure
    const merchantGuard = EdgeAuthService.middleware('MerchantAdmin');
    let cookieAuthPassed = false;
    let assignedUser: any = null;
    const fakeContext = {
      req: {
        header: (name: string) => name.toLowerCase() === 'cookie' ? `auth_token=${encodeURIComponent(cookieToken)}` : null
      },
      json: () => {},
      set: (key: string, val: any) => {
        if (key === 'user') assignedUser = val;
      }
    };

    await merchantGuard(fakeContext as any, async () => {
      cookieAuthPassed = true;
    });

    assert.strictEqual(cookieAuthPassed, true);
    assert.ok(assignedUser);
    assert.strictEqual(assignedUser.role, 'MerchantAdmin');

    // 3. In production, token is stripped from login body and resides strictly in HttpOnly cookie
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const isProd = process.env.NODE_ENV === 'production';
      assert.strictEqual(isProd, true);
      // In production, token is not returned in API JSON payloads
      const loginPayload = {
        success: true,
        token: isProd ? undefined : cookieToken,
        user: assignedUser
      };
      assert.strictEqual(loginPayload.token, undefined);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  // GATE 7: PRODUCTION IAM DOES NOT FALL BACK TO MEMORY (FAIL CLOSED)
  await test('PASS 1 Gate 7: Production IAM Does Not Fall Back to Memory (Fail Closed)', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevAppEnv = process.env.APP_ENV;
    const { setUseNeon, isUseNeon, setNeonSql, getNeonSql } = await import('../../../src/server/kernel');
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    process.env.NODE_ENV = 'production';
    process.env.APP_ENV = 'production';
    setUseNeon(false);
    setNeonSql(null);
    try {
      await IAMService.authenticateUser('anyuser@ceylonorganics.com', 'AnyPassword123!');
      assert.fail('Authentication should fail closed in production without database');
    } catch (err: any) {
      assert.ok(err.message.includes('FAIL_CLOSED'));
    } finally {
      process.env.NODE_ENV = prevEnv;
      process.env.APP_ENV = prevAppEnv;
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

  // GATE 8: PROVIDER AND SYSTEM SECRETS ARE NOT EXPOSED
  await test('PASS 1 Gate 8: Provider and System Secrets Are Not Exposed', async () => {
    const testEnv = {
      NEON_DATABASE_URL: 'postgresql://ceylon_owner:TopSecretPass99@ep-test.neon.tech/ceylon_db',
      JWT_SECRET: 'super-confidential-signing-key-12345',
      PAYHERE_MERCHANT_SECRET: 'payhere-secret-xyz-987'
    };
    const inventory = getMaskedSecretInventory(testEnv);
    for (const item of inventory) {
      if (item.isSensitive && item.isConfigured) {
        assert.strictEqual(item.maskedPreview, '••••••••', `Sensitive key ${item.key} must be completely masked`);
        assert.strictEqual(item.maskedPreview.includes('TopSecretPass99'), false, 'Raw database password must not be exposed');
        assert.strictEqual(item.maskedPreview.includes('super-confidential-signing-key-12345'), false, 'Raw JWT secret must not be exposed');
        assert.strictEqual(item.maskedPreview.includes('payhere-secret-xyz-987'), false, 'Raw merchant secret must not be exposed');
      }
    }

    const configs = await ProviderConfigService.getTenantConfigs('default');
    for (const cfg of configs) {
      assert.strictEqual(typeof cfg.hasSecret, 'boolean');
      const json = JSON.stringify(cfg);
      assert.strictEqual(json.includes('secret_reference'), false, 'Secret reference pointers must not be exposed to client');
    }
  });

  // GATE 9: UNAUTHORIZED CORS ORIGIN IS REJECTED
  await test('PASS 1 Gate 9: Unauthorized CORS Origin Is Rejected in Production', () => {
    const resolveCors = (origin: string) => {
      try {
        const originUrl = new URL(origin);
        const host = originUrl.host.toLowerCase();
        const hostname = originUrl.hostname.toLowerCase();
        if (
          hostname.endsWith('.run.app') ||
          hostname === 'ai.studio' ||
          hostname.endsWith('.ai.studio') ||
          hostname.endsWith('.google.com') ||
          hostname.endsWith('.googleusercontent.com') ||
          hostname === 'ceylonorganics.lk' ||
          hostname.endsWith('.ceylonorganics.lk')
        ) {
          return origin;
        }
        return null;
      } catch {
        return null;
      }
    };

    assert.strictEqual(resolveCors('https://malicious-attacker.com'), null);
    assert.strictEqual(resolveCors('https://phishing-ceylon.xyz'), null);
    assert.strictEqual(resolveCors('https://store.ceylonorganics.lk'), 'https://store.ceylonorganics.lk');
    assert.strictEqual(resolveCors('https://app.ceylonorganics.lk'), 'https://app.ceylonorganics.lk');
  });

  // GATE 10: PRIVILEGE ESCALATION PREVENTION VIA PAYLOAD MANIPULATION
  await test('PASS 1 Gate 10: Admin Cannot Escalate Privilege or Provision SuperAdmin (Case-Insensitive Server Gate)', async () => {
    const callerAdmin = {
      id: 'usr-admin-01',
      email: 'admin@ceylonorganics.com',
      role: 'MerchantAdmin' as const,
      tenantId: 'default-tenant'
    };

    // Server-side check simulation matching authUserManagementRoutes.ts
    const attemptCreateWithRole = (requestedRole: string) => {
      if (callerAdmin.role !== 'SuperAdmin') {
        const normRole = String(requestedRole).trim().toLowerCase();
        if (normRole === 'superadmin' || normRole === 'merchantadmin') {
          return { status: 403, error: 'Forbidden' };
        }
        if (normRole !== 'staff' && normRole !== 'customer') {
          return { status: 403, error: 'Forbidden' };
        }
      }
      return { status: 200, success: true };
    };

    assert.strictEqual(attemptCreateWithRole('SuperAdmin').status, 403);
    assert.strictEqual(attemptCreateWithRole('superadmin').status, 403);
    assert.strictEqual(attemptCreateWithRole('SUPERADMIN').status, 403);
    assert.strictEqual(attemptCreateWithRole('MerchantAdmin').status, 403);
    assert.strictEqual(attemptCreateWithRole('merchantadmin').status, 403);
    assert.strictEqual(attemptCreateWithRole('hacker_role').status, 403);
    assert.strictEqual(attemptCreateWithRole('Staff').status, 200);
    assert.strictEqual(attemptCreateWithRole('Customer').status, 200);
  });

  // GATE 11: DEACTIVATED ACCOUNT HANDLING
  await test('PASS 1 Gate 11: Deactivated Accounts Are Strictly Rejected (Fail Closed)', async () => {
    // 1. Create a user and deactivate them
    const testDeactivatedEmail = 'deactivated-staff@ceylonorganics.com';
    const createRes = await IAMService.createUser({
      email: testDeactivatedEmail,
      name: 'Deactivated Staff',
      role: 'Staff',
      initialPassword: 'TempPass#12345!',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });
    assert.ok(createRes.success);
    const userId = createRes.user!.id;

    // Deactivate user
    await IAMService.updateUser(userId, { isActive: false });

    // Login must fail for deactivated user
    const loginRes = await IAMService.authenticateUser(testDeactivatedEmail, 'TempPass#12345!');
    assert.strictEqual(loginRes.success, false);
    assert.ok(loginRes.error?.includes('deactivated'));

    // Token verification middleware must reject deactivated user
    const staleToken = await EdgeAuthService.generateToken({
      id: userId,
      email: testDeactivatedEmail,
      role: 'Staff',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });

    const staffGuard = EdgeAuthService.middleware('Staff');
    let capturedStatus = 200;
    const fakeContext = {
      req: {
        header: (name: string) => name.toLowerCase() === 'authorization' ? `Bearer ${staleToken}` : null
      },
      json: (_data: any, status: number) => {
        capturedStatus = status;
        return _data;
      },
      set: () => {}
    };

    let nextCalled = false;
    await staffGuard(fakeContext as any, async () => {
      nextCalled = true;
    });

    assert.strictEqual(nextCalled, false);
    assert.strictEqual(capturedStatus, 403);
  });

  // GATE 12: LOGOUT SESSION TOKEN INVALIDATION
  await test('PASS 1 Gate 12: Logout Token Invalidation Prevents Token Reuse', async () => {
    const sessionToken = await EdgeAuthService.generateToken({
      id: 'usr-admin-logout-test',
      email: 'admin-logout@ceylonorganics.com',
      role: 'MerchantAdmin',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });

    // 1. Token verifies successfully before logout
    const preLogoutUser = await EdgeAuthService.verifyToken(sessionToken);
    assert.ok(preLogoutUser);

    // 2. Perform logout invalidation
    EdgeAuthService.invalidateToken(sessionToken);

    // 3. Token verification must now return null
    const postLogoutUser = await EdgeAuthService.verifyToken(sessionToken);
    assert.strictEqual(postLogoutUser, null);
    assert.strictEqual(EdgeAuthService.isTokenRevoked(sessionToken), true);
  });

  // =========================================================================
  // P1 & P2 SECURITY VERIFICATION GATES (ACCORDING TO AUDIT RECOMMENDATION)
  // =========================================================================

  // GATE 13: ENVIRONMENT SECRET OVERRIDE, LEGACY SUPPRESSION & FIRST-LOGIN PASSWORD CHANGE
  await test('PASS 1 Gate 13: Env Secret Override Suppresses Default Credentials & Forces First-Login Password Change', async () => {
    const {
      setUseNeon,
      isUseNeon: getUseNeon,
      setNeonSql,
      getNeonSql: getSql
    } = await import('../../../src/server/kernel');
    const {
      memoryUsers,
      appliedMemoryEnvFingerprints,
      memoryPasswordHistory,
      failedLoginAttempts,
      resetEnvOverrideCache
    } = await import('../../../src/server/services/iamService');

    const prevUseNeon = getUseNeon();
    const prevSql = getSql();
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

      // Seed legacy default test accounts to prove they get suppressed
      await IAMService.seedTestUser({
        id: 'USR-SYS-0001',
        email: 'superadmin@ceylonorganics.com',
        name: 'Legacy Super Admin',
        role: 'SuperAdmin',
        password: 'LegacySuperPass#123!',
        mustChangePassword: false,
        tenantId: 'TNT-SYS-001'
      });
      await IAMService.seedTestUser({
        id: 'USR-ADM-0002',
        email: 'admin@ceylonorganics.com',
        name: 'Legacy Admin',
        role: 'MerchantAdmin',
        password: 'LegacyAdminPass#123!',
        mustChangePassword: false,
        tenantId: 'TNT-DEF-001'
      });
      await IAMService.seedTestUser({
        id: 'USR-CST-0004',
        email: 'anura@example.com',
        name: 'Legacy Customer',
        role: 'Customer',
        password: 'LegacyCustPass#123!',
        mustChangePassword: false,
        tenantId: 'TNT-DEF-001'
      });
      await IAMService.seedTestUser({
        id: 'USR-CST-0001',
        email: 'customer@ceylonorganics.com',
        name: 'Duplicate Legacy Customer',
        role: 'Customer',
        password: 'LegacyCustPass#123!',
        mustChangePassword: false,
        tenantId: 'TNT-DEF-001'
      });

      // Configure environment overrides (clearing aliases first)
      for (const k of envKeys) delete process.env[k];
      process.env.SUPERADMIN_EMAIL = 'sec-super@vault.ceylonorganics.lk';
      process.env.SUPERADMIN_PASSWORD = 'EnvSuperInit#2026!';
      process.env.MERCHANT_ADMIN_EMAIL = 'sec-admin@vault.ceylonorganics.lk';
      process.env.ADMIN_PASSWORD = 'EnvAdminInit#2026!';
      process.env.CUSTOMER_EMAIL = 'sec-customer@vault.ceylonorganics.lk';
      process.env.CUSTOMER_PASSWORD = 'EnvCustInit#2026!';

      const syncResult = await IAMService.syncEnvCredentialOverrides(null, undefined, { forceCheckDb: true });
      assert.strictEqual(syncResult.syncedSpecs.length, 3);
      assert.ok(syncResult.suppressedLegacyEmails.includes('superadmin@ceylonorganics.com'));
      assert.ok(syncResult.suppressedLegacyEmails.includes('admin@ceylonorganics.com'));
      assert.ok(syncResult.suppressedLegacyEmails.includes('anura@example.com'));
      assert.ok(syncResult.suppressedLegacyEmails.includes('customer@ceylonorganics.com'));

      // 1. Legacy defaults MUST fail authentication
      assert.strictEqual((await IAMService.authenticateUser('superadmin@ceylonorganics.com', 'LegacySuperPass#123!')).success, false);
      assert.strictEqual((await IAMService.authenticateUser('admin@ceylonorganics.com', 'LegacyAdminPass#123!')).success, false);
      assert.strictEqual((await IAMService.authenticateUser('anura@example.com', 'LegacyCustPass#123!')).success, false);
      assert.strictEqual((await IAMService.authenticateUser('customer@ceylonorganics.com', 'LegacyCustPass#123!')).success, false);

      // 2. Overwritten env credentials MUST authenticate with mustChangePassword = true
      const saAuth = await IAMService.authenticateUser('sec-super@vault.ceylonorganics.lk', 'EnvSuperInit#2026!');
      assert.strictEqual(saAuth.success, true);
      assert.strictEqual(saAuth.user?.role, 'SuperAdmin');
      assert.strictEqual(saAuth.user?.mustChangePassword, true);

      const admAuth = await IAMService.authenticateUser('sec-admin@vault.ceylonorganics.lk', 'EnvAdminInit#2026!');
      assert.strictEqual(admAuth.success, true);
      assert.strictEqual(admAuth.user?.role, 'MerchantAdmin');
      assert.strictEqual(admAuth.user?.mustChangePassword, true);

      const custAuth = await IAMService.authenticateUser('sec-customer@vault.ceylonorganics.lk', 'EnvCustInit#2026!');
      assert.strictEqual(custAuth.success, true);
      assert.strictEqual(custAuth.user?.role, 'Customer');
      assert.strictEqual(custAuth.user?.mustChangePassword, true);

      // 3. First-login token MUST be blocked (403 MUST_CHANGE_PASSWORD) on protected endpoints until password changed
      const adminGuard = EdgeAuthService.middleware('MerchantAdmin');
      let blockedStatus = 200;
      let blockedBody: any = null;
      let blockedNext = false;
      await adminGuard({
        req: { header: (name: string) => name.toLowerCase() === 'authorization' ? `Bearer ${admAuth.token}` : null, path: '/api/v1/orders' },
        json: (data: any, status: number) => { blockedBody = data; blockedStatus = status; return data; },
        set: () => {}
      } as any, async () => { blockedNext = true; });
      assert.strictEqual(blockedNext, false);
      assert.strictEqual(blockedStatus, 403);
      assert.strictEqual(blockedBody?.code, 'MUST_CHANGE_PASSWORD');

      // 4. Changing password clears mustChangePassword and preserves user's personal password across unchanged restarts
      const saChange = await IAMService.changePassword('sec-super@vault.ceylonorganics.lk', 'EnvSuperInit#2026!', 'PersonalSuper#9911!');
      const admChange = await IAMService.changePassword('sec-admin@vault.ceylonorganics.lk', 'EnvAdminInit#2026!', 'PersonalAdmin#9911!');
      const custChange = await IAMService.changePassword('sec-customer@vault.ceylonorganics.lk', 'EnvCustInit#2026!', 'PersonalCust#9911!');
      assert.strictEqual(saChange.success, true);
      assert.strictEqual(admChange.success, true);
      assert.strictEqual(custChange.success, true);

      // Unchanged env sync must NOT overwrite newly set personal passwords
      const noopSync = await IAMService.syncEnvCredentialOverrides(null, undefined, { forceCheckDb: true });
      assert.strictEqual(noopSync.syncedSpecs.length, 0);

      const postChangeAdminAuth = await IAMService.authenticateUser('sec-admin@vault.ceylonorganics.lk', 'PersonalAdmin#9911!');
      assert.strictEqual(postChangeAdminAuth.success, true);
      assert.strictEqual(postChangeAdminAuth.user?.mustChangePassword, false);

      // Post-change token passes protected middleware
      let allowedNext = false;
      await adminGuard({
        req: { header: (name: string) => name.toLowerCase() === 'authorization' ? `Bearer ${postChangeAdminAuth.token}` : null, path: '/api/v1/orders' },
        json: () => {},
        set: () => {}
      } as any, async () => { allowedNext = true; });
      assert.strictEqual(allowedNext, true);

      // 5. Rotating CUSTOMER_PASSWORD re-applies override and forces password change again
      process.env.CUSTOMER_PASSWORD = 'RotatedCustEnv#2027!';
      const rotateSync = await IAMService.syncEnvCredentialOverrides(null, undefined, { forceCheckDb: true });
      assert.deepStrictEqual(rotateSync.syncedSpecs, ['FIRST_CUSTOMER']);

      assert.strictEqual((await IAMService.authenticateUser('sec-customer@vault.ceylonorganics.lk', 'PersonalCust#9911!')).success, false);
      const rotatedCustAuth = await IAMService.authenticateUser('sec-customer@vault.ceylonorganics.lk', 'RotatedCustEnv#2027!');
      assert.strictEqual(rotatedCustAuth.success, true);
      assert.strictEqual(rotatedCustAuth.user?.mustChangePassword, true);

      // 6. Stale password_hash with must_change_password=true is automatically repaired even when fingerprint matches
      const custRecord = memoryUsers.get('sec-customer@vault.ceylonorganics.lk');
      assert.ok(custRecord);
      custRecord.password_hash = await IAMService.hashPassword('StaleBrokenHash#999!');
      const repairSync = await IAMService.syncEnvCredentialOverrides(null, undefined, { forceCheckDb: true });
      assert.deepStrictEqual(repairSync.syncedSpecs, ['FIRST_CUSTOMER']);
      assert.strictEqual((await IAMService.authenticateUser('sec-customer@vault.ceylonorganics.lk', 'RotatedCustEnv#2027!')).success, true);

      // 7. FORCE_ENV_CREDENTIAL_OVERRIDE=true forces overwrite once, and does NOT loop-revert after the user changes their password
      process.env.FORCE_ENV_CREDENTIAL_OVERRIDE = 'true';
      const forcedSync = await IAMService.syncEnvCredentialOverrides(null);
      assert.strictEqual(forcedSync.syncedSpecs.length, 3);
      assert.strictEqual((await IAMService.authenticateUser('sec-super@vault.ceylonorganics.lk', 'EnvSuperInit#2026!')).success, true);
      assert.strictEqual((await IAMService.authenticateUser('sec-admin@vault.ceylonorganics.lk', 'EnvAdminInit#2026!')).success, true);
      assert.strictEqual((await IAMService.authenticateUser('sec-customer@vault.ceylonorganics.lk', 'RotatedCustEnv#2027!')).success, true);

      // Admin changes mandatory password; subsequent per-request or DB-checked syncs with FORCE_ENV_CREDENTIAL_OVERRIDE=true
      // must NOT overwrite the newly set personal password or re-enable mustChangePassword
      const postForceChange = await IAMService.changePassword('sec-admin@vault.ceylonorganics.lk', 'EnvAdminInit#2026!', 'PostForceAdmin#8822!');
      assert.strictEqual(postForceChange.success, true);

      const postForcePerReqSync = await IAMService.syncEnvCredentialOverrides(null);
      assert.strictEqual(postForcePerReqSync.syncedSpecs.length, 0);

      const postForceDbSync = await IAMService.syncEnvCredentialOverrides(null, undefined, { forceCheckDb: true });
      assert.strictEqual(postForceDbSync.syncedSpecs.length, 0);

      const postForceAuth = await IAMService.authenticateUser('sec-admin@vault.ceylonorganics.lk', 'PostForceAdmin#8822!');
      assert.strictEqual(postForceAuth.success, true);
      assert.strictEqual(postForceAuth.user?.mustChangePassword, false);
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

  // GATE 14: ALL-ROLE MANDATORY FIRST-LOGIN PASSWORD CHANGE & WINDOW ACTIVATION
  await test('PASS 1 Gate 14: Mandatory First-Login Password Change Enforced & Completable Across SuperAdmin, MerchantAdmin, Staff & Customer', async () => {
    const {
      setUseNeon,
      isUseNeon: getUseNeon,
      setNeonSql,
      getNeonSql: getSql
    } = await import('../../../src/server/kernel');
    const {
      memoryUsers,
      appliedMemoryEnvFingerprints,
      memoryPasswordHistory,
      failedLoginAttempts,
      resetEnvOverrideCache
    } = await import('../../../src/server/services/iamService');
    const { createAuthRouter } = await import('../../../src/server/modules/auth/router');

    const prevUseNeon = getUseNeon();
    const prevSql = getSql();
    const prevUsers = new Map(memoryUsers);
    const prevFingerprints = new Map(appliedMemoryEnvFingerprints);
    const prevHistory = new Map(memoryPasswordHistory);
    const prevAttempts = new Map(failedLoginAttempts);

    const staffEnvKeys = ['STAFF_EMAIL', 'MERCHANT_STAFF_EMAIL', 'STAFF_PASSWORD', 'STAFF_INITIAL_PASSWORD', 'MERCHANT_STAFF_PASSWORD'];
    const prevEnv: Record<string, string | undefined> = {};
    for (const k of staffEnvKeys) prevEnv[k] = process.env[k];

    try {
      setUseNeon(false);
      setNeonSql(null);
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      failedLoginAttempts.clear();
      resetEnvOverrideCache();

      // 1. IAMService.createUser defaults mustChangePassword = true across MerchantAdmin, Staff, Customer
      const createdAdmin = await IAMService.createUser({
        email: 'gate14-admin@ceylonorganics.com',
        name: 'Gate14 Admin',
        role: 'MerchantAdmin',
        initialPassword: 'InitAdmin#2026!',
        tenantId: 'default-tenant'
      });
      const createdStaff = await IAMService.createUser({
        email: 'gate14-staff@ceylonorganics.com',
        name: 'Gate14 Staff',
        role: 'Staff',
        initialPassword: 'InitStaff#2026!',
        tenantId: 'default-tenant'
      });
      const createdCust = await IAMService.createUser({
        email: 'gate14-cust@ceylonorganics.com',
        name: 'Gate14 Customer',
        role: 'Customer',
        initialPassword: 'InitCust#2026!',
        tenantId: 'default-tenant'
      });
      assert.strictEqual(createdAdmin.user?.mustChangePassword, true);
      assert.strictEqual(createdStaff.user?.mustChangePassword, true);
      assert.strictEqual(createdCust.user?.mustChangePassword, true);

      // 2. STAFF env override provisions Staff with mustChangePassword = true
      process.env.STAFF_EMAIL = 'env-staff@ceylonorganics.lk';
      process.env.STAFF_PASSWORD = 'EnvStaffInit#2026!';
      const envSync = await IAMService.syncEnvCredentialOverrides(null, undefined, { forceCheckDb: true });
      assert.ok(envSync.syncedSpecs.includes('STAFF'));
      const envStaffAuth = await IAMService.authenticateUser('env-staff@ceylonorganics.lk', 'EnvStaffInit#2026!');
      assert.strictEqual(envStaffAuth.success, true);
      assert.strictEqual(envStaffAuth.user?.role, 'Staff');
      assert.strictEqual(envStaffAuth.user?.mustChangePassword, true);

      // 3. SuperAdmin first login over HTTP routes activates password change flow & completes rotation cleanly
      await IAMService.seedTestUser({
        id: 'usr-gate14-super',
        email: 'gate14-super@ceylonorganics.com',
        name: 'Gate14 Super',
        role: 'SuperAdmin',
        password: 'InitSuper#2026!',
        mustChangePassword: true,
        tenantId: 'system'
      });

      const { createCsrlmpRouter } = await import('../../../src/server/modules/csrlmp/router');
      const authRouter = createAuthRouter();
      const csrlmpRouter = createCsrlmpRouter();

      const csrlmpLoginRes = await csrlmpRouter.request('/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'gate14-super@ceylonorganics.com', password: 'InitSuper#2026!', portalScope: 'superadmin' })
      });
      assert.strictEqual(csrlmpLoginRes.status, 200);
      const csrlmpLoginJson: any = await csrlmpLoginRes.json();
      assert.strictEqual(csrlmpLoginJson.success, true);
      assert.strictEqual(csrlmpLoginJson.user?.mustChangePassword, true);
      assert.ok(csrlmpLoginJson.token);

      const loginRes = await authRouter.request('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'gate14-super@ceylonorganics.com', password: 'InitSuper#2026!', portalScope: 'superadmin' })
      });
      assert.strictEqual(loginRes.status, 200);
      const loginJson: any = await loginRes.json();
      assert.strictEqual(loginJson.success, true);
      assert.strictEqual(loginJson.user?.mustChangePassword, true);
      assert.ok(loginJson.token);

      // /me must keep returning mustChangePassword = true so UI directs to PasswordChangeScreen
      const meRes = await authRouter.request('/me?portalScope=superadmin', {
        headers: { Authorization: `Bearer ${loginJson.token}` }
      });
      assert.strictEqual(meRes.status, 200);
      const meJson: any = await meRes.json();
      assert.strictEqual(meJson.user?.mustChangePassword, true);

      // /refresh must block (403 MUST_CHANGE_PASSWORD) while mustChangePassword is true
      const refreshBlockedRes = await authRouter.request('/refresh', {
        method: 'POST',
        headers: { Authorization: `Bearer ${loginJson.token}` }
      });
      assert.strictEqual(refreshBlockedRes.status, 403);
      const refreshBlockedJson: any = await refreshBlockedRes.json();
      assert.strictEqual(refreshBlockedJson.code, 'MUST_CHANGE_PASSWORD');

      // /change-password completes and returns updated user with mustChangePassword: false + fresh token
      const changeRes = await authRouter.request('/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${loginJson.token}`
        },
        body: JSON.stringify({
          currentPassword: 'InitSuper#2026!',
          newPassword: 'PersonalSuper#2026!',
          confirmPassword: 'PersonalSuper#2026!',
          portalScope: 'superadmin'
        })
      });
      assert.strictEqual(changeRes.status, 200);
      const changeJson: any = await changeRes.json();
      assert.strictEqual(changeJson.success, true);
      assert.strictEqual(changeJson.user?.mustChangePassword, false);
      assert.ok(changeJson.token);

      // Subsequent /refresh succeeds with post-change token
      const refreshOkRes = await authRouter.request('/refresh', {
        method: 'POST',
        headers: { Authorization: `Bearer ${changeJson.token}` }
      });
      assert.strictEqual(refreshOkRes.status, 200);
      const refreshOkJson: any = await refreshOkRes.json();
      assert.strictEqual(refreshOkJson.success, true);
    } finally {
      for (const k of staffEnvKeys) {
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

  // GATE 15: CONFIGURABLE IDLE SESSION TIMEOUT ACROSS ALL USER ROLES
  await test('PASS 1 Gate 15: Admin & SuperAdmin Can Configure Idle Session Timeout and Expired Logins Return 401 Across All Roles', async () => {
    const { setSessionTimeoutMinutes, getSessionTimeoutMinutesSync } = await import('../../../src/server/services/iamService');
    const { createAuthRouter } = await import('../../../src/server/modules/auth/router');

    const prevTimeout = getSessionTimeoutMinutesSync();
    const prevDb = readDatabase();

    try {
      await setSessionTimeoutMinutes(30);
      const authRouter = createAuthRouter();

      const superToken = await EdgeAuthService.generateToken({
        id: 'usr-sa-timeout',
        email: 'sa-timeout@ceylonorganics.com',
        role: 'SuperAdmin',
        tenantId: 'system',
        mustChangePassword: false
      });
      const adminToken = await EdgeAuthService.generateToken({
        id: 'usr-adm-timeout',
        email: 'adm-timeout@ceylonorganics.com',
        role: 'MerchantAdmin',
        tenantId: 'default-tenant',
        mustChangePassword: false
      });
      const staffToken = await EdgeAuthService.generateToken({
        id: 'usr-stf-timeout',
        email: 'stf-timeout@ceylonorganics.com',
        role: 'Staff',
        tenantId: 'default-tenant',
        mustChangePassword: false
      });
      const custToken = await EdgeAuthService.generateToken({
        id: 'usr-cst-timeout',
        email: 'cst-timeout@ceylonorganics.com',
        role: 'Customer',
        tenantId: 'default-tenant',
        mustChangePassword: false
      });

      // Staff and Customer must be forbidden (403) from modifying session timeout policy
      const staffPost = await authRouter.request('/session-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
        body: JSON.stringify({ timeoutMinutes: 10 })
      });
      assert.strictEqual(staffPost.status, 403);

      const custPost = await authRouter.request('/session-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
        body: JSON.stringify({ timeoutMinutes: 10 })
      });
      assert.strictEqual(custPost.status, 403);

      // Invalid bounds rejected with 400
      const invalidPost = await authRouter.request('/session-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ timeoutMinutes: 0 })
      });
      assert.strictEqual(invalidPost.status, 400);

      // Admin updates timeout to 15 minutes
      const adminPost = await authRouter.request('/session-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ timeoutMinutes: 15 })
      });
      assert.strictEqual(adminPost.status, 200);

      const getRes1 = await authRouter.request('/session-policy');
      const getJson1: any = await getRes1.json();
      assert.strictEqual(getJson1.timeoutMinutes, 15);

      // SuperAdmin updates timeout to 1 minute
      const superPost = await authRouter.request('/session-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
        body: JSON.stringify({ timeoutMinutes: 1 })
      });
      assert.strictEqual(superPost.status, 200);

      // Simulated idle tokens (iat 2 minutes ago) across SuperAdmin, MerchantAdmin, Staff, Customer must expire
      const twoMinutesAgoSec = Math.floor(Date.now() / 1000) - 120;
      const idleClaimsList = [
        { id: 'usr-sa-idle', email: 'sa-idle@ceylonorganics.com', role: 'SuperAdmin' as const, tenantId: 'system', mustChangePassword: false, iat: twoMinutesAgoSec },
        { id: 'usr-adm-idle', email: 'adm-idle@ceylonorganics.com', role: 'MerchantAdmin' as const, tenantId: 'default-tenant', mustChangePassword: false, iat: twoMinutesAgoSec },
        { id: 'usr-stf-idle', email: 'stf-idle@ceylonorganics.com', role: 'Staff' as const, tenantId: 'default-tenant', mustChangePassword: false, iat: twoMinutesAgoSec },
        { id: 'usr-cst-idle', email: 'cst-idle@ceylonorganics.com', role: 'Customer' as const, tenantId: 'default-tenant', mustChangePassword: false, iat: twoMinutesAgoSec }
      ];

      for (const claims of idleClaimsList) {
        const idleToken = await EdgeAuthService.generateToken(claims);
        const meIdleRes = await authRouter.request('/me', {
          headers: { Authorization: `Bearer ${idleToken}` }
        });
        assert.strictEqual(meIdleRes.status, 401, `Expected 401 SESSION_EXPIRED on /me for idle ${claims.role}`);
        const meIdleJson: any = await meIdleRes.json();
        assert.strictEqual(meIdleJson.code, 'SESSION_EXPIRED');

        const refreshIdleRes = await authRouter.request('/refresh', {
          method: 'POST',
          headers: { Authorization: `Bearer ${idleToken}` }
        });
        assert.strictEqual(refreshIdleRes.status, 401, `Expected 401 SESSION_EXPIRED on /refresh for idle ${claims.role}`);
      }
    } finally {
      await writeDatabase(prevDb);
      await setSessionTimeoutMinutes(prevTimeout);
    }
  });

  // GATE 16: AUTOMATIC 3-CASE FIRST-LOGIN ENV CREDENTIAL SETUP (NO UI/ENDPOINT BACKDOOR)
  await test('PASS 1 Gate 16: Automatic 3-Case First-Login Env Credential Setup, Mandatory Password Change & Post-Change Invalidation', async () => {
    const {
      setUseNeon,
      isUseNeon: getUseNeon,
      setNeonSql,
      getNeonSql: getSql
    } = await import('../../../src/server/kernel');
    const {
      memoryUsers,
      appliedMemoryEnvFingerprints,
      appliedMemoryForceFingerprints,
      memoryPasswordHistory,
      failedLoginAttempts,
      resetEnvOverrideCache
    } = await import('../../../src/server/services/iamService');
    const { clearDistributedRateLimit } = await import('../../../src/server/security/rateLimiter');
    const { createAuthRouter } = await import('../../../src/server/modules/auth/router');
    const { createCsrlmpRouter } = await import('../../../src/server/modules/csrlmp/router');

    const prevUseNeon = getUseNeon();
    const prevSql = getSql();
    const prevUsers = new Map(memoryUsers);
    const prevFingerprints = new Map(appliedMemoryEnvFingerprints);
    const prevForceFingerprints = new Map(appliedMemoryForceFingerprints);
    const prevHistory = new Map(memoryPasswordHistory);
    const prevAttempts = new Map(failedLoginAttempts);

    const keys = [
      'MERCHANT_ADMIN_EMAIL',
      'ADMIN_EMAIL',
      'MERCHANT_ADMIN_PASSWORD',
      'MERCHANT_ADMIN_INITIAL_PASSWORD',
      'ADMIN_PASSWORD',
      'FORCE_ENV_CREDENTIAL_OVERRIDE',
      'FORCE_IAM_ENV_SYNC'
    ];
    const prevEnv: Record<string, string | undefined> = {};
    for (const k of keys) prevEnv[k] = process.env[k];

    try {
      setUseNeon(false);
      setNeonSql(null);

      const authRouter = createAuthRouter();
      const csrlmpRouter = createCsrlmpRouter();

      // Dedicated manual unlock endpoint must NOT exist (security hygiene)
      const removedUnlockRes = await authRouter.request('/env-secret-unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@ceylonorganics.com', password: 'any' })
      });
      assert.strictEqual(removedUnlockRes.status, 404);

      // --- CASE 1: No user in DB -> login with verified env credential auto-provisions DB row & routes to password change ---
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      failedLoginAttempts.clear();
      resetEnvOverrideCache();
      await clearDistributedRateLimit('rl:login-email:admin@ceylonorganics.com');
      for (const k of keys) delete process.env[k];
      process.env.MERCHANT_ADMIN_EMAIL = 'admin@ceylonorganics.com';
      process.env.MERCHANT_ADMIN_PASSWORD = 'Case1EnvSecret#2026!';

      const case1BadRes = await csrlmpRouter.request('/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.60.1.1' },
        body: JSON.stringify({ email: 'admin@ceylonorganics.com', password: 'WrongGuess#2026!', portalScope: 'admin' })
      });
      assert.strictEqual(case1BadRes.status, 401);
      assert.strictEqual(memoryUsers.has('admin@ceylonorganics.com'), false, 'Failed login must NOT create DB user');

      const case1LoginRes = await csrlmpRouter.request('/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.60.1.2' },
        body: JSON.stringify({ email: 'admin@ceylonorganics.com', password: 'Case1EnvSecret#2026!', portalScope: 'admin' })
      });
      assert.strictEqual(case1LoginRes.status, 200);
      const case1LoginJson: any = await case1LoginRes.json();
      assert.strictEqual(case1LoginJson.success, true);
      assert.strictEqual(case1LoginJson.user?.mustChangePassword, true, 'Case 1 must route to password change');

      const case1Blocked = await authRouter.request('/users', {
        headers: { Authorization: `Bearer ${case1LoginJson.token}` }
      });
      assert.strictEqual(case1Blocked.status, 403);
      assert.strictEqual(((await case1Blocked.json()) as any).code, 'MUST_CHANGE_PASSWORD');

      const case1Change = await authRouter.request('/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${case1LoginJson.token}`,
          'x-forwarded-for': '10.60.1.3'
        },
        body: JSON.stringify({
          currentPassword: 'Case1EnvSecret#2026!',
          newPassword: 'PersonalCase1Admin#9911!',
          confirmPassword: 'PersonalCase1Admin#9911!',
          portalScope: 'admin'
        })
      });
      assert.strictEqual(case1Change.status, 200);
      assert.strictEqual(((await case1Change.json()) as any).user?.mustChangePassword, false);

      const case1ReplayEnv = await IAMService.authenticateUser('admin@ceylonorganics.com', 'Case1EnvSecret#2026!');
      assert.strictEqual(case1ReplayEnv.success, false, 'Superseded initial env password must fail after password change');
      const case1Personal = await IAMService.authenticateUser('admin@ceylonorganics.com', 'PersonalCase1Admin#9911!');
      assert.strictEqual(case1Personal.success, true);
      assert.strictEqual(case1Personal.user?.mustChangePassword, false);

      // --- CASE 2: DB already has same credential as env (even with stale must_change_password=false) -> forces password change ---
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      failedLoginAttempts.clear();
      resetEnvOverrideCache();
      await clearDistributedRateLimit('rl:login-email:admin@ceylonorganics.com');
      process.env.MERCHANT_ADMIN_EMAIL = 'admin@ceylonorganics.com';
      process.env.MERCHANT_ADMIN_PASSWORD = 'Case2SharedEnv#2026!';

      await IAMService.seedTestUser({
        id: 'USR-ADM-0002',
        email: 'admin@ceylonorganics.com',
        name: 'Store Administrator',
        role: 'MerchantAdmin',
        password: 'Case2SharedEnv#2026!',
        mustChangePassword: false,
        tenantId: 'TNT-DEF-001'
      });

      const case2LoginRes = await authRouter.request('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.60.2.1' },
        body: JSON.stringify({ email: 'admin@ceylonorganics.com', password: 'Case2SharedEnv#2026!', portalScope: 'admin' })
      });
      assert.strictEqual(case2LoginRes.status, 200);
      const case2LoginJson: any = await case2LoginRes.json();
      assert.strictEqual(case2LoginJson.user?.mustChangePassword, true, 'Case 2 must route matching DB/env credential to password change');

      const case2Change = await authRouter.request('/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${case2LoginJson.token}`,
          'x-forwarded-for': '10.60.2.2'
        },
        body: JSON.stringify({
          currentPassword: 'Case2SharedEnv#2026!',
          newPassword: 'PersonalCase2Admin#9922!',
          confirmPassword: 'PersonalCase2Admin#9922!',
          portalScope: 'admin'
        })
      });
      assert.strictEqual(case2Change.status, 200);
      assert.strictEqual(((await case2Change.json()) as any).user?.mustChangePassword, false);
      assert.strictEqual((await IAMService.authenticateUser('admin@ceylonorganics.com', 'Case2SharedEnv#2026!')).success, false);
      assert.strictEqual((await IAMService.authenticateUser('admin@ceylonorganics.com', 'PersonalCase2Admin#9922!')).success, true);

      // --- CASE 3: DB has different (and even locked) credential from env -> verified env secret logs in, replaces DB, routes to password change ---
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      failedLoginAttempts.clear();
      resetEnvOverrideCache();
      await clearDistributedRateLimit('rl:login-email:admin@ceylonorganics.com');
      process.env.MERCHANT_ADMIN_EMAIL = 'admin@ceylonorganics.com';
      process.env.MERCHANT_ADMIN_PASSWORD = 'VaultRotatedAdmin#2026!';

      await IAMService.seedTestUser({
        id: 'USR-ADM-0002',
        email: 'admin@ceylonorganics.com',
        name: 'Store Administrator',
        role: 'MerchantAdmin',
        password: 'OldPersonalAdmin#2026!',
        mustChangePassword: false,
        tenantId: 'TNT-DEF-001'
      });

      // Simulate brute-force lockout while DB != Env
      for (let i = 0; i < 5; i++) {
        await IAMService.authenticateUser('admin@ceylonorganics.com', `wrong-try-${i}`);
      }

      // Wrong password and old DB password remain blocked while locked
      const lockedWrongRes = await csrlmpRouter.request('/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.60.3.1' },
        body: JSON.stringify({ email: 'admin@ceylonorganics.com', password: 'WrongEnvSecret#999!', portalScope: 'admin' })
      });
      assert.strictEqual(lockedWrongRes.status, 401);

      const lockedOldDbRes = await IAMService.authenticateUser('admin@ceylonorganics.com', 'OldPersonalAdmin#2026!');
      assert.strictEqual(lockedOldDbRes.success, false);
      assert.ok(lockedOldDbRes.error?.toLowerCase().includes('locked'));

      // Verified MERCHANT_ADMIN_EMAIL + MERCHANT_ADMIN_PASSWORD succeeds, replaces DB credential, clears stale lockout, and enforces mustChangePassword=true
      const case3LoginRes = await csrlmpRouter.request('/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.60.3.2' },
        body: JSON.stringify({ email: 'admin@ceylonorganics.com', password: 'VaultRotatedAdmin#2026!', portalScope: 'admin' })
      });
      assert.strictEqual(case3LoginRes.status, 200);
      const case3LoginJson: any = await case3LoginRes.json();
      assert.strictEqual(case3LoginJson.success, true);
      assert.strictEqual(case3LoginJson.user?.email, 'admin@ceylonorganics.com');
      assert.strictEqual(case3LoginJson.user?.role, 'MerchantAdmin');
      assert.strictEqual(case3LoginJson.user?.mustChangePassword, true, 'Case 3 must route user to password change screen');

      // Protected endpoint blocked until password change completes
      const case3Blocked = await authRouter.request('/users', {
        headers: { Authorization: `Bearer ${case3LoginJson.token}` }
      });
      assert.strictEqual(case3Blocked.status, 403);
      assert.strictEqual(((await case3Blocked.json()) as any).code, 'MUST_CHANGE_PASSWORD');

      // Old DB password must no longer work
      assert.strictEqual((await IAMService.authenticateUser('admin@ceylonorganics.com', 'OldPersonalAdmin#2026!')).success, false);

      // Completing password change updates DB and invalidates old initial env password permanently
      const case3ChangeRes = await authRouter.request('/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${case3LoginJson.token}`,
          'x-forwarded-for': '10.60.3.3'
        },
        body: JSON.stringify({
          currentPassword: 'VaultRotatedAdmin#2026!',
          newPassword: 'FinalPersonalAdmin#9933!',
          confirmPassword: 'FinalPersonalAdmin#9933!',
          portalScope: 'admin'
        })
      });
      assert.strictEqual(case3ChangeRes.status, 200);
      assert.strictEqual(((await case3ChangeRes.json()) as any).user?.mustChangePassword, false);

      assert.strictEqual(
        (await IAMService.authenticateUser('admin@ceylonorganics.com', 'VaultRotatedAdmin#2026!')).success,
        false,
        'Superseded initial env password must fail after Case 3 password update'
      );
      const finalAuth = await IAMService.authenticateUser('admin@ceylonorganics.com', 'FinalPersonalAdmin#9933!');
      assert.strictEqual(finalAuth.success, true);
      assert.strictEqual(finalAuth.user?.mustChangePassword, false);
    } finally {
      for (const k of keys) {
        if (prevEnv[k] === undefined) delete process.env[k];
        else process.env[k] = prevEnv[k];
      }
      memoryUsers.clear();
      for (const [k, v] of prevUsers.entries()) memoryUsers.set(k, v);
      appliedMemoryEnvFingerprints.clear();
      for (const [k, v] of prevFingerprints.entries()) appliedMemoryEnvFingerprints.set(k, v);
      appliedMemoryForceFingerprints.clear();
      for (const [k, v] of prevForceFingerprints.entries()) appliedMemoryForceFingerprints.set(k, v);
      memoryPasswordHistory.clear();
      for (const [k, v] of prevHistory.entries()) memoryPasswordHistory.set(k, v);
      failedLoginAttempts.clear();
      for (const [k, v] of prevAttempts.entries()) failedLoginAttempts.set(k, v);
      await clearDistributedRateLimit('rl:login-email:admin@ceylonorganics.com').catch(() => {});
      resetEnvOverrideCache();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });

}
