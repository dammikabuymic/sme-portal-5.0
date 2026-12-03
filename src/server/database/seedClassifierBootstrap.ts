import { REQUIRED_SCHEMA_VERSION } from './migrations';
import { INITIAL_DATABASE } from '../../data';
import { INDUSTRY_PROFILES } from '../../data/industryProfiles';
import { IAMService } from '../services/iamService';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  CANONICAL_SYSTEM_TENANT_ID,
  extractDomainCode,
  generateDeterministicSystemId,
  generateStoreConfigId,
  ID_PREFIX,
  resolveCanonicalTenantId
} from '../../utils/idGenerator';
import {
  CANONICAL_INDUSTRY_UID_MAP,
  SEED_FEATURE_FLAGS,
  SEED_INDUSTRY_ATTRIBUTES,
  SEED_MEDIA_ASSETS,
  SEED_SITE_TEMPLATES,
  SEED_STATIC_TRANSLATIONS,
  SEED_SYSTEM_CONFIGURATION,
  SEED_TENANT_PROVIDER_CONFIGS,
  SEED_TRANSLATION_GLOSSARY,
  SEED_TRANSLATION_MEMORY,
  ensureFullSeedSchema
} from './seedManifest';

/**
 * 1. SYSTEM BOOTSTRAP SEEDING
 * Essential system configurations, initial Super Admin, and immutable reference tables.
 * Must be executed for both new test environments and clean production environments.
 */
