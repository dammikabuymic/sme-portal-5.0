process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';
process.env.SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD || 'test-superadmin-pass-2026';
process.env.MERCHANT_ADMIN_PASSWORD = process.env.MERCHANT_ADMIN_PASSWORD || 'test-admin-pass-2026';
process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'test-admin-pass-2026';
process.env.STAFF_PASSWORD = process.env.STAFF_PASSWORD || 'test-staff-pass-2026';
process.env.CUSTOMER_PASSWORD = process.env.CUSTOMER_PASSWORD || 'test-customer-pass-2026';
process.env.PAYHERE_MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID || '1234567';
process.env.PAYHERE_SECRET = process.env.PAYHERE_SECRET || 'sandbox_secret_key_88';
process.env.KOKO_MERCHANT_ID = process.env.KOKO_MERCHANT_ID || 'koko_mid_test_77';
process.env.KOKO_SECRET_KEY = process.env.KOKO_SECRET_KEY || 'koko_sec_test_88';
process.env.WEBXPAY_PUBLIC_KEY = process.env.WEBXPAY_PUBLIC_KEY || 'wxp_pub_test_9981';
process.env.WEBXPAY_SECRET_KEY = process.env.WEBXPAY_SECRET_KEY || 'wxp_sec_test_1122';
process.env.GENIE_API_KEY = process.env.GENIE_API_KEY || 'genie_test_key_334';
process.env.COURIER_API_KEY = process.env.COURIER_API_KEY || 'courier_test_key_554';

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import { ConfigurationRepository } from '../../src/server/database/repositories/configurationRepository';
import { OrderRepository } from '../../src/server/database/repositories/orderRepository';
import { withDatabaseTransaction } from '../../src/server/database/transaction';
import { updateTenantRecord, getDefaultTenant, resolveStrictCallerTenant } from '../../src/server/middleware/tenantGuard';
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
import { withRegressionNeon } from './helpers/regressionNeonMock';

let passedCount = 0;

function recordPass(label: string) {
  passedCount++;
  console.log(`  PASS: ${label}`);
}

