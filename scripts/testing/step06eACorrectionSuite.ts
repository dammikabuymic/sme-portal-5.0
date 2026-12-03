process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';

import assert from 'node:assert';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import {
  getNeonSql,
  setNeonSql,
  isUseNeon,
  setUseNeon,
  getDbPool,
  setDbPool,
  getCachedDb,
  setCachedDb
} from '../../src/server/kernel';
import {
  createPendingUpload,
  registerOrUpdateBankSlip,
  saveReconciliationData,
  executeAtomicAdminBankVerification,
  executeAtomicPaymentFailureOrReversal,
  getAuthoritativeOrderWithSlips,
  resetBankSlipMemoryStore
} from '../../src/server/services/bankSlipService';
import { verifyBankSlipUploadPreconditions } from '../../src/server/services/bankSlipValidationService';
import {
  toggleRetentionHold,
  processEligibleReceiptCleanups
} from '../../src/server/services/receiptRetentionService';
import { resolveAndFetchProtectedReceipt } from '../../src/server/services/receiptProxyService';
import { updateReturnRequestService } from '../../src/server/services/returnsService';

interface MockDbSeed {
  tenants?: any[];
  users?: any[];
  orders?: any[];
  bank_slips?: any[];
  pending_uploads?: any[];
  payments?: any[];
  products?: any[];
  categories?: any[];
  coupons?: any[];
  referral_promoters?: any[];
  promotion_events?: any[];
  customers?: any[];
  return_requests?: any[];
  contact_inquiries?: any[];
  staff?: any[];
  store_config?: any[];
  system_configuration?: any[];
}

function createMockNeonSql(seed: MockDbSeed = {}, options: { failTenantSelect?: boolean } = {}) {
  const db: Record<string, any[]> = {
    tenants: JSON.parse(JSON.stringify(seed.tenants || [])),
    users: JSON.parse(JSON.stringify(seed.users || [])),
    orders: JSON.parse(JSON.stringify(seed.orders || [])),
    bank_slips: JSON.parse(JSON.stringify(seed.bank_slips || [])),
    pending_uploads: JSON.parse(JSON.stringify(seed.pending_uploads || [])),
    payments: JSON.parse(JSON.stringify(seed.payments || [])),
    payment_audit_events: [],
    products: JSON.parse(JSON.stringify(seed.products || [])),
    categories: JSON.parse(JSON.stringify(seed.categories || [])),
    coupons: JSON.parse(JSON.stringify(seed.coupons || [])),
    referral_promoters: JSON.parse(JSON.stringify(seed.referral_promoters || [])),
    promotion_events: JSON.parse(JSON.stringify(seed.promotion_events || [])),
    customers: JSON.parse(JSON.stringify(seed.customers || [])),
    return_requests: JSON.parse(JSON.stringify(seed.return_requests || [])),
    contact_inquiries: JSON.parse(JSON.stringify(seed.contact_inquiries || [])),
    staff: JSON.parse(JSON.stringify(seed.staff || [])),
    store_config: JSON.parse(JSON.stringify(seed.store_config || [])),
    system_configuration: JSON.parse(JSON.stringify(seed.system_configuration || []))
  };

  function parseParams(strings: TemplateStringsArray | string, values: any[]) {
    if (typeof strings === 'string') {
      return { text: strings, params: Array.isArray(values[0]) ? values[0] : values };
    }
    const text = strings.reduce((prev, curr, i) => prev + '$' + i + curr);
    return { text, params: values };
  }

  async function executeSql(
    sqlText: string,
    params: any[],
    txPending: Record<string, any[]> | null
  ): Promise<any[]> {
    const text = sqlText.replace(/\s+/g, ' ').trim();
    const table = (name: string) => {
      if (txPending) {
        if (!txPending[name]) txPending[name] = JSON.parse(JSON.stringify(db[name] || []));
        return txPending[name];
      }
      return db[name] || [];
    };

    // tenants lookup
    if (/FROM tenants/i.test(text) && /^SELECT/i.test(text)) {
      if (options.failTenantSelect) {
        throw new Error('ECONNRESET: Simulated Neon PostgreSQL lookup failure on tenants');
      }
      if (!params || params.length === 0) {
        return JSON.parse(JSON.stringify(table('tenants')));
      }
      const rows = table('tenants').filter((t: any) =>
        params.includes(t.id) || params.includes(t.system_uid)
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    // users
    if (/^SELECT is_active FROM users/i.test(text)) {
      const u = table('users').find((r: any) => r.id === params[0]);
      return u ? [{ is_active: u.is_active !== false }] : [];
    }
    if (/^SELECT .+ FROM users/i.test(text)) {
      if (!params || params.length === 0) return JSON.parse(JSON.stringify(table('users')));
      const key = String(params[0] || '').toLowerCase().trim();
      const rows = table('users').filter((u: any) =>
        String(u.email || '').toLowerCase().trim() === key || u.id === params[0] || u.tenant_id === params[0]
      );
      return JSON.parse(JSON.stringify(rows));
    }

    // orders
    if (/FROM orders/i.test(text) && /^SELECT/i.test(text)) {
      if (!params || params.length === 0) return JSON.parse(JSON.stringify(table('orders')));
      const id = params[0];
      const rows = table('orders').filter((o: any) => o.id === id || o.custom_id === id);
      return JSON.parse(JSON.stringify(rows));
    }

    // bank_slips
    if (/FROM bank_slips/i.test(text) && /^SELECT/i.test(text)) {
      if (!params || params.length === 0) return JSON.parse(JSON.stringify(table('bank_slips')));
      const id = params[0];
      const rows = table('bank_slips').filter((s: any) => s.id === id || s.order_id === id || s.slip_url === id);
      return JSON.parse(JSON.stringify(rows));
    }

    // payments
    if (/FROM payments/i.test(text) && /^SELECT/i.test(text)) {
      if (!params || params.length === 0) return JSON.parse(JSON.stringify(table('payments')));
      const id = params[0];
      const rows = table('payments').filter((p: any) => p.id === id || p.order_id === id);
      return JSON.parse(JSON.stringify(rows));
    }

    // pending_uploads
    if (/FROM pending_uploads/i.test(text) && /^SELECT/i.test(text)) {
      if (!params || params.length === 0) return JSON.parse(JSON.stringify(table('pending_uploads')));
      const id = params[0];
      const rows = table('pending_uploads').filter((p: any) => p.id === id || p.order_id === id || p.cloudinary_url === id);
      return JSON.parse(JSON.stringify(rows));
    }

    // return_requests
    if (/FROM return_requests/i.test(text) && /^SELECT/i.test(text)) {
      if (!params || params.length === 0) return JSON.parse(JSON.stringify(table('return_requests')));
      const id = params[0];
      const rows = table('return_requests').filter((r: any) => r.id === id);
      return JSON.parse(JSON.stringify(rows));
    }

    // contact_inquiries
    if (/FROM contact_inquiries/i.test(text) && /^SELECT/i.test(text)) {
      if (!params || params.length === 0) return JSON.parse(JSON.stringify(table('contact_inquiries')));
      const id = params[0];
      const rows = table('contact_inquiries').filter((c: any) => c.id === id);
      return JSON.parse(JSON.stringify(rows));
    }

    // system_configuration
    if (/FROM system_configuration/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('system_configuration')));
    }

    // store_config
    if (/FROM store_config/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('store_config')));
    }

    return [];
  }

  const sql: any = async (strings: TemplateStringsArray | string, ...values: any[]) => {
    const { text, params } = parseParams(strings, values);
    return executeSql(text, params, null);
  };
  sql.query = async (sqlText: string, params: any[] = []) => executeSql(sqlText, params, null);

  const pool: any = {
    connect: async () => {
      let inTx = false;
      let txPending: Record<string, any[]> | null = null;
      return {
        query: async (sqlText: string, params: any[] = []) => {
          const upper = sqlText.trim().toUpperCase();
          if (upper === 'BEGIN') { inTx = true; txPending = {}; return { rows: [] }; }
          if (upper === 'COMMIT') {
            if (txPending) for (const [tbl, rows] of Object.entries(txPending)) db[tbl] = rows;
            inTx = false; txPending = null; return { rows: [] };
          }
          if (upper === 'ROLLBACK') { inTx = false; txPending = null; return { rows: [] }; }
          const rows = await executeSql(sqlText, params, inTx ? txPending : null);
          return { rows };
        },
        release: () => {}
      };
    }
  };

  return { sql, pool, db };
}

