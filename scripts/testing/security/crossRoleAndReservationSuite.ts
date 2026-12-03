import assert from "node:assert";
import { IAMService, memoryUsers, memoryPasswordHistory, resetEnvOverrideCache } from "../../../src/server/services/iamService";
import { EdgeAuthService } from "../../../src/services/authService";
import { getFulfillmentLabels } from "../../../src/utils/industry/storefrontModeHelper";
import { checkPortalScopeAccess } from "../../../src/server/modules/auth/authSessionRoutes";
import { getNeonSql, isUseNeon, setUseNeon, setNeonSql } from "../../../src/server/kernel";

function createStatefulMockSql() {
  const usersTable: any[] = [];
  const passwordHistoryTable: any[] = [];
  const sysConfigTable = new Map<string, string>();
  const auditLogs: any[] = [];
  const customersTable: any[] = [];

  const mockSql: any = async (strings: TemplateStringsArray, ...values: any[]) => {
    const query = strings.join("?").replace(/\s+/g, " ").trim();
    const qLower = query.toLowerCase();

    if (qLower.includes("from information_schema.tables")) {
      return [
        { table_name: "users" },
        { table_name: "system_configuration" },
        { table_name: "customers" }
      ];
    }

    if (qLower.includes("from information_schema.columns")) {
      return [{ column_name: "id" }];
    }

    if (qLower.includes("create table if not exists system_configuration")) {
      return [];
    }

    // Read system_configuration (single key or ANY keys)
    if (qLower.includes("from system_configuration")) {
      if (qLower.includes("config_key = any")) {
        const keys: string[] = Array.isArray(values[0]) ? values[0] : [];
        const rows: any[] = [];
        for (const k of keys) {
          if (sysConfigTable.has(k)) {
            rows.push({ config_key: k, config_value: sysConfigTable.get(k) });
          }
        }
        return rows;
      }
      const key = String(values[0] || "");
      const val = sysConfigTable.get(key);
      return val !== undefined ? [{ config_key: key, config_value: val }] : [];
    }

    // Upsert system_configuration: VALUES (id, config_key, config_value, CURRENT_TIMESTAMP)
    if (qLower.startsWith("insert into system_configuration")) {
      const key = String(values[1] || "");
      const val = String(values[2] || "");
      sysConfigTable.set(key, val);
      return [];
    }

    // Insert into password_history: VALUES (id, user_id, password_hash, CURRENT_TIMESTAMP)
    if (qLower.startsWith("insert into password_history")) {
      passwordHistoryTable.push({
        id: values[0],
        user_id: values[1],
        password_hash: values[2],
        created_at: new Date().toISOString()
      });
      return [];
    }

    // Delete old password_history
    if (qLower.startsWith("delete from password_history")) {
      return [];
    }

    // Select password_history
    if (qLower.includes("from password_history")) {
      const userId = String(values[0] || "");
      return passwordHistoryTable
        .filter((r) => r.user_id === userId)
        .slice()
        .reverse();
    }

    // Insert into audit_logs
    if (qLower.startsWith("insert into audit_logs")) {
      auditLogs.push({ values });
      return [];
    }

    // Delete legacy/suppressed users
    if (qLower.startsWith("delete from users where")) {
      const target = String(values[0] || "").toLowerCase();
      for (let i = usersTable.length - 1; i >= 0; i--) {
        if (String(usersTable[i].id).toLowerCase() === target || String(usersTable[i].email).toLowerCase() === target) {
          usersTable.splice(i, 1);
        }
      }
      return [];
    }

    // Update users SET password_hash = newHash, must_change_password = FALSE ... WHERE id = userId
    if (qLower.startsWith("update users set password_hash = ?") && qLower.includes("must_change_password = false")) {
      const newHash = String(values[0] || "");
      const targetId = String(values[values.length - 1] || "");
      for (const u of usersTable) {
        if (u.id === targetId || String(u.email).toLowerCase() === targetId.toLowerCase()) {
          u.password_hash = newHash;
          u.must_change_password = false;
        }
      }
      return [];
    }

    // Update users during env sync: SET email, role, password_hash, must_change_password, tenant_id ... WHERE id = ?
    if (qLower.startsWith("update users set email = ?")) {
      const targetId = String(values[values.length - 1] || "");
      const found = usersTable.find((u) => u.id === targetId);
      if (found) {
        found.email = String(values[0]).toLowerCase();
        if (values.length >= 4 && qLower.includes("role = ?")) {
          found.role = values[1];
          found.password_hash = values[2];
          found.must_change_password = Boolean(values[3]);
          if (values.length >= 6 && qLower.includes("tenant_id = ?")) {
            found.tenant_id = values[4];
          }
          found.is_active = true;
        } else {
          found.password_hash = values[1];
          found.must_change_password = true;
          found.is_active = false;
        }
      }
      return [];
    }

    // Update users SET last_login / failed_login_attempts
    if (qLower.startsWith("update users")) {
      return [];
    }

    // Insert into users (id, tenant_id, email, name, role, password_hash, must_change_password, ...)
    if (qLower.startsWith("insert into users")) {
      const newUser = {
        id: values[0],
        tenant_id: values[1],
        email: String(values[2]).toLowerCase(),
        name: values[3],
        role: values[4],
        password_hash: values[5],
        must_change_password: true,
        is_active: true,
        status: "active",
        failed_login_attempts: 0,
        locked_until: null,
        password_changed_at: new Date().toISOString(),
        password_expires_at: null
      };
      const existingIdx = usersTable.findIndex((u) => u.id === newUser.id);
      if (existingIdx >= 0) usersTable[existingIdx] = newUser;
      else usersTable.push(newUser);
      return [newUser];
    }

    // Select from users by id OR email
    if (qLower.includes("from users") && qLower.includes("where id = ? or lower(trim(email)) = ?")) {
      const idVal = String(values[0] || "");
      const emailVal = String(values[1] || "").toLowerCase();
      return usersTable.filter((u) => u.id === idVal || String(u.email).toLowerCase() === emailVal);
    }

    // Select from users by email (login)
    if (qLower.includes("from users") && qLower.includes("lower(trim(email)) = ?")) {
      const email = String(values[0] || "").toLowerCase();
      return usersTable.filter((u) => String(u.email).toLowerCase() === email);
    }

    // Select from users for env sync (id = any(...) or lower(trim(email)) = any(...))
    if (qLower.includes("from users") && qLower.includes("= any")) {
      const flatIds = values.flat().map((v: any) => String(v || "").toLowerCase());
      return usersTable.filter(
        (u) => flatIds.includes(String(u.id).toLowerCase()) || flatIds.includes(String(u.email).toLowerCase())
      );
    }

    // Customers queries
    if (qLower.includes("from customers")) {
      return [];
    }
    if (qLower.startsWith("insert into customers")) {
      customersTable.push({ values });
      return [];
    }

    return [];
  };

  mockSql._tables = { usersTable, passwordHistoryTable, sysConfigTable, auditLogs };
  return mockSql;
}

export async function runCrossRoleAndReservationSuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  // 1. SERVICE & EXPERIENCE RESERVATION FULFILLMENT LABELS & GROUPINGS
  await test('CrossRole & Reservation: Service & Experience fulfillment label groupings for checkout steps', async () => {
    // Experience & Rental industry group + sub-industries
    for (const expKey of ['experience-rental', 'EXPERIENCE & RENTAL', 'tourism_travel', 'salon_personal_care', 'rental_equipment']) {
      const expLabels = getFulfillmentLabels(expKey, false);
      assert.strictEqual(expLabels.mode, 'experience');
      assert.strictEqual(expLabels.stepTitle, 'Experience & Venue Reservation');
      assert.strictEqual(expLabels.stepperLabel, '2. Experience & Venue Reservation');
      assert.strictEqual(expLabels.paymentStepTitle, 'Payment & Billing Details');
      assert.strictEqual(expLabels.paymentStepperLabel, '3. Payment & Billing Details');
      assert.strictEqual(expLabels.confirmStepTitle, 'Review & Confirm Reservation');
      assert.strictEqual(expLabels.payAtVenueLabel, 'Pay at Venue / Experience Location');
      assert.ok(expLabels.payAtVenueDesc.includes('venue arrival') || expLabels.payAtVenueDesc.includes('reservation check-in'));
      assert.ok(expLabels.bankSlipReconcileNotice.includes('booking reference') || expLabels.bankSlipReconcileNotice.includes('reservation'));
      assert.strictEqual(expLabels.confirmCtaLabel, 'Confirm & Reserve Experience');
      assert.strictEqual(expLabels.billingSameAsClientLabel, 'Billing address is same as primary reservation contact');
    }

    // Professional & Local Services industry group + sub-industries
    for (const proKey of ['professional-services', 'PROFESSIONAL & LOCAL SERVICES', 'professional_services', 'education_training', 'repair_technical', 'construction_home']) {
      const proLabels = getFulfillmentLabels(proKey, false);
      assert.strictEqual(proLabels.stepTitle, 'Service & Session Reservation');
      assert.strictEqual(proLabels.stepperLabel, '2. Service & Session Reservation');
      assert.strictEqual(proLabels.paymentStepTitle, 'Payment & Billing Details');
      assert.strictEqual(proLabels.paymentStepperLabel, '3. Payment & Billing Details');
      assert.strictEqual(proLabels.confirmStepTitle, 'Review & Confirm Reservation');
      assert.strictEqual(proLabels.payAtVenueLabel, 'Pay on Delivery / Service Visit');
      assert.ok(proLabels.payAtVenueDesc.includes('service visit') || proLabels.payAtVenueDesc.includes('consultation'));
      assert.ok(proLabels.bankSlipReconcileNotice.includes('session') || proLabels.bankSlipReconcileNotice.includes('appointment'));
      assert.strictEqual(proLabels.confirmCtaLabel, 'Confirm & Book Appointment');
    }

    // Physical eCommerce with shipping enabled
    const retailLabels = getFulfillmentLabels('ecommerce-retail', true);
    assert.strictEqual(retailLabels.mode, 'retail');
    assert.strictEqual(retailLabels.stepTitle, 'Shipping & Delivery');
    assert.strictEqual(retailLabels.stepperLabel, '2. Shipping & Delivery');
    assert.strictEqual(retailLabels.paymentStepTitle, 'Payment Method');
    assert.strictEqual(retailLabels.confirmStepTitle, 'Review & Confirm Order');
    assert.strictEqual(retailLabels.payAtVenueLabel, 'Cash on Delivery (COD)');
    assert.strictEqual(retailLabels.confirmCtaLabel, 'Confirm & Place Order');
  });

  // 2. CROSS-ROLE PORTAL & SESSION ISOLATION (API MIDDLEWARE + PORTAL SCOPE MATRIX)
  await test('CrossRole & Reservation: Cross-role portal and session isolation enforces strict role boundaries', async () => {
    const custToken = await EdgeAuthService.generateToken({
      id: 'usr-cross-cust-01',
      email: 'cross-customer@example.com',
      name: 'Cross Customer',
      role: 'Customer',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });

    const staffToken = await EdgeAuthService.generateToken({
      id: 'usr-cross-staff-01',
      email: 'cross-staff@example.com',
      name: 'Cross Staff',
      role: 'Staff',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });

    const merchantToken = await EdgeAuthService.generateToken({
      id: 'usr-cross-merchant-01',
      email: 'cross-merchant@example.com',
      name: 'Cross Merchant Admin',
      role: 'MerchantAdmin',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });

    const superAdminToken = await EdgeAuthService.generateToken({
      id: 'usr-cross-super-01',
      email: 'cross-superadmin@example.com',
      name: 'Cross Super Admin',
      role: 'SuperAdmin',
      tenantId: 'system',
      mustChangePassword: false
    });

    const invokeGuard = async (guardRole: 'Customer' | 'Staff' | 'MerchantAdmin' | 'SuperAdmin', token: string, path: string) => {
      const guard = EdgeAuthService.middleware(guardRole);
      let nextCalled = false;
      let statusCode = 200;
      let body: any = null;
      await guard({
        req: { header: (name: string) => name.toLowerCase() === 'authorization' ? `Bearer ${token}` : null, path },
        json: (data: any, status: number) => { statusCode = status; body = data; return data; },
        set: () => {}
      } as any, async () => { nextCalled = true; });
      return { nextCalled, statusCode, body };
    };

    // Customer unexpired token must be blocked from Staff, MerchantAdmin, and SuperAdmin APIs
    for (const targetRole of ['Staff', 'MerchantAdmin', 'SuperAdmin'] as const) {
      const res = await invokeGuard(targetRole, custToken, '/api/v1/admin/test');
      assert.strictEqual(res.nextCalled, false, `Customer token should never pass ${targetRole} middleware`);
      assert.strictEqual(res.statusCode, 403);
      assert.strictEqual(res.body?.code, 'FORBIDDEN_ROLE_MISMATCH');
    }

    // SuperAdmin unexpired token must be blocked from Customer endpoints (FORBIDDEN_SEPARATION_OF_DUTIES)
    const saCust = await invokeGuard('Customer', superAdminToken, '/api/customer/orders');
    assert.strictEqual(saCust.nextCalled, false);
    assert.strictEqual(saCust.statusCode, 403);
    assert.strictEqual(saCust.body?.code, 'FORBIDDEN_SEPARATION_OF_DUTIES');

    // MerchantAdmin & Staff unexpired tokens must be blocked from SuperAdmin and Customer APIs
    for (const t of [merchantToken, staffToken]) {
      const toSuper = await invokeGuard('SuperAdmin', t, '/api/v1/tenants');
      assert.strictEqual(toSuper.nextCalled, false);
      assert.strictEqual(toSuper.statusCode, 403);
      assert.strictEqual(toSuper.body?.code, 'FORBIDDEN_ROLE_MISMATCH');

      const toCust = await invokeGuard('Customer', t, '/api/customer/orders');
      assert.strictEqual(toCust.nextCalled, false);
      assert.strictEqual(toCust.statusCode, 403);
      assert.strictEqual(toCust.body?.code, 'FORBIDDEN_ROLE_MISMATCH');
    }

    // Portal Scope (/api/v1/auth/me?portalScope=...) check matrix
    assert.strictEqual(checkPortalScopeAccess('customer', 'Customer').allowed, true);
    assert.strictEqual(checkPortalScopeAccess('admin', 'MerchantAdmin').allowed, true);
    assert.strictEqual(checkPortalScopeAccess('admin', 'Staff').allowed, true);
    assert.strictEqual(checkPortalScopeAccess('superadmin', 'SuperAdmin').allowed, true);

    assert.strictEqual(checkPortalScopeAccess('admin', 'Customer').allowed, false);
    assert.strictEqual(checkPortalScopeAccess('superadmin', 'Customer').allowed, false);
    assert.strictEqual(checkPortalScopeAccess('superadmin', 'MerchantAdmin').allowed, false);
    assert.strictEqual(checkPortalScopeAccess('superadmin', 'Staff').allowed, false);
    assert.strictEqual(checkPortalScopeAccess('admin', 'SuperAdmin').allowed, false);

    const custScopeRes = checkPortalScopeAccess('customer', 'MerchantAdmin');
    assert.strictEqual(custScopeRes.allowed, false);
    if (!custScopeRes.allowed) assert.strictEqual(custScopeRes.code, 'FORBIDDEN_ROLE_MISMATCH');

    const superCustScopeRes = checkPortalScopeAccess('customer', 'SuperAdmin');
    assert.strictEqual(superCustScopeRes.allowed, false);
    if (!superCustScopeRes.allowed) assert.strictEqual(superCustScopeRes.code, 'FORBIDDEN_SEPARATION_OF_DUTIES');
  });

  // 3. DATABASE-AUTHORITATIVE PASSWORD LIFECYCLE & RESTART RESILIENCE (IN-MEMORY + SQL DB PATHS)
  await test('CrossRole & Reservation: DB-authoritative password update suppresses env overwrite across restarts', async () => {
    const prevUseNeon = isUseNeon();
    const prevSql = getNeonSql();
    const prevUsers = new Map(memoryUsers);
    const prevHistory = new Map(memoryPasswordHistory);

    try {
      // --- PART A: IN-MEMORY STORE PATH ---
      setUseNeon(false);
      setNeonSql(null);
      memoryUsers.clear();
      memoryPasswordHistory.clear();
      resetEnvOverrideCache();

      const testEmail = 'vendor-admin@resilience-store.lk';
      const initialEnvPass = 'InitialEnvPass#2026!';
      const newPersonalPass = 'NewAuthoritativeDBPass#2026!';

      await IAMService.seedTestUser({
        id: 'usr-vendor-resilience-01',
        email: testEmail,
        name: 'Resilience Store Admin',
        role: 'MerchantAdmin',
        password: initialEnvPass,
        mustChangePassword: true,
        tenantId: 'tenant-resilience-01'
      });

      const initialAuth = await IAMService.authenticateUser(testEmail, initialEnvPass);
      assert.strictEqual(initialAuth.success, true);
      assert.strictEqual(initialAuth.user?.mustChangePassword, true);

      const changeResult = await IAMService.changePassword(testEmail, initialEnvPass, newPersonalPass);
      assert.strictEqual(changeResult.success, true);

      const newAuth = await IAMService.authenticateUser(testEmail, newPersonalPass);
      assert.strictEqual(newAuth.success, true);
      assert.strictEqual(newAuth.user?.mustChangePassword, false);

      const oldAuth = await IAMService.authenticateUser(testEmail, initialEnvPass);
      assert.strictEqual(oldAuth.success, false);

      resetEnvOverrideCache();
      process.env.MERCHANT_ADMIN_EMAIL = testEmail;
      process.env.MERCHANT_ADMIN_PASSWORD = initialEnvPass;
      process.env.FORCE_ENV_CREDENTIAL_OVERRIDE = 'true';

      await IAMService.syncEnvCredentialOverrides(null);

      const postRestartAuth = await IAMService.authenticateUser(testEmail, newPersonalPass);
      assert.strictEqual(postRestartAuth.success, true);
      assert.strictEqual(postRestartAuth.user?.mustChangePassword, false);

      const postRestartOldAuth = await IAMService.authenticateUser(testEmail, initialEnvPass);
      assert.strictEqual(postRestartOldAuth.success, false);

      // --- PART B: SQL DATABASE AUTHORITATIVE PATH ---
      delete process.env.MERCHANT_ADMIN_EMAIL;
      delete process.env.MERCHANT_ADMIN_PASSWORD;
      delete process.env.FORCE_ENV_CREDENTIAL_OVERRIDE;
      resetEnvOverrideCache();

      const mockSql = createStatefulMockSql();
      setUseNeon(true);
      setNeonSql(mockSql);

      const sqlEnvEmail = 'sql-admin@authoritative-db.lk';
      const sqlEnvPass = 'SqlInitialEnvSecret#2026!';
      const sqlUpdatedPass = 'SqlAuthoritativeUserPass#2026!';

      process.env.MERCHANT_ADMIN_EMAIL = sqlEnvEmail;
      process.env.MERCHANT_ADMIN_PASSWORD = sqlEnvPass;

      // Boot 1: Sync env credentials into PostgreSQL users table (with must_change_password = true)
      await IAMService.syncEnvCredentialOverrides(mockSql);
      assert.strictEqual(mockSql._tables.usersTable.length >= 1, true);

      const sqlInitialAuth = await IAMService.authenticateUser(sqlEnvEmail, sqlEnvPass);
      assert.strictEqual(sqlInitialAuth.success, true);
      assert.strictEqual(sqlInitialAuth.user?.mustChangePassword, true);

      // User updates password -> writes to PostgreSQL users + password_history + clears must_change_password
      const sqlChange = await IAMService.changePassword(sqlEnvEmail, sqlEnvPass, sqlUpdatedPass);
      assert.strictEqual(sqlChange.success, true);

      const dbRowAfterChange = mockSql._tables.usersTable.find((u: any) => u.email === sqlEnvEmail);
      assert.strictEqual(dbRowAfterChange?.must_change_password, false);
      assert.strictEqual(mockSql._tables.passwordHistoryTable.length >= 1, true);

      // Authenticate against DB with new password; env password must now fail
      const sqlNewAuth = await IAMService.authenticateUser(sqlEnvEmail, sqlUpdatedPass);
      assert.strictEqual(sqlNewAuth.success, true);
      assert.strictEqual(sqlNewAuth.user?.mustChangePassword, false);

      const sqlOldAuth = await IAMService.authenticateUser(sqlEnvEmail, sqlEnvPass);
      assert.strictEqual(sqlOldAuth.success, false);

      // Boot 2: Simulate cold restart with FORCE_ENV_CREDENTIAL_OVERRIDE=true AND cleared sysConfigTable
      resetEnvOverrideCache();
      mockSql._tables.sysConfigTable.clear();
      process.env.FORCE_ENV_CREDENTIAL_OVERRIDE = 'true';

      await IAMService.syncEnvCredentialOverrides(mockSql);

      // DB password MUST remain authoritative; env password MUST NOT work or overwrite
      const sqlPostRestartNew = await IAMService.authenticateUser(sqlEnvEmail, sqlUpdatedPass);
      assert.strictEqual(sqlPostRestartNew.success, true);
      assert.strictEqual(sqlPostRestartNew.user?.mustChangePassword, false);

      const sqlPostRestartOld = await IAMService.authenticateUser(sqlEnvEmail, sqlEnvPass);
      assert.strictEqual(sqlPostRestartOld.success, false);
    } finally {
      delete process.env.MERCHANT_ADMIN_EMAIL;
      delete process.env.MERCHANT_ADMIN_PASSWORD;
      delete process.env.FORCE_ENV_CREDENTIAL_OVERRIDE;
      memoryUsers.clear();
      for (const [k, v] of prevUsers.entries()) memoryUsers.set(k, v);
      memoryPasswordHistory.clear();
      for (const [k, v] of prevHistory.entries()) memoryPasswordHistory.set(k, v);
      resetEnvOverrideCache();
      setUseNeon(prevUseNeon);
      setNeonSql(prevSql);
    }
  });
}
