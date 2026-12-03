import type { Migration028Utils } from './shared';

export async function ensure028ColumnsAndIndexes(sql: any, utils: Migration028Utils): Promise<void> {
  const { tableExists, columnExists, indexExists, safeExec } = utils;

  if (await tableExists('feature_flags')) {
    if (!(await columnExists('feature_flags', 'system_uid'))) {
      await safeExec(() => sql`ALTER TABLE feature_flags ADD COLUMN IF NOT EXISTS system_uid VARCHAR(100);`, 'feature_flags.system_uid');
    }
    if (!(await indexExists('uq_feature_flags_system_uid'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_feature_flags_system_uid ON feature_flags(system_uid);`, 'uq_feature_flags_system_uid');
    }
  }

  if (await tableExists('system_configuration')) {
    if (!(await columnExists('system_configuration', 'id'))) {
      await safeExec(() => sql`ALTER TABLE system_configuration ADD COLUMN IF NOT EXISTS id VARCHAR(100);`, 'system_configuration.id');
    }
    if (!(await indexExists('uq_system_configuration_id'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_system_configuration_id ON system_configuration(id);`, 'uq_system_configuration_id');
    }
  }

  if (await tableExists('tenants')) {
    if (!(await columnExists('tenants', 'system_uid'))) {
      await safeExec(() => sql`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS system_uid VARCHAR(100);`, 'tenants.system_uid');
    }
    if (!(await indexExists('uq_tenants_system_uid'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_tenants_system_uid ON tenants(system_uid);`, 'uq_tenants_system_uid');
    }
  }

  if (await tableExists('tenant_provider_configs')) {
    if (!(await columnExists('tenant_provider_configs', 'system_uid'))) {
      await safeExec(() => sql`ALTER TABLE tenant_provider_configs ADD COLUMN IF NOT EXISTS system_uid VARCHAR(100);`, 'tenant_provider_configs.system_uid');
    }
    if (!(await indexExists('uq_tenant_provider_configs_system_uid'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_tenant_provider_configs_system_uid ON tenant_provider_configs(system_uid);`, 'uq_tenant_provider_configs_system_uid');
    }
  }

  if (await tableExists('industries')) {
    if (!(await columnExists('industries', 'system_uid'))) {
      await safeExec(() => sql`ALTER TABLE industries ADD COLUMN IF NOT EXISTS system_uid VARCHAR(100);`, 'industries.system_uid');
    }
    if (!(await indexExists('uq_industries_system_uid'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_industries_system_uid ON industries(system_uid);`, 'uq_industries_system_uid');
    }
  }

  if (await tableExists('industry_product_attributes')) {
    if (!(await columnExists('industry_product_attributes', 'system_uid'))) {
      await safeExec(() => sql`ALTER TABLE industry_product_attributes ADD COLUMN IF NOT EXISTS system_uid VARCHAR(100);`, 'industry_product_attributes.system_uid');
    }
    if (!(await indexExists('uq_industry_product_attributes_system_uid'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_industry_product_attributes_system_uid ON industry_product_attributes(system_uid);`, 'uq_industry_product_attributes_system_uid');
    }
  }

  if (await tableExists('industry_seed_templates')) {
    if (!(await columnExists('industry_seed_templates', 'system_uid'))) {
      await safeExec(() => sql`ALTER TABLE industry_seed_templates ADD COLUMN IF NOT EXISTS system_uid VARCHAR(100);`, 'industry_seed_templates.system_uid');
    }
    if (!(await indexExists('uq_industry_seed_templates_system_uid'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_industry_seed_templates_system_uid ON industry_seed_templates(system_uid);`, 'uq_industry_seed_templates_system_uid');
    }
  }

  if (await tableExists('site_templates')) {
    if (!(await columnExists('site_templates', 'id'))) {
      await safeExec(() => sql`ALTER TABLE site_templates ADD COLUMN IF NOT EXISTS id VARCHAR(100);`, 'site_templates.id');
    }
    if (!(await indexExists('uq_site_templates_id'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_site_templates_id ON site_templates(id);`, 'uq_site_templates_id');
    }
  }

  if (await tableExists('glossary')) {
    if (!(await columnExists('glossary', 'id'))) {
      await safeExec(() => sql`ALTER TABLE glossary ADD COLUMN IF NOT EXISTS id VARCHAR(100);`, 'glossary.id');
    }
    if (!(await columnExists('glossary', 'term'))) {
      await safeExec(() => sql`ALTER TABLE glossary ADD COLUMN IF NOT EXISTS term VARCHAR(255);`, 'glossary.term');
    }
    if (!(await columnExists('glossary', 'definition'))) {
      await safeExec(() => sql`ALTER TABLE glossary ADD COLUMN IF NOT EXISTS definition JSONB DEFAULT '{}'::jsonb;`, 'glossary.definition');
    }
    if (!(await columnExists('glossary', 'category'))) {
      await safeExec(() => sql`ALTER TABLE glossary ADD COLUMN IF NOT EXISTS category VARCHAR(100);`, 'glossary.category');
    }
    if (!(await columnExists('glossary', 'created_at'))) {
      await safeExec(() => sql`ALTER TABLE glossary ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`, 'glossary.created_at');
    }
  }

  if (await tableExists('translation_glossary')) {
    if (!(await columnExists('translation_glossary', 'id'))) {
      await safeExec(() => sql`ALTER TABLE translation_glossary ADD COLUMN IF NOT EXISTS id VARCHAR(100);`, 'translation_glossary.id');
    }
    if (!(await indexExists('uq_translation_glossary_id'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_translation_glossary_id ON translation_glossary(id);`, 'uq_translation_glossary_id');
    }
  }

  if (await tableExists('translation_cache')) {
    if (!(await columnExists('translation_cache', 'id'))) {
      await safeExec(() => sql`ALTER TABLE translation_cache ADD COLUMN IF NOT EXISTS id VARCHAR(100);`, 'translation_cache.id');
    }
    if (!(await indexExists('uq_translation_cache_id'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_translation_cache_id ON translation_cache(id);`, 'uq_translation_cache_id');
    }
  }

  if (await tableExists('static_translations')) {
    if (!(await columnExists('static_translations', 'id'))) {
      await safeExec(() => sql`ALTER TABLE static_translations ADD COLUMN IF NOT EXISTS id VARCHAR(100);`, 'static_translations.id');
    }
    if (!(await indexExists('uq_static_translations_id'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_static_translations_id ON static_translations(id);`, 'uq_static_translations_id');
    }
  }

  if (await tableExists('inventory_reservations')) {
    if (!(await columnExists('inventory_reservations', 'reservation_id'))) {
      await safeExec(() => sql`ALTER TABLE inventory_reservations ADD COLUMN IF NOT EXISTS reservation_id VARCHAR(100);`, 'inventory_reservations.reservation_id');
    }
    if (!(await indexExists('uq_inventory_reservations_reservation_id'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_inventory_reservations_reservation_id ON inventory_reservations(reservation_id);`, 'uq_inventory_reservations_reservation_id');
    }
  }

  if (await tableExists('payments')) {
    if (!(await columnExists('payments', 'payment_id'))) {
      await safeExec(() => sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_id VARCHAR(100);`, 'payments.payment_id');
    }
    if (!(await indexExists('uq_payments_payment_id'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_payment_id ON payments(payment_id);`, 'uq_payments_payment_id');
    }
  }

  if (await tableExists('shipments')) {
    if (!(await columnExists('shipments', 'shipment_id'))) {
      await safeExec(() => sql`ALTER TABLE shipments ADD COLUMN IF NOT EXISTS shipment_id VARCHAR(100);`, 'shipments.shipment_id');
    }
    if (!(await indexExists('uq_shipments_shipment_id'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_shipments_shipment_id ON shipments(shipment_id);`, 'uq_shipments_shipment_id');
    }
  }

  if (await tableExists('payment_audit_logs')) {
    if (!(await columnExists('payment_audit_logs', 'audit_uid'))) {
      await safeExec(() => sql`ALTER TABLE payment_audit_logs ADD COLUMN IF NOT EXISTS audit_uid VARCHAR(100);`, 'payment_audit_logs.audit_uid');
    }
    if (!(await indexExists('uq_payment_audit_logs_audit_uid'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_audit_logs_audit_uid ON payment_audit_logs(audit_uid);`, 'uq_payment_audit_logs_audit_uid');
    }
  }

  if (await tableExists('webhook_events')) {
    if (!(await columnExists('webhook_events', 'webhook_uid'))) {
      await safeExec(() => sql`ALTER TABLE webhook_events ADD COLUMN IF NOT EXISTS webhook_uid VARCHAR(100);`, 'webhook_events.webhook_uid');
    }
    if (!(await indexExists('uq_webhook_events_webhook_uid'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_webhook_events_webhook_uid ON webhook_events(webhook_uid);`, 'uq_webhook_events_webhook_uid');
    }
  }

  if (await tableExists('idempotency_keys')) {
    if (!(await columnExists('idempotency_keys', 'id'))) {
      await safeExec(() => sql`ALTER TABLE idempotency_keys ADD COLUMN IF NOT EXISTS id VARCHAR(100);`, 'idempotency_keys.id');
    }
    if (!(await indexExists('uq_idempotency_keys_id'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_idempotency_keys_id ON idempotency_keys(id);`, 'uq_idempotency_keys_id');
    }
  }

  if (await tableExists('rate_limit_counters')) {
    if (!(await columnExists('rate_limit_counters', 'id'))) {
      await safeExec(() => sql`ALTER TABLE rate_limit_counters ADD COLUMN IF NOT EXISTS id VARCHAR(100);`, 'rate_limit_counters.id');
    }
    if (!(await indexExists('uq_rate_limit_counters_id'))) {
      await safeExec(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS uq_rate_limit_counters_id ON rate_limit_counters(id);`, 'uq_rate_limit_counters_id');
    }
  }

  if (await tableExists('categories')) {
    if (!(await columnExists('categories', 'seed_identifier'))) {
      await safeExec(() => sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS seed_identifier VARCHAR(150);`, 'categories.seed_identifier');
    }
    if (!(await columnExists('categories', 'updated_at'))) {
      await safeExec(() => sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`, 'categories.updated_at');
    }
  }

  if (await tableExists('products')) {
    if (!(await columnExists('products', 'seed_identifier'))) {
      await safeExec(() => sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS seed_identifier VARCHAR(150);`, 'products.seed_identifier');
    }
    if (!(await columnExists('products', 'updated_at'))) {
      await safeExec(() => sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`, 'products.updated_at');
    }
  }
}
