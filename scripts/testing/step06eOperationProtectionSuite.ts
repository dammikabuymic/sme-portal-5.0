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
  setCachedDb,
  setMemoryCachedDb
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
  processEligibleReceiptCleanups,
  processExpiredOrphanUploads
} from '../../src/server/services/receiptRetentionService';
import { resolveAndFetchProtectedReceipt } from '../../src/server/services/receiptProxyService';
import { OrderRepository } from '../../src/server/database/repositories/orderRepository';
import { CatalogRepository } from '../../src/server/database/repositories/catalogRepository';
import { CategoryRepository } from '../../src/server/database/repositories/categoryRepository';
import { CustomerRepository } from '../../src/server/database/repositories/customerRepository';
import { StaffRepository } from '../../src/server/database/repositories/staffRepository';
import { submitReturnRequestService, updateReturnRequestService } from '../../src/server/services/returnsService';
import { IndustrySeedService } from '../../src/server/services/industrySeedService';

interface Step06eSeed {
  tenants?: any[];
  users?: any[];
  products?: any[];
  categories?: any[];
  coupons?: any[];
  referral_promoters?: any[];
  promotion_events?: any[];
  orders?: any[];
  payments?: any[];
  bank_slips?: any[];
  pending_uploads?: any[];
  receipt_cleanup_queue?: any[];
  customers?: any[];
  return_requests?: any[];
  contact_inquiries?: any[];
  staff?: any[];
  store_config?: any[];
  system_configuration?: any[];
  site_templates?: any[];
  industries?: any[];
  industry_seed_templates?: any[];
  tenant_onboarding_drafts?: any[];
}

