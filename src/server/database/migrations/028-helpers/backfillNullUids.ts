import { ID_PREFIX, generateDeterministicSystemId } from '../../../../utils/idGenerator';
import type { Migration028Utils } from './shared';

export async function backfill028NullUids(sql: any, utils: Migration028Utils): Promise<void> {
  const { tableExists, safeExec } = utils;

  if (await tableExists('feature_flags')) {
    await safeExec(async () => {
      const rows = await sql`SELECT feature_key, system_uid FROM feature_flags WHERE system_uid IS NULL;`;
      for (const r of rows || []) {
        if (!r?.feature_key) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.FEATURE_FLAG, String(r.feature_key));
        await sql`UPDATE feature_flags SET system_uid = ${uid} WHERE feature_key = ${r.feature_key} AND system_uid IS NULL;`;
      }
    }, 'backfill feature_flags');
  }

  if (await tableExists('system_configuration')) {
    await safeExec(async () => {
      const rows = await sql`SELECT config_key, id FROM system_configuration WHERE id IS NULL;`;
      for (const r of rows || []) {
        if (!r?.config_key) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.CONFIG, String(r.config_key));
        await sql`UPDATE system_configuration SET id = ${uid} WHERE config_key = ${r.config_key} AND id IS NULL;`;
      }
    }, 'backfill system_configuration');
  }

  if (await tableExists('tenants')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, system_uid FROM tenants WHERE system_uid IS NULL;`;
      for (const r of rows || []) {
        if (!r?.id) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.TENANT, String(r.id));
        await sql`UPDATE tenants SET system_uid = ${uid} WHERE id = ${r.id} AND system_uid IS NULL;`;
      }
    }, 'backfill tenants');
  }

  if (await tableExists('tenant_provider_configs')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, tenant_id, provider_id, environment FROM tenant_provider_configs WHERE system_uid IS NULL;`;
      for (const r of rows || []) {
        if (r?.id === undefined) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.TENANT_PROVIDER_CONFIG, `${r.tenant_id}:${r.provider_id}:${r.environment}`);
        await sql`UPDATE tenant_provider_configs SET system_uid = ${uid} WHERE id = ${r.id} AND system_uid IS NULL;`;
      }
    }, 'backfill tenant_provider_configs');
  }

  if (await tableExists('industries')) {
    await safeExec(async () => {
      const rows = await sql`SELECT industry_id FROM industries WHERE system_uid IS NULL;`;
      for (const r of rows || []) {
        if (!r?.industry_id) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.INDUSTRY, String(r.industry_id));
        await sql`UPDATE industries SET system_uid = ${uid} WHERE industry_id = ${r.industry_id} AND system_uid IS NULL;`;
      }
    }, 'backfill industries');
  }

  if (await tableExists('industry_product_attributes')) {
    await safeExec(async () => {
      const rows = await sql`SELECT attribute_id FROM industry_product_attributes WHERE system_uid IS NULL;`;
      for (const r of rows || []) {
        if (!r?.attribute_id) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.ATTRIBUTE, String(r.attribute_id));
        await sql`UPDATE industry_product_attributes SET system_uid = ${uid} WHERE attribute_id = ${r.attribute_id} AND system_uid IS NULL;`;
      }
    }, 'backfill industry_product_attributes');
  }

  if (await tableExists('site_templates')) {
    await safeExec(async () => {
      const rows = await sql`SELECT template_id FROM site_templates WHERE id IS NULL;`;
      for (const r of rows || []) {
        if (!r?.template_id) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.TEMPLATE, String(r.template_id));
        await sql`UPDATE site_templates SET id = ${uid} WHERE template_id = ${r.template_id} AND id IS NULL;`;
      }
    }, 'backfill site_templates');
  }

  if (await tableExists('translation_glossary')) {
    await safeExec(async () => {
      const rows = await sql`SELECT term_si, term_en FROM translation_glossary WHERE id IS NULL;`;
      for (const r of rows || []) {
        const seed = `${r?.term_si || ''}:${r?.term_en || ''}`;
        if (!seed || seed === ':') continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.TRANSLATION_GLOSSARY, seed);
        await sql`UPDATE translation_glossary SET id = ${uid} WHERE term_si = ${r.term_si} AND id IS NULL;`;
      }
    }, 'backfill translation_glossary');
  }

  if (await tableExists('translation_cache')) {
    await safeExec(async () => {
      const rows = await sql`SELECT sinhala_text, context FROM translation_cache WHERE id IS NULL;`;
      for (const r of rows || []) {
        if (!r?.sinhala_text) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.TRANSLATION_CACHE, `${r.sinhala_text}:${r.context || 'general'}`);
        await sql`UPDATE translation_cache SET id = ${uid} WHERE sinhala_text = ${r.sinhala_text} AND id IS NULL;`;
      }
    }, 'backfill translation_cache');
  }

  if (await tableExists('static_translations')) {
    await safeExec(async () => {
      const rows = await sql`SELECT key FROM static_translations WHERE id IS NULL;`;
      for (const r of rows || []) {
        if (!r?.key) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.STATIC_TRANSLATION, String(r.key));
        await sql`UPDATE static_translations SET id = ${uid} WHERE key = ${r.key} AND id IS NULL;`;
      }
    }, 'backfill static_translations');
  }

  if (await tableExists('inventory_reservations')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, order_id, product_id FROM inventory_reservations WHERE reservation_id IS NULL;`;
      for (const r of rows || []) {
        if (r?.id === undefined) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.RESERVATION, `${r.id}:${r.order_id || ''}:${r.product_id || ''}`);
        await sql`UPDATE inventory_reservations SET reservation_id = ${uid} WHERE id = ${r.id} AND reservation_id IS NULL;`;
      }
    }, 'backfill inventory_reservations');
  }

  if (await tableExists('payments')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, order_id, idempotency_key FROM payments WHERE payment_id IS NULL OR payment_id = '' OR payment_id !~ '^PAY-[0-9a-f]{8}-';`;
      for (const r of rows || []) {
        if (r?.id === undefined) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.PAYMENT, `${r.id}:${r.order_id || ''}:${r.idempotency_key || ''}`);
        await sql`UPDATE payments SET payment_id = ${uid} WHERE id = ${r.id};`;
      }
    }, 'backfill payments');
  }

  if (await tableExists('shipments')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, order_id, tracking_number FROM shipments WHERE shipment_id IS NULL OR shipment_id = '' OR shipment_id !~ '^SHP-[0-9a-f]{8}-';`;
      for (const r of rows || []) {
        if (r?.id === undefined) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.SHIPMENT, `${r.id}:${r.order_id || ''}:${r.tracking_number || ''}`);
        await sql`UPDATE shipments SET shipment_id = ${uid} WHERE id = ${r.id};`;
      }
    }, 'backfill shipments');
  }

  if (await tableExists('payment_audit_logs')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, payment_id, order_id FROM payment_audit_logs WHERE audit_uid IS NULL;`;
      for (const r of rows || []) {
        if (r?.id === undefined) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.PAYMENT_AUDIT, `${r.id}:${r.payment_id || ''}:${r.order_id || ''}`);
        await sql`UPDATE payment_audit_logs SET audit_uid = ${uid} WHERE id = ${r.id} AND audit_uid IS NULL;`;
      }
    }, 'backfill payment_audit_logs');
  }

  if (await tableExists('webhook_events')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, idempotency_key FROM webhook_events WHERE webhook_uid IS NULL;`;
      for (const r of rows || []) {
        if (r?.id === undefined) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.WEBHOOK_EVENT, `${r.id}:${r.idempotency_key || ''}`);
        await sql`UPDATE webhook_events SET webhook_uid = ${uid} WHERE id = ${r.id} AND webhook_uid IS NULL;`;
      }
    }, 'backfill webhook_events');
  }

  if (await tableExists('idempotency_keys')) {
    await safeExec(async () => {
      const rows = await sql`SELECT key FROM idempotency_keys WHERE id IS NULL;`;
      for (const r of rows || []) {
        if (!r?.key) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.IDEMPOTENCY, String(r.key));
        await sql`UPDATE idempotency_keys SET id = ${uid} WHERE key = ${r.key} AND id IS NULL;`;
      }
    }, 'backfill idempotency_keys');
  }

  if (await tableExists('rate_limit_counters')) {
    await safeExec(async () => {
      const rows = await sql`SELECT key FROM rate_limit_counters WHERE id IS NULL;`;
      for (const r of rows || []) {
        if (!r?.key) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.RATE_LIMIT, String(r.key));
        await sql`UPDATE rate_limit_counters SET id = ${uid} WHERE key = ${r.key} AND id IS NULL;`;
      }
    }, 'backfill rate_limit_counters');
  }
}
