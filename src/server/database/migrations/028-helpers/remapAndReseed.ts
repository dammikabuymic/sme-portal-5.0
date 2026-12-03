import { INDUSTRY_PROFILES, getIndustryContentDefaults } from '../../../../data/industryProfiles';
import {
  generateIndustryCategories,
  generateIndustryProducts,
  generateIndustryCoupons
} from '../../../../utils/industry/industrySeedHelpers';
import { getIndustryFooterDefaults } from '../../../../utils/industry/industryFooterDefaults';
import {
  ID_PREFIX,
  generateDeterministicSystemId,
  isValidStandardSystemId,
  normalizeCustomId
} from '../../../../utils/idGenerator';
import { CANONICAL_USER_ID_MAP, type Migration028Utils } from './shared';

export async function remap028LegacyUsersAndCustomers(sql: any, utils: Migration028Utils): Promise<void> {
  const { tableExists, safeExec } = utils;

  if (await tableExists('users')) {
    await safeExec(async () => {
      const userRows = await sql`SELECT id, email FROM users WHERE id IN ('usr-superadmin', 'usr-merchant-admin', 'usr-staff-manager', 'usr-cust-anura');`;
      for (const row of userRows || []) {
        const mapping = CANONICAL_USER_ID_MAP.find((m) => m.oldId === row.id);
        if (!mapping) continue;

        const existingTarget = await sql`SELECT id FROM users WHERE id = ${mapping.newId} LIMIT 1;`;
        if (existingTarget && existingTarget.length > 0) continue;

        let savedHistory: any[] = [];
        if (await tableExists('password_history')) {
          savedHistory = await sql`SELECT id, password_hash, created_at FROM password_history WHERE user_id = ${mapping.oldId};` || [];
          if (savedHistory.length > 0) {
            await sql`DELETE FROM password_history WHERE user_id = ${mapping.oldId};`;
          }
        }

        if (await tableExists('orders')) {
          await safeExec(() => sql`UPDATE orders SET user_id = ${mapping.newId} WHERE user_id = ${mapping.oldId};`, 'remap orders.user_id');
        }
        if (await tableExists('audit_logs')) {
          await safeExec(() => sql`UPDATE audit_logs SET user_id = ${mapping.newId} WHERE user_id = ${mapping.oldId};`, 'remap audit_logs.user_id');
        }
        if (await tableExists('migration_jobs')) {
          await safeExec(() => sql`UPDATE migration_jobs SET created_by = ${mapping.newId} WHERE created_by = ${mapping.oldId};`, 'remap migration_jobs.created_by');
        }
        if (await tableExists('migration_audit_logs')) {
          await safeExec(() => sql`UPDATE migration_audit_logs SET initiator_user_id = ${mapping.newId} WHERE initiator_user_id = ${mapping.oldId};`, 'remap migration_audit_logs.initiator_user_id');
        }

        await sql`UPDATE users SET id = ${mapping.newId}, updated_at = CURRENT_TIMESTAMP WHERE id = ${mapping.oldId};`;

        for (const h of savedHistory) {
          const histId = isValidStandardSystemId(h.id, ID_PREFIX.PASSWORD_HISTORY)
            ? h.id
            : generateDeterministicSystemId(ID_PREFIX.PASSWORD_HISTORY, `${mapping.newId}:${h.id}`);
          await sql`
            INSERT INTO password_history (id, user_id, password_hash, created_at)
            VALUES (${histId}, ${mapping.newId}, ${h.password_hash}, ${h.created_at || new Date()})
            ON CONFLICT (id) DO NOTHING;
          `;
        }
      }
    }, 'remap legacy iam users');
  }

  if (await tableExists('customers')) {
    await safeExec(async () => {
      const custRows = await sql`SELECT id FROM customers WHERE id = 'usr-cust-anura' LIMIT 1;`;
      if (custRows && custRows.length > 0) {
        const targetId = 'CST-00000000-0000-4000-8000-000000000004';
        const targetExists = await sql`SELECT id FROM customers WHERE id = ${targetId} LIMIT 1;`;
        if (!targetExists || targetExists.length === 0) {
          if (await tableExists('referral_tracking')) {
            await safeExec(() => sql`UPDATE referral_tracking SET customer_id = ${targetId} WHERE customer_id = 'usr-cust-anura';`, 'remap referral_tracking.customer_id');
          }
          await sql`UPDATE customers SET id = ${targetId} WHERE id = 'usr-cust-anura';`;
        }
      }
    }, 'remap legacy customer usr-cust-anura');
  }
}

