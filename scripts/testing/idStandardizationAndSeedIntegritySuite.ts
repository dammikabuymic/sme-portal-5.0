import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import { getDefaultTenant, updateTenantRecord } from '../../src/server/middleware/tenantGuard';
import { runMigrations, REQUIRED_SCHEMA_VERSION } from '../../src/server/database/migrations';
import { migration027StandardizeIdsCustomIdsAndUserCleanup } from '../../src/server/database/migrations/027_standardize_ids_custom_ids_and_user_cleanup';
import { migration028StandardizeRemainingTableIdsAndRemigrateSeeds } from '../../src/server/database/migrations/028_standardize_remaining_table_ids_and_remigrate_seeds';
import { migration029ReformatLogicalTableIdsAndRebindFks } from '../../src/server/database/migrations/029_reformat_logical_table_ids_and_rebind_fks';
import { seedNeonRelationalTables } from '../../src/server/modules/database/seedNeonRelational';
import { ALL_SQL_SEEDED_TABLES } from '../../src/server/database/seedManifest';
import { getCategoryCache, setCategoryCache, invalidateCategoryCache } from '../../src/server/core/categoryCache';
import { OrderRepository } from '../../src/server/database/repositories/orderRepository';
import { CustomerRepository } from '../../src/server/database/repositories/customerRepository';
import { readDatabase, writeDatabase } from '../../src/server/kernel';
import { INITIAL_DATABASE } from '../../src/data';
import { INDUSTRY_PROFILES } from '../../src/data/industryProfiles';
import {
  generateIndustryCategories,
  generateIndustryProducts,
  generateIndustryCoupons,
  generateIndustryGlossary
} from '../../src/utils/industry/industrySeedHelpers';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  CANONICAL_SYSTEM_TENANT_ID,
  ID_PREFIX,
  generateDeterministicSystemId,
  generateRawUuid,
  generateProductId,
  generateVariantId,
  generateVariantCategoryId,
  generateAttributeId,
  generateCategoryId,
  generateOrderId,
  generateUserId,
  generateCustomerId,
  generateStaffId,
  generateCouponId,
  generatePromoterId,
  generatePromotionEventId,
  generateReferralTrackId,
  generateInquiryId,
  generateReturnId,
  generateAuditLogId,
  generateDefectiveLogId,
  generatePasswordHistoryId,
  generateSeedBatchId,
  generateUpgradeRequestId,
  generateMediaId,
  generateGlossaryId,
  generateDistrictId,
  generateCourierId,
  generatePickupId,
  generateBankId,
  generateNotificationId,
  generateSubscriberId,
  generateCampaignId,
  generateMigrationJobId,
  generateMigrationAuditId,
  generateBackupId,
  generateQueueId,
  generateCmsId,
  generateAdjustmentId,
  generateCtsId,
  generateSlideId,
  generateEventId,
  generateFeatureFlagId,
  generateConfigId,
  generateTemplateId,
  generateIndustryUid,
  generateIndustryTemplateUid,
  generateTenantUid,
  generateTenantProviderConfigId,
  generateTranslationGlossaryId,
  generateTranslationCacheId,
  generateStaticTranslationId,
  generateTranslationMemoryId,
  generatePaymentId,
  generateShipmentId,
  generateReservationId,
  generatePaymentAuditId,
  generateWebhookEventId,
  generateIdempotencyUid,
  generateRateLimitUid,
  generateReviewId,
  generateRequestId,
  generateTokenId,
  normalizeCustomId,
  isDuplicateCustomId,
  isValidStandardSystemId,
  resolveCanonicalTenantId
} from '../../src/utils/idGenerator';
import { createDisposablePostgresHarness } from './migration/disposablePostgresHarness';
import { withRegressionNeon } from './helpers/regressionNeonMock';

function createSpyPostgresHarness(options: {
  initialTables?: Record<string, any[]>;
  existingColumns?: Set<string>;
  existingIndexes?: Set<string>;
  existingTables?: Set<string>;
  existingConstraints?: Set<string>;
} = {}) {
  const base = createDisposablePostgresHarness(options.initialTables || {});
  const capturedQueries: Array<{ sql: string; params: any[] }> = [];

  const spy: any = async (strings: TemplateStringsArray | string, ...values: any[]) => {
    if (typeof strings === 'string') {
      return spy.query(strings, values[0] || []);
    }
    const query = strings.reduce((prev, curr, i) => prev + '$' + i + curr);
    return spy.query(query, values);
  };

  spy.query = async (sqlText: string, params: any[] = []) => {
    const trimmed = sqlText.trim();
    capturedQueries.push({ sql: trimmed, params });

    if (trimmed.includes('information_schema.columns')) {
      const tName = String(params[0] || '').toLowerCase();
      const cName = String(params[1] || '').toLowerCase();
      if (options.existingColumns && options.existingColumns.has(`${tName}.${cName}`)) {
        return [{ exists: 1 }];
      }
      return [];
    }

    if (trimmed.includes('pg_indexes')) {
      const idxName = String(params[0] || '').toLowerCase();
      if (options.existingIndexes && options.existingIndexes.has(idxName)) {
        return [{ exists: 1 }];
      }
      return [];
    }

    if (trimmed.includes('pg_constraint')) {
      const conName = String(params[0] || '').toLowerCase();
      if (options.existingConstraints && options.existingConstraints.has(conName)) {
        return [{ exists: 1 }];
      }
      return [];
    }

    if (trimmed.includes('information_schema.tables') && trimmed.includes('LIMIT 1')) {
      const tName = String(params[0] || '').toLowerCase();
      if (options.existingTables) {
        return options.existingTables.has(tName) ? [{ exists: 1 }] : [];
      }
      return base._tableData.has(tName) ? [{ exists: 1 }] : [];
    }

    if (trimmed.toUpperCase().startsWith('TRUNCATE TABLE')) {
      for (const key of base._tableData.keys()) {
        base._tableData.set(key, []);
      }
      return [];
    }

    return base.query(sqlText, params);
  };

  spy._tableData = base._tableData;
  spy._capturedQueries = capturedQueries;
  return spy;
}

const UUIDV4_REGEX = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