async function runStep06hCorrectionSuite() {
  console.log('\n=======================================================');
  console.log('STEP 06H — FINAL TENANT ISOLATION, SUPERADMIN SOD & ONBOARDING GUARD SUITE');
  console.log('=======================================================\n');

  const superToken = await EdgeAuthService.generateToken({
    id: 'USR-SA-06H',
    email: 'super@platform.lk',
    role: 'SuperAdmin',
    tenantId: 'TNT-SYS-001'
  });

  // ===========================================================================
  // GROUP 1: SuperAdmin Separation-of-Duties (SoD) Across All Endpoints & Aliases
  // ===========================================================================
  console.log('[Group 1: SuperAdmin Separation-of-Duties Enforcement & Legitimate Caller Preservation]');

  await withRegressionNeon(
    {
      completedTenants: ['TNT-06H-COMP', 'TNT-DEF-001'],
      pendingTenants: ['TNT-06H-PEND'],
      products: [
        {
          id: 'PROD-06H-1',
          tenant_id: 'TNT-06H-COMP',
          name: { en: 'Organic Tea' },
          price: 1500,
          stock: 20,
          weight: 0.25,
          is_featured: true,
          is_sample_seed: false,
          is_customized: true
        }
      ],
      payments: [
        {
          id: 'PAY-06H-1',
          payment_id: 'PAY-06H-1',
          order_id: 'ORD-06H-TXN-1',
          tenant_id: 'TNT-06H-COMP',
          provider: 'payhere',
          amount: 1500,
          currency: 'LKR',
          normalized_status: 'PAID',
          signature_verified: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ],
      orders: [
        {
          id: 'ORD-06H-TXN-1',
          user_id: 'USR-CUST-06H',
          customer_email: 'buyer@alpha.lk',
          customer_name: 'Buyer Alpha',
          items: [],
          total: 1500,
          status: 'processing',
          payment_status: 'PAID',
          fulfillment_status: 'pending_acceptance',
          tenant_id: 'TNT-06H-COMP',
          created_at: new Date().toISOString()
        }
      ]
    },
    async () => {
      const compTenant = getDefaultTenant('TNT-06H-COMP', 'custom');
      await updateTenantRecord(compTenant);

      const app = createApp();

      const merchCompToken = await EdgeAuthService.generateToken({
        id: 'USR-MA-06H',
        email: 'merchant@alpha.lk',
        role: 'MerchantAdmin',
        tenantId: 'TNT-06H-COMP'
      });
      const staffCompToken = await EdgeAuthService.generateToken({
        id: 'USR-STF-06H',
        email: 'staff@alpha.lk',
        role: 'Staff',
        tenantId: 'TNT-06H-COMP'
      });
      const custCompToken = await EdgeAuthService.generateToken({
        id: 'USR-CUST-06H',
        email: 'buyer@alpha.lk',
        role: 'Customer',
        tenantId: 'TNT-06H-COMP'
      });

      const superAdminBlockedCases: Array<{
        label: string;
        method: string;
        path: string;
        headers?: Record<string, string>;
        body?: any;
      }> = [
        // Previously bypassed via middleware ordering (tested with AND without x-tenant-id, plus cookie auth)
        { label: 'POST /api/orders (no x-tenant-id)', method: 'POST', path: '/api/orders', body: { total: 1000 } },
        { label: 'POST /api/v1/orders (with x-tenant-id)', method: 'POST', path: '/api/v1/orders', headers: { 'x-tenant-id': 'TNT-06H-COMP' }, body: { total: 1000 } },
        { label: 'POST /api/customers (no x-tenant-id)', method: 'POST', path: '/api/customers', body: { name: 'A', email: 'a@b.lk' } },
        { label: 'POST /api/v1/customers (with x-tenant-id)', method: 'POST', path: '/api/v1/customers', headers: { 'x-tenant-id': 'TNT-06H-COMP' }, body: { name: 'A', email: 'a@b.lk' } },
        { label: 'POST /api/features/booking', method: 'POST', path: '/api/features/booking', headers: { 'x-tenant-id': 'TNT-06H-COMP' }, body: {} },
        { label: 'POST /api/v1/features/booking', method: 'POST', path: '/api/v1/features/booking', body: {} },
        { label: 'POST /api/features/quotes', method: 'POST', path: '/api/features/quotes', headers: { 'x-tenant-id': 'TNT-06H-COMP' }, body: {} },
        { label: 'POST /api/v1/features/quotes', method: 'POST', path: '/api/v1/features/quotes', body: {} },
        { label: 'POST /api/features/bnpl', method: 'POST', path: '/api/features/bnpl', headers: { 'x-tenant-id': 'TNT-06H-COMP' }, body: {} },
        { label: 'POST /api/v1/features/bnpl', method: 'POST', path: '/api/v1/features/bnpl', body: {} },
        // Newly hardened endpoints
        { label: 'GET /api/transactions', method: 'GET', path: '/api/transactions', headers: { 'x-tenant-id': 'TNT-06H-COMP' } },
        { label: 'GET /api/v1/transactions', method: 'GET', path: '/api/v1/transactions', headers: { 'x-tenant-id': 'TNT-06H-COMP' } },
        { label: 'GET /api/transactions/:id', method: 'GET', path: '/api/transactions/PAY-06H-1', headers: { 'x-tenant-id': 'TNT-06H-COMP' } },
        { label: 'GET /api/v1/transactions/:id', method: 'GET', path: '/api/v1/transactions/PAY-06H-1', headers: { 'x-tenant-id': 'TNT-06H-COMP' } },
        {
          label: 'POST /api/checkout/process',
          method: 'POST',
          path: '/api/checkout/process',
          body: { tenantId: 'TNT-06H-COMP', items: [{ productId: 'PROD-06H-1', quantity: 1 }], providerId: 'cod', destinationDistrict: 'Colombo' }
        },
        {
          label: 'POST /api/v1/checkout/process',
          method: 'POST',
          path: '/api/v1/checkout/process',
          body: { tenantId: 'TNT-06H-PEND', items: [{ productId: 'PROD-06H-1', quantity: 1 }], providerId: 'cod', destinationDistrict: 'Colombo' }
        },
        {
          label: 'POST /api/payments/create',
          method: 'POST',
          path: '/api/payments/create',
          body: { tenantId: 'TNT-06H-COMP', providerId: 'payhere', orderId: 'ORD-06H-TXN-1', amount: 1500 }
        },
        {
          label: 'POST /api/v1/payments/create',
          method: 'POST',
          path: '/api/v1/payments/create',
          body: { tenantId: 'TNT-06H-PEND', providerId: 'payhere', orderId: 'ORD-06H-TXN-1', amount: 1500 }
        },
        {
          label: 'POST /api/shipments/rate',
          method: 'POST',
          path: '/api/shipments/rate',
          body: { tenantId: 'TNT-06H-COMP', providerId: 'koombiyo', destinationDistrict: 'Colombo', weightKg: 1 }
        },
        {
          label: 'POST /api/v1/shipments/rate',
          method: 'POST',
          path: '/api/v1/shipments/rate',
          body: { tenantId: 'TNT-06H-PEND', providerId: 'koombiyo', destinationDistrict: 'Colombo', weightKg: 1 }
        },
        {
          label: 'POST /api/shipments/create',
          method: 'POST',
          path: '/api/shipments/create',
          body: { tenantId: 'TNT-06H-COMP', providerId: 'koombiyo', orderId: 'ORD-06H-TXN-1', destinationDistrict: 'Colombo' }
        },
        {
          label: 'POST /api/v1/shipments/create',
          method: 'POST',
          path: '/api/v1/shipments/create',
          body: { tenantId: 'TNT-06H-PEND', providerId: 'slpost', orderId: 'ORD-06H-TXN-1', destinationDistrict: 'Colombo' }
        },
        {
          label: 'POST /api/inquiries',
          method: 'POST',
          path: '/api/inquiries',
          body: { tenantId: 'TNT-06H-COMP', name: 'SA Test', email: 'sa@test.lk', message: 'Hello' }
        },
        {
          label: 'POST /api/v1/inquiries',
          method: 'POST',
          path: '/api/v1/inquiries',
          body: { tenantId: 'TNT-06H-PEND', name: 'SA Test', email: 'sa@test.lk', message: 'Hello' }
        },
        {
          label: 'GET /api/customer/orders',
          method: 'GET',
          path: '/api/customer/orders',
          headers: { 'x-tenant-id': 'TNT-06H-COMP' }
        },
        {
          label: 'GET /api/v1/customer/orders',
          method: 'GET',
          path: '/api/v1/customer/orders',
          headers: { 'x-tenant-id': 'TNT-06H-COMP' }
        }
      ];

      for (const tc of superAdminBlockedCases) {
        const res = await app.request(tc.path, {
          method: tc.method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${superToken}`,
            ...(tc.headers || {})
          },
          ...(tc.body !== undefined ? { body: JSON.stringify(tc.body) } : {})
        });
        assert.strictEqual(res.status, 403, `${tc.label} must return 403 for SuperAdmin (got ${res.status})`);
        const payload: any = await res.json();
        assert.strictEqual(payload.code || payload.error, 'FORBIDDEN_SEPARATION_OF_DUTIES', `${tc.label} must return FORBIDDEN_SEPARATION_OF_DUTIES`);
      }
      recordPass(`All ${superAdminBlockedCases.length} SuperAdmin SoD endpoint & alias checks returned 403 FORBIDDEN_SEPARATION_OF_DUTIES`);

      // Also verify cookie-authenticated SuperAdmin is blocked on POST /orders even without x-tenant-id
      const cookieSuperRes = await app.request('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `auth_token=${encodeURIComponent(superToken)}`
        },
        body: JSON.stringify({ total: 1000 })
      });
      assert.strictEqual(cookieSuperRes.status, 403);
      assert.strictEqual(((await cookieSuperRes.json()) as any).code, 'FORBIDDEN_SEPARATION_OF_DUTIES');
      recordPass('Cookie-authenticated SuperAdmin blocked on POST /api/orders without x-tenant-id');

      // Preserve legitimate callers on completed store
      // Customer/guest checkout, payments, shipments/rate, shipments/create, inquiries, orders, customers, features
      const custOrderRes = await app.request('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custCompToken}` },
        body: JSON.stringify({ customerName: 'Legit Buyer', customerEmail: 'buyer@alpha.lk', total: 1500, items: [{ productId: 'PROD-06H-1', quantity: 1 }] })
      });
      assert.strictEqual(custOrderRes.status, 201, `Customer POST /orders must succeed (got ${custOrderRes.status})`);

      const guestRateRes = await app.request('/api/shipments/rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': 'TNT-06H-COMP' },
        body: JSON.stringify({ providerId: 'slpost', destinationDistrict: 'Colombo', weightKg: 1 })
      });
      assert.strictEqual(guestRateRes.status, 200, `Guest POST /shipments/rate on completed store must succeed (got ${guestRateRes.status})`);

      const custCheckoutRes = await app.request('/api/v1/checkout/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custCompToken}` },
        body: JSON.stringify({
          items: [{ productId: 'PROD-06H-1', quantity: 1 }],
          providerId: 'cod',
          destinationDistrict: 'Colombo',
          customerName: 'Buyer Alpha',
          customerEmail: 'buyer@alpha.lk'
        })
      });
      assert.strictEqual(custCheckoutRes.status, 200, `Customer POST /checkout/process on completed store must succeed (got ${custCheckoutRes.status})`);

      const custPayRes = await app.request('/api/v1/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custCompToken}` },
        body: JSON.stringify({ providerId: 'payhere', orderId: 'ORD-06H-TXN-1', amount: 1500 })
      });
      assert.strictEqual(custPayRes.status, 200, `Customer POST /payments/create on completed store must succeed (got ${custPayRes.status})`);

      const custShipCreateRes = await app.request('/api/v1/shipments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${merchCompToken}` },
        body: JSON.stringify({ providerId: 'slpost', orderId: 'ORD-06H-TXN-1', destinationDistrict: 'Colombo' })
      });
      assert.strictEqual(custShipCreateRes.status, 200, `MerchantAdmin POST /shipments/create on completed store must succeed (got ${custShipCreateRes.status})`);

      const custInquiryRes = await app.request('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custCompToken}` },
        body: JSON.stringify({ name: 'Buyer Alpha', email: 'buyer@alpha.lk', message: 'When does my order ship?' })
      });
      assert.strictEqual(custInquiryRes.status, 201, `Customer POST /inquiries on completed store must succeed (got ${custInquiryRes.status})`);

      const featRes = await app.request('/api/v1/features/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': 'TNT-06H-COMP' },
        body: JSON.stringify({})
      });
      assert.strictEqual(featRes.status, 200, `Storefront POST /features/booking on completed enterprise store must succeed (got ${featRes.status})`);

      const staffTxnList = await app.request('/api/v1/transactions', {
        headers: { Authorization: `Bearer ${staffCompToken}` }
      });
      assert.strictEqual(staffTxnList.status, 200, `Staff GET /transactions on completed store must succeed (got ${staffTxnList.status})`);

      const merchTxnDetail = await app.request('/api/transactions/PAY-06H-1', {
        headers: { Authorization: `Bearer ${merchCompToken}` }
      });
      assert.strictEqual(merchTxnDetail.status, 200, `MerchantAdmin GET /transactions/:id on completed store must succeed (got ${merchTxnDetail.status})`);

      recordPass('Legitimate Customer, Guest, Staff, and MerchantAdmin operations preserved on completed stores');
    }
  );

  // ===========================================================================
  // GROUP 2: Configuration Tenant Isolation & Direct-Service Guard
  // ===========================================================================
  console.log('\n[Group 2: Configuration Tenant Isolation & ConfigurationRepository.updateConfig Guard]');

  await withRegressionNeon(
    {
      completedTenants: ['TNT-VND-ALPHA', 'TNT-VND-BETA', 'TNT-DEF-001'],
      pendingTenants: ['TNT-VND-PEND'],
      products: [
        {
          id: 'PROD-ALPHA-01',
          tenant_id: 'TNT-VND-ALPHA',
          name: { en: 'Alpha Tea' },
          price: 1200,
          stock: 10,
          is_sample_seed: false,
          is_customized: true
        },
        {
          id: 'PROD-BETA-01',
          tenant_id: 'TNT-VND-BETA',
          name: { en: 'Beta Coffee' },
          price: 2200,
          stock: 10,
          is_sample_seed: false,
          is_customized: true
        }
      ]
    },
    async (harness) => {
      await updateTenantRecord(getDefaultTenant('TNT-VND-ALPHA', 'custom'));
      await updateTenantRecord(getDefaultTenant('TNT-VND-BETA', 'custom'));

      const app = createApp();
      const alphaToken = await EdgeAuthService.generateToken({
        id: 'USR-MA-ALPHA',
        email: 'admin@alpha.lk',
        role: 'MerchantAdmin',
        tenantId: 'TNT-VND-ALPHA'
      });
      const betaToken = await EdgeAuthService.generateToken({
        id: 'USR-MA-BETA',
        email: 'admin@beta.lk',
        role: 'MerchantAdmin',
        tenantId: 'TNT-VND-BETA'
      });

      // Alpha saves store config, page sections, and promotional badge (referencing Alpha product)
      const alphaCfgRes = await app.request('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
        body: JSON.stringify({ title: { en: 'Alpha Organic Store' }, phone: '+94 11 111 1111' })
      });
      assert.strictEqual(alphaCfgRes.status, 200);
      assert.strictEqual(((await alphaCfgRes.json()) as any).config.title.en, 'Alpha Organic Store');

      const alphaSecRes = await app.request('/api/config/sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
        body: JSON.stringify({ page: 'home', key: 'heroSlider', enabled: false })
      });
      assert.strictEqual(alphaSecRes.status, 200);
      assert.strictEqual(((await alphaSecRes.json()) as any).pageSections.home.heroSlider, false);

      const alphaBadgeRes = await app.request('/api/config/promotional-badge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
        body: JSON.stringify({
          enabled: true,
          productId: 'PROD-ALPHA-01',
          label: { en: 'Alpha Pick' },
          badgeType: 'spotlight'
        })
      });
      assert.strictEqual(alphaBadgeRes.status, 200);
      assert.strictEqual(((await alphaBadgeRes.json()) as any).promotionalBadge.productId, 'PROD-ALPHA-01');

      // Verify store_config was NOT written to default-tenant / TNT-DEF-001
      const defRow = harness.db.store_config.find((r) => r.store_key === 'default' || r.tenant_id === 'TNT-DEF-001');
      assert.strictEqual(defRow, undefined, 'Vendor Alpha config writes must NOT touch default / TNT-DEF-001 row');
      const alphaRow = harness.db.store_config.find((r) => r.store_key === 'TNT-VND-ALPHA');
      assert.ok(alphaRow, 'Vendor Alpha store_config row must exist under TNT-VND-ALPHA');

      // Alpha CANNOT set promotional badge to Beta's product
      const alphaBadProdRes = await app.request('/api/v1/config/promotional-badge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
        body: JSON.stringify({ enabled: true, productId: 'PROD-BETA-01' })
      });
      assert.strictEqual(alphaBadProdRes.status, 400);
      assert.strictEqual(((await alphaBadProdRes.json()) as any).error, 'INVALID_PRODUCT_ID');

      // Alpha CANNOT overwrite Beta via header or body tenant spoofing across /api and /api/v1
      for (const pathPrefix of ['/api', '/api/v1']) {
        const spoofHeaderRes = await app.request(`${pathPrefix}/config`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}`, 'x-tenant-id': 'TNT-VND-BETA' },
          body: JSON.stringify({ title: { en: 'Hijacked' } })
        });
        assert.strictEqual(spoofHeaderRes.status, 403);

        const spoofBodyRes = await app.request(`${pathPrefix}/config/sections`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
          body: JSON.stringify({ tenantId: 'TNT-VND-BETA', page: 'home', key: 'heroSlider', enabled: true })
        });
        assert.strictEqual(spoofBodyRes.status, 403);

        const spoofBadgeRes = await app.request(`${pathPrefix}/config/promotional-badge`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
          body: JSON.stringify({ tenantId: 'TNT-VND-BETA', enabled: true, productId: 'PROD-ALPHA-01' })
        });
        assert.strictEqual(spoofBadgeRes.status, 403);
      }

      // Beta CANNOT read Alpha's configuration or promotional badge
      const betaGetCfg = await app.request('/api/config', {
        headers: { Authorization: `Bearer ${betaToken}` }
      });
      assert.strictEqual(betaGetCfg.status, 200);
      const betaCfgJson: any = await betaGetCfg.json();
      assert.notStrictEqual(betaCfgJson.config?.title?.en, 'Alpha Organic Store', 'Beta must not see Alpha title');
      assert.notStrictEqual(betaCfgJson.config?.promotionalBadge?.productId, 'PROD-ALPHA-01', 'Beta must not see Alpha badge');

      const betaGetBadge = await app.request('/api/config/promotional-badge', {
        headers: { Authorization: `Bearer ${betaToken}` }
      });
      assert.strictEqual(betaGetBadge.status, 200);
      assert.notStrictEqual(((await betaGetBadge.json()) as any).promotionalBadge?.productId, 'PROD-ALPHA-01');

      // Beta saves its own independent config without clobbering Alpha
      const betaSaveRes = await app.request('/api/v1/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${betaToken}` },
        body: JSON.stringify({ title: { en: 'Beta Coffee House' } })
      });
      assert.strictEqual(betaSaveRes.status, 200);
      assert.strictEqual((await ConfigurationRepository.getConfig('TNT-VND-ALPHA')).title.en, 'Alpha Organic Store');
      assert.strictEqual((await ConfigurationRepository.getConfig('TNT-VND-BETA')).title.en, 'Beta Coffee House');
      recordPass('Multi-tenant configuration isolation preserved across POST/GET /config, /config/sections, and /config/promotional-badge');

      // Direct-service guard on ConfigurationRepository.updateConfig()
      await assert.rejects(
        () => ConfigurationRepository.updateConfig({ phone: '000' }, 'TNT-VND-PEND'),
        (err: any) => err.code === 'STORE_SETUP_REQUIRED' && err.status === 403
      );
      await assert.rejects(
        () => ConfigurationRepository.updateConfig({ phone: '000' }, ''),
        (err: any) => err.code === 'STORE_SETUP_REQUIRED' && err.status === 403
      );
      await assert.rejects(
        () => ConfigurationRepository.updateConfig({ phone: '000' }, 'TNT-NONEXISTENT-999'),
        (err: any) => err.code === 'STORE_SETUP_REQUIRED' && err.status === 403
      );
      const okDirectCfg = await ConfigurationRepository.updateConfig({ phone: '+94 11 222 3333' }, 'TNT-VND-ALPHA');
      assert.strictEqual(okDirectCfg.phone, '+94 11 222 3333');
      recordPass('ConfigurationRepository.updateConfig direct-service guard rejects pending/unresolved stores (403) and preserves completed stores');

      // SuperAdmin technical operations preserved
      const sysCfgRes = await app.request('/api/v1/config/system', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
        body: JSON.stringify({ key: 'maintenance_notice', value: 'off' })
      });
      assert.strictEqual(sysCfgRes.status, 200);
      const suspRes = await app.request('/api/v1/site/suspension', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
        body: JSON.stringify({ disabled: false })
      });
      assert.strictEqual(suspRes.status, 200);
      const secStatusRes = await app.request('/api/config/secrets/status', {
        headers: { Authorization: `Bearer ${superToken}` }
      });
      assert.strictEqual(secStatusRes.status, 200);
      recordPass('SuperAdmin system config, secrets diagnostics, and site suspension operations preserved');
    }
  );

  // ===========================================================================
  // GROUP 3: Missing Onboarding Protection & DB-Unavailable Fail-Closed Checks
  // ===========================================================================
  console.log('\n[Group 3: POST /shipments/rate, GET /customer/orders & OrderRepository.createOrder Guards]');

  await withRegressionNeon(
    {
      completedTenants: ['TNT-06H-COMP', 'TNT-DEF-001'],
      pendingTenants: ['TNT-06H-PEND'],
      tenants: [
        {
          id: 'TNT-06H-FAIL',
          system_uid: 'TNT-06H-FAIL',
          name: 'Failed Setup Tenant',
          plan_type: 'pro',
          trial_ends_at: new Date(Date.now() + 86400000).toISOString(),
          allowed_couriers: ['koombiyo', 'slpost'],
          allowed_payment_methods: ['cod'],
          features: { onlineIpga: false },
          onboarding_status: 'FAILED'
        }
      ],
      orders: [
        {
          id: 'ORD-CUST-COMP-1',
          user_id: 'USR-CUST-COMP',
          customer_email: 'cust@comp.lk',
          customer_name: 'Comp Buyer',
          items: [],
          total: 2500,
          status: 'pending',
          payment_status: 'pending',
          fulfillment_status: 'pending_acceptance',
          tenant_id: 'TNT-06H-COMP',
          created_at: new Date().toISOString()
        },
        {
          id: 'ORD-CUST-PEND-1',
          user_id: 'USR-CUST-PEND',
          customer_email: 'cust@pend.lk',
          customer_name: 'Pend Buyer',
          items: [],
          total: 2500,
          status: 'pending',
          payment_status: 'pending',
          fulfillment_status: 'pending_acceptance',
          tenant_id: 'TNT-06H-PEND',
          created_at: new Date().toISOString()
        }
      ]
    },
    async () => {
      const app = createApp();
      const custPendToken = await EdgeAuthService.generateToken({
        id: 'USR-CUST-PEND',
        email: 'cust@pend.lk',
        role: 'Customer',
        tenantId: 'TNT-06H-PEND'
      });
      const custCompToken = await EdgeAuthService.generateToken({
        id: 'USR-CUST-COMP',
        email: 'cust@comp.lk',
        role: 'Customer',
        tenantId: 'TNT-06H-COMP'
      });
      const custUnresolvedTenantToken = await EdgeAuthService.generateToken({
        id: 'USR-CUST-NOTNT',
        email: 'notnt@comp.lk',
        role: 'Customer',
        tenantId: 'TNT-NONEXISTENT-999'
      });

      // Verify resolveStrictCallerTenant strictly rejects authenticated user without tenantId
      assert.throws(
        () => resolveStrictCallerTenant({ user: { id: 'USR-CUST-NOTNT', email: 'notnt@comp.lk', role: 'Customer' } }),
        (err: any) => err.code === 'INVALID_TENANT_CREDENTIALS' && (err.statusCode === 403 || err.status === 403)
      );

      // POST /shipments/rate rejects incomplete tenants across /api and /api/v1
      for (const pathPrefix of ['/api', '/api/v1']) {
        const ratePendRes = await app.request(`${pathPrefix}/shipments/rate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-tenant-id': 'TNT-06H-PEND' },
          body: JSON.stringify({ providerId: 'koombiyo', destinationDistrict: 'Colombo', weightKg: 1 })
        });
        assert.strictEqual(ratePendRes.status, 403);
        assert.strictEqual(((await ratePendRes.json()) as any).code, 'STORE_SETUP_REQUIRED');

        const rateFailRes = await app.request(`${pathPrefix}/shipments/rate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tenantId: 'TNT-06H-FAIL', providerId: 'koombiyo', destinationDistrict: 'Colombo', weightKg: 1 })
        });
        assert.strictEqual(rateFailRes.status, 403);
        assert.strictEqual(((await rateFailRes.json()) as any).code, 'STORE_SETUP_REQUIRED');
      }
      recordPass('POST /api(/v1)/shipments/rate rejects PENDING_SETUP & FAILED tenants with 403 STORE_SETUP_REQUIRED');

      // GET /customer/orders rejects incomplete stores, unresolved tenant, and cross-tenant spoofing
      for (const pathPrefix of ['/api', '/api/v1']) {
        const custPendOrders = await app.request(`${pathPrefix}/customer/orders`, {
          headers: { Authorization: `Bearer ${custPendToken}` }
        });
        assert.strictEqual(custPendOrders.status, 403);
        assert.strictEqual(((await custPendOrders.json()) as any).code, 'STORE_SETUP_REQUIRED');

        const custNoTntOrders = await app.request(`${pathPrefix}/customer/orders`, {
          headers: { Authorization: `Bearer ${custUnresolvedTenantToken}` }
        });
        assert.strictEqual(custNoTntOrders.status, 403);
        assert.strictEqual(((await custNoTntOrders.json()) as any).code, 'STORE_SETUP_REQUIRED');

        const custCrossOrders = await app.request(`${pathPrefix}/customer/orders`, {
          headers: { Authorization: `Bearer ${custCompToken}`, 'x-tenant-id': 'TNT-DEF-001' }
        });
        assert.strictEqual(custCrossOrders.status, 403);
        assert.strictEqual(((await custCrossOrders.json()) as any).code, 'CROSS_TENANT_FORBIDDEN');

        const custCompOrders = await app.request(`${pathPrefix}/customer/orders`, {
          headers: { Authorization: `Bearer ${custCompToken}` }
        });
        assert.strictEqual(custCompOrders.status, 200);
        const ordersJson: any = await custCompOrders.json();
        assert.strictEqual(ordersJson.success, true);
        assert.strictEqual(ordersJson.orders.length, 1);
        assert.strictEqual(ordersJson.orders[0].id, 'ORD-CUST-COMP-1');
      }
      recordPass('GET /api(/v1)/customer/orders enforces onboarding, token tenant, cross-tenant rejection & completed store access');

      // OrderRepository.createOrder() direct-service guard (non-tx and tx)
      await assert.rejects(
        () => OrderRepository.createOrder({ id: 'ORD-BAD-PEND', total: 100 }, 'TNT-06H-PEND'),
        (err: any) => err.code === 'STORE_SETUP_REQUIRED' && err.status === 403
      );
      await assert.rejects(
        () => OrderRepository.createOrder({ id: 'ORD-BAD-FAIL', total: 100 }, 'TNT-06H-FAIL'),
        (err: any) => err.code === 'STORE_SETUP_REQUIRED' && err.status === 403
      );
      await assert.rejects(
        () => OrderRepository.createOrder({ id: 'ORD-BAD-EMPTY', total: 100 }, ''),
        (err: any) => err.code === 'STORE_SETUP_REQUIRED' && err.status === 403
      );
      const createdNonTx = await OrderRepository.createOrder(
        { id: 'ORD-GOOD-COMP', customerName: 'Direct Ok', total: 1200 },
        'TNT-06H-COMP'
      );
      assert.strictEqual(createdNonTx.id, 'ORD-GOOD-COMP');

      await withDatabaseTransaction(async (tx) => {
        await assert.rejects(
          () => OrderRepository.createOrder({ id: 'ORD-TX-PEND', total: 100 }, 'TNT-06H-PEND', { tx }),
          (err: any) => err.code === 'STORE_SETUP_REQUIRED' && err.status === 403
        );
        const createdInTx = await OrderRepository.createOrder(
          { id: 'ORD-GOOD-TX', customerName: 'Tx Buyer', total: 2200 },
          'TNT-06H-COMP',
          { tx }
        );
        assert.strictEqual(createdInTx.id, 'ORD-GOOD-TX');
      });
      recordPass('OrderRepository.createOrder direct-service guard enforces onboarding in both regular and transactional contexts');
    }
  );

  // Database unavailable fail-closed checks (503 ONBOARDING_STATUS_UNAVAILABLE)
  {
    const prevSql = getNeonSql();
    const prevPool = getDbPool();
    const prevUseNeon = isUseNeon();
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAppEnv = process.env.APP_ENV;
    try {
      process.env.NODE_ENV = 'production';
      process.env.APP_ENV = 'production';
      setUseNeon(false);
      setNeonSql(null);
      setDbPool(null);

      const app = createApp();
      const custCompToken = await EdgeAuthService.generateToken({
        id: 'USR-CUST-DBDOWN',
        email: 'cust@comp.lk',
        role: 'Customer',
        tenantId: 'TNT-06H-COMP'
      });

      const rateDownProd = await app.request('/api/v1/shipments/rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': 'TNT-06H-COMP' },
        body: JSON.stringify({ providerId: 'koombiyo', destinationDistrict: 'Colombo', weightKg: 1 })
      });
      assert.strictEqual(rateDownProd.status, 503);
      assert.strictEqual(((await rateDownProd.json()) as any).error, 'DATABASE_UNAVAILABLE');

      const custDownProd = await app.request('/api/v1/customer/orders', {
        headers: { Authorization: `Bearer ${custCompToken}` }
      });
      assert.strictEqual(custDownProd.status, 503);
      assert.strictEqual(((await custDownProd.json()) as any).error, 'DATABASE_UNAVAILABLE');

      // Verify handler-level resolveTenantOnboardingState fails closed with 503 ONBOARDING_STATUS_UNAVAILABLE
      process.env.NODE_ENV = 'test';
      process.env.APP_ENV = 'test';
      const rateDownHandler = await app.request('/api/v1/shipments/rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': 'TNT-06H-COMP' },
        body: JSON.stringify({ providerId: 'koombiyo', destinationDistrict: 'Colombo', weightKg: 1 })
      });
      assert.strictEqual(rateDownHandler.status, 503);
      assert.strictEqual(((await rateDownHandler.json()) as any).code, 'ONBOARDING_STATUS_UNAVAILABLE');

      const custDownHandler = await app.request('/api/v1/customer/orders', {
        headers: { Authorization: `Bearer ${custCompToken}` }
      });
      assert.strictEqual(custDownHandler.status, 503);
      assert.strictEqual(((await custDownHandler.json()) as any).code, 'ONBOARDING_STATUS_UNAVAILABLE');
      process.env.NODE_ENV = 'production';
      process.env.APP_ENV = 'production';

      await assert.rejects(
        () => OrderRepository.createOrder({ id: 'ORD-DOWN', total: 500 }, 'TNT-06H-COMP'),
        (err: any) => err.status === 503 && err.code === 'ONBOARDING_STATUS_UNAVAILABLE' && /FAIL_CLOSED/.test(err.message)
      );
      await assert.rejects(
        () => ConfigurationRepository.updateConfig({ phone: '123' }, 'TNT-06H-COMP'),
        (err: any) => err.status === 503 && err.code === 'ONBOARDING_STATUS_UNAVAILABLE' && /FAIL_CLOSED/.test(err.message)
      );
      recordPass('POST /shipments/rate, GET /customer/orders, OrderRepository.createOrder, and ConfigurationRepository.updateConfig fail closed (503) when DB unavailable');
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.APP_ENV = prevAppEnv;
      setNeonSql(prevSql);
      setDbPool(prevPool);
      setUseNeon(prevUseNeon);
    }
  }

  // ===========================================================================
  // GROUP 4: Single Authoritative /cache/clear Route & Authorization Policy
  // ===========================================================================
  console.log('\n[Group 4: Authoritative POST /cache/clear Route & Duplicate Removal Verification]');

  {
    const themeRouterSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/server/modules/theme/router.ts'), 'utf8');
    assert.strictEqual(themeRouterSrc.includes("'/cache/clear'"), false, 'themeRouter must NOT register duplicate /cache/clear route');
    const dbRouterSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/server/modules/database/router.ts'), 'utf8');
    assert.strictEqual(dbRouterSrc.includes("router.post('/cache/clear'"), true, 'databaseRouter must register single authoritative POST /cache/clear route');
    recordPass('Duplicate shadowed POST /cache/clear removed from themeRouter; databaseRouter is sole owner');
  }

  await withRegressionNeon(
    { completedTenants: ['TNT-06H-COMP', 'TNT-DEF-001'] },
    async () => {
      const prevCached = getCachedDb();
      try {
        const app = createApp();
        const merchToken = await EdgeAuthService.generateToken({
          id: 'USR-MA-CACHE',
          email: 'merchant@alpha.lk',
          role: 'MerchantAdmin',
          tenantId: 'TNT-06H-COMP'
        });
        const staffToken = await EdgeAuthService.generateToken({
          id: 'USR-STF-CACHE',
          email: 'staff@alpha.lk',
          role: 'Staff',
          tenantId: 'TNT-06H-COMP'
        });
        const custToken = await EdgeAuthService.generateToken({
          id: 'USR-CUST-CACHE',
          email: 'buyer@alpha.lk',
          role: 'Customer',
          tenantId: 'TNT-06H-COMP'
        });

        for (const pathPrefix of ['/api', '/api/v1']) {
          const anonRes = await app.request(`${pathPrefix}/cache/clear`, { method: 'POST' });
          assert.strictEqual(anonRes.status, 401, `${pathPrefix}/cache/clear unauthenticated must return 401`);

          const custRes = await app.request(`${pathPrefix}/cache/clear`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${custToken}` }
          });
          assert.strictEqual(custRes.status, 403, `${pathPrefix}/cache/clear Customer must return 403`);

          const staffRes = await app.request(`${pathPrefix}/cache/clear`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${staffToken}` }
          });
          assert.strictEqual(staffRes.status, 403, `${pathPrefix}/cache/clear Staff must return 403`);

          const merchRes = await app.request(`${pathPrefix}/cache/clear`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${merchToken}` }
          });
          assert.strictEqual(merchRes.status, 403, `${pathPrefix}/cache/clear MerchantAdmin must return 403`);

          const superRes = await app.request(`${pathPrefix}/cache/clear`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${superToken}` }
          });
          assert.strictEqual(superRes.status, 200, `${pathPrefix}/cache/clear SuperAdmin must return 200`);
          const superBody: any = await superRes.json();
          assert.strictEqual(superBody.success, true);
          assert.ok(superBody.clearedAt, 'Authoritative databaseRouter /cache/clear returns clearedAt');
        }
        recordPass('POST /api(/v1)/cache/clear strictly permits SuperAdmin only (200) and blocks MerchantAdmin/Staff/Customer (403) & anon (401)');
      } finally {
        setCachedDb(prevCached);
        setMemoryCachedDb(prevCached);
      }
    }
  );

  console.log(`\n=======================================================`);
  console.log(`STEP 06H CORRECTION SUITE PASSED: ${passedCount}/${passedCount} TEST GROUPS`);
  console.log(`=======================================================\n`);
}

runStep06hCorrectionSuite().catch((err) => {
  console.error('\n❌ STEP 06H CORRECTION SUITE FAILED:', err);
  process.exit(1);
});
