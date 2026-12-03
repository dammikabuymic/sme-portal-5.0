import {
  CANONICAL_DEFAULT_TENANT_ID,
  CANONICAL_SYSTEM_TENANT_ID,
  ID_PREFIX,
  generateDeterministicSystemId,
  isValidStandardSystemId,
  resolveCanonicalTenantId
} from '../../../../utils/idGenerator';
import type { Migration029Utils } from './shared';

export async function runPhase1Tenants(sql: any, utils: Migration029Utils): Promise<boolean> {
  const { tableExists, columnExists, safeExec } = utils;
  const hasTenants = await tableExists('tenants');
  if (!hasTenants) return false;

  await safeExec(async () => {
    const hasTenantStatus = await columnExists('tenants', 'status');
    const hasTrialEndsAt = await columnExists('tenants', 'trial_ends_at');
    const defaultTrialEndsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const insertTenantIfMissing = async (uid: string, tid: string, name: string, planType: string) => {
      if (hasTenantStatus && hasTrialEndsAt) {
        await sql`
          INSERT INTO tenants (system_uid, id, name, plan_type, status, trial_ends_at)
          VALUES (${uid}, ${tid}, ${name}, ${planType}, 'active', ${defaultTrialEndsAt})
          ON CONFLICT (id) DO NOTHING;
        `;
      } else if (hasTrialEndsAt) {
        await sql`
          INSERT INTO tenants (system_uid, id, name, plan_type, trial_ends_at)
          VALUES (${uid}, ${tid}, ${name}, ${planType}, ${defaultTrialEndsAt})
          ON CONFLICT (id) DO NOTHING;
        `;
      } else if (hasTenantStatus) {
        await sql`
          INSERT INTO tenants (system_uid, id, name, plan_type, status)
          VALUES (${uid}, ${tid}, ${name}, ${planType}, 'active')
          ON CONFLICT (id) DO NOTHING;
        `;
      } else {
        await sql`
          INSERT INTO tenants (system_uid, id, name, plan_type)
          VALUES (${uid}, ${tid}, ${name}, ${planType})
          ON CONFLICT (id) DO NOTHING;
        `;
      }
    };

    await insertTenantIfMissing(CANONICAL_SYSTEM_TENANT_ID, CANONICAL_SYSTEM_TENANT_ID, 'Platform System Master', 'enterprise');
    await insertTenantIfMissing(CANONICAL_DEFAULT_TENANT_ID, CANONICAL_DEFAULT_TENANT_ID, 'Ceylon Organics Store', 'free_trial');

    const collectTenantRefs = async (tbl: string) => {
      if (!(await tableExists(tbl)) || !(await columnExists(tbl, 'tenant_id'))) return;
      const distinctRows =
        tbl === 'users' ? await sql`SELECT DISTINCT tenant_id FROM users WHERE tenant_id IS NOT NULL;`
        : tbl === 'staff' ? await sql`SELECT DISTINCT tenant_id FROM staff WHERE tenant_id IS NOT NULL;`
        : tbl === 'districts' ? await sql`SELECT DISTINCT tenant_id FROM districts WHERE tenant_id IS NOT NULL;`
        : tbl === 'couriers' ? await sql`SELECT DISTINCT tenant_id FROM couriers WHERE tenant_id IS NOT NULL;`
        : tbl === 'pickup_locations' ? await sql`SELECT DISTINCT tenant_id FROM pickup_locations WHERE tenant_id IS NOT NULL;`
        : tbl === 'feature_flags' ? await sql`SELECT DISTINCT tenant_id FROM feature_flags WHERE tenant_id IS NOT NULL;`
        : tbl === 'store_config' ? await sql`SELECT DISTINCT tenant_id FROM store_config WHERE tenant_id IS NOT NULL;`
        : tbl === 'categories' ? await sql`SELECT DISTINCT tenant_id FROM categories WHERE tenant_id IS NOT NULL;`
        : tbl === 'products' ? await sql`SELECT DISTINCT tenant_id FROM products WHERE tenant_id IS NOT NULL;`
        : tbl === 'customers' ? await sql`SELECT DISTINCT tenant_id FROM customers WHERE tenant_id IS NOT NULL;`
        : tbl === 'orders' ? await sql`SELECT DISTINCT tenant_id FROM orders WHERE tenant_id IS NOT NULL;`
        : tbl === 'coupons' ? await sql`SELECT DISTINCT tenant_id FROM coupons WHERE tenant_id IS NOT NULL;`
        : tbl === 'referral_promoters' ? await sql`SELECT DISTINCT tenant_id FROM referral_promoters WHERE tenant_id IS NOT NULL;`
        : tbl === 'promotion_events' ? await sql`SELECT DISTINCT tenant_id FROM promotion_events WHERE tenant_id IS NOT NULL;`
        : tbl === 'media_assets' ? await sql`SELECT DISTINCT tenant_id FROM media_assets WHERE tenant_id IS NOT NULL;`
        : tbl === 'cms_localized_content' ? await sql`SELECT DISTINCT tenant_id FROM cms_localized_content WHERE tenant_id IS NOT NULL;`
        : tbl === 'audit_logs' ? await sql`SELECT DISTINCT tenant_id FROM audit_logs WHERE tenant_id IS NOT NULL;`
        : tbl === 'payments' ? await sql`SELECT DISTINCT tenant_id FROM payments WHERE tenant_id IS NOT NULL;`
        : tbl === 'shipments' ? await sql`SELECT DISTINCT tenant_id FROM shipments WHERE tenant_id IS NOT NULL;`
        : tbl === 'payment_audit_logs' ? await sql`SELECT DISTINCT tenant_id FROM payment_audit_logs WHERE tenant_id IS NOT NULL;`
        : tbl === 'inventory_reservations' ? await sql`SELECT DISTINCT tenant_id FROM inventory_reservations WHERE tenant_id IS NOT NULL;`
        : tbl === 'industry_seed_batches' ? await sql`SELECT DISTINCT tenant_id FROM industry_seed_batches WHERE tenant_id IS NOT NULL;`
        : tbl === 'return_requests' ? await sql`SELECT DISTINCT tenant_id FROM return_requests WHERE tenant_id IS NOT NULL;`
        : tbl === 'defective_stock_logs' ? await sql`SELECT DISTINCT tenant_id FROM defective_stock_logs WHERE tenant_id IS NOT NULL;`
        : tbl === 'contact_inquiries' ? await sql`SELECT DISTINCT tenant_id FROM contact_inquiries WHERE tenant_id IS NOT NULL;`
        : tbl === 'idempotency_keys' ? await sql`SELECT DISTINCT tenant_id FROM idempotency_keys WHERE tenant_id IS NOT NULL;`
        : tbl === 'tenant_provider_configs' ? await sql`SELECT DISTINCT tenant_id FROM tenant_provider_configs WHERE tenant_id IS NOT NULL;`
        : [];
      for (const row of distinctRows || []) {
        const rawTid = String(row?.tenant_id || '').trim();
        if (!rawTid) continue;
        const resolved = resolveCanonicalTenantId(rawTid);
        if (resolved === CANONICAL_SYSTEM_TENANT_ID || resolved === CANONICAL_DEFAULT_TENANT_ID) continue;
        const uid = isValidStandardSystemId(resolved, ID_PREFIX.TENANT)
          ? resolved
          : generateDeterministicSystemId(ID_PREFIX.TENANT, resolved);
        await insertTenantIfMissing(uid, resolved, `Tenant (${resolved})`, 'free_trial');
      }
    };
    for (const t of [
      'users', 'staff', 'districts', 'couriers', 'pickup_locations', 'feature_flags',
      'store_config', 'categories', 'products', 'customers', 'orders', 'coupons',
      'referral_promoters', 'promotion_events', 'media_assets', 'cms_localized_content',
      'audit_logs', 'payments', 'shipments', 'payment_audit_logs', 'inventory_reservations',
      'industry_seed_batches', 'return_requests', 'defective_stock_logs', 'contact_inquiries',
      'idempotency_keys', 'tenant_provider_configs'
    ]) {
      await collectTenantRefs(t);
    }

    const tRows = await sql`SELECT id, name, system_uid FROM tenants;`;
    for (const tr of tRows || []) {
      const tid = String(tr?.id || '');
      if (!tid) continue;
      const expectedUid = tid === CANONICAL_SYSTEM_TENANT_ID
        ? CANONICAL_SYSTEM_TENANT_ID
        : tid === CANONICAL_DEFAULT_TENANT_ID
          ? CANONICAL_DEFAULT_TENANT_ID
          : (isValidStandardSystemId(tid, ID_PREFIX.TENANT)
              ? tid
              : generateDeterministicSystemId(ID_PREFIX.TENANT, tid, tr.name));
      if (!tr.system_uid || !isValidStandardSystemId(String(tr.system_uid), ID_PREFIX.TENANT) || tr.system_uid !== expectedUid) {
        await sql`UPDATE tenants SET system_uid = ${expectedUid} WHERE id = ${tid};`;
      }
    }
  }, 'canonicalize tenants');

  const legacySystemIds = ['system', 'TNT-00000000-0000-4000-8000-000000000001'];
  const legacyDefaultIds = ['default-tenant', 'default', 'TNT-00000000-0000-4000-8000-000000000002'];

  const remapTenantColumn = async (tbl: string) => {
    if (!(await tableExists(tbl)) || !(await columnExists(tbl, 'tenant_id'))) return;
    await safeExec(async () => {
      if (tbl === 'users') {
        await sql`UPDATE users SET tenant_id = ${CANONICAL_SYSTEM_TENANT_ID} WHERE tenant_id = ANY(${legacySystemIds});`;
        await sql`UPDATE users SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'staff') {
        await sql`UPDATE staff SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'districts') {
        await sql`UPDATE districts SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'couriers') {
        await sql`UPDATE couriers SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'pickup_locations') {
        await sql`UPDATE pickup_locations SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'feature_flags') {
        await sql`UPDATE feature_flags SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'store_config') {
        await sql`UPDATE store_config SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'categories') {
        await sql`UPDATE categories SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'products') {
        await sql`UPDATE products SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'customers') {
        await sql`UPDATE customers SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'orders') {
        await sql`UPDATE orders SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'coupons') {
        await sql`UPDATE coupons SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'referral_promoters') {
        await sql`UPDATE referral_promoters SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'promotion_events') {
        await sql`UPDATE promotion_events SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'media_assets') {
        await sql`UPDATE media_assets SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'cms_localized_content') {
        await sql`UPDATE cms_localized_content SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'audit_logs') {
        await sql`UPDATE audit_logs SET tenant_id = ${CANONICAL_SYSTEM_TENANT_ID} WHERE tenant_id = ANY(${legacySystemIds});`;
        await sql`UPDATE audit_logs SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'payments') {
        await sql`UPDATE payments SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'shipments') {
        await sql`UPDATE shipments SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'payment_audit_logs') {
        await sql`UPDATE payment_audit_logs SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'inventory_reservations') {
        await sql`UPDATE inventory_reservations SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'industry_seed_batches') {
        await sql`UPDATE industry_seed_batches SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'return_requests') {
        await sql`UPDATE return_requests SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'defective_stock_logs') {
        await sql`UPDATE defective_stock_logs SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'contact_inquiries') {
        await sql`UPDATE contact_inquiries SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'idempotency_keys') {
        await sql`UPDATE idempotency_keys SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE tenant_id = ANY(${legacyDefaultIds});`;
      } else if (tbl === 'tenant_provider_configs') {
        const rows = await sql`SELECT id, tenant_id, provider_id, environment FROM tenant_provider_configs WHERE tenant_id = ANY(${legacyDefaultIds});`;
        for (const r of rows || []) {
          const dup = await sql`
            SELECT id FROM tenant_provider_configs
            WHERE tenant_id = ${CANONICAL_DEFAULT_TENANT_ID}
              AND provider_id = ${r.provider_id}
              AND environment = ${r.environment}
            LIMIT 1;
          `;
          if (dup && dup.length > 0) {
            await sql`DELETE FROM tenant_provider_configs WHERE id = ${r.id};`;
          } else {
            await sql`UPDATE tenant_provider_configs SET tenant_id = ${CANONICAL_DEFAULT_TENANT_ID} WHERE id = ${r.id};`;
          }
        }
      }
    }, `remap ${tbl}.tenant_id`);
  };

  for (const tbl of [
    'users', 'staff', 'districts', 'couriers', 'pickup_locations', 'feature_flags',
    'store_config', 'categories', 'products', 'customers', 'orders', 'coupons', 'referral_promoters',
    'promotion_events', 'media_assets', 'cms_localized_content', 'audit_logs',
    'payments', 'shipments', 'payment_audit_logs', 'inventory_reservations', 'industry_seed_batches',
    'return_requests', 'defective_stock_logs', 'contact_inquiries', 'idempotency_keys',
    'tenant_provider_configs'
  ]) {
    await remapTenantColumn(tbl);
  }

  await safeExec(async () => {
    await sql`
      DELETE FROM tenants
      WHERE id = ANY(${[...legacySystemIds, ...legacyDefaultIds]});
    `;
  }, 'remove superseded legacy tenant alias rows');

  return true;
}
