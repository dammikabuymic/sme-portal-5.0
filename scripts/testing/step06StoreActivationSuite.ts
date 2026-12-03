process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';

import assert from 'node:assert';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import { IAMService } from '../../src/server/services/iamService';
import { updateTenantRecord, getDefaultTenant } from '../../src/server/middleware/tenantGuard';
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

interface Step06SimSeed {
  tenants: any[];
  users: any[];
  drafts?: any[];
  templates?: any[];
  store_config?: any[];
  system_configuration?: any[];
  products?: any[];
  categories?: any[];
  coupons?: any[];
  orders?: any[];
}

function createStep06Database(seed: Step06SimSeed) {
  const db: Record<string, any[]> = {
    tenants: JSON.parse(JSON.stringify(seed.tenants || [])),
    users: JSON.parse(JSON.stringify(seed.users || [])),
    user_password_history: [],
    tenant_onboarding_drafts: JSON.parse(JSON.stringify(seed.drafts || [])),
    industry_seed_templates: JSON.parse(JSON.stringify(seed.templates || [])),
    store_config: JSON.parse(JSON.stringify(seed.store_config || [])),
    system_configuration: JSON.parse(JSON.stringify(seed.system_configuration || [])),
    store_initial_setup_runs: [],
    store_initial_setup_attempts: [],
    products: JSON.parse(JSON.stringify(seed.products || [])),
    categories: JSON.parse(JSON.stringify(seed.categories || [])),
    coupons: JSON.parse(JSON.stringify(seed.coupons || [])),
    orders: JSON.parse(JSON.stringify(seed.orders || [])),
    customers: [],
    audit_logs: [],
    payments: [],
    shipments: [],
    bank_slips: [],
    delivery_districts: [],
    pickup_locations: [],
    couriers: [],
    announcements: [],
    glossary: [],
    site_templates: []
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

    // SELECT from tenants
    if (/^SELECT .+ FROM tenants/i.test(text)) {
      const rows = table('tenants').filter((t) => params.includes(t.id) || params.includes(t.system_uid));
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    // SELECT from users
    if (/^SELECT is_active FROM users/i.test(text)) {
      const id = params[0];
      const u = table('users').find((r) => r.id === id);
      return u ? [{ is_active: u.is_active !== false }] : [];
    }

    if (/^SELECT .+ FROM users/i.test(text)) {
      const key = String(params[0] || '').toLowerCase().trim();
      const rows = table('users').filter(
        (u) => String(u.email || '').toLowerCase().trim() === key || u.id === params[0]
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^UPDATE users/i.test(text)) {
      const users = table('users');
      if (text.includes('SET password_hash =')) {
        const [newHash, expiresAt, id] = params;
        const target = users.find((u) => u.id === id);
        if (target) {
          target.password_hash = newHash;
          target.must_change_password = false;
          target.password_changed_at = new Date().toISOString();
          target.password_expires_at = expiresAt instanceof Date ? expiresAt.toISOString() : expiresAt;
          target.failed_login_attempts = 0;
          target.locked_until = null;
        }
      } else if (text.includes('failed_login_attempts = 0')) {
        const [id] = params;
        const target = users.find((u) => u.id === id);
        if (target) {
          target.failed_login_attempts = 0;
          target.locked_until = null;
        }
      }
      return [];
    }

    if (/FROM user_password_history/i.test(text)) {
      return [];
    }

    if (/INSERT INTO user_password_history/i.test(text)) {
      return [];
    }

    // industry_seed_templates
    if (/^SELECT .+ FROM industry_seed_templates/i.test(text)) {
      if (params.length > 0) {
        const id = params[0];
        const rows = table('industry_seed_templates').filter((t) => t.industry_id === id || t.id === id);
        return JSON.parse(JSON.stringify(rows));
      }
      return JSON.parse(JSON.stringify(table('industry_seed_templates')));
    }

    // tenant_onboarding_drafts
    if (/^SELECT .+ FROM tenant_onboarding_drafts/i.test(text)) {
      const rows = table('tenant_onboarding_drafts').filter(
        (d) => d.tenant_id === params[0] || d.tenant_id === params[1]
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO tenant_onboarding_drafts/i.test(text)) {
      const [tenantId, draftJson, currentStep] = params;
      const drafts = table('tenant_onboarding_drafts');
      const parsed = typeof draftJson === 'string' ? JSON.parse(draftJson) : draftJson;
      const existing = drafts.find((d) => d.tenant_id === tenantId);
      if (existing) {
        existing.draft_data = parsed;
        existing.current_step = currentStep;
        existing.updated_at = new Date().toISOString();
      } else {
        drafts.push({
          tenant_id: tenantId,
          draft_data: parsed,
          current_step: currentStep,
          updated_at: new Date().toISOString()
        });
      }
      return [];
    }

    // store_initial_setup_runs
    if (/^SELECT .+ FROM store_initial_setup_runs/i.test(text)) {
      const [tenantId, idempKey] = params;
      const rows = table('store_initial_setup_runs').filter(
        (r) =>
          r.tenant_id === tenantId &&
          r.idempotency_key === idempKey &&
          (!text.includes("status = 'SUCCESS'") || r.status === 'SUCCESS')
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO store_initial_setup_runs/i.test(text)) {
      const [id, tenantId, idempKey, industryId, templateVersion, userId] = params;
      const runs = table('store_initial_setup_runs');
      const existing = runs.find((r) => r.tenant_id === tenantId && r.idempotency_key === idempKey);
      const now = new Date();
      if (!existing) {
        const row = {
          id,
          tenant_id: tenantId,
          idempotency_key: idempKey,
          industry_id: industryId,
          template_version: templateVersion,
          status: 'RUNNING',
          user_id: userId,
          attempt_version: 1,
          started_at: now.toISOString(),
          lease_expires_at: new Date(now.getTime() + 600000).toISOString(),
          completed_at: null,
          failed_at: null,
          error_code: null,
          error_message: null
        };
        runs.push(row);
        return [JSON.parse(JSON.stringify(row))];
      }
      if (existing.status === 'FAILED' || existing.status === 'PENDING') {
        existing.status = 'RUNNING';
        existing.attempt_version = Number(existing.attempt_version || 1) + 1;
        existing.user_id = userId;
        existing.started_at = now.toISOString();
        existing.lease_expires_at = new Date(now.getTime() + 600000).toISOString();
        return [JSON.parse(JSON.stringify(existing))];
      }
      return [];
    }

    if (/^UPDATE store_initial_setup_runs/i.test(text)) {
      const [tenantId, idempKey, attemptVersion] = params;
      const target = table('store_initial_setup_runs').find(
        (r) =>
          r.tenant_id === tenantId &&
          r.idempotency_key === idempKey &&
          Number(r.attempt_version) === Number(attemptVersion) &&
          r.status === 'RUNNING'
      );
      if (!target) return [];
      if (text.includes("SET status = 'SUCCESS'")) {
        target.status = 'SUCCESS';
        target.completed_at = new Date().toISOString();
      } else if (text.includes("SET status = 'FAILED'")) {
        target.status = 'FAILED';
        target.failed_at = new Date().toISOString();
        target.error_code = params[3];
        target.error_message = params[4];
      }
      return [JSON.parse(JSON.stringify(target))];
    }

    // store_initial_setup_attempts
    if (/^INSERT INTO store_initial_setup_attempts/i.test(text)) {
      const [id, setupRunId, tenantId, idempKey, attemptVersion, userId, industryId, templateVersion] = params;
      const attempts = table('store_initial_setup_attempts');
      const row = {
        id,
        setup_run_id: setupRunId,
        tenant_id: tenantId,
        idempotency_key: idempKey,
        attempt_version: Number(attemptVersion),
        user_id: userId,
        industry_id: industryId,
        template_version: templateVersion,
        status: 'RUNNING',
        started_at: new Date().toISOString()
      };
      attempts.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    if (/^UPDATE store_initial_setup_attempts/i.test(text)) {
      const [tenantId, idempKey, attemptVersion] = params;
      const target = table('store_initial_setup_attempts').find(
        (a) =>
          a.tenant_id === tenantId &&
          a.idempotency_key === idempKey &&
          Number(a.attempt_version) === Number(attemptVersion)
      );
      if (!target) return [];
      if (text.includes("SET status = 'SUCCESS'")) target.status = 'SUCCESS';
      if (text.includes("SET status = 'FAILED'")) target.status = 'FAILED';
      return [JSON.parse(JSON.stringify(target))];
    }

    // store_config
    if (/^SELECT .+ FROM store_config\b/i.test(text)) {
      if (params.length > 0) {
        const rows = table('store_config').filter((c) => params.includes(c.store_key) || params.includes(c.id));
        return JSON.parse(JSON.stringify(rows));
      }
      return JSON.parse(JSON.stringify(table('store_config')));
    }

    if (/^INSERT INTO store_config\b/i.test(text)) {
      let id: string;
      let storeKey: string;
      let tenantId: string;
      let dataJson: any;
      if (text.includes("VALUES ($1, 'default', $2, $3")) {
        id = params[0];
        storeKey = 'default';
        tenantId = params[1];
        dataJson = params[2];
      } else {
        [id, storeKey, tenantId, dataJson] = params;
      }
      const configs = table('store_config');
      const parsed = typeof dataJson === 'string' ? JSON.parse(dataJson) : dataJson;
      const existing = configs.find((c) => c.store_key === storeKey);
      if (existing) {
        existing.tenant_id = tenantId;
        existing.data = parsed;
        existing.updated_at = new Date().toISOString();
      } else {
        configs.push({
          id,
          store_key: storeKey,
          tenant_id: tenantId,
          data: parsed,
          updated_at: new Date().toISOString()
        });
      }
      return [];
    }

    if (/^UPDATE store_config\b/i.test(text)) {
      const [dataJson, id] = params;
      const target = table('store_config').find((c) => c.id === id);
      if (target) {
        target.data = typeof dataJson === 'string' ? JSON.parse(dataJson) : dataJson;
        target.updated_at = new Date().toISOString();
      }
      return [];
    }

    // system_configuration
    if (/^SELECT .+ FROM system_configuration/i.test(text)) {
      return JSON.parse(JSON.stringify(table('system_configuration')));
    }

    if (/^INSERT INTO system_configuration/i.test(text)) {
      const id = params.length >= 3 ? params[0] : `SYS-${params[0]}`;
      const configKey = params.length >= 3 ? params[1] : params[0];
      const configValue = params.length >= 3 ? params[2] : params[1];
      const sysCfg = table('system_configuration');
      const existing = sysCfg.find((r) => r.config_key === configKey);
      if (existing) {
        existing.config_value = configValue;
        existing.last_updated = new Date().toISOString();
      } else {
        sysCfg.push({ id, config_key: configKey, config_value: configValue, last_updated: new Date().toISOString() });
      }
      return [];
    }

    // UPDATE tenants
    if (/^UPDATE tenants/i.test(text)) {
      const [tenantId, templateVersion] = params;
      const target = table('tenants').find((t) => t.id === tenantId || t.system_uid === tenantId);
      if (target) {
        target.onboarding_status = 'COMPLETED';
        target.onboarding_completed_at = new Date().toISOString();
        target.setup_template_version = templateVersion;
      }
      return [];
    }

    // products
    if (/FROM products/i.test(text)) {
      const prods = table('products');
      if (text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(prods.filter((p) => p.id === params[0])));
      }
      return JSON.parse(JSON.stringify(prods));
    }

    // categories
    if (/FROM categories/i.test(text)) {
      return JSON.parse(JSON.stringify(table('categories')));
    }

    // coupons
    if (/FROM coupons/i.test(text)) {
      const code = String(params[0] || '').toUpperCase().trim();
      return JSON.parse(
        JSON.stringify(
          table('coupons').filter(
            (c) => String(c.code || '').toUpperCase() === code && c.is_active !== false
          )
        )
      );
    }

    // orders
    if (/^SELECT COUNT\(\*\)/i.test(text) && /FROM orders/i.test(text)) {
      return [{ total: String(table('orders').length) }];
    }

    if (/FROM orders/i.test(text)) {
      const orders = table('orders');
      if (text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(orders.filter((o) => o.id === params[0])));
      }
      return JSON.parse(JSON.stringify(orders));
    }

    if (/^INSERT INTO orders/i.test(text)) {
      const [id, tenantId, userId, custName, custEmail, custPhone, shippingAddress, district, total, shippingFee, paymentMethod, status, paymentStatus, fulfillmentStatus, notes] = params;
      const row = {
        id,
        tenant_id: tenantId,
        user_id: userId,
        customer_name: custName,
        customer_email: custEmail,
        customer_phone: custPhone,
        shipping_address: shippingAddress,
        district,
        total,
        shipping_fee: shippingFee,
        payment_method: paymentMethod,
        status,
        payment_status: paymentStatus,
        fulfillment_status: fulfillmentStatus,
        notes,
        created_at: new Date().toISOString()
      };
      table('orders').unshift(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    if (/^INSERT INTO order_items/i.test(text)) {
      return [];
    }

    if (/^INSERT INTO audit_logs/i.test(text)) {
      table('audit_logs').unshift({ id: params[0], action: params[2], timestamp: new Date().toISOString() });
      return [];
    }

    return [];
  }

  const neonSql: any = async (strings: TemplateStringsArray | string, ...values: any[]) => {
    const { text, params } = parseParams(strings, values);
    return executeSql(text, params, null);
  };
  neonSql.query = async (sqlText: string, params: any[] = []) => executeSql(sqlText, params, null);

  const pool: any = {
    connect: async () => {
      let inTx = false;
      let txPending: Record<string, any[]> | null = null;
      return {
        query: async (sqlText: string, params: any[] = []) => {
          const upper = sqlText.trim().toUpperCase();
          if (upper === 'BEGIN') {
            inTx = true;
            txPending = {};
            return { rows: [] };
          }
          if (upper === 'COMMIT') {
            if (txPending) {
              for (const [tbl, rows] of Object.entries(txPending)) {
                db[tbl] = rows;
              }
            }
            inTx = false;
            txPending = null;
            return { rows: [] };
          }
          if (upper === 'ROLLBACK') {
            inTx = false;
            txPending = null;
            return { rows: [] };
          }
          const rows = await executeSql(sqlText, params, inTx ? txPending : null);
          return { rows };
        },
        release: () => {}
      };
    }
  };

  return { db, neonSql, pool };
}

async function createSeedForTenant(status: string, tenantId = 'TNT-DEF-001', includeInitialProducts = true) {
  const merchantHash = await IAMService.hashPassword('TempPass!123');
  const superHash = await IAMService.hashPassword('SuperPass!123');
  const staffHash = await IAMService.hashPassword('StaffPass!123');
  const customerHash = await IAMService.hashPassword('CustPass!123');

  return {
    tenants: [
      {
        id: tenantId,
        system_uid: tenantId,
        name: 'Default Store Tenant',
        onboarding_status: status,
        onboarding_completed_at: status === 'COMPLETED' ? new Date().toISOString() : null,
        setup_template_version: status === 'COMPLETED' ? '2.0.0' : null,
        plan_type: 'free_trial',
        trial_ends_at: new Date(Date.now() + 30 * 86400000).toISOString()
      }
    ],
    users: [
      {
        id: 'USR-MERCH-01',
        tenant_id: tenantId,
        email: 'merchant@store.lk',
        name: 'Merchant Owner',
        role: 'MerchantAdmin',
        password_hash: merchantHash,
        must_change_password: true,
        is_active: true
      },
      {
        id: 'USR-SUPER-01',
        tenant_id: tenantId,
        email: 'super@platform.lk',
        name: 'Platform Admin',
        role: 'SuperAdmin',
        password_hash: superHash,
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-STAFF-01',
        tenant_id: tenantId,
        email: 'staff@store.lk',
        name: 'Store Staff',
        role: 'Staff',
        password_hash: staffHash,
        must_change_password: false,
        is_active: true
      },
      {
        id: 'USR-CUST-01',
        tenant_id: tenantId,
        email: 'buyer@customer.lk',
        name: 'Nimali Perera',
        role: 'Customer',
        password_hash: customerHash,
        must_change_password: false,
        is_active: true
      }
    ],
    templates: [
      {
        id: 'IST-HERB-001',
        industry_id: 'ayurveda_herbal',
        group_id: 'wellness',
        name: { en: 'Ayurveda & Herbal Wellness' },
        description: { en: 'Herbal wellness storefront defaults' },
        icon_name: 'Leaf',
        workflow_type: 'retail',
        pricing_model: 'fixed',
        inventory_model: 'unit',
        shipping_workflow: 'courier',
        hero_badge: { en: '100% Natural' },
        hero_slogan: { en: 'Authentic Herbal Care' },
        hero_subtext: { en: 'Crafted from pure botanical ingredients.' },
        version: '2.4.0',
        content_defaults: {
          heroTitle: { en: 'Authentic Herbal Remedies' },
          heroSubtitle: { en: 'Prepared with traditional botanical formulas.' },
          themeMode: 'light'
        }
      }
    ],
    store_config: [
      {
        id: 'STR-CFG-DEF',
        store_key: tenantId,
        tenant_id: tenantId,
        data: {
          title: { en: 'Draft Private Business Name' },
          contactEmail: 'secret-draft@internal.lk',
          contactPhone: '+94 77 999 0000',
          contactAddress: 'Secret Unfinished Warehouse',
          bankAccounts: [
            { id: 'b1', bankName: 'Draft Bank', accountNo: '9999 8888 7777', holderName: 'Private Draft', active: true }
          ],
          templateConfigured: status === 'COMPLETED',
          onboardingStatus: status
        }
      }
    ],
    products: !includeInitialProducts
      ? []
      : status === 'COMPLETED'
        ? [
            {
              id: 'PRD-REAL-001',
              tenant_id: tenantId,
              sku: 'REAL-001',
              name: { en: 'Organic Ashwagandha Powder' },
              price: 2500,
              stock: 20,
              active: true,
              category_id: 'CAT-REAL-001'
            }
          ]
        : [
            {
              id: 'PRD-DRAFT-001',
              tenant_id: tenantId,
              sku: 'DRF-001',
              name: { en: 'Unpublished Draft Product' },
              price: 1500,
              stock: 5,
              active: true,
              category_id: 'CAT-DRAFT-001'
            }
          ],
    categories: [
      { id: 'CAT-REAL-001', tenant_id: tenantId, name: { en: 'Herbal Extracts' } }
    ],
    coupons: [
      {
        id: 'CPN-10',
        tenant_id: tenantId,
        code: 'HERBAL10',
        name: 'Herbal Launch 10%',
        discount_type: 'percentage',
        discount_value: 10,
        is_active: true,
        minimum_order_amount: 500
      }
    ]
  };
}

export async function runStep06StoreActivationSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  const prevSql = getNeonSql();
  const prevPool = getDbPool();
  const prevUseNeon = isUseNeon();
  const prevCached = getCachedDb();

  try {
    await test('Scenario 1: Incomplete installations (PENDING_SETUP, IN_PROGRESS, FAILED) show neutral public storefront and block all leaks & commerce', async () => {
      for (const status of ['PENDING_SETUP', 'IN_PROGRESS', 'FAILED']) {
        const seed = await createSeedForTenant(status);
        const { neonSql, pool } = createStep06Database(seed);
        setNeonSql(neonSql);
        setDbPool(pool);
        setUseNeon(true);
        setCachedDb(null);
        setMemoryCachedDb(null);
        await updateTenantRecord({ ...getDefaultTenant('TNT-DEF-001'), onboardingStatus: status as any });

        const app = createApp();

        // /api/db must return neutral setup-in-progress state and ZERO leaked draft config or products
        const dbRes = await app.request('/api/db');
        assert.strictEqual(dbRes.status, 200);
        const dbJson: any = await dbRes.json();
        assert.strictEqual(dbJson.config.storefrontSetupRequired, true, `${status} must set storefrontSetupRequired=true`);
        assert.strictEqual(dbJson.config.onboardingStatus, status);
        assert.strictEqual(dbJson.config.title.en, 'Store Setup in Progress');
        assert.strictEqual(dbJson.config.contactEmail, undefined);
        assert.strictEqual(dbJson.config.bankAccounts, undefined);
        assert.deepStrictEqual(dbJson.products, []);
        assert.deepStrictEqual(dbJson.categories, []);

        // /api/v1/config/public and /api/config must also withhold draft business details
        const pubCfgRes = await app.request('/api/v1/config/public');
        assert.strictEqual(pubCfgRes.status, 200);
        const pubCfg: any = await pubCfgRes.json();
        assert.strictEqual(pubCfg.storefrontSetupRequired, true);
        assert.strictEqual(pubCfg.title?.en, 'Store Setup in Progress');
        assert.strictEqual(pubCfg.contactEmail, undefined);
        assert.strictEqual(pubCfg.bankAccounts, undefined);

        const cfgRes = await app.request('/api/config');
        assert.strictEqual(cfgRes.status, 200);
        const cfg: any = await cfgRes.json();
        assert.strictEqual(cfg.storefrontSetupRequired, true);
        assert.strictEqual(cfg.config.contactEmail, undefined);

        // /api/v1/products and /api/v1/categories must withhold catalog while incomplete
        const prodRes = await app.request('/api/v1/products');
        assert.strictEqual(prodRes.status, 200);
        const prodJson: any = await prodRes.json();
        assert.strictEqual(prodJson.storefrontSetupRequired, true);
        assert.deepStrictEqual(prodJson.products, []);

        const catRes = await app.request('/api/v1/categories');
        assert.strictEqual(catRes.status, 200);
        const catJson: any = await catRes.json();
        assert.strictEqual(catJson.storefrontSetupRequired, true);
        assert.deepStrictEqual(catJson.categories, []);

        // Purchasing, checkout, coupon validation, payment, bank-slip, shipment must all block with 403 STORE_SETUP_REQUIRED
        const customerToken = await EdgeAuthService.generateToken({
          id: 'USR-CUST-01',
          email: 'buyer@customer.lk',
          role: 'Customer',
          tenantId: 'TNT-DEF-001'
        });

        const blockedCalls: Array<{ path: string; body: any; token?: string; extraHeaders?: Record<string, string> }> = [
          { path: '/api/orders', body: { items: [{ productId: 'PRD-DRAFT-001', quantity: 1 }], paymentMethod: 'cod', customerEmail: 'guest@example.com' }, extraHeaders: { 'x-tenant-id': 'TNT-DEF-001' } },
          { path: '/api/orders', body: { items: [{ productId: 'PRD-DRAFT-001', quantity: 1 }], paymentMethod: 'cod' }, token: customerToken },
          { path: '/api/v1/checkout/process', body: { items: [{ productId: 'PRD-DRAFT-001', quantity: 1 }], providerId: 'payhere', customerName: 'Guest', customerEmail: 'guest@example.com', customerPhone: '0771234567', destinationDistrict: 'Colombo', shippingAddress: 'Colombo' } },
          { path: '/api/v1/checkout/validate-coupon', body: { code: 'HERBAL10', subtotalLkr: 1000 } },
          { path: '/api/v1/coupons/validate', body: { code: 'HERBAL10', subtotalLkr: 1000 } },
          { path: '/api/v1/payments/create', body: { orderId: 'ORD-1', amount: 1000, providerId: 'payhere' }, token: customerToken },
          { path: '/api/v1/shipments/create', body: { orderId: 'ORD-1', recipientName: 'Guest' }, token: customerToken },
          { path: '/api/v1/commercial/bank-slip', body: { orderId: 'ORD-1', referenceNo: 'REF-1', amountLkr: 1000, slipUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg' }, token: customerToken }
        ];

        for (const call of blockedCalls) {
          const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(call.extraHeaders || {}) };
          if (call.token) headers.Authorization = `Bearer ${call.token}`;
          const res = await app.request(call.path, { method: 'POST', headers, body: JSON.stringify(call.body) });
          assert.strictEqual(res.status, 403, `${status} must reject ${call.path} with 403 (got ${res.status})`);
          const j: any = await res.json();
          assert.strictEqual(j.code, 'STORE_SETUP_REQUIRED', `${call.path} must return STORE_SETUP_REQUIRED`);
        }
      }
    });

    await test('Scenarios 2-9: Full MerchantAdmin journey (Login -> Password Change -> Onboarding -> Storefront Config -> Refresh -> Admin -> Re-login -> Completed Gate -> Customer Commerce)', async () => {
      const seed = await createSeedForTenant('PENDING_SETUP', 'TNT-DEF-001', false);
      const { db, neonSql, pool } = createStep06Database(seed);
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      setCachedDb(null);
      setMemoryCachedDb(null);
      await updateTenantRecord({ ...getDefaultTenant('TNT-DEF-001'), onboardingStatus: 'PENDING_SETUP' });

      const app = createApp();

      // --- Scenario 2: Initial MerchantAdmin Login + Mandatory Password Change ---
      const loginRes = await app.request('/api/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'merchant@store.lk', password: 'TempPass!123' })
      });
      assert.strictEqual(loginRes.status, 200);
      const loginJson: any = await loginRes.json();
      assert.strictEqual(loginJson.success, true);
      assert.strictEqual(loginJson.user.role, 'MerchantAdmin');
      assert.strictEqual(loginJson.user.mustChangePassword, true);
      const initialToken = loginJson.token;
      assert.ok(initialToken);

      const pwChangeRes = await app.request('/api/v1/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${initialToken}`
        },
        body: JSON.stringify({
          currentPassword: 'TempPass!123',
          newPassword: 'NewStrongPass!456',
          confirmPassword: 'NewStrongPass!456'
        })
      });
      assert.strictEqual(pwChangeRes.status, 200);
      const pwChangeJson: any = await pwChangeRes.json();
      assert.strictEqual(pwChangeJson.success, true);
      const merchantToken = pwChangeJson.token;
      assert.ok(merchantToken);

      // Verify /api/v1/auth/me now confirms mustChangePassword=false
      const meBeforeSetup = await app.request('/api/v1/auth/me', {
        headers: { Authorization: `Bearer ${merchantToken}` }
      });
      assert.strictEqual(meBeforeSetup.status, 200);
      const meBeforeJson: any = await meBeforeSetup.json();
      assert.strictEqual(meBeforeJson.user.mustChangePassword, false);
      assert.strictEqual(meBeforeJson.user.role, 'MerchantAdmin');

      // Check onboarding status
      const statusRes = await app.request('/api/v1/onboarding/status', {
        headers: { Authorization: `Bearer ${merchantToken}` }
      });
      assert.strictEqual(statusRes.status, 200);
      const statusJson: any = await statusRes.json();
      assert.strictEqual(statusJson.onboardingStatus, 'PENDING_SETUP');

      // --- Scenario 3: Save Onboarding Draft + Execute Setup ---
      const saveDraftRes = await app.request('/api/v1/onboarding/draft', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${merchantToken}`
        },
        body: JSON.stringify({
          currentStep: 'payment_setup',
          draftData: {
            businessProfile: {
              businessName: 'Serendib Botanicals (Pvt) Ltd',
              displayName: 'Serendib Botanicals',
              contactEmail: 'care@serendibbotanicals.lk',
              contactPhone: '+94 11 555 2026',
              address: '42 Ward Place, Colombo 07',
              city: 'Colombo',
              country: 'Sri Lanka'
            },
            industrySelection: {
              industryId: 'ayurveda_herbal'
            },
            storeSettings: {
              storeName: 'Serendib Botanicals Store',
              defaultCurrency: 'LKR',
              defaultLanguage: 'si'
            },
            paymentSetup: {
              acceptCod: true,
              acceptBankTransfer: true,
              acceptCard: false,
              paymentMethod: 'cod',
              bankAccounts: [
                {
                  id: 'bank-serendib-1',
                  bankName: 'Sampath Bank',
                  branchName: 'Colombo 07',
                  accountNo: '0029 1000 5544',
                  holderName: 'Serendib Botanicals (Pvt) Ltd',
                  active: true
                }
              ]
            }
          }
        })
      });
      assert.strictEqual(saveDraftRes.status, 200);

      const setupRes = await app.request('/api/v1/onboarding/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${merchantToken}`
        },
        body: JSON.stringify({ idempotencyKey: 'step06-setup-key-1' })
      });
      assert.strictEqual(setupRes.status, 200);
      const setupJson: any = await setupRes.json();
      assert.strictEqual(setupJson.success, true);
      assert.strictEqual(setupJson.setupResult.status, 'COMPLETED');
      assert.strictEqual(db.tenants[0].onboarding_status, 'COMPLETED');
      // Verify zero demo/sample products auto-created during initial setup
      assert.strictEqual(db.products.length, 0);

      // --- Scenario 4: Post-Setup Session & Storefront Configuration Consistency ---
      const meAfterSetup = await app.request('/api/v1/auth/me', {
        headers: { Authorization: `Bearer ${merchantToken}` }
      });
      assert.strictEqual(meAfterSetup.status, 200);
      const meAfterJson: any = await meAfterSetup.json();
      assert.strictEqual(meAfterJson.user.role, 'MerchantAdmin');

      // Storefront readback (unauthenticated public visitor)
      const pubDbRes = await app.request('/api/db');
      assert.strictEqual(pubDbRes.status, 200);
      const pubDb: any = await pubDbRes.json();
      assert.strictEqual(pubDb.config.storefrontSetupRequired, false);
      assert.strictEqual(pubDb.config.onboardingStatus, 'COMPLETED');
      assert.strictEqual(pubDb.config.storeName, 'Serendib Botanicals Store');
      assert.strictEqual(pubDb.config.businessName, 'Serendib Botanicals (Pvt) Ltd');
      assert.strictEqual(pubDb.config.title.en, 'Serendib Botanicals Store');
      assert.strictEqual(pubDb.config.contactEmail, 'care@serendibbotanicals.lk');
      assert.strictEqual(pubDb.config.contactPhone, '+94 11 555 2026');
      assert.strictEqual(pubDb.config.contactAddress, '42 Ward Place, Colombo 07, Colombo, Sri Lanka');
      assert.strictEqual(pubDb.config.currency, 'LKR');
      assert.strictEqual(pubDb.config.language, 'si');
      assert.strictEqual(pubDb.config.industry, 'ayurveda_herbal');
      assert.strictEqual(pubDb.config.heroTitle.en, 'Authentic Herbal Remedies');
      assert.strictEqual(pubDb.config.paymentConfig.acceptCod, true);
      assert.strictEqual(pubDb.config.paymentConfig.acceptBankTransfer, true);
      assert.strictEqual(pubDb.config.bankAccounts[0].accountNo, '0029 1000 5544');
      assert.deepStrictEqual(pubDb.products, []);

      // Public config endpoint readback
      const pubConfigRes = await app.request('/api/v1/config/public');
      assert.strictEqual(pubConfigRes.status, 200);
      const pubConfigJson: any = await pubConfigRes.json();
      assert.strictEqual(pubConfigJson.storefrontSetupRequired, false);
      assert.strictEqual(pubConfigJson.storeName, 'Serendib Botanicals Store');
      assert.strictEqual(pubConfigJson.contactEmail, 'care@serendibbotanicals.lk');

      // --- Scenario 5: Page Refresh Simulation (DB Cache Cleared -> Rehydrated from PostgreSQL) ---
      setCachedDb(null);
      setMemoryCachedDb(null);
      const refreshDbRes = await app.request('/api/db');
      assert.strictEqual(refreshDbRes.status, 200);
      const refreshDb: any = await refreshDbRes.json();
      assert.strictEqual(refreshDb.config.storefrontSetupRequired, false);
      assert.strictEqual(refreshDb.config.onboardingStatus, 'COMPLETED');
      assert.strictEqual(refreshDb.config.storeName, 'Serendib Botanicals Store');

      // --- Scenario 6: Admin Dashboard Navigation Access ---
      const adminOrdersRes = await app.request('/api/orders', {
        headers: { Authorization: `Bearer ${merchantToken}` }
      });
      assert.strictEqual(adminOrdersRes.status, 200);

      // --- Scenario 7: Sign Out & Sign In Again -> Onboarding does not reopen ---
      const logoutRes = await app.request('/api/v1/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${merchantToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'user_action' })
      });
      assert.strictEqual(logoutRes.status, 200);

      const reloginRes = await app.request('/api/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'merchant@store.lk', password: 'NewStrongPass!456' })
      });
      assert.strictEqual(reloginRes.status, 200);
      const reloginJson: any = await reloginRes.json();
      const reloginToken = reloginJson.token;
      assert.ok(reloginToken);

      const statusAfterRelogin = await app.request('/api/v1/onboarding/status', {
        headers: { Authorization: `Bearer ${reloginToken}` }
      });
      assert.strictEqual(statusAfterRelogin.status, 200);
      const statusAfterJson: any = await statusAfterRelogin.json();
      assert.strictEqual(statusAfterJson.onboardingStatus, 'COMPLETED');

      // --- Scenario 8: Completed Gate Blocks Draft Read, Draft Write, and Duplicate Setup Execution ---
      const getDraftBlocked = await app.request('/api/v1/onboarding/draft', {
        headers: { Authorization: `Bearer ${reloginToken}` }
      });
      assert.strictEqual(getDraftBlocked.status, 403);
      const getDraftJson: any = await getDraftBlocked.json();
      assert.strictEqual(getDraftJson.code, 'ONBOARDING_ALREADY_COMPLETED');

      const putDraftBlocked = await app.request('/api/v1/onboarding/draft', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${reloginToken}`
        },
        body: JSON.stringify({ currentStep: 'business_profile', draftData: { businessProfile: { businessName: 'Tamper' } } })
      });
      assert.strictEqual(putDraftBlocked.status, 400);
      const putDraftJson: any = await putDraftBlocked.json();
      assert.strictEqual(putDraftJson.code, 'ONBOARDING_ALREADY_COMPLETED');

      const setupBlocked = await app.request('/api/v1/onboarding/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${reloginToken}`
        },
        body: JSON.stringify({ idempotencyKey: 'step06-new-key-after-complete' })
      });
      assert.strictEqual(setupBlocked.status, 400);
      const setupBlockedJson: any = await setupBlocked.json();
      assert.ok(String(setupBlockedJson.error || '').includes('ONBOARDING_ALREADY_COMPLETED'));

      // --- Scenario 9: Customer Commerce Activation After Setup ---
      db.products.push({
        id: 'PRD-HERB-101',
        tenant_id: 'TNT-DEF-001',
        sku: 'HERB-101',
        name: { en: 'Pure Brahmi Elixir' },
        price: 3200,
        stock: 15,
        active: true,
        category_id: 'CAT-REAL-001'
      });

      const prodResAfter = await app.request('/api/v1/products');
      assert.strictEqual(prodResAfter.status, 200);
      const prodJsonAfter: any = await prodResAfter.json();
      assert.strictEqual(Boolean(prodJsonAfter.storefrontSetupRequired), false);
      assert.strictEqual(prodJsonAfter.products.length, 1);

      const custToken = await EdgeAuthService.generateToken({
        id: 'USR-CUST-01',
        email: 'buyer@customer.lk',
        role: 'Customer',
        tenantId: 'TNT-DEF-001'
      });

      // Coupon validation succeeds
      const couponRes = await app.request('/api/v1/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
        body: JSON.stringify({ code: 'HERBAL10', cartTotal: 3200 })
      });
      assert.strictEqual(couponRes.status, 200);

      // Customer order creation succeeds in PostgreSQL
      const orderRes = await app.request('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
        body: JSON.stringify({
          items: [{ productId: 'PRD-HERB-101', quantity: 1 }],
          paymentMethod: 'cod',
          customerName: 'Nimali Perera',
          customerEmail: 'buyer@customer.lk',
          customerPhone: '0771234567',
          shippingAddress: '10 Flower Rd, Colombo 07',
          district: 'Colombo'
        })
      });
      assert.strictEqual(orderRes.status, 201);
      const orderJson: any = await orderRes.json();
      assert.strictEqual(orderJson.success, true);
      assert.strictEqual(db.orders.length, 1);
    });

    await test('Scenario 10: Existing COMPLETED merchant installation stays operational without entering onboarding', async () => {
      const seed = await createSeedForTenant('COMPLETED');
      seed.store_config[0].data = {
        ...seed.store_config[0].data,
        title: { en: 'Established Ceylon Shop' },
        storeName: 'Established Ceylon Shop',
        contactEmail: 'hello@established.lk',
        contactPhone: '+94 11 222 3333',
        contactAddress: 'Colombo 03',
        templateConfigured: true,
        onboardingStatus: 'COMPLETED'
      };
      const { neonSql, pool } = createStep06Database(seed);
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      setCachedDb(null);
      setMemoryCachedDb(null);
      await updateTenantRecord({ ...getDefaultTenant('TNT-DEF-001'), onboardingStatus: 'COMPLETED' });

      const app = createApp();
      const dbRes = await app.request('/api/db');
      assert.strictEqual(dbRes.status, 200);
      const dbJson: any = await dbRes.json();
      assert.strictEqual(dbJson.config.storefrontSetupRequired, false);
      assert.strictEqual(dbJson.config.onboardingStatus, 'COMPLETED');
      assert.strictEqual(dbJson.config.storeName, 'Established Ceylon Shop');
      assert.strictEqual(dbJson.products.length, 1);
    });

    await test('Scenario 11: Role isolation (SuperAdmin exempt; Staff and Customer blocked from onboarding endpoints)', async () => {
      const seed = await createSeedForTenant('PENDING_SETUP');
      const { neonSql, pool } = createStep06Database(seed);
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      setCachedDb(null);
      setMemoryCachedDb(null);
      await updateTenantRecord({ ...getDefaultTenant('TNT-DEF-001'), onboardingStatus: 'PENDING_SETUP' });

      const app = createApp();

      const superToken = await EdgeAuthService.generateToken({
        id: 'USR-SUPER-01',
        email: 'super@platform.lk',
        role: 'SuperAdmin',
        tenantId: 'TNT-DEF-001'
      });
      const staffToken = await EdgeAuthService.generateToken({
        id: 'USR-STAFF-01',
        email: 'staff@store.lk',
        role: 'Staff',
        tenantId: 'TNT-DEF-001'
      });
      const customerToken = await EdgeAuthService.generateToken({
        id: 'USR-CUST-01',
        email: 'buyer@customer.lk',
        role: 'Customer',
        tenantId: 'TNT-DEF-001'
      });

      // SuperAdmin can access /api/db, /api/config, and /api/orders even while tenant is PENDING_SETUP
      const superDbRes = await app.request('/api/db', {
        headers: { Authorization: `Bearer ${superToken}` }
      });
      assert.strictEqual(superDbRes.status, 200);
      const superDb: any = await superDbRes.json();
      assert.strictEqual(superDb.config.onboardingStatus, 'PENDING_SETUP');
      assert.strictEqual(superDb.config.contactEmail, 'secret-draft@internal.lk');

      const superCfgCookieRes = await app.request('/api/config', {
        headers: { Cookie: `auth_token=${encodeURIComponent(superToken)}` }
      });
      assert.strictEqual(superCfgCookieRes.status, 200);
      const superCfgJson: any = await superCfgCookieRes.json();
      assert.strictEqual(superCfgJson.config.contactEmail, 'secret-draft@internal.lk');

      // Staff and Customer are strictly blocked from MerchantAdmin onboarding routes
      for (const roleToken of [staffToken, customerToken]) {
        const sRes = await app.request('/api/v1/onboarding/status', {
          headers: { Authorization: `Bearer ${roleToken}` }
        });
        assert.strictEqual(sRes.status, 403);

        const dGet = await app.request('/api/v1/onboarding/draft', {
          headers: { Authorization: `Bearer ${roleToken}` }
        });
        assert.strictEqual(dGet.status, 403);

        const dPut = await app.request('/api/v1/onboarding/draft', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${roleToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ currentStep: 'business_profile', draftData: {} })
        });
        assert.strictEqual(dPut.status, 403);

        const dSetup = await app.request('/api/v1/onboarding/setup', {
          method: 'POST',
          headers: { Authorization: `Bearer ${roleToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ idempotencyKey: 'unauthorized-attempt' })
        });
        assert.strictEqual(dSetup.status, 403);
      }

      // Staff can still view existing orders once store is COMPLETED
      const completedSeed = await createSeedForTenant('COMPLETED');
      const completedEnv = createStep06Database(completedSeed);
      setNeonSql(completedEnv.neonSql);
      setDbPool(completedEnv.pool);
      await updateTenantRecord({ ...getDefaultTenant('TNT-DEF-001'), onboardingStatus: 'COMPLETED' });

      const staffOrdersRes = await app.request('/api/orders', {
        headers: { Authorization: `Bearer ${staffToken}` }
      });
      assert.strictEqual(staffOrdersRes.status, 200);
    });
  } finally {
    setNeonSql(prevSql);
    setDbPool(prevPool);
    setUseNeon(prevUseNeon);
    setCachedDb(prevCached);
    setMemoryCachedDb(prevCached);
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('step06StoreActivationSuite.ts')) {
  (async () => {
    let passed = 0;
    let failed = 0;
    const test = async (name: string, fn: () => Promise<void> | void) => {
      try {
        await fn();
        passed++;
        console.log(`PASS: ${name}`);
      } catch (err: any) {
        failed++;
        console.error(`FAIL: ${name}\n`, err);
      }
    };
    await runStep06StoreActivationSuite(test);
    console.log(`\nSummary: ${passed} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  })();
}
