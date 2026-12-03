import { StoreDatabase } from '../../../types';
import { generateStoreDbId } from '../../../utils/idGenerator';
import { ensureStoreDatabaseSchema } from '../../database/migrations';
import { ensureFullSeedSchema } from '../../database/seedManifest';
import {
  tableHasRows,
  createZeroInsertedCounts,
  seedTenantsTable,
  seedCoreLookupTables
} from './seedNeonLookupHelpers';
import { seedContentMediaLocalizationAudit } from './seedNeonContentHelpers';
import { seedCommercialDomainTables } from './seedNeonCommerceHelpers';

export interface SeedNeonOptions {
  force?: boolean;
  schemaUpToDate?: boolean;
}

export interface SeedNeonResult {
  skipped: boolean;
  reason?: string;
  insertedCounts: Record<string, number>;
}

async function seedLookupAndConfigTables(
  neonSql: any,
  freshSeed: StoreDatabase,
  onlyIfEmpty: boolean
): Promise<Partial<Record<string, number>>> {
  const coreCounts = await seedCoreLookupTables(neonSql, freshSeed, onlyIfEmpty);
  const contentCounts = await seedContentMediaLocalizationAudit(neonSql, freshSeed, onlyIfEmpty);
  return { ...coreCounts, ...contentCounts };
}

/**
 * Populates PostgreSQL relational tables idempotently across ALL 11 SQL seed domains
 * in strict parent-before-child foreign-key order.
 * Unless `options.force === true` (used exclusively by explicit DB restore/import),
 * existing tables with data are never truncated and existing rows are never overwritten (`ON CONFLICT DO NOTHING`).
 */
export async function seedNeonRelationalTables(
  neonSql: any,
  freshSeed: StoreDatabase,
  options: SeedNeonOptions = {}
): Promise<SeedNeonResult> {
  const insertedCounts = createZeroInsertedCounts();

  try {
    const force = Boolean(options.force);

    if (force) {
      await ensureFullSeedSchema(neonSql);
      try {
        await neonSql`
          TRUNCATE TABLE
            payment_audit_logs,
            payments,
            shipments,
            referral_tracking,
            promotion_events,
            referral_promoters,
            coupons,
            orders,
            customers,
            products,
            industry_product_attributes,
            industries,
            categories,
            staff,
            districts,
            couriers,
            pickup_locations,
            feature_flags,
            tenant_provider_configs,
            site_templates,
            media_assets,
            glossary,
            translation_glossary,
            static_translations,
            translation_memory,
            audit_logs,
            store_database
          CASCADE
        `;
      } catch {
        await neonSql`TRUNCATE TABLE coupons, referral_promoters, promotion_events, referral_tracking, categories, products, orders, customers, staff, pickup_locations, audit_logs, glossary, store_database CASCADE`;
      }
    } else {
      let hasProducts = false;
      let hasCategories = false;
      let hasOrders = false;
      let hasCustomers = false;
      let hasTenants = false;
      let hasSiteTemplates = false;

      if (typeof neonSql.transaction === 'function') {
        try {
          const [pRows, cRows, oRows, cuRows, tRows, stRows] = await neonSql.transaction(
            (txn: any) => [
              txn`SELECT 1 FROM products LIMIT 1`,
              txn`SELECT 1 FROM categories LIMIT 1`,
              txn`SELECT 1 FROM orders LIMIT 1`,
              txn`SELECT 1 FROM customers LIMIT 1`,
              txn`SELECT 1 FROM tenants LIMIT 1`,
              txn`SELECT 1 FROM site_templates LIMIT 1`
            ],
            { readOnly: true }
          );
          hasProducts = Array.isArray(pRows) && pRows.length > 0;
          hasCategories = Array.isArray(cRows) && cRows.length > 0;
          hasOrders = Array.isArray(oRows) && oRows.length > 0;
          hasCustomers = Array.isArray(cuRows) && cuRows.length > 0;
          hasTenants = Array.isArray(tRows) && tRows.length > 0;
          hasSiteTemplates = Array.isArray(stRows) && stRows.length > 0;
        } catch {
          [hasProducts, hasCategories, hasOrders, hasCustomers] = await Promise.all([
            tableHasRows(neonSql, 'products'),
            tableHasRows(neonSql, 'categories'),
            tableHasRows(neonSql, 'orders'),
            tableHasRows(neonSql, 'customers')
          ]);
        }
      } else {
        [hasProducts, hasCategories, hasOrders, hasCustomers] = await Promise.all([
          tableHasRows(neonSql, 'products'),
          tableHasRows(neonSql, 'categories'),
          tableHasRows(neonSql, 'orders'),
          tableHasRows(neonSql, 'customers')
        ]);
      }

      if (hasProducts && hasCategories && (hasOrders || hasCustomers)) {
        if (options.schemaUpToDate && hasTenants && hasSiteTemplates) {
          return {
            skipped: true,
            reason: 'Relational tables are already populated with data. Skipping repetitive seed.',
            insertedCounts
          };
        }
        await ensureFullSeedSchema(neonSql);
        await seedTenantsTable(neonSql, freshSeed);
        await seedLookupAndConfigTables(neonSql, freshSeed, true);

        return {
          skipped: true,
          reason: 'Relational tables are already populated with data. Skipping repetitive seed.',
          insertedCounts
        };
      }

      await ensureFullSeedSchema(neonSql);
    }

    // 1. store_database baseline snapshot
    try {
      if (force) {
        await neonSql`
          INSERT INTO store_database (id, store_key, data, updated_at)
          VALUES (${generateStoreDbId()}, 'default', ${JSON.stringify(freshSeed)}, CURRENT_TIMESTAMP)
          ON CONFLICT (store_key) DO UPDATE SET id = COALESCE(store_database.id, EXCLUDED.id), data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP
        `;
      } else {
        await neonSql`
          INSERT INTO store_database (id, store_key, data, updated_at)
          VALUES (${generateStoreDbId()}, 'default', ${JSON.stringify(freshSeed)}, CURRENT_TIMESTAMP)
          ON CONFLICT (store_key) DO NOTHING
        `;
      }
    } catch (sdbErr: any) {
      if (sdbErr.message && (sdbErr.message.includes('store_key') || sdbErr.message.includes('store_database'))) {
        await ensureStoreDatabaseSchema(neonSql);
        try {
          await neonSql`
            INSERT INTO store_database (id, store_key, data, updated_at)
            VALUES (${generateStoreDbId()}, 'default', ${JSON.stringify(freshSeed)}, CURRENT_TIMESTAMP)
            ON CONFLICT (store_key) DO NOTHING
          `;
        } catch {}
      }
    }

    // 2. Parent Tenant records (03_merchant_seed.sql) — MUST precede all tenant-bound FKs
    insertedCounts.tenants = await seedTenantsTable(neonSql, freshSeed);

    // 3. Lookup, System Configuration, Feature Flags, Provider Configs, Staff, Industries, Content, Media, Localization & Audit
    const auxCounts = await seedLookupAndConfigTables(neonSql, freshSeed, false);
    for (const [k, v] of Object.entries(auxCounts)) {
      if (typeof v === 'number') insertedCounts[k] = v;
    }

    // 4-10. Categories, Products, Customers, Orders, Payments, Shipments, Audit Logs & Promotions
    await seedCommercialDomainTables(neonSql, freshSeed, insertedCounts);

    return { skipped: false, insertedCounts };
  } catch (dbErr: any) {
    console.error('[Ceylon Organics] Relational database seeding failed:', dbErr.message);
    return { skipped: false, reason: dbErr.message, insertedCounts };
  }
}