export async function remigrate028IndustryTemplates(sql: any, utils: Migration028Utils): Promise<void> {
  const { tableExists, safeExec } = utils;

  if (await tableExists('industry_seed_templates')) {
    await safeExec(async () => {
      const existingTmpls = await sql`SELECT id, version FROM industry_seed_templates;`;
      const tmplVersionMap = new Map<string, string>(
        (existingTmpls || []).map((r: any) => [String(r.id), String(r.version || '1.0.0')])
      );

      for (const profile of Object.values(INDUSTRY_PROFILES)) {
        if (!profile || !profile.id) continue;
        const templateUid = generateDeterministicSystemId(ID_PREFIX.INDUSTRY_TEMPLATE, profile.id);
        const currentVer = tmplVersionMap.get(profile.id);
        if (currentVer === '1.2.0') {
          await sql`
            UPDATE industry_seed_templates
            SET system_uid = COALESCE(system_uid, ${templateUid})
            WHERE id = ${profile.id} AND system_uid IS NULL;
          `;
          continue;
        }

        const categories = generateIndustryCategories(profile);
        const products = generateIndustryProducts(profile, categories);
        const coupons = generateIndustryCoupons(profile);
        const defaults = getIndustryContentDefaults(profile.id as any);
        const footerDefaults = getIndustryFooterDefaults(profile.id, defaults.title, defaults.trustPillars);
        const mergedDefaults = { ...defaults, ...footerDefaults };

        await sql`
          INSERT INTO industry_seed_templates (
            system_uid, id, group_id, name, description, icon_name, default_unit,
            workflow_type, pricing_model, inventory_model, shipping_workflow,
            hero_badge, hero_slogan, hero_subtext, sample_categories,
            sample_products, sample_coupons, attributes, content_defaults,
            version, updated_at
          ) VALUES (
            ${templateUid},
            ${profile.id},
            ${profile.group || 'general'},
            ${JSON.stringify(profile.name)},
            ${JSON.stringify(profile.description || {})},
            ${profile.iconName || 'ShoppingBag'},
            ${profile.defaultUnit || 'Unit'},
            ${profile.workflowType || 'ecommerce'},
            ${profile.pricingModel || 'unit_based'},
            ${profile.inventoryModel || 'tracked_stock'},
            ${profile.shippingOrBookingWorkflow || 'standard_courier'},
            ${JSON.stringify(profile.heroBadge || {})},
            ${JSON.stringify(profile.heroSlogan || {})},
            ${JSON.stringify(profile.heroSubtext || {})},
            ${JSON.stringify(categories)},
            ${JSON.stringify(products)},
            ${JSON.stringify(coupons)},
            ${JSON.stringify(profile.attributes || [])},
            ${JSON.stringify(mergedDefaults)},
            '1.2.0',
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (id) DO UPDATE SET
            system_uid = COALESCE(industry_seed_templates.system_uid, EXCLUDED.system_uid),
            sample_categories = EXCLUDED.sample_categories,
            sample_products = EXCLUDED.sample_products,
            sample_coupons = EXCLUDED.sample_coupons,
            version = '1.2.0',
            updated_at = CURRENT_TIMESTAMP;
        `;
      }
    }, 'remigrate industry_seed_templates');
  }
}