function splitSqlValuesList(tupleStr: string): string[] {
  const result: string[] = [];
  let current = '';
  let inString = false;
  let parenDepth = 0;

  for (let i = 0; i < tupleStr.length; i++) {
    const ch = tupleStr[i];
    if (ch === "'") {
      if (inString && tupleStr[i + 1] === "'") {
        current += "''";
        i++;
        continue;
      }
      inString = !inString;
      current += ch;
    } else if (!inString && ch === '(') {
      parenDepth++;
      current += ch;
    } else if (!inString && ch === ')') {
      parenDepth--;
      current += ch;
    } else if (!inString && parenDepth === 0 && ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) result.push(current.trim());
  return result;
}

function unquoteSqlLiteral(raw: string): string | null {
  const t = raw.trim();
  if (/^NULL$/i.test(t)) return null;
  const cleaned = t.replace(/::[a-zA-Z0-9_\[\]]+$/i, '').trim();
  if (cleaned.startsWith("'") && cleaned.endsWith("'")) {
    return cleaned.slice(1, -1).replace(/''/g, "'");
  }
  return cleaned;
}

function parseSeedInserts(sqlContent: string): Array<{ table: string; rows: Array<Record<string, string | null>> }> {
  const results: Array<{ table: string; rows: Array<Record<string, string | null>> }> = [];
  const insertStmtRegex = /INSERT INTO\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)\s*VALUES\s*([\s\S]*?)(?:ON CONFLICT|;)/gi;
  let match: RegExpExecArray | null;

  while ((match = insertStmtRegex.exec(sqlContent)) !== null) {
    const table = match[1].toLowerCase();
    const cols = match[2].split(',').map((c) => c.trim().replace(/"/g, '').toLowerCase());
    const valuesBlock = match[3];
    const parsedRows: Array<Record<string, string | null>> = [];

    let i = 0;
    while (i < valuesBlock.length) {
      if (valuesBlock[i] === '(') {
        let depth = 1;
        let inStr = false;
        let j = i + 1;
        while (j < valuesBlock.length && depth > 0) {
          const ch = valuesBlock[j];
          if (ch === "'") {
            if (inStr && valuesBlock[j + 1] === "'") {
              j += 2;
              continue;
            }
            inStr = !inStr;
          } else if (!inStr) {
            if (ch === '(') depth++;
            else if (ch === ')') depth--;
          }
          j++;
        }
        const tupleContent = valuesBlock.slice(i + 1, j - 1);
        const vals = splitSqlValuesList(tupleContent);
        if (vals.length === cols.length) {
          const rowObj: Record<string, string | null> = {};
          cols.forEach((colName, idx) => {
            rowObj[colName] = unquoteSqlLiteral(vals[idx]);
          });
          parsedRows.push(rowObj);
        }
        i = j;
      } else {
        i++;
      }
    }

    results.push({ table, rows: parsedRows });
  }

  return results;
}

export async function runIdStandardizationAndSeedIntegritySuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  await test('ID Standardization 1: All entity ID generators emit concise logical <PREFIX>-<DOMAIN>-<CODE> identifiers and reject UUIDv4 blobs', async () => {
    const generatorPairs: Array<[() => string, string]> = [
      [generateProductId, ID_PREFIX.PRODUCT],
      [generateVariantId, ID_PREFIX.VARIANT],
      [generateVariantCategoryId, ID_PREFIX.VARIANT_CATEGORY],
      [generateAttributeId, ID_PREFIX.ATTRIBUTE],
      [generateCategoryId, ID_PREFIX.CATEGORY],
      [generateOrderId, ID_PREFIX.ORDER],
      [generateUserId, ID_PREFIX.USER],
      [generateCustomerId, ID_PREFIX.CUSTOMER],
      [generateStaffId, ID_PREFIX.STAFF],
      [generateCouponId, ID_PREFIX.COUPON],
      [generatePromoterId, ID_PREFIX.PROMOTER],
      [generatePromotionEventId, ID_PREFIX.PROMOTION_EVENT],
      [generateReferralTrackId, ID_PREFIX.REFERRAL_TRACK],
      [generateInquiryId, ID_PREFIX.INQUIRY],
      [generateReturnId, ID_PREFIX.RETURN_REQUEST],
      [generateAuditLogId, ID_PREFIX.AUDIT_LOG],
      [generateDefectiveLogId, ID_PREFIX.DEFECTIVE_LOG],
      [generatePasswordHistoryId, ID_PREFIX.PASSWORD_HISTORY],
      [generateSeedBatchId, ID_PREFIX.SEED_BATCH],
      [generateUpgradeRequestId, ID_PREFIX.UPGRADE_REQUEST],
      [generateMediaId, ID_PREFIX.MEDIA],
      [generateGlossaryId, ID_PREFIX.GLOSSARY],
      [generateDistrictId, ID_PREFIX.DISTRICT],
      [generateCourierId, ID_PREFIX.COURIER],
      [generatePickupId, ID_PREFIX.PICKUP],
      [generateBankId, ID_PREFIX.BANK],
      [generateNotificationId, ID_PREFIX.NOTIFICATION],
      [generateSubscriberId, ID_PREFIX.SUBSCRIBER],
      [generateCampaignId, ID_PREFIX.CAMPAIGN],
      [generateMigrationJobId, ID_PREFIX.MIGRATION_JOB],
      [generateMigrationAuditId, ID_PREFIX.MIGRATION_AUDIT],
      [generateBackupId, ID_PREFIX.BACKUP],
      [generateQueueId, ID_PREFIX.QUEUE],
      [generateCmsId, ID_PREFIX.CMS],
      [generateAdjustmentId, ID_PREFIX.ADJUSTMENT],
      [generateCtsId, ID_PREFIX.CTS],
      [generateSlideId, ID_PREFIX.SLIDE],
      [generateEventId, ID_PREFIX.EVENT],
      [generateFeatureFlagId, ID_PREFIX.FEATURE_FLAG],
      [generateConfigId, ID_PREFIX.CONFIG],
      [generateTemplateId, ID_PREFIX.TEMPLATE],
      [generateIndustryUid, ID_PREFIX.INDUSTRY],
      [generateIndustryTemplateUid, ID_PREFIX.INDUSTRY_TEMPLATE],
      [generateTenantUid, ID_PREFIX.TENANT],
      [generateTenantProviderConfigId, ID_PREFIX.TENANT_PROVIDER_CONFIG],
      [generateTranslationGlossaryId, ID_PREFIX.TRANSLATION_GLOSSARY],
      [generateTranslationCacheId, ID_PREFIX.TRANSLATION_CACHE],
      [generateStaticTranslationId, ID_PREFIX.STATIC_TRANSLATION],
      [generateTranslationMemoryId, ID_PREFIX.TRANSLATION_MEMORY],
      [generatePaymentId, ID_PREFIX.PAYMENT],
      [generateShipmentId, ID_PREFIX.SHIPMENT],
      [generateReservationId, ID_PREFIX.RESERVATION],
      [generatePaymentAuditId, ID_PREFIX.PAYMENT_AUDIT],
      [generateWebhookEventId, ID_PREFIX.WEBHOOK_EVENT],
      [generateIdempotencyUid, ID_PREFIX.IDEMPOTENCY],
      [generateRateLimitUid, ID_PREFIX.RATE_LIMIT],
      [generateReviewId, ID_PREFIX.REVIEW],
      [generateRequestId, ID_PREFIX.REQUEST],
      [generateTokenId, ID_PREFIX.TOKEN]
    ];

    for (const [gen, expectedPrefix] of generatorPairs) {
      const id = gen();
      assert.ok(isValidStandardSystemId(id, expectedPrefix), `Generated ID '${id}' must match ${expectedPrefix}-<DOMAIN>-<CODE>`);
      assert.ok(id.length <= 28, `Generated ID '${id}' must remain concise (<= 28 chars, got ${id.length})`);
      assert.strictEqual(UUIDV4_REGEX.test(id), false, `Generated ID '${id}' must not contain UUIDv4 blobs`);
    }

    // Legacy arbitrary UUIDv4 & unstructured slugs must be rejected by validator
    assert.strictEqual(isValidStandardSystemId(`PRD-${generateRawUuid()}`, ID_PREFIX.PRODUCT), false);
    assert.strictEqual(isValidStandardSystemId('DST-00000000-0000-4000-8000-000000000001', ID_PREFIX.DISTRICT), false);
    assert.strictEqual(isValidStandardSystemId('default-tenant', ID_PREFIX.TENANT), false);
    assert.strictEqual(isValidStandardSystemId('usr-superadmin', ID_PREFIX.USER), false);

    // Tenant alias helper checks
    assert.strictEqual(resolveCanonicalTenantId('default-tenant'), CANONICAL_DEFAULT_TENANT_ID);
    assert.strictEqual(resolveCanonicalTenantId('system'), CANONICAL_SYSTEM_TENANT_ID);

    const det1 = generateDeterministicSystemId(ID_PREFIX.CONFIG, 'DEFAULT_CURRENCY', 'CURR');
    const det2 = generateDeterministicSystemId(ID_PREFIX.CONFIG, 'DEFAULT_CURRENCY', 'CURR');
    const det3 = generateDeterministicSystemId(ID_PREFIX.CONFIG, 'DEFAULT_LANGUAGE', 'LANG');
    assert.strictEqual(det1, det2, 'Deterministic system ID must be identical for identical inputs');
    assert.notStrictEqual(det1, det3, 'Deterministic system ID must differ for distinct keys');
    assert.ok(isValidStandardSystemId(det1, ID_PREFIX.CONFIG), 'Deterministic system ID must satisfy <PREFIX>-<DOMAIN>-<CODE>');

    const teaProfile = INDUSTRY_PROFILES.tea_coffee;
    const teaCats = generateIndustryCategories(teaProfile);
    const teaProds = generateIndustryProducts(teaProfile, teaCats);
    const teaCoupons = generateIndustryCoupons(teaProfile);
    const teaGlossary = generateIndustryGlossary(teaProfile);
    assert.ok(teaCats.every((c) => isValidStandardSystemId(c.id, ID_PREFIX.CATEGORY) && Boolean(c.customId)), 'Industry seed categories must emit logical CAT-* IDs and customId');
    assert.ok(teaProds.every((p) => isValidStandardSystemId(p.id, ID_PREFIX.PRODUCT) && Boolean(p.customId)), 'Industry seed products must emit logical PRD-* IDs and customId');
    assert.ok(teaCoupons.every((cp) => isValidStandardSystemId(cp.id, ID_PREFIX.COUPON) && Boolean(cp.customId)), 'Industry seed coupons must emit logical CPN-* IDs and customId');
    assert.ok(teaGlossary.every((g) => isValidStandardSystemId(g.id, ID_PREFIX.GLOSSARY)), 'Industry seed glossary entries must emit logical GLS-* IDs');

    const batch = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      batch.add(generateProductId('spices'));
    }
    assert.strictEqual(batch.size, 1000, 'Expected zero collisions across 1,000 generated product IDs');
  });

  await test('ID Standardization 2: Custom business ID normalization & tenant-scoped uniqueness rules', async () => {
    assert.strictEqual(normalizeCustomId('  summer sale 2026!  '), 'SUMMER-SALE-2026');
    assert.strictEqual(normalizeCustomId('   '), undefined);
    assert.strictEqual(normalizeCustomId(null), undefined);

    const existing = [
      { id: 'PRD-SPIC-0001', customId: 'SPICE-001', tenantId: CANONICAL_DEFAULT_TENANT_ID },
      { id: 'PRD-SPIC-0002', customId: 'SPICE-001', tenantId: 'TNT-OTHR-001' }
    ];

    // Same tenant collision blocked (including alias default-tenant <-> TNT-DEF-001)
    assert.strictEqual(isDuplicateCustomId(existing, 'spice 001', 'PRD-SPIC-0003', 'default-tenant'), true);
    // Self-update allowed
    assert.strictEqual(isDuplicateCustomId(existing, 'SPICE-001', 'PRD-SPIC-0001', CANONICAL_DEFAULT_TENANT_ID), false);
    // Different tenant allowed
    assert.strictEqual(isDuplicateCustomId(existing, 'SPICE-001', 'PRD-SPIC-0004', 'TNT-THRD-001'), false);
  });

  await test('ID Standardization 3: Catalog & promotion APIs generate system IDs and enforce customId uniqueness (409)', async () => {
    await withRegressionNeon({ completedTenants: ['TNT-CSTM-API001'] }, async () => {
    const tenantId = 'TNT-CSTM-API001';
    await updateTenantRecord(getDefaultTenant(tenantId));

    const adminToken = await EdgeAuthService.generateToken({
      id: generateUserId('ADM'),
      email: 'customid-admin@ceylonorganics.com',
      name: 'Custom ID Admin',
      role: 'MerchantAdmin',
      tenantId
    });

    const app = createApp();
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`,
      'x-tenant-id': tenantId
    };

    const catRes1 = await app.request('/api/v1/categories', {
      method: 'POST',
      headers,
      body: JSON.stringify({ customId: 'cat-spices-01', name: { en: 'Organic Spices' }, description: { en: 'Whole spices' } })
    });
    assert.strictEqual(catRes1.status, 201);
    const catBody1: any = await catRes1.json();
    assert.ok(isValidStandardSystemId(catBody1.category.id, ID_PREFIX.CATEGORY));
    assert.strictEqual(catBody1.category.customId, 'CAT-SPICES-01');

    const catDup = await app.request('/api/v1/categories', {
      method: 'POST',
      headers,
      body: JSON.stringify({ customId: 'CAT-SPICES-01', name: { en: 'Duplicate Category' } })
    });
    assert.strictEqual(catDup.status, 409);

    const prodRes1 = await app.request('/api/v1/products', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        customId: 'sku-cinnamon-100g',
        name: { en: 'Ceylon Cinnamon Alba' },
        description: { en: 'Aromatic sticks' },
        categoryId: catBody1.category.id,
        price: 1850,
        stock: 25
      })
    });
    assert.strictEqual(prodRes1.status, 201);
    const prodBody1: any = await prodRes1.json();
    assert.ok(isValidStandardSystemId(prodBody1.product.id, ID_PREFIX.PRODUCT));
    assert.strictEqual(prodBody1.product.customId, 'SKU-CINNAMON-100G');

    const prodDup = await app.request('/api/v1/products', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        customId: 'sku cinnamon 100g',
        name: { en: 'Other Cinnamon' },
        categoryId: catBody1.category.id,
        price: 1200,
        stock: 10
      })
    });
    assert.strictEqual(prodDup.status, 409);

    const prodUpdate = await app.request(`/api/v1/products/${prodBody1.product.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        customId: 'SKU-CINNAMON-100G',
        name: { en: 'Ceylon Cinnamon Alba Updated' },
        price: 1950
      })
    });
    assert.strictEqual(prodUpdate.status, 200);

    const cpnRes1 = await app.request('/api/v1/coupons', {
      method: 'POST',
      headers,
      body: JSON.stringify({ customId: 'promo-welcome-10', code: 'WELCOME10TEST', discountType: 'percentage', discountValue: 10 })
    });
    assert.strictEqual(cpnRes1.status, 201);
    const cpnBody1: any = await cpnRes1.json();
    assert.ok(isValidStandardSystemId(cpnBody1.coupon.id, ID_PREFIX.COUPON));
    assert.strictEqual(cpnBody1.coupon.customId, 'PROMO-WELCOME-10');

    const cpnDup = await app.request('/api/v1/coupons', {
      method: 'POST',
      headers,
      body: JSON.stringify({ customId: 'PROMO-WELCOME-10', code: 'WELCOME20TEST', discountType: 'percentage', discountValue: 20 })
    });
    assert.strictEqual(cpnDup.status, 409);

    const prmRes1 = await app.request('/api/v1/promoters', {
      method: 'POST',
      headers,
      body: JSON.stringify({ customId: 'aff-sahan-01', name: 'Sahan Affiliate', referralCode: 'SAHAN99TEST', commissionRate: 12 })
    });
    assert.strictEqual(prmRes1.status, 201);
    const prmBody1: any = await prmRes1.json();
    assert.ok(isValidStandardSystemId(prmBody1.promoter.id, ID_PREFIX.PROMOTER));
    assert.strictEqual(prmBody1.promoter.customId, 'AFF-SAHAN-01');

    const prmDup = await app.request('/api/v1/promoters', {
      method: 'POST',
      headers,
      body: JSON.stringify({ customId: 'AFF-SAHAN-01', name: 'Other Affiliate', referralCode: 'OTHER99TEST', commissionRate: 10 })
    });
    assert.strictEqual(prmDup.status, 409);

    const pevRes1 = await app.request('/api/v1/promotion-events', {
      method: 'POST',
      headers,
      body: JSON.stringify({ customId: 'harvest-fest-2026', title: { en: 'Harvest Fest' }, couponCode: 'WELCOME10TEST' })
    });
    assert.strictEqual(pevRes1.status, 201);
    const pevBody1: any = await pevRes1.json();
    assert.ok(isValidStandardSystemId(pevBody1.promotionEvent.id, ID_PREFIX.PROMOTION_EVENT));
    assert.strictEqual(pevBody1.promotionEvent.customId, 'HARVEST-FEST-2026');

    const pevDup = await app.request('/api/v1/promotion-events', {
      method: 'POST',
      headers,
      body: JSON.stringify({ customId: 'HARVEST-FEST-2026', title: { en: 'Duplicate Event' } })
    });
    assert.strictEqual(pevDup.status, 409);
    });
  });

  await test('ID Standardization 4: Migrations 027-029 check schema/FK existence before DDL and remap legacy IDs safely', async () => {
    const fullHarness = createSpyPostgresHarness();
    const res1 = await runMigrations(fullHarness);
    assert.strictEqual(res1.currentVersion, REQUIRED_SCHEMA_VERSION);
    assert.strictEqual(REQUIRED_SCHEMA_VERSION, '039');

    const res2 = await runMigrations(fullHarness);
    assert.strictEqual(res2.applied, 0, 'Repeated migration run must apply 0 migrations');

    // 4b. Prebuilt DDL skip verification for Migration 027
    const prebuiltColumns = new Set([
      'promotion_events.custom_id',
      'promotion_events.tenant_id',
      'products.tenant_id',
      'products.custom_id',
      'categories.tenant_id',
      'categories.custom_id',
      'coupons.tenant_id',
      'coupons.custom_id',
      'referral_promoters.tenant_id',
      'referral_promoters.custom_id'
    ]);
    const prebuiltIndexes = new Set([
      'idx_promotion_events_tenant',
      'uq_promotion_events_tenant_custom_id',
      'uq_products_tenant_custom_id',
      'uq_categories_tenant_custom_id',
      'uq_coupons_tenant_custom_id',
      'uq_referral_promoters_tenant_custom_id'
    ]);
    const prebuiltTables = new Set([
      'promotion_events',
      'products',
      'categories',
      'coupons',
      'referral_promoters',
      'users',
      'password_history',
      'customers'
    ]);

    const skipHarness = createSpyPostgresHarness({
      existingTables: prebuiltTables,
      existingColumns: prebuiltColumns,
      existingIndexes: prebuiltIndexes
    });
    await migration027StandardizeIdsCustomIdsAndUserCleanup.up(skipHarness);

    const ddlQueriesWhenAlreadyBuilt = skipHarness._capturedQueries.filter((q: any) =>
      /^(CREATE TABLE|ALTER TABLE|CREATE\s+(UNIQUE\s+)?INDEX)/i.test(q.sql)
    );
    assert.strictEqual(ddlQueriesWhenAlreadyBuilt.length, 0);

    // 4c. Verify users cleanup & deduplication predicates in 027
    const deleteUsersSql = skipHarness._capturedQueries
      .filter((q: any) => q.sql.startsWith('DELETE FROM users'))
      .map((q: any) => q.sql)
      .join('\n');
    assert.ok(deleteUsersSql.includes('TRIM(email) !~'));
    assert.ok(deleteUsersSql.includes('ROW_NUMBER() OVER'));

    // 4d. Prebuilt DDL skip verification for Migration 028
    const prebuiltColumns028 = new Set([
      'feature_flags.system_uid', 'system_configuration.id', 'tenants.system_uid',
      'tenant_provider_configs.system_uid', 'industries.system_uid',
      'industry_product_attributes.system_uid', 'industry_seed_templates.system_uid',
      'site_templates.id', 'glossary.id', 'glossary.term', 'glossary.definition',
      'glossary.category', 'glossary.created_at', 'translation_glossary.id',
      'translation_cache.id', 'static_translations.id', 'inventory_reservations.reservation_id',
      'payments.payment_id', 'shipments.shipment_id', 'payment_audit_logs.audit_uid',
      'webhook_events.webhook_uid', 'idempotency_keys.id', 'rate_limit_counters.id',
      'categories.seed_identifier', 'categories.updated_at',
      'products.seed_identifier', 'products.updated_at'
    ]);
    const prebuiltIndexes028 = new Set([
      'uq_feature_flags_system_uid', 'uq_system_configuration_id', 'uq_tenants_system_uid',
      'uq_tenant_provider_configs_system_uid', 'uq_industries_system_uid',
      'uq_industry_product_attributes_system_uid', 'uq_industry_seed_templates_system_uid',
      'uq_site_templates_id', 'uq_translation_glossary_id', 'uq_translation_cache_id',
      'uq_static_translations_id', 'uq_inventory_reservations_reservation_id',
      'uq_payments_payment_id', 'uq_shipments_shipment_id', 'uq_payment_audit_logs_audit_uid',
      'uq_webhook_events_webhook_uid', 'uq_idempotency_keys_id', 'uq_rate_limit_counters_id'
    ]);
    const prebuiltTables028 = new Set([
      'feature_flags', 'system_configuration', 'tenants', 'tenant_provider_configs',
      'industries', 'industry_product_attributes', 'industry_seed_templates',
      'site_templates', 'glossary', 'translation_glossary', 'translation_cache',
      'static_translations', 'inventory_reservations', 'payments', 'shipments',
      'payment_audit_logs', 'webhook_events', 'idempotency_keys', 'rate_limit_counters',
      'users', 'customers', 'coupons', 'categories', 'products'
    ]);

    const skipHarness028 = createSpyPostgresHarness({
      existingTables: prebuiltTables028,
      existingColumns: prebuiltColumns028,
      existingIndexes: prebuiltIndexes028
    });
    await migration028StandardizeRemainingTableIdsAndRemigrateSeeds.up(skipHarness028);
    const ddlQueries028 = skipHarness028._capturedQueries.filter((q: any) =>
      /^(CREATE TABLE|ALTER TABLE|CREATE\s+(UNIQUE\s+)?INDEX)/i.test(q.sql)
    );
    assert.strictEqual(ddlQueries028.length, 0);

    // 4e. Verify Migration 029 skips redundant DDL/FKs when already present AND remaps legacy UUID/slug rows cleanly
    const prebuiltConstraints029 = new Set([
      'fk_districts_tenant', 'fk_couriers_tenant', 'fk_pickup_locations_tenant',
      'fk_feature_flags_tenant', 'fk_users_tenant', 'fk_store_config_tenant',
      'fk_staff_tenant', 'fk_tenant_provider_configs_tenant', 'fk_categories_tenant',
      'fk_products_tenant', 'fk_industry_seed_batches_tenant', 'fk_customers_tenant',
      'fk_contact_inquiries_tenant', 'fk_orders_tenant', 'fk_orders_user',
      'fk_inventory_reservations_tenant', 'fk_inventory_reservations_order',
      'fk_inventory_reservations_product', 'fk_payments_tenant', 'fk_payments_order',
      'fk_shipments_tenant', 'fk_shipments_order', 'fk_return_requests_tenant',
      'fk_return_requests_order', 'fk_return_requests_replacement_order',
      'fk_defective_stock_logs_tenant', 'fk_defective_stock_logs_return',
      'fk_defective_stock_logs_product', 'fk_coupons_tenant',
      'fk_referral_promoters_tenant', 'fk_promotion_events_tenant',
      'fk_promotion_events_promoter', 'fk_referral_tracking_promoter',
      'fk_referral_tracking_customer', 'fk_referral_tracking_order',
      'fk_cms_localized_content_tenant', 'fk_media_assets_tenant', 'fk_audit_logs_tenant',
      'fk_audit_logs_user', 'fk_payment_audit_logs_tenant', 'fk_payment_audit_logs_payment',
      'fk_payment_audit_logs_order', 'fk_idempotency_keys_tenant',
      'fk_password_history_user', 'fk_migration_jobs_user', 'fk_migration_audit_logs_user',
      'fk_categories_seed_batch', 'fk_products_seed_batch',
      'fk_industry_attr_industry', 'fk_industry_seed_templates_industry',
      'fk_industry_seed_batches_industry'
    ]);
    const prebuiltTables029 = new Set([
      ...prebuiltTables028,
      'staff', 'store_config', 'districts', 'couriers', 'pickup_locations', 'referral_promoters',
      'promotion_events', 'referral_tracking', 'orders', 'media_assets',
      'translation_memory', 'audit_logs', 'industry_seed_batches', 'return_requests',
      'defective_stock_logs', 'contact_inquiries', 'cms_localized_content', 'password_history',
      'migration_jobs', 'migration_audit_logs'
    ]);

    const skipHarness029 = createSpyPostgresHarness({
      initialTables: {
        tenants: [
          { id: 'system', name: 'Legacy Sys', system_uid: 'TNT-00000000-0000-4000-8000-000000000001' },
          { id: 'default-tenant', name: 'Legacy Default', system_uid: 'TNT-00000000-0000-4000-8000-000000000002' }
        ],
        users: [
          { id: 'usr-superadmin', email: 'superadmin@ceylonorganics.com', role: 'SuperAdmin', tenant_id: 'system' },
          { id: 'USR-00000000-0000-4000-8000-000000000002', email: 'admin@ceylonorganics.com', role: 'MerchantAdmin', tenant_id: 'default-tenant' }
        ],
        districts: [
          { id: 'DST-00000000-0000-4000-8000-000000000001', name: 'Colombo', province: 'Western', tenant_id: 'default-tenant' }
        ],
        categories: [
          { id: 'CAT-00000000-0000-4000-8000-000000000001', name: { en: 'Spices' }, tenant_id: 'default-tenant' }
        ],
        products: [
          { id: 'PRD-00000000-0000-4000-8000-000000000001', name: { en: 'Cinnamon' }, sku: 'SKU-SPIC-001', category_id: 'CAT-00000000-0000-4000-8000-000000000001', tenant_id: 'default-tenant' }
        ]
      },
      existingTables: prebuiltTables029,
      existingColumns: new Set([...prebuiltColumns028, 'users.tenant_id', 'categories.tenant_id', 'products.tenant_id', 'districts.tenant_id']),
      existingConstraints: prebuiltConstraints029
    });

    await migration029ReformatLogicalTableIdsAndRebindFks.up(skipHarness029);

    const ddlQueries029 = skipHarness029._capturedQueries.filter((q: any) =>
      /^(CREATE TABLE|ALTER TABLE|CREATE\s+(UNIQUE\s+)?INDEX)/i.test(q.sql)
    );
    assert.strictEqual(
      ddlQueries029.length,
      0,
      `Expected 0 DDL queries from Migration 029 when schema & FK constraints already exist, got: ${ddlQueries029.map((q: any) => q.sql).join('; ')}`
    );

    // Confirm remaps & cascades were emitted with concise domain IDs
    const allUpdates = skipHarness029._capturedQueries.filter((q: any) => q.sql.startsWith('UPDATE '));
    const hasSuperadminRemap = allUpdates.some((q: any) => q.sql.includes('UPDATE users SET id') && q.params.includes('USR-SYS-0001'));
    const hasDistrictRemap = allUpdates.some((q: any) => q.sql.includes('UPDATE districts SET id') && q.params.includes('DST-WP-CMB-01'));
    const hasCategoryCascade = allUpdates.some((q: any) => q.sql.includes('UPDATE products SET category_id') && q.params.includes('CAT-SPIC-001'));
    const hasProductRemap = allUpdates.some((q: any) => q.sql.includes('UPDATE products') && q.params.includes('PRD-SPIC-0001'));
    const hasTenantCascade = allUpdates.some((q: any) => q.sql.includes('SET tenant_id') && q.params.includes(CANONICAL_DEFAULT_TENANT_ID));

    assert.ok(hasSuperadminRemap, 'Migration 029 must remap legacy superadmin user ID to USR-SYS-0001');
    assert.ok(hasDistrictRemap, 'Migration 029 must remap legacy UUID district ID to DST-WP-CMB-01');
    assert.ok(hasCategoryCascade, 'Migration 029 must remap category ID to CAT-SPIC-001 and cascade products.category_id');
    assert.ok(hasProductRemap, 'Migration 029 must remap product ID to PRD-SPIC-0001');
    assert.ok(hasTenantCascade, 'Migration 029 must remap child tenant_id aliases to TNT-DEF-001');

    const templateRemigrate029 = skipHarness029._capturedQueries
      .filter((q: any) => q.sql.includes('INSERT INTO industry_seed_templates'))
      .map((q: any) => q.sql)
      .join('\n');
    assert.ok(templateRemigrate029.includes("'1.3.0'"), 'Migration 029 must remigrate industry_seed_templates to version 1.3.0');
  });

  await test('ID Standardization 5: Relational seed skips when tables already contain data and seeds cleanly when empty', async () => {
    const harness = createSpyPostgresHarness();
    const seedDb = readDatabase();

    const firstSeed = await seedNeonRelationalTables(harness, seedDb);
    assert.strictEqual(firstSeed.skipped, false, 'Empty database must be seeded on initial run');
    assert.ok(firstSeed.insertedCounts.products > 0, 'Initial seed must populate products');
    assert.ok(firstSeed.insertedCounts.categories > 0, 'Initial seed must populate categories');

    const secondSeed = await seedNeonRelationalTables(harness, seedDb);
    assert.strictEqual(secondSeed.skipped, true, 'Populated database must skip repetitive seeding');
    assert.strictEqual(secondSeed.insertedCounts.products, 0, 'Skipped seed must insert 0 products');
    assert.strictEqual(secondSeed.insertedCounts.categories, 0, 'Skipped seed must insert 0 categories');

    const forcedSeed = await seedNeonRelationalTables(harness, seedDb, { force: true });
    assert.strictEqual(forcedSeed.skipped, false, 'Explicit force restore must execute');
    assert.ok(forcedSeed.insertedCounts.products > 0, 'Forced restore must populate products');
  });

  await test('ID Standardization 6: Schema & all 11 SQL seed files enforce logical domain IDs, zero UUIDv4 blobs, and 100% FK linkage', async () => {
    const schemaDir = path.resolve(process.cwd(), 'database/schema');
    const seedDir = path.resolve(process.cwd(), 'database/seeds');

    const schemaFiles = fs.readdirSync(schemaDir).filter((f) => f.endsWith('.sql')).sort();
    const seedFiles = fs.readdirSync(seedDir).filter((f) => f.endsWith('.sql')).sort();

    assert.ok(schemaFiles.length > 0 && seedFiles.length > 0, 'Expected SQL schema and seed files on disk');
    assert.ok(schemaFiles.includes('12_foreign_keys.sql'), 'Schema must include 12_foreign_keys.sql with ON UPDATE CASCADE FKs');

    const tableColumns = new Map<string, Set<string>>();
    const requiredInsertCols = new Map<string, Set<string>>();
    const allSchemaSql = schemaFiles.map((f) => fs.readFileSync(path.join(schemaDir, f), 'utf8')).join('\n');

    const createTableRegex = /CREATE TABLE IF NOT EXISTS\s+([a-zA-Z0-9_]+)\s*\(([\s\S]*?)\)\s*;/gi;
    let m: RegExpExecArray | null;
    while ((m = createTableRegex.exec(allSchemaSql)) !== null) {
      const tableName = m[1].toLowerCase();
      const body = m[2];
      const cols = tableColumns.get(tableName) || new Set<string>();
      const reqCols = requiredInsertCols.get(tableName) || new Set<string>();
      for (const rawLine of body.split('\n')) {
        const line = rawLine.trim();
        if (!line || line.startsWith('--') || /^(PRIMARY KEY|UNIQUE|CONSTRAINT|FOREIGN KEY|CHECK)\b/i.test(line)) {
          continue;
        }
        const colMatch = line.match(/^"?([a-zA-Z0-9_]+)"?\s+/);
        if (colMatch) {
          const colName = colMatch[1].toLowerCase();
          cols.add(colName);
          const isRequiredNoDefault =
            (/\bNOT NULL\b/i.test(line) || /\bPRIMARY KEY\b/i.test(line)) &&
            !/\bDEFAULT\b/i.test(line) &&
            !/\bSERIAL\b/i.test(line);
          if (isRequiredNoDefault) {
            reqCols.add(colName);
          }
        }
      }
      tableColumns.set(tableName, cols);
      requiredInsertCols.set(tableName, reqCols);
    }

    const alterColRegex = /ALTER TABLE\s+([a-zA-Z0-9_]+)\s+ADD COLUMN IF NOT EXISTS\s+([a-zA-Z0-9_]+)/gi;
    while ((m = alterColRegex.exec(allSchemaSql)) !== null) {
      const tableName = m[1].toLowerCase();
      const colName = m[2].toLowerCase();
      const cols = tableColumns.get(tableName) || new Set<string>();
      cols.add(colName);
      tableColumns.set(tableName, cols);
    }

    for (const customIdTable of ['categories', 'products', 'coupons', 'referral_promoters', 'promotion_events']) {
      const cols = tableColumns.get(customIdTable);
      assert.ok(cols?.has('custom_id'), `Schema table '${customIdTable}' must define custom_id`);
      assert.ok(
        allSchemaSql.includes(`uq_${customIdTable}_tenant_custom_id`),
        `Schema must define unique partial index uq_${customIdTable}_tenant_custom_id`
      );
    }

    for (const [tableName, cols] of tableColumns.entries()) {
      assert.ok(cols.has('id'), `Schema table '${tableName}' must define a standardized primary 'id' column`);
    }

    // Verify all foreign keys in 12_foreign_keys.sql reference existing tables & columns
    const fkSql = fs.readFileSync(path.join(schemaDir, '12_foreign_keys.sql'), 'utf8');
    const fkCheckRegex = /ALTER TABLE\s+([a-zA-Z0-9_]+)\s+ADD CONSTRAINT\s+([a-zA-Z0-9_]+)\s+FOREIGN KEY\s*\(([^)]+)\)\s+REFERENCES\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)/gi;
    let fkm: RegExpExecArray | null;
    while ((fkm = fkCheckRegex.exec(fkSql)) !== null) {
      const [, srcTbl, fkName, srcCol, refTbl, refCol] = fkm;
      assert.ok(tableColumns.get(srcTbl.toLowerCase())?.has(srcCol.trim().toLowerCase()), `FK '${fkName}' source ${srcTbl}.${srcCol} not found in schema`);
      assert.ok(tableColumns.get(refTbl.toLowerCase())?.has(refCol.trim().toLowerCase()), `FK '${fkName}' target ${refTbl}.${refCol} not found in schema`);
    }

    // Track all seeded primary/system rows across all 11 seed files for cross-file FK verification
    const seededRowsByTable = new Map<string, Array<Record<string, string | null>>>();
    const forbiddenLegacyValues = new Set([
      'default-tenant', 'system', 'default',
      'usr-superadmin', 'usr-merchant-admin', 'usr-staff-manager', 'usr-cust-anura',
      'cat-spices', 'cat-tea', 'cat-coconut', 'prod-cinnamon', 'prod-pepper'
    ]);

    const expectedPrefixByTableCol: Record<string, string> = {
      'districts.id': 'DST',
      'couriers.id': 'CRR',
      'pickup_locations.id': 'PCK',
      'feature_flags.system_uid': 'FFG',
      'system_configuration.id': 'CFG',
      'tenants.id': 'TNT',
      'tenants.system_uid': 'TNT',
      'tenant_provider_configs.system_uid': 'TPC',
      'staff.id': 'STF',
      'categories.id': 'CAT',
      'products.id': 'PRD',
      'industries.system_uid': 'IND',
      'industry_product_attributes.system_uid': 'ATR',
      'customers.id': 'CST',
      'orders.id': 'ORD',
      'payments.payment_id': 'PAY',
      'shipments.shipment_id': 'SHP',
      'coupons.id': 'CPN',
      'referral_promoters.id': 'PRM',
      'promotion_events.id': 'PEV',
      'referral_tracking.id': 'TRK',
      'site_templates.id': 'TPL',
      'media_assets.id': 'MED',
      'glossary.id': 'GLS',
      'translation_glossary.id': 'TGL',
      'static_translations.id': 'STT',
      'translation_memory.id': 'TLM',
      'audit_logs.id': 'AUD',
      'payment_audit_logs.audit_uid': 'PAL'
    };

    for (const seedFile of seedFiles) {
      const content = fs.readFileSync(path.join(seedDir, seedFile), 'utf8');
      assert.ok(!/TRUNCATE\s+TABLE/i.test(content), `Seed file '${seedFile}' must not TRUNCATE existing data`);
      assert.ok(!/ON CONFLICT[\s\S]*DO UPDATE/i.test(content), `Seed file '${seedFile}' must not overwrite existing rows via DO UPDATE`);
      assert.strictEqual(UUIDV4_REGEX.test(content), false, `Seed file '${seedFile}' must contain zero UUIDv4 strings`);

      const insertRegex = /INSERT INTO\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)\s*(?:VALUES|SELECT)/gi;
      let im: RegExpExecArray | null;
      while ((im = insertRegex.exec(content)) !== null) {
        const tableName = im[1].toLowerCase();
        const cols = tableColumns.get(tableName);
        assert.ok(cols, `Seed file '${seedFile}' inserts into unknown schema table '${tableName}'`);

        const insertCols = im[2].split(',').map((c) => c.trim().replace(/"/g, '').toLowerCase());
        for (const c of insertCols) {
          assert.ok(cols.has(c), `Seed file '${seedFile}' references unknown column '${tableName}.${c}'`);
        }

        const reqCols = requiredInsertCols.get(tableName) || new Set<string>();
        for (const reqCol of reqCols) {
          assert.ok(
            insertCols.includes(reqCol),
            `Seed file '${seedFile}' INSERT INTO '${tableName}' is missing required NOT NULL column '${reqCol}'`
          );
        }

        const tail = content.slice(im.index, content.indexOf(';', im.index) + 1);
        assert.ok(
          /ON CONFLICT[\s\S]*DO NOTHING/i.test(tail) || /WHERE NOT EXISTS/i.test(tail),
          `Seed file '${seedFile}' INSERT into '${tableName}' must use ON CONFLICT DO NOTHING or WHERE NOT EXISTS`
        );
      }

      const parsedStatements = parseSeedInserts(content);
      for (const stmt of parsedStatements) {
        const list = seededRowsByTable.get(stmt.table) || [];
        for (const row of stmt.rows) {
          list.push(row);

          for (const [col, val] of Object.entries(row)) {
            if (!val) continue;
            const tableCol = `${stmt.table}.${col}`;
            if (col === 'id' || col.endsWith('_id') || col.endsWith('_uid')) {
              assert.ok(
                !forbiddenLegacyValues.has(val.toLowerCase()),
                `Seed '${seedFile}' ${tableCol} uses unstandardized legacy identifier '${val}'`
              );
              assert.strictEqual(UUIDV4_REGEX.test(val), false, `Seed '${seedFile}' ${tableCol} contains UUIDv4 '${val}'`);
            }
            if (expectedPrefixByTableCol[tableCol]) {
              const expectedPrefix = expectedPrefixByTableCol[tableCol];
              assert.ok(
                isValidStandardSystemId(val, expectedPrefix),
                `Seed '${seedFile}' ${tableCol} = '${val}' does not match logical format ${expectedPrefix}-<DOMAIN>-<CODE>`
              );
            }
          }
        }
        seededRowsByTable.set(stmt.table, list);
      }
    }

    // Cross-file FK Referential Integrity Verification across all 11 SQL seed files
    const tenantIds = new Set((seededRowsByTable.get('tenants') || []).map((r) => r.id).filter(Boolean));
    const categoryIds = new Set((seededRowsByTable.get('categories') || []).map((r) => r.id).filter(Boolean));
    const productIds = new Set((seededRowsByTable.get('products') || []).map((r) => r.id).filter(Boolean));
    const customerIds = new Set((seededRowsByTable.get('customers') || []).map((r) => r.id).filter(Boolean));
    const orderIds = new Set((seededRowsByTable.get('orders') || []).map((r) => r.id).filter(Boolean));
    const paymentIds = new Set((seededRowsByTable.get('payments') || []).map((r) => r.payment_id).filter(Boolean));
    const promoterIds = new Set((seededRowsByTable.get('referral_promoters') || []).map((r) => r.id).filter(Boolean));

    assert.ok(tenantIds.has(CANONICAL_SYSTEM_TENANT_ID) && tenantIds.has(CANONICAL_DEFAULT_TENANT_ID), 'Seeded tenants must include TNT-SYS-001 and TNT-DEF-001');

    // Every seeded tenant_id must exist in tenants.id
    for (const [tbl, rows] of seededRowsByTable.entries()) {
      for (const r of rows) {
        if (r.tenant_id) {
          assert.ok(tenantIds.has(r.tenant_id), `FK violation in seeds: ${tbl}.tenant_id='${r.tenant_id}' missing in tenants.id`);
        }
      }
    }

    // products.category_id -> categories.id
    for (const p of seededRowsByTable.get('products') || []) {
      assert.ok(p.category_id && categoryIds.has(p.category_id), `FK violation: products.category_id='${p.category_id}' missing in categories.id`);
    }

    // promotion_events.promoter_id -> referral_promoters.id
    for (const ev of seededRowsByTable.get('promotion_events') || []) {
      if (ev.promoter_id) {
        assert.ok(promoterIds.has(ev.promoter_id), `FK violation: promotion_events.promoter_id='${ev.promoter_id}' missing in referral_promoters.id`);
      }
    }

    // referral_tracking.{promoter_id, customer_id, order_id}
    for (const rt of seededRowsByTable.get('referral_tracking') || []) {
      assert.ok(rt.promoter_id && promoterIds.has(rt.promoter_id), `FK violation: referral_tracking.promoter_id='${rt.promoter_id}' missing in referral_promoters.id`);
      assert.ok(rt.customer_id && customerIds.has(rt.customer_id), `FK violation: referral_tracking.customer_id='${rt.customer_id}' missing in customers.id`);
      assert.ok(rt.order_id && orderIds.has(rt.order_id), `FK violation: referral_tracking.order_id='${rt.order_id}' missing in orders.id`);
    }

    // payments.order_id & shipments.order_id -> orders.id
    for (const pay of seededRowsByTable.get('payments') || []) {
      assert.ok(pay.order_id && orderIds.has(pay.order_id), `FK violation: payments.order_id='${pay.order_id}' missing in orders.id`);
    }
    for (const shp of seededRowsByTable.get('shipments') || []) {
      assert.ok(shp.order_id && orderIds.has(shp.order_id), `FK violation: shipments.order_id='${shp.order_id}' missing in orders.id`);
    }

    // industries -> industry_product_attributes
    const industryPrimaryIds = new Set((seededRowsByTable.get('industries') || []).map((r) => r.id).filter(Boolean));
    for (const attr of seededRowsByTable.get('industry_product_attributes') || []) {
      assert.ok(
        attr.industry_uid && industryPrimaryIds.has(attr.industry_uid),
        `FK violation: industry_product_attributes.industry_uid='${attr.industry_uid}' missing in industries.id`
      );
    }

    // payment_audit_logs.{payment_id, order_id} -> payments.payment_id & orders.id
    for (const pal of seededRowsByTable.get('payment_audit_logs') || []) {
      assert.ok(pal.payment_id && paymentIds.has(pal.payment_id), `FK violation: payment_audit_logs.payment_id='${pal.payment_id}' missing in payments.payment_id`);
      assert.ok(pal.order_id && orderIds.has(pal.order_id), `FK violation: payment_audit_logs.order_id='${pal.order_id}' missing in orders.id`);
    }

    // Guard Migration 029 against stale column regressions
    const mig029Source = fs.readFileSync(
      path.resolve(process.cwd(), 'src/server/database/migrations/029_reformat_logical_table_ids_and_rebind_fks.ts'),
      'utf8'
    );
    assert.ok(!/SELECT\s+[^;]*\bcourier\b\s+FROM\s+shipments/i.test(mig029Source), 'Migration 029 must query shipments.provider instead of nonexistent shipments.courier');
    assert.ok(!/\b(source_lang|target_lang)\b/i.test(mig029Source), 'Migration 029 must query translation_memory.language_from/language_to');

    // JSONB product ID links in orders.items and customers.wishlist
    for (const ord of seededRowsByTable.get('orders') || []) {
      if (ord.items) {
        const items = JSON.parse(ord.items);
        assert.ok(Array.isArray(items) && items.length > 0);
        for (const it of items) {
          assert.ok(productIds.has(it.productId), `JSONB FK violation: orders.items.productId='${it.productId}' missing in products.id`);
        }
      }
    }
    for (const cust of seededRowsByTable.get('customers') || []) {
      if (cust.wishlist) {
        const wish = JSON.parse(cust.wishlist);
        for (const pid of wish) {
          assert.ok(productIds.has(pid), `JSONB FK violation: customers.wishlist='${pid}' missing in products.id`);
        }
      }
    }

    // Restore readDatabase snapshot cleanly
    const currentDb = readDatabase();
    await writeDatabase(currentDb);
  });

  await test('ID Standardization 7: Runtime seeder connects all 11 SQL seed files (28 tables) in FK order and canonical tenant aliases resolve uniformly', async () => {
    const seedDir = path.resolve(process.cwd(), 'database/seeds');
    const seedFiles = fs.readdirSync(seedDir).filter((f) => f.endsWith('.sql')).sort();
    const sqlTables = new Set<string>();
    const allSqlContent = seedFiles.map((f) => fs.readFileSync(path.join(seedDir, f), 'utf8')).join('\n');

    const insertTblRegex = /INSERT INTO\s+([a-zA-Z0-9_]+)\s*\(/gi;
    let tm: RegExpExecArray | null;
    while ((tm = insertTblRegex.exec(allSqlContent)) !== null) {
      sqlTables.add(tm[1].toLowerCase());
    }

    assert.strictEqual(ALL_SQL_SEEDED_TABLES.length, 28, 'Manifest must declare all 28 tables from 11 SQL seed files');
    for (const tbl of sqlTables) {
      assert.ok(
        (ALL_SQL_SEEDED_TABLES as readonly string[]).includes(tbl),
        `SQL seed table '${tbl}' must be included in ALL_SQL_SEEDED_TABLES`
      );
    }
    for (const tbl of ALL_SQL_SEEDED_TABLES) {
      assert.ok(sqlTables.has(tbl), `Manifest table '${tbl}' must exist in /database/seeds/*.sql`);
    }

    // Seed empty harness from authoritative INITIAL_DATABASE snapshot (exact parity with initDb.ts bootstrap)
    // and verify all 28 tables receive inserts in strict parent-before-child FK order
    const harness = createSpyPostgresHarness();
    const snapshot = JSON.parse(JSON.stringify(INITIAL_DATABASE));
    const seedRes = await seedNeonRelationalTables(harness, snapshot);
    assert.strictEqual(seedRes.skipped, false, 'Fresh harness must be seeded');

    for (const tbl of ALL_SQL_SEEDED_TABLES) {
      assert.ok(
        (seedRes.insertedCounts[tbl] || 0) > 0,
        `Runtime seeder must populate table '${tbl}' (inserted=${seedRes.insertedCounts[tbl] || 0})`
      );
    }

    const firstInsertIndex = (tableName: string): number =>
      harness._capturedQueries.findIndex((q: any) =>
        new RegExp(`^INSERT\\s+INTO\\s+${tableName}\\b`, 'i').test(q.sql)
      );

    const idxTenants = firstInsertIndex('tenants');
    const idxStaff = firstInsertIndex('staff');
    const idxIndustries = firstInsertIndex('industries');
    const idxIndAttrs = firstInsertIndex('industry_product_attributes');
    const idxCategories = firstInsertIndex('categories');
    const idxProducts = firstInsertIndex('products');
    const idxCustomers = firstInsertIndex('customers');
    const idxOrders = firstInsertIndex('orders');
    const idxPayments = firstInsertIndex('payments');
    const idxShipments = firstInsertIndex('shipments');
    const idxPaymentAudit = firstInsertIndex('payment_audit_logs');
    const idxPromoters = firstInsertIndex('referral_promoters');
    const idxPromoEvents = firstInsertIndex('promotion_events');
    const idxRefTrack = firstInsertIndex('referral_tracking');

    assert.ok(idxTenants >= 0 && idxTenants < idxStaff, 'FK order: tenants must be inserted before staff');
    assert.ok(idxTenants < idxCategories, 'FK order: tenants must be inserted before categories');
    assert.ok(idxTenants < idxCustomers, 'FK order: tenants must be inserted before customers');
    assert.ok(idxTenants < idxOrders, 'FK order: tenants must be inserted before orders');
    assert.ok(idxIndustries >= 0 && idxIndustries < idxIndAttrs, 'FK order: industries must be inserted before industry_product_attributes');
    assert.ok(idxCategories >= 0 && idxCategories < idxProducts, 'FK order: categories must be inserted before products');
    assert.ok(idxOrders >= 0 && idxOrders < idxPayments, 'FK order: orders must be inserted before payments');
    assert.ok(idxOrders >= 0 && idxOrders < idxShipments, 'FK order: orders must be inserted before shipments');
    assert.ok(idxPayments >= 0 && idxPayments < idxPaymentAudit, 'FK order: payments must be inserted before payment_audit_logs');
    assert.ok(idxOrders < idxPaymentAudit, 'FK order: orders must be inserted before payment_audit_logs');
    assert.ok(idxPromoters >= 0 && idxPromoters < idxPromoEvents, 'FK order: referral_promoters must be inserted before promotion_events');
    assert.ok(idxPromoters < idxRefTrack && idxCustomers < idxRefTrack && idxOrders < idxRefTrack, 'FK order: referral_promoters, customers, and orders must precede referral_tracking');

    // Verify template ID & Migration 029 EXACT_ID_OVERRIDES parity with SQL seeds
    const templatesSql = fs.readFileSync(path.join(seedDir, '08_content_seed.sql'), 'utf8');
    assert.ok(templatesSql.includes("'TPL-02-MIN'"), '08_content_seed.sql must define TPL-02-MIN');
    assert.strictEqual(templatesSql.includes("'TPL-02-MNM'"), false, '08_content_seed.sql must not contain TPL-02-MNM');

    const mig003Src = fs.readFileSync(path.resolve(process.cwd(), 'src/server/database/migrations/003_seed_reference_data.ts'), 'utf8');
    const mig021Src = fs.readFileSync(path.resolve(process.cwd(), 'src/server/database/migrations/021_advanced_theme_palettes.ts'), 'utf8');
    const mig029Src = fs.readFileSync(path.resolve(process.cwd(), 'src/server/database/migrations/029_reformat_logical_table_ids_and_rebind_fks.ts'), 'utf8');
    assert.ok(mig003Src.includes("'TPL-02-MIN'") && !mig003Src.includes("'TPL-02-MNM'"), 'Migration 003 must align template ID to TPL-02-MIN');
    assert.ok(mig021Src.includes("'TPL-02-MIN'") && !mig021Src.includes("'TPL-02-MNM'"), 'Migration 021 must align template ID to TPL-02-MIN');

    for (const [expectedId, seedFile] of [
      ['DST-CP-MTL-05', '01_lookup_seed.sql'],
      ['CST-MTR-0003', '05_customer_seed.sql'],
      ['CPN-HRT-002', '07_promotion_seed.sql'],
      ['PRM-DILI-002', '07_promotion_seed.sql']
    ] as const) {
      const seedText = fs.readFileSync(path.join(seedDir, seedFile), 'utf8');
      assert.ok(seedText.includes(`'${expectedId}'`), `${seedFile} must contain canonical ID '${expectedId}'`);
      assert.ok(mig029Src.includes(`'${expectedId}'`), `Migration 029 EXACT_ID_OVERRIDES must map to '${expectedId}'`);
    }

    // Canonical tenant alias resolution across cache, repositories, and API routes
    invalidateCategoryCache();
    setCategoryCache('default-tenant', [{ id: 'CAT-TEST-01', name: { en: 'Spices' } }]);
    const cachedViaCanonical = getCategoryCache(CANONICAL_DEFAULT_TENANT_ID);
    assert.ok(cachedViaCanonical && cachedViaCanonical.categories.length === 1, 'Category cache must resolve default-tenant <-> TNT-DEF-001 uniformly');
    invalidateCategoryCache();

    const ordersViaAlias = await OrderRepository.listOrders('default-tenant');
    const ordersViaCanonical = await OrderRepository.listOrders(CANONICAL_DEFAULT_TENANT_ID);
    assert.strictEqual(ordersViaAlias.length, ordersViaCanonical.length, 'OrderRepository must return identical counts for default-tenant and TNT-DEF-001');

    const custViaAlias = await CustomerRepository.listCustomers('default-tenant');
    const custViaCanonical = await CustomerRepository.listCustomers(CANONICAL_DEFAULT_TENANT_ID);
    assert.strictEqual(custViaAlias.length, custViaCanonical.length, 'CustomerRepository must return identical counts for default-tenant and TNT-DEF-001');

    const app = createApp();
    const couponResAlias = await app.request('/api/v1/coupons/validate?code=CEYLON10', {
      headers: { 'x-tenant-id': 'default-tenant' }
    });
    const couponResCanonical = await app.request('/api/v1/coupons/validate?code=CEYLON10', {
      headers: { 'x-tenant-id': CANONICAL_DEFAULT_TENANT_ID }
    });
    assert.strictEqual(couponResAlias.status, couponResCanonical.status, 'Coupon validation status must match across tenant aliases');
    const couponBodyAlias: any = await couponResAlias.json();
    const couponBodyCanonical: any = await couponResCanonical.json();
    assert.strictEqual(couponBodyAlias.valid, couponBodyCanonical.valid, 'Coupon validation result must match across default-tenant and TNT-DEF-001');
  });
}
