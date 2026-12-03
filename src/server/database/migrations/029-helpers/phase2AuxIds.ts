import {
  ID_PREFIX,
  extractDomainCode,
  generateDeterministicSystemId,
  isValidStandardSystemId,
  normalizeCustomId
} from '../../../../utils/idGenerator';
import type { ExactIdOverridesMap, Migration029Utils } from './shared';

export async function runPhase2AuxIds(
  sql: any,
  utils: Migration029Utils,
  overrides: ExactIdOverridesMap
): Promise<void> {
  const { tableExists, columnExists, safeExec } = utils;

  // 2j. Payments -> Cascade payment_audit_logs.payment_id
  if (await tableExists('payments')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, payment_id, provider, order_id FROM payments;`;
      for (const r of rows || []) {
        const oldPid = String(r?.payment_id || '');
        const rawId = r?.id !== undefined && r?.id !== null ? String(r.id) : '';
        const idIsNonNumeric = typeof r?.id === 'string' && !/^\d+$/.test(rawId);
        const pidValid = Boolean(oldPid && isValidStandardSystemId(oldPid, ID_PREFIX.PAYMENT));
        const pkValid = !idIsNonNumeric || isValidStandardSystemId(rawId, ID_PREFIX.PAYMENT);
        if (pidValid && pkValid) continue;

        const newPid = pidValid
          ? oldPid
          : oldPid === 'PAY-00000000-0000-4000-8000-000000001001'
            ? 'PAY-PHR-2607-1001'
            : oldPid === 'PAY-00000000-0000-4000-8000-000000001002'
              ? 'PAY-COD-2607-1002'
              : generateDeterministicSystemId(
                  ID_PREFIX.PAYMENT,
                  oldPid || `${r.id}:${r.order_id || ''}`,
                  extractDomainCode(r.provider, 'TXN', 4)
                );
        if (oldPid && oldPid !== newPid && (await tableExists('payment_audit_logs'))) {
          await safeExec(() => sql`UPDATE payment_audit_logs SET payment_id = ${newPid} WHERE payment_id = ${oldPid};`, 'cascade payment_audit_logs.payment_id');
        }
        if (idIsNonNumeric && rawId !== newPid) {
          await sql`UPDATE payments SET id = ${newPid}, payment_id = ${newPid} WHERE id = ${r.id};`;
        } else if (oldPid !== newPid) {
          await sql`UPDATE payments SET payment_id = ${newPid} WHERE id = ${r.id};`;
        }
      }
    }, 'reformat payments.payment_id');
  }

  // 2k. Shipments
  if (await tableExists('shipments')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, shipment_id, provider, order_id FROM shipments;`;
      for (const r of rows || []) {
        const oldSid = String(r?.shipment_id || '');
        const rawId = r?.id !== undefined && r?.id !== null ? String(r.id) : '';
        const idIsNonNumeric = typeof r?.id === 'string' && !/^\d+$/.test(rawId);
        const sidValid = Boolean(oldSid && isValidStandardSystemId(oldSid, ID_PREFIX.SHIPMENT));
        const pkValid = !idIsNonNumeric || isValidStandardSystemId(rawId, ID_PREFIX.SHIPMENT);
        if (sidValid && pkValid) continue;

        const newSid = sidValid
          ? oldSid
          : oldSid === 'SHP-00000000-0000-4000-8000-000000001001'
            ? 'SHP-PRN-2607-1001'
            : oldSid === 'SHP-00000000-0000-4000-8000-000000001002'
              ? 'SHP-DMX-2607-1002'
              : generateDeterministicSystemId(
                  ID_PREFIX.SHIPMENT,
                  oldSid || `${r.id}:${r.order_id || ''}`,
                  extractDomainCode(r.provider, 'TRK', 4)
                );
        if (idIsNonNumeric && rawId !== newSid) {
          await sql`UPDATE shipments SET id = ${newSid}, shipment_id = ${newSid} WHERE id = ${r.id};`;
        } else if (oldSid !== newSid) {
          await sql`UPDATE shipments SET shipment_id = ${newSid} WHERE id = ${r.id};`;
        }
      }
    }, 'reformat shipments.shipment_id');
  }

  // 2l. Coupons, Referral Promoters, Promotion Events, Referral Tracking
  if (await tableExists('coupons')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, code, custom_id FROM coupons;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.COUPON)) continue;
        const newId = overrides.coupons.get(oldId)
          || generateDeterministicSystemId(ID_PREFIX.COUPON, oldId, extractDomainCode(r.code, 'PRMO', 4));
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM coupons WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        const customId = r.custom_id || normalizeCustomId(r.code) || normalizeCustomId(oldId) || null;
        await sql`
          UPDATE coupons
          SET id = ${newId}, custom_id = COALESCE(custom_id, ${customId})
          WHERE id = ${oldId};
        `;
      }
    }, 'reformat coupons IDs');
  }

  if (await tableExists('referral_promoters')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, name, referral_code, custom_id FROM referral_promoters;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.PROMOTER)) continue;
        const newId = overrides.referral_promoters.get(oldId)
          || generateDeterministicSystemId(ID_PREFIX.PROMOTER, oldId, extractDomainCode(r.name || r.referral_code, 'AFF', 4));
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM referral_promoters WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        if (await tableExists('promotion_events')) {
          await safeExec(() => sql`UPDATE promotion_events SET promoter_id = ${newId} WHERE promoter_id = ${oldId};`, 'cascade promotion_events.promoter_id');
        }
        if (await tableExists('referral_tracking')) {
          await safeExec(() => sql`UPDATE referral_tracking SET promoter_id = ${newId} WHERE promoter_id = ${oldId};`, 'cascade referral_tracking.promoter_id');
        }
        const customId = r.custom_id || normalizeCustomId(r.referral_code) || normalizeCustomId(oldId) || null;
        await sql`
          UPDATE referral_promoters
          SET id = ${newId}, custom_id = COALESCE(custom_id, ${customId})
          WHERE id = ${oldId};
        `;
      }
    }, 'reformat referral_promoters IDs');
  }

  if (await tableExists('promotion_events')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, coupon_code, custom_id FROM promotion_events;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.PROMOTION_EVENT)) continue;
        const newId = overrides.promotion_events.get(oldId)
          || generateDeterministicSystemId(ID_PREFIX.PROMOTION_EVENT, oldId, extractDomainCode(r.coupon_code, 'CAMP', 4));
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM promotion_events WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        const customId = r.custom_id || normalizeCustomId(r.coupon_code) || normalizeCustomId(oldId) || null;
        await sql`
          UPDATE promotion_events
          SET id = ${newId}, custom_id = COALESCE(custom_id, ${customId})
          WHERE id = ${oldId};
        `;
      }
    }, 'reformat promotion_events IDs');
  }

  if (await tableExists('referral_tracking')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id FROM referral_tracking;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.REFERRAL_TRACK)) continue;
        const newId = overrides.referral_tracking.get(oldId)
          || generateDeterministicSystemId(ID_PREFIX.REFERRAL_TRACK, oldId, '2607');
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM referral_tracking WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        await sql`UPDATE referral_tracking SET id = ${newId} WHERE id = ${oldId};`;
      }
    }, 'reformat referral_tracking IDs');
  }

  // 2m (part 1). Feature flags, config, provider configs, industries, attributes
  if (await tableExists('feature_flags')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, feature_key, category, system_uid FROM feature_flags;`;
      for (const r of rows || []) {
        if (!r?.feature_key) continue;
        const rawId = r?.id !== undefined && r?.id !== null ? String(r.id) : '';
        const idIsNonNumeric = typeof r?.id === 'string' && !/^\d+$/.test(rawId);
        const sysValid = Boolean(r?.system_uid && isValidStandardSystemId(String(r.system_uid), ID_PREFIX.FEATURE_FLAG));
        const pkValid = !idIsNonNumeric || isValidStandardSystemId(rawId, ID_PREFIX.FEATURE_FLAG);
        if (sysValid && pkValid) continue;

        const uid = sysValid
          ? String(r.system_uid)
          : generateDeterministicSystemId(ID_PREFIX.FEATURE_FLAG, String(r.feature_key), extractDomainCode(r.category, 'FLAG', 4));
        if (idIsNonNumeric && rawId !== uid) {
          await sql`UPDATE feature_flags SET id = ${uid}, system_uid = ${uid} WHERE feature_key = ${r.feature_key};`;
        } else {
          await sql`UPDATE feature_flags SET system_uid = ${uid} WHERE feature_key = ${r.feature_key};`;
        }
      }
    }, 'reformat feature_flags.system_uid');
  }

  if (await tableExists('system_configuration')) {
    await safeExec(async () => {
      const rows = await sql`SELECT config_key, id FROM system_configuration;`;
      for (const r of rows || []) {
        if (r?.id && isValidStandardSystemId(String(r.id), ID_PREFIX.CONFIG)) continue;
        if (!r?.config_key) continue;
        const uid = generateDeterministicSystemId(ID_PREFIX.CONFIG, String(r.config_key), extractDomainCode(r.config_key, 'CFG', 4));
        await sql`UPDATE system_configuration SET id = ${uid} WHERE config_key = ${r.config_key};`;
      }
    }, 'reformat system_configuration.id');
  }

  if (await tableExists('tenant_provider_configs')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, tenant_id, provider_id, environment, system_uid FROM tenant_provider_configs;`;
      for (const r of rows || []) {
        if (r?.id === undefined) continue;
        const rawId = String(r.id);
        const idIsNonNumeric = typeof r?.id === 'string' && !/^\d+$/.test(rawId);
        const sysValid = Boolean(r?.system_uid && isValidStandardSystemId(String(r.system_uid), ID_PREFIX.TENANT_PROVIDER_CONFIG));
        const pkValid = !idIsNonNumeric || isValidStandardSystemId(rawId, ID_PREFIX.TENANT_PROVIDER_CONFIG);
        if (sysValid && pkValid) continue;

        const uid = sysValid
          ? String(r.system_uid)
          : generateDeterministicSystemId(
              ID_PREFIX.TENANT_PROVIDER_CONFIG,
              `${r.tenant_id}:${r.provider_id}:${r.environment}`,
              extractDomainCode(r.provider_id, 'PRV', 4)
            );
        if (idIsNonNumeric && rawId !== uid) {
          await sql`UPDATE tenant_provider_configs SET id = ${uid}, system_uid = ${uid} WHERE id = ${r.id};`;
        } else {
          await sql`UPDATE tenant_provider_configs SET system_uid = ${uid} WHERE id = ${r.id};`;
        }
      }
    }, 'reformat tenant_provider_configs.system_uid');
  }

  if (await tableExists('industries')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, industry_id, system_uid FROM industries;`;
      for (const r of rows || []) {
        if (!r?.industry_id) continue;
        const rawId = r?.id !== undefined && r?.id !== null ? String(r.id) : '';
        const idIsNonNumeric = typeof r?.id === 'string' && !/^\d+$/.test(rawId);
        const sysValid = Boolean(r?.system_uid && isValidStandardSystemId(String(r.system_uid), ID_PREFIX.INDUSTRY));
        const pkValid = !idIsNonNumeric || isValidStandardSystemId(rawId, ID_PREFIX.INDUSTRY);
        if (sysValid && pkValid) continue;

        const uid = sysValid
          ? String(r.system_uid)
          : generateDeterministicSystemId(ID_PREFIX.INDUSTRY, String(r.industry_id), extractDomainCode(r.industry_id, 'IND', 4));

        if (idIsNonNumeric && rawId !== uid) {
          if ((await tableExists('industry_product_attributes')) && (await columnExists('industry_product_attributes', 'industry_uid'))) {
            await safeExec(() => sql`UPDATE industry_product_attributes SET industry_uid = ${uid} WHERE industry_uid = ${rawId} OR (industry_uid IS NULL AND industry_id = ${r.industry_id});`, 'cascade industry_product_attributes.industry_uid');
          }
          if ((await tableExists('industry_seed_templates')) && (await columnExists('industry_seed_templates', 'industry_uid'))) {
            await safeExec(() => sql`UPDATE industry_seed_templates SET industry_uid = ${uid} WHERE industry_uid = ${rawId} OR (industry_uid IS NULL AND industry_id = ${r.industry_id});`, 'cascade industry_seed_templates.industry_uid');
          }
          if ((await tableExists('industry_seed_batches')) && (await columnExists('industry_seed_batches', 'industry_uid'))) {
            await safeExec(() => sql`UPDATE industry_seed_batches SET industry_uid = ${uid} WHERE industry_uid = ${rawId} OR (industry_uid IS NULL AND industry_id = ${r.industry_id});`, 'cascade industry_seed_batches.industry_uid');
          }
          await sql`UPDATE industries SET id = ${uid}, system_uid = ${uid} WHERE industry_id = ${r.industry_id};`;
        } else {
          await sql`UPDATE industries SET system_uid = ${uid} WHERE industry_id = ${r.industry_id};`;
        }
      }
    }, 'reformat industries.system_uid');
  }

  if (await tableExists('industry_product_attributes')) {
    await safeExec(async () => {
      const hasAttrIndUid = await columnExists('industry_product_attributes', 'industry_uid');
      const rows = await sql`SELECT id, attribute_id, industry_id, system_uid FROM industry_product_attributes;`;
      for (const r of rows || []) {
        if (!r?.attribute_id) continue;
        const rawId = r?.id !== undefined && r?.id !== null ? String(r.id) : '';
        const idIsNonNumeric = typeof r?.id === 'string' && !/^\d+$/.test(rawId);
        const sysValid = Boolean(r?.system_uid && isValidStandardSystemId(String(r.system_uid), ID_PREFIX.ATTRIBUTE));
        const pkValid = !idIsNonNumeric || isValidStandardSystemId(rawId, ID_PREFIX.ATTRIBUTE);

        if (!sysValid || !pkValid) {
          const uid = sysValid
            ? String(r.system_uid)
            : generateDeterministicSystemId(ID_PREFIX.ATTRIBUTE, String(r.attribute_id), extractDomainCode(r.industry_id, 'ATTR', 4));
          if (idIsNonNumeric && rawId !== uid) {
            await sql`UPDATE industry_product_attributes SET id = ${uid}, system_uid = ${uid} WHERE attribute_id = ${r.attribute_id};`;
          } else {
            await sql`UPDATE industry_product_attributes SET system_uid = ${uid} WHERE attribute_id = ${r.attribute_id};`;
          }
        }
      }
      if (hasAttrIndUid && (await tableExists('industries'))) {
        await safeExec(async () => {
          await sql`
            UPDATE industry_product_attributes ipa
            SET industry_uid = ind.id
            FROM industries ind
            WHERE ipa.industry_id = ind.industry_id
              AND (ipa.industry_uid IS NULL OR ipa.industry_uid <> ind.id);
          `;
        }, 'sync industry_product_attributes.industry_uid');
      }
    }, 'reformat industry_product_attributes.system_uid');
  }
}
