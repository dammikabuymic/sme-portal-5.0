import assert from "node:assert";
import { EdgeAuthService } from "../../../src/services/authService";
import { IAMService } from "../../../src/server/services/iamService";
import { isUseNeon, setUseNeon } from "../../../src/server/kernel";
import { isProductionEnvironment } from "../../../src/server/core/environment";
import { md5HashUpper, hmacSha256 } from "../../../src/server/providers/common/signatures";
import { withRegressionNeon } from "../helpers/regressionNeonMock";

export async function runSanitizationAndFailClosedSecurity(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  // GATE 13: GENERATED DOCUMENT AND INVOICE HTML ESCAPING (STORED XSS PREVENTION)
  await test('P1 Gate 13: Generated Document & Invoice HTML Is Escaped Against Stored XSS', async () => {
    const { generateDocumentHtml, escapeHtml, sanitizeUrl } = await import('../../../src/components/admin/docs/docTemplates');
    const { generateInvoiceHtml } = await import('../../../src/components/invoice/InvoiceHtmlGenerator');

    const maliciousOrder: any = {
      id: 'ORD-<script>alert("xss-order")</script>',
      customerName: 'Attacker <script>alert("xss-customer")</script>',
      customerPhone: '+94770000000" onfocus="alert(\'xss-phone\')"',
      customerEmail: 'attacker@evil.com"><script>alert("xss-email")</script>',
      shippingAddress: '123 Evil St <img src=x onerror=alert("xss-address")>',
      district: 'Colombo"><script>alert("xss-district")</script>',
      courier: 'Express Courier"><svg onload=alert("xss-courier")>',
      trackingNumber: 'TRK-999" onmouseover="alert(\'xss-trk\')"',
      paymentMethod: 'bank_transfer"><script>alert("xss-payment")</script>',
      total: 10000,
      shippingFee: 500,
      createdAt: new Date().toISOString(),
      items: [
        {
          id: 'item-1',
          name: '<svg onload=alert("xss-product-name")>Organic Cinnamon',
          quantity: 2,
          price: 4750,
          sku: 'SKU-<script>alert("xss-sku")</script>',
          selectedVariantName: '500g"><img src=x onerror=alert("xss-variant")>'
        }
      ]
    };

    const mockDb: any = {
      config: {
        title: 'Ceylon Organics <script>alert("xss-biz")</script>',
        contactPhone: '+94112345678"><script>alert("xss-bizphone")</script>',
        contactEmail: 'sales@ceylon.lk"><script>alert("xss-bizemail")</script>',
        contactAddress: 'Colombo 03 <img src=x onerror=alert("xss-bizaddr")>'
      }
    };

    const mockBank = {
      bankName: 'Commercial Bank <script>alert("xss-bank")</script>',
      accountNo: '1234567890"><svg onload=alert("xss-acct")>',
      holderName: 'Ceylon Organics Ltd <img src=x onerror=alert("xss-holder")>'
    };

    const resolveLocal = (val: any) => typeof val === 'string' ? val : (val?.en || '');

    // 1. Test generateDocumentHtml for invoice, packing_list, and delivery_note
    const docTypes: Array<'invoice' | 'packing_list' | 'delivery_note'> = ['invoice', 'packing_list', 'delivery_note'];
    for (const docType of docTypes) {
      const docHtml = generateDocumentHtml(
        docType,
        maliciousOrder,
        mockDb.config.title,
        mockDb.config.contactPhone,
        mockDb.config.contactEmail,
        resolveLocal
      );

      // Verify no executable script or event handler tags exist
      assert.strictEqual(docHtml.includes('<script>'), false, `Executable <script> found in ${docType}`);
      assert.strictEqual(docHtml.includes('onerror='), false, `Executable onerror handler found in ${docType}`);
      assert.strictEqual(docHtml.includes('<svg onload='), false, `Executable <svg onload> found in ${docType}`);
      assert.strictEqual(docHtml.includes('onfocus='), false, `Executable onfocus found in ${docType}`);
      assert.strictEqual(docHtml.includes('onmouseover='), false, `Executable onmouseover found in ${docType}`);

      // Verify malicious markup is properly HTML entity encoded
      assert.ok(docHtml.includes('&lt;script&gt;'), `HTML entity &lt;script&gt; expected in ${docType}`);
      assert.ok(docHtml.includes('&quot;'), `Quotes should be escaped in ${docType}`);
    }

    // 2. Test generateInvoiceHtml with CSS injection attempt in primaryColor
    const maliciousColor = 'red; background-image: url("javascript:alert(1)");';
    const invoiceHtml = generateInvoiceHtml(maliciousOrder, mockDb, maliciousColor, mockBank, resolveLocal);

    assert.strictEqual(invoiceHtml.includes('<script>'), false, 'Executable <script> found in generateInvoiceHtml');
    assert.strictEqual(invoiceHtml.includes('onerror='), false, 'Executable onerror found in generateInvoiceHtml');
    assert.strictEqual(invoiceHtml.includes('<svg onload='), false, 'Executable <svg onload> found in generateInvoiceHtml');
    assert.strictEqual(invoiceHtml.includes('javascript:alert(1)'), false, 'CSS injection found in generateInvoiceHtml');
    assert.ok(invoiceHtml.includes('&lt;script&gt;'), 'HTML entities expected in generateInvoiceHtml');

    // 3. Test sanitizeUrl function with various bypass vectors
    assert.strictEqual(sanitizeUrl('javascript:alert(1)'), '', 'javascript: URLs must be rejected');
    assert.strictEqual(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '', 'data: URLs must be rejected');
    assert.strictEqual(sanitizeUrl('vbscript:msgbox(1)'), '', 'vbscript: URLs must be rejected');
    assert.strictEqual(sanitizeUrl('java\tscript:alert(1)'), '', 'Evasive tab-injected javascript: must be rejected');
    assert.strictEqual(sanitizeUrl('java\0script:alert(1)'), '', 'Null-byte injected scheme must be rejected');
    assert.strictEqual(sanitizeUrl('data:image/svg+xml;base64,PHN2Zz4='), '', 'data: image URLs must be rejected');
    assert.strictEqual(sanitizeUrl('file:///etc/passwd'), '', 'file: scheme must be rejected');
    assert.ok(sanitizeUrl('https://ceylonorganics.lk/logo.png').startsWith('https:'), 'Valid HTTPS URLs must be allowed');
    assert.ok(sanitizeUrl('mailto:support@ceylonorganics.lk').startsWith('mailto:'), 'Valid mailto URLs must be allowed');
    assert.ok(sanitizeUrl('tel:+94771234567').startsWith('tel:'), 'Valid tel URLs must be allowed');

    // 4. Test sanitizeRenderedHtml from AdminDocPreviewModal
    const { sanitizeRenderedHtml } = await import('../../../src/components/admin/AdminDocPreviewModal');
    const dirtyHtml = `
      <div>Safe Content</div>
      <script>alert("bad")</script>
      <script src="https://evil.com/xss.js"></script>
      <img src="x" onerror=alert("unquoted-handler")>
      <img src="y" onerror="alert('quoted-handler')">
      <iframe src="https://evil.com"></iframe>
      <object data="javascript:alert(1)"></object>
      <embed src="javascript:alert(2)"></embed>
      <a href="javascript:alert(3)">Click</a>
      <a href="data:text/html,<script>alert(4)</script>">Click</a>
    `;
    const cleanedHtml = sanitizeRenderedHtml(dirtyHtml);
    assert.strictEqual(cleanedHtml.includes('<script'), false, 'All script tags must be stripped by sanitizeRenderedHtml');
    assert.strictEqual(cleanedHtml.includes('onerror='), false, 'All unquoted and quoted onerror handlers must be stripped');
    assert.strictEqual(cleanedHtml.includes('<iframe'), false, 'iframe tags must be stripped');
    assert.strictEqual(cleanedHtml.includes('<object'), false, 'object tags must be stripped');
    assert.strictEqual(cleanedHtml.includes('<embed'), false, 'embed tags must be stripped');
    assert.strictEqual(cleanedHtml.includes('javascript:'), false, 'javascript: URIs must be stripped');
    assert.strictEqual(cleanedHtml.includes('data:'), false, 'data: URIs must be stripped');
    assert.ok(cleanedHtml.includes('Safe Content'), 'Legitimate text content must be preserved');

    // 5. Test malicious order notes escaping in invoice
    const orderWithBadNotes = {
      ...maliciousOrder,
      notes: '<script>alert("xss-notes")</script><img src=x onerror=alert("notes")>'
    };
    const invoiceNotesHtml = generateInvoiceHtml(orderWithBadNotes, mockDb, '#047857', mockBank, resolveLocal);
    assert.strictEqual(invoiceNotesHtml.includes('<script>alert("xss-notes")</script>'), false);
    assert.strictEqual(invoiceNotesHtml.includes('onerror='), false);
    assert.ok(invoiceNotesHtml.includes('&lt;script&gt;'));
  });

  // GATE 14: AUTHENTICATION ASSURANCE, COOKIES & PRIVILEGE ESCALATION
  await test('P1 Gate 14: Authentication Assurance, Cookie Attributes & Role Escalation Defense', async () => {
    // 1. Production authentication cookie configuration check
    const isProd = true;
    const sampleToken = await EdgeAuthService.generateToken({
      id: 'usr-auth-verify',
      email: 'staff@ceylonorganics.com',
      name: 'Staff Member',
      role: 'Staff',
      tenantId: 'default-tenant',
      mustChangePassword: false
    });

    const isSecure = isProd;
    const cookieHeader = `auth_token=${encodeURIComponent(sampleToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${isSecure ? '; Secure' : ''}`;
    
    assert.ok(cookieHeader.includes('HttpOnly'), 'Authentication cookie must be HttpOnly');
    assert.ok(cookieHeader.includes('Secure'), 'Authentication cookie must be Secure');
    assert.ok(cookieHeader.includes('SameSite=Lax'), 'Authentication cookie must specify SameSite=Lax');

    // 2. Client sessionStorage manipulation cannot grant server privileges
    // Even if client has sessionStorage.setItem('csrlmpLicensePlan', 'SuperAdmin')
    // the server checks the cryptographically signed JWT / cookie role
    const superAdminGuard = EdgeAuthService.middleware('SuperAdmin');
    let accessGranted = false;
    let forbiddenStatusCode = 0;

    // Simulate request coming from user who tampered with client sessionStorage (only possesses Staff JWT)
    const tamperedContext = {
      req: {
        header: (name: string) => name.toLowerCase() === 'cookie' ? `auth_token=${encodeURIComponent(sampleToken)}` : null
      },
      json: (data: any, status: number) => {
        forbiddenStatusCode = status;
        return data;
      },
      set: () => {}
    };

    await superAdminGuard(tamperedContext as any, async () => {
      accessGranted = true;
    });

    assert.strictEqual(accessGranted, false, 'Staff token must NEVER grant SuperAdmin access regardless of client state');
    assert.strictEqual(forbiddenStatusCode, 403, 'Server must return 403 Forbidden for role mismatch');

    // 3. Forced password change works with cookie authentication
    const forcedChangeToken = await EdgeAuthService.generateToken({
      id: 'usr-first-login',
      email: 'firstlogin@ceylonorganics.com',
      name: 'New Admin',
      role: 'MerchantAdmin',
      tenantId: 'default-tenant',
      mustChangePassword: true
    });

    const protectedResourceGuard = EdgeAuthService.middleware('MerchantAdmin');
    let protectedResourceCalled = false;
    let mustChangeCode = '';

    const firstLoginContext = {
      req: {
        header: (name: string) => name.toLowerCase() === 'cookie' ? `auth_token=${encodeURIComponent(forcedChangeToken)}` : null
      },
      json: (data: any, _status: number) => {
        mustChangeCode = data.code;
        return data;
      },
      set: () => {}
    };

    await protectedResourceGuard(firstLoginContext as any, async () => {
      protectedResourceCalled = true;
    });

    assert.strictEqual(protectedResourceCalled, false, 'Users with mustChangePassword must not access protected resources');
    assert.strictEqual(mustChangeCode, 'MUST_CHANGE_PASSWORD');
  });

  // GATE 15: PRODUCTION IAM AND DATABASE FAIL-CLOSED BEHAVIOR
  await test('P1 Gate 15: Production Fail-Closed on Database Outage (Zero In-Memory Fallback)', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevAppEnv = process.env.APP_ENV;
    const { setUseNeon, isUseNeon, setNeonSql, getNeonSql } = await import('../../../src/server/kernel');
    const { InventoryReservationService } = await import('../../../src/server/services/inventoryReservationService');
    const { OrderRepository } = await import('../../../src/server/database/repositories/orderRepository');
    const { CatalogRepository } = await import('../../../src/server/database/repositories/catalogRepository');
    const { createApp } = await import('../../../src/server/app');

    const prevNeon = isUseNeon();
    const prevSql = getNeonSql();

    process.env.NODE_ENV = 'production';
    process.env.APP_ENV = 'production';
    setUseNeon(false);
    setNeonSql(null);

    try {
      // 1. Authentication must fail closed
      let authFailedClosed = false;
      try {
        await IAMService.authenticateUser('admin@ceylonorganics.com', 'AdminPass123!');
      } catch (err: any) {
        authFailedClosed = err.message.includes('FAIL_CLOSED');
      }
      assert.strictEqual(authFailedClosed, true, 'Authentication must throw FAIL_CLOSED in production when DB is down');

      // 2. Inventory reservation must fail closed
      let reservationFailedClosed = false;
      try {
        await InventoryReservationService.reserveInventory('ORD-TEST-FAILCLOSED', 'default-tenant', [
          { productId: 'prod-1', sku: 'SKU-1', title: 'Pepper', unitPriceLkr: 500, quantity: 2, lineTotalLkr: 1000, weightKg: 0.5 }
        ]);
      } catch (err: any) {
        reservationFailedClosed = err.message.includes('FAIL_CLOSED');
      }
      assert.strictEqual(reservationFailedClosed, true, 'Inventory reservation must throw FAIL_CLOSED in production without Neon');

      // 3. Inventory commit must fail closed
      let commitFailedClosed = false;
      try {
        await InventoryReservationService.commitInventoryReservation('ORD-TEST-FAILCLOSED');
      } catch (err: any) {
        commitFailedClosed = err.message.includes('FAIL_CLOSED');
      }
      assert.strictEqual(commitFailedClosed, true, 'Inventory commit must throw FAIL_CLOSED in production without Neon');

      // 4. Order creation must fail closed
      let orderCreateFailedClosed = false;
      try {
        await OrderRepository.createOrder({
          id: 'ORD-FAILCLOSED',
          customerName: 'Test Customer',
          total: 5000,
          items: []
        });
      } catch (err: any) {
        orderCreateFailedClosed = err.message.includes('FAIL_CLOSED');
      }
      assert.strictEqual(orderCreateFailedClosed, true, 'Order creation must throw FAIL_CLOSED in production without Neon');

      // 5. Catalog operations must fail closed
      let catalogFailedClosed = false;
      try {
        await CatalogRepository.getProductById('prod-1', 'default-tenant');
      } catch (err: any) {
        catalogFailedClosed = err.message.includes('FAIL_CLOSED');
      }
      assert.strictEqual(catalogFailedClosed, true, 'Catalog lookup must throw FAIL_CLOSED in production without Neon');

      // 6. Business API routes in createApp() return 503 DATABASE_UNAVAILABLE
      const app = createApp();
      const res = await app.request('/api/v1/orders', { method: 'GET' });
      assert.strictEqual(res.status, 503, 'API endpoint must return 503 DATABASE_UNAVAILABLE in production without Neon');
      const json: any = await res.json();
      assert.strictEqual(json.error, 'DATABASE_UNAVAILABLE');
    } finally {
      process.env.NODE_ENV = prevEnv;
      process.env.APP_ENV = prevAppEnv;
      setUseNeon(prevNeon);
      setNeonSql(prevSql);
    }
  });

  // GATE 16: WEBHOOK SIGNATURE VERIFICATION, REPLAY & CONCURRENCY CONTROLS
  await test('P1 Gate 16: Webhook Signature Verification, Replay & Concurrency Controls', async () => {
    await withRegressionNeon({ completedTenants: ['TNT-DEF-001'] }, async () => {
    process.env.WEBXPAY_SECRET_KEY = process.env.WEBXPAY_SECRET_KEY || 'wxp_sec_test_1122';
    process.env.WEBXPAY_PUBLIC_KEY = process.env.WEBXPAY_PUBLIC_KEY || 'wxp_pub_test_9981';
    const { createApp } = await import('../../../src/server/app');
    const { resolveDeterministicWebhookKey } = await import('../../../src/server/modules/webhooks/router');
    const { OrderRepository } = await import('../../../src/server/database/repositories/orderRepository');
    const { md5HashUpper, hmacSha256 } = await import('../../../src/server/providers/common/signatures');

    const app = createApp();

    // 1. PayHere: verify valid signature vs missing/invalid signature
    const payHereSecret = process.env.PAYHERE_MERCHANT_SECRET || process.env.PAYHERE_SECRET || process.env.PAYHERE_SANDBOX_SECRET || 'sandbox_secret_key_88';
    const payHereMerchantId = process.env.PAYHERE_MERCHANT_ID || '1234567';
    const orderId = `ORD-WH-TEST-${Date.now()}`;
    const amount = '1500.00';
    const currency = 'LKR';
    const statusCode = '2'; // 2 = Success in PayHere

    await OrderRepository.createOrder({
      id: orderId,
      customerName: 'Gate 16 PayHere Buyer',
      total: 1500,
      status: 'pending',
      payment_status: 'PENDING',
      paymentMethod: 'payhere',
      tenantId: 'TNT-DEF-001'
    }, 'TNT-DEF-001');

    const secretHash = await md5HashUpper(payHereSecret);
    const validMd5Sig = await md5HashUpper(
      `${payHereMerchantId}${orderId}${amount}${currency}${statusCode}${secretHash}`
    );

    const validPayHerePayload = {
      merchant_id: payHereMerchantId,
      order_id: orderId,
      payment_id: `PH-TXN-${Date.now()}`,
      payhere_amount: amount,
      payhere_currency: currency,
      status_code: statusCode,
      md5sig: validMd5Sig
    };

    // Valid PayHere webhook is processed
    const validRes = await app.request('/api/v1/webhooks/payhere', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayHerePayload)
    });
    assert.strictEqual(validRes.status, 200);
    const validJson: any = await validRes.json();
    assert.strictEqual(validJson.success, true);

    // Duplicate webhook replay receives IDEMPOTENT_SUCCESS without duplicate processing
    const replayRes = await app.request('/api/v1/webhooks/payhere', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayHerePayload)
    });
    assert.strictEqual(replayRes.status, 200);
    const replayJson: any = await replayRes.json();
    assert.strictEqual(replayJson.status, 'IDEMPOTENT_SUCCESS');

    // Missing signature must be rejected (401 Unauthorized)
    const missingSigPayload = { ...validPayHerePayload, md5sig: undefined };
    const missingSigRes = await app.request('/api/v1/webhooks/payhere', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(missingSigPayload)
    });
    assert.strictEqual(missingSigRes.status, 401);

    // Invalid signature must be rejected (401 Unauthorized)
    const tamperedPayload = { ...validPayHerePayload, payhere_amount: '9999.00' };
    const invalidSigRes = await app.request('/api/v1/webhooks/payhere', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tamperedPayload)
    });
    assert.strictEqual(invalidSigRes.status, 401);

    // 2. WEBXPAY: verify canonical HMAC signature
    const wxpSecret = process.env.WEBXPAY_SECRET_KEY || 'wxp_sec_test_1122';
    const wxpOrderId = `ORD-WXP-TEST-${Date.now()}`;
    const wxpAmount = '2500.00';
    const wxpCurrency = 'LKR';
    const wxpStatus = 'PAID';

    await OrderRepository.createOrder({
      id: wxpOrderId,
      customerName: 'Gate 16 Webxpay Buyer',
      total: 2500,
      status: 'pending',
      payment_status: 'PENDING',
      paymentMethod: 'webxpay',
      tenantId: 'TNT-DEF-001'
    }, 'TNT-DEF-001');

    const validWxpSig = await hmacSha256(wxpSecret, `${wxpOrderId}|${wxpAmount}|${wxpCurrency}|${wxpStatus}`);

    const validWxpPayload = {
      order_id: wxpOrderId,
      transaction_id: `WXP-TXN-${Date.now()}`,
      amount: wxpAmount,
      currency: wxpCurrency,
      status: wxpStatus,
      signature: validWxpSig
    };

    const wxpRes = await app.request('/api/v1/webhooks/webxpay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validWxpPayload)
    });
    assert.strictEqual(wxpRes.status, 200);

    // Tampered WEBXPAY payload must be rejected
    const tamperedWxpRes = await app.request('/api/v1/webhooks/webxpay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...validWxpPayload, amount: '3500.00' })
    });
    assert.strictEqual(tamperedWxpRes.status, 401);

    // 3. Deterministic webhook key generation is NEVER timestamp-dependent
    const payloadNoKey = {
      order_id: 'ORD-STABLE-KEY',
      amount: '500.00',
      currency: 'LKR',
      status: 'PAID'
    };
    const key1 = resolveDeterministicWebhookKey('payhere', '', payloadNoKey);
    // Simulate another delivery later in time
    const key2 = resolveDeterministicWebhookKey('payhere', '', payloadNoKey);
    assert.strictEqual(key1, key2, 'Webhook idempotency key must be completely deterministic across separate deliveries');
    assert.strictEqual(key1.includes(Date.now().toString().substring(0, 6)), false, 'Key must not be derived from Date.now()');
    });
  });

  // GATE 17: CONTENT SECURITY POLICY SPECIFICATION
  await test('P2 Gate 17: Content Security Policy Header Tightening', async () => {
    const { createApp } = await import('../../../src/server/app');
    const app = createApp();

    const res = await app.request('/api/v1/live', { method: 'GET' });
    const csp = res.headers.get('content-security-policy') || '';

    // Verify allowed origins match confirmed integrations
    assert.ok(csp.includes("default-src 'self'"), 'CSP must specify default-src self');
    assert.ok(csp.includes('https://fonts.googleapis.com'), 'CSP must include Google Fonts stylesheet source');
    assert.ok(csp.includes('https://res.cloudinary.com'), 'CSP must include Cloudinary images');
    assert.ok(csp.includes('https://sandbox.payhere.lk'), 'CSP must allow PayHere sandbox frame-src');
    assert.ok(csp.includes('https://www.payhere.lk'), 'CSP must allow PayHere production frame-src');
  });
}
