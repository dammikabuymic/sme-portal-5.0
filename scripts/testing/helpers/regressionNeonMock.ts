import {
  getNeonSql,
  setNeonSql,
  isUseNeon,
  setUseNeon,
  getDbPool,
  setDbPool,
  getCachedDb,
  setCachedDb
} from '../../../src/server/kernel';
import { resetBankSlipMemoryStore } from '../../../src/server/services/bankSlipService';
import { getDefaultTenant, TenantOnboardingStatus } from '../../../src/server/middleware/tenantGuard';
import {
  resolveCanonicalTenantId,
  CANONICAL_DEFAULT_TENANT_ID,
  CANONICAL_SYSTEM_TENANT_ID,
  isDefaultTenantIdentifier,
  generateDeterministicSystemId,
  ID_PREFIX
} from '../../../src/utils/idGenerator';
import { LEGACY_SAMPLE_PRODUCT_IDS, LEGACY_SAMPLE_CATEGORY_IDS } from '../../../src/utils/industrySync';

export interface RegressionNeonOptions {
  completedTenants?: string[];
  pendingTenants?: string[];
  tenants?: any[];
  products?: any[];
  categories?: any[];
  orders?: any[];
  payments?: any[];
  bank_slips?: any[];
  pending_uploads?: any[];
  inventory_reservations?: any[];
  webhook_events?: any[];
  coupons?: any[];
  referral_promoters?: any[];
  promotion_events?: any[];
  customers?: any[];
  users?: any[];
  industry_seed_templates?: any[];
  site_templates?: any[];
}

function canonTenant(id: any): string {
  if (id === null || id === undefined) return CANONICAL_DEFAULT_TENANT_ID;
  const s = String(id).trim();
  if (!s) return CANONICAL_DEFAULT_TENANT_ID;
  return resolveCanonicalTenantId(s);
}

function tenantMatches(rowTenantId: any, targetTenantId: any): boolean {
  if (!targetTenantId) return true;
  if (!rowTenantId && isDefaultTenantIdentifier(String(targetTenantId))) return true;
  return canonTenant(rowTenantId) === canonTenant(targetTenantId);
}