export async function seedSystemBootstrap(sql: any): Promise<{ applied: boolean }> {
  console.log('[Seed Architecture] Applying SYSTEM BOOTSTRAP definitions...');
  await ensureFullSeedSchema(sql);

  // A. System Configuration Defaults (runtime meta + 02_foundation_seed.sql)
  await sql`
    INSERT INTO system_configuration (id, config_key, config_value, last_updated)
    VALUES
      (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'INSTALLATION_ID')}, 'INSTALLATION_ID', ${process.env.INSTALLATION_ID || 'inst-default-01'}, CURRENT_TIMESTAMP),
      (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'DATABASE_SCHEMA_VERSION')}, 'DATABASE_SCHEMA_VERSION', ${REQUIRED_SCHEMA_VERSION}, CURRENT_TIMESTAMP),
      (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'PASSWORD_EXPIRY_DAYS')}, 'PASSWORD_EXPIRY_DAYS', '90', CURRENT_TIMESTAMP),
      (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'DEFAULT_CURRENCY')}, 'DEFAULT_CURRENCY', 'LKR', CURRENT_TIMESTAMP),
      (${generateDeterministicSystemId(ID_PREFIX.CONFIG, 'DEFAULT_LANGUAGE')}, 'DEFAULT_LANGUAGE', 'en', CURRENT_TIMESTAMP)
    ON CONFLICT (config_key) DO NOTHING;
  `;
  for (const cfg of SEED_SYSTEM_CONFIGURATION) {
    await sql`
      INSERT INTO system_configuration (id, config_key, config_value, last_updated)
      VALUES (${cfg.id}, ${cfg.config_key}, ${cfg.config_value}, CURRENT_TIMESTAMP)
      ON CONFLICT (config_key) DO NOTHING;
    `;
  }

  // B. Canonical System & Default Tenant definitions (parent FKs for users & catalog)
  const trialEnds = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  await sql`
    INSERT INTO tenants (system_uid, id, name, plan_type, trial_ends_at, max_couriers, max_products, allowed_couriers, allowed_payment_methods, features)
    VALUES
      (
        ${CANONICAL_SYSTEM_TENANT_ID},
        ${CANONICAL_SYSTEM_TENANT_ID},
        'Ceylon Organics Platform Host',
        'enterprise',
        '2099-12-31T23:59:59Z',
        10,
        10000,
        '["koombiyo", "domex", "pronto", "slpost"]'::jsonb,
        '["payhere", "webxpay", "koko", "cod", "bank_transfer"]'::jsonb,
        '{"onlineIpga": true, "whatsappCheckout": true, "codSmsOtp": true, "serviceBooking": true, "bnplWidgets": true, "b2bQuotes": true, "codRemittance": true, "customSmsGateway": true}'::jsonb
      ),
      (
        ${CANONICAL_DEFAULT_TENANT_ID},
        ${CANONICAL_DEFAULT_TENANT_ID},
        'Default Store',
        'free_trial',
        ${trialEnds},
        1,
        50,
        '["koombiyo"]'::jsonb,
        '["cod", "bank_transfer"]'::jsonb,
        '{"onlineIpga": false, "whatsappCheckout": false, "codSmsOtp": false, "serviceBooking": false, "bnplWidgets": false, "b2bQuotes": false, "codRemittance": false, "customSmsGateway": false}'::jsonb
      )
    ON CONFLICT (id) DO NOTHING;
  `;

  // B2. Default Feature Flags, Provider Configs & Reference Staff (01_lookup & 03_merchant)
  for (const flag of SEED_FEATURE_FLAGS) {
    try {
      await sql`
        INSERT INTO feature_flags (id, system_uid, feature_key, name, description, enabled, category, module_key, is_system_core, rollout_percentage, tenant_id, updated_by)
        VALUES (
          ${flag.id}, ${flag.systemUid}, ${flag.featureKey}, ${flag.name}, ${flag.description},
          ${flag.enabled}, ${flag.category}, ${flag.moduleKey}, ${flag.isSystemCore},
          ${flag.rolloutPercentage}, ${flag.tenantId}, ${flag.updatedBy}
        )
        ON CONFLICT (feature_key) DO NOTHING;
      `;
    } catch {}
  }

  for (const pc of SEED_TENANT_PROVIDER_CONFIGS) {
    try {
      await sql`
        INSERT INTO tenant_provider_configs (id, system_uid, tenant_id, provider_id, category, environment, merchant_id, secret_reference, enabled)
        VALUES (${pc.id}, ${pc.systemUid}, ${pc.tenantId}, ${pc.providerId}, ${pc.category}, ${pc.environment}, ${pc.merchantId}, ${pc.secretReference}, ${pc.enabled})
        ON CONFLICT (id) DO NOTHING;
      `;
    } catch {}
  }

  for (const st of INITIAL_DATABASE.staff || []) {
    try {
      await sql`
        INSERT INTO staff (id, name, email, role, phone, active, is_active, tenant_id)
        VALUES (
          ${st.id}, ${st.name}, ${st.email}, ${st.role}, ${(st as any).phone || null},
          ${st.active !== false}, ${st.active !== false}, ${resolveCanonicalTenantId((st as any).tenantId)}
        )
        ON CONFLICT (id) DO NOTHING;
      `;
    } catch {}
  }

  // C. Super Admin, Merchant Admin, Staff & Test Customer IAM Users
  const isProd = process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production';
  const isTest = process.env.NODE_ENV === 'test';

  const superadminEmail = (process.env.SUPERADMIN_EMAIL || process.env.SUPER_ADMIN_EMAIL || 'superadmin@ceylonorganics.com').trim().toLowerCase();
  const superadminPassword =
    process.env.SUPERADMIN_PASSWORD ||
    process.env.SUPER_ADMIN_PASSWORD ||
    process.env.SUPERADMIN_INITIAL_PASSWORD ||
    (!isProd ? (isTest ? 'test-superadmin-pass-2026' : 'SuperAdmin@2026!') : '');
  if (superadminEmail && superadminPassword) {
    const superadminHash = await IAMService.hashPassword(superadminPassword);
    await sql`
      INSERT INTO users (id, tenant_id, email, name, role, password_hash, must_change_password, is_active)
      VALUES ('USR-SYS-0001', ${CANONICAL_SYSTEM_TENANT_ID}, ${superadminEmail}, 'Platform Super Admin', 'SuperAdmin', ${superadminHash}, true, true)
      ON CONFLICT (id) DO NOTHING;
    `;
  }

  const adminEmail = (process.env.MERCHANT_ADMIN_EMAIL || process.env.ADMIN_EMAIL || 'admin@ceylonorganics.com').trim().toLowerCase();
  const adminPassword =
    process.env.MERCHANT_ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD ||
    process.env.MERCHANT_ADMIN_INITIAL_PASSWORD ||
    (!isProd ? (isTest ? 'test-admin-pass-2026' : 'Admin@2026!') : '');
  if (adminEmail && adminPassword) {
    const adminHash = await IAMService.hashPassword(adminPassword);
    await sql`
      INSERT INTO users (id, tenant_id, email, name, role, password_hash, must_change_password, is_active)
      VALUES ('USR-ADM-0002', ${CANONICAL_DEFAULT_TENANT_ID}, ${adminEmail}, 'Store Administrator', 'MerchantAdmin', ${adminHash}, true, true)
      ON CONFLICT (id) DO NOTHING;
    `;
  }

  if (!isProd) {
    const staffEmail = (process.env.STAFF_EMAIL || process.env.MERCHANT_STAFF_EMAIL || 'staff@ceylonorganics.com').trim().toLowerCase();
    const staffPassword =
      process.env.STAFF_PASSWORD ||
      process.env.MERCHANT_STAFF_PASSWORD ||
      process.env.STAFF_INITIAL_PASSWORD ||
      (isTest ? 'test-staff-pass-2026' : 'Staff@2026!');
    const staffHash = await IAMService.hashPassword(staffPassword);
    await sql`
      INSERT INTO users (id, tenant_id, email, name, role, password_hash, must_change_password, is_active)
      VALUES ('USR-STF-0003', ${CANONICAL_DEFAULT_TENANT_ID}, ${staffEmail}, 'Store Manager', 'Staff', ${staffHash}, true, true)
      ON CONFLICT (id) DO NOTHING;
    `;
  }

  const envCustomerEmail = (
    process.env.CUSTOMER_EMAIL ||
    process.env.TEST_CUSTOMER_EMAIL ||
    process.env.FIRST_CUSTOMER_EMAIL ||
    (!isProd ? 'anura@example.com' : '')
  ).trim().toLowerCase();
  const envCustomerPassword =
    process.env.CUSTOMER_PASSWORD ||
    process.env.TEST_CUSTOMER_PASSWORD ||
    process.env.FIRST_CUSTOMER_PASSWORD ||
    process.env.CUSTOMER_INITIAL_PASSWORD ||
    (!isProd ? (isTest ? 'test-customer-pass-2026' : 'Customer@2026!') : '');
  if (envCustomerEmail && envCustomerPassword) {
    const customerHash = await IAMService.hashPassword(envCustomerPassword);
    await sql`
      INSERT INTO users (id, tenant_id, email, name, role, password_hash, must_change_password, is_active)
      VALUES ('USR-CST-0004', ${CANONICAL_DEFAULT_TENANT_ID}, ${envCustomerEmail}, 'Anura Wijesinghe', 'Customer', ${customerHash}, true, true)
      ON CONFLICT (id) DO NOTHING;
    `;

    await sql`
      INSERT INTO customers (id, tenant_id, name, first_name, surname, email, phone, address, wishlist, created_at)
      VALUES ('CST-CMB-0004', ${CANONICAL_DEFAULT_TENANT_ID}, 'Anura Wijesinghe', 'Anura', 'Wijesinghe', ${envCustomerEmail}, '0771234567', 'Colombo, Sri Lanka', '[]'::jsonb, CURRENT_TIMESTAMP)
      ON CONFLICT (id) DO NOTHING;
    `;
  }

  await IAMService.syncEnvCredentialOverrides(sql, undefined, { forceCheckDb: true });

  // D. Reference Lookup Data: All 10 Site Templates (08_content_seed.sql)
  for (const tmpl of SEED_SITE_TEMPLATES) {
    await sql`
      INSERT INTO site_templates (id, template_id, template_number, template_name, template_ref, description, is_active, settings, content_config, updated_at)
      VALUES (
        ${tmpl.id},
        ${tmpl.template_id},
        ${tmpl.template_number},
        ${tmpl.template_name},
        ${tmpl.template_ref},
        ${tmpl.description},
        ${tmpl.is_active},
        ${JSON.stringify(tmpl.settings)},
        ${JSON.stringify(tmpl.content_config)},
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (template_id) DO NOTHING;
    `;
  }

  // E. Reference Lookup Data: Industries & Attributes (04_catalog_seed.sql)
  for (const profile of Object.values(INDUSTRY_PROFILES)) {
    const indUid = CANONICAL_INDUSTRY_UID_MAP[profile.id] ||
      generateDeterministicSystemId(ID_PREFIX.INDUSTRY, profile.id, extractDomainCode(profile.id, 'IND', 4));
    await sql`
      INSERT INTO industries (id, system_uid, industry_id, name, description, icon_name, default_unit, is_active, hero_badge, hero_slogan, hero_subtext, sample_categories, sample_products, updated_at)
      VALUES (
        ${indUid},
        ${indUid},
        ${profile.id},
        ${JSON.stringify(profile.name)},
        ${JSON.stringify(profile.description)},
        ${profile.iconName},
        ${profile.defaultUnit},
        ${profile.id === 'spices_condiments'},
        ${JSON.stringify(profile.heroBadge)},
        ${JSON.stringify(profile.heroSlogan)},
        ${JSON.stringify(profile.heroSubtext)},
        ${JSON.stringify(profile.sampleCategories)},
        ${JSON.stringify(profile.sampleProducts)},
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (industry_id) DO NOTHING;
    `;
  }

  for (const attr of SEED_INDUSTRY_ATTRIBUTES) {
    try {
      await sql`
        INSERT INTO industry_product_attributes (id, attribute_id, system_uid, industry_uid, industry_id, attribute_key, attribute_label, attribute_type, options, placeholder, unit)
        VALUES (
          ${attr.id}, ${attr.attributeId}, ${attr.systemUid}, ${attr.industryUid}, ${attr.industryId},
          ${attr.attributeKey}, ${JSON.stringify(attr.attributeLabel)}, ${attr.attributeType},
          ${JSON.stringify(attr.options)}, ${attr.placeholder || null}, ${attr.unit || null}
        )
        ON CONFLICT (attribute_id) DO NOTHING;
      `;
    } catch {}
  }

  // F. Sri Lanka Delivery Districts, Couriers & Pickup Locations (01_lookup_seed.sql)
  const districtList = INITIAL_DATABASE.districts || (INITIAL_DATABASE as any).deliveryDistricts;
  if (Array.isArray(districtList)) {
    for (const d of districtList) {
      const item = d as any;
      const fee = Number(item.deliveryFee ?? item.deliveryCharge ?? 350);
      const time = item.deliveryTime || item.estimatedDays || '2-3 Days';
      await sql`
        INSERT INTO districts (id, name, province, delivery_available, delivery_fee, delivery_charge, delivery_time, estimated_days, is_active, tenant_id)
        VALUES (
          ${item.id},
          ${JSON.stringify(item.name)},
          ${item.province || 'Western'},
          ${item.deliveryAvailable ?? true},
          ${fee},
          ${fee},
          ${time},
          ${time},
          ${item.isActive ?? true},
          ${resolveCanonicalTenantId(item.tenantId)}
        )
        ON CONFLICT (id) DO NOTHING;
      `;
    }
  }

  for (const cr of INITIAL_DATABASE.couriers || []) {
    const c: any = cr;
    const baseRate = Number(c.baseRate ?? 350);
    const rates = { baseRate, firstKgRate: Number(c.firstKgRate ?? baseRate), additionalKgRate: Number(c.additionalKgRate ?? 150) };
    try {
      await sql`
        INSERT INTO couriers (id, name, tracking_url, tracking_url_template, base_rate, is_active, rates, tenant_id)
        VALUES (
          ${c.id}, ${c.name}, ${c.trackingUrl || null}, ${c.trackingUrl || null},
          ${baseRate}, ${c.isActive ?? true}, ${JSON.stringify(rates)}, ${resolveCanonicalTenantId(c.tenantId)}
        )
        ON CONFLICT (id) DO NOTHING;
      `;
    } catch {}
  }

  for (const pl of INITIAL_DATABASE.pickupLocations || []) {
    const p: any = pl;
    try {
      await sql`
        INSERT INTO pickup_locations (id, name, address, city, phone, hours, is_active, tenant_id)
        VALUES (
          ${p.id}, ${p.name}, ${p.address}, ${p.city || 'Colombo'},
          ${p.phone || null}, ${p.hours || null}, ${p.isActive ?? true}, ${resolveCanonicalTenantId(p.tenantId)}
        )
        ON CONFLICT (id) DO NOTHING;
      `;
    } catch {}
  }

  // F2. Media Library & Localization Dictionaries (09_media_seed.sql & 10_localization_seed.sql)
  for (const asset of SEED_MEDIA_ASSETS) {
    try {
      await sql`
        INSERT INTO media_assets (id, public_id, url, secure_url, format, bytes, width, height, folder, tenant_id)
        VALUES (${asset.id}, ${asset.publicId}, ${asset.url}, ${asset.secureUrl}, ${asset.format}, ${asset.bytes}, ${asset.width}, ${asset.height}, ${asset.folder}, ${asset.tenantId})
        ON CONFLICT (id) DO NOTHING;
      `;
    } catch {}
  }

  for (const tg of SEED_TRANSLATION_GLOSSARY) {
    try {
      await sql`
        INSERT INTO translation_glossary (id, term_si, term_en, term_ta)
        VALUES (${tg.id}, ${tg.term_si}, ${tg.term_en}, ${tg.term_ta})
        ON CONFLICT (id) DO NOTHING;
      `;
    } catch {}
  }

  for (const st of SEED_STATIC_TRANSLATIONS) {
    try {
      await sql`
        INSERT INTO static_translations (id, key, en, si, ta)
        VALUES (${st.id}, ${st.key}, ${st.en}, ${st.si}, ${st.ta})
        ON CONFLICT (id) DO NOTHING;
      `;
    } catch {}
  }

  for (const tm of SEED_TRANSLATION_MEMORY) {
    try {
      await sql`
        INSERT INTO translation_memory (id, language_from, language_to, source_text, translated_text, confidence, source, translation_source, version)
        VALUES (${tm.id}, ${tm.language_from}, ${tm.language_to}, ${tm.source_text}, ${tm.translated_text}, ${tm.confidence}, ${tm.source}, ${tm.translation_source}, ${tm.version})
        ON CONFLICT (id) DO NOTHING;
      `;
    } catch {}
  }

  // G. Seed Default Store Configuration with Footer & Navigation defaults
  await sql`
    INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
    VALUES (${generateStoreConfigId('default')}, 'default', ${CANONICAL_DEFAULT_TENANT_ID}, ${JSON.stringify(INITIAL_DATABASE.config)}, CURRENT_TIMESTAMP)
    ON CONFLICT (store_key) DO NOTHING;
  `;

  console.log('[Seed Architecture] SYSTEM BOOTSTRAP completed.');
  return { applied: true };
}