async function runStep06eACorrectionSuite() {
  console.log('--- STEP 06E-A: Tenant Context, Onboarding Upload & Authorization Correction Suite ---');

  const prevSql = getNeonSql();
  const prevPool = getDbPool();
  const prevUseNeon = isUseNeon();
  const prevCached = getCachedDb();
  const prevCloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const prevCloudKey = process.env.CLOUDINARY_API_KEY;
  const prevCloudSecret = process.env.CLOUDINARY_API_SECRET;
  const prevAllowMockCloud = process.env.ALLOW_MOCK_CLOUDINARY;
  const prevFetch = globalThis.fetch;

  try {
    // Stub Cloudinary HTTP uploads locally so tests don't perform real external network calls
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const urlStr = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : input.url);
      if (urlStr.startsWith('https://api.cloudinary.com/')) {
        return new Response(
          JSON.stringify({
            secure_url: 'https://res.cloudinary.com/testcloud/image/upload/v1700000000/onboarding/logo.png',
            public_id: 'onboarding/test/logo',
            resource_type: 'image',
            format: 'png',
            bytes: 1200,
            width: 800,
            height: 800
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      return prevFetch(input as any, init);
    }) as typeof fetch;

    const tenantCompleted = {
      id: 'TNT-TEST-COMPLETED',
      system_uid: 'sys-comp-001',
      name: 'Completed Store Tenant',
      plan_type: 'enterprise',
      onboarding_status: 'COMPLETED'
    };

    const tenantPending = {
      id: 'TNT-TEST-PENDING',
      system_uid: 'sys-pend-002',
      name: 'Pending Setup Tenant',
      plan_type: 'growth',
      onboarding_status: 'PENDING_SETUP'
    };

    const tenantInProgress = {
      id: 'TNT-TEST-INPROGRESS',
      system_uid: 'sys-prog-003',
      name: 'In Progress Tenant',
      plan_type: 'growth',
      onboarding_status: 'IN_PROGRESS'
    };

    const tenantFailed = {
      id: 'TNT-TEST-FAILED',
      system_uid: 'sys-fail-004',
      name: 'Failed Setup Tenant',
      plan_type: 'growth',
      onboarding_status: 'FAILED'
    };

    const tenantOther = {
      id: 'TNT-TEST-OTHER',
      system_uid: 'sys-other-005',
      name: 'Other Completed Merchant',
      plan_type: 'enterprise',
      onboarding_status: 'COMPLETED'
    };

    const orderCompleted = {
      id: 'ORD-COMP-001',
      tenant_id: 'TNT-TEST-COMPLETED',
      tenantId: 'TNT-TEST-COMPLETED',
      status: 'pending',
      payment_status: 'pending',
      total_amount: 5000,
      total: 5000,
      items: [{ productId: 'PROD-001', name: 'Item A', unitPrice: 5000, quantity: 1 }],
      customer_email: 'buyer@example.com',
      customerEmail: 'buyer@example.com',
      fulfillment_status: 'delivered'
    };

    const orderOther = {
      id: 'ORD-OTHER-002',
      tenant_id: 'TNT-TEST-OTHER',
      tenantId: 'TNT-TEST-OTHER',
      status: 'pending',
      payment_status: 'pending',
      total_amount: 7500,
      total: 7500,
      items: [{ productId: 'PROD-002', name: 'Item B', unitPrice: 7500, quantity: 1 }],
      customer_email: 'otherbuyer@example.com',
      customerEmail: 'otherbuyer@example.com',
      fulfillment_status: 'delivered'
    };

    const orderUnresolvedTenant = {
      id: 'ORD-NO-TENANT-003',
      tenant_id: '',
      tenantId: '',
      status: 'pending',
      payment_status: 'pending',
      total_amount: 3200,
      total: 3200,
      items: [{ productId: 'PROD-003', name: 'Item C', unitPrice: 3200, quantity: 1 }],
      customer_email: 'buyer@example.com',
      customerEmail: 'buyer@example.com',
      fulfillment_status: 'delivered'
    };

    const seed: MockDbSeed = {
      tenants: [tenantCompleted, tenantPending, tenantInProgress, tenantFailed, tenantOther],
      orders: [orderCompleted, orderOther, orderUnresolvedTenant],
      users: [
        { id: 'USR-MA-COMP', email: 'merchant@completed.lk', role: 'MerchantAdmin', tenant_id: 'TNT-TEST-COMPLETED', is_active: true },
        { id: 'USR-STAFF-COMP', email: 'staff@completed.lk', role: 'Staff', tenant_id: 'TNT-TEST-COMPLETED', is_active: true },
        { id: 'USR-MA-PEND', email: 'merchant@pending.lk', role: 'MerchantAdmin', tenant_id: 'TNT-TEST-PENDING', is_active: true },
        { id: 'USR-STAFF-PEND', email: 'staff@pending.lk', role: 'Staff', tenant_id: 'TNT-TEST-PENDING', is_active: true },
        { id: 'USR-MA-PROG', email: 'merchant@inprogress.lk', role: 'MerchantAdmin', tenant_id: 'TNT-TEST-INPROGRESS', is_active: true },
        { id: 'USR-MA-FAIL', email: 'merchant@failed.lk', role: 'MerchantAdmin', tenant_id: 'TNT-TEST-FAILED', is_active: true },
        { id: 'USR-CUST', email: 'buyer@example.com', role: 'Customer', tenant_id: 'TNT-TEST-COMPLETED', is_active: true },
        { id: 'USR-SUPER', email: 'super@omnistore.internal', role: 'SuperAdmin', tenant_id: 'TNT-SYS-001', is_active: true }
      ],
      bank_slips: [
        { id: 'SLIP-001', order_id: 'ORD-COMP-001', tenant_id: 'TNT-TEST-COMPLETED', status: 'SUBMITTED', slip_url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg' },
        { id: 'SLIP-OTHER', order_id: 'ORD-OTHER-002', tenant_id: 'TNT-TEST-OTHER', status: 'SUBMITTED', slip_url: 'https://res.cloudinary.com/demo/image/upload/sample2.jpg' },
        { id: 'SLIP-NO-TENANT', order_id: 'ORD-NO-TENANT-003', tenant_id: '', status: 'VERIFIED', slip_url: 'https://res.cloudinary.com/demo/image/upload/sample3.jpg', receipt_deletion_status: 'PENDING' }
      ],
      return_requests: [
        {
          id: 'RET-001',
          order_id: 'ORD-COMP-001',
          orderId: 'ORD-COMP-001',
          customer_email: 'buyer@example.com',
          customerEmail: 'buyer@example.com',
          tenant_id: 'TNT-TEST-COMPLETED',
          tenantId: 'TNT-TEST-COMPLETED',
          status: 'requested',
          items: [{ productId: 'PROD-001', name: 'Item A', unitPrice: 5000, quantity: 1 }]
        }
      ]
    };

    process.env.CLOUDINARY_CLOUD_NAME = 'testcloud';
    process.env.CLOUDINARY_API_KEY = 'key123';
    process.env.CLOUDINARY_API_SECRET = 'secret123';

    const { sql: mockSql, pool: mockPool } = createMockNeonSql(seed);
    setNeonSql(mockSql);
    setUseNeon(true);
    setDbPool(mockPool);
    resetBankSlipMemoryStore();

    const tokenMerchantComp = await EdgeAuthService.generateToken({
      id: 'USR-MA-COMP',
      email: 'merchant@completed.lk',
      role: 'MerchantAdmin',
      tenantId: 'TNT-TEST-COMPLETED'
    });

    const tokenStaffComp = await EdgeAuthService.generateToken({
      id: 'USR-STAFF-COMP',
      email: 'staff@completed.lk',
      role: 'Staff',
      tenantId: 'TNT-TEST-COMPLETED'
    });

    const tokenMerchantPend = await EdgeAuthService.generateToken({
      id: 'USR-MA-PEND',
      email: 'merchant@pending.lk',
      role: 'MerchantAdmin',
      tenantId: 'TNT-TEST-PENDING'
    });

    const tokenStaffPend = await EdgeAuthService.generateToken({
      id: 'USR-STAFF-PEND',
      email: 'staff@pending.lk',
      role: 'Staff',
      tenantId: 'TNT-TEST-PENDING'
    });

    const tokenMerchantProg = await EdgeAuthService.generateToken({
      id: 'USR-MA-PROG',
      email: 'merchant@inprogress.lk',
      role: 'MerchantAdmin',
      tenantId: 'TNT-TEST-INPROGRESS'
    });

    const tokenMerchantFail = await EdgeAuthService.generateToken({
      id: 'USR-MA-FAIL',
      email: 'merchant@failed.lk',
      role: 'MerchantAdmin',
      tenantId: 'TNT-TEST-FAILED'
    });

    const tokenCustomer = await EdgeAuthService.generateToken({
      id: 'USR-CUST',
      email: 'buyer@example.com',
      role: 'Customer',
      tenantId: 'TNT-TEST-COMPLETED'
    });

    const tokenSuperAdmin = await EdgeAuthService.generateToken({
      id: 'USR-SUPER',
      email: 'super@omnistore.internal',
      role: 'SuperAdmin',
      tenantId: 'TNT-SYS-001'
    });

    const app = createApp();
    let passedCount = 0;

    function recordPass(label: string) {
      passedCount++;
      console.log(`  ✓ [TEST ${passedCount}] ${label}`);
    }

    // Valid 1x1 PNG & WebP data URIs
    const dummyPngData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    // Valid RIFF....WEBPVP8 magic header
    const dummyWebpBytes = Buffer.from([
      0x52, 0x49, 0x46, 0x46, 0x1a, 0x00, 0x00, 0x00,
      0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
      0x0e, 0x00, 0x00, 0x00, 0x30, 0x01, 0x00, 0x9d,
      0x01, 0x2a, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00
    ]);
    const dummyWebpData = `data:image/webp;base64,${dummyWebpBytes.toString('base64')}`;

    // =========================================================================
    // GROUP 1: Bank-Slip Tenant Resolution & Removal of Silent Fallbacks
    // =========================================================================
    console.log('\n[Group 1: Bank-Slip Tenant Resolution & Removal of Silent Fallbacks]');

    // 1.1: Missing tenant in verifyBankSlipUploadPreconditions returns 403 INVALID_TENANT_CREDENTIALS
    {
      const res = await verifyBankSlipUploadPreconditions({
        userId: 'USR-CUST',
        userEmail: 'buyer@example.com',
        userRole: 'Customer',
        tenantId: '',
        orderId: 'ORD-COMP-001',
        purpose: 'bank_slip'
      });
      assert.strictEqual(res.ok, false);
      assert.strictEqual(res.statusCode, 403);
      assert.strictEqual(res.code, 'INVALID_TENANT_CREDENTIALS');
      recordPass('verifyBankSlipUploadPreconditions rejects empty tenantId with 403 INVALID_TENANT_CREDENTIALS');
    }

    // 1.2: Missing orderId for purpose: 'bank_slip' returns 400 ORDER_REQUIRED_FOR_BANK_SLIP
    {
      const res = await verifyBankSlipUploadPreconditions({
        userId: 'USR-CUST',
        userEmail: 'buyer@example.com',
        userRole: 'Customer',
        tenantId: 'TNT-TEST-COMPLETED',
        orderId: '',
        purpose: 'bank_slip'
      });
      assert.strictEqual(res.ok, false);
      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(res.code, 'ORDER_REQUIRED_FOR_BANK_SLIP');
      recordPass('verifyBankSlipUploadPreconditions rejects missing orderId with 400 ORDER_REQUIRED_FOR_BANK_SLIP');
    }

    // 1.3: Non-existent order in verifyBankSlipUploadPreconditions returns 404 ORDER_NOT_FOUND
    {
      const res = await verifyBankSlipUploadPreconditions({
        userId: 'USR-CUST',
        userEmail: 'buyer@example.com',
        userRole: 'Customer',
        tenantId: 'TNT-TEST-COMPLETED',
        orderId: 'ORD-NONEXISTENT-999',
        purpose: 'bank_slip'
      });
      assert.strictEqual(res.ok, false);
      assert.strictEqual(res.statusCode, 404);
      assert.strictEqual(res.code, 'ORDER_NOT_FOUND');
      recordPass('verifyBankSlipUploadPreconditions rejects non-existent order with 404 ORDER_NOT_FOUND');
    }

    // 1.4: Order with missing/empty tenant_id is rejected without falling back to TNT-DEF-001
    {
      const res = await verifyBankSlipUploadPreconditions({
        userId: 'USR-CUST',
        userEmail: 'buyer@example.com',
        userRole: 'Customer',
        tenantId: 'TNT-TEST-COMPLETED',
        orderId: 'ORD-NO-TENANT-003',
        purpose: 'bank_slip'
      });
      assert.strictEqual(res.ok, false);
      assert.strictEqual(res.statusCode, 403);
      assert.strictEqual(res.code, 'CROSS_TENANT_FORBIDDEN');
      recordPass('verifyBankSlipUploadPreconditions rejects order with unresolved tenant_id (no silent TNT-DEF-001 fallback)');
    }

    // 1.5: createPendingUpload with missing caller tenant throws 403 INVALID_TENANT_CREDENTIALS
    try {
      await createPendingUpload({
        userId: 'USR-MA-COMP',
        orderId: '',
        cloudinaryPublicId: 'bank_deposit_slips/test',
        resourceType: 'image',
        tenantId: ''
      });
      assert.fail('createPendingUpload should reject empty caller tenant');
    } catch (err: any) {
      assert.strictEqual(err.statusCode || err.status, 403);
      assert.strictEqual(err.code, 'INVALID_TENANT_CREDENTIALS');
      recordPass('createPendingUpload rejects empty caller tenant with 403 INVALID_TENANT_CREDENTIALS');
    }

    // 1.6: saveReconciliationData on order without tenant_id fails with 403 CROSS_TENANT_FORBIDDEN (no fallback)
    try {
      await saveReconciliationData(
        { id: 'USR-MA-COMP', role: 'MerchantAdmin', tenantId: 'TNT-TEST-COMPLETED' },
        {
          orderId: 'ORD-NO-TENANT-003',
          isStatementMatched: true
        }
      );
      assert.fail('saveReconciliationData should reject order with empty tenant_id');
    } catch (err: any) {
      assert.strictEqual(err.statusCode || err.status, 403);
      assert.strictEqual(err.code, 'CROSS_TENANT_FORBIDDEN');
      recordPass('saveReconciliationData rejects order with empty tenant_id without silent fallback');
    }

    // 1.7: saveReconciliationData on non-existent order throws 404 ORDER_NOT_FOUND
    try {
      await saveReconciliationData(
        { id: 'USR-MA-COMP', role: 'MerchantAdmin', tenantId: 'TNT-TEST-COMPLETED' },
        {
          orderId: 'ORD-NONEXISTENT-999',
          isStatementMatched: true
        }
      );
      assert.fail('saveReconciliationData should reject non-existent order');
    } catch (err: any) {
      assert.strictEqual(err.statusCode || err.status, 404);
      assert.strictEqual(err.code, 'ORDER_NOT_FOUND');
      recordPass('saveReconciliationData rejects non-existent order with 404 ORDER_NOT_FOUND');
    }

    // 1.8: HTTP POST /api/upload (purpose: bank_slip) without orderId returns 400 ORDER_REQUIRED_FOR_BANK_SLIP
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenCustomer}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          purpose: 'bank_slip',
          folder: 'bank_deposit_slips',
          image: dummyPngData,
          fileName: 'slip.png'
        })
      });
      assert.strictEqual(res.status, 400);
      const body: any = await res.json();
      assert.strictEqual(body.error, 'ORDER_REQUIRED_FOR_BANK_SLIP');
      recordPass('HTTP POST /api/upload (bank_slip) returns 400 ORDER_REQUIRED_FOR_BANK_SLIP when orderId missing');
    }

    // 1.9: HTTP POST /api/commercial/bank-slip without orderId returns 400 MISSING_FIELDS
    {
      const res = await app.request('/api/commercial/bank-slip', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenCustomer}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          referenceNo: 'REF123456',
          amountLkr: 5000,
          slipUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg'
        })
      });
      assert.strictEqual(res.status, 400);
      const body: any = await res.json();
      assert.strictEqual(body.error, 'MISSING_FIELDS');
      recordPass('HTTP POST /api/commercial/bank-slip rejects missing orderId with 400 MISSING_FIELDS');
    }

    // =========================================================================
    // GROUP 2: Cross-Tenant Order & Slip Access Rejection
    // =========================================================================
    console.log('\n[Group 2: Cross-Tenant Order & Slip Access Rejection]');

    // 2.1: verifyBankSlipUploadPreconditions with mismatched tenant returns 403 CROSS_TENANT_FORBIDDEN
    {
      const res = await verifyBankSlipUploadPreconditions({
        userId: 'USR-MA-OTHER',
        userEmail: 'other@merchant.lk',
        userRole: 'MerchantAdmin',
        tenantId: 'TNT-TEST-OTHER',   // completed tenant
        orderId: 'ORD-COMP-001',      // belongs to TNT-TEST-COMPLETED
        purpose: 'bank_slip'
      });
      assert.strictEqual(res.ok, false);
      assert.strictEqual(res.statusCode, 403);
      assert.strictEqual(res.code, 'CROSS_TENANT_FORBIDDEN');
      recordPass('verifyBankSlipUploadPreconditions rejects cross-tenant order with 403 CROSS_TENANT_FORBIDDEN');
    }

    // 2.2: createPendingUpload with mismatched caller tenant throws 403 CROSS_TENANT_FORBIDDEN
    try {
      await createPendingUpload({
        userId: 'USR-MA-COMP',
        orderId: 'ORD-OTHER-002', // belongs to TNT-TEST-OTHER
        cloudinaryPublicId: 'bank_deposit_slips/test',
        resourceType: 'image',
        tenantId: 'TNT-TEST-COMPLETED' // caller tenant
      });
      assert.fail('createPendingUpload should reject cross-tenant order');
    } catch (err: any) {
      assert.strictEqual(err.statusCode || err.status, 403);
      assert.strictEqual(err.code, 'CROSS_TENANT_FORBIDDEN');
      recordPass('createPendingUpload rejects cross-tenant order with 403 CROSS_TENANT_FORBIDDEN');
    }

    // 2.3: registerOrUpdateBankSlip with mismatched order tenant throws 403 CROSS_TENANT_FORBIDDEN
    try {
      await registerOrUpdateBankSlip(
        { id: 'USR-MA-COMP', role: 'MerchantAdmin', tenantId: 'TNT-TEST-COMPLETED' },
        {
          orderId: 'ORD-OTHER-002',
          referenceNo: 'REF998877',
          amountLkr: 7500,
          slipUrl: 'https://res.cloudinary.com/demo/image/upload/slip.jpg',
          depositorName: 'John Doe',
          bankName: 'Commercial Bank'
        }
      );
      assert.fail('registerOrUpdateBankSlip should reject cross-tenant order');
    } catch (err: any) {
      assert.strictEqual(err.statusCode || err.status, 403);
      assert.strictEqual(err.code, 'CROSS_TENANT_FORBIDDEN');
      recordPass('registerOrUpdateBankSlip rejects cross-tenant order with 403 CROSS_TENANT_FORBIDDEN');
    }

    // 2.4: executeAtomicAdminBankVerification with mismatched caller tenant throws 403 CROSS_TENANT_FORBIDDEN
    try {
      await executeAtomicAdminBankVerification(
        { id: 'USR-MA-COMP', role: 'MerchantAdmin', tenantId: 'TNT-TEST-COMPLETED' },
        {
          orderId: 'ORD-OTHER-002',
          notes: 'Attempt cross-tenant verify'
        }
      );
      assert.fail('executeAtomicAdminBankVerification should reject cross-tenant order');
    } catch (err: any) {
      assert.strictEqual(err.statusCode || err.status, 403);
      assert.strictEqual(err.code, 'CROSS_TENANT_FORBIDDEN');
      recordPass('executeAtomicAdminBankVerification rejects cross-tenant order with 403 CROSS_TENANT_FORBIDDEN');
    }

    // 2.5: toggleRetentionHold with cross-tenant caller throws 403 CROSS_TENANT_FORBIDDEN
    try {
      await toggleRetentionHold(
        { id: 'USR-MA-COMP', role: 'MerchantAdmin', tenantId: 'TNT-TEST-COMPLETED' },
        { slipId: 'SLIP-OTHER', hold: true }
      );
      assert.fail('toggleRetentionHold should reject cross-tenant slip');
    } catch (err: any) {
      assert.strictEqual(err.statusCode || err.status, 403);
      assert.strictEqual(err.code, 'CROSS_TENANT_FORBIDDEN');
      recordPass('toggleRetentionHold rejects cross-tenant slip with 403 CROSS_TENANT_FORBIDDEN');
    }

    // 2.6: resolveAndFetchProtectedReceipt with cross-tenant caller returns 403 CROSS_TENANT_FORBIDDEN
    {
      const res = await resolveAndFetchProtectedReceipt({
        slipId: 'SLIP-OTHER',
        caller: { id: 'USR-MA-COMP', role: 'MerchantAdmin', tenantId: 'TNT-TEST-COMPLETED' }
      });
      assert.strictEqual(res.ok, false);
      assert.strictEqual(res.statusCode, 403);
      assert.strictEqual(res.code, 'CROSS_TENANT_FORBIDDEN');
      recordPass('resolveAndFetchProtectedReceipt rejects cross-tenant slip with 403 CROSS_TENANT_FORBIDDEN');
    }

    // 2.7: HTTP POST /api/commercial/admin/payment/verify rejects cross-tenant order
    {
      const res = await app.request('/api/commercial/admin/payment/verify', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantComp}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          orderId: 'ORD-OTHER-002',
          slipId: 'SLIP-OTHER'
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code, 'CROSS_TENANT_FORBIDDEN');
      recordPass('HTTP POST /api/commercial/admin/payment/verify rejects cross-tenant order with 403 CROSS_TENANT_FORBIDDEN');
    }

    // 2.8: Completed-store legitimate bank-slip validation succeeds
    {
      const res = await verifyBankSlipUploadPreconditions({
        userId: 'USR-CUST',
        userEmail: 'buyer@example.com',
        userRole: 'Customer',
        tenantId: 'TNT-TEST-COMPLETED',
        orderId: 'ORD-COMP-001',
        purpose: 'bank_slip'
      });
      assert.strictEqual(res.ok, true);
      assert.strictEqual(res.statusCode, 200);
      recordPass('Completed-store legitimate customer bank slip validation succeeds');
    }

    // =========================================================================
    // GROUP 3: Onboarding Media Uploads vs Ordinary Merchant Uploads
    // =========================================================================
    console.log('\n[Group 3: Onboarding Media Uploads vs Ordinary Merchant Uploads]');

    // 3.1: Pending-tenant MerchantAdmin CAN upload onboarding logo
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-PENDING/logo',
          image: dummyPngData,
          fileName: 'store_logo.png'
        })
      });
      assert.strictEqual(res.status, 200);
      const body: any = await res.json();
      assert.strictEqual(body.success, true);
      assert.ok(body.url);
      recordPass('Pending-tenant MerchantAdmin successfully uploads onboarding logo');
    }

    // 3.2: In-progress tenant MerchantAdmin CAN upload onboarding logo
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantProg}`,
          'x-tenant-id': 'TNT-TEST-INPROGRESS'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-INPROGRESS/logo',
          image: dummyPngData,
          fileName: 'store_logo.png'
        })
      });
      assert.strictEqual(res.status, 200);
      const body: any = await res.json();
      assert.strictEqual(body.success, true);
      recordPass('In-progress tenant MerchantAdmin successfully uploads onboarding logo');
    }

    // 3.3: Unauthenticated request for onboarding logo is rejected with 401
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-PENDING/logo',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 401);
      recordPass('Unauthenticated onboarding logo upload rejected with 401 UNAUTHORIZED');
    }

    // 3.4: Staff cannot upload onboarding logo (403 FORBIDDEN)
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenStaffPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-PENDING/logo',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 403);
      recordPass('Staff role cannot upload onboarding logo (403 FORBIDDEN)');
    }

    // 3.5: Customer cannot upload onboarding logo (403 FORBIDDEN)
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenCustomer}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-PENDING/logo',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 403);
      recordPass('Customer role cannot upload onboarding logo (403 FORBIDDEN)');
    }

    // 3.6: SuperAdmin cannot upload merchant onboarding logo (403 FORBIDDEN_SEPARATION_OF_DUTIES)
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-PENDING/logo',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin cannot perform merchant media upload (403 FORBIDDEN_SEPARATION_OF_DUTIES)');
    }

    // 3.7: Tenant in FAILED onboarding state cannot upload onboarding logo (403 STORE_SETUP_REQUIRED)
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantFail}`,
          'x-tenant-id': 'TNT-TEST-FAILED'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-FAILED/logo',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code, 'STORE_SETUP_REQUIRED');
      recordPass('Failed-onboarding tenant cannot upload onboarding logo (403 STORE_SETUP_REQUIRED)');
    }

    // 3.8: Path traversal `..` in folder is rejected (403 INVALID_ONBOARDING_FOLDER)
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-PENDING/../other',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code, 'INVALID_ONBOARDING_FOLDER');
      recordPass('Path traversal in upload folder rejected with 403 INVALID_ONBOARDING_FOLDER');
    }

    // 3.9: Wrong folder path (not onboarding/<tenant>/logo) is rejected (403 INVALID_ONBOARDING_FOLDER)
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'products/TNT-TEST-PENDING/images',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code, 'INVALID_ONBOARDING_FOLDER');
      recordPass('Wrong folder for onboarding logo rejected with 403 INVALID_ONBOARDING_FOLDER');
    }

    // 3.10: Disallowed file types (WebP & PDF) for onboarding logo are rejected
    {
      const resWebp = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-PENDING/logo',
          image: dummyWebpData
        })
      });
      assert.strictEqual(resWebp.status, 400);
      const bodyWebp: any = await resWebp.json();
      assert.strictEqual(bodyWebp.code || bodyWebp.error, 'WEBP_NOT_SUPPORTED');

      const dummyPdfData = `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n%test\n').toString('base64')}`;
      const resPdf = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-PENDING/logo',
          image: dummyPdfData
        })
      });
      assert.strictEqual(resPdf.status, 400);
      const bodyPdf: any = await resPdf.json();
      assert.strictEqual(bodyPdf.code || bodyPdf.error, 'UNSUPPORTED_ONBOARDING_MEDIA_TYPE');
      recordPass('Disallowed file types (WebP & PDF) for onboarding logo rejected (400)');
    }

    // 3.11: Oversized file (>2MB) for onboarding logo is rejected (413 OVERSIZED_FILE)
    {
      const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const oversizedPayload = Buffer.concat([pngMagic, Buffer.alloc(2.1 * 1024 * 1024, 0x41)]);
      const largeData = `data:image/png;base64,${oversizedPayload.toString('base64')}`;
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-PENDING/logo',
          image: largeData
        })
      });
      assert.strictEqual(res.status, 413);
      const body: any = await res.json();
      assert.strictEqual(body.code, 'OVERSIZED_FILE');
      recordPass('Oversized onboarding logo (>2MB) rejected with 413 OVERSIZED_FILE');
    }

    // 3.12: Ordinary merchant upload (purpose: 'media') BLOCKED on pending tenant (403 STORE_SETUP_REQUIRED)
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'media',
          folder: 'products/TNT-TEST-PENDING',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code, 'STORE_SETUP_REQUIRED');
      recordPass('Ordinary merchant asset upload on pending store BLOCKED with 403 STORE_SETUP_REQUIRED');
    }

    // 3.13: Completed store rejects purpose: 'onboarding_logo' (403 ONBOARDING_ALREADY_COMPLETED)
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantComp}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-COMPLETED/logo',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code, 'ONBOARDING_ALREADY_COMPLETED');
      recordPass('Completed store rejects onboarding_logo upload with 403 ONBOARDING_ALREADY_COMPLETED');
    }

    // 3.14: Completed store PERMITS ordinary merchant upload (purpose: 'media')
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantComp}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          purpose: 'media',
          folder: 'products/TNT-TEST-COMPLETED',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 200);
      const body: any = await res.json();
      assert.strictEqual(body.success, true);
      recordPass('Completed store successfully uploads ordinary merchant asset (purpose: media)');
    }

    // =========================================================================
    // GROUP 4: Role Authorization & SuperAdmin Separation of Duties
    // =========================================================================
    console.log('\n[Group 4: Role Authorization & SuperAdmin Separation of Duties]');

    // 4.1: Staff restricted from admin payment actions (403 FORBIDDEN)
    {
      const res = await app.request('/api/commercial/admin/payment/verify', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenStaffComp}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          orderId: 'ORD-COMP-001',
          slipId: 'SLIP-001'
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code, 'FORBIDDEN');
      recordPass('Staff role restricted from bank slip verification with 403 FORBIDDEN');
    }

    // 4.2: SuperAdmin BLOCKED from bank slip verification with 403 FORBIDDEN_SEPARATION_OF_DUTIES
    {
      const res = await app.request('/api/commercial/admin/payment/verify', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          orderId: 'ORD-COMP-001',
          slipId: 'SLIP-001'
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from payment verification with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.3: SuperAdmin BLOCKED from catalog product creation (POST /api/products)
    {
      const res = await app.request('/api/products', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          name: 'New Product',
          price: 1500
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from catalog product creation with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.4: SuperAdmin BLOCKED from coupon creation (POST /api/coupons)
    {
      const res = await app.request('/api/coupons', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          code: 'PROMO10',
          discountType: 'percentage',
          discountValue: 10
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from coupon creation with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.5: SuperAdmin BLOCKED from customer blacklist mutation (PATCH /api/customers/:id/blacklist)
    {
      const res = await app.request('/api/customers/CUST-001/blacklist', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          isBlacklisted: true
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from customer blacklist mutation with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.6: SuperAdmin BLOCKED from order status update (PATCH /api/orders/:id/status)
    {
      const res = await app.request('/api/orders/ORD-COMP-001/status', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          status: 'shipped'
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from order status update with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.7: SuperAdmin BLOCKED from returns update service (updateReturnRequestService)
    try {
      await updateReturnRequestService({
        id: 'RET-001',
        body: { status: 'approved' },
        callerUser: { role: 'SuperAdmin', email: 'super@omnistore.internal' },
        callerTenant: 'TNT-TEST-COMPLETED'
      });
      assert.fail('updateReturnRequestService should reject SuperAdmin');
    } catch (err: any) {
      assert.strictEqual(err.statusCode || err.status, 403);
      assert.strictEqual(err.code, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('updateReturnRequestService blocks SuperAdmin with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.8: SuperAdmin BLOCKED from inquiries management (PATCH /api/inquiries/:id)
    {
      const res = await app.request('/api/inquiries/INQ-001', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          status: 'replied'
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from inquiry updates with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.9: SuperAdmin BLOCKED from newsletter suppression (POST /api/newsletter/suppress)
    {
      const res = await app.request('/api/newsletter/suppress', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          email: 'spam@example.com'
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from newsletter operations with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.10: SuperAdmin BLOCKED from slider management (POST /api/slider/slides)
    {
      const res = await app.request('/api/slider/slides', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          slides: []
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from slider slides mutation with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.11: SuperAdmin BLOCKED from staff management (POST /api/staff)
    {
      const res = await app.request('/api/staff', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          name: 'New Staff',
          email: 'staff@example.com',
          role: 'Staff'
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from staff management with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.12: SuperAdmin BLOCKED from merchant theme settings (POST /api/config/theme)
    {
      const res = await app.request('/api/config/theme', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          layoutTemplate: 'emerald'
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from theme configuration with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.13: SuperAdmin BLOCKED from merchant store configuration (POST /api/config)
    {
      const res = await app.request('/api/config', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          title: { en: 'Updated Store' }
        })
      });
      assert.strictEqual(res.status, 403);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('SuperAdmin blocked from store config mutation with 403 FORBIDDEN_SEPARATION_OF_DUTIES');
    }

    // 4.14: SuperAdmin CAN perform technical platform operations (POST /api/config/system)
    {
      const res = await app.request('/api/config/system', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`
        },
        body: JSON.stringify({
          key: 'platform_banner',
          value: 'System Maintenance at 2 AM'
        })
      });
      assert.strictEqual(res.status, 200);
      const body: any = await res.json();
      assert.strictEqual(body.success, true);
      recordPass('SuperAdmin permitted to perform technical platform operations (POST /api/config/system)');
    }

    // 4.15: SuperAdmin CAN view secret diagnostics (GET /api/config/secrets/status)
    {
      const res = await app.request('/api/config/secrets/status', {
        method: 'GET',
        headers: {
          authorization: `Bearer ${tokenSuperAdmin}`
        }
      });
      assert.strictEqual(res.status, 200);
      const body: any = await res.json();
      assert.strictEqual(body.success, true);
      recordPass('SuperAdmin permitted to view secret status (GET /api/config/secrets/status)');
    }

    // 4.16: SuperAdmin CAN perform site suspension (POST /api/site/suspension)
    {
      const res = await app.request('/api/site/suspension', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`
        },
        body: JSON.stringify({
          disabled: false
        })
      });
      assert.strictEqual(res.status, 200);
      const body: any = await res.json();
      assert.strictEqual(body.success, true);
      recordPass('SuperAdmin permitted to perform site suspension (POST /api/site/suspension)');
    }

    // =========================================================================
    // GROUP 5: Consistency Across /api and /api/v1 Aliases
    // =========================================================================
    console.log('\n[Group 5: Consistency Across /api and /api/v1 Aliases]');

    // 5.1: /api vs /api/v1 for media upload
    {
      const resApi = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'media',
          folder: 'products/TNT-TEST-PENDING',
          image: dummyPngData
        })
      });

      const resV1 = await app.request('/api/v1/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'media',
          folder: 'products/TNT-TEST-PENDING',
          image: dummyPngData
        })
      });

      assert.strictEqual(resApi.status, 403);
      assert.strictEqual(resV1.status, 403);
      const bodyApi: any = await resApi.json();
      const bodyV1: any = await resV1.json();
      assert.strictEqual(bodyApi.code, bodyV1.code);
      recordPass('Consistent 403 STORE_SETUP_REQUIRED across /api/upload and /api/v1/upload');
    }

    // 5.2: /api vs /api/v1 for bank slip verification with SuperAdmin
    {
      const resApi = await app.request('/api/commercial/admin/payment/verify', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          orderId: 'ORD-COMP-001',
          slipId: 'SLIP-001'
        })
      });

      const resV1 = await app.request('/api/v1/commercial/admin/payment/verify', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenSuperAdmin}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          orderId: 'ORD-COMP-001',
          slipId: 'SLIP-001'
        })
      });

      assert.strictEqual(resApi.status, 403);
      assert.strictEqual(resV1.status, 403);
      const bodyApi: any = await resApi.json();
      const bodyV1: any = await resV1.json();
      assert.strictEqual(bodyApi.code, bodyV1.code);
      recordPass('Consistent 403 FORBIDDEN_SEPARATION_OF_DUTIES across /api and /api/v1 payment verification');
    }

    // =========================================================================
    // GROUP 6: Database Outage Fail-Closed Behavior
    // =========================================================================
    console.log('\n[Group 6: Database Outage Fail-Closed Behavior]');

    const { sql: outageSql, pool: outagePool } = createMockNeonSql(seed, { failTenantSelect: true });
    setNeonSql(outageSql);
    setDbPool(outagePool);

    // 6.1: Service layer verifyBankSlipUploadPreconditions fails closed with 503
    {
      const res = await verifyBankSlipUploadPreconditions({
        userId: 'USR-CUST',
        userEmail: 'buyer@example.com',
        userRole: 'Customer',
        tenantId: 'TNT-TEST-COMPLETED',
        orderId: 'ORD-COMP-001',
        purpose: 'bank_slip'
      });
      assert.strictEqual(res.ok, false);
      assert.strictEqual(res.statusCode, 503);
      assert.strictEqual(res.code, 'ONBOARDING_STATUS_UNAVAILABLE');
      recordPass('verifyBankSlipUploadPreconditions fails closed with 503 ONBOARDING_STATUS_UNAVAILABLE on DB outage');
    }

    // 6.2: HTTP layer /api/products fails closed with 503 during DB outage
    {
      const res = await app.request('/api/products', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantComp}`,
          'x-tenant-id': 'TNT-TEST-COMPLETED'
        },
        body: JSON.stringify({
          name: 'Test Product',
          price: 2000
        })
      });
      assert.strictEqual(res.status, 503);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'ONBOARDING_STATUS_UNAVAILABLE');
      recordPass('HTTP POST /api/products fails closed with 503 ONBOARDING_STATUS_UNAVAILABLE on DB outage');
    }

    // 6.3: HTTP layer /api/upload fails closed with 503 during DB outage
    {
      const res = await app.request('/api/upload', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${tokenMerchantPend}`,
          'x-tenant-id': 'TNT-TEST-PENDING'
        },
        body: JSON.stringify({
          purpose: 'onboarding_logo',
          folder: 'onboarding/TNT-TEST-PENDING/logo',
          image: dummyPngData
        })
      });
      assert.strictEqual(res.status, 503);
      const body: any = await res.json();
      assert.strictEqual(body.code || body.error, 'ONBOARDING_STATUS_UNAVAILABLE');
      recordPass('HTTP POST /api/upload fails closed with 503 ONBOARDING_STATUS_UNAVAILABLE on DB outage');
    }

    console.log(`\n=======================================================`);
    console.log(`STEP 06E-A CORRECTION SUITE PASSED: ${passedCount}/${passedCount} TESTS`);
    console.log(`=======================================================\n`);
  } finally {
    globalThis.fetch = prevFetch;
    setNeonSql(prevSql);
    setDbPool(prevPool);
    setUseNeon(prevUseNeon);
    setCachedDb(prevCached);
    if (prevCloudName === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
    else process.env.CLOUDINARY_CLOUD_NAME = prevCloudName;
    if (prevCloudKey === undefined) delete process.env.CLOUDINARY_API_KEY;
    else process.env.CLOUDINARY_API_KEY = prevCloudKey;
    if (prevCloudSecret === undefined) delete process.env.CLOUDINARY_API_SECRET;
    else process.env.CLOUDINARY_API_SECRET = prevCloudSecret;
    if (prevAllowMockCloud === undefined) delete process.env.ALLOW_MOCK_CLOUDINARY;
    else process.env.ALLOW_MOCK_CLOUDINARY = prevAllowMockCloud;
  }
}

runStep06eACorrectionSuite().catch((err) => {
  console.error('\n❌ STEP 06E-A CORRECTION SUITE FAILED:', err);
  process.exit(1);
});
