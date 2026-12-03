process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';

import assert from 'node:assert';
import { createApp } from '../../src/server/app';
import { EmailService, setEmailFetchForTest } from '../../src/server/services/emailService';
import { IAMService, memoryUsers, resetEnvOverrideCache } from '../../src/server/services/iamService';
import { AdminSupportRepository } from '../../src/server/database/repositories/adminSupportRepository';
import { UpgradeRequestRepository } from '../../src/server/database/repositories/upgradeRequestRepository';
import { EdgeAuthService } from '../../src/services/authService';
import {
  getCachedDb,
  readDatabase,
  setCachedDb,
  setMemoryCachedDb,
  setNeonSql,
  setUseNeon
} from '../../src/server/kernel';
import { clearTenantEntitlementCache } from '../../src/server/middleware/tenantGuard';

function createCommMockSql() {
  const inquiries = new Map<string, any>();
  const users = [
    { email: 'admin1@tea.lk', name: 'Tea Merchant 1', role: 'MerchantAdmin', is_active: true, tenant_id: 'default-tenant' },
    { email: 'admin2@spices.lk', name: 'Spices Merchant 2', role: 'MerchantAdmin', is_active: true, tenant_id: 'default-tenant' },
    { email: 'cust1@ceylon.test', name: 'Customer 1', role: 'Customer', is_active: true, tenant_id: 'default-tenant' }
  ];

  const fn = async function executeSql(strings: TemplateStringsArray | string, ...values: any[]) {
    const text = (Array.isArray(strings) ? strings.join(' ? ') : String(strings)).replace(/\s+/g, ' ').trim();
    const params = Array.isArray(strings) ? values : (Array.isArray(values[0]) ? values[0] : []);

    if (/FROM tenants/i.test(text)) {
      return [{ id: 'default-tenant', system_uid: 'TNT-DEF-001', onboarding_status: 'COMPLETED' }];
    }

    if (/FROM contact_inquiries/i.test(text) && /^SELECT/i.test(text)) {
      const inqId = params[0];
      const match = inquiries.get(inqId);
      if (match) return [match];
      return [];
    }

    if (/^UPDATE contact_inquiries/i.test(text)) {
      return [];
    }

    if (/FROM users/i.test(text) && /^SELECT/i.test(text)) {
      if (/role = 'MerchantAdmin'/i.test(text)) {
        return users.filter((u) => u.role === 'MerchantAdmin');
      }
      if (/role = 'Customer'/i.test(text)) {
        return users.filter((u) => u.role === 'Customer');
      }
      const email = String(params[0] || '').toLowerCase().trim();
      return users.filter((u) => u.email.toLowerCase() === email);
    }

    return [];
  };

  (fn as any).seedInquiry = (inq: any) => inquiries.set(inq.id, inq);
  return fn;
}