export async function remap028LegacyRecordsAndSequences(sql: any, utils: Migration028Utils): Promise<void> {
  const { tableExists, safeExec } = utils;

  if (await tableExists('coupons')) {
    await safeExec(async () => {
      const legacyCoupons = await sql`
        SELECT id, tenant_id, code, custom_id
        FROM coupons
        WHERE id !~ '^[A-Z0-9]{2,8}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
      `;
      for (const c of legacyCoupons || []) {
        if (!c?.id) continue;
        const oldId = String(c.id);
        const tenantId = String(c.tenant_id || 'default-tenant');
        const newId = generateDeterministicSystemId(ID_PREFIX.COUPON, `${tenantId}:${oldId}`);
        const targetExists = await sql`SELECT id FROM coupons WHERE id = ${newId} LIMIT 1;`;
        if (targetExists && targetExists.length > 0) continue;

        const customId = c.custom_id || normalizeCustomId(c.code) || normalizeCustomId(oldId) || null;
        await sql`
          UPDATE coupons
          SET id = ${newId},
              custom_id = COALESCE(custom_id, ${customId}),
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${oldId};
        `;
      }
    }, 'remap legacy coupons');
  }

  if (await tableExists('glossary')) {
    await safeExec(async () => {
      const legacyGlossary = await sql`
        SELECT id, term
        FROM glossary
        WHERE id IS NULL OR id !~ '^[A-Z0-9]{2,8}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
      `;
      for (const g of legacyGlossary || []) {
        const oldId = g?.id ? String(g.id) : '';
        const seedKey = oldId || String(g?.term || 'term');
        const newId = generateDeterministicSystemId(ID_PREFIX.GLOSSARY, seedKey);
        if (!oldId) continue;
        const targetExists = await sql`SELECT id FROM glossary WHERE id = ${newId} LIMIT 1;`;
        if (targetExists && targetExists.length > 0) continue;
        await sql`UPDATE glossary SET id = ${newId} WHERE id = ${oldId};`;
      }
    }, 'remap legacy glossary');
  }

  if (await tableExists('categories') && await tableExists('products')) {
    await safeExec(async () => {
      const legacySampleCats = await sql`
        SELECT id, tenant_id, seed_industry_id, seed_identifier, custom_id
        FROM categories
        WHERE COALESCE(is_sample_seed, FALSE) = TRUE
          AND COALESCE(is_customized, FALSE) = FALSE
          AND id !~ '^[A-Z0-9]{2,8}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
      `;
      for (const cat of legacySampleCats || []) {
        if (!cat?.id) continue;
        const oldCatId = String(cat.id);
        const tenantId = String(cat.tenant_id || 'default-tenant');
        const newCatId = generateDeterministicSystemId(ID_PREFIX.CATEGORY, `${tenantId}:${cat.seed_industry_id || 'sample'}:${oldCatId}`);
        const targetExists = await sql`SELECT id FROM categories WHERE id = ${newCatId} LIMIT 1;`;
        if (targetExists && targetExists.length > 0) continue;

        const customCatId = cat.custom_id || normalizeCustomId(oldCatId) || null;
        await sql`
          UPDATE categories
          SET id = ${newCatId},
              seed_identifier = COALESCE(seed_identifier, ${oldCatId}),
              custom_id = COALESCE(custom_id, ${customCatId})
          WHERE id = ${oldCatId};
        `;
        await sql`
          UPDATE products
          SET category_id = ${newCatId}
          WHERE category_id = ${oldCatId} AND tenant_id = ${tenantId};
        `;
      }

      const legacySampleProds = await sql`
        SELECT id, tenant_id, seed_industry_id, seed_identifier, sku, custom_id
        FROM products
        WHERE COALESCE(is_sample_seed, FALSE) = TRUE
          AND COALESCE(is_customized, FALSE) = FALSE
          AND id !~ '^[A-Z0-9]{2,8}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
      `;
      for (const prod of legacySampleProds || []) {
        if (!prod?.id) continue;
        const oldProdId = String(prod.id);
        const tenantId = String(prod.tenant_id || 'default-tenant');
        const newProdId = generateDeterministicSystemId(ID_PREFIX.PRODUCT, `${tenantId}:${prod.seed_industry_id || 'sample'}:${oldProdId}`);
        const targetExists = await sql`SELECT id FROM products WHERE id = ${newProdId} LIMIT 1;`;
        if (targetExists && targetExists.length > 0) continue;

        const customProdId = prod.custom_id || normalizeCustomId(prod.sku) || normalizeCustomId(oldProdId) || null;
        if (await tableExists('inventory_reservations')) {
          await safeExec(() => sql`UPDATE inventory_reservations SET product_id = ${newProdId} WHERE product_id = ${oldProdId} AND tenant_id = ${tenantId};`, 'remap inventory_reservations.product_id');
        }
        if (await tableExists('defective_stock_logs')) {
          await safeExec(() => sql`UPDATE defective_stock_logs SET product_id = ${newProdId} WHERE product_id = ${oldProdId} AND tenant_id = ${tenantId};`, 'remap defective_stock_logs.product_id');
        }
        await sql`
          UPDATE products
          SET id = ${newProdId},
              seed_identifier = COALESCE(seed_identifier, ${oldProdId}),
              custom_id = COALESCE(custom_id, ${customProdId})
          WHERE id = ${oldProdId};
        `;
      }
    }, 'remap legacy sample categories & products');
  }

  const serialTables = [
    'feature_flags',
    'tenant_provider_configs',
    'payments',
    'payment_audit_logs',
    'webhook_events',
    'inventory_reservations',
    'shipments',
    'schema_migrations'
  ];
  for (const tbl of serialTables) {
    if (await tableExists(tbl)) {
      await safeExec(async () => {
        if (tbl === 'feature_flags') {
          await sql`SELECT setval(pg_get_serial_sequence('feature_flags', 'id'), COALESCE((SELECT MAX(id) FROM feature_flags), 1), true);`;
        } else if (tbl === 'tenant_provider_configs') {
          await sql`SELECT setval(pg_get_serial_sequence('tenant_provider_configs', 'id'), COALESCE((SELECT MAX(id) FROM tenant_provider_configs), 1), true);`;
        } else if (tbl === 'payments') {
          await sql`SELECT setval(pg_get_serial_sequence('payments', 'id'), COALESCE((SELECT MAX(id) FROM payments), 1), true);`;
        } else if (tbl === 'payment_audit_logs') {
          await sql`SELECT setval(pg_get_serial_sequence('payment_audit_logs', 'id'), COALESCE((SELECT MAX(id) FROM payment_audit_logs), 1), true);`;
        } else if (tbl === 'webhook_events') {
          await sql`SELECT setval(pg_get_serial_sequence('webhook_events', 'id'), COALESCE((SELECT MAX(id) FROM webhook_events), 1), true);`;
        } else if (tbl === 'inventory_reservations') {
          await sql`SELECT setval(pg_get_serial_sequence('inventory_reservations', 'id'), COALESCE((SELECT MAX(id) FROM inventory_reservations), 1), true);`;
        } else if (tbl === 'shipments') {
          await sql`SELECT setval(pg_get_serial_sequence('shipments', 'id'), COALESCE((SELECT MAX(id) FROM shipments), 1), true);`;
        } else if (tbl === 'schema_migrations') {
          await sql`SELECT setval(pg_get_serial_sequence('schema_migrations', 'id'), COALESCE((SELECT MAX(id) FROM schema_migrations), 1), true);`;
        }
      }, `setval ${tbl}`);
    }
  }
}
