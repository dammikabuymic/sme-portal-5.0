import {
  ID_PREFIX,
  extractDomainCode,
  generateDeterministicSystemId,
  isValidStandardSystemId
} from '../../../../utils/idGenerator';
import type { Migration029Utils } from './shared';
import { runPhase3IndustrySeedTemplates } from './phase3IndustryTemplates';

export async function runPhase2MiscAndPhase3Templates(sql: any, utils: Migration029Utils): Promise<void> {
  const { tableExists, safeExec } = utils;

  // 2m (part 2): site_templates, media_assets, localization, logs, webhooks, idempotency, rate_limits, inventory_reservations
  if (await tableExists('site_templates')) {
    await safeExec(async () => {
      const rows = await sql`SELECT template_id, id FROM site_templates;`;
      for (const r of rows || []) {
        if (r?.id && isValidStandardSystemId(String(r.id), ID_PREFIX.TEMPLATE)) continue;
        if (!r?.template_id) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.TEMPLATE, String(r.template_id), extractDomainCode(r.template_id, 'THM', 4));
        await sql`UPDATE site_templates SET id = ${uid} WHERE template_id = ${r.template_id};`;
      }
    }, 'reformat site_templates.id');
  }

  if (await tableExists('media_assets')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, folder FROM media_assets;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.MEDIA)) continue;
        const newId = generateDeterministicSystemId(ID_PREFIX.MEDIA, oldId, '2607');
        const exists = await sql`SELECT id FROM media_assets WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        await sql`UPDATE media_assets SET id = ${newId} WHERE id = ${oldId};`;
      }
    }, 'reformat media_assets.id');
  }

  if (await tableExists('glossary')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, term, category FROM glossary;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (oldId && isValidStandardSystemId(oldId, ID_PREFIX.GLOSSARY)) continue;
        const seedKey = oldId || String(r?.term || 'term');
        const newId = generateDeterministicSystemId(ID_PREFIX.GLOSSARY, seedKey, extractDomainCode(r.category, 'TERM', 4));
        if (!oldId) continue;
        const exists = await sql`SELECT id FROM glossary WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        await sql`UPDATE glossary SET id = ${newId} WHERE id = ${oldId};`;
      }
    }, 'reformat glossary.id');
  }

  if (await tableExists('translation_glossary')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, term_si, term_en FROM translation_glossary;`;
      for (const r of rows || []) {
        if (r?.id && isValidStandardSystemId(String(r.id), ID_PREFIX.TRANSLATION_GLOSSARY)) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.TRANSLATION_GLOSSARY, `${r?.term_si || ''}:${r?.term_en || ''}`, 'SI');
        await sql`UPDATE translation_glossary SET id = ${uid} WHERE term_si = ${r.term_si};`;
      }
    }, 'reformat translation_glossary.id');
  }

  if (await tableExists('translation_cache')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, sinhala_text, context FROM translation_cache;`;
      for (const r of rows || []) {
        if (r?.id && isValidStandardSystemId(String(r.id), ID_PREFIX.TRANSLATION_CACHE)) continue;
        if (!r?.sinhala_text) continue;
        const ctx = r.context || 'general';
        const uid = generateDeterministicSystemId(ID_PREFIX.TRANSLATION_CACHE, `${r.sinhala_text}:${ctx}`, extractDomainCode(ctx, 'CACH', 4));
        await sql`UPDATE translation_cache SET id = ${uid} WHERE sinhala_text = ${r.sinhala_text} AND context = ${ctx};`;
      }
    }, 'reformat translation_cache.id');
  }

  if (await tableExists('static_translations')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, key FROM static_translations;`;
      for (const r of rows || []) {
        if (r?.id && isValidStandardSystemId(String(r.id), ID_PREFIX.STATIC_TRANSLATION)) continue;
        if (!r?.key) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.STATIC_TRANSLATION, String(r.key), extractDomainCode(r.key, 'UI', 4));
        await sql`UPDATE static_translations SET id = ${uid} WHERE key = ${r.key};`;
      }
    }, 'reformat static_translations.id');
  }

  if (await tableExists('translation_memory')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, language_from, language_to FROM translation_memory;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.TRANSLATION_MEMORY)) continue;
        const newId = generateDeterministicSystemId(
          ID_PREFIX.TRANSLATION_MEMORY,
          oldId,
          `${String(r.language_from || 'SI').toUpperCase().slice(0, 2)}${String(r.language_to || 'EN').toUpperCase().slice(0, 2)}`
        );
        const exists = await sql`SELECT id FROM translation_memory WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        await sql`UPDATE translation_memory SET id = ${newId} WHERE id = ${oldId};`;
      }
    }, 'reformat translation_memory.id');
  }

  if (await tableExists('audit_logs')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, action FROM audit_logs;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.AUDIT_LOG)) continue;
        const newId = generateDeterministicSystemId(ID_PREFIX.AUDIT_LOG, oldId, extractDomainCode(r.action, 'SYS', 4));
        const exists = await sql`SELECT id FROM audit_logs WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        await sql`UPDATE audit_logs SET id = ${newId} WHERE id = ${oldId};`;
      }
    }, 'reformat audit_logs.id');
  }

  if (await tableExists('payment_audit_logs')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, audit_uid, provider_id, payment_id, order_id FROM payment_audit_logs;`;
      for (const r of rows || []) {
        const rawId = r?.id !== undefined && r?.id !== null ? String(r.id) : '';
        const idIsNonNumeric = typeof r?.id === 'string' && !/^\d+$/.test(rawId);
        const uidValid = Boolean(r?.audit_uid && isValidStandardSystemId(String(r.audit_uid), ID_PREFIX.PAYMENT_AUDIT));
        const pkValid = !idIsNonNumeric || isValidStandardSystemId(rawId, ID_PREFIX.PAYMENT_AUDIT);
        if (uidValid && pkValid) continue;

        const uid = uidValid
          ? String(r.audit_uid)
          : generateDeterministicSystemId(ID_PREFIX.PAYMENT_AUDIT, `${r.id}:${r.payment_id || ''}:${r.order_id || ''}`, extractDomainCode(r.provider_id, 'TXN', 4));
        if (idIsNonNumeric && rawId !== uid) {
          await sql`UPDATE payment_audit_logs SET id = ${uid}, audit_uid = ${uid} WHERE id = ${r.id};`;
        } else {
          await sql`UPDATE payment_audit_logs SET audit_uid = ${uid} WHERE id = ${r.id};`;
        }
      }
    }, 'reformat payment_audit_logs.audit_uid');
  }

  if (await tableExists('webhook_events')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, webhook_uid, provider, idempotency_key FROM webhook_events;`;
      for (const r of rows || []) {
        const rawId = r?.id !== undefined && r?.id !== null ? String(r.id) : '';
        const idIsNonNumeric = typeof r?.id === 'string' && !/^\d+$/.test(rawId);
        const uidValid = Boolean(r?.webhook_uid && isValidStandardSystemId(String(r.webhook_uid), ID_PREFIX.WEBHOOK_EVENT));
        const pkValid = !idIsNonNumeric || isValidStandardSystemId(rawId, ID_PREFIX.WEBHOOK_EVENT);
        if (uidValid && pkValid) continue;

        const uid = uidValid
          ? String(r.webhook_uid)
          : generateDeterministicSystemId(ID_PREFIX.WEBHOOK_EVENT, `${r.id}:${r.idempotency_key || ''}`, extractDomainCode(r.provider, 'EVT', 4));
        if (idIsNonNumeric && rawId !== uid) {
          await sql`UPDATE webhook_events SET id = ${uid}, webhook_uid = ${uid} WHERE id = ${r.id};`;
        } else {
          await sql`UPDATE webhook_events SET webhook_uid = ${uid} WHERE id = ${r.id};`;
        }
      }
    }, 'reformat webhook_events.webhook_uid');
  }

  if (await tableExists('idempotency_keys')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, key FROM idempotency_keys;`;
      for (const r of rows || []) {
        if (r?.id && isValidStandardSystemId(String(r.id), ID_PREFIX.IDEMPOTENCY)) continue;
        if (!r?.key) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.IDEMPOTENCY, String(r.key), 'REQ');
        await sql`UPDATE idempotency_keys SET id = ${uid} WHERE key = ${r.key};`;
      }
    }, 'reformat idempotency_keys.id');
  }

  if (await tableExists('rate_limit_counters')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, key FROM rate_limit_counters;`;
      for (const r of rows || []) {
        if (r?.id && isValidStandardSystemId(String(r.id), ID_PREFIX.RATE_LIMIT)) continue;
        if (!r?.key) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.RATE_LIMIT, String(r.key), 'API');
        await sql`UPDATE rate_limit_counters SET id = ${uid} WHERE key = ${r.key};`;
      }
    }, 'reformat rate_limit_counters.id');
  }

  if (await tableExists('inventory_reservations')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, reservation_id, order_id, product_id FROM inventory_reservations;`;
      for (const r of rows || []) {
        const rawId = r?.id !== undefined && r?.id !== null ? String(r.id) : '';
        const idIsNonNumeric = typeof r?.id === 'string' && !/^\d+$/.test(rawId);
        const ridValid = Boolean(r?.reservation_id && isValidStandardSystemId(String(r.reservation_id), ID_PREFIX.RESERVATION));
        const pkValid = !idIsNonNumeric || isValidStandardSystemId(rawId, ID_PREFIX.RESERVATION);
        if (ridValid && pkValid) continue;

        const uid = ridValid
          ? String(r.reservation_id)
          : generateDeterministicSystemId(ID_PREFIX.RESERVATION, `${r.id}:${r.order_id || ''}:${r.product_id || ''}`, '2607');
        if (idIsNonNumeric && rawId !== uid) {
          await sql`UPDATE inventory_reservations SET id = ${uid}, reservation_id = ${uid} WHERE id = ${r.id};`;
        } else {
          await sql`UPDATE inventory_reservations SET reservation_id = ${uid} WHERE id = ${r.id};`;
        }
      }
    }, 'reformat inventory_reservations.reservation_id');
  }

  await runPhase3IndustrySeedTemplates(sql, utils);
}