export async function runResendAndCommunicationsWorkflowSuite(test: (name: string, fn: () => Promise<void> | void) => void) {
  const originalEnv = { ...process.env };

  const restoreEnv = () => {
    for (const k of Object.keys(process.env)) {
      if (!(k in originalEnv)) {
        delete (process.env as any)[k];
      }
    }
    Object.assign(process.env, originalEnv);
  };

  await test('RESEND-COMM-1: Email Provider Status, Secret Detection & Fail-Safe Handling', async () => {
    restoreEnv();
    setEmailFetchForTest(null);

    // 1. Unconfigured state
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_PROVIDER_KEY;
    delete process.env.RESEND_KEY;
    delete process.env.RESEND_FROM_EMAIL;
    delete process.env.RESEND_REPLY_TO;

    assert.strictEqual(EmailService.isConfigured(), false, 'Should be unconfigured when RESEND_API_KEY is unset');
    const uncfgStatus = EmailService.getProviderStatus();
    assert.strictEqual(uncfgStatus.configured, false);
    assert.strictEqual(uncfgStatus.provider, 'none');

    // Attempting to send while unconfigured returns fail-safe object without crashing
    const failSafeResult = await EmailService.sendEmail({
      to: 'customer@ceylon.test',
      subject: 'Test Subject',
      html: '<p>Test</p>',
      text: 'Test'
    });
    assert.strictEqual(failSafeResult.sent, false);
    assert.strictEqual(failSafeResult.unconfigured, true);
    assert.strictEqual(failSafeResult.code, 'EMAIL_PROVIDER_UNCONFIGURED');

    // 2. Configured state with custom verified domain & reply-to
    process.env.RESEND_API_KEY = 're_test_live_key_valid123456';
    process.env.RESEND_FROM_EMAIL = 'Ceylon Support <support@ceylonorganics.lk>';
    process.env.RESEND_REPLY_TO = 'helpdesk@ceylonorganics.lk';

    assert.strictEqual(EmailService.isConfigured(), true, 'Should be configured when RESEND_API_KEY is present');
    const cfgStatus = EmailService.getProviderStatus();
    assert.strictEqual(cfgStatus.configured, true);
    assert.strictEqual(cfgStatus.provider, 'resend');
    assert.strictEqual(cfgStatus.fromEmail, 'Ceylon Support <support@ceylonorganics.lk>');
    assert.strictEqual(cfgStatus.replyToConfigured, true);
    assert.strictEqual(cfgStatus.hasCustomVerifiedSender, true);

    // 3. Status endpoint via HTTP
    const app = createApp();
    const res = await app.request('/api/v1/communications/status');
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.configured, true);
    assert.strictEqual(body.provider, 'resend');
  });

  await test('RESEND-COMM-2: Password Reset Verification Code Outbound Dispatch via Resend API', async () => {
    restoreEnv();
    process.env.RESEND_API_KEY = 're_test_live_key_valid123456';
    process.env.RESEND_FROM_EMAIL = 'Store Security <security@ceylonorganics.lk>';

    const outboundCalls: Array<{ url: string; headers: any; body: any }> = [];
    setEmailFetchForTest(async (input: any, init: any) => {
      outboundCalls.push({
        url: String(input),
        headers: init?.headers,
        body: JSON.parse(String(init?.body || '{}'))
      });
      return new Response(JSON.stringify({ id: 'msg_resend_reset_001' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    });

    try {
      // Seed an active customer user
      const customerEmail = 'forgot-user@ceylon.test';
      memoryUsers.set(customerEmail, {
        id: 'USR-CUST-FORGOT-01',
        email: customerEmail,
        name: 'Kasun Wickrama',
        role: 'Customer',
        tenant_id: 'default-tenant',
        password_hash: '$scrypt$N=16384,r=8,p=1$oldPassHash123',
        must_change_password: false,
        is_active: true
      });

      // Request reset code
      const reqRes = await IAMService.requestPasswordResetCode(customerEmail, 'customer', '127.0.0.1');
      assert.strictEqual(reqRes.success, true);
      assert(reqRes.devCode, 'Dev code generated for testing');

      // Verify Resend HTTP call was made
      assert.strictEqual(outboundCalls.length, 1, 'Exactly one outbound Resend request must be dispatched');
      const resetCall = outboundCalls[0];
      assert.strictEqual(resetCall.url, 'https://api.resend.com/emails');
      assert.strictEqual(resetCall.headers.Authorization, 'Bearer re_test_live_key_valid123456');
      assert.deepStrictEqual(resetCall.body.to, [customerEmail]);
      assert(resetCall.body.subject.includes(reqRes.devCode!), 'Subject must contain the 6-digit code');
      assert(resetCall.body.html.includes(reqRes.devCode!), 'HTML body must render the 6-digit code');
      assert(resetCall.body.html.includes('10 minutes'), 'HTML body must warn about 10 minutes expiry');
      assert.strictEqual(resetCall.body.tags?.[0]?.value, 'password_reset');

      // Verify reset code
      const verifyRes = await IAMService.verifyPasswordResetCode(customerEmail, reqRes.devCode!, 'customer');
      assert.strictEqual(verifyRes.success, true);
      assert(verifyRes.resetToken, 'Reset token must be issued');

      // Complete reset with valid password policy
      const completeRes = await IAMService.completePasswordReset(
        customerEmail,
        verifyRes.resetToken!,
        'FreshStrongPass!2026',
        'FreshStrongPass!2026',
        'customer'
      );
      assert.strictEqual(completeRes.success, true);
      assert(completeRes.token, 'Authenticated JWT token returned upon password reset');

      // Attempting to reuse same reset token fails closed
      const reuseRes = await IAMService.completePasswordReset(
        customerEmail,
        verifyRes.resetToken!,
        'AnotherPass#9999!',
        'AnotherPass#9999!',
        'customer'
      );
      assert.strictEqual(reuseRes.success, false, 'Consumed reset token must be rejected');
    } finally {
      setEmailFetchForTest(null);
    }
  });

  await test('RESEND-COMM-3: Store Admin Customer Inquiry Reply Resend Email Dispatch', async () => {
    restoreEnv();
    process.env.RESEND_API_KEY = 're_test_live_key_valid123456';

    const mockSql = createCommMockSql();
    setNeonSql(mockSql as any);
    setUseNeon(true);
    clearTenantEntitlementCache('default-tenant');

    const outboundCalls: any[] = [];
    setEmailFetchForTest(async (input: any, init: any) => {
      outboundCalls.push({
        url: String(input),
        body: JSON.parse(String(init?.body || '{}'))
      });
      return new Response(JSON.stringify({ id: 'msg_resend_inquiry_reply_002' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    });

    try {
      const db = getCachedDb() || readDatabase();
      db.inquiries = db.inquiries || [];
      const testInquiryId = 'INQ-RESEND-TEST-01';
      db.inquiries = db.inquiries.filter((i) => i.id !== testInquiryId);
      const testInquiry = {
        id: testInquiryId,
        tenantId: 'default-tenant',
        name: 'Dilini Perera',
        email: 'dilini.customer@ceylon.test',
        subject: 'Organic White Tea Availability',
        message: 'When will the 500g Ceylon White Tea package be back in stock?',
        status: 'unread',
        createdAt: new Date().toISOString()
      };
      db.inquiries.unshift(testInquiry);
      mockSql.seedInquiry({
        ...testInquiry,
        reply_message: null,
        is_email_delivered: false,
        thread_messages: []
      });
      setCachedDb(db);
      setMemoryCachedDb(db);

      const adminToken = await EdgeAuthService.generateToken({
        id: 'USR-ADM-MOCK-99',
        email: 'store-admin@ceylon.test',
        name: 'Store Manager',
        role: 'MerchantAdmin',
        tenantId: 'default-tenant'
      });

      const app = createApp();
      const patchRes = await app.request(`/api/inquiries/${testInquiryId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          status: 'replied',
          replyMessage: 'Hello Dilini, our 500g organic white tea has been restocked this morning and is available now!'
        })
      });

      assert.strictEqual(patchRes.status, 200);
      const patchBody: any = await patchRes.json();
      assert.strictEqual(patchBody.success, true);
      assert.strictEqual(patchBody.inquiry.isEmailDelivered, true, 'isEmailDelivered flag must be set to true');

      assert.strictEqual(outboundCalls.length, 1, 'Resend email must be dispatched on inquiry reply');
      const inquiryEmail = outboundCalls[0];
      assert.deepStrictEqual(inquiryEmail.body.to, ['dilini.customer@ceylon.test']);
      assert(inquiryEmail.body.subject.includes(testInquiryId));
      assert(inquiryEmail.body.html.includes('restocked this morning'));
      assert.strictEqual(inquiryEmail.body.tags?.[0]?.value, 'inquiry_reply');
    } finally {
      setEmailFetchForTest(null);
      setNeonSql(null);
      setUseNeon(false);
      clearTenantEntitlementCache('default-tenant');
    }
  });

  await test('RESEND-COMM-4: Super Admin Support Ticket Reply & Upgrade Decision Resend Notifications', async () => {
    restoreEnv();
    process.env.RESEND_API_KEY = 're_test_live_key_valid123456';

    const outboundCalls: any[] = [];
    setEmailFetchForTest(async (input: any, init: any) => {
      outboundCalls.push({
        url: String(input),
        body: JSON.parse(String(init?.body || '{}'))
      });
      return new Response(JSON.stringify({ id: `msg_resend_ticket_${outboundCalls.length}` }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    });

    try {
      const superAdminToken = await EdgeAuthService.generateToken({
        id: 'USR-SUP-MOCK-01',
        email: 'superadmin@platform.lk',
        name: 'Platform Super Admin',
        role: 'SuperAdmin',
        tenantId: 'system'
      });

      // 1. Create support ticket from store admin
      const ticket = await AdminSupportRepository.createTicket({
        tenantId: 'default-tenant',
        tenantName: 'Ceylon Tea Garden',
        adminUserId: 'USR-ADM-01',
        adminName: 'Saman Perera',
        adminEmail: 'merchant.admin@ceylon.test',
        requestType: 'support',
        category: 'technical',
        priority: 'high',
        subject: 'PayHere Sandbox Webhook Latency',
        message: 'We noticed a 30s delay on PayHere payment callback verification in sandbox mode.'
      });

      const app = createApp();

      // Super Admin replies to ticket
      const replyRes = await app.request(`/api/v1/central/support/tickets/${ticket.id}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`
        },
        body: JSON.stringify({
          status: 'awaiting_merchant',
          message: 'We inspected the gateway logs: PayHere sandbox simulation has artificial delays. Production runs at sub-second speeds.'
        })
      });

      assert.strictEqual(replyRes.status, 200);
      assert.strictEqual(outboundCalls.length, 1, 'Super Admin reply must trigger outbound email notification');
      const ticketEmail = outboundCalls[0];
      assert.deepStrictEqual(ticketEmail.body.to, ['merchant.admin@ceylon.test']);
      assert(ticketEmail.body.subject.includes(ticket.id));
      assert(ticketEmail.body.html.includes('PayHere sandbox simulation'));
      assert.strictEqual(ticketEmail.body.tags?.[0]?.value, 'admin_support_reply');

      // 2. Upgrade Request review decision
      const upgradeReq = await UpgradeRequestRepository.createRequest({
        tenantId: 'default-tenant',
        tenantName: 'Ceylon Tea Garden',
        adminName: 'Saman Perera',
        requesterEmail: 'merchant.admin@ceylon.test',
        requestType: 'plan_upgrade',
        currentPlan: 'free_trial',
        targetPlan: 'growth',
        justification: 'Expanding tea exports and require higher product and admin user limits.'
      });

      const reviewRes = await app.request(`/api/v1/upgrades/${upgradeReq.id}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`
        },
        body: JSON.stringify({
          decision: 'approved',
          reviewNote: 'Approved Growth Tier with expanded quotas.'
        })
      });

      assert.strictEqual(reviewRes.status, 200);
      assert.strictEqual(outboundCalls.length, 2, 'Upgrade decision must trigger outbound email notification');
      const upgradeEmail = outboundCalls[1];
      assert.deepStrictEqual(upgradeEmail.body.to, ['merchant.admin@ceylon.test']);
      assert(upgradeEmail.body.subject.includes('Approved'));
      assert(upgradeEmail.body.html.includes('Approved Growth Tier'));
      assert.strictEqual(upgradeEmail.body.tags?.[0]?.value, 'upgrade_decision');
    } finally {
      setEmailFetchForTest(null);
    }
  });

  await test('RESEND-COMM-5: Direct Multi-Recipient Communications & Role-Based Fencing', async () => {
    restoreEnv();
    process.env.RESEND_API_KEY = 're_test_live_key_valid123456';

    const outboundCalls: any[] = [];
    setEmailFetchForTest(async (input: any, init: any) => {
      outboundCalls.push({
        url: String(input),
        body: JSON.parse(String(init?.body || '{}'))
      });
      return new Response(JSON.stringify({ id: `msg_resend_comm_${outboundCalls.length}` }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    });

    try {
      const superAdminToken = await EdgeAuthService.generateToken({
        id: 'USR-SUP-MOCK-01',
        email: 'superadmin@platform.lk',
        name: 'Platform Operations',
        role: 'SuperAdmin',
        tenantId: 'system'
      });

      const staffToken = await EdgeAuthService.generateToken({
        id: 'USR-STF-MOCK-02',
        email: 'staff@store.test',
        name: 'Store Staff Member',
        role: 'Staff',
        tenantId: 'default-tenant'
      });

      const app = createApp();

      // 1. Staff attempts to broadcast to all_merchants -> blocked with 403 FORBIDDEN
      const forbiddenRes = await app.request('/api/v1/communications/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${staffToken}`
        },
        body: JSON.stringify({
          target: 'all_merchants',
          subject: 'Store Notice',
          message: 'This should not be allowed from store staff.'
        })
      });
      assert.strictEqual(forbiddenRes.status, 403, 'Staff must not be allowed to broadcast to all merchants');

      // 2. Super Admin sends direct communication to custom recipients
      const customSendRes = await app.request('/api/v1/communications/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`
        },
        body: JSON.stringify({
          target: 'custom',
          recipients: [
            { email: 'admin1@tea.lk', name: 'Tea Merchant 1' },
            { email: 'admin2@spices.lk', name: 'Spices Merchant 2' }
          ],
          subject: 'Scheduled Platform Maintenance Window',
          message: 'System upgrade will be performed on Sunday between 02:00 - 03:00 AM IST with zero downtime.'
        })
      });

      assert.strictEqual(customSendRes.status, 200);
      const customBody: any = await customSendRes.json();
      assert.strictEqual(customBody.success, true);
      assert.strictEqual(customBody.deliveredCount, 2);

      // Verify each recipient received an individual email (privacy preserved)
      assert.strictEqual(outboundCalls.length, 2, 'Individual email sent to each recipient');
      assert.deepStrictEqual(outboundCalls[0].body.to, ['admin1@tea.lk']);
      assert.deepStrictEqual(outboundCalls[1].body.to, ['admin2@spices.lk']);
      assert(outboundCalls[0].body.html.includes('Tea Merchant 1'));
      assert(outboundCalls[1].body.html.includes('Spices Merchant 2'));

      // 3. Diagnostic test email route
      const testEmailRes = await app.request('/api/v1/communications/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`
        },
        body: JSON.stringify({
          to: 'diag@platform.lk'
        })
      });
      assert.strictEqual(testEmailRes.status, 200);
      const testEmailBody: any = await testEmailRes.json();
      assert.strictEqual(testEmailBody.success, true);

      // 4. Recipient directory endpoint scoping
      const superRecRes = await app.request('/api/v1/communications/recipients', {
        headers: { Authorization: `Bearer ${superAdminToken}` }
      });
      assert.strictEqual(superRecRes.status, 200);
      const superRecBody: any = await superRecRes.json();
      assert.strictEqual(superRecBody.isSuperAdmin, true);

      const staffRecRes = await app.request('/api/v1/communications/recipients', {
        headers: { Authorization: `Bearer ${staffToken}` }
      });
      assert.strictEqual(staffRecRes.status, 200);
      const staffRecBody: any = await staffRecRes.json();
      assert.strictEqual(staffRecBody.isSuperAdmin, false);
      assert.deepStrictEqual(staffRecBody.merchants, [], 'Staff must not receive merchant directory list');
    } finally {
      setEmailFetchForTest(null);
      restoreEnv();
    }
  });

  await test('RESEND-COMM-6: Store Admin -> Super Admin Support Ticket & Follow-up Email Escaping', async () => {
    restoreEnv();
    process.env.RESEND_API_KEY = 're_test_live_key_valid123456';
    process.env.SUPERADMIN_EMAIL = 'platform-ops@ceylonorganics.lk';

    const mockSql = createCommMockSql();
    setNeonSql(mockSql as any);
    setUseNeon(true);
    clearTenantEntitlementCache('default-tenant');

    const outboundCalls: any[] = [];
    setEmailFetchForTest(async (input: any, init: any) => {
      outboundCalls.push({
        url: String(input),
        body: JSON.parse(String(init?.body || '{}'))
      });
      return new Response(JSON.stringify({ id: `msg_support_escape_${outboundCalls.length}` }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    });

    try {
      const adminToken = await EdgeAuthService.generateToken({
        id: 'USR-ADM-MOCK-99',
        email: 'store-admin@ceylon.test',
        name: 'Store <Admin>',
        role: 'MerchantAdmin',
        tenantId: 'default-tenant'
      });

      const app = createApp();

      // 1. Create support ticket with XSS payload in subject & message -> must escape in HTML email
      const createRes = await app.request('/api/v1/support/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          subject: 'Need help with <script>alert(1)</script> webhook',
          message: 'Body with <img src=x onerror=alert(2)> details',
          category: 'technical',
          priority: 'high'
        })
      });

      assert.strictEqual(createRes.status, 201);
      const createdBody: any = await createRes.json();
      const ticketId = createdBody.ticket.id;

      assert.strictEqual(outboundCalls.length, 1, 'SuperAdmin must receive email on new support ticket');
      assert.deepStrictEqual(outboundCalls[0].body.to, ['platform-ops@ceylonorganics.lk']);
      assert(!outboundCalls[0].body.html.includes('<script>'), 'HTML email must escape <script> tags');
      assert(!outboundCalls[0].body.html.includes('<img '), 'HTML email must escape <img> tags');
      assert(outboundCalls[0].body.html.includes('&lt;script&gt;'), 'HTML email must include escaped representation');

      // 2. Store Admin posts follow-up reply -> SuperAdmin receives follow-up notification
      const replyRes = await app.request(`/api/v1/support/tickets/${ticketId}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          message: 'Follow-up note with <b>html</b> payload.'
        })
      });

      assert.strictEqual(replyRes.status, 200);
      assert.strictEqual(outboundCalls.length, 2, 'SuperAdmin must receive email on follow-up reply');
      assert.deepStrictEqual(outboundCalls[1].body.to, ['platform-ops@ceylonorganics.lk']);
      assert(outboundCalls[1].body.html.includes('&lt;b&gt;html&lt;/b&gt;'), 'Follow-up email must escape HTML');
    } finally {
      setEmailFetchForTest(null);
      setNeonSql(null);
      setUseNeon(false);
      clearTenantEntitlementCache('default-tenant');
      restoreEnv();
    }
  });
}

// Standalone runner execution
const isDirectRun = process.argv[1]?.endsWith('resendAndCommunicationsWorkflowSuite.ts');
if (isDirectRun) {
  (async () => {
    console.log('--- Running Resend & Communications Workflow Suite ---');
    const runner = async (name: string, fn: () => Promise<void> | void) => {
      try {
        await fn();
        console.log(`  [PASSED] ${name}`);
      } catch (err: any) {
        console.error(`  [FAILED] ${name}:`, err.message);
        throw err;
      }
    };
    await runResendAndCommunicationsWorkflowSuite(runner);
    console.log('--- Resend & Communications Workflow Suite Finished Successfully ---');
  })().catch((err) => {
    console.error('Test Suite Failed:', err);
    process.exit(1);
  });
}
