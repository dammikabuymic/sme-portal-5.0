import { StoreDatabase } from '../../../types';
import { INITIAL_DATABASE } from '../../../data';
import { INDUSTRY_PROFILES } from '../../../data/industryProfiles';
import {
  ID_PREFIX,
  extractDomainCode,
  generateDeterministicSystemId,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';
import {
  ALL_SQL_SEEDED_TABLES,
  CANONICAL_INDUSTRY_UID_MAP,
  SEED_FEATURE_FLAGS,
  SEED_INDUSTRY_ATTRIBUTES,
  SEED_SYSTEM_CONFIGURATION,
  SEED_TENANTS,
  SEED_TENANT_PROVIDER_CONFIGS
} from '../../database/seedManifest';

export async function tableHasRows(neonSql: any, tableName: string): Promise<boolean> {
  try {
    let rows: any[] = [];
    switch (tableName) {
      case 'tenants': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM tenants`; break;
      case 'system_configuration': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM system_configuration`; break;
      case 'feature_flags': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM feature_flags`; break;
      case 'tenant_provider_configs': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM tenant_provider_configs`; break;
      case 'staff': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM staff`; break;
      case 'districts': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM districts`; break;
      case 'couriers': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM couriers`; break;
      case 'pickup_locations': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM pickup_locations`; break;
      case 'categories': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM categories`; break;
      case 'industries': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM industries`; break;
      case 'industry_product_attributes': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM industry_product_attributes`; break;
      case 'products': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM products`; break;
      case 'customers': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM customers`; break;
      case 'orders': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM orders`; break;
      case 'payments': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM payments`; break;
      case 'shipments': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM shipments`; break;
      case 'coupons': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM coupons`; break;
      case 'referral_promoters': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM referral_promoters`; break;
      case 'promotion_events': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM promotion_events`; break;
      case 'referral_tracking': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM referral_tracking`; break;
      case 'site_templates': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM site_templates`; break;
      case 'media_assets': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM media_assets`; break;
      case 'glossary': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM glossary`; break;
      case 'translation_glossary': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM translation_glossary`; break;
      case 'static_translations': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM static_translations`; break;
      case 'translation_memory': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM translation_memory`; break;
      case 'audit_logs': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM audit_logs`; break;
      case 'payment_audit_logs': rows = await neonSql`SELECT COUNT(*)::int AS cnt FROM payment_audit_logs`; break;
      default: rows = []; break;
    }

    return Number(rows?.[0]?.cnt ?? rows?.[0]?.count ?? 0) > 0;
  } catch {
    return false;
  }
}

export function createZeroInsertedCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const tbl of ALL_SQL_SEEDED_TABLES) {
    counts[tbl] = 0;
  }
  return counts;
}

export async function seedTenantsTable(neonSql: any, freshSeed: StoreDatabase): Promise<number> {
  let count = 0;
  const tenantsToSeed = Array.isArray(freshSeed.tenants) && freshSeed.tenants.length > 0
    ? freshSeed.tenants
    : SEED_TENANTS;
  for (const t of tenantsToSeed) {
    try {
      await neonSql`
        INSERT INTO tenants (id, system_uid, name, plan_type, status, trial_ends_at, max_couriers, max_products, allowed_couriers, allowed_payment_methods, features)
        VALUES (
          ${t.id},
          ${t.systemUid || t.id},
          ${t.name},
          ${t.planType || 'pro'},
          ${t.status || 'active'},
          ${t.trialEndsAt || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()},
          ${t.maxCouriers ?? 5},
          ${t.maxProducts ?? 2000},
          ${JSON.stringify(t.allowedCouriers || ['koombiyo', 'domex', 'pronto'])},
          ${JSON.stringify(t.allowedPaymentMethods || ['payhere', 'koko', 'cod', 'bank_transfer'])},
          ${JSON.stringify(t.features || {})}
        )
        ON CONFLICT (id) DO NOTHING
      `;
      count++;
    } catch {}
  }
  return count;
}

export async function seedCoreLookupTables(
  neonSql: any,
  freshSeed: StoreDatabase,
  onlyIfEmpty: boolean
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'system_configuration'))) {
    counts.system_configuration = 0;
    for (const cfg of SEED_SYSTEM_CONFIGURATION) {
      try {
        await neonSql`
          INSERT INTO system_configuration (id, config_key, config_value, last_updated)
          VALUES (${cfg.id}, ${cfg.config_key}, ${cfg.config_value}, CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO NOTHING
        `;
        counts.system_configuration++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'feature_flags'))) {
    counts.feature_flags = 0;
    const flags = Array.isArray(freshSeed.featureFlags) && freshSeed.featureFlags.length > 0
      ? freshSeed.featureFlags
      : SEED_FEATURE_FLAGS;
    for (const f of flags) {
      try {
        await neonSql`
          INSERT INTO feature_flags (id, system_uid, feature_key, name, description, enabled, category, module_key, is_system_core, rollout_percentage, tenant_id, updated_by)
          VALUES (
            ${f.id},
            ${f.systemUid || f.id},
            ${f.featureKey},
            ${f.name},
            ${f.description || null},
            ${f.enabled !== false},
            ${f.category || 'general'},
            ${f.moduleKey || null},
            ${Boolean(f.isSystemCore)},
            ${Number(f.rolloutPercentage ?? 100)},
            ${resolveCanonicalTenantId(f.tenantId)},
            ${f.updatedBy || 'System Seed'}
          )
          ON CONFLICT (feature_key) DO NOTHING
        `;
        counts.feature_flags++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'tenant_provider_configs'))) {
    counts.tenant_provider_configs = 0;
    const providerConfigs = Array.isArray(freshSeed.tenantProviderConfigs) && freshSeed.tenantProviderConfigs.length > 0
      ? freshSeed.tenantProviderConfigs
      : SEED_TENANT_PROVIDER_CONFIGS;
    for (const pc of providerConfigs) {
      try {
        await neonSql`
          INSERT INTO tenant_provider_configs (id, system_uid, tenant_id, provider_id, category, environment, merchant_id, secret_reference, enabled)
          VALUES (
            ${pc.id},
            ${pc.systemUid || pc.id},
            ${resolveCanonicalTenantId(pc.tenantId)},
            ${pc.providerId},
            ${pc.category || 'payment'},
            ${pc.environment || 'sandbox'},
            ${pc.merchantId || null},
            ${pc.secretReference || null},
            ${pc.enabled !== false}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        counts.tenant_provider_configs++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'staff'))) {
    counts.staff = 0;
    const staffList = Array.isArray(freshSeed.staff) && freshSeed.staff.length > 0
      ? freshSeed.staff
      : (INITIAL_DATABASE.staff || []);
    for (const st of staffList) {
      try {
        await neonSql`
          INSERT INTO staff (id, tenant_id, name, email, role, phone, active, is_active)
          VALUES (
            ${st.id},
            ${resolveCanonicalTenantId((st as any).tenantId)},
            ${st.name},
            ${st.email},
            ${st.role},
            ${(st as any).phone || null},
            ${st.active !== false},
            ${(st as any).isActive ?? st.active !== false}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        counts.staff++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'districts'))) {
    counts.districts = 0;
    const districtList = Array.isArray(freshSeed.districts) && freshSeed.districts.length > 0
      ? freshSeed.districts
      : (INITIAL_DATABASE.districts || []);
    for (const dist of districtList) {
      const d: any = dist;
      const fee = Number(d.deliveryFee ?? d.deliveryCharge ?? 350);
      const days = d.deliveryTime || d.estimatedDays || '2-3 Days';
      try {
        await neonSql`
          INSERT INTO districts (id, name, province, delivery_available, delivery_fee, delivery_charge, delivery_time, estimated_days, is_active, tenant_id)
          VALUES (
            ${d.id},
            ${JSON.stringify(d.name)},
            ${d.province || 'Western'},
            ${d.deliveryAvailable !== false},
            ${fee},
            ${fee},
            ${days},
            ${days},
            ${d.isActive !== false},
            ${resolveCanonicalTenantId(d.tenantId)}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        counts.districts++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'couriers'))) {
    counts.couriers = 0;
    const courierList = Array.isArray(freshSeed.couriers) && freshSeed.couriers.length > 0
      ? freshSeed.couriers
      : (INITIAL_DATABASE.couriers || []);
    for (const cr of courierList) {
      const c: any = cr;
      const baseRate = Number(c.baseRate ?? 350);
      const ratesObj = c.rates || {
        baseRate,
        firstKgRate: Number(c.firstKgRate ?? baseRate),
        additionalKgRate: Number(c.additionalKgRate ?? 150)
      };
      try {
        await neonSql`
          INSERT INTO couriers (id, name, tracking_url, tracking_url_template, base_rate, is_active, rates, tenant_id)
          VALUES (
            ${c.id},
            ${c.name},
            ${c.trackingUrl || null},
            ${c.trackingUrlTemplate || c.trackingUrl || null},
            ${baseRate},
            ${c.isActive !== false},
            ${JSON.stringify(ratesObj)},
            ${resolveCanonicalTenantId(c.tenantId)}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        counts.couriers++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'pickup_locations'))) {
    counts.pickup_locations = 0;
    const pickupList = Array.isArray(freshSeed.pickupLocations) && freshSeed.pickupLocations.length > 0
      ? freshSeed.pickupLocations
      : (INITIAL_DATABASE.pickupLocations || []);
    for (const pl of pickupList) {
      const p: any = pl;
      try {
        await neonSql`
          INSERT INTO pickup_locations (id, tenant_id, name, address, city, phone, hours, is_active)
          VALUES (
            ${p.id},
            ${resolveCanonicalTenantId(p.tenantId)},
            ${p.name},
            ${p.address},
            ${p.city || 'Colombo'},
            ${p.phone || null},
            ${p.hours || null},
            ${p.isActive !== false}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        counts.pickup_locations++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'industries'))) {
    counts.industries = 0;
    for (const profile of Object.values(INDUSTRY_PROFILES)) {
      const indUid = CANONICAL_INDUSTRY_UID_MAP[profile.id] ||
        generateDeterministicSystemId(ID_PREFIX.INDUSTRY, profile.id, extractDomainCode(profile.id, 'IND', 4));
      try {
        await neonSql`
          INSERT INTO industries (id, system_uid, industry_id, name, description, icon_name, default_unit, is_active, hero_badge, hero_slogan, hero_subtext, sample_categories, sample_products)
          VALUES (
            ${indUid},
            ${indUid},
            ${profile.id},
            ${JSON.stringify(profile.name)},
            ${JSON.stringify(profile.description)},
            ${profile.iconName},
            ${profile.defaultUnit},
            ${profile.id === 'spices_condiments'},
            ${JSON.stringify(profile.heroBadge || {})},
            ${JSON.stringify(profile.heroSlogan || {})},
            ${JSON.stringify(profile.heroSubtext || {})},
            ${JSON.stringify(profile.sampleCategories || [])},
            ${JSON.stringify(profile.sampleProducts || [])}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        counts.industries++;
      } catch {}
    }
  }

  if (!onlyIfEmpty || !(await tableHasRows(neonSql, 'industry_product_attributes'))) {
    counts.industry_product_attributes = 0;
    const seedAttrs = (Array.isArray(freshSeed.industryAttributes) && freshSeed.industryAttributes.length > 0)
      ? freshSeed.industryAttributes
      : SEED_INDUSTRY_ATTRIBUTES;
    for (const attr of seedAttrs) {
      const a: any = attr;
      try {
        await neonSql`
          INSERT INTO industry_product_attributes (id, attribute_id, system_uid, industry_uid, industry_id, attribute_key, attribute_label, attribute_type, options, placeholder, unit)
          VALUES (
            ${a.id},
            ${a.attributeId || a.id},
            ${a.systemUid || a.id},
            ${a.industryUid || CANONICAL_INDUSTRY_UID_MAP[a.industryId] || null},
            ${a.industryId},
            ${a.attributeKey},
            ${JSON.stringify(a.attributeLabel || { en: a.attributeKey })},
            ${a.attributeType || 'text'},
            ${JSON.stringify(a.options || [])},
            ${a.placeholder || null},
            ${a.unit || null}
          )
          ON CONFLICT (id) DO NOTHING
        `;
        counts.industry_product_attributes++;
      } catch {}
    }
  }

  return counts;
}
