process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import { invalidateTenantOnboardingCache } from '../../src/server/middleware/tenantGuard';
import { getDynamicGridColsClass } from '../../src/components/home/homeGridHelpers';
import {
  resolveMerchantWhatsAppPhone,
  buildProductInquiryWhatsAppMessage,
  buildProductInquiryWhatsAppUrl,
  buildGeneralInquiryWhatsAppMessage,
  buildGeneralInquiryWhatsAppUrl
} from '../../src/utils/whatsappDeepLink';
import {
  isRecentOrdersPopupEnabled,
  getRecentOrdersPopupSource,
  buildSanitizedRecentOrderHighlights,
  formatOrderCustomerDisplayName,
  extractOrderCity
} from '../../src/utils/recentOrdersPopupHelper';
import {
  DEFAULT_PRODUCT_GRID_COLUMNS,
  getConfiguredProductGridClass,
  getHomeSectionVisibilityClass,
  isHomeSectionVisibleAnywhere,
  isHomeSectionVisibleOnViewport,
  isMobileTwoColumnGrid,
  normalizeProductGridColumnsConfig
} from '../../src/utils/storefrontLayoutConfig';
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

function createSupportTestHarness(seed: {
  tenants: any[];
  users: any[];
  orders?: any[];
  contact_inquiries?: any[];
  admin_support_tickets?: any[];
}) {
  const tables: Record<string, any[]> = {
    tenants: JSON.parse(JSON.stringify(seed.tenants || [])),
    users: JSON.parse(JSON.stringify(seed.users || [])),
    orders: JSON.parse(JSON.stringify(seed.orders || [])),
    contact_inquiries: JSON.parse(JSON.stringify(seed.contact_inquiries || [])),
    admin_support_tickets: JSON.parse(JSON.stringify(seed.admin_support_tickets || [])),
    audit_logs: [],
    store_config: (seed.tenants || []).map((t) => ({
      id: `STRCF-${t.id}`,
      store_key: t.id,
      tenant_id: t.id,
      data: {
        title: { en: t.name },
        storeName: t.name,
        onboardingStatus: t.onboarding_status || 'COMPLETED'
      }
    })),
    system_configuration: []
  };

  async function executeSql(strings: TemplateStringsArray | string, ...values: any[]) {
    const text = (Array.isArray(strings) ? strings.join(' ? ') : String(strings))
      .replace(/\s+/g, ' ')
      .trim();
    const params = Array.isArray(strings) ? values : (Array.isArray(values[0]) ? values[0] : []);

    // Schema helpers
    if (/^(ALTER TABLE|CREATE TABLE|CREATE INDEX)/i.test(text)) {
      return [];
    }

    // Users lookup for auth middleware
    if (/FROM users/i.test(text) && /^SELECT/i.test(text)) {
      const email = String(params[0] || '').toLowerCase().trim();
      return tables.users.filter((u) => String(u.email || '').toLowerCase().trim() === email);
    }

    // Tenants lookup for tenantGuard
    if (/FROM tenants/i.test(text) && /^SELECT/i.test(text)) {
      const tid = String(params[0] || '');
      return tables.tenants.filter((t) => t.id === tid || t.system_uid === tid);
    }

    // contact_inquiries CRUD
    if (/FROM contact_inquiries/i.test(text) && /^SELECT/i.test(text)) {
      if (text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(tables.contact_inquiries.filter((i) => i.id === params[0])));
      }
      if (text.includes('WHERE tenant_id =')) {
        return JSON.parse(JSON.stringify(tables.contact_inquiries.filter((i) => i.tenant_id === params[0])));
      }
      return JSON.parse(JSON.stringify(tables.contact_inquiries));
    }

    if (/^INSERT INTO contact_inquiries/i.test(text)) {
      const row = {
        id: params[0],
        name: params[1],
        email: params[2],
        phone: params[3],
        subject: params[4],
        message: params[5],
        status: params[6],
        is_email_delivered: false,
        tenant_id: params[7],
        created_at: params[8],
        updated_at: params[9],
        request_type: params[10] || 'inquiry',
        category: params[11] || 'general',
        priority: params[12] || 'normal',
        order_id: params[13] || null,
        user_id: params[14] || null,
        thread_messages: params[15] ? JSON.parse(params[15]) : []
      };
      tables.contact_inquiries.unshift(row);
      return [row];
    }

    if (/^UPDATE contact_inquiries/i.test(text)) {
      const id = params[params.length - 1];
      const target = tables.contact_inquiries.find((i) => i.id === id);
      if (target) {
        target.status = params[0];
        target.admin_notes = params[1];
        target.reply_message = params[2];
        target.replied_at = params[3];
        target.replied_by = params[4];
        target.request_type = params[5] ?? target.request_type;
        target.category = params[6] ?? target.category;
        target.priority = params[7] ?? target.priority;
        target.order_id = params[8] ?? target.order_id;
        target.thread_messages = params[9] ? JSON.parse(params[9]) : target.thread_messages;
        target.updated_at = params[10];
      }
      return target ? [target] : [];
    }

    // admin_support_tickets CRUD
    if (/FROM admin_support_tickets/i.test(text) && /^SELECT/i.test(text)) {
      if (text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(tables.admin_support_tickets.filter((t) => t.id === params[0])));
      }
      if (text.includes('WHERE tenant_id =')) {
        return JSON.parse(JSON.stringify(tables.admin_support_tickets.filter((t) => t.tenant_id === params[0])));
      }
      return JSON.parse(JSON.stringify(tables.admin_support_tickets));
    }

    if (/^INSERT INTO admin_support_tickets/i.test(text)) {
      const row = {
        id: params[0],
        ticket_number: params[1],
        tenant_id: params[2],
        tenant_name: params[3],
        admin_user_id: params[4],
        admin_name: params[5],
        admin_email: params[6],
        request_type: params[7],
        category: params[8],
        priority: params[9],
        status: params[10],
        subject: params[11],
        message: params[12],
        thread_messages: params[13] ? JSON.parse(params[13]) : [],
        created_at: params[14],
        updated_at: params[15]
      };
      tables.admin_support_tickets.unshift(row);
      return [row];
    }

    if (/^UPDATE admin_support_tickets/i.test(text)) {
      const id = params[params.length - 1];
      const target = tables.admin_support_tickets.find((t) => t.id === id);
      if (target) {
        target.status = params[0];
        target.priority = params[1];
        target.category = params[2];
        target.internal_notes = params[3];
        target.reply_message = params[4];
        target.thread_messages = params[5] ? JSON.parse(params[5]) : target.thread_messages;
        target.last_replied_at = params[6];
        target.last_replied_by = params[7];
        target.resolved_at = params[8];
        target.updated_at = params[9];
      }
      return target ? [target] : [];
    }

    return [];
  }

  const neonSql: any = (strings: TemplateStringsArray, ...values: any[]) => executeSql(strings, ...values);
  neonSql.query = (sqlText: string, params: any[]) => executeSql(sqlText, params);

  return { tables, neonSql };
}

export async function runSupportAndInquiriesWorkflowSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  await test('SUPPORT-1: Full Customer <-> Store Admin inquiry & support ticket conversation workflow + ownership & tenant isolation', async () => {
    const prevNeon = getNeonSql();
    const prevUseNeon = isUseNeon();
    const prevDbPool = getDbPool();
    const prevCached = getCachedDb();

    const tenantA = 'TNT-SUPA-01';
    const tenantB = 'TNT-SUPB-02';

    const harness = createSupportTestHarness({
      tenants: [
        { id: tenantA, system_uid: tenantA, name: 'Ceylon Spice House', status: 'active', lifecycle_status: 'ACTIVE', onboarding_status: 'COMPLETED' },
        { id: tenantB, system_uid: tenantB, name: 'Galle Tea Traders', status: 'active', lifecycle_status: 'ACTIVE', onboarding_status: 'COMPLETED' }
      ],
      users: [
        { id: 'USR-CUST-A', tenant_id: tenantA, email: 'kavi@customer.lk', name: 'Kavi Perera', role: 'Customer', is_active: true },
        { id: 'USR-CUST-B', tenant_id: tenantA, email: 'nimal@customer.lk', name: 'Nimal Silva', role: 'Customer', is_active: true },
        { id: 'USR-ADM-A', tenant_id: tenantA, email: 'admin@spicehouse.lk', name: 'Spice Admin', role: 'MerchantAdmin', is_active: true },
        { id: 'USR-ADM-B', tenant_id: tenantB, email: 'admin@galletea.lk', name: 'Tea Admin', role: 'MerchantAdmin', is_active: true }
      ]
    });

    invalidateTenantOnboardingCache(tenantA);
    invalidateTenantOnboardingCache(tenantB);
    setNeonSql(harness.neonSql);
    setUseNeon(true);
    setDbPool(null);
    const cacheDb: any = {
      config: { title: { en: 'Ceylon Spice House' } },
      inquiries: [],
      adminSupportTickets: [],
      auditLogs: [],
      orders: [
        { id: 'ORD-2611-7701', tenantId: tenantA, userId: 'USR-CUST-A', customerEmail: 'kavi@customer.lk', total: 4200 }
      ]
    };
    setCachedDb(cacheDb);
    setMemoryCachedDb(cacheDb);

    try {
      const app = createApp();
      const custAToken = await EdgeAuthService.generateToken({ id: 'USR-CUST-A', email: 'kavi@customer.lk', name: 'Kavi Perera', role: 'Customer', tenantId: tenantA });
      const custBToken = await EdgeAuthService.generateToken({ id: 'USR-CUST-B', email: 'nimal@customer.lk', name: 'Nimal Silva', role: 'Customer', tenantId: tenantA });
      const adminAToken = await EdgeAuthService.generateToken({ id: 'USR-ADM-A', email: 'admin@spicehouse.lk', name: 'Spice Admin', role: 'MerchantAdmin', tenantId: tenantA });
      const adminBToken = await EdgeAuthService.generateToken({ id: 'USR-ADM-B', email: 'admin@galletea.lk', name: 'Tea Admin', role: 'MerchantAdmin', tenantId: tenantB });

      // 1. Customer A cannot access staff endpoint GET /api/inquiries
      const staffForbidden = await app.request('/api/inquiries', {
        headers: { Authorization: `Bearer ${custAToken}` }
      });
      assert.strictEqual(staffForbidden.status, 403);

      // 2. Customer A creates support request linked to order ORD-2611-7701
      const createRes = await app.request('/api/v1/customer/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custAToken}` },
        body: JSON.stringify({
          requestType: 'support',
          category: 'delivery',
          priority: 'high',
          orderId: 'ORD-2611-7701',
          subject: 'Courier delivery delay',
          message: 'My order has been in transit for 4 days, please advise.'
        })
      });
      assert.strictEqual(createRes.status, 201);
      const createJson = await createRes.json();
      assert.strictEqual(createJson.success, true);
      assert.ok(createJson.inquiry?.id);
      assert.strictEqual(createJson.inquiry.orderId, 'ORD-2611-7701');
      assert.strictEqual(createJson.inquiry.messages.length, 1);
      const inquiryId = createJson.inquiry.id;

      // 3. Store Admin A sees it and sends reply + private adminNotes
      const adminListRes = await app.request('/api/inquiries?requestType=support', {
        headers: { Authorization: `Bearer ${adminAToken}` }
      });
      assert.strictEqual(adminListRes.status, 200);
      const adminListJson = await adminListRes.json();
      assert.strictEqual(adminListJson.inquiries.length, 1);

      const adminReplyRes = await app.request(`/api/inquiries/${encodeURIComponent(inquiryId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminAToken}` },
        body: JSON.stringify({
          status: 'replied',
          adminNotes: 'INTERNAL: Escalated to Pronto courier dispatcher #42',
          replyMessage: 'We contacted the courier hub and your parcel is scheduled for delivery tomorrow morning.'
        })
      });
      assert.strictEqual(adminReplyRes.status, 200);
      const adminReplyJson = await adminReplyRes.json();
      assert.strictEqual(adminReplyJson.inquiry.messages.length, 2);
      assert.strictEqual(adminReplyJson.inquiry.status, 'replied');

      // 4. Customer A lists own inquiries: sees reply thread, NEVER sees adminNotes
      const custListRes = await app.request('/api/v1/customer/inquiries', {
        headers: { Authorization: `Bearer ${custAToken}` }
      });
      assert.strictEqual(custListRes.status, 200);
      const custListJson = await custListRes.json();
      assert.strictEqual(custListJson.inquiries.length, 1);
      assert.strictEqual(custListJson.inquiries[0].adminNotes, undefined, 'adminNotes must never leak to customer');
      assert.strictEqual(custListJson.inquiries[0].messages.length, 2);

      // 5. Customer B sees empty list and cannot reply to Customer A's inquiry
      const custBListRes = await app.request('/api/v1/customer/inquiries', {
        headers: { Authorization: `Bearer ${custBToken}` }
      });
      assert.strictEqual(custBListRes.status, 200);
      const custBListJson = await custBListRes.json();
      assert.strictEqual(custBListJson.inquiries.length, 0);

      const custBHijack = await app.request(`/api/v1/customer/inquiries/${encodeURIComponent(inquiryId)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custBToken}` },
        body: JSON.stringify({ message: 'Trying to read/reply to another customer ticket' })
      });
      assert.strictEqual(custBHijack.status, 403);

      // 6. Customer A posts follow-up reply -> thread length 3 and status resets to unread for Admin visibility
      const custFollowUp = await app.request(`/api/v1/customer/inquiries/${encodeURIComponent(inquiryId)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custAToken}` },
        body: JSON.stringify({ message: 'Thank you, please call me before arrival.' })
      });
      assert.strictEqual(custFollowUp.status, 200);
      const followJson = await custFollowUp.json();
      assert.strictEqual(followJson.inquiry.messages.length, 3);
      assert.strictEqual(followJson.inquiry.status, 'unread');
      assert.strictEqual(followJson.inquiry.adminNotes, undefined);

      // 7. Cross-tenant Admin B cannot update Tenant A's inquiry
      const crossTenantRes = await app.request(`/api/inquiries/${encodeURIComponent(inquiryId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminBToken}` },
        body: JSON.stringify({ status: 'archived' })
      });
      assert.strictEqual(crossTenantRes.status, 403);
    } finally {
      setNeonSql(prevNeon);
      setUseNeon(prevUseNeon);
      setDbPool(prevDbPool);
      setCachedDb(prevCached);
      setMemoryCachedDb(prevCached);
    }
  });

  await test('SUPPORT-2: Full Store Admin <-> Super Admin support & inquiry workflow + cross-tenant protection + internalNotes redaction', async () => {
    const prevNeon = getNeonSql();
    const prevUseNeon = isUseNeon();
    const prevDbPool = getDbPool();
    const prevCached = getCachedDb();

    const tenantA = 'TNT-SUPA-01';
    const tenantB = 'TNT-SUPB-02';

    const harness = createSupportTestHarness({
      tenants: [
        { id: tenantA, system_uid: tenantA, name: 'Ceylon Spice House', status: 'active', lifecycle_status: 'ACTIVE', onboarding_status: 'COMPLETED' },
        { id: tenantB, system_uid: tenantB, name: 'Galle Tea Traders', status: 'active', lifecycle_status: 'ACTIVE', onboarding_status: 'COMPLETED' }
      ],
      users: [
        { id: 'USR-SA-SUP', tenant_id: 'TNT-SYS-001', email: 'superadmin@platform.lk', name: 'Platform Root', role: 'SuperAdmin', is_active: true },
        { id: 'USR-ADM-A', tenant_id: tenantA, email: 'admin@spicehouse.lk', name: 'Spice Admin', role: 'MerchantAdmin', is_active: true },
        { id: 'USR-ADM-B', tenant_id: tenantB, email: 'admin@galletea.lk', name: 'Tea Admin', role: 'MerchantAdmin', is_active: true }
      ]
    });

    invalidateTenantOnboardingCache(tenantA);
    invalidateTenantOnboardingCache(tenantB);
    setNeonSql(harness.neonSql);
    setUseNeon(true);
    setDbPool(null);
    const cacheDb: any = {
      config: { title: { en: 'Ceylon Spice House' } },
      inquiries: [],
      adminSupportTickets: [],
      auditLogs: []
    };
    setCachedDb(cacheDb);
    setMemoryCachedDb(cacheDb);

    try {
      const app = createApp();
      const saToken = await EdgeAuthService.generateToken({ id: 'USR-SA-SUP', email: 'superadmin@platform.lk', name: 'Platform Root', role: 'SuperAdmin', tenantId: 'TNT-SYS-001' });
      const adminAToken = await EdgeAuthService.generateToken({ id: 'USR-ADM-A', email: 'admin@spicehouse.lk', name: 'Spice Admin', role: 'MerchantAdmin', tenantId: tenantA });
      const adminBToken = await EdgeAuthService.generateToken({ id: 'USR-ADM-B', email: 'admin@galletea.lk', name: 'Tea Admin', role: 'MerchantAdmin', tenantId: tenantB });

      // 1. Store Admin A cannot access Super Admin central support queue
      const saForbidden = await app.request('/api/v1/central/support/tickets', {
        headers: { Authorization: `Bearer ${adminAToken}` }
      });
      assert.strictEqual(saForbidden.status, 403);

      // 2. Store Admin A creates platform support ticket to Super Admin
      const createRes = await app.request('/api/v1/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminAToken}` },
        body: JSON.stringify({
          requestType: 'support',
          category: 'integration',
          priority: 'urgent',
          subject: 'PayHere sandbox webhook signature mismatch',
          message: 'PayHere MD5 signature validation rejects callback payload on checkout.'
        })
      });
      assert.strictEqual(createRes.status, 201);
      const createJson = await createRes.json();
      assert.strictEqual(createJson.success, true);
      const ticketId = createJson.ticket.id;
      assert.ok(ticketId.startsWith('SUP-'));
      assert.strictEqual(createJson.ticket.status, 'open');

      // 3. Store Admin B sees zero tickets for Tenant B and is blocked from Tenant A's ticket
      const listB = await app.request('/api/v1/support/tickets', {
        headers: { Authorization: `Bearer ${adminBToken}` }
      });
      assert.strictEqual(listB.status, 200);
      const listBJson = await listB.json();
      assert.strictEqual(listBJson.tickets.length, 0);

      const hijackReply = await app.request(`/api/v1/support/tickets/${encodeURIComponent(ticketId)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminBToken}` },
        body: JSON.stringify({ message: 'Unauthorized tenant reply' })
      });
      assert.strictEqual(hijackReply.status, 403);

      // 4. Super Admin lists central queue and sees Tenant A ticket with counts
      const centralList = await app.request('/api/v1/central/support/tickets', {
        headers: { Authorization: `Bearer ${saToken}` }
      });
      assert.strictEqual(centralList.status, 200);
      const centralJson = await centralList.json();
      assert.strictEqual(centralJson.tickets.length, 1);
      assert.strictEqual(centralJson.counts.open, 1);
      assert.strictEqual(centralJson.counts.urgent, 1);

      // 5. Super Admin adds internalNotes and replies to Store Admin
      const saUpdate = await app.request(`/api/v1/central/support/tickets/${encodeURIComponent(ticketId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
        body: JSON.stringify({
          status: 'awaiting_merchant',
          internalNotes: 'CONFIDENTIAL OPS NOTE: Check merchant secret salt on edge worker',
          replyMessage: 'Please verify your PayHere Merchant Secret in Provider Adapters -> Save Credentials.'
        })
      });
      assert.strictEqual(saUpdate.status, 200);
      const saUpdateJson = await saUpdate.json();
      assert.strictEqual(saUpdateJson.ticket.internalNotes, 'CONFIDENTIAL OPS NOTE: Check merchant secret salt on edge worker');
      assert.strictEqual(saUpdateJson.ticket.messages.length, 2);

      // 6. Store Admin A fetches tickets: sees Super Admin reply, internalNotes MUST be redacted
      const listA = await app.request('/api/v1/support/tickets', {
        headers: { Authorization: `Bearer ${adminAToken}` }
      });
      assert.strictEqual(listA.status, 200);
      const listAJson = await listA.json();
      assert.strictEqual(listAJson.tickets.length, 1);
      assert.strictEqual(listAJson.tickets[0].status, 'awaiting_merchant');
      assert.strictEqual(listAJson.tickets[0].messages.length, 2);
      assert.strictEqual(listAJson.tickets[0].internalNotes, undefined, 'SuperAdmin internalNotes must never leak to Store Admin');

      // 7. Store Admin A replies back -> status reopens to 'open'
      const adminFollowUp = await app.request(`/api/v1/support/tickets/${encodeURIComponent(ticketId)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminAToken}` },
        body: JSON.stringify({ message: 'Verified the secret and tested again — works now!' })
      });
      assert.strictEqual(adminFollowUp.status, 200);
      const adminFollowJson = await adminFollowUp.json();
      assert.strictEqual(adminFollowJson.ticket.status, 'open');
      assert.strictEqual(adminFollowJson.ticket.messages.length, 3);
      assert.strictEqual(adminFollowJson.ticket.internalNotes, undefined);

      // 8. Store Admin closes ticket, Super Admin sees closed and can mark resolved
      const closeRes = await app.request(`/api/v1/support/tickets/${encodeURIComponent(ticketId)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminAToken}` },
        body: JSON.stringify({ status: 'closed' })
      });
      assert.strictEqual(closeRes.status, 200);
      const closeJson = await closeRes.json();
      assert.strictEqual(closeJson.ticket.status, 'closed');

      const resolveRes = await app.request(`/api/v1/central/support/tickets/${encodeURIComponent(ticketId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saToken}` },
        body: JSON.stringify({ status: 'resolved' })
      });
      assert.strictEqual(resolveRes.status, 200);
      const resolveJson = await resolveRes.json();
      assert.strictEqual(resolveJson.ticket.status, 'resolved');
      assert.ok(resolveJson.ticket.resolvedAt);
    } finally {
      setNeonSql(prevNeon);
      setUseNeon(prevUseNeon);
      setDbPool(prevDbPool);
      setCachedDb(prevCached);
      setMemoryCachedDb(prevCached);
    }
  });

  await test('SUPPORT-3: Home Featured Highlight dynamically adjusts 1, 2, 3, or max 4 desktop columns', async () => {
    assert.strictEqual(getDynamicGridColsClass(1, 4), 'grid-cols-1');
    assert.strictEqual(getDynamicGridColsClass(2, 4), 'grid-cols-1 sm:grid-cols-2');
    assert.strictEqual(getDynamicGridColsClass(3, 4), 'grid-cols-1 sm:grid-cols-3');
    assert.strictEqual(getDynamicGridColsClass(4, 4), 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4');
    assert.strictEqual(getDynamicGridColsClass(8, 4), 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4');

    const scrollerPath = path.resolve(process.cwd(), 'src/components/home/HomeProductScroller.tsx');
    const scrollerSource = fs.readFileSync(scrollerPath, 'utf8');
    assert.ok(scrollerSource.includes('const FEATURED_PAGE_SIZE = 4;'), 'Featured Highlight must cap visible items per page at 4');
    assert.ok(scrollerSource.includes('getDynamicGridColsClass(visibleProducts.length, 4)'), 'Featured Highlight must dynamically compute 1-4 columns');
    assert.ok(scrollerSource.includes('buildProductInquiryWhatsAppUrl'), 'Featured Highlight cards must expose WhatsApp deep-link inquiries');
  });

  await test('SUPPORT-4: WhatsApp deep-link inquiry builder attaches normalized phone & structured product/service/info context', async () => {
    // 1. Phone extraction & Sri Lankan local leading-zero normalization
    assert.strictEqual(resolveMerchantWhatsAppPhone({ socialWhatsapp: '077 123 4567' }), '94771234567');
    assert.strictEqual(resolveMerchantWhatsAppPhone({ socialProfiles: { whatsapp: { url: 'https://wa.me/94719876543' } } as any }), '94719876543');
    assert.strictEqual(resolveMerchantWhatsAppPhone({ contactPhone: '+94-11-2345678' }), '94112345678');

    // 2. Product inquiry payload & deep-link URL
    const retailConfig: any = {
      title: { en: 'Serendib Botanicals' },
      socialWhatsapp: '0775551234',
      workflowType: 'cart'
    };
    const product: any = {
      id: 'PRD-001',
      sku: 'CIN-ALBA-250',
      customId: 'LOT-88',
      name: { en: 'Ceylon Alba Cinnamon' },
      description: { en: 'Single-origin Alba grade quills harvested in Matara.' },
      attributes: 'Grade: Alba | Origin: Matara',
      price: 3200,
      discountPrice: 2850,
      stock: 14
    };
    const variant: any = {
      id: 'VAR-250G',
      sku: 'CIN-ALBA-250G',
      name: '250g Vacuum Pack',
      price: 2850,
      stock: 14,
      specifications: { Moisture: '< 10%' }
    };

    const prodMsg = buildProductInquiryWhatsAppMessage({
      config: retailConfig,
      product,
      categoryName: 'Spices',
      variant,
      quantity: 2,
      customNote: 'Do you ship wholesale cartons to Kandy?',
      pageUrl: 'https://example.test/shop?product=PRD-001'
    });
    assert.ok(prodMsg.includes('*Product Inquiry — Serendib Botanicals*'));
    assert.ok(prodMsg.includes('Item: Ceylon Alba Cinnamon'));
    assert.ok(prodMsg.includes('SKU / Ref: CIN-ALBA-250G (ID: LOT-88)'));
    assert.ok(prodMsg.includes('Category: Spices'));
    assert.ok(prodMsg.includes('Option / Variant: 250g Vacuum Pack'));
    assert.ok(prodMsg.includes('Quantity Requested: 2'));
    assert.ok(prodMsg.includes('Listed Price: Rs. 2,850'));
    assert.ok(prodMsg.includes('Specifications: Moisture: < 10%'));
    assert.ok(prodMsg.includes('Reference Link: https://example.test/shop?product=PRD-001'));
    assert.ok(prodMsg.includes('Inquiry Message: Do you ship wholesale cartons to Kandy?'));

    const prodUrl = buildProductInquiryWhatsAppUrl({
      config: retailConfig,
      product,
      categoryName: 'Spices',
      variant,
      quantity: 2,
      customNote: 'Do you ship wholesale cartons to Kandy?',
      pageUrl: 'https://example.test/shop?product=PRD-001'
    });
    assert.ok(prodUrl.startsWith('https://wa.me/94775551234?text='));
    assert.ok(decodeURIComponent(prodUrl.split('?text=')[1]).includes('CIN-ALBA-250G'));

    // 3. Service / quote-mode inquiry
    const serviceConfig: any = {
      title: { en: 'Lanka Solar Engineering' },
      contactPhone: '+94770001122',
      workflowType: 'quote',
      hideProductPrices: true
    };
    const serviceMsg = buildProductInquiryWhatsAppMessage({
      config: serviceConfig,
      product: { id: 'SRV-1', name: { en: '5kW Hybrid Solar Audit' }, price: 0, stock: 5 } as any,
      pageUrl: 'https://example.test/shop?product=SRV-1'
    });
    assert.ok(serviceMsg.includes('*Service / Solution Inquiry — Lanka Solar Engineering*'));
    assert.ok(serviceMsg.includes('Pricing: Quotation / Qualification Required'));

    // 4. General / additional information inquiry
    const infoMsg = buildGeneralInquiryWhatsAppMessage({
      config: retailConfig,
      inquiryType: 'Additional Information Inquiry',
      topic: 'ISO-22000 Cold Press Extraction',
      categoryName: 'Quality Standards',
      subject: 'Export Certificate Request',
      customerName: 'Nimal Silva',
      customerEmail: 'nimal@example.lk',
      additionalDetails: 'Low-temperature mechanical extraction preserving polyphenols.',
      message: 'Please email the latest lab report.',
      pageUrl: 'https://example.test/'
    });
    assert.ok(infoMsg.includes('Topic / Section: ISO-22000 Cold Press Extraction'));
    assert.ok(infoMsg.includes('Department / Category: Quality Standards'));
    assert.ok(infoMsg.includes('Subject: Export Certificate Request'));
    assert.ok(infoMsg.includes('Customer Name: Nimal Silva'));
    assert.ok(infoMsg.includes('Attached Content: Low-temperature mechanical extraction'));

    const infoUrl = buildGeneralInquiryWhatsAppUrl({
      config: retailConfig,
      topic: 'ISO-22000 Cold Press Extraction',
      pageUrl: 'https://example.test/'
    });
    assert.ok(infoUrl.startsWith('https://wa.me/94775551234?text='));
  });

  await test('SUPPORT-5: Home page Add to Cart / Quick Add and WhatsApp inquiry share an equal 50/50 column split', async () => {
    const actionBarPath = path.resolve(process.cwd(), 'src/components/home/components/ProductCardActionBar.tsx');
    const actionBarSource = fs.readFileSync(actionBarPath, 'utf8');
    assert.ok(
      actionBarSource.includes('grid grid-cols-2 gap-2 w-full'),
      'ProductCardActionBar must use a 50/50 grid-cols-2 split inside the card column'
    );
    assert.ok(
      actionBarSource.includes('min-h-[40px]') && actionBarSource.includes('whitespace-nowrap'),
      'Split action buttons must maintain 40px+ touch targets and single-line label discipline'
    );

    const homeCardFiles = [
      'src/components/home/HomeProductScroller.tsx',
      'src/components/home/components/StorefrontProductCard.tsx',
      'src/components/home/HomeDirectShoppingHub.tsx',
      'src/components/home/layouts/MinimalistHomeLayout.tsx',
      'src/components/home/layouts/SageHomeLayout.tsx',
      'src/components/home/layouts/VintageHomeLayout.tsx'
    ];
    for (const relPath of homeCardFiles) {
      const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      assert.ok(
        src.includes('ProductCardActionBar'),
        `${relPath} must render ProductCardActionBar for 50/50 Add to Cart + WhatsApp layout`
      );
    }
  });

  await test('SUPPORT-6: Desktop bottom-left recently ordered popup supports admin enable/disable toggle, random catalog items, and privacy-safe actual orders', async () => {
    // 1. Default & explicit config gates
    assert.strictEqual(isRecentOrdersPopupEnabled(undefined), true);
    assert.strictEqual(isRecentOrdersPopupEnabled({ enableRecentOrdersPopup: true }), true);
    assert.strictEqual(isRecentOrdersPopupEnabled({ enableRecentOrdersPopup: false }), false);
    assert.strictEqual(isRecentOrdersPopupEnabled({ pageSections: { home: { recentOrdersPopup: false } } }), false);
    assert.strictEqual(isRecentOrdersPopupEnabled({ enableRecentOrdersPopup: true, pageSections: { home: { recentOrdersPopup: true } } }), true);
    assert.strictEqual(getRecentOrdersPopupSource(undefined), 'random');
    assert.strictEqual(getRecentOrdersPopupSource({ recentOrdersPopupSource: 'random' }), 'random');
    assert.strictEqual(getRecentOrdersPopupSource({ recentOrdersPopupSource: 'actual' }), 'actual');

    // 2. Customer display & city sanitization (zero PII leakage)
    assert.strictEqual(formatOrderCustomerDisplayName('Thilini Alwis'), 'Thilini A.');
    assert.strictEqual(extractOrderCity({ district: 'Kandy', shippingAddress: 'No 12, Peradeniya Rd, Kandy' }), 'Kandy');
    assert.strictEqual(extractOrderCity({ district: 'Default', shippingAddress: '45 Temple Lane, Galle' }), 'Galle');

    const highlights = buildSanitizedRecentOrderHighlights([
      {
        id: 'ORD-CANCELLED',
        customerName: 'Secret Cancelled User',
        customerEmail: 'cancelled@example.com',
        customerPhone: '0779999999',
        shippingAddress: 'Private Street 99, Colombo',
        district: 'Colombo',
        status: 'cancelled',
        createdAt: '2026-11-26T09:00:00Z',
        items: [{ productId: 'PRD-X', name: 'Hidden', price: 100, quantity: 1 }]
      } as any,
      {
        id: 'ORD-OLD',
        customerName: 'Nimal Fernando',
        customerEmail: 'nimal@example.com',
        customerPhone: '0771111111',
        shippingAddress: '12 Lake Road, Kurunegala',
        district: 'Kurunegala',
        status: 'delivered',
        createdAt: '2026-11-25T10:00:00Z',
        items: [{ productId: 'PRD-OLD', name: 'Ceylon Pepper', price: 900, quantity: 1 }]
      } as any,
      {
        id: 'ORD-NEW',
        customerName: 'Thilini Alwis',
        customerEmail: 'thilini@example.com',
        customerPhone: '0772222222',
        shippingAddress: '88 Galle Road, Colombo 03',
        district: 'Colombo',
        status: 'confirmed',
        createdAt: '2026-11-26T10:00:00Z',
        items: [{ productId: 'PRD-NEW', name: 'Alba Cinnamon', price: 2400, quantity: 2 }]
      } as any
    ]);

    assert.strictEqual(highlights.length, 2, 'Cancelled orders must be excluded');
    assert.strictEqual(highlights[0].productId, 'PRD-NEW', 'Most recent non-cancelled order must be ordered first');
    assert.strictEqual(highlights[0].customerDisplayName, 'Thilini A.');
    assert.strictEqual(highlights[0].location, 'Colombo');
    assert.strictEqual((highlights[0] as any).customerEmail, undefined);
    assert.strictEqual((highlights[0] as any).customerPhone, undefined);
    assert.strictEqual((highlights[0] as any).shippingAddress, undefined);

    // 3. Component & admin UI wiring verification (Page Sections + Appearance settings)
    const toastSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/home/components/StorefrontSocialProofToast.tsx'), 'utf8');
    assert.ok(toastSrc.includes('hidden md:flex'), 'Popup must be scoped to desktop view');
    assert.ok(toastSrc.includes('bottom-6 left-5'), 'Popup must be positioned at bottom-left corner');
    assert.ok(toastSrc.includes('isRecentOrdersPopupEnabled'), 'Popup must honor admin enable/disable toggle');
    assert.ok(toastSrc.includes('getRecentOrdersPopupSource'), 'Popup must support switching between random and actual order sources');

    const sectionsMgrSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/cms/components/CmsSectionsManager.tsx'), 'utf8');
    const sectionDefsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/cms/components/sections/sectionDefinitions.ts'), 'utf8');
    assert.ok(sectionDefsSrc.includes("key: 'recentOrdersPopup'"), 'Page Sections definitions must expose recentOrdersPopup toggle');
    assert.ok(sectionsMgrSrc.includes('homeSections'), 'Page Sections Manager must wire homeSections definitions');
    assert.ok(sectionsMgrSrc.includes('enableRecentOrdersPopup'), 'Page Sections Manager must sync enableRecentOrdersPopup');
    assert.ok(sectionsMgrSrc.includes('recentOrdersPopupSource'), 'Page Sections Manager must allow assigning random vs actual orders');

    const adminCardSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/admin/configuration/components/general/AdminAppearanceCards.tsx'), 'utf8');
    const engagementCardSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/admin/configuration/components/general/StorefrontEngagementCards.tsx'), 'utf8');
    assert.ok(adminCardSrc.includes('StorefrontEngagementCards'), 'AdminAppearanceCards must compose StorefrontEngagementCards');
    assert.ok(engagementCardSrc.includes('enableRecentOrdersPopup'), 'Admin card must toggle enableRecentOrdersPopup');
    assert.ok(engagementCardSrc.includes('recentOrdersPopupSource'), 'Admin card must allow assigning actual vs random items');
  });

  await test('SUPPORT-7: Per-viewport Home section visibility & Home/Shop mobile/tablet/desktop product grid column configuration', async () => {
    assert.strictEqual(DEFAULT_PRODUCT_GRID_COLUMNS.home.mobile, 1);
    assert.strictEqual(DEFAULT_PRODUCT_GRID_COLUMNS.home.tablet, 'auto');
    assert.strictEqual(DEFAULT_PRODUCT_GRID_COLUMNS.home.desktop, 'auto');
    assert.strictEqual(DEFAULT_PRODUCT_GRID_COLUMNS.shop.mobile, 1);
    assert.strictEqual(DEFAULT_PRODUCT_GRID_COLUMNS.shop.tablet, 'auto');
    assert.strictEqual(DEFAULT_PRODUCT_GRID_COLUMNS.shop.desktop, 'auto');

    assert.strictEqual(
      getConfiguredProductGridClass(undefined, 'shop', 1, { defaultMaxDesktop: 3, defaultMaxTablet: 2 }),
      'grid-cols-1 md:grid-cols-1 lg:grid-cols-1'
    );
    assert.strictEqual(
      getConfiguredProductGridClass(undefined, 'shop', 3, { defaultMaxDesktop: 3, defaultMaxTablet: 2 }),
      'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
    );
    assert.strictEqual(
      getConfiguredProductGridClass(undefined, 'home', 4, { defaultMaxDesktop: 4, defaultMaxTablet: 2 }),
      'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
    );

    const customConfig: any = {
      pageSections: {
        homeViewports: {
          mobile: { hero: false, brandStory: true, recentOrdersPopup: true },
          tablet: { hero: true, brandStory: false, recentOrdersPopup: false },
          desktop: { hero: true, brandStory: true, recentOrdersPopup: true }
        },
        productGridColumns: {
          home: { mobile: 2, tablet: 3, desktop: 3 },
          shop: { mobile: 2, tablet: 'auto', desktop: 4 }
        }
      }
    };

    assert.strictEqual(getHomeSectionVisibilityClass(customConfig, 'hero', 'block'), 'hidden md:block');
    assert.strictEqual(getHomeSectionVisibilityClass(customConfig, 'brandStory', 'block'), 'block md:hidden lg:block');
    assert.strictEqual(getHomeSectionVisibilityClass(customConfig, 'recentOrdersPopup', 'flex'), 'flex md:hidden lg:flex');
    assert.strictEqual(isHomeSectionVisibleOnViewport({ pageSections: { home: { hero: false } } } as any, 'hero', 'desktop'), false);
    assert.strictEqual(isHomeSectionVisibleAnywhere({ pageSections: { home: { hero: false } } } as any, 'hero'), false);

    assert.strictEqual(isMobileTwoColumnGrid(customConfig, 'shop', 3), true);
    assert.strictEqual(isMobileTwoColumnGrid(customConfig, 'shop', 1), false);
    assert.strictEqual(
      getConfiguredProductGridClass(customConfig, 'home', 4, { defaultMaxDesktop: 4, defaultMaxTablet: 2 }),
      'grid-cols-2 md:grid-cols-3 lg:grid-cols-3'
    );
    assert.strictEqual(
      getConfiguredProductGridClass(customConfig, 'shop', 5, { defaultMaxDesktop: 3, defaultMaxTablet: 2 }),
      'grid-cols-2 md:grid-cols-2 lg:grid-cols-4'
    );

    assert.deepStrictEqual(
      normalizeProductGridColumnsConfig({ home: { mobile: 99 as any, tablet: 5 as any, desktop: 2 } }),
      {
        home: { mobile: 1, tablet: 'auto', desktop: 2 },
        shop: { mobile: 1, tablet: 'auto', desktop: 'auto' }
      }
    );
  });
}

// Allow standalone execution
const isDirectRun = typeof process !== 'undefined' && process.argv[1] && process.argv[1].includes('supportAndInquiriesWorkflowSuite');
if (isDirectRun) {
  (async () => {
    let failed = 0;
    await runSupportAndInquiriesWorkflowSuite(async (name, fn) => {
      try {
        await fn();
        console.log(`PASS: ${name}`);
      } catch (err: any) {
        failed++;
        console.error(`FAIL: ${name}\n`, err?.stack || err);
      }
    });
    if (failed > 0) process.exit(1);
    console.log('ALL SUPPORT & INQUIRIES WORKFLOW TESTS PASSED.');
  })();
}