function defaultSpiceTemplate() {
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

function createStep06eDatabase(
  seed: Step06eSeed = {},
  options: { failTenantSelect?: boolean } = {}
) {
  const db: Record<string, any[]> = {
    tenants: JSON.parse(JSON.stringify(seed.tenants || [])),
    users: JSON.parse(JSON.stringify(seed.users || [])),
    user_password_history: [],
    industry_seed_templates: JSON.parse(JSON.stringify(seed.industry_seed_templates || [defaultSpiceTemplate()])),
    industry_seed_batches: [],
    industries: JSON.parse(JSON.stringify(seed.industries || [
      { industry_id: 'spices_condiments', is_active: true, tenant_id: 'TNT-DEF-001' }
    ])),
    tenant_onboarding_drafts: JSON.parse(JSON.stringify(seed.tenant_onboarding_drafts || [])),
    store_initial_setup_runs: [],
    store_initial_setup_attempts: [],
    store_config: JSON.parse(JSON.stringify(seed.store_config || [])),
    system_configuration: JSON.parse(JSON.stringify(seed.system_configuration || [])),
    site_templates: JSON.parse(JSON.stringify(seed.site_templates || [
      { id: 'TPL-EMERALD', template_id: 'emerald', template_number: 1, template_name: 'Emerald', template_ref: 'REF #01', base_layout: 'emerald', is_active: true }
    ])),
    products: JSON.parse(JSON.stringify(seed.products || [])),
    categories: JSON.parse(JSON.stringify(seed.categories || [])),
    coupons: JSON.parse(JSON.stringify(seed.coupons || [])),
    referral_promoters: JSON.parse(JSON.stringify(seed.referral_promoters || [])),
    promotion_events: JSON.parse(JSON.stringify(seed.promotion_events || [])),
    orders: JSON.parse(JSON.stringify(seed.orders || [])),
    order_items: [],
    payments: JSON.parse(JSON.stringify(seed.payments || [])),
    payment_audit_logs: [],
    bank_slips: JSON.parse(JSON.stringify(seed.bank_slips || [])),
    pending_uploads: JSON.parse(JSON.stringify(seed.pending_uploads || [])),
    receipt_cleanup_queue: JSON.parse(JSON.stringify(seed.receipt_cleanup_queue || [])),
    inventory_reservations: [],
    customers: JSON.parse(JSON.stringify(seed.customers || [])),
    return_requests: JSON.parse(JSON.stringify(seed.return_requests || [])),
    contact_inquiries: JSON.parse(JSON.stringify(seed.contact_inquiries || [])),
    staff: JSON.parse(JSON.stringify(seed.staff || [])),
    audit_logs: [],
    glossary: []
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

    // tenants
    if (/FROM tenants/i.test(text) && /^SELECT/i.test(text)) {
      if (options.failTenantSelect) {
        throw new Error('ECONNRESET: Simulated Neon PostgreSQL lookup failure on tenants');
      }
      if (!params || params.length === 0) {
        return JSON.parse(JSON.stringify(table('tenants')));
      }
      const rows = table('tenants').filter((t) =>
        params.includes(t.id) || params.includes(t.system_uid)
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO tenants/i.test(text)) {
      const tenants = table('tenants');
      if (text.includes('Platform Operations Host') || params[0] === 'TNT-SYS-001') {
        const [systemUid, id] = params;
        if (tenants.find((t) => t.id === id)) return [];
        const row = { system_uid: systemUid, id, name: 'Platform Operations Host', onboarding_status: 'COMPLETED' };
        tenants.push(row);
        return [JSON.parse(JSON.stringify(row))];
      }
      if (text.includes("'PENDING_SETUP'")) {
        const [systemUid, id, name, planType] = params;
        if (tenants.find((t) => t.id === id)) return [];
        const row = { system_uid: systemUid, id, name, plan_type: planType, onboarding_status: 'PENDING_SETUP' };
        tenants.push(row);
        return [JSON.parse(JSON.stringify(row))];
      }
      return [];
    }

    // users
    if (/^SELECT is_active FROM users/i.test(text)) {
      const u = table('users').find((r) => r.id === params[0]);
      return u ? [{ is_active: u.is_active !== false }] : [];
    }
    if (/^SELECT .+ FROM users/i.test(text)) {
      if (params.length === 0) return JSON.parse(JSON.stringify(table('users')));
      const key = String(params[0] || '').toLowerCase().trim();
      const rows = table('users').filter((u) =>
        String(u.email || '').toLowerCase().trim() === key || u.id === params[0] || u.tenant_id === params[0]
      );
      return JSON.parse(JSON.stringify(rows));
    }
    if (/^INSERT INTO users/i.test(text)) {
      const [id, tenantId, email, name, passwordHash, mustChangePassword, expiresAt] = params;
      const users = table('users');
      const normEmail = String(email || '').toLowerCase().trim();
      if (users.find((u) => String(u.email || '').toLowerCase().trim() === normEmail)) return [];
      const row = {
        id,
        tenant_id: tenantId,
        email: normEmail,
        name,
        role: 'MerchantAdmin',
        password_hash: passwordHash,
        must_change_password: Boolean(mustChangePassword),
        password_expires_at: expiresAt,
        is_active: true
      };
      users.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }
    if (/^UPDATE users/i.test(text)) {
      const users = table('users');
      if (text.includes('failed_login_attempts = 0')) {
        const target = users.find((u) => u.id === params[0]);
        if (target) {
          target.failed_login_attempts = 0;
          target.locked_until = null;
        }
      } else if (params.length > 0) {
        const target = users.find((u) => u.id === params[params.length - 1] || u.id === params[0]);
        if (target && text.includes('SET name =')) {
          target.name = params[0] ?? target.name;
        }
      }
      return [];
    }
    if (/^DELETE FROM users/i.test(text)) {
      const idx = table('users').findIndex((u) => u.id === params[0]);
      if (idx >= 0) table('users').splice(idx, 1);
      return [];
    }

    // industry_seed_templates & drafts
    if (/FROM industry_seed_templates/i.test(text) && /^SELECT/i.test(text)) {
      if (params.length > 0) {
        return JSON.parse(JSON.stringify(table('industry_seed_templates').filter((t) => t.industry_id === params[0] || t.id === params[0])));
      }
      return JSON.parse(JSON.stringify(table('industry_seed_templates')));
    }
    if (/FROM tenant_onboarding_drafts/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('tenant_onboarding_drafts').filter((d) => params.includes(d.tenant_id)).slice(0, 1)));
    }
    if (/^INSERT INTO tenant_onboarding_drafts/i.test(text)) {
      const [tenantId, draftJson, currentStep] = params;
      const drafts = table('tenant_onboarding_drafts');
      const parsed = typeof draftJson === 'string' ? JSON.parse(draftJson) : draftJson;
      const existing = drafts.find((d) => d.tenant_id === tenantId);
      if (existing) {
        existing.draft_data = parsed;
        existing.current_step = currentStep;
      } else {
        drafts.push({ tenant_id: tenantId, draft_data: parsed, current_step: currentStep });
      }
      return [];
    }

    // store_config & system_configuration & site_templates
    if (/FROM store_config\b/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('store_config')));
    }
    if (/^(INSERT INTO|UPDATE) store_config\b/i.test(text)) {
      return [];
    }
    if (/FROM system_configuration/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('system_configuration')));
    }
    if (/^(INSERT INTO|UPDATE) system_configuration/i.test(text)) {
      return [];
    }
    if (/FROM site_templates/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('site_templates')));
    }
    if (/^(INSERT INTO|UPDATE) site_templates/i.test(text)) {
      return [];
    }
    if (/FROM industries/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('industries')));
    }
    if (/^(INSERT INTO|UPDATE) industries/i.test(text)) {
      return [];
    }

    // products & categories
    if (/^SELECT COUNT/i.test(text) && /FROM products/i.test(text)) {
      const rows = table('products').filter((p) => !params[0] || p.tenant_id === params[0]);
      return [{ count: rows.length, total: String(rows.length) }];
    }
    if (/FROM products/i.test(text) && /^SELECT/i.test(text)) {
      const prods = table('products');
      if (text.includes('WHERE id =')) return JSON.parse(JSON.stringify(prods.filter((p) => p.id === params[0])));
      return JSON.parse(JSON.stringify(prods.filter((p) => !params[0] || p.tenant_id === params[0])));
    }
    if (/^INSERT INTO products/i.test(text)) {
      const id = params[0];
      const existingIdx = table('products').findIndex((p) => p.id === id);
      const row = {
        id,
        sku: params[2],
        name: params[3],
        price: Number(params[5] ?? 100),
        stock: Number(params[7] ?? 10),
        category_id: params[8],
        tenant_id: params.find((v) => typeof v === 'string' && v.startsWith('TNT-')) || 'TNT-DEF-001',
        active: true
      };
      if (existingIdx >= 0) table('products')[existingIdx] = row;
      else table('products').push(row);
      return [JSON.parse(JSON.stringify(row))];
    }
    if (/^UPDATE products/i.test(text)) {
      const target = table('products').find((p) => params.includes(p.id));
      if (target) {
        if (text.includes('stock = stock +')) {
          target.stock = Number(target.stock || 0) + Number(params[0] || 0);
        } else if (typeof params[1] === 'number') {
          target.price = params[1];
        }
      }
      return [];
    }
    if (/^DELETE FROM products/i.test(text)) {
      const idx = table('products').findIndex((p) => p.id === params[0]);
      if (idx >= 0) table('products').splice(idx, 1);
      return [];
    }

    if (/FROM categories/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('categories')));
    }
    if (/^INSERT INTO categories/i.test(text)) {
      const row = {
        id: params[0],
        name: params[2],
        tenant_id: params.find((v) => typeof v === 'string' && v.startsWith('TNT-')) || 'TNT-DEF-001'
      };
      table('categories').push(row);
      return [JSON.parse(JSON.stringify(row))];
    }
    if (/^DELETE FROM categories/i.test(text)) {
      const idx = table('categories').findIndex((c) => c.id === params[0]);
      if (idx >= 0) table('categories').splice(idx, 1);
      return [];
    }

    // coupons, promoters, promotion_events
    if (/FROM coupons/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('coupons').filter((c) => !params[0] || c.tenant_id === params[0] || c.code === params[0])));
    }
    if (/^INSERT INTO coupons/i.test(text)) {
      table('coupons').push({ id: params[0], code: params[2], tenant_id: params.find((v) => typeof v === 'string' && v.startsWith('TNT-')) || 'TNT-DEF-001', is_active: true });
      return [];
    }
    if (/^DELETE FROM coupons/i.test(text)) return [];
    if (/FROM referral_promoters/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('referral_promoters')));
    }
    if (/^INSERT INTO referral_promoters/i.test(text)) {
      table('referral_promoters').push({ id: params[0], tenant_id: params[2], name: params[3], referral_code: params[6], is_active: true });
      return [];
    }
    if (/^DELETE FROM referral_promoters/i.test(text)) return [];
    if (/FROM promotion_events/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('promotion_events')));
    }
    if (/^INSERT INTO promotion_events/i.test(text)) {
      table('promotion_events').push({ id: params[0], tenant_id: params[2] });
      return [];
    }

    // orders, bank_slips, payments, pending_uploads
    if (/^SELECT COUNT\(\*\)/i.test(text) && /FROM orders/i.test(text)) {
      return [{ total: String(table('orders').length), count: table('orders').length }];
    }
    if (/FROM orders/i.test(text) && /^SELECT/i.test(text)) {
      const orders = table('orders');
      if (text.includes('WHERE (id =') || text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(orders.filter((o) => o.id === params[0] || o.custom_id === params[0])));
      }
      return JSON.parse(JSON.stringify(orders));
    }
    if (/^UPDATE orders/i.test(text)) {
      const target = table('orders').find((o) => params.includes(o.id));
      if (target) {
        if (text.includes('SET payment_status =')) target.payment_status = 'VERIFIED';
        if (text.includes("payment_status = 'REJECTED'") || params.includes('REJECTED')) target.payment_status = 'REJECTED';
        if (text.includes('SET status =')) target.status = params[0] || target.status;
      }
      return [];
    }

    if (/FROM bank_slips/i.test(text) && /^SELECT/i.test(text)) {
      const slips = table('bank_slips');
      if (text.includes('WHERE id =')) return JSON.parse(JSON.stringify(slips.filter((s) => s.id === params[0])));
      if (text.includes('WHERE order_id =')) return JSON.parse(JSON.stringify(slips.filter((s) => s.order_id === params[0])));
      if (text.includes('WHERE slip_url =')) return JSON.parse(JSON.stringify(slips.filter((s) => s.slip_url === params[0])));
      if (text.includes('WHERE cloudinary_public_id =')) return JSON.parse(JSON.stringify(slips.filter((s) => s.cloudinary_public_id === params[0])));
      return JSON.parse(JSON.stringify(slips));
    }
    if (/^INSERT INTO bank_slips/i.test(text)) {
      table('bank_slips').push({ id: params[0], order_id: params[4], status: 'SUBMITTED', tenant_id: params[6] });
      return [{ id: params[0] }];
    }
    if (/^UPDATE bank_slips/i.test(text)) {
      const target = table('bank_slips').find((s) => params.includes(s.id) || params.includes(s.order_id));
      if (target) {
        if (text.includes('SET retention_hold =')) target.retention_hold = Boolean(params[0]);
        if (text.includes("status = 'VERIFIED'")) target.status = 'VERIFIED';
        if (text.includes("status = 'REJECTED'")) target.status = 'REJECTED';
      }
      return [];
    }

    if (/FROM payments/i.test(text) && /^SELECT/i.test(text)) {
      return JSON.parse(JSON.stringify(table('payments').filter((p) => !params[0] || p.order_id === params[0] || p.id === params[0])));
    }
    if (/^(INSERT INTO|UPDATE) payments/i.test(text)) {
      return [];
    }
    if (/^INSERT INTO pending_uploads/i.test(text)) {
      const row = { id: params[0], user_id: params[1], order_id: params[2], cloudinary_public_id: params[3], resource_type: params[4], status: 'PENDING' };
      table('pending_uploads').push(row);
      return [row];
    }
    if (/^(UPDATE|SELECT) .*pending_uploads/i.test(text)) {
      return [];
    }
    if (/payment_audit_logs/i.test(text)) return [];

    // customers
    if (/^SELECT COUNT/i.test(text) && /FROM customers/i.test(text)) {
      const rows = table('customers').filter((c) => !params[0] || c.tenant_id === params[0]);
      return [{ count: rows.length }];
    }
    if (/FROM customers/i.test(text) && /^SELECT/i.test(text)) {
      const custs = table('customers');
      if (text.includes('WHERE id =')) return JSON.parse(JSON.stringify(custs.filter((c) => c.id === params[0])));
      return JSON.parse(JSON.stringify(custs.filter((c) => !params[0] || c.tenant_id === params[0])));
    }
    if (/^INSERT INTO customers/i.test(text)) {
      const row = { id: params[0], name: params[1], email: params[4], tenant_id: params[15] || 'TNT-DEF-001', is_blacklisted: Boolean(params[14]) };
      const idx = table('customers').findIndex((c) => c.id === row.id);
      if (idx >= 0) table('customers')[idx] = row;
      else table('customers').push(row);
      return [row];
    }
    if (/^UPDATE customers/i.test(text)) {
      const target = table('customers').find((c) => params.includes(c.id));
      if (target) {
        target.is_blacklisted = Boolean(params[0]);
        if (typeof params[1] === 'number') target.risk_score = params[1];
      }
      return [];
    }
    if (/^DELETE FROM customers/i.test(text)) {
      const idx = table('customers').findIndex((c) => c.id === params[0]);
      if (idx >= 0) table('customers').splice(idx, 1);
      return [];
    }

    // return_requests
    if (/FROM return_requests/i.test(text) && /^SELECT/i.test(text)) {
      const rows = table('return_requests');
      if (text.includes('WHERE id =')) return JSON.parse(JSON.stringify(rows.filter((r) => r.id === params[0])));
      if (text.includes('WHERE tenant_id =')) return JSON.parse(JSON.stringify(rows.filter((r) => r.tenant_id === params[0])));
      return JSON.parse(JSON.stringify(rows));
    }
    if (/^INSERT INTO return_requests/i.test(text)) {
      const row = {
        id: params[0], order_id: params[1], customer_email: params[2], customer_name: params[3],
        items: params[4], reason: params[5], status: 'requested', is_restocked: false, tenant_id: params[9]
      };
      table('return_requests').push(row);
      return [row];
    }
    if (/^UPDATE return_requests/i.test(text)) {
      const target = table('return_requests').find((r) => r.id === params[params.length - 1]);
      if (target) {
        target.status = params[0];
        target.is_restocked = Boolean(params[4]);
      }
      return [];
    }

    // contact_inquiries
    if (/FROM contact_inquiries/i.test(text) && /^SELECT/i.test(text)) {
      const rows = table('contact_inquiries');
      if (text.includes('WHERE id =')) return JSON.parse(JSON.stringify(rows.filter((i) => i.id === params[0])));
      if (text.includes('WHERE tenant_id =')) return JSON.parse(JSON.stringify(rows.filter((i) => i.tenant_id === params[0])));
      return JSON.parse(JSON.stringify(rows));
    }
    if (/^INSERT INTO contact_inquiries/i.test(text)) {
      const row = { id: params[0], name: params[1], email: params[2], subject: params[4], message: params[5], status: params[6], tenant_id: params[7] };
      table('contact_inquiries').push(row);
      return [row];
    }
    if (/^UPDATE contact_inquiries/i.test(text)) {
      const target = table('contact_inquiries').find((i) => i.id === params[params.length - 1]);
      if (target) target.status = params[0];
      return [];
    }

    // staff
    if (/^SELECT COUNT/i.test(text) && /FROM staff/i.test(text)) {
      return [{ count: table('staff').length }];
    }
    if (/FROM staff/i.test(text) && /^SELECT/i.test(text)) {
      const rows = table('staff');
      if (text.includes('WHERE id =')) return JSON.parse(JSON.stringify(rows.filter((s) => s.id === params[0])));
      return JSON.parse(JSON.stringify(rows));
    }
    if (/^INSERT INTO staff/i.test(text)) {
      const row = { id: params[0], name: params[1], email: params[2], role: params[3], is_active: params[4], tenant_id: params[5] };
      table('staff').push(row);
      return [row];
    }

    // audit_logs
    if (/^INSERT INTO audit_logs/i.test(text)) {
      table('audit_logs').unshift({ id: params[0], user_id: params[1], action: params[2], tenant_id: params[params.length - 1] });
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

  return { db, neonSql, pool };
}

