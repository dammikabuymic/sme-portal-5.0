process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';

import assert from 'node:assert';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import { IAMService } from '../../src/server/services/iamService';
import { ConfigurationRepository } from '../../src/server/database/repositories/configurationRepository';
import { InitialStoreSetupService } from '../../src/server/services/initialStoreSetupService';
import { provisionNewVendorInstallation } from '../../src/server/services/tenantProvisioningService';
import { invalidateTenantOnboardingCache, updateTenantRecord, getDefaultTenant } from '../../src/server/middleware/tenantGuard';
import {
  ONBOARDING_LANGUAGES,
  onboardingTranslations,
  getOnboardingT,
  normalizeOnboardingLanguage,
  translateOnboardingValue,
  localizeOnboardingRecordField
} from '../../src/components/onboarding/onboardingTranslations';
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

interface MaintenanceSuiteSeed {
  tenants?: any[];
  users?: any[];
  templates?: any[];
  store_config?: any[];
  system_configuration?: any[];
  products?: any[];
  categories?: any[];
}

function createTransactionalMockDatabase(
  seed: MaintenanceSuiteSeed,
  options?: { failOnAuditInsert?: boolean; failTenantSelect?: boolean }
) {
  const db: Record<string, any[]> = {
    tenants: JSON.parse(JSON.stringify(seed.tenants || [])),
    users: JSON.parse(JSON.stringify(seed.users || [])),
    password_history: [],
    user_password_history: [],
    tenant_onboarding_drafts: [],
    industry_seed_templates: JSON.parse(JSON.stringify(seed.templates || [
      {
        id: 'ayurveda_herbal',
        industry_id: 'ayurveda_herbal',
        name: { en: 'Ayurveda & Herbal' },
        version: '2.4.0',
        content_defaults: {
          heroTitle: { en: 'Pure Botanical Wellness' },
          heroSubtitle: { en: 'Traditional Sri Lankan formulations.' },
          themeMode: 'light'
        }
      },
      {
        id: 'spices_condiments',
        industry_id: 'spices_condiments',
        name: { en: 'Spices & Condiments' },
        version: '2.4.0',
        content_defaults: {
          heroTitle: { en: 'Finest Ceylon Spices' },
          heroSubtitle: { en: 'Harvested from estate gardens.' },
          themeMode: 'light'
        }
      }
    ])),
    store_config: JSON.parse(JSON.stringify(seed.store_config || [])),
    store_config_revisions: [],
    system_configuration: JSON.parse(JSON.stringify(seed.system_configuration || [])),
    store_initial_setup_runs: [],
    store_initial_setup_attempts: [],
    products: JSON.parse(JSON.stringify(seed.products || [])),
    categories: JSON.parse(JSON.stringify(seed.categories || [])),
    orders: [],
    order_items: [],
    customers: [],
    coupons: [],
    audit_logs: [],
    site_templates: [],
    payments: [],
    shipments: [],
    bank_slips: [],
    delivery_districts: [],
    pickup_locations: [],
    couriers: [],
    announcements: [],
    glossary: []
  };

  let failAuditFlag = Boolean(options?.failOnAuditInsert);
  let failTenantSelectFlag = Boolean(options?.failTenantSelect);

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

    // Transactions & savepoints
    if (/^(SAVEPOINT|RELEASE SAVEPOINT|ROLLBACK TO SAVEPOINT)/i.test(text)) {
      return [];
    }

    // Tenants SELECT
    if (/^SELECT .+ FROM tenants\b/i.test(text)) {
      if (failTenantSelectFlag) {
        throw new Error('ECONNRESET: Simulated PostgreSQL failure querying tenants');
      }
      const rows = table('tenants');
      if (text.includes("WHERE t.id != $1") || text.includes("WHERE id != $1")) {
        const excluded = params[0];
        const filtered = rows
          .filter((t) => t.id !== excluded)
          .map((t) => {
            const admin = table('users').find((u) => u.tenant_id === t.id && u.role === 'MerchantAdmin');
            return { ...t, admin_email: admin?.email || null };
          });
        return JSON.parse(JSON.stringify(filtered));
      }
      const match = rows.filter((t) => params.includes(t.id) || params.includes(t.system_uid));
      return JSON.parse(JSON.stringify(match.slice(0, 1)));
    }

    // Tenants INSERT
    if (/^INSERT INTO tenants\b/i.test(text)) {
      const tenants = table('tenants');
      if (params[0] === 'TNT-SYS-001' || text.includes("'Platform Operations Host'")) {
        if (!tenants.some((t) => t.id === 'TNT-SYS-001')) {
          tenants.push({
            id: 'TNT-SYS-001',
            system_uid: 'TNT-SYS-001',
            name: 'Platform Operations Host',
            plan_type: 'custom',
            status: 'active',
            lifecycle_status: 'ACTIVE',
            onboarding_status: 'COMPLETED',
            config_version: 1,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        }
        return [];
      }

      const [systemUid, id, name, planType, trialEndsAt, maxCouriers, maxProducts, allowedCouriers, allowedPaymentMethods, features] = params;
      if (tenants.some((t) => t.id === id)) {
        return [];
      }
      const row = {
        id,
        system_uid: systemUid,
        name,
        domain: null,
        plan_type: planType,
        status: 'active',
        lifecycle_status: 'PROVISIONED',
        trial_ends_at: trialEndsAt,
        max_couriers: maxCouriers,
        max_products: maxProducts,
        allowed_couriers: typeof allowedCouriers === 'string' ? JSON.parse(allowedCouriers) : allowedCouriers,
        allowed_payment_methods: typeof allowedPaymentMethods === 'string' ? JSON.parse(allowedPaymentMethods) : allowedPaymentMethods,
        features: typeof features === 'string' ? JSON.parse(features) : features,
        onboarding_status: 'PENDING_SETUP',
        onboarding_completed_at: null,
        setup_template_version: null,
        config_version: 1,
        provisioned_by: null,
        onboarding_invitation_token: null,
        onboarding_invitation_expires_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      tenants.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    // Tenants UPDATE
    if (/^UPDATE tenants\b/i.test(text)) {
      const tenants = table('tenants');
      if (text.includes('SET domain = COALESCE($2')) {
        const [id, domain, lifecycle, provisionedBy, invToken, invExp] = params;
        const target = tenants.find((t) => t.id === id);
        if (target) {
          if (domain) target.domain = domain;
          if (lifecycle) target.lifecycle_status = lifecycle;
          if (provisionedBy) target.provisioned_by = provisionedBy;
          if (invToken) target.onboarding_invitation_token = invToken;
          if (invExp) target.onboarding_invitation_expires_at = invExp;
        }
        return [];
      }
      if (text.includes('SET onboarding_invitation_token = $2')) {
        const [id, invToken, invExp, lifecycle] = params;
        const target = tenants.find((t) => t.id === id);
        if (target) {
          target.onboarding_invitation_token = invToken;
          target.onboarding_invitation_expires_at = invExp;
          target.lifecycle_status = lifecycle;
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes('SET lifecycle_status = $2, plan_type = $3')) {
        const [id, lifecycle, planType, maxC, maxP, allowedC, allowedPay, features, nextVer] = params;
        const target = tenants.find((t) => t.id === id);
        if (target) {
          target.lifecycle_status = lifecycle;
          target.plan_type = planType;
          target.max_couriers = maxC;
          target.max_products = maxP;
          target.allowed_couriers = typeof allowedC === 'string' ? JSON.parse(allowedC) : allowedC;
          target.allowed_payment_methods = typeof allowedPay === 'string' ? JSON.parse(allowedPay) : allowedPay;
          target.features = typeof features === 'string' ? JSON.parse(features) : features;
          target.config_version = Number(nextVer);
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes('SET lifecycle_status = $2, config_version = $3')) {
        const [id, lifecycle, nextVer] = params;
        const target = tenants.find((t) => t.id === id);
        if (target) {
          target.lifecycle_status = lifecycle;
          target.config_version = Number(nextVer);
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes('SET config_version = $2')) {
        const [id, nextVer] = params;
        const target = tenants.find((t) => t.id === id);
        if (target) {
          target.config_version = Number(nextVer);
          target.updated_at = new Date().toISOString();
        }
        return [];
      }
      if (text.includes("SET onboarding_status = 'COMPLETED'")) {
        const [tenantId, templateVersion] = params;
        const target = tenants.find((t) => t.id === tenantId || t.system_uid === tenantId);
        if (target) {
          target.onboarding_status = 'COMPLETED';
          target.onboarding_completed_at = new Date().toISOString();
          target.setup_template_version = templateVersion;
          target.lifecycle_status = 'ACTIVE';
          target.onboarding_invitation_token = null;
          target.onboarding_invitation_expires_at = null;
        }
        return [];
      }
      return [];
    }

    // Users
    if (/^SELECT is_active FROM users\b/i.test(text)) {
      const u = table('users').find((r) => r.id === params[0]);
      return u ? [{ is_active: u.is_active !== false }] : [];
    }

    if (/^SELECT .+ FROM users\b/i.test(text)) {
      if (text.includes("WHERE tenant_id = $1 AND role = 'MerchantAdmin'")) {
        const tenantKey = String(params[0] || '').trim();
        const rows = table('users').filter((u) => u.tenant_id === tenantKey && u.role === 'MerchantAdmin');
        return JSON.parse(JSON.stringify(rows.slice(0, 1)));
      }
      const key = String(params[0] || '').toLowerCase().trim();
      const rows = table('users').filter((u) => String(u.email || '').toLowerCase().trim() === key || u.id === params[0]);
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO users\b/i.test(text)) {
      const [id, tenantId, email, name, passwordHash, mustChangePassword, expiresAt] = params;
      const users = table('users');
      const normEmail = String(email).toLowerCase().trim();
      if (users.some((u) => String(u.email).toLowerCase().trim() === normEmail)) {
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
        is_active: true,
        created_at: new Date().toISOString()
      };
      users.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    if (/^UPDATE users\b/i.test(text)) {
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
        const target = users.find((u) => u.id === params[0]);
        if (target) {
          target.failed_login_attempts = 0;
          target.locked_until = null;
        }
      }
      return [];
    }

    if (/^SELECT .+ FROM (user_)?password_history\b/i.test(text)) {
      return JSON.parse(JSON.stringify(table('password_history').filter((h) => h.user_id === params[0])));
    }

    if (/^INSERT INTO (user_)?password_history\b/i.test(text)) {
      const [id, userId, passwordHash] = params;
      table('password_history').push({ id, user_id: userId, password_hash: passwordHash, created_at: new Date().toISOString() });
      return [];
    }

    // industry_seed_templates
    if (/^SELECT .+ FROM industry_seed_templates\b/i.test(text)) {
      if (params.length > 0) {
        return JSON.parse(JSON.stringify(table('industry_seed_templates').filter((t) => t.industry_id === params[0] || t.id === params[0])));
      }
      return JSON.parse(JSON.stringify(table('industry_seed_templates')));
    }

    // tenant_onboarding_drafts
    if (/^SELECT .+ FROM tenant_onboarding_drafts\b/i.test(text)) {
      const rows = table('tenant_onboarding_drafts').filter((d) => d.tenant_id === params[0] || d.tenant_id === params[1]);
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO tenant_onboarding_drafts\b/i.test(text)) {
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

    // store_initial_setup_runs & attempts
    if (/^SELECT .+ FROM store_initial_setup_runs\b/i.test(text)) {
      const [tenantId, idempKey] = params;
      const rows = table('store_initial_setup_runs').filter(
        (r) => r.tenant_id === tenantId && r.idempotency_key === idempKey && (!text.includes("status = 'SUCCESS'") || r.status === 'SUCCESS')
      );
      return JSON.parse(JSON.stringify(rows.slice(0, 1)));
    }

    if (/^INSERT INTO store_initial_setup_runs\b/i.test(text)) {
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
          completed_at: null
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

    if (/^UPDATE store_initial_setup_runs\b/i.test(text)) {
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

    if (/^INSERT INTO store_initial_setup_attempts\b/i.test(text)) {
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

    if (/^UPDATE store_initial_setup_attempts\b/i.test(text)) {
      const [tenantId, idempKey, attemptVersion] = params;
      const target = table('store_initial_setup_attempts').find(
        (a) => a.tenant_id === tenantId && a.idempotency_key === idempKey && Number(a.attempt_version) === Number(attemptVersion)
      );
      if (!target) return [];
      if (text.includes("SET status = 'SUCCESS'")) target.status = 'SUCCESS';
      if (text.includes("SET status = 'FAILED'")) target.status = 'FAILED';
      return [JSON.parse(JSON.stringify(target))];
    }

    // store_config_revisions (BEFORE store_config!)
    if (/^SELECT COUNT\(\*\)::int AS cnt FROM store_config_revisions\b/i.test(text)) {
      const cnt = table('store_config_revisions').filter((r) => r.tenant_id === params[0]).length;
      return [{ cnt }];
    }

    if (/^SELECT COALESCE\(MAX\(revision_version\), 0\) AS max_ver FROM store_config_revisions\b/i.test(text)) {
      const matching = table('store_config_revisions').filter((r) => r.tenant_id === params[0]);
      const maxVer = matching.reduce((max, r) => Math.max(max, Number(r.revision_version || 0)), 0);
      return [{ max_ver: maxVer }];
    }

    if (/^SELECT .+ FROM store_config_revisions\b/i.test(text)) {
      const tenantId = params[0];
      const limit = Number(params[1] || 25);
      const matching = table('store_config_revisions')
        .filter((r) => r.tenant_id === tenantId)
        .sort((a, b) => Number(b.revision_version) - Number(a.revision_version))
        .slice(0, limit);
      return JSON.parse(JSON.stringify(matching));
    }

    if (/^INSERT INTO store_config_revisions\b/i.test(text)) {
      const revisions = table('store_config_revisions');
      const isInitialSetupRev = text.includes("'INITIAL_SETUP'");
      const row = isInitialSetupRev
        ? {
            id: params[0],
            tenant_id: params[1],
            store_key: params[2],
            revision_version: 1,
            previous_data: typeof params[3] === 'string' ? JSON.parse(params[3]) : params[3],
            new_data: typeof params[4] === 'string' ? JSON.parse(params[4]) : params[4],
            changed_fields: typeof params[5] === 'string' ? JSON.parse(params[5]) : params[5],
            actor_id: params[6],
            actor_email: null,
            actor_role: 'MerchantAdmin',
            operation_mode: 'INITIAL_SETUP',
            change_reason: 'Initial store setup completion',
            onboarding_status_snapshot: 'COMPLETED',
            confirmed_overwrite: false,
            created_at: new Date().toISOString()
          }
        : text.includes("'SUPERADMIN_MAINTENANCE'")
          ? {
              id: params[0],
              tenant_id: params[1],
              store_key: params[2],
              revision_version: Number(params[3]),
              previous_data: typeof params[4] === 'string' ? JSON.parse(params[4]) : params[4],
              new_data: typeof params[5] === 'string' ? JSON.parse(params[5]) : params[5],
              changed_fields: typeof params[6] === 'string' ? JSON.parse(params[6]) : params[6],
              actor_id: params[7],
              actor_email: params[8],
              actor_role: 'SuperAdmin',
              operation_mode: 'SUPERADMIN_MAINTENANCE',
              change_reason: params[9],
              onboarding_status_snapshot: params[10],
              confirmed_overwrite: true,
              created_at: new Date().toISOString()
            }
          : {
              id: params[0],
              tenant_id: params[1],
              store_key: params[2],
              revision_version: Number(params[3]),
              previous_data: typeof params[4] === 'string' ? JSON.parse(params[4]) : params[4],
              new_data: typeof params[5] === 'string' ? JSON.parse(params[5]) : params[5],
              changed_fields: typeof params[6] === 'string' ? JSON.parse(params[6]) : params[6],
              actor_id: params[7],
              actor_email: params[8],
              actor_role: params[9],
              operation_mode: params[10],
              change_reason: params[11],
              onboarding_status_snapshot: params[12],
              confirmed_overwrite: false,
              created_at: new Date().toISOString()
            };

      if (text.includes('ON CONFLICT (tenant_id, revision_version) DO NOTHING')) {
        if (revisions.some((r) => r.tenant_id === row.tenant_id && Number(r.revision_version) === Number(row.revision_version))) {
          return [];
        }
      }
      revisions.push(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    // store_config (strict word boundary)
    if (/^SELECT .+ FROM store_config\b/i.test(text)) {
      const configs = table('store_config');
      if (text.includes("WHERE store_key = $1 OR (tenant_id = $2 AND store_key != 'default')")) {
        const [storeKey, tenantId] = params;
        const rows = configs
          .filter((c) => c.store_key === storeKey || (c.tenant_id === tenantId && c.store_key !== 'default'))
          .sort((a, b) => (a.store_key === storeKey ? 0 : 1) - (b.store_key === storeKey ? 0 : 1));
        return JSON.parse(JSON.stringify(rows.slice(0, 1)));
      }
      if (params.length > 0) {
        const rows = configs.filter((c) => params.includes(c.store_key) || params.includes(c.tenant_id) || params.includes(c.id));
        return JSON.parse(JSON.stringify(rows));
      }
      return JSON.parse(JSON.stringify(configs));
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
        configs.push({ id, store_key: storeKey, tenant_id: tenantId, data: parsed, updated_at: new Date().toISOString() });
      }
      return [];
    }

    // system_configuration
    if (/^SELECT .+ FROM system_configuration\b/i.test(text)) {
      return JSON.parse(JSON.stringify(table('system_configuration')));
    }

    if (/^INSERT INTO system_configuration\b/i.test(text)) {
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

    // audit_logs (strict PostgreSQL schema contract: no target_type/target_id, username NOT NULL, user_id FK -> users.id)
    if (/^INSERT INTO audit_logs\b/i.test(text)) {
      if (failAuditFlag) {
        throw new Error('SIMULATED_AUDIT_DB_ERROR: Forced mid-transaction failure on audit_logs');
      }
      const VALID_AUDIT_COLS = new Set([
        'id', 'user_id', 'username', 'action', 'details',
        'entity_type', 'entity_id', 'user_email', 'user_role', 'ip_address',
        'tenant_id', 'created_at', 'timestamp'
      ]);
      const valuesMatch = text.match(/VALUES\s*\(([\s\S]*?)\)\s*;?\s*$/i);
      const colMatch = text.match(/INSERT INTO audit_logs\s*\(([^)]+)\)/i);
      const cols = colMatch
        ? colMatch[1].split(',').map((c) => c.trim().toLowerCase())
        : ['id', 'user_id', 'username', 'action', 'details', 'entity_type', 'entity_id', 'tenant_id'];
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
        if (pMatch) {
          return params[Number(pMatch[1]) - 1];
        }
        const strMatch = tok.match(/^'([^']*)'$/);
        if (strMatch) {
          return strMatch[1];
        }
        if (/^NULL$/i.test(tok)) return null;
        if (/^CURRENT_TIMESTAMP$/i.test(tok) || /^NOW\(\)$/i.test(tok)) {
          return new Date().toISOString();
        }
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
      const tenantIdVal = resolveVal('tenant_id');
      if (tenantIdVal && tenantIdVal !== 'TNT-SYS-001' && !table('tenants').some((t) => t.id === tenantIdVal)) {
        throw new Error('23503: insert or update on table "audit_logs" violates foreign key constraint "fk_audit_logs_tenant"');
      }

      const nowIso = new Date().toISOString();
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
        ip_address: resolveVal('ip_address') ?? null,
        tenant_id: tenantIdVal ?? null,
        created_at: nowIso,
        timestamp: nowIso
      };
      table('audit_logs').unshift(row);
      return [JSON.parse(JSON.stringify(row))];
    }

    // products, categories, orders for checkout regression verification
    if (/^SELECT .+ FROM products\b/i.test(text)) {
      const prods = table('products');
      if (text.includes('WHERE id =')) {
        return JSON.parse(JSON.stringify(prods.filter((p) => p.id === params[0])));
      }
      return JSON.parse(JSON.stringify(prods));
    }

    if (/^SELECT .+ FROM categories\b/i.test(text)) {
      return JSON.parse(JSON.stringify(table('categories')));
    }

    if (/^SELECT COUNT\(\*\)/i.test(text) && /FROM orders\b/i.test(text)) {
      return [{ total: String(table('orders').length) }];
    }

    if (/^SELECT .+ FROM orders\b/i.test(text)) {
      return JSON.parse(JSON.stringify(table('orders')));
    }

    if (/^INSERT INTO orders\b/i.test(text)) {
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

  return {
    db,
    neonSql,
    pool,
    setFailOnAudit: (v: boolean) => { failAuditFlag = v; },
    setFailTenantSelect: (v: boolean) => { failTenantSelectFlag = v; }
  };
}

export async function runVendorOnboardingAndSuperAdminMaintenanceSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  const prevSql = getNeonSql();
  const prevPool = getDbPool();
  const prevUseNeon = isUseNeon();
  const prevCached = getCachedDb();

  try {
    const superHash = await IAMService.hashPassword('SuperAdminPass!2026');
    const betaMerchantHash = await IAMService.hashPassword('BetaPass!2026');
    const staffHash = await IAMService.hashPassword('StaffPass!2026');
    const custHash = await IAMService.hashPassword('CustPass!2026');

    const harness = createTransactionalMockDatabase({
      tenants: [
        {
          id: 'TNT-DEF-001',
          system_uid: 'TNT-DEF-001',
          name: 'Platform Primary Store',
          plan_type: 'pro',
          lifecycle_status: 'ACTIVE',
          onboarding_status: 'COMPLETED',
          onboarding_completed_at: new Date().toISOString(),
          setup_template_version: '2.4.0',
          config_version: 1,
          created_at: '2026-01-01T00:00:00Z'
        },
        {
          id: 'TNT-VND-BETA',
          system_uid: 'TNT-VND-BETA',
          name: 'Beta Spices Vendor',
          domain: 'beta.spices.lk',
          plan_type: 'basic',
          lifecycle_status: 'ONBOARDING',
          onboarding_status: 'PENDING_SETUP',
          onboarding_completed_at: null,
          setup_template_version: null,
          config_version: 1,
          created_at: '2026-01-02T00:00:00Z'
        }
      ],
      users: [
        {
          id: 'USR-SA-001',
          tenant_id: 'TNT-SYS-001',
          email: 'super@omnistore.lk',
          name: 'Platform SuperAdmin',
          role: 'SuperAdmin',
          password_hash: superHash,
          must_change_password: false,
          is_active: true
        },
        {
          id: 'USR-BETA-MA',
          tenant_id: 'TNT-VND-BETA',
          email: 'beta@vendor.lk',
          name: 'Beta Merchant',
          role: 'MerchantAdmin',
          password_hash: betaMerchantHash,
          must_change_password: false,
          is_active: true
        },
        {
          id: 'USR-ALPHA-STAFF',
          tenant_id: 'TNT-VND-ALPHA',
          email: 'staff@alpha.lk',
          name: 'Alpha Staff',
          role: 'Staff',
          password_hash: staffHash,
          must_change_password: false,
          is_active: true
        },
        {
          id: 'USR-DEF-CUST',
          tenant_id: 'TNT-DEF-001',
          email: 'buyer@customer.lk',
          name: 'Default Buyer',
          role: 'Customer',
          password_hash: custHash,
          must_change_password: false,
          is_active: true
        }
      ],
      store_config: [
        {
          id: 'STR-CFG-DEF01',
          store_key: 'default',
          tenant_id: 'TNT-DEF-001',
          data: {
            title: { en: 'Platform Primary Store' },
            storeName: 'Platform Primary Store',
            businessName: 'Platform Primary Holdings',
            contactEmail: 'hello@primary.lk',
            supportEmail: 'support@primary.lk',
            contactPhone: '+94 11 200 1000',
            address: '100 Galle Road',
            city: 'Colombo',
            country: 'Sri Lanka',
            currency: 'LKR',
            language: 'en',
            industry: 'spices_condiments',
            paymentMethod: 'cod',
            paymentConfig: { acceptCod: true, acceptBankTransfer: false, acceptCard: false },
            templateConfigured: true,
            onboardingStatus: 'COMPLETED'
          }
        },
        {
          id: 'STRCF-BETA-01',
          store_key: 'TNT-VND-BETA',
          tenant_id: 'TNT-VND-BETA',
          data: {
            title: { en: 'Beta Spices Draft' },
            storeName: 'Beta Spices Draft',
            businessName: 'Beta Spices Ltd',
            contactEmail: 'draft@beta.lk',
            supportEmail: 'support@beta.lk',
            industry: 'spices_condiments',
            onboardingStatus: 'PENDING_SETUP'
          }
        }
      ],
      system_configuration: [
        { id: 'CFG-IND', config_key: 'industry', config_value: 'spices_condiments' },
        { id: 'CFG-TMPL', config_key: 'template_configured', config_value: 'true' }
      ],
      products: [
        {
          id: 'PRD-DEF-001',
          tenant_id: 'TNT-DEF-001',
          sku: 'CEY-001',
          name: { en: 'Ceylon Estate Alba Cinnamon 100g' },
          price: 1850,
          stock: 30,
          active: true,
          category_id: 'CAT-DEF-001'
        }
      ],
      categories: [
        { id: 'CAT-DEF-001', tenant_id: 'TNT-DEF-001', name: { en: 'Spices' } }
      ]
    });

    setNeonSql(harness.neonSql);
    setDbPool(harness.pool);
    setUseNeon(true);
    setCachedDb(null);
    setMemoryCachedDb(null);
    invalidateTenantOnboardingCache();
    await updateTenantRecord({ ...getDefaultTenant('TNT-DEF-001'), onboardingStatus: 'COMPLETED' });

    const app = createApp();
    const superToken = await EdgeAuthService.generateToken({
      id: 'USR-SA-001',
      email: 'super@omnistore.lk',
      role: 'SuperAdmin',
      tenantId: 'TNT-SYS-001'
    });
    const betaToken = await EdgeAuthService.generateToken({
      id: 'USR-BETA-MA',
      email: 'beta@vendor.lk',
      role: 'MerchantAdmin',
      tenantId: 'TNT-VND-BETA'
    });
    const customerToken = await EdgeAuthService.generateToken({
      id: 'USR-DEF-CUST',
      email: 'buyer@customer.lk',
      role: 'Customer',
      tenantId: 'TNT-DEF-001'
    });

    let alphaToken = '';
    const alphaDraftPayload = {
      businessProfile: {
        businessName: 'Alpha Botanicals (Pvt) Ltd',
        displayName: 'Alpha Botanicals',
        contactEmail: 'care@alphabotanicals.lk',
        contactPhone: '+94 11 444 9000',
        address: '15 Horton Place',
        city: 'Colombo',
        country: 'Sri Lanka'
      },
      industrySelection: { industryId: 'ayurveda_herbal' },
      storeSettings: {
        storeName: 'Alpha Botanicals Store',
        defaultCurrency: 'LKR',
        defaultLanguage: 'en',
        supportEmail: 'help@alphabotanicals.lk'
      },
      catalogReview: { confirmedReview: true },
      paymentSetup: {
        paymentMethod: 'bank_transfer',
        bankName: 'Commercial Bank',
        accountHolder: 'Alpha Botanicals (Pvt) Ltd',
        accountNumber: '1100 5544 3322'
      }
    };

    await test('1. Central Provisioning creates isolated PENDING_SETUP vendor + MerchantAdmin + hashed invite, followed by 5-step MerchantAdmin initial onboarding', async () => {
      const provRes = await app.request('/api/v1/central/vendors/provision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
        body: JSON.stringify({
          tenantId: 'TNT-VND-ALPHA',
          storeName: 'Alpha Botanicals',
          domain: 'alpha.botanicals.lk',
          planType: 'pro',
          issueInvitation: true,
          merchantAdmin: {
            email: 'alpha@vendor.lk',
            name: 'Alpha Owner',
            initialPassword: 'TempAlphaPass!123',
            mustChangePassword: true
          }
        })
      });
      assert.strictEqual(provRes.status, 201);
      const provJson: any = await provRes.json();
      assert.strictEqual(provJson.success, true);
      assert.strictEqual(provJson.vendor.tenantId, 'TNT-VND-ALPHA');
      assert.strictEqual(provJson.vendor.onboardingStatus, 'PENDING_SETUP');
      assert.strictEqual(provJson.vendor.planType, 'pro');
      assert.ok(provJson.vendor.invitation?.token, 'Raw invitation token must be returned once');

      // Ensure DB stores SHA-256 hash, never raw invitation token
      const dbAlphaTenant = harness.db.tenants.find((t) => t.id === 'TNT-VND-ALPHA');
      assert.ok(dbAlphaTenant);
      assert.notStrictEqual(dbAlphaTenant.onboarding_invitation_token, provJson.vendor.invitation.token);
      assert.strictEqual(dbAlphaTenant.onboarding_invitation_token.length, 64);

      // Login as Alpha MerchantAdmin & change initial password
      const loginRes = await app.request('/api/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'alpha@vendor.lk', password: 'TempAlphaPass!123' })
      });
      assert.strictEqual(loginRes.status, 200);
      const loginJson: any = await loginRes.json();
      assert.strictEqual(loginJson.user.mustChangePassword, true);

      const pwRes = await app.request('/api/v1/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${loginJson.token}` },
        body: JSON.stringify({
          currentPassword: 'TempAlphaPass!123',
          newPassword: 'AlphaStrongPass!999',
          confirmPassword: 'AlphaStrongPass!999'
        })
      });
      assert.strictEqual(pwRes.status, 200);
      alphaToken = ((await pwRes.json()) as any).token;

      // Save 5-step draft & execute initial setup
      const draftRes = await app.request('/api/v1/onboarding/draft', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
        body: JSON.stringify({ currentStep: 'payment_setup', draftData: alphaDraftPayload })
      });
      assert.strictEqual(draftRes.status, 200);

      const setupRes = await app.request('/api/v1/onboarding/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
        body: JSON.stringify({ idempotencyKey: 'alpha-init-setup-01' })
      });
      assert.strictEqual(setupRes.status, 200);
      const setupJson: any = await setupRes.json();
      assert.strictEqual(setupJson.setupResult.status, 'COMPLETED');

      // Platform system_configuration must remain 'spices_condiments' (non-default vendor cannot overwrite platform settings)
      const sysInd = harness.db.system_configuration.find((c) => c.config_key === 'industry');
      assert.strictEqual(sysInd?.config_value, 'spices_condiments');

      // Initial revision v1 recorded in store_config_revisions
      const alphaRevs = harness.db.store_config_revisions.filter((r) => r.tenant_id === 'TNT-VND-ALPHA');
      assert.strictEqual(alphaRevs.length, 1);
      assert.strictEqual(alphaRevs[0].revision_version, 1);
      assert.strictEqual(alphaRevs[0].operation_mode, 'INITIAL_SETUP');
    });

    await test('2. Completed MerchantAdmin is permanently locked out of onboarding endpoints by backend enforcement', async () => {
      const statusRes = await app.request('/api/v1/onboarding/status', {
        headers: { Authorization: `Bearer ${alphaToken}` }
      });
      assert.strictEqual(statusRes.status, 200);
      const statusJson: any = await statusRes.json();
      assert.strictEqual(statusJson.onboardingStatus, 'COMPLETED');
      assert.strictEqual(statusJson.canAccessOnboarding, false);

      const getDraft = await app.request('/api/v1/onboarding/draft', {
        headers: { Authorization: `Bearer ${alphaToken}` }
      });
      assert.strictEqual(getDraft.status, 403);
      assert.strictEqual(((await getDraft.json()) as any).code, 'ONBOARDING_ALREADY_COMPLETED');

      const getTemplates = await app.request('/api/v1/onboarding/templates', {
        headers: { Authorization: `Bearer ${alphaToken}` }
      });
      assert.strictEqual(getTemplates.status, 403);
      assert.strictEqual(((await getTemplates.json()) as any).code, 'ONBOARDING_ALREADY_COMPLETED');

      const putDraft = await app.request('/api/v1/onboarding/draft', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
        body: JSON.stringify({ currentStep: 'business_profile', draftData: { businessProfile: { businessName: 'Tamper' } } })
      });
      assert.strictEqual(putDraft.status, 400);
      assert.strictEqual(((await putDraft.json()) as any).code, 'ONBOARDING_ALREADY_COMPLETED');

      const postSetup = await app.request('/api/v1/onboarding/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
        body: JSON.stringify({ idempotencyKey: 'alpha-reattempt' })
      });
      assert.strictEqual(postSetup.status, 400);

      const postMaint = await app.request('/api/v1/onboarding/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${alphaToken}` },
        body: JSON.stringify({ draftData: alphaDraftPayload, confirmOverwrite: true, reason: 'Unauthorized attempt' })
      });
      assert.strictEqual(postMaint.status, 403);

      const getRevs = await app.request('/api/v1/onboarding/revisions', {
        headers: { Authorization: `Bearer ${alphaToken}` }
      });
      assert.strictEqual(getRevs.status, 403);

      const getTenants = await app.request('/api/v1/onboarding/tenants', {
        headers: { Authorization: `Bearer ${alphaToken}` }
      });
      assert.strictEqual(getTenants.status, 403);
    });

    await test('3. SuperAdmin retains permanent onboarding access for both PENDING_SETUP and COMPLETED vendors loading live PostgreSQL config', async () => {
      const tenantsRes = await app.request('/api/v1/onboarding/tenants', {
        headers: { Authorization: `Bearer ${superToken}` }
      });
      assert.strictEqual(tenantsRes.status, 200);
      const tenantsJson: any = await tenantsRes.json();
      assert.ok(tenantsJson.tenants.some((t: any) => t.id === 'TNT-VND-ALPHA'));
      assert.ok(tenantsJson.tenants.some((t: any) => t.id === 'TNT-VND-BETA'));
      assert.ok(!tenantsJson.tenants.some((t: any) => t.id === 'TNT-SYS-001'));

      for (const tid of ['TNT-VND-ALPHA', 'TNT-VND-BETA']) {
        const statusRes = await app.request(`/api/v1/onboarding/status?tenantId=${tid}`, {
          headers: { Authorization: `Bearer ${superToken}`, 'x-tenant-id': tid }
        });
        assert.strictEqual(statusRes.status, 200);
        const st: any = await statusRes.json();
        assert.strictEqual(st.canAccessOnboarding, true);
        assert.strictEqual(st.mode, 'SUPERADMIN_MAINTENANCE');

        const tmplRes = await app.request(`/api/v1/onboarding/templates?tenantId=${tid}`, {
          headers: { Authorization: `Bearer ${superToken}`, 'x-tenant-id': tid }
        });
        assert.strictEqual(tmplRes.status, 200);
      }

      // Live PostgreSQL configuration hydrated for completed vendor Alpha
      const draftRes = await app.request('/api/v1/onboarding/draft?tenantId=TNT-VND-ALPHA', {
        headers: { Authorization: `Bearer ${superToken}`, 'x-tenant-id': 'TNT-VND-ALPHA' }
      });
      assert.strictEqual(draftRes.status, 200);
      const draftJson: any = await draftRes.json();
      assert.strictEqual(draftJson.mode, 'SUPERADMIN_MAINTENANCE');
      assert.strictEqual(draftJson.tenant.id, 'TNT-VND-ALPHA');
      assert.strictEqual(draftJson.tenant.onboardingStatus, 'COMPLETED');
      assert.strictEqual(draftJson.draft.businessProfile.businessName, 'Alpha Botanicals (Pvt) Ltd');
      assert.strictEqual(draftJson.draft.storeSettings.storeName, 'Alpha Botanicals Store');
      assert.strictEqual(draftJson.draft.paymentSetup.accountNumber, '1100 5544 3322');
      assert.strictEqual(draftJson.revisionsCount, 1);

      // SuperAdmin can also stage draft on completed vendor without mutating store_config or resetting status
      const stageRes = await app.request('/api/v1/onboarding/draft', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}`, 'x-tenant-id': 'TNT-VND-ALPHA' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-ALPHA',
          currentStep: 'store_settings',
          draftData: { storeSettings: { storeName: 'Staged Alpha Name' } }
        })
      });
      assert.strictEqual(stageRes.status, 200);
      const alphaRow = harness.db.store_config.find((c) => c.store_key === 'TNT-VND-ALPHA');
      assert.strictEqual(alphaRow?.data.storeName, 'Alpha Botanicals Store', 'Draft staging must NOT overwrite live store_config');
    });

    await test('4 & 6 & 8. SuperAdmin maintenance requires confirmation + reason, enforces optimistic concurrency, preserves revisions & onboardingStatus, and stays tenant-scoped', async () => {
      // Missing confirmOverwrite
      const noConfirm = await app.request('/api/v1/onboarding/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}`, 'x-tenant-id': 'TNT-VND-ALPHA' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-ALPHA',
          draftData: alphaDraftPayload,
          confirmOverwrite: false,
          reason: 'Updating phone number'
        })
      });
      assert.strictEqual(noConfirm.status, 400);
      assert.strictEqual(((await noConfirm.json()) as any).code, 'CONFIRMATION_REQUIRED');

      // Missing/short reason
      const noReason = await app.request('/api/v1/onboarding/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}`, 'x-tenant-id': 'TNT-VND-ALPHA' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-ALPHA',
          draftData: alphaDraftPayload,
          confirmOverwrite: true,
          reason: 'fix'
        })
      });
      assert.strictEqual(noReason.status, 400);
      assert.strictEqual(((await noReason.json()) as any).code, 'CHANGE_REASON_REQUIRED');

      // Confirmed maintenance update with expectedConfigVersion = 1
      const updatedPayload = {
        ...alphaDraftPayload,
        storeSettings: {
          ...alphaDraftPayload.storeSettings,
          storeName: 'Alpha Botanicals Official Flagship'
        },
        businessProfile: {
          ...alphaDraftPayload.businessProfile,
          contactPhone: '+94 11 999 8888'
        }
      };

      const maintRes = await app.request('/api/v1/onboarding/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}`, 'x-tenant-id': 'TNT-VND-ALPHA' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-ALPHA',
          draftData: updatedPayload,
          confirmOverwrite: true,
          reason: 'Verified rebranding and hotline update requested by vendor',
          expectedConfigVersion: 1
        })
      });
      assert.strictEqual(maintRes.status, 200);
      const maintJson: any = await maintRes.json();
      assert.strictEqual(maintJson.maintenanceResult.onboardingStatus, 'COMPLETED', 'Must NEVER reset onboardingStatus');
      assert.strictEqual(maintJson.maintenanceResult.configVersion, 2);
      assert.strictEqual(maintJson.maintenanceResult.revisionVersion, 2);

      // Verify store_config updated for Alpha, while Beta & Default & system_configuration untouched
      assert.strictEqual(
        harness.db.store_config.find((c) => c.store_key === 'TNT-VND-ALPHA')?.data.storeName,
        'Alpha Botanicals Official Flagship'
      );
      assert.strictEqual(
        harness.db.store_config.find((c) => c.store_key === 'TNT-VND-BETA')?.data.storeName,
        'Beta Spices Draft'
      );
      assert.strictEqual(
        harness.db.store_config.find((c) => c.store_key === 'default')?.data.storeName,
        'Platform Primary Store'
      );

      // Verify revision preservation via GET /api/v1/onboarding/revisions
      const revsRes = await app.request('/api/v1/onboarding/revisions?tenantId=TNT-VND-ALPHA', {
        headers: { Authorization: `Bearer ${superToken}`, 'x-tenant-id': 'TNT-VND-ALPHA' }
      });
      assert.strictEqual(revsRes.status, 200);
      const revsJson: any = await revsRes.json();
      assert.strictEqual(revsJson.revisions.length, 2);
      const latestRev = revsJson.revisions[0];
      assert.strictEqual(latestRev.revisionVersion, 2);
      assert.strictEqual(latestRev.previousData.storeName, 'Alpha Botanicals Store');
      assert.strictEqual(latestRev.newData.storeName, 'Alpha Botanicals Official Flagship');
      assert.strictEqual(latestRev.actorId, 'USR-SA-001');
      assert.strictEqual(latestRev.actorEmail, 'super@omnistore.lk');
      assert.strictEqual(latestRev.actorRole, 'SuperAdmin');
      assert.strictEqual(latestRev.changeReason, 'Verified rebranding and hotline update requested by vendor');
      assert.strictEqual(latestRev.onboardingStatusSnapshot, 'COMPLETED');
      assert.ok(latestRev.changedFields.some((f: any) => f.field === 'storeName'));
      assert.ok(latestRev.changedFields.some((f: any) => f.field === 'contactPhone'));

      // Verify audit log recorded
      const maintAudit = harness.db.audit_logs.find((l) => l.action === 'SUPERADMIN_VENDOR_CONFIG_OVERWRITE' && l.tenant_id === 'TNT-VND-ALPHA');
      assert.ok(maintAudit);

      // Stale expectedConfigVersion (1 instead of 2) triggers 409 CONCURRENT_MODIFICATION_CONFLICT
      const staleRes = await app.request('/api/v1/onboarding/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}`, 'x-tenant-id': 'TNT-VND-ALPHA' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-ALPHA',
          draftData: updatedPayload,
          confirmOverwrite: true,
          reason: 'Stale writer attempt',
          expectedConfigVersion: 1
        })
      });
      assert.strictEqual(staleRes.status, 409);
      assert.strictEqual(((await staleRes.json()) as any).code, 'CONCURRENT_MODIFICATION_CONFLICT');

      // Direct ConfigurationRepository.updateConfig for non-default tenant does not touch system_configuration
      await ConfigurationRepository.updateConfig({ supportEmail: 'vip@alphabotanicals.lk' }, 'TNT-VND-ALPHA', {
        actorId: 'USR-ALPHA-MA',
        reason: 'Support email update'
      });
      assert.strictEqual(harness.db.system_configuration.find((c) => c.config_key === 'industry')?.config_value, 'spices_condiments');
    });

    await test('5. Cross-tenant access rejection & reserved system tenant protection', async () => {
      // Pending MerchantAdmin Beta trying to read or write Alpha's onboarding -> 403 CROSS_TENANT_FORBIDDEN
      const spoofHeader = await app.request('/api/v1/onboarding/status', {
        headers: { Authorization: `Bearer ${betaToken}`, 'x-tenant-id': 'TNT-VND-ALPHA' }
      });
      assert.strictEqual(spoofHeader.status, 403);
      assert.strictEqual(((await spoofHeader.json()) as any).code, 'CROSS_TENANT_FORBIDDEN');

      const spoofQuery = await app.request('/api/v1/onboarding/draft?tenantId=TNT-VND-ALPHA', {
        headers: { Authorization: `Bearer ${betaToken}` }
      });
      assert.strictEqual(spoofQuery.status, 403);
      assert.strictEqual(((await spoofQuery.json()) as any).code, 'CROSS_TENANT_FORBIDDEN');

      const spoofBody = await app.request('/api/v1/onboarding/draft', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${betaToken}` },
        body: JSON.stringify({ tenantId: 'TNT-VND-ALPHA', currentStep: 'business_profile', draftData: {} })
      });
      assert.strictEqual(spoofBody.status, 403);
      assert.strictEqual(((await spoofBody.json()) as any).code, 'CROSS_TENANT_FORBIDDEN');

      // Staff & Customer rejected from onboarding and central management
      const staffToken = await EdgeAuthService.generateToken({
        id: 'USR-ALPHA-STAFF',
        email: 'staff@alpha.lk',
        role: 'Staff',
        tenantId: 'TNT-VND-ALPHA'
      });
      for (const tok of [staffToken, customerToken]) {
        const onb = await app.request('/api/v1/onboarding/status', { headers: { Authorization: `Bearer ${tok}` } });
        assert.strictEqual(onb.status, 403);
        const cen = await app.request('/api/v1/central/vendors', { headers: { Authorization: `Bearer ${tok}` } });
        assert.strictEqual(cen.status, 403);
      }

      // SuperAdmin targeting reserved TNT-SYS-001 blocked
      const sysRes = await app.request('/api/v1/onboarding/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}`, 'x-tenant-id': 'TNT-SYS-001' },
        body: JSON.stringify({
          tenantId: 'TNT-SYS-001',
          draftData: alphaDraftPayload,
          confirmOverwrite: true,
          reason: 'Cannot target platform host tenant'
        })
      });
      assert.strictEqual(sysRes.status, 400);
      assert.strictEqual(((await sysRes.json()) as any).code, 'RESERVED_SYSTEM_TENANT');
    });

    await test('7. Database unavailability & atomic transaction rollback prevent partial records', async () => {
      // Mid-transaction failure during maintenance rolls back store_config & tenants.config_version
      const beforeStoreName = harness.db.store_config.find((c) => c.store_key === 'TNT-VND-ALPHA')?.data.storeName;
      const beforeVer = harness.db.tenants.find((t) => t.id === 'TNT-VND-ALPHA')?.config_version;
      const beforeRevCount = harness.db.store_config_revisions.filter((r) => r.tenant_id === 'TNT-VND-ALPHA').length;

      harness.setFailOnAudit(true);
      const rollbackRes = await app.request('/api/v1/onboarding/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}`, 'x-tenant-id': 'TNT-VND-ALPHA' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-ALPHA',
          draftData: {
            ...alphaDraftPayload,
            storeSettings: { ...alphaDraftPayload.storeSettings, storeName: 'SHOULD_ROLLBACK_NAME' }
          },
          confirmOverwrite: true,
          reason: 'Testing mid-transaction rollback safety',
          expectedConfigVersion: Number(beforeVer)
        })
      });
      harness.setFailOnAudit(false);
      assert.strictEqual(rollbackRes.status, 500);
      assert.strictEqual(harness.db.store_config.find((c) => c.store_key === 'TNT-VND-ALPHA')?.data.storeName, beforeStoreName);
      assert.strictEqual(harness.db.tenants.find((t) => t.id === 'TNT-VND-ALPHA')?.config_version, beforeVer);
      assert.strictEqual(harness.db.store_config_revisions.filter((r) => r.tenant_id === 'TNT-VND-ALPHA').length, beforeRevCount);

      // Provisioning failure (duplicate admin email or weak password) leaves zero orphaned tenants
      const tenantCountBefore = harness.db.tenants.length;
      const badPassRes = await provisionNewVendorInstallation({
        tenantId: 'TNT-VND-ORPHAN',
        storeName: 'Orphan Store',
        merchantAdmin: { email: 'orphan@vendor.lk', initialPassword: 'short' }
      });
      assert.strictEqual(badPassRes.success, false);
      assert.strictEqual(badPassRes.code, 'WEAK_OR_MISSING_PASSWORD');
      assert.strictEqual(harness.db.tenants.length, tenantCountBefore);

      const dupEmailRes = await provisionNewVendorInstallation({
        tenantId: 'TNT-VND-DUPADMIN',
        storeName: 'Dup Admin Store',
        merchantAdmin: { email: 'alpha@vendor.lk', initialPassword: 'ValidPassword!123' }
      });
      assert.strictEqual(dupEmailRes.success, false);
      assert.strictEqual(dupEmailRes.code, 'ADMIN_EMAIL_ALREADY_EXISTS');
      assert.strictEqual(harness.db.tenants.length, tenantCountBefore);

      // DB outage returns 503 across onboarding & central routes
      setUseNeon(false);
      setNeonSql(null as any);
      setDbPool(null as any);

      for (const path of ['/api/v1/onboarding/tenants', '/api/v1/onboarding/status', '/api/v1/central/vendors']) {
        const res = await app.request(path, { headers: { Authorization: `Bearer ${superToken}` } });
        assert.strictEqual(res.status, 503, `Expected 503 during DB outage on ${path}`);
      }

      setNeonSql(harness.neonSql);
      setDbPool(harness.pool);
      setUseNeon(true);
    });

    await test('9. Central lifecycle/plan management & existing storefront customer checkout remain fully operational after SuperAdmin maintenance', async () => {
      // Issue invitation & change commercial plan/lifecycle without resetting onboarding_status
      const invRes = await app.request('/api/v1/central/vendors/TNT-VND-BETA/invitation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
        body: JSON.stringify({ ttlDays: 14 })
      });
      assert.strictEqual(invRes.status, 200);
      const invJson: any = await invRes.json();
      assert.strictEqual(invJson.onboardingStatus, 'PENDING_SETUP');
      assert.ok(invJson.invitation.token.startsWith('INV-'));

      const lcRes = await app.request('/api/v1/central/vendors/TNT-VND-ALPHA/lifecycle', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
        body: JSON.stringify({ planType: 'custom', lifecycleStatus: 'ACTIVE' })
      });
      assert.strictEqual(lcRes.status, 200);
      const lcJson: any = await lcRes.json();
      assert.strictEqual(lcJson.vendor.planType, 'custom');
      assert.strictEqual(lcJson.vendor.onboardingStatus, 'COMPLETED');

      // SuperAdmin updates TNT-DEF-001 via maintenance, preserving onboardingStatus = COMPLETED
      const defMaint = await app.request('/api/v1/onboarding/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}`, 'x-tenant-id': 'TNT-DEF-001' },
        body: JSON.stringify({
          tenantId: 'TNT-DEF-001',
          draftData: {
            businessProfile: {
              businessName: 'Platform Primary Holdings',
              displayName: 'Platform Primary Store',
              contactEmail: 'hello@primary.lk',
              contactPhone: '+94 11 200 1000',
              address: '100 Galle Road',
              city: 'Colombo',
              country: 'Sri Lanka'
            },
            industrySelection: { industryId: 'spices_condiments' },
            storeSettings: {
              storeName: 'Platform Primary Refresh',
              defaultCurrency: 'LKR',
              defaultLanguage: 'en',
              supportEmail: 'support@primary.lk'
            },
            catalogReview: { confirmedReview: true },
            paymentSetup: {
              paymentMethod: 'cod',
              paymentConfig: { acceptCod: true, acceptBankTransfer: false, acceptCard: false }
            }
          },
          confirmOverwrite: true,
          reason: 'Updating storefront brand label while store remains live',
          expectedConfigVersion: 1
        })
      });
      assert.strictEqual(defMaint.status, 200);

      // Existing ecommerce order checkout remains operational after SuperAdmin maintenance overwrite
      const orderRes = await app.request('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify({
          items: [{ productId: 'PRD-DEF-001', quantity: 2 }],
          paymentMethod: 'cod',
          shippingAddress: '25 Reid Avenue, Colombo 07',
          destinationDistrict: 'Colombo'
        })
      });
      assert.strictEqual(orderRes.status, 201, `Expected 201 for live customer order after SuperAdmin maintenance (got ${orderRes.status})`);
      const orderJson: any = await orderRes.json();
      assert.ok(orderJson.order?.id || orderJson.id);
    });

    await test('10. Shareable Vendor Onboarding URL verifies predefined admin username, enforces password update, completes DB setup, revokes invite, and locks onboarding for MerchantAdmin', async () => {
      const provRes = await app.request('/api/v1/central/vendors/provision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superToken}` },
        body: JSON.stringify({
          tenantId: 'TNT-VND-INVITE',
          storeName: 'Kandy Tea Crafts',
          domain: 'kandytea.lk',
          planType: 'pro',
          issueInvitation: true,
          merchantAdmin: {
            email: 'owner@kandytea.lk',
            name: 'Kandy Tea Owner',
            initialPassword: 'TempKandyPass!2026',
            mustChangePassword: true
          }
        })
      });
      assert.strictEqual(provRes.status, 201);
      const provJson: any = await provRes.json();
      const rawInviteToken: string = provJson.vendor.invitation.token;
      const onboardingPath: string = provJson.vendor.invitation.onboardingPath;
      assert.strictEqual(
        onboardingPath,
        `/onboarding?tenantId=TNT-VND-INVITE&invite=${encodeURIComponent(rawInviteToken)}`
      );

      // Tampered or missing invite params rejected cleanly
      const missingRes = await app.request('/api/v1/onboarding/invite/verify?tenantId=TNT-VND-INVITE');
      assert.strictEqual(missingRes.status, 400);

      const badTokenRes = await app.request('/api/v1/onboarding/invite/verify?tenantId=TNT-VND-INVITE&invite=INV-WRONG');
      assert.strictEqual(badTokenRes.status, 403);
      assert.strictEqual(((await badTokenRes.json()) as any).code, 'INVALID_OR_EXPIRED_INVITATION');

      // Valid invite returns predefined Admin username & mustChangePassword
      const verifyRes = await app.request(
        `/api/v1/onboarding/invite/verify?tenantId=TNT-VND-INVITE&invite=${encodeURIComponent(rawInviteToken)}`
      );
      assert.strictEqual(verifyRes.status, 200);
      const verifyJson: any = await verifyRes.json();
      assert.strictEqual(verifyJson.valid, true);
      assert.strictEqual(verifyJson.tenantId, 'TNT-VND-INVITE');
      assert.strictEqual(verifyJson.storeName, 'Kandy Tea Crafts');
      assert.strictEqual(verifyJson.adminUser.email, 'owner@kandytea.lk');
      assert.strictEqual(verifyJson.adminUser.mustChangePassword, true);

      // Activation rejects weak password, mismatched confirm, and reused temp password
      const weakAct = await app.request('/api/v1/onboarding/invite/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-INVITE',
          invite: rawInviteToken,
          newPassword: 'weak',
          confirmPassword: 'weak'
        })
      });
      assert.strictEqual(weakAct.status, 400);
      assert.strictEqual(((await weakAct.json()) as any).code, 'WEAK_PASSWORD');

      const mismatchAct = await app.request('/api/v1/onboarding/invite/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-INVITE',
          invite: rawInviteToken,
          newPassword: 'KandyStrong!2026',
          confirmPassword: 'OtherStrong!2026'
        })
      });
      assert.strictEqual(mismatchAct.status, 400);
      assert.strictEqual(((await mismatchAct.json()) as any).code, 'PASSWORD_MISMATCH');

      const reuseAct = await app.request('/api/v1/onboarding/invite/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-INVITE',
          invite: rawInviteToken,
          newPassword: 'TempKandyPass!2026',
          confirmPassword: 'TempKandyPass!2026'
        })
      });
      assert.strictEqual(reuseAct.status, 400);
      assert.strictEqual(((await reuseAct.json()) as any).code, 'PASSWORD_REUSED');

      // Valid activation updates predefined Admin password & returns scoped JWT
      const okAct = await app.request('/api/v1/onboarding/invite/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-INVITE',
          invite: rawInviteToken,
          currentPassword: 'TempKandyPass!2026',
          newPassword: 'KandyOwnerPass!900',
          confirmPassword: 'KandyOwnerPass!900'
        })
      });
      assert.strictEqual(okAct.status, 200);
      const actJson: any = await okAct.json();
      assert.strictEqual(actJson.success, true);
      assert.strictEqual(actJson.passwordUpdated, true);
      assert.strictEqual(actJson.user.email, 'owner@kandytea.lk');
      assert.strictEqual(actJson.user.tenantId, 'TNT-VND-INVITE');
      assert.ok(actJson.token);
      assert.ok(okAct.headers.get('set-cookie')?.includes('auth_token='));

      const dbInviteUser = harness.db.users.find((u) => u.email === 'owner@kandytea.lk');
      assert.strictEqual(dbInviteUser?.must_change_password, false);

      const pwdAudit = harness.db.audit_logs.find(
        (l) => l.action === 'VENDOR_ONBOARDING_PASSWORD_UPDATED' && l.tenant_id === 'TNT-VND-INVITE'
      );
      assert.ok(pwdAudit, 'Password update audit log must be recorded');

      // Re-opening invite before setup finishes must require currentPassword verification
      const reopenNoPwd = await app.request('/api/v1/onboarding/invite/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-INVITE',
          invite: rawInviteToken
        })
      });
      assert.strictEqual(reopenNoPwd.status, 401);
      assert.strictEqual(((await reopenNoPwd.json()) as any).code, 'PASSWORD_VERIFICATION_REQUIRED');

      const reopenOk = await app.request('/api/v1/onboarding/invite/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-INVITE',
          invite: rawInviteToken,
          currentPassword: 'KandyOwnerPass!900'
        })
      });
      assert.strictEqual(reopenOk.status, 200);
      const inviteSessionToken = ((await reopenOk.json()) as any).token;

      // Complete 5-step onboarding via invite session
      const draftRes = await app.request('/api/v1/onboarding/draft?tenantId=TNT-VND-INVITE', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${inviteSessionToken}`,
          'x-tenant-id': 'TNT-VND-INVITE'
        },
        body: JSON.stringify({
          tenantId: 'TNT-VND-INVITE',
          currentStep: 'payment_setup',
          draftData: {
            businessProfile: {
              businessName: 'Kandy Tea Crafts Pvt Ltd',
              displayName: 'Kandy Tea Crafts',
              contactEmail: 'hello@kandytea.lk',
              contactPhone: '+94 81 222 3344',
              address: '42 Peradeniya Road',
              city: 'Kandy',
              country: 'Sri Lanka'
            },
            industrySelection: { industryId: 'spices_condiments' },
            storeSettings: {
              storeName: 'Kandy Tea Crafts Live',
              defaultCurrency: 'LKR',
              defaultLanguage: 'en',
              supportEmail: 'support@kandytea.lk'
            },
            catalogReview: { confirmedReview: true },
            paymentSetup: { paymentMethod: 'cod' }
          }
        })
      });
      assert.strictEqual(draftRes.status, 200);

      const setupRes = await app.request('/api/v1/onboarding/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${inviteSessionToken}`,
          'x-tenant-id': 'TNT-VND-INVITE'
        },
        body: JSON.stringify({
          tenantId: 'TNT-VND-INVITE',
          idempotencyKey: 'kandy-invite-setup-01'
        })
      });
      assert.strictEqual(setupRes.status, 200);

      // Verify DB state updated & invite token permanently cleared
      const dbInviteTenant = harness.db.tenants.find((t) => t.id === 'TNT-VND-INVITE');
      assert.strictEqual(dbInviteTenant?.onboarding_status, 'COMPLETED');
      assert.strictEqual(dbInviteTenant?.lifecycle_status, 'ACTIVE');
      assert.strictEqual(dbInviteTenant?.onboarding_invitation_token, null);
      assert.strictEqual(dbInviteTenant?.onboarding_invitation_expires_at, null);

      // Invite link & onboarding endpoints now permanently locked for MerchantAdmin
      const lockedVerify = await app.request(
        `/api/v1/onboarding/invite/verify?tenantId=TNT-VND-INVITE&invite=${encodeURIComponent(rawInviteToken)}`
      );
      assert.strictEqual(lockedVerify.status, 403);
      assert.strictEqual(((await lockedVerify.json()) as any).code, 'ONBOARDING_ALREADY_COMPLETED');

      const lockedActivate = await app.request('/api/v1/onboarding/invite/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: 'TNT-VND-INVITE',
          invite: rawInviteToken,
          currentPassword: 'KandyOwnerPass!900'
        })
      });
      assert.strictEqual(lockedActivate.status, 403);
      assert.strictEqual(((await lockedActivate.json()) as any).code, 'ONBOARDING_ALREADY_COMPLETED');

      const lockedDraft = await app.request('/api/v1/onboarding/draft', {
        headers: { Authorization: `Bearer ${inviteSessionToken}` }
      });
      assert.strictEqual(lockedDraft.status, 403);
      assert.strictEqual(((await lockedDraft.json()) as any).code, 'ONBOARDING_ALREADY_COMPLETED');

      // Administrator can log in normally with updated password and load saved tenant store_config
      const adminLoginRes = await app.request('/api/v1/csrlmp/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'owner@kandytea.lk', password: 'KandyOwnerPass!900' })
      });
      assert.strictEqual(adminLoginRes.status, 200);
      const adminLoginJson: any = await adminLoginRes.json();
      assert.strictEqual(adminLoginJson.user.mustChangePassword, false);

      const dbGetRes = await app.request('/api/db', {
        headers: { Authorization: `Bearer ${adminLoginJson.token}` }
      });
      assert.strictEqual(dbGetRes.status, 200);
      const dbGetJson: any = await dbGetRes.json();
      assert.strictEqual(dbGetJson.config.storeName, 'Kandy Tea Crafts Live');
      assert.strictEqual(dbGetJson.config.onboardingStatus, 'COMPLETED');
    });

    await test('Trilingual Onboarding & Maintenance i18n (EN / SI / TA): complete dictionary, script integrity & interpolation', () => {
      assert.deepStrictEqual(
        ONBOARDING_LANGUAGES.map((l) => l.code),
        ['en', 'si', 'ta']
      );
      assert.strictEqual(normalizeOnboardingLanguage('si'), 'si');
      assert.strictEqual(normalizeOnboardingLanguage('ta'), 'ta');
      assert.strictEqual(normalizeOnboardingLanguage('fr'), 'en');

      const keys = Object.keys(onboardingTranslations);
      assert.ok(keys.length >= 90, `Expected comprehensive dictionary, got ${keys.length} keys`);

      const sinhalaRegex = /[\u0D80-\u0DFF]/;
      const tamilRegex = /[\u0B80-\u0BFF]/;

      for (const key of keys) {
        const entry = onboardingTranslations[key];
        assert.ok(entry.en && entry.en.trim().length > 0, `Missing EN text for key: ${key}`);
        assert.ok(entry.si && entry.si.trim().length > 0, `Missing SI text for key: ${key}`);
        assert.ok(entry.ta && entry.ta.trim().length > 0, `Missing TA text for key: ${key}`);
        assert.ok(sinhalaRegex.test(entry.si), `Expected Sinhala Unicode script in SI translation for key: ${key}`);
        assert.ok(tamilRegex.test(entry.ta), `Expected Tamil Unicode script in TA translation for key: ${key}`);
      }

      const tEn = getOnboardingT('en');
      const tSi = getOnboardingT('si');
      const tTa = getOnboardingT('ta');

      assert.strictEqual(tEn('merchant_store_onboarding_title'), 'Merchant Store Onboarding');
      assert.ok(sinhalaRegex.test(tSi('merchant_store_onboarding_title')));
      assert.ok(tamilRegex.test(tTa('merchant_store_onboarding_title')));

      assert.strictEqual(tEn('wizard_title_maintenance'), 'Vendor Onboarding & Configuration Maintenance');
      assert.ok(sinhalaRegex.test(tSi('wizard_title_maintenance')));
      assert.ok(tamilRegex.test(tTa('wizard_title_maintenance')));

      assert.strictEqual(tEn('predefined_admin_username_label'), 'Predefined Administrator Username');
      assert.ok(sinhalaRegex.test(tSi('predefined_admin_username_label')));
      assert.ok(tamilRegex.test(tTa('predefined_admin_username_label')));

      // Verify placeholder interpolation across all 3 languages
      for (const tFn of [tEn, tSi, tTa]) {
        const msg = tFn('confirm_overwrite_text', { tenantName: 'Ceylon Crafts', tenantId: 'TNT-002' });
        assert.ok(msg.includes('Ceylon Crafts') && msg.includes('TNT-002'));
        assert.ok(!msg.includes('{tenantName}') && !msg.includes('{tenantId}'));

        const rev = tFn('revisions_btn', { count: 4 });
        assert.ok(rev.includes('4') && !rev.includes('{count}'));
      }

      // Verify enum & localized industry record helpers
      assert.ok(sinhalaRegex.test(translateOnboardingValue('status', 'COMPLETED', 'si')));
      assert.ok(tamilRegex.test(translateOnboardingValue('status', 'COMPLETED', 'ta')));
      assert.ok(sinhalaRegex.test(translateOnboardingValue('plan', 'pro', 'si')));
      assert.ok(tamilRegex.test(translateOnboardingValue('workflow', 'retail', 'ta')));

      const multiLangField = { en: 'Spices', si: 'කුළුබඩු', ta: 'மசாலா' };
      assert.strictEqual(localizeOnboardingRecordField(multiLangField, 'en'), 'Spices');
      assert.strictEqual(localizeOnboardingRecordField(multiLangField, 'si'), 'කුළුබඩු');
      assert.strictEqual(localizeOnboardingRecordField(multiLangField, 'ta'), 'மசாலா');
    });
  } finally {
    setNeonSql(prevSql);
    setDbPool(prevPool);
    setUseNeon(prevUseNeon);
    setCachedDb(prevCached);
    setMemoryCachedDb(prevCached);
    invalidateTenantOnboardingCache();
  }
}

if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith('vendorOnboardingAndSuperAdminMaintenanceSuite.ts')
) {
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
    await runVendorOnboardingAndSuperAdminMaintenanceSuite(test);
    console.log(`\nSummary: ${passed} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  })();
}
