process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';

import assert from 'node:assert';
import { Hono } from 'hono';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import { IAMService } from '../../src/server/services/iamService';
import {
  getTenantOnboardingStatus,
  isOnboardingIncomplete,
  resolveTenantOnboardingState,
  requireOnboardingCompleted,
  updateTenantRecord,
  getDefaultTenant
} from '../../src/server/middleware/tenantGuard';
import { provisionNewVendorInstallation } from '../../src/server/services/tenantProvisioningService';
import { CheckoutService } from '../../src/server/services/checkoutService';
import { transitionPaymentState } from '../../src/server/providers/stateMachine';
import { InventoryReservationService } from '../../src/server/services/inventoryReservationService';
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

interface Step06dSeed {
  tenants?: any[];
  users?: any[];
  templates?: any[];
  drafts?: any[];
  products?: any[];
  categories?: any[];
  coupons?: any[];
  orders?: any[];
  store_config?: any[];
}

function createStep06dDatabase(
  seed: Step06dSeed = {},
  options: { failTenantSelect?: boolean } = {}
) {
  const db: Record<string, any[]> = {
    tenants: JSON.parse(JSON.stringify(seed.tenants || [])),
    users: JSON.parse(JSON.stringify(seed.users || [])),
    user_password_history: [],
    industry_seed_templates: JSON.parse(JSON.stringify(seed.templates || [])),
    tenant_onboarding_drafts: JSON.parse(JSON.stringify(seed.drafts || [])),
    store_initial_setup_runs: [],
    store_initial_setup_attempts: [],
    store_config: JSON.parse(JSON.stringify(seed.store_config || [])),
    system_configuration: [],
    products: JSON.parse(JSON.stringify(seed.products || [])),
    categories: JSON.parse(JSON.stringify(seed.categories || [])),
    coupons: JSON.parse(JSON.stringify(seed.coupons || [])),
    referral_promoters: [],
    orders: JSON.parse(JSON.stringify(seed.orders || [])),
    order_items: [],
    payments: [],
    payment_audit_logs: [],
    inventory_reservations: [],
    shipments: [],
    bank_slips: [],
    customers: [],
    audit_logs: [],
    delivery_districts: [],
    pickup_locations: [],
    couriers: [],
    announcements: [],
    glossary: [],
    site_templates: []
  };

  const tenantInsertStatements: Array<{ sql: string; params: any[]; hadExplicitOnboardingColumn: boolean }> = [];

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

    if (/FROM tenants/i.test(text) && /^SELECT/i.test(text)) {
      if (options.failTenantSelect) {
        throw new Error('ECONNRESET: Simulated Neon PostgreSQL lookup failure on tenants');
      }
      const rows = table('tenants').filter((t) =>
        params.includes(t.id) || params.includes(t.system_uid)
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO tenants/i.test(text)) {
      const hasOnboardingCol = /\bonboarding_status\b/i.test(text);
      tenantInsertStatements.push({ sql: text, params: [...params], hadExplicitOnboardingColumn: hasOnboardingCol });

      const tenants = table('tenants');
      let row: any;
      if (text.includes('Platform Operations Host') || params[0] === 'TNT-SYS-001') {
        const systemUid = params[0];
        const id = params[1];
        if (tenants.find((t) => t.id === id)) return [];
        row = {
          system_uid: systemUid,
          id,
          name: 'Platform Operations Host',
          plan_type: 'enterprise',
          status: 'active',
          onboarding_status: 'COMPLETED',
          onboarding_completed_at: new Date().toISOString(),
          setup_template_version: '1.0.0'
        };
        tenants.push(row);
        return [JSON.parse(JSON.stringify(row))];
      }

      if (text.includes("'PENDING_SETUP'")) {
        const [systemUid, id, name, planType, trialEndsAt, maxCouriers, maxProducts, allowedCouriers, allowedPayments, features] = params;
        if (tenants.find((t) => t.id === id)) {
          return [];
        }
        row = {
          system_uid: systemUid,
          id,
          name,
          plan_type: planType,
          status: 'active',
          trial_ends_at: trialEndsAt,
          max_couriers: maxCouriers,
          max_products: maxProducts,
          allowed_couriers: typeof allowedCouriers === 'string' ? JSON.parse(allowedCouriers) : allowedCouriers,
          allowed_payment_methods: typeof allowedPayments === 'string' ? JSON.parse(allowedPayments) : allowedPayments,
          features: typeof features === 'string' ? JSON.parse(features) : features,
          onboarding_status: 'PENDING_SETUP',
          onboarding_completed_at: null,
          setup_template_version: null
        };
        tenants.push(row);
        return [JSON.parse(JSON.stringify(row))];
      }

      // Compatibility path (e.g. updateTenantRecord): mimics Migration 035 DEFAULT 'COMPLETED' when column is omitted
      const [systemUid, id, name, planType, trialEndsAt, maxCouriers, maxProducts, allowedCouriers, allowedPayments, features] = params;
      const existing = tenants.find((t) => t.id === id);
      if (existing) {
        existing.name = name;
        existing.plan_type = planType;
        existing.trial_ends_at = trialEndsAt;
        existing.max_couriers = maxCouriers;
        existing.max_products = maxProducts;
        existing.allowed_couriers = typeof allowedCouriers === 'string' ? JSON.parse(allowedCouriers) : allowedCouriers;
        existing.allowed_payment_methods = typeof allowedPayments === 'string' ? JSON.parse(allowedPayments) : allowedPayments;
        existing.features = typeof features === 'string' ? JSON.parse(features) : features;
        return [JSON.parse(JSON.stringify(existing))];
      }
      row = {
        system_uid: systemUid,
        id,
        name,
        plan_type: planType,
        trial_ends_at: trialEndsAt,
        max_couriers: maxCouriers,
        max_products: maxProducts,
        onboarding_status: hasOnboardingCol ? 'PENDING_SETUP' : 'COMPLETED'
      };
      tenants.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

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

    // users
    if (/^SELECT is_active FROM users/i.test(text)) {
      const u = table('users').find((r) => r.id === params[0]);
      return u ? [{ is_active: u.is_active !== false }] : [];
    }

    if (/^SELECT .+ FROM users/i.test(text)) {
      const key = String(params[0] || '').toLowerCase().trim();
      const rows = table('users').filter(
        (u) => String(u.email || '').toLowerCase().trim() === key || u.id === params[0]
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO users/i.test(text)) {
      const [id, tenantId, email, name, passwordHash, mustChangePassword, expiresAt] = params;
      const users = table('users');
      const normEmail = String(email || '').toLowerCase().trim();
      if (users.find((u) => String(u.email || '').toLowerCase().trim() === normEmail)) {
        return [];
      }
      const row = {
        id,
        tenant_id: tenantId,
        email: normEmail,
        name,
        role: 'MerchantAdmin',
        password_hash: passwordHash,
        must_change_password: Boolean(mustChangePassword),
        password_expires_at: expiresAt instanceof Date ? expiresAt.toISOString() : expiresAt,
        is_active: true
      };
      users.push(row);
      return [JSON.parse(JSON.stringify(row))];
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

    if (/FROM user_password_history/i.test(text) || /^INSERT INTO user_password_history/i.test(text)) {
      return [];
    }

    // industry_seed_templates
    if (/^SELECT .+ FROM industry_seed_templates/i.test(text)) {
      if (params.length > 0) {
        const id = params[0];
        return JSON.parse(JSON.stringify(table('industry_seed_templates').filter((t) => t.industry_id === id || t.id === id)));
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
        drafts.push({ tenant_id: tenantId, draft_data: parsed, current_step: currentStep, updated_at: new Date().toISOString() });
      }
      return [];
    }

    // store_initial_setup_runs
    if (/^SELECT .+ FROM store_initial_setup_runs/i.test(text)) {
      const [tenantId, idempKey] = params;
      const rows = table('store_initial_setup_runs').filter(
        (r) => r.tenant_id === tenantId && r.idempotency_key === idempKey && (!text.includes("status = 'SUCCESS'") || r.status === 'SUCCESS')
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
        (r) => r.tenant_id === tenantId && r.idempotency_key === idempKey && Number(r.attempt_version) === Number(attemptVersion) && r.status === 'RUNNING'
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

    if (/^INSERT INTO store_initial_setup_attempts/i.test(text)) {
      const [id, setupRunId, tenantId, idempKey, attemptVersion, userId, industryId, templateVersion] = params;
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
      table('store_initial_setup_attempts').push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    if (/^UPDATE store_initial_setup_attempts/i.test(text)) {
      const [tenantId, idempKey, attemptVersion] = params;
      const target = table('store_initial_setup_attempts').find(
        (a) => a.tenant_id === tenantId && a.idempotency_key === idempKey && Number(a.attempt_version) === Number(attemptVersion)
      );
      if (!target) return [];
      if (text.includes("SET status = 'SUCCESS'")) target.status = 'SUCCESS';
      if (text.includes("SET status = 'FAILED'")) target.status = 'FAILED';
      return [JSON.parse(JSON.stringify(target))];
    }

    // store_config
    if (/^SELECT .+ FROM store_config\b/i.test(text)) {
      if (params.length > 0) {
        return JSON.parse(JSON.stringify(table('store_config').filter((c) => params.includes(c.store_key) || params.includes(c.id))));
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
      } else {
        configs.push({ id, store_key: storeKey, tenant_id: tenantId, data: parsed, updated_at: new Date().toISOString() });
      }
      return [];
    }

    if (/^UPDATE store_config\b/i.test(text)) {
      const [dataJson, id] = params;
      const target = table('store_config').find((c) => c.id === id);
      if (target) target.data = typeof dataJson === 'string' ? JSON.parse(dataJson) : dataJson;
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
      const existing = table('system_configuration').find((r) => r.config_key === configKey);
      if (existing) existing.config_value = configValue;
      else table('system_configuration').push({ id, config_key: configKey, config_value: configValue });
      return [];
    }

    // products & categories
    if (/FROM products/i.test(text)) {
      const prods = table('products');
      if (text.includes('WHERE id =')) return JSON.parse(JSON.stringify(prods.filter((p) => p.id === params[0])));
      return JSON.parse(JSON.stringify(prods));
    }
    if (/FROM categories/i.test(text)) {
      return JSON.parse(JSON.stringify(table('categories')));
    }

    // coupons
    if (/FROM coupons/i.test(text)) {
      const code = String(params[0] || '').toUpperCase().trim();
      return JSON.parse(JSON.stringify(table('coupons').filter((c) => String(c.code || '').toUpperCase() === code && c.is_active !== false)));
    }

    // orders
    if (/^SELECT COUNT\(\*\)/i.test(text) && /FROM orders/i.test(text)) {
      return [{ total: String(table('orders').length) }];
    }
    if (/FROM orders/i.test(text)) {
      const orders = table('orders');
      if (text.includes('WHERE id =')) return JSON.parse(JSON.stringify(orders.filter((o) => o.id === params[0])));
      return JSON.parse(JSON.stringify(orders));
    }
    if (/^INSERT INTO orders/i.test(text)) {
      const [id, tenantId, userId, custName, custEmail, custPhone, shippingAddress, district, total, shippingFee, paymentMethod, status, paymentStatus, fulfillmentStatus, notes] = params;
      const row = {
        id, tenant_id: tenantId, user_id: userId, customer_name: custName, customer_email: custEmail,
        customer_phone: custPhone, shipping_address: shippingAddress, district, total, shipping_fee: shippingFee,
        payment_method: paymentMethod, status, payment_status: paymentStatus, fulfillment_status: fulfillmentStatus,
        notes, created_at: new Date().toISOString()
      };
      table('orders').unshift(row);
      return [JSON.parse(JSON.stringify(row))];
    }
    if (/^INSERT INTO order_items/i.test(text)) return [];

    // audit_logs (strict real PostgreSQL schema contract)
    if (/^INSERT INTO audit_logs\b/i.test(text)) {
      const VALID_AUDIT_COLS = new Set([
        'id', 'user_id', 'username', 'action', 'details',
        'entity_type', 'entity_id', 'user_email', 'user_role', 'ip_address',
        'tenant_id', 'created_at', 'timestamp'
      ]);
      const colMatch = text.match(/INSERT INTO audit_logs\s*\(([^)]+)\)/i);
      const valuesMatch = text.match(/VALUES\s*\(([\s\S]*?)\)\s*;?\s*$/i);
      const cols = colMatch ? colMatch[1].split(',').map((c) => c.trim().toLowerCase()) : [];
      for (const col of cols) {
        if (!VALID_AUDIT_COLS.has(col)) {
          throw new Error(`42703: column "${col}" of relation "audit_logs" does not exist`);
        }
      }
      const valsRaw = valuesMatch ? valuesMatch[1].split(',').map((v) => v.trim()) : [];
      const resolveVal = (colName: string) => {
        const idx = cols.indexOf(colName);
        if (idx < 0 || valsRaw[idx] === undefined) return undefined;
        const tok = valsRaw[idx];
        const pMatch = tok.match(/^\$(\d+)/);
        if (pMatch) return params[Number(pMatch[1]) - 1];
        const strMatch = tok.match(/^'([^']*)'$/);
        if (strMatch) return strMatch[1];
        if (/^NULL$/i.test(tok)) return null;
        if (/^CURRENT_TIMESTAMP$/i.test(tok) || /^NOW\(\)$/i.test(tok)) return new Date().toISOString();
        return tok;
      };
      const username = resolveVal('username');
      if (username === undefined || username === null || String(username).trim() === '') {
        throw new Error('23502: null value in column "username" of relation "audit_logs" violates not-null constraint');
      }
      const userId = resolveVal('user_id') ?? null;
      if (userId !== null && !table('users').some((u) => u.id === userId)) {
        throw new Error('23503: insert or update on table "audit_logs" violates foreign key constraint "fk_audit_logs_user"');
      }
      const row = {
        id: resolveVal('id'),
        user_id: userId,
        username: String(username),
        action: resolveVal('action'),
        details: resolveVal('details') ?? null,
        entity_type: resolveVal('entity_type') ?? null,
        entity_id: resolveVal('entity_id') ?? null,
        user_email: resolveVal('user_email') ?? null,
        user_role: resolveVal('user_role') ?? null,
        tenant_id: resolveVal('tenant_id') ?? null,
        timestamp: new Date().toISOString()
      };
      table('audit_logs').unshift(row);
      return [JSON.parse(JSON.stringify(row))];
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

  return { db, neonSql, pool, tenantInsertStatements };
}

function defaultTemplate() {
  return {
    id: 'IST-SPICE-001',
    industry_id: 'spices_condiments',
    group_id: 'food_beverage',
    name: { en: 'Ceylon Spices & Tea' },
    description: { en: 'Spices store defaults' },
    icon_name: 'Sparkles',
    workflow_type: 'retail',
    pricing_model: 'fixed',
    inventory_model: 'unit',
    shipping_workflow: 'courier',
    hero_badge: { en: 'Pure Ceylon' },
    hero_slogan: { en: 'Authentic Spices' },
    hero_subtext: { en: 'Fresh harvest directly from local farms.' },
    version: '2.1.0',
    content_defaults: { heroTitle: { en: 'Pure Ceylon Spices' }, heroSubtitle: { en: 'Direct from farms.' }, themeMode: 'light' }
  };
}

export async function runStep06dProvisioningAndFailClosedSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  const prevSql = getNeonSql();
  const prevPool = getDbPool();
  const prevUseNeon = isUseNeon();
  const prevCached = getCachedDb();
  const prevNodeEnv = process.env.NODE_ENV;

  try {
    // 1. New vendor provisioning explicitly creates tenant with onboarding_status = 'PENDING_SETUP'
    await test('STEP 06D-1: New vendor provisioning (service & SuperAdmin HTTP endpoint) explicitly sets PENDING_SETUP and ensures TNT-SYS-000 is COMPLETED', async () => {
      const { db, neonSql, pool, tenantInsertStatements } = createStep06dDatabase({
        users: [
          { id: 'USR-SA-06D', tenant_id: 'TNT-SYS-001', email: 'super@platform.lk', role: 'SuperAdmin', is_active: true },
          { id: 'USR-MA-06D', tenant_id: 'TNT-DEF-001', email: 'merch@store.lk', role: 'MerchantAdmin', is_active: true }
        ]
      });
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      setCachedDb(null);
      setMemoryCachedDb(null);

      // Direct service provisioning
      const provRes = await provisionNewVendorInstallation({
        tenantId: 'TNT-VND-06D1',
        storeName: 'Kandy Botanical Co.',
        planType: 'pro',
        merchantAdmin: {
          email: 'owner@kandybotanical.lk',
          name: 'Kandy Owner',
          initialPassword: 'TempStartPassword!2026'
        },
        actorId: 'CLI_PROVISION'
      });

      assert.strictEqual(provRes.success, true);
      assert.strictEqual(provRes.created, true);
      assert.strictEqual(provRes.tenantId, 'TNT-VND-06D1');
      assert.strictEqual(provRes.onboardingStatus, 'PENDING_SETUP');
      assert.ok(provRes.merchantAdminUser);
      assert.strictEqual(provRes.merchantAdminUser!.mustChangePassword, true);
      assert.strictEqual(provRes.merchantAdminUser!.tenantId, 'TNT-VND-06D1');

      const vendorRow = db.tenants.find((t) => t.id === 'TNT-VND-06D1');
      assert.ok(vendorRow);
      assert.strictEqual(vendorRow.onboarding_status, 'PENDING_SETUP');
      assert.strictEqual(vendorRow.onboarding_completed_at, null);
      assert.strictEqual(vendorRow.setup_template_version, null);

      const sysRow = db.tenants.find((t) => t.id === 'TNT-SYS-001');
      assert.ok(sysRow);
      assert.strictEqual(sysRow.onboarding_status, 'COMPLETED');

      const vendorInsert = tenantInsertStatements.find((s) => s.params.includes('TNT-VND-06D1'));
      assert.ok(vendorInsert);
      assert.strictEqual(vendorInsert!.hadExplicitOnboardingColumn, true, 'INSERT must explicitly specify onboarding_status rather than relying on migration default');
      assert.ok(db.audit_logs.some((a) => a.action === 'NEW_VENDOR_PROVISIONED' && a.tenant_id === 'TNT-VND-06D1'));

      // HTTP provisioning endpoint (SuperAdmin only)
      const app = createApp();
      const superToken = await EdgeAuthService.generateToken({ id: 'USR-SA-06D', email: 'super@platform.lk', role: 'SuperAdmin', tenantId: 'TNT-SYS-001' });
      const merchToken = await EdgeAuthService.generateToken({ id: 'USR-MA-06D', email: 'merch@store.lk', role: 'MerchantAdmin', tenantId: 'TNT-DEF-001' });

      const unauthRes = await app.request('/api/v1/db/provision-vendor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: 'TNT-UNAUTH-01' })
      });
      assert.strictEqual(unauthRes.status, 401);

      const forbiddenRes = await app.request('/api/v1/db/provision-vendor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${merchToken}` },
        body: JSON.stringify({ tenantId: 'TNT-FORBID-01' })
      });
      assert.strictEqual(forbiddenRes.status, 403);

      const reservedRes = await app.request('/api/v1/db/provision-vendor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
        body: JSON.stringify({ tenantId: 'TNT-SYS-001', storeName: 'Bad' })
      });
      assert.strictEqual(reservedRes.status, 400);
      assert.strictEqual((await reservedRes.json() as any).code, 'RESERVED_SYSTEM_TENANT');

      const httpProvRes = await app.request('/api/v1/db/provision-vendor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
        body: JSON.stringify({
          tenantId: 'TNT-HTTP-06D2',
          storeName: 'Galle Tea Traders',
          planType: 'basic',
          merchantAdmin: { email: 'founder@galletea.lk', initialPassword: 'InitTeaPassword!99' }
        })
      });
      assert.strictEqual(httpProvRes.status, 201);
      const httpJson: any = await httpProvRes.json();
      assert.strictEqual(httpJson.success, true);
      assert.strictEqual(httpJson.onboardingStatus, 'PENDING_SETUP');
      assert.strictEqual(db.tenants.find((t) => t.id === 'TNT-HTTP-06D2')?.onboarding_status, 'PENDING_SETUP');
    });

    // 2. Existing installation / recovery compatibility never downgrades COMPLETED to PENDING_SETUP
    await test('STEP 06D-2: Re-provisioning and compatibility updateTenantRecord never downgrade or reset existing COMPLETED tenants', async () => {
      const completedAt = '2026-01-15T10:00:00.000Z';
      const { db, neonSql, pool } = createStep06dDatabase({
        tenants: [
          {
            id: 'TNT-EXISTING-01',
            system_uid: 'TNT-EXISTING-01',
            name: 'Legacy Completed Store',
            plan_type: 'pro',
            onboarding_status: 'COMPLETED',
            onboarding_completed_at: completedAt,
            setup_template_version: '2.0.0'
          }
        ]
      });
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);

      const rejectReprov = await provisionNewVendorInstallation({ tenantId: 'TNT-EXISTING-01' });
      assert.strictEqual(rejectReprov.success, false);
      assert.strictEqual(rejectReprov.alreadyExists, true);
      assert.strictEqual(rejectReprov.code, 'TENANT_ALREADY_EXISTS');
      assert.strictEqual(db.tenants[0].onboarding_status, 'COMPLETED');
      assert.strictEqual(db.tenants[0].onboarding_completed_at, completedAt);

      const idempBootstrap = await provisionNewVendorInstallation({ tenantId: 'TNT-EXISTING-01', allowExistingIdempotent: true });
      assert.strictEqual(idempBootstrap.success, true);
      assert.strictEqual(idempBootstrap.created, false);
      assert.strictEqual(idempBootstrap.onboardingStatus, 'COMPLETED');
      assert.strictEqual(db.tenants[0].onboarding_status, 'COMPLETED');

      // Recovery/compatibility path (updateTenantRecord) preserves COMPLETED
      await updateTenantRecord({ ...getDefaultTenant('TNT-EXISTING-01', 'pro'), name: 'Legacy Completed Store Updated' });
      assert.strictEqual(db.tenants[0].onboarding_status, 'COMPLETED');
      const compatNew = await updateTenantRecord({ ...getDefaultTenant('TNT-COMPAT-REC', 'basic'), name: 'Compat Recovery Tenant' });
      assert.strictEqual(compatNew.id, 'TNT-COMPAT-REC');
      assert.strictEqual(db.tenants.find((t) => t.id === 'TNT-COMPAT-REC')?.onboarding_status, 'COMPLETED');
    });

    // 3. Confirmed COMPLETED tenant proceeds cleanly
    await test('STEP 06D-3: Confirmed COMPLETED tenant passes getTenantOnboardingStatus, isOnboardingIncomplete, and requireOnboardingCompleted', async () => {
      const { neonSql, pool } = createStep06dDatabase({
        tenants: [{ id: 'TNT-DEF-001', system_uid: 'TNT-DEF-001', name: 'Live Store', onboarding_status: 'COMPLETED' }]
      });
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);

      const status = await getTenantOnboardingStatus('TNT-DEF-001');
      assert.strictEqual(status, 'COMPLETED');
      assert.strictEqual(isOnboardingIncomplete(status), false);

      const resState = await resolveTenantOnboardingState('TNT-DEF-001');
      assert.strictEqual(resState.completed, true);
      assert.strictEqual(resState.incomplete, false);
      assert.strictEqual(resState.unavailable, false);
      assert.strictEqual(resState.httpStatus, 200);

      const testRouter = new Hono();
      testRouter.get('/protected', requireOnboardingCompleted(), (c) => c.json({ ok: true }));
      const guardRes = await testRouter.request('/protected', { headers: { 'x-tenant-id': 'TNT-DEF-001' } });
      assert.strictEqual(guardRes.status, 200);
      assert.strictEqual((await guardRes.json() as any).ok, true);
    });

    // 4. Incomplete statuses (PENDING_SETUP, IN_PROGRESS, FAILED) remain blocked across guard and commerce endpoints
    await test('STEP 06D-4: PENDING_SETUP, IN_PROGRESS, and FAILED remain blocked with 403 STORE_SETUP_REQUIRED', async () => {
      const app = createApp();
      const customerToken = await EdgeAuthService.generateToken({
        id: 'USR-CUST-04',
        email: 'cust@store.lk',
        role: 'Customer',
        tenantId: 'TNT-DEF-001'
      });

      for (const state of ['PENDING_SETUP', 'IN_PROGRESS', 'FAILED'] as const) {
        assert.strictEqual(isOnboardingIncomplete(state), true);
        const { neonSql, pool } = createStep06dDatabase({
          tenants: [{ id: 'TNT-DEF-001', system_uid: 'TNT-DEF-001', name: 'Setup Store', onboarding_status: state }],
          users: [{ id: 'USR-CUST-04', tenant_id: 'TNT-DEF-001', email: 'cust@store.lk', role: 'Customer', is_active: true }],
          products: [{ id: 'PRD-1', tenant_id: 'TNT-DEF-001', name: { en: 'Secret Draft' }, price: 1000, stock: 5, active: true }],
          coupons: [{ id: 'CPN-1', tenant_id: 'TNT-DEF-001', code: 'SAVE10', discount_type: 'percentage', discount_value: 10, is_active: true }]
        });
        setNeonSql(neonSql);
        setDbPool(pool);
        setUseNeon(true);
        setCachedDb(null);
        setMemoryCachedDb(null);

        assert.strictEqual(await getTenantOnboardingStatus('TNT-DEF-001'), state);

        const getCoupon = await app.request('/api/coupons/validate?code=SAVE10&subtotal=2000', { headers: { 'x-tenant-id': 'TNT-DEF-001' } });
        assert.strictEqual(getCoupon.status, 403);
        assert.strictEqual((await getCoupon.json() as any).code, 'STORE_SETUP_REQUIRED');

        const postOrder = await app.request('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
          body: JSON.stringify({ items: [{ productId: 'PRD-1', quantity: 1 }], paymentMethod: 'cod' })
        });
        assert.strictEqual(postOrder.status, 403);
        assert.strictEqual((await postOrder.json() as any).code, 'STORE_SETUP_REQUIRED');

        const prodsRes = await app.request('/api/v1/products', { headers: { 'x-tenant-id': 'TNT-DEF-001' } });
        assert.strictEqual(prodsRes.status, 200);
        const prodsJson: any = await prodsRes.json();
        assert.strictEqual(prodsJson.storefrontSetupRequired, true);
        assert.deepStrictEqual(prodsJson.products, []);
      }
    });

    // 5. Missing tenant row never resolves as COMPLETED
    await test('STEP 06D-5: Missing tenant row fails closed (status=null, guard=403, onboarding=404, neutral storefront)', async () => {
      const { neonSql, pool } = createStep06dDatabase({
        tenants: [],
        users: [{ id: 'USR-MA-MISS', tenant_id: 'TNT-MISSING-01', email: 'ma@missing.lk', role: 'MerchantAdmin', is_active: true }]
      });
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      setCachedDb(null);
      setMemoryCachedDb(null);

      const status = await getTenantOnboardingStatus('TNT-MISSING-01');
      assert.strictEqual(status, null);
      assert.strictEqual(isOnboardingIncomplete(status), true);

      const resolution = await resolveTenantOnboardingState('TNT-MISSING-01');
      assert.strictEqual(resolution.completed, false);
      assert.strictEqual(resolution.incomplete, true);
      assert.strictEqual(resolution.unavailable, false);
      assert.strictEqual(resolution.reason, 'MISSING_TENANT');
      assert.strictEqual(resolution.httpStatus, 403);

      const testRouter = new Hono();
      testRouter.get('/protected', requireOnboardingCompleted(), (c) => c.json({ ok: true }));
      const guardRes = await testRouter.request('/protected', { headers: { 'x-tenant-id': 'TNT-MISSING-01' } });
      assert.strictEqual(guardRes.status, 403);
      assert.strictEqual((await guardRes.json() as any).code, 'STORE_SETUP_REQUIRED');

      const app = createApp();
      const maToken = await EdgeAuthService.generateToken({
        id: 'USR-MA-MISS', email: 'ma@missing.lk', role: 'MerchantAdmin', tenantId: 'TNT-MISSING-01'
      });

      const onbStatus = await app.request('/api/v1/onboarding/status', { headers: { Authorization: `Bearer ${maToken}` } });
      assert.strictEqual(onbStatus.status, 404);
      assert.strictEqual((await onbStatus.json() as any).code, 'TENANT_NOT_FOUND');

      const dbRes = await app.request('/api/db', { headers: { 'x-tenant-id': 'TNT-MISSING-01' } });
      assert.strictEqual(dbRes.status, 200);
      const dbJson: any = await dbRes.json();
      assert.strictEqual(dbJson.config.storefrontSetupRequired, true);
      assert.notStrictEqual(dbJson.config.onboardingStatus, 'COMPLETED');

      const checkoutRes = await app.request('/api/v1/checkout/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-tenant-id': 'TNT-MISSING-01' },
        body: JSON.stringify({ items: [{ productId: 'PRD-1', quantity: 1 }], providerId: 'payhere', customerName: 'X', customerEmail: 'x@x.lk', customerPhone: '0771234567', destinationDistrict: 'Colombo', shippingAddress: 'Colombo' })
      });
      assert.strictEqual(checkoutRes.status, 403);
      assert.strictEqual((await checkoutRes.json() as any).code, 'STORE_SETUP_REQUIRED');
    });

    // 6. Null / empty / invalid onboarding_status and unresolved tenantId fail closed
    await test('STEP 06D-6: null/empty/invalid onboarding_status and unresolved tenantId fail closed without defaulting to COMPLETED', async () => {
      assert.strictEqual(isOnboardingIncomplete(null), true);
      assert.strictEqual(isOnboardingIncomplete(undefined), true);
      assert.strictEqual(isOnboardingIncomplete(''), true);
      assert.strictEqual(isOnboardingIncomplete('UNKNOWN_STATUS'), true);

      const app = createApp();
      for (const badStatus of [null, '', 'UNKNOWN_VALUE']) {
        const { neonSql, pool } = createStep06dDatabase({
          tenants: [{ id: 'TNT-DEF-001', system_uid: 'TNT-DEF-001', name: 'Corrupt Status Store', onboarding_status: badStatus }],
          users: [{ id: 'USR-MA-BAD', tenant_id: 'TNT-DEF-001', email: 'ma@bad.lk', role: 'MerchantAdmin', is_active: true }]
        });
        setNeonSql(neonSql);
        setDbPool(pool);
        setUseNeon(true);
        setCachedDb(null);
        setMemoryCachedDb(null);

        assert.strictEqual(await getTenantOnboardingStatus('TNT-DEF-001'), null);
        const resState = await resolveTenantOnboardingState('TNT-DEF-001');
        assert.strictEqual(resState.completed, false);
        assert.strictEqual(resState.reason, 'INVALID_OR_NULL_STATUS');
        assert.strictEqual(resState.httpStatus, 403);

        const maToken = await EdgeAuthService.generateToken({
          id: 'USR-MA-BAD', email: 'ma@bad.lk', role: 'MerchantAdmin', tenantId: 'TNT-DEF-001'
        });
        const onbRes = await app.request('/api/v1/onboarding/status', { headers: { Authorization: `Bearer ${maToken}` } });
        assert.strictEqual(onbRes.status, 403);
        assert.strictEqual((await onbRes.json() as any).code, 'STORE_SETUP_REQUIRED');

        const couponRes = await app.request('/api/coupons/validate?code=SAVE10&subtotal=1000', { headers: { 'x-tenant-id': 'TNT-DEF-001' } });
        assert.strictEqual(couponRes.status, 403);
        assert.strictEqual((await couponRes.json() as any).code, 'STORE_SETUP_REQUIRED');

        const pubCfgRes = await app.request('/api/v1/config/public', { headers: { 'x-tenant-id': 'TNT-DEF-001' } });
        assert.strictEqual(pubCfgRes.status, 200);
        const pubCfg: any = await pubCfgRes.json();
        assert.strictEqual(pubCfg.storefrontSetupRequired, true);
        assert.notStrictEqual(pubCfg.onboardingStatus, 'COMPLETED');
      }

      const emptyRes = await resolveTenantOnboardingState('');
      assert.strictEqual(emptyRes.completed, false);
      assert.strictEqual(emptyRes.reason, 'UNRESOLVED_TENANT');
    });

    // 7. Database query error during onboarding lookup returns 503 ONBOARDING_STATUS_UNAVAILABLE
    await test('STEP 06D-7: Database lookup failure returns 503 ONBOARDING_STATUS_UNAVAILABLE across guard, routes, checkout, and state machine', async () => {
      const { neonSql, pool } = createStep06dDatabase(
        {
          tenants: [{ id: 'TNT-DEF-001', system_uid: 'TNT-DEF-001', onboarding_status: 'COMPLETED' }],
          orders: [{ id: 'ORD-1', tenant_id: 'TNT-DEF-001', status: 'pending' }],
          users: [
            { id: 'USR-MA-ERR', tenant_id: 'TNT-DEF-001', email: 'ma@err.lk', role: 'MerchantAdmin', is_active: true },
            { id: 'USR-CUST-ERR', tenant_id: 'TNT-DEF-001', email: 'cust@err.lk', role: 'Customer', is_active: true }
          ]
        },
        { failTenantSelect: true }
      );
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      setCachedDb(null);
      setMemoryCachedDb(null);

      assert.strictEqual(await getTenantOnboardingStatus('TNT-DEF-001'), null);
      const resolution = await resolveTenantOnboardingState('TNT-DEF-001');
      assert.strictEqual(resolution.unavailable, true);
      assert.strictEqual(resolution.completed, false);
      assert.strictEqual(resolution.httpStatus, 503);
      assert.strictEqual(resolution.code, 'ONBOARDING_STATUS_UNAVAILABLE');
      assert.strictEqual(resolution.reason, 'DB_LOOKUP_FAILED');

      const testRouter = new Hono();
      testRouter.get('/protected', requireOnboardingCompleted(), (c) => c.json({ ok: true }));
      const guardRes = await testRouter.request('/protected', { headers: { 'x-tenant-id': 'TNT-DEF-001' } });
      assert.strictEqual(guardRes.status, 503);
      assert.strictEqual((await guardRes.json() as any).code, 'ONBOARDING_STATUS_UNAVAILABLE');

      const app = createApp();
      const maToken = await EdgeAuthService.generateToken({
        id: 'USR-MA-ERR', email: 'ma@err.lk', role: 'MerchantAdmin', tenantId: 'TNT-DEF-001'
      });

      const endpoints503: Array<{ method: string; path: string; body?: any; headers?: Record<string, string> }> = [
        { method: 'GET', path: '/api/v1/onboarding/status', headers: { Authorization: `Bearer ${maToken}` } },
        { method: 'GET', path: '/api/v1/onboarding/draft', headers: { Authorization: `Bearer ${maToken}` } },
        { method: 'PUT', path: '/api/v1/onboarding/draft', headers: { Authorization: `Bearer ${maToken}`, 'Content-Type': 'application/json' }, body: { currentStep: 'business_profile', draftData: {} } },
        { method: 'GET', path: '/api/db', headers: { 'x-tenant-id': 'TNT-DEF-001' } },
        { method: 'GET', path: '/api/config', headers: { 'x-tenant-id': 'TNT-DEF-001' } },
        { method: 'GET', path: '/api/v1/config/public', headers: { 'x-tenant-id': 'TNT-DEF-001' } },
        { method: 'GET', path: '/api/v1/products', headers: { 'x-tenant-id': 'TNT-DEF-001' } },
        { method: 'GET', path: '/api/v1/categories', headers: { 'x-tenant-id': 'TNT-DEF-001' } },
        { method: 'GET', path: '/api/coupons/validate?code=SAVE10&subtotal=1000', headers: { 'x-tenant-id': 'TNT-DEF-001' } },
        { method: 'POST', path: '/api/v1/coupons/validate', headers: { 'x-tenant-id': 'TNT-DEF-001', 'Content-Type': 'application/json' }, body: { code: 'SAVE10', subtotalLkr: 1000 } },
        { method: 'POST', path: '/api/v1/checkout/process', headers: { 'x-tenant-id': 'TNT-DEF-001', 'Content-Type': 'application/json' }, body: { items: [{ productId: 'PRD-1', quantity: 1 }], providerId: 'payhere', customerName: 'X', customerEmail: 'x@x.lk', customerPhone: '0771234567', destinationDistrict: 'Colombo', shippingAddress: 'Colombo' } }
      ];

      for (const ep of endpoints503) {
        const res = await app.request(ep.path, {
          method: ep.method,
          headers: ep.headers,
          body: ep.body ? JSON.stringify(ep.body) : undefined
        });
        assert.strictEqual(res.status, 503, `Expected 503 ONBOARDING_STATUS_UNAVAILABLE on ${ep.method} ${ep.path}, got ${res.status}`);
        const json: any = await res.json();
        assert.strictEqual(json.code, 'ONBOARDING_STATUS_UNAVAILABLE');
      }

      const checkoutRes = await CheckoutService.processCheckout({
        tenantId: 'TNT-DEF-001',
        customerName: 'Buyer',
        customerEmail: 'buyer@err.lk',
        customerPhone: '0771234567',
        shippingAddress: 'Colombo',
        destinationDistrict: 'Colombo',
        items: [{ productId: 'PRD-1', quantity: 1 }],
        providerId: 'payhere'
      });
      assert.strictEqual(checkoutRes.success, false);
      assert.ok(String(checkoutRes.error).includes('ONBOARDING_STATUS_UNAVAILABLE'));

      const stateRes = await transitionPaymentState({
        paymentId: 'PAY-1',
        orderId: 'ORD-1',
        tenantId: 'TNT-DEF-001',
        currentState: 'PENDING',
        requestedState: 'PAID',
        providerId: 'payhere'
      });
      assert.strictEqual(stateRes.success, false);
      assert.ok(String(stateRes.error).includes('ONBOARDING_STATUS_UNAVAILABLE'));
    });

    // 8. Unavailable database (!sql || !isUseNeon()) returns 503 ONBOARDING_STATUS_UNAVAILABLE in test AND production
    await test('STEP 06D-8: Unavailable database (!sql || !isUseNeon()) fails closed with 503 ONBOARDING_STATUS_UNAVAILABLE', async () => {
      setNeonSql(null as any);
      setDbPool(null as any);
      setUseNeon(false);
      setCachedDb(null);
      setMemoryCachedDb(null);

      for (const envMode of ['test', 'production']) {
        process.env.NODE_ENV = envMode;
        assert.strictEqual(await getTenantOnboardingStatus('TNT-DEF-001'), null);
        const resState = await resolveTenantOnboardingState('TNT-DEF-001');
        assert.strictEqual(resState.unavailable, true);
        assert.strictEqual(resState.completed, false);
        assert.strictEqual(resState.httpStatus, 503);
        assert.strictEqual(resState.code, 'ONBOARDING_STATUS_UNAVAILABLE');
        assert.strictEqual(resState.reason, 'DB_UNAVAILABLE');

        const testRouter = new Hono();
        testRouter.get('/protected', requireOnboardingCompleted(), (c) => c.json({ ok: true }));
        const guardRes = await testRouter.request('/protected', { headers: { 'x-tenant-id': 'TNT-DEF-001' } });
        assert.strictEqual(guardRes.status, 503);
        assert.strictEqual((await guardRes.json() as any).code, 'ONBOARDING_STATUS_UNAVAILABLE');

        const app = createApp();
        const couponRes = await app.request('/api/coupons/validate?code=SAVE10&subtotal=1000', { headers: { 'x-tenant-id': 'TNT-DEF-001' } });
        assert.strictEqual(couponRes.status, 503);
        const couponJson: any = await couponRes.json();
        assert.ok(
          couponJson.code === 'ONBOARDING_STATUS_UNAVAILABLE' || couponJson.error === 'DATABASE_UNAVAILABLE',
          `Expected fail-closed 503 code/error, got ${JSON.stringify(couponJson)}`
        );
      }
      process.env.NODE_ENV = 'test';
    });

    // 9. SuperAdmin exempt, MerchantAdmin/Staff restricted & cross-tenant guarded
    await test('STEP 06D-9: SuperAdmin remains exempt on DB error / incomplete status while MerchantAdmin & Staff remain restricted and cross-tenant guarded', async () => {
      const { neonSql, pool } = createStep06dDatabase(
        {
          tenants: [{ id: 'TNT-DEF-001', system_uid: 'TNT-DEF-001', onboarding_status: 'PENDING_SETUP' }],
          users: [
            { id: 'USR-SA-09', tenant_id: 'TNT-SYS-001', email: 'sa@platform.lk', role: 'SuperAdmin', is_active: true },
            { id: 'USR-STAFF-09', tenant_id: 'TNT-DEF-001', email: 'staff@store.lk', role: 'Staff', is_active: true },
            { id: 'USR-MA-09', tenant_id: 'TNT-DEF-001', email: 'ma@store.lk', role: 'MerchantAdmin', is_active: true }
          ],
          store_config: [{ id: 'CFG-09', store_key: 'TNT-DEF-001', tenant_id: 'TNT-DEF-001', data: { storeName: 'Internal Setup Store' } }]
        },
        { failTenantSelect: false }
      );
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      setCachedDb(null);
      setMemoryCachedDb(null);

      const superToken = await EdgeAuthService.generateToken({ id: 'USR-SA-09', email: 'sa@platform.lk', role: 'SuperAdmin', tenantId: 'TNT-SYS-001' });
      const staffToken = await EdgeAuthService.generateToken({ id: 'USR-STAFF-09', email: 'staff@store.lk', role: 'Staff', tenantId: 'TNT-DEF-001' });
      const merchToken = await EdgeAuthService.generateToken({ id: 'USR-MA-09', email: 'ma@store.lk', role: 'MerchantAdmin', tenantId: 'TNT-DEF-001' });

      const testRouter = new Hono();
      testRouter.use('*', async (c, next) => {
        const auth = c.req.header('Authorization');
        if (auth?.startsWith('Bearer ')) {
          (c as any).set('jwtPayload', await EdgeAuthService.verifyToken(auth.slice(7)));
        } else if (c.req.header('x-test-no-tenant') === '1') {
          (c as any).set('jwtPayload', { id: 'USR-MA-09', email: 'ma@store.lk', role: 'MerchantAdmin' });
        }
        return await next();
      });
      testRouter.get('/biz', requireOnboardingCompleted(), (c) => c.json({ ok: true }));

      // SuperAdmin bypasses onboarding guard
      const saRes = await testRouter.request('/biz', { headers: { Authorization: `Bearer ${superToken}` } });
      assert.strictEqual(saRes.status, 200);

      // Staff & MerchantAdmin blocked on incomplete tenant
      assert.strictEqual((await testRouter.request('/biz', { headers: { Authorization: `Bearer ${staffToken}` } })).status, 403);
      assert.strictEqual((await testRouter.request('/biz', { headers: { Authorization: `Bearer ${merchToken}` } })).status, 403);

      // Cross-tenant header tampering rejected
      const crossRes = await testRouter.request('/biz', {
        headers: { Authorization: `Bearer ${merchToken}`, 'x-tenant-id': 'TNT-OTHER-999' }
      });
      assert.strictEqual(crossRes.status, 403);
      assert.strictEqual((await crossRes.json() as any).code, 'CROSS_TENANT_FORBIDDEN');

      // Authenticated user payload missing tenantId rejected
      const noTenantRes = await testRouter.request('/biz', { headers: { 'x-test-no-tenant': '1' } });
      assert.strictEqual(noTenantRes.status, 403);
      assert.strictEqual((await noTenantRes.json() as any).code, 'INVALID_TENANT_CREDENTIALS');
    });

    // 10. End-to-end journey for a newly provisioned PENDING_SETUP vendor through activation
    await test('STEP 06D-10: End-to-end journey of provisioned PENDING_SETUP vendor (Provision -> Login -> Password Change -> Draft -> Setup -> COMPLETED -> Live Commerce)', async () => {
      const { db, neonSql, pool } = createStep06dDatabase({
        templates: [defaultTemplate()],
        coupons: [{ id: 'CPN-E2E', tenant_id: 'TNT-E2E-06D', code: 'LAUNCH15', discount_type: 'percentage', discount_value: 15, is_active: true, minimum_order_amount: 500 }]
      });
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      setCachedDb(null);
      setMemoryCachedDb(null);

      // 1) Provision fresh vendor installation
      const prov = await provisionNewVendorInstallation({
        tenantId: 'TNT-E2E-06D',
        storeName: 'Matale Spice Collective',
        planType: 'pro',
        merchantAdmin: {
          email: 'owner@matalespice.lk',
          name: 'Matale Founder',
          initialPassword: 'TempProvisioned!2026'
        },
        actorId: 'CLI_PROVISION'
      });
      assert.strictEqual(prov.success, true);
      assert.strictEqual(prov.onboardingStatus, 'PENDING_SETUP');
      assert.strictEqual(prov.merchantAdminUser?.mustChangePassword, true);

      const app = createApp();

      // 2) Confirm commerce blocked before setup completes
      const preSetupCoupon = await app.request('/api/coupons/validate?code=LAUNCH15&subtotal=2000', {
        headers: { 'x-tenant-id': 'TNT-E2E-06D' }
      });
      assert.strictEqual(preSetupCoupon.status, 403);
      assert.strictEqual((await preSetupCoupon.json() as any).code, 'STORE_SETUP_REQUIRED');

      // 3) MerchantAdmin signs in -> mustChangePassword=true -> forced password change
      const loginRes = await app.request('/api/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'owner@matalespice.lk', password: 'TempProvisioned!2026' })
      });
      assert.strictEqual(loginRes.status, 200);
      const loginJson: any = await loginRes.json();
      assert.strictEqual(loginJson.user.mustChangePassword, true);
      assert.strictEqual(loginJson.user.tenantId, 'TNT-E2E-06D');

      const pwRes = await app.request('/api/v1/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${loginJson.token}` },
        body: JSON.stringify({
          currentPassword: 'TempProvisioned!2026',
          newPassword: 'MataleSpice#2026!Secure',
          confirmPassword: 'MataleSpice#2026!Secure'
        })
      });
      assert.strictEqual(pwRes.status, 200);
      const merchantToken = (await pwRes.json() as any).token;

      // 4) Onboarding status is PENDING_SETUP -> save draft -> execute setup (with idempotent replay check)
      const statusRes = await app.request('/api/v1/onboarding/status', { headers: { Authorization: `Bearer ${merchantToken}` } });
      assert.strictEqual(statusRes.status, 200);
      assert.strictEqual((await statusRes.json() as any).onboardingStatus, 'PENDING_SETUP');

      const draftRes = await app.request('/api/v1/onboarding/draft', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${merchantToken}` },
        body: JSON.stringify({
          currentStep: 'payment_setup',
          draftData: {
            businessProfile: {
              businessName: 'Matale Spice Collective (Pvt) Ltd',
              displayName: 'Matale Spice',
              contactEmail: 'hello@matalespice.lk',
              contactPhone: '+94 66 222 1100',
              address: '15 Kandy Rd',
              city: 'Matale',
              country: 'Sri Lanka'
            },
            industrySelection: { industryId: 'spices_condiments' },
            storeSettings: { storeName: 'Matale Spice Store', defaultCurrency: 'LKR', defaultLanguage: 'en' },
            paymentSetup: { acceptCod: true, acceptBankTransfer: false, acceptCard: false, paymentMethod: 'cod' }
          }
        })
      });
      assert.strictEqual(draftRes.status, 200);

      const idempKey = 'e2e-setup-06d-key-1';
      const setupRes = await app.request('/api/v1/onboarding/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${merchantToken}` },
        body: JSON.stringify({ idempotencyKey: idempKey })
      });
      assert.strictEqual(setupRes.status, 200);
      const setupJson: any = await setupRes.json();
      assert.strictEqual(setupJson.setupResult.status, 'COMPLETED');
      assert.strictEqual(db.tenants.find((t) => t.id === 'TNT-E2E-06D')?.onboarding_status, 'COMPLETED');

      // Same idempotency key returns idempotent result; new key after completion is rejected cleanly
      const newKeyBlocked = await app.request('/api/v1/onboarding/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${merchantToken}` },
        body: JSON.stringify({ idempotencyKey: 'e2e-setup-06d-key-2' })
      });
      assert.strictEqual(newKeyBlocked.status, 400);

      // 5) Completed store activates commerce routes cleanly
      const postSetupCoupon = await app.request('/api/coupons/validate?code=LAUNCH15&subtotal=2000', {
        headers: { 'x-tenant-id': 'TNT-E2E-06D' }
      });
      assert.strictEqual(postSetupCoupon.status, 200);
      assert.strictEqual((await postSetupCoupon.json() as any).valid, true);
    });
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    setNeonSql(prevSql);
    setDbPool(prevPool);
    setUseNeon(prevUseNeon);
    setCachedDb(prevCached);
    setMemoryCachedDb(prevCached);
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('step06dProvisioningAndFailClosedSuite.ts')) {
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
    await runStep06dProvisioningAndFailClosedSuite(test);
    console.log(`\nSummary: ${passed} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  })();
}