function makeMemoryDbSnapshot(tenantId: string, extras: Partial<any> = {}) {
  return {
    config: {
      title: { en: 'Test Store' },
      industry: 'spices_condiments',
      layoutTemplate: 'emerald',
      themeMode: 'light',
      returnPolicy: { enabled: true, windowDays: 14, restockingFeePercentage: 0 },
      heroSliderEntitlementStatus: 'active',
      heroSliderEnabled: true,
      heroSliderTrialEndsAt: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
      newsletterSubscribers: []
    },
    products: extras.products || [],
    categories: extras.categories || [],
    coupons: extras.coupons || [],
    referralPromoters: [],
    announcements: [],
    orders: extras.orders || [],
    customers: extras.customers || [],
    returnRequests: extras.returnRequests || [],
    inquiries: extras.inquiries || [],
    staff: extras.staff || [],
    auditLogs: [],
    glossary: [],
    systemConfiguration: [],
    siteTemplates: [],
    deliveryDistricts: [],
    pickupLocations: [],
    couriers: [],
    industryAttributes: [],
    mediaAssets: [],
    tenantId
  };
}

// 1x1 valid PNG data URI
const TINY_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

export async function runStep06eOperationProtectionSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  const prevSql = getNeonSql();
  const prevPool = getDbPool();
  const prevUseNeon = isUseNeon();
  const prevCached = getCachedDb();
  const prevNodeEnv = process.env.NODE_ENV;
  const prevCloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const prevCloudKey = process.env.CLOUDINARY_API_KEY;
  const prevCloudSecret = process.env.CLOUDINARY_API_SECRET;

  try {
    // 1. Incomplete stores (PENDING_SETUP, IN_PROGRESS, FAILED) blocked across Groups A-D on both /api and /api/v1
    await test('STEP 06E-1 & 06E-2: Incomplete stores (PENDING_SETUP, IN_PROGRESS, FAILED) cannot execute protected Group A-D mutations across both /api and /api/v1 aliases', async () => {
      process.env.CLOUDINARY_CLOUD_NAME = 'testcloud';
      process.env.CLOUDINARY_API_KEY = 'key123';
      process.env.CLOUDINARY_API_SECRET = 'secret123';

      const tenantId = 'TNT-INC-06E';
      const merchantUser = { id: 'USR-MA-06E', tenant_id: tenantId, email: 'admin@inc.lk', role: 'MerchantAdmin', is_active: true };
      const maToken = await EdgeAuthService.generateToken({ id: merchantUser.id, email: merchantUser.email, role: 'MerchantAdmin', tenantId });

      const app = createApp();

      for (const state of ['PENDING_SETUP', 'IN_PROGRESS', 'FAILED'] as const) {
        resetBankSlipMemoryStore();
        const orderId = 'ORD-06E-1';
        const slipId = 'SLP-06E-1';
        const custId = 'CST-06E-1';
        const retId = 'RET-06E-1';
        const inqId = 'INQ-06E-1';
        const targetUserId = 'USR-STF-TGT';

        const prodRow = { id: 'PRD-06E-1', tenant_id: tenantId, sku: 'SKU-1', name: { en: 'Sample Tea' }, price: 1000, stock: 10, active: true };
        const retRow = {
          id: retId, order_id: orderId, customer_email: 'buyer@inc.lk', customer_name: 'Buyer',
          items: [{ productId: 'PRD-06E-1', quantity: 2, unitPrice: 1000, name: 'Sample Tea' }],
          reason: 'Defective', status: 'requested', is_restocked: false, tenant_id: tenantId
        };

        const { db, neonSql, pool } = createStep06eDatabase({
          tenants: [{ id: tenantId, system_uid: tenantId, name: 'Incomplete Store', onboarding_status: state }],
          users: [
            merchantUser,
            { id: targetUserId, tenant_id: tenantId, email: 'staff-target@inc.lk', name: 'Staff Member', role: 'Staff', is_active: true }
          ],
          products: [prodRow],
          orders: [{ id: orderId, tenant_id: tenantId, customer_email: 'buyer@inc.lk', customer_name: 'Buyer', total: 2000, status: 'delivered', payment_status: 'PENDING', fulfillment_status: 'delivered', created_at: new Date().toISOString(), items: [{ productId: 'PRD-06E-1', quantity: 2, unitPrice: 1000, name: 'Sample Tea' }] }],
          bank_slips: [{ id: slipId, order_id: orderId, tenant_id: tenantId, user_id: 'USR-CUST-1', status: 'SUBMITTED', slip_url: 'https://res.cloudinary.com/testcloud/image/upload/v1/slip.png', reference_no: 'REF-1', amount_lkr: 2000 }],
          customers: [{ id: custId, tenant_id: tenantId, name: 'Buyer', email: 'buyer@inc.lk', is_blacklisted: false }],
          return_requests: [retRow],
          contact_inquiries: [{ id: inqId, tenant_id: tenantId, name: 'Buyer', email: 'buyer@inc.lk', subject: 'Q', message: 'Help', status: 'unread' }]
        });

        setNeonSql(neonSql);
        setDbPool(pool);
        setUseNeon(true);
        const snap = makeMemoryDbSnapshot(tenantId, {
          products: [{ ...prodRow, tenantId }],
          orders: [{ ...db.orders[0], tenantId, customerEmail: 'buyer@inc.lk' }],
          customers: [{ id: custId, tenantId, name: 'Buyer', email: 'buyer@inc.lk', isBlacklisted: false }],
          returnRequests: [{ ...retRow, orderId, customerEmail: 'buyer@inc.lk', isRestocked: false, tenantId }],
          inquiries: [{ ...db.contact_inquiries[0], tenantId }]
        });
        setCachedDb(snap);
        setMemoryCachedDb(snap);

        const protectedRequests: Array<{ method: string; path: string; body?: any }> = [
          // Group A: Bank-slip, retention, orders, media
          { method: 'POST', path: '/commercial/bank-slip', body: { orderId, referenceNo: 'REF-NEW-1', amountLkr: 2000, slipUrl: 'https://res.cloudinary.com/testcloud/image/upload/v1/slip.png' } },
          { method: 'POST', path: '/commercial/admin/payment/save-reconciliation', body: { orderId, referenceNo: 'REF-1', isStatementMatched: true } },
          { method: 'POST', path: '/commercial/admin/payment/verify', body: { orderId, approvedAmountLkr: 2000 } },
          { method: 'POST', path: '/commercial/admin/payment/reject', body: { orderId, rejectionReason: 'Invalid slip' } },
          { method: 'POST', path: '/commercial/admin/payment/retention-hold', body: { slipId, hold: true } },
          { method: 'POST', path: '/commercial/admin/retention/run', body: {} },
          { method: 'PUT', path: `/orders/${orderId}`, body: { notes: 'mutated' } },
          { method: 'PATCH', path: `/orders/${orderId}/status`, body: { status: 'processing', fulfillmentStatus: 'packed' } },
          { method: 'POST', path: '/upload', body: { image: TINY_PNG_DATA_URI, fileName: 'slip.png', folder: 'bank_deposit_slips', orderId, purpose: 'bank_slip' } },
          { method: 'POST', path: '/cloudinary/upload', body: { image: TINY_PNG_DATA_URI, fileName: 'prod.png', folder: 'product-images', purpose: 'product' } },
          { method: 'POST', path: '/cloudinary/create-folder', body: { folderName: 'new_folder' } },
          { method: 'POST', path: '/cloudinary/delete', body: { public_id: 'product-images/item1' } },
          // Group B: Catalog & promotions
          { method: 'POST', path: '/products', body: { name: { en: 'Blocked Tea' }, price: 500, stock: 5 } },
          { method: 'PUT', path: '/products/PRD-06E-1', body: { price: 999 } },
          { method: 'DELETE', path: '/products/PRD-06E-1' },
          { method: 'POST', path: '/categories', body: { name: { en: 'Blocked Cat' } } },
          { method: 'PUT', path: '/categories/CAT-1', body: { name: { en: 'Updated Cat' } } },
          { method: 'DELETE', path: '/categories/CAT-1' },
          { method: 'POST', path: '/coupons', body: { code: 'BLK10', discountValue: 10 } },
          { method: 'PUT', path: '/coupons/CPN-1', body: { code: 'BLK10', discountValue: 20 } },
          { method: 'DELETE', path: '/coupons/CPN-1' },
          { method: 'POST', path: '/promoters', body: { name: 'Promo', referralCode: 'PR10' } },
          { method: 'POST', path: '/promotion-events', body: { title: { en: 'Flash Sale' } } },
          // Group C: Customers, returns, inquiries, newsletter, slider, audit, features
          { method: 'POST', path: '/customers', body: { name: 'New Cust', email: 'c@inc.lk' } },
          { method: 'PUT', path: `/customers/${custId}`, body: { name: 'Updated Cust' } },
          { method: 'PATCH', path: `/customers/${custId}/blacklist`, body: { isBlacklisted: true } },
          { method: 'DELETE', path: `/customers/${custId}` },
          { method: 'POST', path: '/returns/request', body: { orderId, customerEmail: 'buyer@inc.lk', items: [{ productId: 'PRD-06E-1', quantity: 1 }], reason: 'Defective' } },
          { method: 'PATCH', path: `/returns/${retId}`, body: { status: 'approved', restockInventory: true } },
          { method: 'POST', path: '/inquiries', body: { name: 'X', email: 'x@inc.lk', message: 'Hi' } },
          { method: 'GET', path: '/inquiries' },
          { method: 'PATCH', path: `/inquiries/${inqId}`, body: { status: 'replied' } },
          { method: 'POST', path: '/newsletter/subscribe', body: { email: 'sub@inc.lk', consent: true } },
          { method: 'POST', path: '/newsletter/unsubscribe', body: { email: 'sub@inc.lk' } },
          { method: 'POST', path: '/newsletter/suppress', body: { email: 'sub@inc.lk' } },
          { method: 'POST', path: '/newsletter/campaigns/send', body: { subject: 'S', content: 'C' } },
          { method: 'POST', path: '/slider/request-upgrade', body: {} },
          { method: 'POST', path: '/slider/slides', body: { slides: [] } },
          { method: 'POST', path: '/features/booking', body: {} },
          { method: 'POST', path: '/audit-logs', body: { action: 'TEST' } },
          { method: 'POST', path: '/audit', body: { action: 'TEST' } },
          // Group D: Theme, industry, staff, user management, db integrity
          // Note: POST /cache/clear is handled by SuperAdmin-only databaseRouter before themeRouter, so MerchantAdmin is already 403 Forbidden there.
          { method: 'POST', path: '/config/theme', body: { layoutTemplate: 'minimalist' } },
          { method: 'POST', path: '/admin/theme-settings', body: { activeMode: 'dark' } },
          { method: 'POST', path: '/templates/active', body: { templateId: 'gold' } },
          { method: 'POST', path: '/industries/active', body: { industryId: 'spices_condiments' } },
          { method: 'POST', path: '/industries/sample-data/remove', body: {} },
          { method: 'POST', path: '/industries/sample-data/restore', body: {} },
          { method: 'POST', path: '/industries/sample-data/sweep', body: {} },
          { method: 'POST', path: '/industries/sample-data/restoration-request', body: { industryId: 'spices_condiments' } },
          { method: 'POST', path: '/staff', body: { name: 'New Staff', email: 's@inc.lk', role: 'Staff' } },
          { method: 'GET', path: '/staff' },
          { method: 'GET', path: '/users' },
          { method: 'POST', path: '/users', body: { email: 'newstaff@inc.lk', name: 'New', role: 'Staff' } },
          { method: 'PUT', path: `/users/${targetUserId}`, body: { name: 'Hacked' } },
          { method: 'POST', path: `/users/${targetUserId}/reset-password`, body: { newPassword: 'Password#1234' } },
          { method: 'DELETE', path: `/users/${targetUserId}` },
          { method: 'POST', path: '/admin-upgrade-request', body: { requestedBundle: 2 } },
          { method: 'POST', path: '/db/integrity/sweep', body: {} },
          { method: 'POST', path: '/db/integrity/seed', body: {} }
        ];

        for (const reqSpec of protectedRequests) {
          for (const prefix of ['/api', '/api/v1']) {
            const res = await app.request(`${prefix}${reqSpec.path}`, {
              method: reqSpec.method,
              headers: {
                Authorization: `Bearer ${maToken}`,
                'Content-Type': 'application/json'
              },
              body: reqSpec.body !== undefined ? JSON.stringify(reqSpec.body) : undefined
            });
            assert.strictEqual(
              res.status,
              403,
              `Expected 403 for ${state} on ${reqSpec.method} ${prefix}${reqSpec.path}, got ${res.status}`
            );
            const json: any = await res.json();
            assert.strictEqual(
              json.code,
              'STORE_SETUP_REQUIRED',
              `Expected STORE_SETUP_REQUIRED for ${state} on ${reqSpec.method} ${prefix}${reqSpec.path}, got ${JSON.stringify(json)}`
            );
          }
        }

        // Translation routes mounted under /api (plus internal /v1/translation/* paths where applicable)
        for (const tPath of ['/api/glossary', '/api/translation/sync-now', '/api/translation/cache/update', '/api/translation/pre-translate-all', '/api/translation/translate-cms-all']) {
          const res = await app.request(tPath, {
            method: 'POST',
            headers: { Authorization: `Bearer ${maToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ key: 'k', en: 'v' })
          });
          assert.strictEqual(res.status, 403, `Expected 403 on ${tPath}, got ${res.status}`);
          assert.strictEqual((await res.json() as any).code, 'STORE_SETUP_REQUIRED');
        }

        // Assert zero state mutations occurred while blocked
        assert.strictEqual(db.products[0].stock, 10);
        assert.strictEqual(db.orders[0].payment_status, 'PENDING');
        assert.strictEqual(db.bank_slips[0].status, 'SUBMITTED');
        assert.strictEqual(db.bank_slips[0].retention_hold ?? false, false);
        assert.strictEqual(db.customers[0].is_blacklisted, false);
        assert.strictEqual(db.return_requests[0].status, 'requested');
        assert.strictEqual(db.return_requests[0].is_restocked, false);
        assert.strictEqual(db.contact_inquiries[0].status, 'unread');
        assert.strictEqual(db.users.find((u) => u.id === targetUserId)?.name, 'Staff Member');
      }
    });

    // 2. Direct service & repository mutation protection + Bank-slip & Returns/Restocking state invariance
    await test('STEP 06E-3, 06E-4, 06E-5, 06E-6: Direct service and repository calls fail closed and prevent bank-slip, media, and restocking mutations', async () => {
      process.env.CLOUDINARY_CLOUD_NAME = 'testcloud';
      process.env.CLOUDINARY_API_KEY = 'key123';
      process.env.CLOUDINARY_API_SECRET = 'secret123';
      resetBankSlipMemoryStore();

      const tenantId = 'TNT-DIRECT-06E';
      const orderId = 'ORD-DIR-1';
      const slipId = 'SLP-DIR-1';
      const { db, neonSql, pool } = createStep06eDatabase({
        tenants: [{ id: tenantId, system_uid: tenantId, name: 'Direct Setup Store', onboarding_status: 'IN_PROGRESS' }],
        products: [{ id: 'PRD-DIR-1', tenant_id: tenantId, sku: 'DIR-1', name: { en: 'Direct Prod' }, price: 1500, stock: 8, active: true }],
        orders: [{
          id: orderId, tenant_id: tenantId, user_id: 'USR-C1', customer_email: 'c1@dir.lk', customer_name: 'C1',
          total: 1500, status: 'delivered', payment_status: 'PENDING', fulfillment_status: 'delivered',
          created_at: new Date().toISOString(), items: [{ productId: 'PRD-DIR-1', quantity: 3, unitPrice: 500, name: 'Direct Prod' }]
        }],
        bank_slips: [{
          id: slipId, order_id: orderId, tenant_id: tenantId, user_id: 'USR-C1', status: 'SUBMITTED',
          slip_url: 'https://res.cloudinary.com/testcloud/image/upload/v1/dir_slip.png', reference_no: 'DIR-REF-1', amount_lkr: 1500
        }],
        customers: [{ id: 'CST-DIR-1', tenant_id: tenantId, name: 'C1', email: 'c1@dir.lk', is_blacklisted: false }],
        return_requests: [{
          id: 'RET-DIR-1', order_id: orderId, customer_email: 'c1@dir.lk', customer_name: 'C1',
          items: [{ productId: 'PRD-DIR-1', quantity: 3, unitPrice: 500, name: 'Direct Prod' }],
          reason: 'Wrong item', status: 'requested', is_restocked: false, tenant_id: tenantId
        }]
      });

      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      const snap = makeMemoryDbSnapshot(tenantId, {
        products: [{ id: 'PRD-DIR-1', tenantId, sku: 'DIR-1', name: { en: 'Direct Prod' }, price: 1500, stock: 8, active: true }],
        orders: [{ ...db.orders[0], tenantId, customerEmail: 'c1@dir.lk' }],
        customers: [{ id: 'CST-DIR-1', tenantId, name: 'C1', email: 'c1@dir.lk', isBlacklisted: false }],
        returnRequests: [{ ...db.return_requests[0], orderId, customerEmail: 'c1@dir.lk', isRestocked: false, tenantId }]
      });
      setCachedDb(snap);
      setMemoryCachedDb(snap);

      const merchantCaller = { id: 'USR-MA-DIR', email: 'ma@dir.lk', role: 'MerchantAdmin', tenantId };
      const customerCaller = { id: 'USR-C1', email: 'c1@dir.lk', role: 'Customer', tenantId };

      const assertThrowsCode = async (label: string, fn: () => Promise<any>, expectedStatus: number, expectedCode: string) => {
        let caught: any = null;
        try {
          await fn();
        } catch (err) {
          caught = err;
        }
        assert.ok(caught, `Expected ${label} to throw ${expectedCode}, but it resolved`);
        assert.strictEqual(caught.statusCode || caught.status, expectedStatus, `${label} wrong status: ${caught.message}`);
        assert.strictEqual(caught.code, expectedCode, `${label} wrong code: ${caught.code}`);
      };

      // Bank slip & media direct services
      const precondRes = await verifyBankSlipUploadPreconditions({
        userId: customerCaller.id,
        userEmail: customerCaller.email,
        userRole: customerCaller.role,
        orderId,
        tenantId
      });
      assert.strictEqual(precondRes.ok, false);
      assert.strictEqual(precondRes.statusCode, 403);
      assert.strictEqual(precondRes.code, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('createPendingUpload', () => createPendingUpload({
        userId: customerCaller.id, orderId, cloudinaryPublicId: 'bank_deposit_slips/x', resourceType: 'image', tenantId
      }), 403, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('registerOrUpdateBankSlip', () => registerOrUpdateBankSlip(customerCaller, {
        orderId, referenceNo: 'REF-DIRECT', amountLkr: 1500, slipUrl: 'https://res.cloudinary.com/testcloud/image/upload/v1/dir_slip.png'
      }), 403, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('saveReconciliationData', () => saveReconciliationData(merchantCaller, {
        orderId, referenceNo: 'DIR-REF-1', isStatementMatched: true
      }), 403, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('executeAtomicAdminBankVerification', () => executeAtomicAdminBankVerification(merchantCaller, {
        orderId, approvedAmountLkr: 1500
      }), 403, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('executeAtomicPaymentFailureOrReversal', () => executeAtomicPaymentFailureOrReversal(merchantCaller, {
        orderId, rejectionReason: 'Mismatch'
      }), 403, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('getAuthoritativeOrderWithSlips', () => getAuthoritativeOrderWithSlips(orderId, merchantCaller), 403, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('toggleRetentionHold', () => toggleRetentionHold(merchantCaller, {
        slipId, hold: true
      }), 403, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('processEligibleReceiptCleanups', () => processEligibleReceiptCleanups({ tenantId }), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('processExpiredOrphanUploads', () => processExpiredOrphanUploads({ tenantId }), 403, 'STORE_SETUP_REQUIRED');

      const proxyRes = await resolveAndFetchProtectedReceipt({ caller: merchantCaller, slipId });
      assert.strictEqual(proxyRes.ok, false);
      assert.strictEqual(proxyRes.statusCode, 403);
      assert.strictEqual(proxyRes.code, 'STORE_SETUP_REQUIRED');

      // Repositories & Returns / Restocking & Industry direct services
      await assertThrowsCode('OrderRepository.updateOrder', () => OrderRepository.updateOrder(orderId, { notes: 'hack' }, tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('CatalogRepository.createProduct', () => CatalogRepository.createProduct({ name: { en: 'B' }, price: 100 }, tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('CatalogRepository.updateProduct', () => CatalogRepository.updateProduct('PRD-DIR-1', { price: 200 }, tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('CatalogRepository.deleteProduct', () => CatalogRepository.deleteProduct('PRD-DIR-1', tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('CategoryRepository.saveCategory', () => CategoryRepository.saveCategory({ name: { en: 'Cat' } }, tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('CategoryRepository.deleteCategory', () => CategoryRepository.deleteCategory('CAT-1', tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('CustomerRepository.saveCustomer', () => CustomerRepository.saveCustomer({ name: 'X', email: 'x@dir.lk' }, tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('CustomerRepository.toggleBlacklist', () => CustomerRepository.toggleBlacklist('CST-DIR-1', true, tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('CustomerRepository.deleteCustomer', () => CustomerRepository.deleteCustomer('CST-DIR-1', tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('StaffRepository.saveStaff', () => StaffRepository.saveStaff({ name: 'St', email: 'st@dir.lk', role: 'Staff' }, tenantId), 403, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('submitReturnRequestService', () => submitReturnRequestService({
        body: { orderId, customerEmail: 'c1@dir.lk', items: [{ productId: 'PRD-DIR-1', quantity: 1 }], reason: 'Wrong item' },
        authUser: customerCaller,
        headerTenant: tenantId
      }), 403, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('updateReturnRequestService(restock)', () => updateReturnRequestService({
        id: 'RET-DIR-1',
        body: { status: 'goods_received', restockInventory: true },
        callerUser: merchantCaller,
        callerTenant: tenantId
      }), 403, 'STORE_SETUP_REQUIRED');

      await assertThrowsCode('IndustrySeedService.executeSwitch', () => IndustrySeedService.executeSwitch({
        tenantId, industryId: 'spices_condiments'
      }), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('IndustrySeedService.removeSampleData', () => IndustrySeedService.removeSampleData(tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('IndustrySeedService.restoreSampleData', () => IndustrySeedService.restoreSampleData(tenantId, 'spices_condiments'), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('IndustrySeedService.sweepDuplicateOrOrphanedData', () => IndustrySeedService.sweepDuplicateOrOrphanedData(tenantId), 403, 'STORE_SETUP_REQUIRED');
      await assertThrowsCode('IndustrySeedService.createRestorationRequest', () => IndustrySeedService.createRestorationRequest({
        tenantId, industryId: 'spices_condiments', requester: 'ma@dir.lk', reason: 'test'
      }), 403, 'STORE_SETUP_REQUIRED');

      // Assert zero mutations on inventory, bank slips, or order payment state
      assert.strictEqual(snap.products[0].stock, 8, 'Snapshot inventory must remain unmodified');
      assert.strictEqual(db.products[0].stock, 8, 'PG product inventory must remain unmodified');
      assert.strictEqual(db.return_requests[0].is_restocked, false);
      assert.strictEqual(db.bank_slips[0].status, 'SUBMITTED');
      assert.strictEqual(db.orders[0].payment_status, 'PENDING');
    });

    // 3. Staff & MerchantAdmin restrictions + Cross-Tenant spoofing blocked
    await test('STEP 06E-7: Staff and MerchantAdmin remain restricted on incomplete stores and cross-tenant spoofing is rejected', async () => {
      const incompleteTenant = 'TNT-INC-ROLE';
      const completedTenant = 'TNT-COMP-ROLE';
      const staffUser = { id: 'USR-STF-06E', tenant_id: incompleteTenant, email: 'staff@inc.lk', role: 'Staff', is_active: true };
      const merchUser = { id: 'USR-MA-06E2', tenant_id: incompleteTenant, email: 'merch@inc.lk', role: 'MerchantAdmin', is_active: true };

      const { neonSql, pool } = createStep06eDatabase({
        tenants: [
          { id: incompleteTenant, system_uid: incompleteTenant, onboarding_status: 'PENDING_SETUP' },
          { id: completedTenant, system_uid: completedTenant, onboarding_status: 'COMPLETED' }
        ],
        users: [staffUser, merchUser],
        customers: [{ id: 'CST-R1', tenant_id: incompleteTenant, name: 'C', email: 'c@inc.lk' }],
        contact_inquiries: [{ id: 'INQ-R1', tenant_id: incompleteTenant, name: 'C', email: 'c@inc.lk', message: 'Hi', status: 'unread' }]
      });
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      const snap = makeMemoryDbSnapshot(incompleteTenant);
      setCachedDb(snap);
      setMemoryCachedDb(snap);

      const app = createApp();
      const staffToken = await EdgeAuthService.generateToken({ id: staffUser.id, email: staffUser.email, role: 'Staff', tenantId: incompleteTenant });
      const merchToken = await EdgeAuthService.generateToken({ id: merchUser.id, email: merchUser.email, role: 'MerchantAdmin', tenantId: incompleteTenant });

      // Staff cannot access customer, order, inquiry, newsletter, staff, user list or return updates when incomplete
      for (const reqSpec of [
        { method: 'GET', path: '/api/v1/customers' },
        { method: 'PUT', path: '/api/v1/customers/CST-R1', body: { name: 'X' } },
        { method: 'GET', path: '/api/orders/metrics' },
        { method: 'PATCH', path: '/api/v1/inquiries/INQ-R1', body: { status: 'replied' } },
        { method: 'GET', path: '/api/v1/newsletter/subscribers' },
        { method: 'GET', path: '/api/staff' },
        { method: 'GET', path: '/api/v1/users' }
      ]) {
        const res = await app.request(reqSpec.path, {
          method: reqSpec.method,
          headers: { Authorization: `Bearer ${staffToken}`, 'Content-Type': 'application/json' },
          body: reqSpec.body ? JSON.stringify(reqSpec.body) : undefined
        });
        assert.strictEqual(res.status, 403, `Expected Staff blocked on ${reqSpec.method} ${reqSpec.path}, got ${res.status}`);
        assert.strictEqual((await res.json() as any).code, 'STORE_SETUP_REQUIRED');
      }

      // Spoofing COMPLETED tenantId via x-tenant-id or body.tenantId by incomplete-store MerchantAdmin must be 403 CROSS_TENANT_FORBIDDEN
      const spoofRes = await app.request('/api/v1/products', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${merchToken}`,
          'x-tenant-id': completedTenant,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: { en: 'Spoof' }, price: 100, tenantId: completedTenant })
      });
      assert.strictEqual(spoofRes.status, 403);
      assert.strictEqual((await spoofRes.json() as any).code, 'CROSS_TENANT_FORBIDDEN');
    });

    // 4. SuperAdmin technical operations & Onboarding wizard endpoints remain accessible
    await test('STEP 06E-8 & 06E-9: SuperAdmin technical operations and onboarding wizard endpoints remain functional for incomplete stores', async () => {
      const incompleteTenant = 'TNT-WIZ-06E';
      const superUser = { id: 'USR-SA-06E', tenant_id: 'TNT-SYS-001', email: 'super@platform.lk', role: 'SuperAdmin', is_active: true };
      const merchUser = { id: 'USR-MA-WIZ', tenant_id: incompleteTenant, email: 'wiz@store.lk', role: 'MerchantAdmin', is_active: true };
      const lockedStaff = { id: 'USR-LOCKED-1', tenant_id: incompleteTenant, email: 'locked@store.lk', role: 'Staff', is_active: true, failed_login_attempts: 5 };

      const { neonSql, pool } = createStep06eDatabase({
        tenants: [
          { id: 'TNT-SYS-001', system_uid: 'TNT-SYS-001', onboarding_status: 'COMPLETED' },
          { id: incompleteTenant, system_uid: incompleteTenant, name: 'Wizard Store', onboarding_status: 'PENDING_SETUP' }
        ],
        users: [superUser, merchUser, lockedStaff],
        tenant_onboarding_drafts: [{ tenant_id: incompleteTenant, current_step: 'business_profile', draft_data: { businessProfile: { businessName: 'Wizard Store' } } }]
      });
      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      const snap = makeMemoryDbSnapshot(incompleteTenant);
      setCachedDb(snap);
      setMemoryCachedDb(snap);

      const app = createApp();
      const superToken = await EdgeAuthService.generateToken({ id: superUser.id, email: superUser.email, role: 'SuperAdmin', tenantId: 'TNT-SYS-001' });
      const merchToken = await EdgeAuthService.generateToken({ id: merchUser.id, email: merchUser.email, role: 'MerchantAdmin', tenantId: incompleteTenant });

      // SuperAdmin technical operations remain available
      assert.strictEqual((await app.request('/api/v1/db/schema/status', { headers: { Authorization: `Bearer ${superToken}` } })).status, 200);
      assert.strictEqual((await app.request('/api/v1/db/environment', { headers: { Authorization: `Bearer ${superToken}` } })).status, 200);
      assert.strictEqual((await app.request('/api/v1/industries/merchants', { headers: { Authorization: `Bearer ${superToken}` } })).status, 200);

      const unlockRes = await app.request(`/api/v1/users/${lockedStaff.id}/unlock`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${superToken}` }
      });
      assert.strictEqual(unlockRes.status, 200);

      const sliderApprove = await app.request('/api/v1/slider/approve', {
        method: 'POST',
        headers: { Authorization: `Bearer ${superToken}`, 'x-tenant-id': incompleteTenant }
      });
      assert.strictEqual(sliderApprove.status, 200);

      const provRes = await app.request('/api/v1/db/provision-vendor', {
        method: 'POST',
        headers: { Authorization: `Bearer ${superToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: 'TNT-NEW-SA-06E', storeName: 'New Store', planType: 'basic' })
      });
      assert.strictEqual(provRes.status, 201);

      // Onboarding wizard status, draft, templates, and read-only industry/theme templates continue to work
      const onbStatus = await app.request('/api/v1/onboarding/status', { headers: { Authorization: `Bearer ${merchToken}` } });
      assert.strictEqual(onbStatus.status, 200);
      assert.strictEqual((await onbStatus.json() as any).onboardingStatus, 'PENDING_SETUP');

      const onbDraftGet = await app.request('/api/v1/onboarding/draft', { headers: { Authorization: `Bearer ${merchToken}` } });
      assert.strictEqual(onbDraftGet.status, 200);

      const onbDraftPut = await app.request('/api/v1/onboarding/draft', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${merchToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentStep: 'store_settings', draftData: { storeSettings: { storeName: 'Wizard Store' } } })
      });
      assert.strictEqual(onbDraftPut.status, 200);

      assert.strictEqual((await app.request('/api/v1/onboarding/templates', { headers: { Authorization: `Bearer ${merchToken}` } })).status, 200);
      assert.strictEqual((await app.request('/api/v1/templates')).status, 200);
      assert.strictEqual((await app.request('/api/v1/industries')).status, 200);
    });

    // 5. Completed store behavior remains unchanged
    await test('STEP 06E-10: Completed store behavior remains unchanged across protected routes and services', async () => {
      const tenantId = 'TNT-DONE-06E';
      const merchUser = { id: 'USR-MA-DONE', tenant_id: tenantId, email: 'admin@done.lk', role: 'MerchantAdmin', is_active: true };
      const prod = { id: 'PRD-DONE-1', tenant_id: tenantId, sku: 'DONE-1', name: { en: 'Ceylon Cloves' }, price: 1200, stock: 5, active: true };
      const retRow = {
        id: 'RET-DONE-1', order_id: 'ORD-DONE-1', customer_email: 'buyer@done.lk', customer_name: 'Buyer',
        items: [{ productId: 'PRD-DONE-1', quantity: 2, unitPrice: 1200, name: 'Ceylon Cloves' }],
        reason: 'Damaged', status: 'requested', is_restocked: false, tenant_id: tenantId
      };

      const { db, neonSql, pool } = createStep06eDatabase({
        tenants: [{ id: tenantId, system_uid: tenantId, name: 'Done Store', onboarding_status: 'COMPLETED', plan_type: 'pro', max_products: 500 }],
        users: [merchUser],
        products: [prod],
        customers: [{ id: 'CST-DONE-1', tenant_id: tenantId, name: 'Buyer', email: 'buyer@done.lk', is_blacklisted: false }],
        orders: [{ id: 'ORD-DONE-1', tenant_id: tenantId, customer_email: 'buyer@done.lk', customer_name: 'Buyer', status: 'delivered', payment_status: 'PAID', fulfillment_status: 'delivered', total: 2400 }],
        return_requests: [retRow],
        staff: [{ id: 'STF-DONE-1', tenant_id: tenantId, name: 'Cashier', email: 'cashier@done.lk', role: 'Staff', active: true }]
      });

      setNeonSql(neonSql);
      setDbPool(pool);
      setUseNeon(true);
      const snap = makeMemoryDbSnapshot(tenantId, {
        products: [{ ...prod, tenantId }],
        customers: [{ id: 'CST-DONE-1', tenantId, name: 'Buyer', email: 'buyer@done.lk', isBlacklisted: false }],
        returnRequests: [{ ...retRow, orderId: 'ORD-DONE-1', customerEmail: 'buyer@done.lk', isRestocked: false, tenantId }],
        staff: [{ id: 'STF-DONE-1', tenantId, name: 'Cashier', email: 'cashier@done.lk', role: 'Staff', active: true }]
      });
      setCachedDb(snap);
      setMemoryCachedDb(snap);

      const app = createApp();
      const maToken = await EdgeAuthService.generateToken({ id: merchUser.id, email: merchUser.email, role: 'MerchantAdmin', tenantId });

      // Catalog creation succeeds
      const createProdRes = await app.request('/api/v1/products', {
        method: 'POST',
        headers: { Authorization: `Bearer ${maToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: { en: 'Organic Pepper' }, price: 950, stock: 20 })
      });
      assert.strictEqual(createProdRes.status, 201);

      // Staff save succeeds
      const saveStaffRes = await app.request('/api/staff', {
        method: 'POST',
        headers: { Authorization: `Bearer ${maToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Packer', email: 'packer@done.lk', role: 'Staff' })
      });
      assert.strictEqual(saveStaffRes.status, 201);

      // Customer blacklist toggle succeeds
      const blRes = await app.request('/api/customers/CST-DONE-1/blacklist', {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${maToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ isBlacklisted: true })
      });
      assert.strictEqual(blRes.status, 200);

      // Return restocking succeeds and increments stock cleanly
      const restockRes = await app.request('/api/v1/returns/RET-DONE-1', {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${maToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'goods_received', restockInventory: true })
      });
      assert.strictEqual(restockRes.status, 200);
      assert.strictEqual((await restockRes.json() as any).returnRequest.isRestocked, true);
      assert.strictEqual(snap.products.find((p: any) => p.id === 'PRD-DONE-1')?.stock, 7);

      // Newsletter subscribe succeeds
      const subRes = await app.request('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'x-tenant-id': tenantId, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'fan@done.lk', consent: true })
      });
      assert.strictEqual(subRes.status, 200);

      // Theme update succeeds
      const themeRes = await app.request('/api/v1/config/theme', {
        method: 'POST',
        headers: { Authorization: `Bearer ${maToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeMode: 'dark' })
      });
      assert.strictEqual(themeRes.status, 200);
      assert.strictEqual(db.customers[0].is_blacklisted, true);
    });

    // 6. Null/missing tenant status (403 STORE_SETUP_REQUIRED) & DB lookup failure / outage (503 ONBOARDING_STATUS_UNAVAILABLE)
    await test('STEP 06E-11: Null/missing onboarding status (403) and database lookup failure or outage (503) fail closed across routes and services', async () => {
      const tenantId = 'TNT-NULL-06E';
      const merchUser = { id: 'USR-MA-NULL', tenant_id: tenantId, email: 'ma@null.lk', role: 'MerchantAdmin', is_active: true };
      const app = createApp();
      const maToken = await EdgeAuthService.generateToken({ id: merchUser.id, email: merchUser.email, role: 'MerchantAdmin', tenantId });

      // 6a. Null status -> 403 STORE_SETUP_REQUIRED (both test & production mode!)
      for (const envMode of ['test', 'production']) {
        process.env.NODE_ENV = envMode;
        const { neonSql, pool } = createStep06eDatabase({
          tenants: [{ id: tenantId, system_uid: tenantId, name: 'Null Status Store', onboarding_status: null }],
          users: [merchUser]
        });
        setNeonSql(neonSql);
        setDbPool(pool);
        setUseNeon(true);

        const resProd = await app.request('/api/v1/products', {
          method: 'POST',
          headers: { Authorization: `Bearer ${maToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: { en: 'Null Blocked' }, price: 100 })
        });
        assert.strictEqual(resProd.status, 403, `Expected 403 in ${envMode} for null status, got ${resProd.status}`);
        assert.strictEqual((await resProd.json() as any).code, 'STORE_SETUP_REQUIRED');

        const resUsers = await app.request('/api/v1/users', { headers: { Authorization: `Bearer ${maToken}` } });
        assert.strictEqual(resUsers.status, 403, `Expected 403 on GET /users in ${envMode} for null status, got ${resUsers.status}`);
        assert.strictEqual((await resUsers.json() as any).code, 'STORE_SETUP_REQUIRED');
      }

      // 6b. Missing tenant row -> 403 STORE_SETUP_REQUIRED (even in production!)
      for (const envMode of ['test', 'production']) {
        process.env.NODE_ENV = envMode;
        const { neonSql, pool } = createStep06eDatabase({
          tenants: [],
          users: [merchUser]
        });
        setNeonSql(neonSql);
        setDbPool(pool);
        setUseNeon(true);

        const resTheme = await app.request('/api/v1/config/theme', {
          method: 'POST',
          headers: { Authorization: `Bearer ${maToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ themeMode: 'dark' })
        });
        assert.strictEqual(resTheme.status, 403, `Expected 403 for missing tenant in ${envMode}, got ${resTheme.status}`);
        assert.strictEqual((await resTheme.json() as any).code, 'STORE_SETUP_REQUIRED');
      }

      // 6c. DB query failure on tenants -> 503 ONBOARDING_STATUS_UNAVAILABLE across routes & direct services
      process.env.NODE_ENV = 'test';
      const { neonSql: failSql, pool: failPool } = createStep06eDatabase(
        {
          tenants: [{ id: tenantId, system_uid: tenantId, onboarding_status: 'COMPLETED' }],
          users: [merchUser]
        },
        { failTenantSelect: true }
      );
      setNeonSql(failSql);
      setDbPool(failPool);
      setUseNeon(true);

      for (const ep of [
        { method: 'POST', path: '/api/v1/products', body: { name: { en: 'Err' }, price: 10 } },
        { method: 'POST', path: '/api/v1/commercial/admin/payment/verify', body: { orderId: 'ORD-1' } },
        { method: 'GET', path: '/api/v1/customers' },
        { method: 'POST', path: '/api/v1/staff', body: { name: 'S', email: 's@null.lk', role: 'Staff' } },
        { method: 'POST', path: '/api/v1/industries/active', body: { industryId: 'spices_condiments' } },
        { method: 'POST', path: '/api/v1/inquiries', body: { name: 'X', email: 'x@null.lk', message: 'Hi' } }
      ]) {
        const res = await app.request(ep.path, {
          method: ep.method,
          headers: { Authorization: `Bearer ${maToken}`, 'Content-Type': 'application/json' },
          body: ep.body ? JSON.stringify(ep.body) : undefined
        });
        assert.strictEqual(res.status, 503, `Expected 503 on ${ep.method} ${ep.path} during DB outage, got ${res.status}`);
        assert.strictEqual((await res.json() as any).code, 'ONBOARDING_STATUS_UNAVAILABLE');
      }

      // Direct service DB outage also throws 503 ONBOARDING_STATUS_UNAVAILABLE
      await assert.rejects(
        () => CatalogRepository.createProduct({ name: { en: 'Err' }, price: 10 }, tenantId),
        (err: any) => err.statusCode === 503 && err.code === 'ONBOARDING_STATUS_UNAVAILABLE'
      );
      await assert.rejects(
        () => executeAtomicAdminBankVerification({ id: merchUser.id, role: 'MerchantAdmin', tenantId }, { orderId: 'ORD-1' }),
        (err: any) => (err.statusCode === 503 && err.code === 'ONBOARDING_STATUS_UNAVAILABLE') || err.statusCode === 404
      );
      await assert.rejects(
        () => IndustrySeedService.executeSwitch({ tenantId, industryId: 'spices_condiments' }),
        (err: any) => err.statusCode === 503 && err.code === 'ONBOARDING_STATUS_UNAVAILABLE'
      );

      // 6d. !isUseNeon() / null sql -> 503 ONBOARDING_STATUS_UNAVAILABLE
      setNeonSql(null as any);
      setDbPool(null as any);
      setUseNeon(false);
      await assert.rejects(
        () => CustomerRepository.toggleBlacklist('CST-1', true, tenantId),
        (err: any) => err.statusCode === 503 && err.code === 'ONBOARDING_STATUS_UNAVAILABLE'
      );
    });
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevCloudName === undefined) delete process.env.CLOUDINARY_CLOUD_NAME; else process.env.CLOUDINARY_CLOUD_NAME = prevCloudName;
    if (prevCloudKey === undefined) delete process.env.CLOUDINARY_API_KEY; else process.env.CLOUDINARY_API_KEY = prevCloudKey;
    if (prevCloudSecret === undefined) delete process.env.CLOUDINARY_API_SECRET; else process.env.CLOUDINARY_API_SECRET = prevCloudSecret;
    setNeonSql(prevSql);
    setDbPool(prevPool);
    setUseNeon(prevUseNeon);
    setCachedDb(prevCached);
    setMemoryCachedDb(prevCached);
    resetBankSlipMemoryStore();
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('step06eOperationProtectionSuite.ts')) {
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
    await runStep06eOperationProtectionSuite(test);
    console.log(`\nSummary: ${passed} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  })();
}