function makeTenantRow(tenantId: string, onboardingStatus: TenantOnboardingStatus) {
  const canonicalId = resolveCanonicalTenantId(tenantId);
  const def = getDefaultTenant(canonicalId);
  const systemUid = canonicalId === CANONICAL_DEFAULT_TENANT_ID
    ? CANONICAL_DEFAULT_TENANT_ID
    : generateDeterministicSystemId(ID_PREFIX.TENANT, canonicalId, def.name);
  return {
    id: canonicalId,
    raw_id: tenantId,
    system_uid: systemUid,
    name: def.name,
    plan_type: def.planType,
    trial_ends_at: new Date(def.trialEndsAt).toISOString(),
    max_couriers: def.maxCouriers,
    max_products: def.maxProducts,
    allowed_couriers: def.allowedCouriers,
    allowed_payment_methods: def.allowedPaymentMethods,
    features: def.features,
    onboarding_status: onboardingStatus,
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

function splitTopLevelSqlList(tupleStr: string): string[] {
  const result: string[] = [];
  let current = '';
  let inString = false;
  let parenDepth = 0;

  for (let i = 0; i < tupleStr.length; i++) {
    const ch = tupleStr[i];
    if (ch === "'") {
      if (inString && tupleStr[i + 1] === "'") {
        current += "''";
        i++;
        continue;
      }
      inString = !inString;
      current += ch;
    } else if (!inString && ch === '(') {
      parenDepth++;
      current += ch;
    } else if (!inString && ch === ')') {
      parenDepth--;
      current += ch;
    } else if (!inString && parenDepth === 0 && ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) result.push(current.trim());
  return result;
}

function evalSqlExpr(rawExpr: string, params: any[]): any {
  const trimmed = rawExpr.trim();
  // Strip trailing Postgres casts like ::jsonb or ::text[]
  const withoutCast = trimmed.replace(/::[a-zA-Z0-9_\[\]\s]+$/i, '').trim();

  const paramMatch = withoutCast.match(/^\$(\d+)$/);
  if (paramMatch) {
    const idx = Number(paramMatch[1]) - 1;
    const val = params[idx];
    return val instanceof Date ? val.toISOString() : val;
  }

  if (/^NULL$/i.test(withoutCast)) return null;
  if (/^TRUE$/i.test(withoutCast)) return true;
  if (/^FALSE$/i.test(withoutCast)) return false;
  if (/^(CURRENT_TIMESTAMP|NOW\(\))$/i.test(withoutCast)) return new Date().toISOString();

  if (/^COALESCE\(/i.test(withoutCast) && withoutCast.endsWith(')')) {
    const inner = withoutCast.slice(9, -1);
    const parts = splitTopLevelSqlList(inner);
    for (const p of parts) {
      const evaluated = evalSqlExpr(p, params);
      if (evaluated !== null && evaluated !== undefined) return evaluated;
    }
    return null;
  }

  if (withoutCast.startsWith("'") && withoutCast.endsWith("'")) {
    return withoutCast.slice(1, -1).replace(/''/g, "'");
  }

  if (/^-?\d+(\.\d+)?$/.test(withoutCast)) {
    return Number(withoutCast);
  }

  return withoutCast;
}

function parseInsertStatement(sqlText: string, params: any[]): {
  table: string;
  row: Record<string, any>;
  onConflictClause: string;
} | null {
  const headerMatch = sqlText.match(/INSERT INTO\s+"?([a-zA-Z0-9_]+)"?\s*\(([^)]+)\)\s*VALUES\s*\(/i);
  if (!headerMatch || headerMatch.index === undefined) return null;

  const table = headerMatch[1].toLowerCase();
  const cols = headerMatch[2]
    .split(',')
    .map((c) => c.trim().replace(/"/g, '').toLowerCase());

  const valuesStartIdx = headerMatch.index + headerMatch[0].length;
  let depth = 1;
  let inString = false;
  let i = valuesStartIdx;

  while (i < sqlText.length && depth > 0) {
    const ch = sqlText[i];
    if (ch === "'") {
      if (inString && sqlText[i + 1] === "'") {
        i += 2;
        continue;
      }
      inString = !inString;
    } else if (!inString) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
    }
    i++;
  }

  if (depth !== 0) return null;

  const tupleContent = sqlText.slice(valuesStartIdx, i - 1);
  const tail = sqlText.slice(i).trim();
  const valueTokens = splitTopLevelSqlList(tupleContent);

  const row: Record<string, any> = {};
  for (let idx = 0; idx < cols.length && idx < valueTokens.length; idx++) {
    row[cols[idx]] = evalSqlExpr(valueTokens[idx], params);
  }

  return {
    table,
    row,
    onConflictClause: tail
  };
}

function tryParseJson(val: any): any {
  if (typeof val !== 'string') return val;
  const t = val.trim();
  if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) {
    try {
      return JSON.parse(t);
    } catch {
      return val;
    }
  }
  return val;
}

export function createRegressionNeonHarness(options: RegressionNeonOptions = {}) {
  const seededTenants: any[] = JSON.parse(JSON.stringify(options.tenants || []));

  const ensureSeedTenant = (tid: string, status: TenantOnboardingStatus) => {
    const canonical = resolveCanonicalTenantId(tid);
    const existing = seededTenants.find(
      (t) => canonTenant(t.id) === canonical || t.id === tid || t.system_uid === canonical
    );
    if (!existing) {
      seededTenants.push(makeTenantRow(tid, status));
    } else {
      existing.onboarding_status = status;
    }
  };

  for (const t of options.completedTenants || []) {
    ensureSeedTenant(t, 'COMPLETED');
  }
  for (const t of options.pendingTenants || []) {
    ensureSeedTenant(t, 'PENDING_SETUP');
  }

  const db: Record<string, any[]> = {
    tenants: seededTenants,
    users: JSON.parse(JSON.stringify(options.users || [])),
    products: JSON.parse(JSON.stringify(options.products || [])),
    categories: JSON.parse(JSON.stringify(options.categories || [])),
    orders: JSON.parse(JSON.stringify(options.orders || [])),
    payments: JSON.parse(JSON.stringify(options.payments || [])),
    payment_audit_logs: [],
    payment_audit_events: [],
    bank_slips: JSON.parse(JSON.stringify(options.bank_slips || [])),
    pending_uploads: JSON.parse(JSON.stringify(options.pending_uploads || [])),
    receipt_verification_sequences: [],
    receipt_cleanup_queue: [],
    inventory_reservations: JSON.parse(JSON.stringify(options.inventory_reservations || [])),
    webhook_events: JSON.parse(JSON.stringify(options.webhook_events || [])),
    coupons: JSON.parse(JSON.stringify(options.coupons || [])),
    referral_promoters: JSON.parse(JSON.stringify(options.referral_promoters || [])),
    promotion_events: JSON.parse(JSON.stringify(options.promotion_events || [])),
    customers: JSON.parse(JSON.stringify(options.customers || [])),
    referral_tracking: [],
    industries: [],
    industry_seed_templates: JSON.parse(JSON.stringify(options.industry_seed_templates || [])),
    industry_seed_batches: [],
    site_templates: JSON.parse(JSON.stringify(options.site_templates || [])),
    store_config: [],
    system_configuration: [],
    store_database: [],
    glossary: [],
    audit_logs: [],
    shipments: [],
    entitlements: []
  };

  function parseParams(strings: TemplateStringsArray | string, values: any[]) {
    if (typeof strings === 'string') {
      return { text: strings, params: Array.isArray(values[0]) && values.length === 1 ? values[0] : values };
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

    const readTable = (name: string) => {
      if (txPending && txPending[name]) return txPending[name];
      if (!db[name]) db[name] = [];
      return db[name];
    };

    const writeTable = (name: string) => {
      if (txPending) {
        if (!txPending[name]) txPending[name] = JSON.parse(JSON.stringify(db[name] || []));
        return txPending[name];
      }
      if (!db[name]) db[name] = [];
      return db[name];
    };

    // DDL & Migration metadata checks
    if (/^(ALTER TABLE|CREATE TABLE|CREATE\s+(UNIQUE\s+)?INDEX|DROP\s+)/i.test(text)) {
      return [];
    }
    if (text.includes('information_schema.columns')) {
      return [{ 1: 1, exists: 1 }];
    }
    if (text.includes('information_schema.tables')) {
      return [{ exists: 1 }];
    }

    // -------------------------------------------------------------------------
    // TENANTS
    // -------------------------------------------------------------------------
    if (/^SELECT .+ FROM tenants/i.test(text)) {
      const tenants = readTable('tenants');
      if (params.length === 0) return JSON.parse(JSON.stringify(tenants));
      const rows = tenants.filter((t) =>
        params.some(
          (p) =>
            p !== null &&
            p !== undefined &&
            (t.id === p ||
              t.raw_id === p ||
              t.system_uid === p ||
              canonTenant(t.id) === canonTenant(String(p)))
        )
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO tenants/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('tenants');
      const incomingId = String(parsed.row.id || CANONICAL_DEFAULT_TENANT_ID);
      const canonical = canonTenant(incomingId);
      const existing = rows.find((t) => canonTenant(t.id) === canonical || t.id === incomingId);
      const isDoNothing = /ON CONFLICT[^;]*DO NOTHING/i.test(parsed.onConflictClause);
      if (existing) {
        if (isDoNothing) return [];
        const prevStatus = existing.onboarding_status;
        Object.assign(existing, {
          ...parsed.row,
          system_uid: existing.system_uid || parsed.row.system_uid,
          allowed_couriers: tryParseJson(parsed.row.allowed_couriers) ?? existing.allowed_couriers,
          allowed_payment_methods: tryParseJson(parsed.row.allowed_payment_methods) ?? existing.allowed_payment_methods,
          features: tryParseJson(parsed.row.features) ?? existing.features,
          onboarding_status: parsed.row.onboarding_status || prevStatus || 'COMPLETED',
          updated_at: new Date().toISOString()
        });
      } else {
        rows.push({
          ...makeTenantRow(incomingId, (parsed.row.onboarding_status as TenantOnboardingStatus) || 'COMPLETED'),
          ...parsed.row,
          allowed_couriers: tryParseJson(parsed.row.allowed_couriers),
          allowed_payment_methods: tryParseJson(parsed.row.allowed_payment_methods),
          features: tryParseJson(parsed.row.features),
          onboarding_status: parsed.row.onboarding_status || 'COMPLETED'
        });
      }
      return [];
    }

    if (/^UPDATE tenants/i.test(text)) {
      const rows = writeTable('tenants');
      if (text.includes('onboarding_status')) {
        const target = rows.find((t) => params.some((p) => canonTenant(t.id) === canonTenant(p) || t.id === p));
        if (target && params[0]) {
          target.onboarding_status = params[0];
          target.updated_at = new Date().toISOString();
        }
      } else if (text.includes('SET lifecycle_status = $2, plan_type = $3')) {
        const target = rows.find((t) => canonTenant(t.id) === canonTenant(params[0]) || t.id === params[0]);
        if (target) {
          target.lifecycle_status = params[1];
          target.plan_type = params[2];
          target.max_couriers = Number(params[3] ?? target.max_couriers);
          target.max_products = Number(params[4] ?? target.max_products);
          target.allowed_couriers = tryParseJson(params[5]) ?? target.allowed_couriers;
          target.allowed_payment_methods = tryParseJson(params[6]) ?? target.allowed_payment_methods;
          target.features = tryParseJson(params[7]) ?? target.features;
          target.config_version = Number(params[8] ?? (target.config_version || 1) + 1);
          target.updated_at = new Date().toISOString();
        }
      } else if (text.includes('SET lifecycle_status = $2, config_version = $3')) {
        const target = rows.find((t) => canonTenant(t.id) === canonTenant(params[0]) || t.id === params[0]);
        if (target) {
          target.lifecycle_status = params[1];
          target.config_version = Number(params[2] ?? (target.config_version || 1) + 1);
          target.updated_at = new Date().toISOString();
        }
      } else if (text.includes('SET trial_ends_at = $2')) {
        const target = rows.find((t) => canonTenant(t.id) === canonTenant(params[0]) || t.id === params[0]);
        if (target && params[1]) {
          target.trial_ends_at = params[1];
          target.updated_at = new Date().toISOString();
        }
      }
      return [];
    }

    // -------------------------------------------------------------------------
    // USERS
    // -------------------------------------------------------------------------
    if (/^SELECT is_active FROM users/i.test(text)) {
      const u = readTable('users').find((r) => r.id === params[0]);
      return u ? [{ is_active: u.is_active !== false }] : [];
    }
    if (/^SELECT .+ FROM users/i.test(text)) {
      const users = readTable('users');
      if (params.length === 0) return JSON.parse(JSON.stringify(users));
      const key = String(params[0] || '').toLowerCase().trim();
      const rows = users.filter(
        (u) =>
          String(u.email || '').toLowerCase().trim() === key ||
          u.id === params[0] ||
          tenantMatches(u.tenant_id, params[0])
      );
      return JSON.parse(JSON.stringify(rows));
    }

    // -------------------------------------------------------------------------
    // CATEGORIES
    // -------------------------------------------------------------------------
    if (/^SELECT .+ FROM categories/i.test(text)) {
      const cats = readTable('categories');
      if (/WHERE tenant_id =/i.test(text)) {
        return JSON.parse(JSON.stringify(cats.filter((c) => tenantMatches(c.tenant_id, params[0]))));
      }
      if (/WHERE UPPER\(custom_id\)/i.test(text) || text.includes('UPPER(custom_id)')) {
        const [dbTenant, cid, selfId] = params;
        const rows = cats.filter(
          (c) =>
            tenantMatches(c.tenant_id, dbTenant) &&
            c.custom_id &&
            String(c.custom_id).toUpperCase() === String(cid).toUpperCase() &&
            c.id !== selfId
        );
        return JSON.parse(JSON.stringify(rows.slice(0, 1)));
      }
      return JSON.parse(JSON.stringify(cats));
    }

    if (/^INSERT INTO categories/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('categories');
      const incoming = {
        ...parsed.row,
        name: tryParseJson(parsed.row.name),
        description: tryParseJson(parsed.row.description),
        created_at: parsed.row.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const existing = rows.find((c) => c.id === incoming.id);
      if (existing) {
        if (/WHERE categories\.is_customized = FALSE/i.test(parsed.onConflictClause) && existing.is_customized) {
          return [];
        }
        Object.assign(existing, incoming);
      } else {
        rows.push(incoming);
      }
      return [];
    }

    if (/^DELETE FROM categories/i.test(text)) {
      const rows = writeTable('categories');
      const prods = readTable('products');
      const referencedCategoryIds = new Set(prods.map((p) => p.category_id).filter(Boolean));
      const deleted: any[] = [];

      if (text.includes('WHERE id =') && text.includes('AND tenant_id =')) {
        const [id, dbTenant] = params;
        const remaining = rows.filter((c) => {
          const match = c.id === id && tenantMatches(c.tenant_id, dbTenant);
          if (match) deleted.push(c);
          return !match;
        });
        db.categories = remaining;
        if (txPending) txPending.categories = remaining;
        return deleted;
      }

      // Industry cleanup / switch deletes
      const isDefault = text.includes("'TNT-DEF-001', 'default-tenant', 'default'");
      const paramOffset = isDefault ? 0 : 1;
      const targetTenant = isDefault ? CANONICAL_DEFAULT_TENANT_ID : params[0];
      const industryId = params[paramOffset];

      const remaining = rows.filter((c) => {
        if (!tenantMatches(c.tenant_id, targetTenant)) return true;
        if (text.includes('category_id IS NOT NULL') && referencedCategoryIds.has(c.id)) return true;

        if (text.includes('industrySeedService') || text.includes('seed_industry_id !=') || text.includes('cat-spices')) {
          const sampleCond =
            c.is_customized === false &&
            c.is_sample_seed === true &&
            ((c.seed_industry_id && c.seed_industry_id !== industryId) ||
              (LEGACY_SAMPLE_CATEGORY_IDS.includes(c.id) &&
                (c.seed_identifier || c.seed_industry_id) &&
                industryId !== 'spices_condiments'));
          const catNameEn = typeof c.name === 'object' ? c.name?.en : '';
          const spiceLegacy =
            industryId !== 'spices_condiments' &&
            (['cat-spices', 'CAT-SPIC-001', 'cat-herbs', 'cat-tea', 'cat-teas', 'cat-coconut'].includes(c.id) ||
              ['cat-spices', 'cat-herbs', 'seed-baseline-cat-spices', 'seed-baseline-cat-tea', 'seed-baseline-cat-coconut'].includes(c.seed_identifier) ||
              (['CAT-TEAS-002', 'CAT-COCO-003'].includes(c.id) &&
                (!c.is_customized ||
                  c.is_sample_seed === true ||
                  !catNameEn ||
                  ['Ceylon Spices', 'Artisanal Ceylon Tea', 'Organic Coconut Products'].includes(catNameEn))));
          if (sampleCond || spiceLegacy) {
            deleted.push({ id: c.id });
            return false;
          }
          return true;
        }

        // industrySampleCleanup
        const isSeedRemovable =
          c.is_sample_seed === true &&
          c.is_customized === false &&
          (c.seed_industry_id || c.seed_identifier);
        if (isSeedRemovable) {
          deleted.push({ id: c.id });
          return false;
        }
        return true;
      });

      if (txPending) txPending.categories = remaining;
      else db.categories = remaining;
      return deleted;
    }

    // -------------------------------------------------------------------------
    // PRODUCTS
    // -------------------------------------------------------------------------
    if (/^SELECT tenant_id, COUNT\(\*\)/i.test(text) && text.includes('FROM products')) {
      const grouped = new Map<string, number>();
      for (const p of readTable('products')) {
        const tid = canonTenant(p.tenant_id);
        grouped.set(tid, (grouped.get(tid) || 0) + 1);
      }
      return Array.from(grouped.entries()).map(([tenant_id, cnt]) => ({ tenant_id, cnt }));
    }

    if (/^SELECT COUNT\(\*\)/i.test(text) && text.includes('FROM products')) {
      const prods = readTable('products');
      const filtered = params.length > 0 ? prods.filter((p) => tenantMatches(p.tenant_id, params[0])) : prods;
      return [{ count: filtered.length }];
    }

    if (/^SELECT id, is_sample_seed, seed_industry_id, is_customized FROM products/i.test(text)) {
      const prods = readTable('products');
      const isDefault = text.includes("'TNT-DEF-001'");
      const filtered = isDefault
        ? prods.filter((p) => tenantMatches(p.tenant_id, CANONICAL_DEFAULT_TENANT_ID))
        : prods.filter((p) => tenantMatches(p.tenant_id, params[0]));
      return JSON.parse(JSON.stringify(filtered));
    }

    if (/^SELECT id FROM products/i.test(text) && text.includes('UPPER(custom_id)')) {
      const [dbTenant, cid, selfId] = params;
      const rows = readTable('products').filter(
        (p) =>
          tenantMatches(p.tenant_id, dbTenant) &&
          p.custom_id &&
          String(p.custom_id).toUpperCase() === String(cid).toUpperCase() &&
          p.id !== selfId
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^SELECT .+ FROM products/i.test(text)) {
      const prods = readTable('products');
      if (text.includes('WHERE id =') && text.includes('AND tenant_id =')) {
        const rows = prods.filter((p) => p.id === params[0] && tenantMatches(p.tenant_id, params[1]));
        return JSON.parse(JSON.stringify(rows.slice(0, 1)));
      }
      if (text.includes('WHERE id =')) {
        const rows = prods.filter((p) => p.id === params[0]);
        return JSON.parse(JSON.stringify(rows.slice(0, 1)));
      }
      if (text.includes('WHERE tenant_id =')) {
        const rows = prods.filter((p) => tenantMatches(p.tenant_id, params[0]));
        return JSON.parse(JSON.stringify(rows));
      }
      if (text.includes("tenant_id IN ('TNT-DEF-001'")) {
        const rows = prods.filter((p) => tenantMatches(p.tenant_id, CANONICAL_DEFAULT_TENANT_ID));
        return JSON.parse(JSON.stringify(rows));
      }
      return JSON.parse(JSON.stringify(prods));
    }

    if (/^INSERT INTO products/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('products');
      const incoming = {
        ...parsed.row,
        name: tryParseJson(parsed.row.name),
        description: tryParseJson(parsed.row.description),
        images: tryParseJson(parsed.row.images) || [],
        reviews: tryParseJson(parsed.row.reviews) || [],
        variants: tryParseJson(parsed.row.variants) || [],
        attributes: tryParseJson(parsed.row.attributes) || {},
        notes: tryParseJson(parsed.row.notes) || {},
        additional_info: tryParseJson(parsed.row.additional_info) || {},
        created_at: parsed.row.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const existing = rows.find((p) => p.id === incoming.id);
      if (existing) {
        if (/WHERE products\.is_customized = FALSE/i.test(parsed.onConflictClause) && existing.is_customized) {
          return [];
        }
        Object.assign(existing, incoming);
      } else {
        rows.push(incoming);
      }
      return [];
    }

    if (/^UPDATE products/i.test(text)) {
      const rows = writeTable('products');
      if (params.length >= 19) {
        // CatalogRepository.updateProduct
        const hasIsCustomized = text.includes('is_customized =') && params.length >= 20;
        const [
          custom_id, name, description, category_id, price, discount_price, images,
          stock, is_featured, rating, sku, weight, variants, attributes, notes,
          additional_info, badges
        ] = params;
        const is_customized = hasIsCustomized ? params[17] : undefined;
        const id = hasIsCustomized ? params[18] : params[17];
        const dbTenantId = hasIsCustomized ? params[19] : params[18];
        const target = rows.find((p) => p.id === id && tenantMatches(p.tenant_id, dbTenantId));
        if (target) {
          Object.assign(target, {
            custom_id,
            name: tryParseJson(name),
            description: tryParseJson(description),
            category_id,
            price: Number(price),
            discount_price: discount_price !== null ? Number(discount_price) : null,
            images: tryParseJson(images),
            stock: Number(stock),
            is_featured: Boolean(is_featured),
            rating: Number(rating),
            sku,
            weight: weight !== null ? Number(weight) : null,
            variants: tryParseJson(variants),
            attributes: tryParseJson(attributes),
            notes: tryParseJson(notes),
            additional_info: tryParseJson(additional_info),
            badges,
            ...(hasIsCustomized ? { is_customized: Boolean(is_customized) } : {}),
            updated_at: new Date().toISOString()
          });
        }
      }
      return [];
    }

    if (/^DELETE FROM products/i.test(text)) {
      const rows = writeTable('products');
      const deleted: any[] = [];

      if (text.includes('WHERE id =') && text.includes('AND tenant_id =')) {
        const [id, dbTenant] = params;
        const remaining = rows.filter((p) => {
          const match = p.id === id && tenantMatches(p.tenant_id, dbTenant);
          if (match) deleted.push(p);
          return !match;
        });
        if (txPending) txPending.products = remaining;
        else db.products = remaining;
        return deleted;
      }

      const isDefault = text.includes("'TNT-DEF-001', 'default-tenant', 'default'");

      if (text.includes('seed_industry_id !=')) {
        // industrySwitchExecutor sample purge
        const targetTenant = isDefault ? CANONICAL_DEFAULT_TENANT_ID : params[0];
        const industryId = isDefault ? params[0] : params[1];
        const remaining = rows.filter((p) => {
          if (!tenantMatches(p.tenant_id, targetTenant)) return true;
          const isSampleToDelete =
            p.is_customized === false &&
            p.is_sample_seed === true &&
            ((p.seed_industry_id && p.seed_industry_id !== industryId) ||
              (LEGACY_SAMPLE_PRODUCT_IDS.includes(p.id) &&
                (p.seed_identifier || p.seed_industry_id) &&
                industryId !== 'spices_condiments'));
          const pNameEn = typeof p.name === 'object' ? p.name?.en : '';
          const isSpiceLegacy =
            industryId !== 'spices_condiments' &&
            (['prod-cinnamon', 'PRD-SPIC-0001'].includes(p.id) ||
              p.sku === 'OM-SP-CIN-01' ||
              p.custom_id === 'OM-SP-CIN-01' ||
              [
                'Organic Ceylon Cinnamon',
                'Organic Ceylon Alba Cinnamon (True Cinnamon)',
                'Organic Ceylon Whole Black Pepper 100g',
                'Handpicked Ceylon Silver Tips White Tea 50g',
                'Extra Virgin Cold-Pressed Coconut Oil 500ml'
              ].includes(pNameEn) ||
              [
                'prod-cinnamon',
                'seed-baseline-prod-cinnamon',
                'seed-baseline-prod-pepper',
                'seed-baseline-prod-white-tea',
                'seed-baseline-prod-coconut-oil'
              ].includes(p.seed_identifier) ||
              ((['PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004'].includes(p.id) ||
                ['CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04'].includes(p.sku)) &&
                (!p.is_customized ||
                  p.is_sample_seed === true ||
                  !pNameEn ||
                  [
                    'Organic Ceylon Alba Cinnamon (True Cinnamon)',
                    'Organic Ceylon Whole Black Pepper 100g',
                    'Handpicked Ceylon Silver Tips White Tea 50g',
                    'Extra Virgin Cold-Pressed Coconut Oil 500ml'
                  ].includes(pNameEn))) ||
              ((!p.is_customized || p.is_sample_seed) &&
                ['cat-spices', 'CAT-SPIC-001', 'cat-herbs', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003'].includes(p.category_id)));
          if (isSampleToDelete || isSpiceLegacy) {
            deleted.push({ id: p.id });
            return false;
          }
          return true;
        });
        if (txPending) txPending.products = remaining;
        else db.products = remaining;
        return deleted;
      }

      // relationalSync legacy spice purge (no tenant parameter bound)
      if (text.includes("sku = 'OM-SP-CIN-01'") && text.includes('seed_industry_id')) {
        const remaining = rows.filter((p) => {
          const pNameEn = typeof p.name === 'object' ? p.name?.en : '';
          const matchesSpiceIdent =
            ['prod-cinnamon', 'PRD-SPIC-0001'].includes(p.id) ||
            p.sku === 'OM-SP-CIN-01' ||
            p.custom_id === 'OM-SP-CIN-01' ||
            [
              'Organic Ceylon Cinnamon',
              'Organic Ceylon Alba Cinnamon (True Cinnamon)',
              'Organic Ceylon Whole Black Pepper 100g',
              'Handpicked Ceylon Silver Tips White Tea 50g',
              'Extra Virgin Cold-Pressed Coconut Oil 500ml'
            ].includes(pNameEn) ||
            [
              'prod-cinnamon',
              'seed-baseline-prod-cinnamon',
              'seed-baseline-prod-pepper',
              'seed-baseline-prod-white-tea',
              'seed-baseline-prod-coconut-oil'
            ].includes(p.seed_identifier) ||
            ((['PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004'].includes(p.id) ||
              ['CY-CIN-01', 'CY-PEP-02', 'CY-TEA-03', 'CY-COC-04'].includes(p.sku)) &&
              (!p.is_customized ||
                p.is_sample_seed === true ||
                !pNameEn ||
                [
                  'Organic Ceylon Alba Cinnamon (True Cinnamon)',
                  'Organic Ceylon Whole Black Pepper 100g',
                  'Handpicked Ceylon Silver Tips White Tea 50g',
                  'Extra Virgin Cold-Pressed Coconut Oil 500ml'
                ].includes(pNameEn))) ||
            ((!p.is_customized || p.is_sample_seed) &&
              ['cat-spices', 'CAT-SPIC-001', 'cat-herbs', 'cat-tea', 'cat-teas', 'CAT-TEAS-002', 'cat-coconut', 'CAT-COCO-003'].includes(p.category_id));
          const matchesProvenance =
            p.seed_industry_id === 'spices_condiments' ||
            !p.seed_industry_id ||
            p.is_sample_seed === true ||
            p.is_customized === true;
          if (matchesSpiceIdent && matchesProvenance) {
            deleted.push({ id: p.id });
            return false;
          }
          return true;
        });
        if (txPending) txPending.products = remaining;
        else db.products = remaining;
        return deleted;
      }

      // industrySampleCleanup (always scoped to explicit tenant)
      const targetTenant = isDefault ? CANONICAL_DEFAULT_TENANT_ID : params[0];
      if (!targetTenant) return [];
      const referencedArr = params.find((p) => Array.isArray(p)) as string[] | undefined;
      const referencedSet = new Set(referencedArr || []);
      const remaining = rows.filter((p) => {
        if (!tenantMatches(p.tenant_id, targetTenant)) return true;
        if (referencedSet.has(p.id)) return true;
        const removable =
          p.is_sample_seed === true &&
          p.is_customized === false &&
          (p.seed_industry_id || p.seed_identifier || p.seed_batch_id);
        if (removable) {
          deleted.push({ id: p.id });
          return false;
        }
        return true;
      });
      if (txPending) txPending.products = remaining;
      else db.products = remaining;
      return deleted;
    }

    // -------------------------------------------------------------------------
    // INVENTORY RESERVATIONS
    // -------------------------------------------------------------------------
    if (/^SELECT .+ FROM inventory_reservations/i.test(text)) {
      const reservations = readTable('inventory_reservations');
      if (text.includes('AND tenant_id =') && text.includes("status = 'RESERVED'")) {
        const [orderId, tid] = params;
        const nowMs = Date.now();
        return JSON.parse(
          JSON.stringify(
            reservations.filter(
              (r) =>
                r.order_id === orderId &&
                tenantMatches(r.tenant_id, tid) &&
                r.status === 'RESERVED' &&
                Date.parse(r.expires_at) > nowMs
            )
          )
        );
      }
      const orderId = params[0];
      return JSON.parse(JSON.stringify(reservations.filter((r) => r.order_id === orderId)));
    }

    if (/WITH locked_product AS/i.test(text) && text.includes('INSERT INTO inventory_reservations')) {
      const [productId, tenantId, reservationUid, _dupUid, orderId, _tenantId2, quantity, expiresAt] = params;
      const qty = Number(quantity);
      const products = readTable('products');
      const prod = products.find((p) => p.id === productId && tenantMatches(p.tenant_id, tenantId));
      if (!prod) return [];

      const nowMs = Date.now();
      const reservations = writeTable('inventory_reservations');
      const activeReserved = reservations
        .filter((r) => r.product_id === productId && r.status === 'RESERVED' && Date.parse(r.expires_at) > nowMs)
        .reduce((sum, r) => sum + Number(r.quantity || 0), 0);

      if (Number(prod.stock) - activeReserved < qty) {
        return [];
      }

      reservations.push({
        id: reservationUid,
        reservation_id: reservationUid,
        order_id: orderId,
        tenant_id: canonTenant(tenantId),
        product_id: productId,
        quantity: qty,
        status: 'RESERVED',
        expires_at: expiresAt instanceof Date ? expiresAt.toISOString() : String(expiresAt),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      return [{ id: reservationUid }];
    }

    if (/WITH committed_items AS/i.test(text)) {
      const orderId = params[0];
      const reservations = writeTable('inventory_reservations');
      const products = writeTable('products');
      const committed: Array<{ product_id: string; quantity: number }> = [];
      for (const r of reservations) {
        if (r.order_id === orderId && r.status === 'RESERVED') {
          r.status = 'COMMITTED';
          r.updated_at = new Date().toISOString();
          committed.push({ product_id: r.product_id, quantity: Number(r.quantity) });
        }
      }
      for (const ci of committed) {
        const prod = products.find((p) => p.id === ci.product_id);
        if (prod) {
          prod.stock = Math.max(0, Number(prod.stock) - ci.quantity);
        }
      }
      return [{ count: committed.length }];
    }

    if (/^UPDATE inventory_reservations/i.test(text) && text.includes("status = 'RELEASED'")) {
      const orderId = params[0];
      for (const r of writeTable('inventory_reservations')) {
        if (r.order_id === orderId && r.status === 'RESERVED') {
          r.status = 'RELEASED';
          r.updated_at = new Date().toISOString();
        }
      }
      return [];
    }

    if (/^DELETE FROM inventory_reservations/i.test(text)) {
      const orderId = params[0];
      const rows = writeTable('inventory_reservations');
      const remaining = rows.filter((r) => !(r.order_id === orderId && r.status === 'RESERVED'));
      if (txPending) txPending.inventory_reservations = remaining;
      else db.inventory_reservations = remaining;
      return [];
    }

    // -------------------------------------------------------------------------
    // ORDERS
    // -------------------------------------------------------------------------
    if (/^SELECT COUNT\(\*\)/i.test(text) && text.includes('FROM orders')) {
      const orders = readTable('orders');
      if (text.includes('AVG(total)')) {
        const filtered = orders.filter((o) => tenantMatches(o.tenant_id, params[0]));
        const rev = filtered.reduce((s, o) => s + Number(o.total || 0), 0);
        return [{
          total_orders: filtered.length,
          total_revenue: rev,
          avg_order_value: filtered.length ? rev / filtered.length : 0,
          pending_orders: filtered.filter((o) => o.status === 'pending' || o.fulfillment_status === 'pending_acceptance').length,
          delivered_orders: filtered.filter((o) => o.status === 'delivered' || o.fulfillment_status === 'delivered').length,
          cancelled_orders: filtered.filter((o) => o.status === 'cancelled').length
        }];
      }
      const isDefault = text.includes("'TNT-DEF-001'");
      const filtered = isDefault
        ? orders.filter((o) => tenantMatches(o.tenant_id, CANONICAL_DEFAULT_TENANT_ID))
        : orders.filter((o) => tenantMatches(o.tenant_id, params[0]));
      return [{ count: filtered.length }];
    }

    if (/^SELECT items FROM orders/i.test(text)) {
      const orders = readTable('orders');
      const isDefault = text.includes("'TNT-DEF-001'");
      const filtered = (isDefault
        ? orders.filter((o) => tenantMatches(o.tenant_id, CANONICAL_DEFAULT_TENANT_ID))
        : orders.filter((o) => tenantMatches(o.tenant_id, params[0]))
      ).filter((o) => o.items !== null && o.items !== undefined);
      return JSON.parse(JSON.stringify(filtered.map((o) => ({ items: o.items }))));
    }

    if (/^SELECT .+ FROM orders/i.test(text)) {
      const orders = readTable('orders');
      if (text.includes('id =') && text.includes('custom_id =')) {
        const key = params[0];
        return JSON.parse(JSON.stringify(orders.filter((o) => o.id === key || o.custom_id === key)));
      }
      if (text.includes('WHERE id =') && text.includes('AND tenant_id =')) {
        return JSON.parse(JSON.stringify(orders.filter((o) => o.id === params[0] && tenantMatches(o.tenant_id, params[1]))));
      }
      if (text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(orders.filter((o) => o.id === params[0])));
      }
      if (text.includes('user_id =') && text.includes('AND tenant_id =')) {
        const [uid, emailKey, tid] = params;
        const emailNorm = String(emailKey || '').toLowerCase().trim();
        return JSON.parse(
          JSON.stringify(
            orders.filter(
              (o) =>
                (o.user_id === uid || String(o.customer_email || '').toLowerCase().trim() === emailNorm) &&
                tenantMatches(o.tenant_id, tid)
            )
          )
        );
      }
      if (text.includes('WHERE tenant_id =')) {
        return JSON.parse(JSON.stringify(orders.filter((o) => tenantMatches(o.tenant_id, params[0]))));
      }
      return JSON.parse(JSON.stringify(orders));
    }

    if (/^INSERT INTO orders/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('orders');
      const incoming = {
        ...parsed.row,
        items: tryParseJson(parsed.row.items) || [],
        status_history: tryParseJson(parsed.row.status_history) || [],
        bank_slip_details: tryParseJson(parsed.row.bank_slip_details),
        total: Number(parsed.row.total || 0),
        shipping_fee: Number(parsed.row.shipping_fee || 0),
        created_at: parsed.row.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const existing = rows.find((o) => o.id === incoming.id);
      if (existing) {
        const existingPayUpper = String(existing.payment_status || '').toUpperCase();
        const isPaidOrProcessing =
          ['PAID', 'VERIFIED', 'COMPLETED'].includes(existingPayUpper) ||
          ['processing', 'completed', 'delivered'].includes(String(existing.status || ''));
        const isFulfilled = ['fulfilled', 'shipped', 'dispatched'].includes(String(existing.fulfillment_status || ''));

        existing.user_id = incoming.user_id ?? existing.user_id;
        existing.status = isPaidOrProcessing ? existing.status : incoming.status;
        existing.payment_status = ['PAID', 'VERIFIED', 'COMPLETED'].includes(existingPayUpper)
          ? existing.payment_status
          : incoming.payment_status;
        existing.bank_slip_url = incoming.bank_slip_url ?? existing.bank_slip_url;
        existing.bank_slip_timing = incoming.bank_slip_timing ?? existing.bank_slip_timing;
        existing.bank_slip_uploaded_at = incoming.bank_slip_uploaded_at ?? existing.bank_slip_uploaded_at;
        existing.bank_slip_details = incoming.bank_slip_details ?? existing.bank_slip_details;
        existing.fulfillment_status = isFulfilled ? existing.fulfillment_status : incoming.fulfillment_status;
        existing.courier = incoming.courier || existing.courier;
        existing.tracking_number = incoming.tracking_number || existing.tracking_number;
        existing.updated_at = new Date().toISOString();
      } else {
        rows.unshift(incoming);
      }
      return [];
    }

    if (/^UPDATE orders/i.test(text)) {
      const rows = writeTable('orders');
      if (text.includes("SET bank_slip_url = '[DELETED_AFTER_RETENTION]'")) {
        const [orderId, oldUrl] = params;
        const t = rows.find((o) => o.id === orderId && o.bank_slip_url === oldUrl);
        if (t) {
          t.bank_slip_url = '[DELETED_AFTER_RETENTION]';
          t.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET payment_status = 'SLIP_SUBMITTED'")) {
        const [slipUrl, slipDetailsJson, orderId] = params;
        const t = rows.find((o) => o.id === orderId);
        if (t) {
          t.payment_status = 'SLIP_SUBMITTED';
          t.bank_slip_url = slipUrl;
          t.bank_slip_timing = 'now';
          t.bank_slip_uploaded_at = new Date().toISOString();
          t.bank_slip_details = tryParseJson(slipDetailsJson);
          t.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET payment_status = 'PAID'") && text.includes('payment_verified_at = NOW()')) {
        const [nextOrderStatus, nextFulfillment, slipDetailsJson, orderId] = params;
        const t = rows.find((o) => o.id === orderId);
        if (t) {
          t.payment_status = 'PAID';
          t.status = nextOrderStatus;
          t.fulfillment_status = nextFulfillment;
          t.payment_verified_at = new Date().toISOString();
          t.bank_slip_details = tryParseJson(slipDetailsJson);
          t.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET payment_status = 'REJECTED'") && text.includes('bank_slip_details =')) {
        const [slipDetailsJson, orderId] = params;
        const t = rows.find((o) => o.id === orderId);
        if (t) {
          t.payment_status = 'REJECTED';
          t.fulfillment_status = 'pending';
          t.bank_slip_details = tryParseJson(slipDetailsJson);
          t.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes('SET bank_slip_details =')) {
        const [slipDetailsJson, orderId] = params;
        const t = rows.find((o) => o.id === orderId);
        if (t) {
          t.bank_slip_details = tryParseJson(slipDetailsJson);
          t.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET payment_status = 'PAID'") && text.includes('CASE WHEN status')) {
        const t = rows.find((o) => o.id === params[0]);
        if (t) {
          t.payment_status = 'PAID';
          if (t.status === 'pending') t.status = 'processing';
          t.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes('status_history =')) {
        if (text.includes('payment_status =')) {
          const [nextStatus, nextFulf, payStatus, delivAt, histJson, id, tid] = params;
          const t = rows.find((o) => o.id === id && tenantMatches(o.tenant_id, tid));
          if (t) {
            t.status = nextStatus;
            t.fulfillment_status = nextFulf;
            t.payment_status = payStatus;
            if (delivAt && !t.delivered_at) t.delivered_at = delivAt;
            t.status_history = tryParseJson(histJson);
            t.updated_at = new Date().toISOString();
          }
        } else {
          const [nextStatus, nextFulf, delivAt, histJson, id, tid] = params;
          const t = rows.find((o) => o.id === id && tenantMatches(o.tenant_id, tid));
          if (t) {
            t.status = nextStatus;
            t.fulfillment_status = nextFulf;
            if (delivAt && !t.delivered_at) t.delivered_at = delivAt;
            t.status_history = tryParseJson(histJson);
            t.updated_at = new Date().toISOString();
          }
        }
        return [];
      }
      if (text.includes('courier =') && text.includes('tracking_number =')) {
        const [courier, tracking, notes, status, fulf, payStatus, slipUrl, slipTiming, slipUp, slipDet, id, tid] = params;
        const t = rows.find((o) => o.id === id && tenantMatches(o.tenant_id, tid));
        if (t) {
          t.courier = courier;
          t.tracking_number = tracking;
          t.notes = notes;
          t.status = status;
          t.fulfillment_status = fulf;
          t.payment_status = payStatus;
          if (slipUrl) t.bank_slip_url = slipUrl;
          if (slipTiming) t.bank_slip_timing = slipTiming;
          if (slipUp) t.bank_slip_uploaded_at = slipUp;
          if (slipDet) t.bank_slip_details = tryParseJson(slipDet);
          t.updated_at = new Date().toISOString();
        }
      }
      return [];
    }

    if (/^DELETE FROM orders/i.test(text)) {
      const targetTenant = params[0];
      const remaining = writeTable('orders').filter((o) => !tenantMatches(o.tenant_id, targetTenant));
      if (txPending) txPending.orders = remaining;
      else db.orders = remaining;
      return [];
    }

    // -------------------------------------------------------------------------
    // WEBHOOK EVENTS
    // -------------------------------------------------------------------------
    if (/^SELECT .+ FROM webhook_events/i.test(text)) {
      const idempKey = params[0];
      return JSON.parse(JSON.stringify(readTable('webhook_events').filter((w) => w.idempotency_key === idempKey).slice(0, 1)));
    }

    if (/^INSERT INTO webhook_events/i.test(text)) {
      const [id, webhookUid, provider, eventId, eventType, idempotencyKey, status, requestId, attemptVersion, leaseExpiresAt] = params;
      const rows = writeTable('webhook_events');
      const dup = rows.find((w) => w.idempotency_key === idempotencyKey);
      if (dup) return [];
      const row = {
        id,
        webhook_uid: webhookUid,
        provider,
        event_id: eventId,
        event_type: eventType,
        idempotency_key: idempotencyKey,
        status,
        request_id: requestId,
        attempt_version: Number(attemptVersion || 1),
        lease_expires_at: leaseExpiresAt || null,
        failure_reason: null,
        failure_classification: null,
        retry_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      rows.push(row);
      return [{ id: row.id, attempt_version: row.attempt_version, status: row.status }];
    }

    if (/^UPDATE webhook_events/i.test(text)) {
      const rows = writeTable('webhook_events');
      if (text.includes("SET status = 'processing'") && text.includes('attempt_version = COALESCE(attempt_version, 1) + 1')) {
        const [leaseExpiresAt, reqId, idempotencyKey, prevVersion] = params;
        const target = rows.find((w) => w.idempotency_key === idempotencyKey);
        if (!target) return [];
        const currentVer = Number(target.attempt_version || 1);
        const nowMs = Date.now();
        const leaseExpiredOrNull =
          target.status === 'processing' &&
          (target.lease_expires_at === null ||
            target.lease_expires_at === undefined ||
            Date.parse(target.lease_expires_at) < nowMs);
        if (currentVer === Number(prevVersion) && (target.status === 'retry_pending' || leaseExpiredOrNull)) {
          target.status = 'processing';
          target.attempt_version = currentVer + 1;
          target.lease_expires_at = leaseExpiresAt;
          target.request_id = reqId;
          target.failure_reason = null;
          target.failure_classification = null;
          target.updated_at = new Date().toISOString();
          return [{ id: target.id, attempt_version: target.attempt_version, status: target.status }];
        }
        return [];
      }
      if (text.includes("SET status = 'failed'")) {
        const [failureReason, idempotencyKey, claimedAttempt] = params;
        const target = rows.find((w) => w.idempotency_key === idempotencyKey);
        if (target && target.status === 'processing' && (claimedAttempt === undefined || Number(target.attempt_version || 1) === Number(claimedAttempt))) {
          target.status = 'failed';
          target.failure_reason = failureReason;
          target.failure_classification = 'PERMANENT_REJECTED';
          target.lease_expires_at = null;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET status = 'retry_pending'")) {
        const [failureReason, idempotencyKey, claimedAttempt] = params;
        const target = rows.find((w) => w.idempotency_key === idempotencyKey);
        if (target && target.status === 'processing' && (claimedAttempt === undefined || Number(target.attempt_version || 1) === Number(claimedAttempt))) {
          target.status = 'retry_pending';
          target.failure_reason = failureReason;
          target.failure_classification = 'TRANSIENT_FAILED';
          target.lease_expires_at = null;
          target.retry_count = Number(target.retry_count || 0) + 1;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET status = 'completed'")) {
        const [idempotencyKey, claimedAttempt] = params;
        const target = rows.find((w) => w.idempotency_key === idempotencyKey);
        if (target && target.status === 'processing' && (claimedAttempt === undefined || Number(target.attempt_version || 1) === Number(claimedAttempt))) {
          target.status = 'completed';
          target.lease_expires_at = null;
          target.failure_reason = null;
          target.failure_classification = null;
          target.updated_at = new Date().toISOString();
          return [{ id: target.id, status: target.status }];
        }
        return [];
      }
      return [];
    }

    // -------------------------------------------------------------------------
    // PAYMENTS & AUDITS
    // -------------------------------------------------------------------------
    if (/^SELECT\s+id(?:\s*,\s*order_id)?\s+FROM payments/i.test(text) && text.includes('UPPER(TRIM(payment_reference))')) {
      const [cleanRef, excludedOrderId] = params;
      const gatewayExcl = new Set(['PAYHERE', 'STRIPE', 'CARD_PAYHERE', 'GENIE', 'KOKO', 'WEBXPAY', 'ONLINE_GATEWAY', 'IPG']);
      const rows = readTable('payments').filter(
        (p) =>
          String(p.payment_reference || '').trim().toUpperCase() === String(cleanRef).trim().toUpperCase() &&
          p.order_id !== excludedOrderId &&
          String(p.status || '').trim().toUpperCase() !== 'REJECTED' &&
          !gatewayExcl.has(String(p.gateway || '').trim().toUpperCase())
      );
      return JSON.parse(JSON.stringify(rows.map((p) => ({ id: p.id, order_id: p.order_id }))));
    }

    if (/^SELECT .+ FROM payments/i.test(text)) {
      const payments = readTable('payments');
      if (params.length === 1) {
        return JSON.parse(JSON.stringify(payments.filter((p) => p.order_id === params[0] || p.id === params[0])));
      }
      const [idMatch, paymentIdMatch, idempMatch, orderIdMatch] = params;
      const rows = payments.filter(
        (p) =>
          (idMatch !== undefined && p.id === idMatch) ||
          (paymentIdMatch !== undefined && p.payment_id === paymentIdMatch) ||
          (idempMatch !== undefined && p.idempotency_key === idempMatch) ||
          (orderIdMatch !== undefined && p.order_id === orderIdMatch)
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO payments/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('payments');
      rows.push({
        ...parsed.row,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      return [];
    }

    if (/^UPDATE payments/i.test(text)) {
      const rows = writeTable('payments');
      if (text.includes("SET status = 'SLIP_SUBMITTED'")) {
        const [cleanRef, amt, amtLkr, payId] = params;
        const p = rows.find((r) => r.id === payId);
        if (p) {
          p.gateway = 'BANK_TRANSFER';
          p.provider = 'bank_transfer';
          p.payment_reference = cleanRef;
          p.amount = amt;
          p.amount_lkr = amtLkr;
          p.status = 'SLIP_SUBMITTED';
          p.normalized_status = 'PENDING';
          p.is_statement_matched = false;
          p.statement_match_date = null;
          p.verified_by = null;
          p.verified_at = null;
          p.rejection_reason = null;
          p.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET status = 'VERIFIED'")) {
        const [cleanRef, amtLkr, verifiedBy, matchDate, recNo, verNo, notes, payId] = params;
        const p = rows.find((r) => r.id === payId);
        if (p) {
          p.status = 'VERIFIED';
          p.normalized_status = 'PAID';
          p.payment_reference = cleanRef;
          p.amount_lkr = amtLkr;
          p.verified_by = verifiedBy;
          p.verified_at = new Date().toISOString();
          p.is_statement_matched = true;
          p.statement_match_date = matchDate;
          p.receipt_number = recNo;
          p.verification_number = verNo;
          if (notes !== null && notes !== undefined) p.notes = notes;
          p.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET status = 'REJECTED'")) {
        const [reason, orderId] = params;
        for (const p of rows) {
          if (p.order_id === orderId) {
            p.status = 'REJECTED';
            p.normalized_status = 'FAILED';
            p.rejection_reason = reason;
            p.is_statement_matched = false;
            p.updated_at = new Date().toISOString();
          }
        }
        return [];
      }
      if (text.includes('SET payment_reference =')) {
        const [cleanRef, amtLkr, matched, matchDate, notes, payId] = params;
        const p = rows.find((r) => r.id === payId);
        if (p) {
          if (cleanRef) p.payment_reference = cleanRef;
          if (amtLkr !== null && amtLkr !== undefined) p.amount_lkr = amtLkr;
          p.is_statement_matched = Boolean(matched);
          p.statement_match_date = matchDate;
          if (notes !== null && notes !== undefined) p.notes = notes;
          p.updated_at = new Date().toISOString();
        }
        return [];
      }
      // Webhook payment update
      const normalizedState = params[0];
      const txnId = params[1];
      const matchKeys = params.slice(2);
      for (const p of rows) {
        if (matchKeys.includes(p.id) || matchKeys.includes(p.order_id) || matchKeys.includes(p.idempotency_key)) {
          p.normalized_status = normalizedState;
          if (txnId) p.transaction_id = txnId;
          p.updated_at = new Date().toISOString();
        }
      }
      return [];
    }

    if (/^INSERT INTO payment_audit_logs/i.test(text)) {
      const [id, auditUid, paymentId, orderId, tenantId, previousState, newState, providerId, transactionId, requestId, webhookEventId, actor, reason] = params;
      writeTable('payment_audit_logs').push({
        id,
        audit_uid: auditUid,
        payment_id: paymentId,
        order_id: orderId,
        tenant_id: tenantId,
        previous_state: previousState,
        new_state: newState,
        provider_id: providerId,
        transaction_id: transactionId,
        request_id: requestId,
        webhook_event_id: webhookEventId,
        actor,
        reason,
        created_at: new Date().toISOString()
      });
      return [];
    }

    if (/^INSERT INTO payment_audit_events/i.test(text)) {
      const [id, tenantId, orderId, paymentId, slipId, eventType, actorId, actorRole, referenceNo, amountLkr, fileHash, metadata] = params;
      writeTable('payment_audit_events').unshift({
        id,
        tenant_id: tenantId,
        order_id: orderId,
        payment_id: paymentId,
        slip_id: slipId,
        event_type: eventType,
        actor_id: actorId,
        actor_role: actorRole,
        reference_no: referenceNo,
        amount_lkr: amountLkr,
        file_hash: fileHash,
        metadata: tryParseJson(metadata),
        created_at: new Date().toISOString()
      });
      return [];
    }

    if (/^SELECT .+ FROM payment_audit_events/i.test(text)) {
      const orderId = params[0];
      return JSON.parse(JSON.stringify(readTable('payment_audit_events').filter((e) => e.order_id === orderId)));
    }

    if (/^INSERT INTO receipt_verification_sequences/i.test(text)) {
      const seqKey = params[0];
      const rows = writeTable('receipt_verification_sequences');
      const existing = rows.find((s) => s.seq_key === seqKey);
      if (existing) {
        existing.last_val = Number(existing.last_val || 0) + 1;
        existing.updated_at = new Date().toISOString();
        return [{ last_val: existing.last_val }];
      }
      rows.push({ seq_key: seqKey, last_val: 1, updated_at: new Date().toISOString() });
      return [{ last_val: 1 }];
    }

    // -------------------------------------------------------------------------
    // PENDING UPLOADS & BANK SLIPS & RETENTION QUEUE
    // -------------------------------------------------------------------------
    if (/^INSERT INTO pending_uploads/i.test(text)) {
      const [id, userId, orderId, cloudinaryPublicId, resourceType] = params;
      writeTable('pending_uploads').push({
        id,
        user_id: userId,
        order_id: orderId || null,
        cloudinary_public_id: cloudinaryPublicId,
        cloudinary_url: null,
        resource_type: resourceType,
        status: 'PENDING',
        last_error: null,
        claim_lease_at: null,
        registered_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      return [];
    }

    if (/^SELECT .+ FROM pending_uploads/i.test(text)) {
      const upls = readTable('pending_uploads');
      if (text.includes("WHERE status = 'CLEANUP_PROCESSING'")) {
        return JSON.parse(JSON.stringify(upls.filter((u) => u.status === 'CLEANUP_PROCESSING')));
      }
      if (text.includes('cloudinary_public_id =') && text.includes('user_id =')) {
        const rows = upls.filter((u) => u.cloudinary_public_id === params[0] && u.user_id === params[1]);
        return JSON.parse(JSON.stringify(rows.slice(-1)));
      }
      if (text.includes('cloudinary_url =')) {
        return JSON.parse(JSON.stringify(upls.filter((u) => u.cloudinary_url === params[0]).slice(-1)));
      }
      if (text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(upls.filter((u) => u.id === params[0]).slice(0, 1)));
      }
      return JSON.parse(JSON.stringify(upls));
    }

    if (/^UPDATE pending_uploads/i.test(text)) {
      const rows = writeTable('pending_uploads');
      if (text.includes("SET status = 'CLEANUP_PROCESSING'") && text.includes('RETURNING *')) {
        const [cutoffIso, leaseExpiryIso] = params;
        const cutoffMs = Date.parse(cutoffIso);
        const leaseExpiryMs = Date.parse(leaseExpiryIso);
        const claimed: any[] = [];
        for (const u of rows) {
          const isClaimable =
            ['PENDING', 'UPLOADED', 'FAILED'].includes(String(u.status || '').toUpperCase()) &&
            Date.parse(u.created_at) < cutoffMs &&
            (!u.claim_lease_at || Date.parse(u.claim_lease_at) < leaseExpiryMs);
          if (isClaimable && claimed.length < 25) {
            u.status = 'CLEANUP_PROCESSING';
            u.claim_lease_at = new Date().toISOString();
            u.updated_at = new Date().toISOString();
            claimed.push({ ...u });
          }
        }
        return JSON.parse(JSON.stringify(claimed));
      }
      if (text.includes("SET status = 'UPLOADED'") && text.includes('cloudinary_url =')) {
        const [url, pubId, rType, id] = params;
        const target = rows.find((u) => u.id === id);
        if (target) {
          target.status = 'UPLOADED';
          target.cloudinary_url = url;
          if (pubId) target.cloudinary_public_id = pubId;
          target.resource_type = rType;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET status = 'UPLOADED'") && text.includes('claim_lease_at = NULL')) {
        const target = rows.find((u) => u.id === params[0]);
        if (target) {
          target.status = 'UPLOADED';
          target.claim_lease_at = null;
        }
        return [];
      }
      if (text.includes("SET status = 'FAILED'") && text.includes("last_error = 'SKIPPED_PROTECTED_FOLDER'")) {
        const target = rows.find((u) => u.id === params[0]);
        if (target) {
          target.status = 'FAILED';
          target.last_error = 'SKIPPED_PROTECTED_FOLDER';
          target.claim_lease_at = null;
        }
        return [];
      }
      if (text.includes("SET status = 'FAILED'")) {
        const [errMsg, id] = params;
        const target = rows.find((u) => u.id === id);
        if (target) {
          target.status = 'FAILED';
          target.last_error = errMsg;
          target.claim_lease_at = null;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET status = 'REGISTERED'") && text.includes('order_id =')) {
        const [orderId, id] = params;
        const target = rows.find((u) => u.id === id);
        if (target) {
          target.status = 'REGISTERED';
          target.order_id = orderId;
          target.registered_at = new Date().toISOString();
          target.claim_lease_at = null;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET status = 'REGISTERED'")) {
        const target = rows.find((u) => u.id === params[0]);
        if (target) {
          target.status = 'REGISTERED';
          target.claim_lease_at = null;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET status = 'CLEANED'")) {
        const target = rows.find((u) => u.id === params[0]);
        if (target) {
          target.status = 'CLEANED';
          target.claim_lease_at = null;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      return [];
    }

    if (/^SELECT .+ FROM bank_slips/i.test(text)) {
      const slips = readTable('bank_slips');
      if (text.includes('JOIN orders o ON o.id = bs.order_id')) {
        const orders = readTable('orders');
        const joined: any[] = [];
        for (const bs of slips) {
          if (
            bs.receipt_deletion_status !== 'DELETED' &&
            bs.slip_url &&
            bs.slip_url !== '[DELETED_AFTER_RETENTION]' &&
            bs.receipt_deletion_due_at
          ) {
            const o = orders.find((ord) => ord.id === bs.order_id);
            if (o) {
              joined.push({
                ...bs,
                order_payment_status: o.payment_status,
                order_delivered_at: o.delivered_at,
                order_verified_at: o.payment_verified_at
              });
            }
          }
        }
        return JSON.parse(JSON.stringify(joined));
      }
      if (text.includes('cloudinary_public_id =') || text.includes('slip_url LIKE')) {
        const pubId = String(params[0] || '');
        const rows = slips.filter((s) => s.cloudinary_public_id === pubId || (s.slip_url && String(s.slip_url).includes(pubId)));
        return JSON.parse(JSON.stringify(rows.slice(0, 1)));
      }
      if (text.includes('UPPER(TRIM(reference_no)) =') && text.includes('order_id !=')) {
        const [cleanRef, excludedOrderId] = params;
        const rows = slips.filter(
          (s) =>
            String(s.reference_no || '').trim().toUpperCase() === String(cleanRef).trim().toUpperCase() &&
            s.order_id !== excludedOrderId &&
            String(s.status || '').trim().toUpperCase() !== 'REJECTED'
        );
        return JSON.parse(JSON.stringify(rows));
      }
      if (text.includes('WHERE order_id =') && (text.includes("= 'VERIFIED'") || text.includes("status) = 'VERIFIED'"))) {
        const rows = slips
          .filter((s) => s.order_id === params[0] && String(s.status || '').trim().toUpperCase() === 'VERIFIED')
          .sort((a, b) => Date.parse(b.uploaded_at || '0') - Date.parse(a.uploaded_at || '0'));
        return JSON.parse(JSON.stringify(rows.slice(0, 1)));
      }
      if (text.includes('order_id = $1 AND UPPER(TRIM(reference_no))')) {
        const [oid, ref] = params;
        const rows = slips.filter(
          (s) =>
            s.order_id === oid &&
            String(s.reference_no || '').trim().toUpperCase() === String(ref).trim().toUpperCase() &&
            s.status !== 'REJECTED'
        );
        return JSON.parse(JSON.stringify(rows.slice(0, 1)));
      }
      if (text.includes('WHERE (order_id = $1 OR payment_id = $2)')) {
        const [oid, pid] = params;
        const rows = slips.filter(
          (s) => (s.order_id === oid || s.payment_id === pid) && String(s.status || '').trim().toUpperCase() !== 'REJECTED'
        );
        return JSON.parse(JSON.stringify(rows.slice(0, 1)));
      }
      if (text.includes('WHERE order_id =')) {
        return JSON.parse(JSON.stringify(slips.filter((s) => s.order_id === params[0])));
      }
      if (text.includes('WHERE slip_url =')) {
        return JSON.parse(JSON.stringify(slips.filter((s) => s.slip_url === params[0]).slice(0, 1)));
      }
      if (text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(slips.filter((s) => s.id === params[0]).slice(0, 1)));
      }
      return JSON.parse(JSON.stringify(slips));
    }

    if (/^INSERT INTO bank_slips/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const row = {
        ...parsed.row,
        receipt_deletion_due_at: null,
        receipt_deleted_at: null,
        retention_hold: false,
        retention_hold_reason: null,
        verified_by: null,
        verified_at: null,
        rejection_reason: null,
        uploaded_at: parsed.row.uploaded_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      writeTable('bank_slips').push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    if (/^UPDATE bank_slips/i.test(text)) {
      const rows = writeTable('bank_slips');
      if (text.includes('SET payment_id =') && text.includes('WHERE id =')) {
        const [
          payment_id, user_id, tenant_id, depositor_name, deposit_date, bank_name, branch_name,
          last_four_digits, destination_account, reference_no, amount_lkr, slip_url,
          cloudinary_public_id, file_hash, resource_type, format, original_filename, file_mime_type,
          notes, id
        ] = params;
        const target = rows.find((s) => s.id === id);
        if (target) {
          Object.assign(target, {
            payment_id,
            user_id,
            tenant_id,
            depositor_name,
            deposit_date,
            bank_name,
            branch_name,
            last_four_digits,
            destination_account,
            reference_no,
            deposit_ref_number: reference_no,
            amount_lkr,
            slip_url,
            cloudinary_public_id,
            file_hash,
            resource_type,
            format,
            original_filename,
            file_mime_type,
            status: 'SUBMITTED',
            is_statement_matched: false,
            statement_match_date: null,
            verified_by: null,
            verified_at: null,
            rejection_reason: null,
            notes,
            receipt_deletion_status: 'PENDING_RETENTION',
            receipt_deletion_due_at: null,
            receipt_deleted_at: null,
            uploaded_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
          return [JSON.parse(JSON.stringify(target))];
        }
        return [];
      }
      if (text.includes('SET reference_no = COALESCE(NULLIF($1')) {
        const [cleanRef, amtLkr, bankName, branchName, depositDate, matched, matchDate, notes, slipId] = params;
        const target = rows.find((s) => s.id === slipId);
        if (target) {
          if (cleanRef) {
            target.reference_no = cleanRef;
            target.deposit_ref_number = cleanRef;
          }
          if (amtLkr !== null && amtLkr !== undefined) target.amount_lkr = amtLkr;
          if (bankName) target.bank_name = bankName;
          if (branchName !== null && branchName !== undefined) target.branch_name = branchName;
          if (depositDate) target.deposit_date = depositDate;
          target.is_statement_matched = Boolean(matched);
          target.statement_match_date = matchDate;
          if (notes !== null && notes !== undefined) target.notes = notes;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET status = 'VERIFIED'")) {
        const [verifiedBy, matchDate, notes, slipId] = params;
        const target = rows.find((s) => s.id === slipId);
        if (target) {
          target.status = 'VERIFIED';
          target.verified_by = verifiedBy;
          target.verified_at = new Date().toISOString();
          target.is_statement_matched = true;
          target.statement_match_date = matchDate;
          if (notes !== null && notes !== undefined) target.notes = notes;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET status = 'REJECTED'")) {
        const [reason, orderId] = params;
        for (const s of rows) {
          if (s.order_id === orderId && s.status !== 'REJECTED') {
            s.status = 'REJECTED';
            s.rejection_reason = reason;
            s.is_statement_matched = false;
            s.updated_at = new Date().toISOString();
          }
        }
        return [];
      }
      if (text.includes('SET receipt_deletion_due_at =')) {
        const [dueAtIso, completedAtIso, slipId] = params;
        const target = rows.find((s) => s.id === slipId);
        if (target) {
          target.receipt_deletion_due_at = dueAtIso;
          if (target.receipt_deletion_status !== 'DELETED') target.receipt_deletion_status = 'SCHEDULED';
          target.completed_at = target.completed_at || completedAtIso;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes('SET retention_hold =')) {
        const [hold, holdReason, slipId] = params;
        const target = rows.find((s) => s.id === slipId);
        if (target) {
          target.retention_hold = Boolean(hold);
          target.retention_hold_reason = holdReason;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET slip_url = '[DELETED_AFTER_RETENTION]'")) {
        const target = rows.find((s) => s.id === params[0]);
        if (target) {
          target.slip_url = '[DELETED_AFTER_RETENTION]';
          target.receipt_deletion_status = 'DELETED';
          target.receipt_deleted_at = new Date().toISOString();
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      return [];
    }

    if (/^INSERT INTO receipt_cleanup_queue/i.test(text)) {
      const [id, slip_id, order_id, tenant_id, cloudinary_public_id, resource_type, scheduled_deletion_at] = params;
      const rows = writeTable('receipt_cleanup_queue');
      const existing = rows.find((q) => q.slip_id === slip_id);
      if (existing) {
        existing.scheduled_deletion_at = scheduled_deletion_at;
        existing.updated_at = new Date().toISOString();
      } else {
        rows.push({
          id,
          slip_id,
          order_id,
          tenant_id,
          cloudinary_public_id,
          resource_type,
          scheduled_deletion_at,
          status: 'PENDING',
          attempts: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }
      return [];
    }

    if (/^UPDATE receipt_cleanup_queue/i.test(text)) {
      const rows = writeTable('receipt_cleanup_queue');
      if (text.includes("SET status = 'COMPLETED'")) {
        const target = rows.find((q) => q.slip_id === params[0]);
        if (target) {
          target.status = 'COMPLETED';
          target.processed_at = new Date().toISOString();
          target.updated_at = new Date().toISOString();
        }
      } else if (text.includes('last_error =')) {
        const target = rows.find((q) => q.slip_id === params[1]);
        if (target) {
          target.attempts = Number(target.attempts || 0) + 1;
          target.last_error = params[0];
          target.updated_at = new Date().toISOString();
        }
      }
      return [];
    }

    // -------------------------------------------------------------------------
    // COUPONS, PROMOTERS & PROMOTION EVENTS
    // -------------------------------------------------------------------------
    if (/^SELECT .+ FROM coupons/i.test(text)) {
      const coupons = readTable('coupons');
      if (text.includes('UPPER(custom_id)')) {
        const [dbTenant, cid, selfId] = params;
        return JSON.parse(
          JSON.stringify(
            coupons
              .filter(
                (cp) =>
                  tenantMatches(cp.tenant_id, dbTenant) &&
                  cp.custom_id &&
                  String(cp.custom_id).toUpperCase() === String(cid).toUpperCase() &&
                  cp.id !== selfId
              )
              .slice(0, 1)
          )
        );
      }
      if (text.includes('UPPER(code)')) {
        const [code, selfId] = params;
        return JSON.parse(
          JSON.stringify(
            coupons
              .filter((cp) => String(cp.code || '').toUpperCase() === String(code).toUpperCase() && cp.id !== selfId)
              .slice(0, 1)
          )
        );
      }
      if (text.includes('WHERE code =')) {
        return JSON.parse(JSON.stringify(coupons.filter((cp) => cp.code === params[0] && tenantMatches(cp.tenant_id, params[1]) && cp.is_active !== false)));
      }
      if (text.includes('WHERE tenant_id =')) {
        return JSON.parse(JSON.stringify(coupons.filter((cp) => tenantMatches(cp.tenant_id, params[0]))));
      }
      return JSON.parse(JSON.stringify(coupons));
    }

    if (/^INSERT INTO coupons/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('coupons');
      const existing = rows.find((cp) => cp.id === parsed.row.id);
      if (existing) Object.assign(existing, parsed.row);
      else rows.unshift(parsed.row);
      return [];
    }

    if (/^DELETE FROM coupons/i.test(text)) {
      const [id, dbTenant] = params;
      const remaining = writeTable('coupons').filter((cp) => !(cp.id === id && tenantMatches(cp.tenant_id, dbTenant)));
      if (txPending) txPending.coupons = remaining;
      else db.coupons = remaining;
      return [];
    }

    if (/^SELECT .+ FROM referral_promoters/i.test(text)) {
      const promoters = readTable('referral_promoters');
      if (text.includes('UPPER(custom_id)')) {
        const [dbTenant, cid, selfId] = params;
        return JSON.parse(
          JSON.stringify(
            promoters
              .filter(
                (p) =>
                  tenantMatches(p.tenant_id, dbTenant) &&
                  p.custom_id &&
                  String(p.custom_id).toUpperCase() === String(cid).toUpperCase() &&
                  p.id !== selfId
              )
              .slice(0, 1)
          )
        );
      }
      if (text.includes('UPPER(referral_code)')) {
        const [code, selfId] = params;
        return JSON.parse(
          JSON.stringify(
            promoters
              .filter((p) => String(p.referral_code || '').toUpperCase() === String(code).toUpperCase() && p.id !== selfId)
              .slice(0, 1)
          )
        );
      }
      if (text.includes('WHERE referral_code =')) {
        return JSON.parse(JSON.stringify(promoters.filter((p) => p.referral_code === params[0] && tenantMatches(p.tenant_id, params[1]) && p.is_active !== false)));
      }
      if (text.includes('WHERE tenant_id =')) {
        return JSON.parse(JSON.stringify(promoters.filter((p) => tenantMatches(p.tenant_id, params[0]))));
      }
      return JSON.parse(JSON.stringify(promoters));
    }

    if (/^INSERT INTO referral_promoters/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('referral_promoters');
      const existing = rows.find((p) => p.id === parsed.row.id);
      if (existing) Object.assign(existing, parsed.row);
      else rows.unshift(parsed.row);
      return [];
    }

    if (/^DELETE FROM referral_promoters/i.test(text)) {
      const [id, dbTenant] = params;
      const remaining = writeTable('referral_promoters').filter((p) => !(p.id === id && tenantMatches(p.tenant_id, dbTenant)));
      if (txPending) txPending.referral_promoters = remaining;
      else db.referral_promoters = remaining;
      return [];
    }

    if (/^SELECT .+ FROM promotion_events/i.test(text)) {
      const events = readTable('promotion_events');
      if (text.includes('UPPER(custom_id)')) {
        const [dbTenant, cid, selfId] = params;
        return JSON.parse(
          JSON.stringify(
            events
              .filter(
                (e) =>
                  tenantMatches(e.tenant_id, dbTenant) &&
                  e.custom_id &&
                  String(e.custom_id).toUpperCase() === String(cid).toUpperCase() &&
                  e.id !== selfId
              )
              .slice(0, 1)
          )
        );
      }
      if (text.includes('WHERE tenant_id =')) {
        return JSON.parse(JSON.stringify(events.filter((e) => tenantMatches(e.tenant_id, params[0]))));
      }
      return JSON.parse(JSON.stringify(events));
    }

    if (/^INSERT INTO promotion_events/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('promotion_events');
      const incoming = {
        ...parsed.row,
        title: tryParseJson(parsed.row.title),
        subtitle: tryParseJson(parsed.row.subtitle),
        message: tryParseJson(parsed.row.message),
        badge: tryParseJson(parsed.row.badge)
      };
      const existing = rows.find((e) => e.id === incoming.id);
      if (existing) Object.assign(existing, incoming);
      else rows.unshift(incoming);
      return [];
    }

    if (/^DELETE FROM promotion_events/i.test(text)) {
      const [id, dbTenant] = params;
      const remaining = writeTable('promotion_events').filter((e) => !(e.id === id && tenantMatches(e.tenant_id, dbTenant)));
      if (txPending) txPending.promotion_events = remaining;
      else db.promotion_events = remaining;
      return [];
    }

    // -------------------------------------------------------------------------
    // CUSTOMERS & REFERRALS
    // -------------------------------------------------------------------------
    if (/^SELECT COUNT\(\*\)/i.test(text) && text.includes('FROM customers')) {
      const customers = readTable('customers');
      const isDefault = text.includes("'TNT-DEF-001'");
      const filtered = isDefault
        ? customers.filter((c) => tenantMatches(c.tenant_id, CANONICAL_DEFAULT_TENANT_ID))
        : customers.filter((c) => tenantMatches(c.tenant_id, params[0]));
      return [{ count: filtered.length }];
    }

    if (/^SELECT .+ FROM customers/i.test(text)) {
      const customers = readTable('customers');
      if (params.length > 0 && text.includes('LOWER(TRIM(email))')) {
        const emailKey = String(params[0] || '').toLowerCase().trim();
        return JSON.parse(JSON.stringify(customers.filter((c) => String(c.email || '').toLowerCase().trim() === emailKey).slice(0, 1)));
      }
      return JSON.parse(JSON.stringify(customers));
    }

    if (/^UPDATE customers/i.test(text)) {
      const rows = writeTable('customers');
      const target = rows.find((c) => c.id === params[1]);
      if (target) target.wishlist = tryParseJson(params[0]);
      return [];
    }

    if (/^UPDATE referral_tracking/i.test(text)) {
      for (const rt of writeTable('referral_tracking')) {
        if (rt.order_id === params[0] && rt.status === 'pending') rt.status = 'confirmed';
      }
      return [];
    }

    // -------------------------------------------------------------------------
    // INDUSTRIES, SEED TEMPLATES, BATCHES, SITE TEMPLATES, CONFIG, GLOSSARY
    // -------------------------------------------------------------------------
    if (/^SELECT .+ FROM industry_seed_templates/i.test(text)) {
      const rows = readTable('industry_seed_templates');
      if (text.includes('WHERE')) {
        return JSON.parse(JSON.stringify(rows.filter((t) => params.includes(t.id) || params.includes(t.industry_id)).slice(0, 1)));
      }
      return JSON.parse(JSON.stringify(rows));
    }

    if (/^SELECT .+ FROM industries/i.test(text)) {
      const rows = readTable('industries');
      if (params.length > 0) {
        return JSON.parse(JSON.stringify(rows.filter((r) => params.includes(r.industry_id) || params.includes(r.id)).slice(0, 1)));
      }
      return JSON.parse(JSON.stringify(rows));
    }

    if (/^INSERT INTO industries/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('industries');
      const existing = rows.find((r) => r.id === parsed.row.id || r.industry_id === parsed.row.industry_id);
      if (existing) Object.assign(existing, parsed.row);
      else rows.push(parsed.row);
      return [];
    }

    if (/^UPDATE industries/i.test(text)) {
      const rows = writeTable('industries');
      for (const r of rows) {
        r.is_active = r.industry_id === params[0] || r.id === params[0];
      }
      return [];
    }

    if (/^INSERT INTO industry_seed_batches/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('industry_seed_batches');
      const existing = rows.find((b) => b.id === parsed.row.id);
      if (existing) Object.assign(existing, parsed.row);
      else rows.push(parsed.row);
      return [];
    }

    if (/^SELECT .+ FROM site_templates/i.test(text)) {
      return JSON.parse(JSON.stringify(readTable('site_templates')));
    }

    if (/^INSERT INTO site_templates/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('site_templates');
      const existing = rows.find((t) => t.template_id === parsed.row.template_id || t.id === parsed.row.id);
      if (existing) Object.assign(existing, parsed.row);
      else rows.push(parsed.row);
      return [];
    }

    if (/^UPDATE site_templates/i.test(text)) {
      const rows = writeTable('site_templates');
      if (text.includes('WHERE template_id !=')) {
        for (const r of rows) {
          if (r.template_id !== params[0]) {
            r.is_active = false;
            r.is_user_selected = false;
          }
        }
      } else if (text.includes('is_active = (template_id =')) {
        for (const r of rows) {
          r.is_active = r.template_id === params[0];
          r.is_user_selected = r.template_id === params[0];
        }
      }
      return [];
    }

    if (/^INSERT INTO system_configuration/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('system_configuration');
      const existing = rows.find((c) => c.config_key === parsed.row.config_key);
      if (existing) Object.assign(existing, parsed.row);
      else rows.push(parsed.row);
      return [];
    }

    if (/^SELECT .+ FROM system_configuration/i.test(text)) {
      return JSON.parse(JSON.stringify(readTable('system_configuration')));
    }

    if (/^INSERT INTO store_config\b/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('store_config');
      const existing = rows.find((s) => s.store_key === parsed.row.store_key || s.id === parsed.row.id);
      if (existing) Object.assign(existing, { ...parsed.row, data: tryParseJson(parsed.row.data) });
      else rows.push({ ...parsed.row, data: tryParseJson(parsed.row.data) });
      return [];
    }

    if (/^SELECT .+ FROM store_config\b/i.test(text)) {
      const scRows = readTable('store_config');
      if (params.length > 0 && text.includes('WHERE')) {
        const matchesDefault = text.includes("'default'") || text.includes('STR-CFG-DEF01');
        const filtered = scRows.filter((row) => {
          const rStoreKey = row.store_key ? String(row.store_key) : '';
          const rTenantId = row.tenant_id ? String(row.tenant_id) : '';
          const rId = row.id ? String(row.id) : '';
          if (matchesDefault) {
            return (
              rStoreKey === 'default' ||
              isDefaultTenantIdentifier(rStoreKey) ||
              isDefaultTenantIdentifier(rTenantId) ||
              rId === 'STR-CFG-DEF01' ||
              rId === 'default' ||
              params.some((p) => p && (rStoreKey === p || rId === p || canonTenant(rTenantId) === canonTenant(String(p))))
            );
          }
          return params.some(
            (p) =>
              p !== null &&
              p !== undefined &&
              (rStoreKey === p ||
                rId === p ||
                (rStoreKey && canonTenant(rStoreKey) === canonTenant(String(p))) ||
                (rTenantId && canonTenant(rTenantId) === canonTenant(String(p))))
          );
        });
        return JSON.parse(JSON.stringify(filtered));
      }
      return JSON.parse(JSON.stringify(scRows));
    }

    if (/^INSERT INTO store_database/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('store_database');
      const existing = rows.find((s) => (parsed.row.store_key && s.store_key === parsed.row.store_key) || s.id === parsed.row.id);
      if (existing) Object.assign(existing, parsed.row);
      else rows.push(parsed.row);
      return [];
    }

    if (/^DELETE FROM glossary/i.test(text)) {
      const remaining = writeTable('glossary').filter(
        (g) => !String(g.id || '').startsWith('gloss-') && !['Standards', 'Logistics', 'Customer Care'].includes(String(g.category || ''))
      );
      if (txPending) txPending.glossary = remaining;
      else db.glossary = remaining;
      return [];
    }

    if (/^INSERT INTO glossary/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (!parsed) return [];
      const rows = writeTable('glossary');
      const existing = rows.find((g) => g.id === parsed.row.id);
      if (existing) Object.assign(existing, parsed.row);
      else rows.push(parsed.row);
      return [];
    }

    if (/^INSERT INTO audit_logs/i.test(text)) {
      const parsed = parseInsertStatement(text, params);
      if (parsed) {
        writeTable('audit_logs').unshift(parsed.row);
      }
      return [];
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

  return {
    sql,
    pool,
    db,
    ensureCompletedTenant: (tenantId: string) => ensureSeedTenant(tenantId, 'COMPLETED'),
    ensurePendingTenant: (tenantId: string) => ensureSeedTenant(tenantId, 'PENDING_SETUP')
  };
}

export async function withRegressionNeon<T>(
  options: RegressionNeonOptions,
  fn: (harness: ReturnType<typeof createRegressionNeonHarness>) => Promise<T>
): Promise<T> {
  const prevSql = getNeonSql();
  const prevPool = getDbPool();
  const prevUseNeon = isUseNeon();
  const prevCached = getCachedDb();

  const harness = createRegressionNeonHarness(options);
  setUseNeon(true);
  setNeonSql(harness.sql);
  setDbPool(harness.pool);

  try {
    return await fn(harness);
  } finally {
    setNeonSql(prevSql);
    setDbPool(prevPool);
    setUseNeon(prevUseNeon);
    setCachedDb(prevCached);
    resetBankSlipMemoryStore();
  }
}
