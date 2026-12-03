import { getDbPool, getNeonSql, isUseNeon, getCachedDb, setCachedDb, setMemoryCachedDb, invalidateAppCache } from '../../kernel';
import { invalidateTenantOnboardingCache } from '../../middleware/tenantGuard';
import {
  CANONICAL_SYSTEM_TENANT_ID,
  resolveCanonicalTenantId,
  generateDeterministicSystemId,
  generateRawUuid,
  isDefaultTenantIdentifier
} from '../../../utils/idGenerator';
import { withDatabaseTransaction, DbTransactionClient } from '../../database/transaction';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';
import { recordTransactionalAuditLog } from '../../database/repositories/auditLogRepository';
import {
  buildStoreConfigFromOnboardingDraft,
  computeChangedConfigFields,
  type SuperAdminMaintenanceOptions,
  type SuperAdminMaintenanceResult
} from './setupTypesAndMapping';
import { hasIndustryProfile, getIndustryProfile, getIndustryContentDefaults } from '../../../data/industryProfiles';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';

export async function executeSuperAdminMaintenanceWorkflow(
  options: SuperAdminMaintenanceOptions
): Promise<SuperAdminMaintenanceResult> {
  if (options.actorRole !== 'SuperAdmin') {
    throw new Error('FORBIDDEN_SUPERADMIN_ONLY: Only SuperAdmin can execute vendor maintenance configuration updates.');
  }

  const sql = getNeonSql();
  const pool = getDbPool();
  const hasRequestSecretsConn = Boolean(options.secrets?.NEON_DATABASE_URL || options.secrets?.DATABASE_URL || options.createPoolFn);
  if ((!sql && !pool && !hasRequestSecretsConn) || !isUseNeon()) {
    throw new Error('DATABASE_UNAVAILABLE: Authoritative PostgreSQL database connection is unavailable for maintenance configuration update.');
  }

  const canonicalTenantId = resolveCanonicalTenantId(options.tenantId || '');
  if (!canonicalTenantId) {
    throw new Error('INVALID_TENANT_ID: A valid target tenant identifier is required.');
  }
  if (canonicalTenantId === CANONICAL_SYSTEM_TENANT_ID) {
    throw new Error(`RESERVED_SYSTEM_TENANT: Tenant '${CANONICAL_SYSTEM_TENANT_ID}' is reserved for platform operations and cannot be edited as a vendor storefront.`);
  }

  if (options.confirmOverwrite !== true) {
    throw new Error('CONFIRMATION_REQUIRED: Explicit overwrite confirmation (confirmOverwrite=true) is required before modifying vendor configuration.');
  }

  const trimmedReason = String(options.reason || '').trim();
  if (trimmedReason.length < 5) {
    throw new Error('CHANGE_REASON_REQUIRED: A clear change reason (minimum 5 characters) is required for audit and revision tracking.');
  }
  if (trimmedReason.length > 500) {
    throw new Error('INVALID_REASON: Change reason exceeds maximum length of 500 characters.');
  }

  const draftData = options.draftData || {};
  const businessProfile = draftData.businessProfile || {};
  const industrySelection = draftData.industrySelection || {};
  const storeSettings = draftData.storeSettings || {};
  const paymentSetup = draftData.paymentSetup || {};

  if (!businessProfile.businessName || !businessProfile.displayName || !businessProfile.contactEmail) {
    throw new Error('INCOMPLETE_DRAFT: Required business profile fields (businessName, displayName, contactEmail) must be provided.');
  }
  if (!storeSettings.storeName || !storeSettings.supportEmail) {
    throw new Error('INCOMPLETE_DRAFT: Store name and customer support email are required.');
  }

  const industryId = String(industrySelection.industryId || draftData.industry || '').trim();
  if (!industryId) {
    throw new Error('INCOMPLETE_DRAFT: Industry template identifier is required.');
  }

  const allowedMethods = new Set(['bank_transfer', 'cod', 'gateway', 'card']);
  const paymentMethod = String(paymentSetup.paymentMethod || 'bank_transfer').trim();
  if (!allowedMethods.has(paymentMethod)) {
    throw new Error(`INVALID_PAYMENT_METHOD: Unsupported payment method '${paymentMethod}'.`);
  }

  const templateRows = await sql`
    SELECT id, industry_id, version, content_defaults
    FROM industry_seed_templates
    WHERE industry_id = ${industryId} OR id = ${industryId}
    LIMIT 1;
  `;
  let contentDefaults: Record<string, any> = {};
  if (templateRows && templateRows.length > 0) {
    const template = templateRows.get ? templateRows.get(0) : templateRows[0];
    contentDefaults = typeof template.content_defaults === 'string'
      ? JSON.parse(template.content_defaults)
      : (template.content_defaults || {});
  } else if (hasIndustryProfile(industryId)) {
    const canonicalProfile = getIndustryProfile(industryId);
    const canonicalId = canonicalProfile?.id || industryId;
    const baseDefaults = getIndustryContentDefaults(canonicalId as any);
    const footerDefaults = getIndustryFooterDefaults(canonicalId, baseDefaults.title, baseDefaults.trustPillars);
    contentDefaults = { ...baseDefaults, ...footerDefaults };
  } else {
    throw new Error(`TEMPLATE_NOT_FOUND: Industry template '${industryId}' does not exist in database records.`);
  }

  const updatedAt = new Date().toISOString();

  const txResult = await withDatabaseTransaction(async (tx: DbTransactionClient) => {
    const lockTenantRes = await tx.query(
      `SELECT id, name, onboarding_status, onboarding_completed_at, setup_template_version, config_version
       FROM tenants
       WHERE id = $1 OR system_uid = $1
       FOR UPDATE`,
      [canonicalTenantId]
    );
    const lockedTenant = lockTenantRes.rows?.[0];
    if (!lockedTenant) {
      throw new Error(`TENANT_NOT_FOUND: Target tenant '${canonicalTenantId}' does not exist.`);
    }

    const dbTenantId = String(lockedTenant.id || canonicalTenantId);
    const preservedOnboardingStatus = String(lockedTenant.onboarding_status || 'PENDING_SETUP');
    const currentConfigVersion = Number(lockedTenant.config_version || 1);

    if (
      options.expectedConfigVersion !== undefined &&
      options.expectedConfigVersion !== null &&
      Number(options.expectedConfigVersion) !== currentConfigVersion
    ) {
      throw new Error(
        `CONCURRENT_MODIFICATION_CONFLICT: Tenant configuration was modified concurrently (expected v${options.expectedConfigVersion}, current v${currentConfigVersion}). Reload latest configuration before saving.`
      );
    }

    const isDefault = isDefaultTenantIdentifier(dbTenantId);
    const storeKey = isDefault ? 'default' : dbTenantId;
    const existingCfgRes = await tx.query(
      `SELECT id, store_key, tenant_id, data
       FROM store_config
       WHERE store_key = $1 OR (tenant_id = $2 AND store_key != 'default')
       ORDER BY CASE WHEN store_key = $1 THEN 0 ELSE 1 END ASC
       LIMIT 1
       FOR UPDATE`,
      [storeKey, dbTenantId]
    );

    let previousConfig: Record<string, any> = {};
    if (existingCfgRes.rows && existingCfgRes.rows.length > 0 && existingCfgRes.rows[0].data) {
      previousConfig =
        typeof existingCfgRes.rows[0].data === 'string'
          ? JSON.parse(existingCfgRes.rows[0].data)
          : existingCfgRes.rows[0].data;
    }

    const newStoreConfig = buildStoreConfigFromOnboardingDraft({
      draftData,
      currentConfig: previousConfig,
      industryId,
      contentDefaults,
      onboardingStatus: preservedOnboardingStatus,
      preserveHeroWhenCustomized: true
    });

    const changedFields = computeChangedConfigFields(previousConfig, newStoreConfig);
    const nextConfigVersion = currentConfigVersion + 1;

    const maxRevRes = await tx.query(
      `SELECT COALESCE(MAX(revision_version), 0) AS max_ver
       FROM store_config_revisions
       WHERE tenant_id = $1`,
      [dbTenantId]
    );
    const nextRevisionVersion = Math.max(Number(maxRevRes.rows?.[0]?.max_ver || 0) + 1, nextConfigVersion);
    const revisionId = `CFGREV-${generateRawUuid().replace(/-/g, '').slice(0, 12).toUpperCase()}`;

    const prevJson = JSON.stringify(previousConfig || {});
    const nextJson = JSON.stringify(newStoreConfig);

    await tx.query(
      `INSERT INTO store_config_revisions (
         id, tenant_id, store_key, revision_version,
         previous_data, new_data, changed_fields,
         actor_id, actor_email, actor_role, operation_mode,
         change_reason, onboarding_status_snapshot, confirmed_overwrite
       ) VALUES (
         $1, $2, $3, $4,
         $5::jsonb, $6::jsonb, $7::jsonb,
         $8, $9, 'SuperAdmin', 'SUPERADMIN_MAINTENANCE',
         $10, $11, TRUE
       )`,
      [
        revisionId,
        dbTenantId,
        storeKey,
        nextRevisionVersion,
        prevJson,
        nextJson,
        JSON.stringify(changedFields),
        options.actorId,
        options.actorEmail || null,
        trimmedReason,
        preservedOnboardingStatus
      ]
    );

    await tx.query(
      `INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, CURRENT_TIMESTAMP)
       ON CONFLICT (store_key)
       DO UPDATE SET tenant_id = EXCLUDED.tenant_id, data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
      [generateDeterministicSystemId('STR_CFG', storeKey), storeKey, dbTenantId, nextJson]
    );

    if (isDefault) {
      await tx.query(
        `INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, CURRENT_TIMESTAMP)
         ON CONFLICT (store_key)
         DO UPDATE SET tenant_id = EXCLUDED.tenant_id, data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
        [generateDeterministicSystemId('STR_CFG', dbTenantId), dbTenantId, dbTenantId, nextJson]
      );
    }

    await tx.query(
      `UPDATE tenants
       SET config_version = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [dbTenantId, nextConfigVersion]
    );

    await recordTransactionalAuditLog(tx, {
      actorId: options.actorId,
      actorEmail: options.actorEmail,
      actorRole: options.actorRole || 'SuperAdmin',
      action: 'SUPERADMIN_VENDOR_CONFIG_OVERWRITE',
      entityType: 'tenant_configuration',
      entityId: dbTenantId,
      tenantId: dbTenantId,
      details: {
        actorId: options.actorId,
        actorEmail: options.actorEmail,
        actorRole: options.actorRole || 'SuperAdmin',
        tenantId: dbTenantId,
        reason: trimmedReason,
        revisionId,
        revisionVersion: nextRevisionVersion,
        configVersion: nextConfigVersion,
        changedFields: changedFields.map((f) => f.field),
        onboardingStatusPreserved: preservedOnboardingStatus,
        confirmOverwrite: true,
        timestamp: updatedAt
      }
    });

    return {
      dbTenantId,
      preservedOnboardingStatus,
      nextConfigVersion,
      nextRevisionVersion,
      revisionId,
      changedFields
    };
  }, { secrets: options.secrets, createPoolFn: options.createPoolFn });

  invalidateTenantOnboardingCache(txResult.dbTenantId);
  invalidateAppCache('store_config:');
  invalidateAppCache('catalog_prods:');
  invalidateAppCache('auth_industry');

  if (isDefaultTenantIdentifier(txResult.dbTenantId)) {
    try {
      const committedCfg = await ConfigurationRepository.getConfig(txResult.dbTenantId);
      const existingDb = getCachedDb();
      if (existingDb) {
        existingDb.config = {
          ...(existingDb.config || {}),
          ...(committedCfg || {}),
          onboardingStatus: txResult.preservedOnboardingStatus as any,
          storefrontSetupRequired: txResult.preservedOnboardingStatus !== 'COMPLETED'
        };
        setCachedDb(existingDb);
        setMemoryCachedDb(existingDb);
      }
    } catch {}
  }

  return {
    success: true,
    mode: 'SUPERADMIN_MAINTENANCE',
    tenantId: txResult.dbTenantId,
    industryId,
    onboardingStatus: txResult.preservedOnboardingStatus,
    configVersion: txResult.nextConfigVersion,
    revisionVersion: txResult.nextRevisionVersion,
    revisionId: txResult.revisionId,
    changedFields: txResult.changedFields,
    updatedAt
  };
}

export async function listConfigRevisionsQuery(tenantId: string, limit: number = 25): Promise<any[]> {
  const sql = getNeonSql();
  if (!sql || !isUseNeon()) {
    throw new Error('DATABASE_UNAVAILABLE: Authoritative PostgreSQL database connection is unavailable.');
  }
  const canonicalTenantId = resolveCanonicalTenantId(tenantId);
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 25));

  const rows = await sql`
    SELECT id, tenant_id, store_key, revision_version, previous_data, new_data,
           changed_fields, actor_id, actor_email, actor_role, operation_mode,
           change_reason, onboarding_status_snapshot, confirmed_overwrite, created_at
    FROM store_config_revisions
    WHERE tenant_id = ${canonicalTenantId}
    ORDER BY revision_version DESC
    LIMIT ${safeLimit};
  `;

  return (rows || []).map((r: any) => ({
    id: String(r.id),
    tenantId: String(r.tenant_id),
    storeKey: String(r.store_key),
    revisionVersion: Number(r.revision_version),
    previousData: typeof r.previous_data === 'string' ? JSON.parse(r.previous_data) : (r.previous_data || {}),
    newData: typeof r.new_data === 'string' ? JSON.parse(r.new_data) : (r.new_data || {}),
    changedFields: typeof r.changed_fields === 'string' ? JSON.parse(r.changed_fields) : (r.changed_fields || []),
    actorId: String(r.actor_id),
    actorEmail: r.actor_email || null,
    actorRole: String(r.actor_role),
    operationMode: String(r.operation_mode),
    changeReason: String(r.change_reason),
    onboardingStatusSnapshot: String(r.onboarding_status_snapshot),
    confirmedOverwrite: Boolean(r.confirmed_overwrite),
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString()
  }));
}
