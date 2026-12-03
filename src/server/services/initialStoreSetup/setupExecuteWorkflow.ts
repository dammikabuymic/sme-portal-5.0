import { getNeonSql, isUseNeon, getCachedDb, setCachedDb, setMemoryCachedDb, invalidateAppCache } from '../../kernel';
import { invalidateTenantOnboardingCache } from '../../middleware/tenantGuard';
import {
  resolveCanonicalTenantId,
  generateDeterministicSystemId,
  isDefaultTenantIdentifier,
  ID_PREFIX
} from '../../../utils/idGenerator';
import { withDatabaseTransaction, DbTransactionClient } from '../../database/transaction';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';
import {
  buildStoreConfigFromOnboardingDraft,
  triggerSetupTestHook,
  type InitialSetupOptions,
  type InitialSetupResult
} from './setupTypesAndMapping';
import { claimInitialSetupRun, recordSetupFailureAudit } from './setupClaimAndAuditHelpers';
import { finalizeInitialSetupRunAndRevision } from './setupFinalizeHelpers';
import { hasIndustryProfile, getIndustryProfile, getIndustryContentDefaults } from '../../../data/industryProfiles';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';

export async function executeInitialSetupWorkflow(options: InitialSetupOptions): Promise<InitialSetupResult> {
  const rawTenantId = options.tenantId || 'TNT-DEF-001';
  const canonicalTenantId = resolveCanonicalTenantId(rawTenantId);
  const idempotencyKey = options.idempotencyKey || `setup-${canonicalTenantId}-${Date.now()}`;
  const userId = options.userId || 'SYSTEM';

  const sql = getNeonSql();
  if (!sql || !isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable for initial store setup.');
  }

  const tenantRows = await sql`
    SELECT id, onboarding_status, system_uid FROM tenants
    WHERE id = ${canonicalTenantId} OR system_uid = ${canonicalTenantId}
    LIMIT 1;
  `;

  if (!tenantRows || tenantRows.length === 0) {
    throw new Error(`TENANT_NOT_FOUND: Tenant '${canonicalTenantId}' not found.`);
  }

  const tenant = tenantRows[0];
  const dbTenantId = String(tenant.id || canonicalTenantId);
  const currentStatus = tenant.onboarding_status;

  if (currentStatus === 'COMPLETED') {
    const existingSuccess = await sql`
      SELECT id, attempt_version, industry_id, completed_at
      FROM store_initial_setup_runs
      WHERE tenant_id = ${dbTenantId}
        AND idempotency_key = ${idempotencyKey}
        AND status = 'SUCCESS'
      LIMIT 1;
    `;
    if (existingSuccess && existingSuccess.length > 0) {
      const row = existingSuccess[0];
      return {
        success: true,
        tenantId: dbTenantId,
        setupRunId: String(row.id),
        attemptVersion: Number(row.attempt_version || 1),
        industryId: String(row.industry_id || ''),
        status: 'COMPLETED',
        completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : new Date().toISOString()
      };
    }
    throw new Error('ONBOARDING_ALREADY_COMPLETED: Store onboarding is already marked completed for this tenant.');
  }

  if (currentStatus !== 'PENDING_SETUP' && currentStatus !== 'IN_PROGRESS' && currentStatus !== 'FAILED') {
    throw new Error(`INVALID_ONBOARDING_STATUS: Tenant onboarding status '${currentStatus}' is not eligible for initial setup.`);
  }

  const draftRows = await sql`
    SELECT draft_data, current_step
    FROM tenant_onboarding_drafts
    WHERE tenant_id = ${dbTenantId} OR tenant_id = ${canonicalTenantId}
    LIMIT 1;
  `;

  if (!draftRows || draftRows.length === 0) {
    throw new Error('DRAFT_NOT_FOUND: No onboarding draft found for this installation. Please complete draft steps first.');
  }

  const draftData = typeof draftRows[0].draft_data === 'string'
    ? JSON.parse(draftRows[0].draft_data)
    : (draftRows[0].draft_data || {});

  const businessProfile = draftData.businessProfile || {};
  const industrySelection = draftData.industrySelection || {};

  if (!businessProfile.businessName || !businessProfile.displayName || !businessProfile.contactEmail) {
    throw new Error('INCOMPLETE_DRAFT: Required business profile fields (businessName, displayName, contactEmail) are missing.');
  }

  const industryId = industrySelection.industryId || draftData.industry || 'spices_condiments';
  if (!industryId) {
    throw new Error('INCOMPLETE_DRAFT: Selected industry template identifier is required.');
  }

  const templateRows = await sql`
    SELECT id, industry_id, version, content_defaults, workflow_type, pricing_model
    FROM industry_seed_templates
    WHERE industry_id = ${industryId} OR id = ${industryId}
    LIMIT 1;
  `;

  let templateVersion = '1.0.0';
  let contentDefaults: Record<string, any> = {};

  if (templateRows && templateRows.length > 0) {
    const template = templateRows.get ? templateRows.get(0) : templateRows[0];
    templateVersion = template.version || '1.0.0';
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

  const candidateRunId = generateDeterministicSystemId('SETUP_RUN', `${dbTenantId}-${idempotencyKey}`);
  const nowIso = new Date().toISOString();

  const claimOutcome = await claimInitialSetupRun({
    candidateRunId,
    dbTenantId,
    idempotencyKey,
    industryId,
    templateVersion,
    userId,
    secrets: options.secrets,
    createPoolFn: options.createPoolFn
  });

  if (!claimOutcome.claimed && claimOutcome.alreadySucceeded) {
    const existing = claimOutcome.existing;
    return {
      success: true,
      tenantId: dbTenantId,
      setupRunId: String(existing.id),
      attemptVersion: Number(existing.attempt_version || 1),
      industryId: String(existing.industry_id || industryId),
      status: 'COMPLETED',
      completedAt: existing.completed_at ? new Date(existing.completed_at).toISOString() : nowIso
    };
  }

  const authoritativeRunId = claimOutcome.authoritativeRunId;
  const attemptVersion = claimOutcome.attemptVersion;

  await triggerSetupTestHook('AFTER_CLAIM', {
    tenantId: dbTenantId,
    idempotencyKey,
    attemptVersion,
    setupRunId: authoritativeRunId
  });

  const preloadedConfig = await ConfigurationRepository.getConfig(dbTenantId);

  let committedCompletedAt = nowIso;
  try {
    await withDatabaseTransaction(async (tx: DbTransactionClient) => {
      const preCheckRes = await tx.query(
        `SELECT id, status, attempt_version
         FROM store_initial_setup_runs
         WHERE tenant_id = $1 AND idempotency_key = $2
         LIMIT 1`,
        [dbTenantId, idempotencyKey]
      );
      const preRun = preCheckRes.rows?.[0];
      if (!preRun || preRun.status !== 'RUNNING' || Number(preRun.attempt_version) !== attemptVersion) {
        throw new Error(
          `FENCING_TOKEN_SUPERSEDED: Setup attempt v${attemptVersion} is no longer owner (current status=${preRun?.status}, v=${preRun?.attempt_version}).`
        );
      }

      const existingCfgRes = await tx.query(
        `SELECT data FROM store_config WHERE store_key = $1 LIMIT 1`,
        [dbTenantId]
      );
      let txExistingConfig: Record<string, any> = {};
      if (existingCfgRes.rows && existingCfgRes.rows.length > 0 && existingCfgRes.rows[0].data) {
        txExistingConfig =
          typeof existingCfgRes.rows[0].data === 'string'
            ? JSON.parse(existingCfgRes.rows[0].data)
            : existingCfgRes.rows[0].data;
      }
      const currentConfig = { ...(preloadedConfig || {}), ...(txExistingConfig || {}) };

      const newStoreConfig = buildStoreConfigFromOnboardingDraft({
        draftData,
        currentConfig,
        industryId,
        contentDefaults,
        onboardingStatus: 'COMPLETED'
      });

      const configJson = JSON.stringify(newStoreConfig);
      const storeConfigId = generateDeterministicSystemId('STR_CFG', dbTenantId);

      await tx.query(
        `INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, CURRENT_TIMESTAMP)
         ON CONFLICT (store_key)
         DO UPDATE SET tenant_id = EXCLUDED.tenant_id, data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
        [storeConfigId, dbTenantId, dbTenantId, configJson]
      );

      const isDefault = isDefaultTenantIdentifier(dbTenantId);
      if (isDefault) {
        await tx.query(
          `INSERT INTO store_config (id, store_key, tenant_id, data, updated_at)
           VALUES ($1, 'default', $2, $3::jsonb, CURRENT_TIMESTAMP)
           ON CONFLICT (store_key)
           DO UPDATE SET tenant_id = EXCLUDED.tenant_id, data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
          [generateDeterministicSystemId('STR_CFG', 'default'), dbTenantId, configJson]
        );

        const sysPairs: Array<[string, string]> = [
          ['industry', industryId],
          ['industry_sector', industryId],
          ['template_configured', 'true']
        ];
        for (const [cfgKey, cfgVal] of sysPairs) {
          try {
            if (tx.isTransactional) {
              await tx.query('SAVEPOINT sp_sys_cfg');
            }
            await tx.query(
              `INSERT INTO system_configuration (id, config_key, config_value, last_updated)
               VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
               ON CONFLICT (config_key) DO UPDATE SET config_value = EXCLUDED.config_value, last_updated = CURRENT_TIMESTAMP`,
              [generateDeterministicSystemId(ID_PREFIX.CONFIG, cfgKey), cfgKey, cfgVal]
            );
            if (tx.isTransactional) {
              await tx.query('RELEASE SAVEPOINT sp_sys_cfg');
            }
          } catch {
            if (tx.isTransactional) {
              await tx.query('ROLLBACK TO SAVEPOINT sp_sys_cfg').catch(() => {});
            }
          }
        }
      }

      await triggerSetupTestHook('AFTER_CONFIG_WRITE', {
        tenantId: dbTenantId,
        idempotencyKey,
        attemptVersion,
        setupRunId: authoritativeRunId
      });

      const finalizedAt = await finalizeInitialSetupRunAndRevision({
        tx,
        dbTenantId,
        idempotencyKey,
        attemptVersion,
        templateVersion,
        userId,
        isDefault,
        txExistingConfig,
        newStoreConfig,
        configJson
      });
      if (finalizedAt) {
        committedCompletedAt = finalizedAt;
      }
    }, { secrets: options.secrets, createPoolFn: options.createPoolFn });

    invalidateTenantOnboardingCache(dbTenantId);
    invalidateAppCache('store_config:');
    invalidateAppCache('catalog_prods:');
    invalidateAppCache('auth_industry');
    if (isDefaultTenantIdentifier(dbTenantId)) {
      try {
        const committedCfg = await ConfigurationRepository.getConfig(dbTenantId);
        const existingDb = getCachedDb();
        if (existingDb) {
          existingDb.config = { ...(existingDb.config || {}), ...(committedCfg || {}), onboardingStatus: 'COMPLETED', storefrontSetupRequired: false };
          (existingDb as any)._hydratedFromRelational = false;
          setCachedDb(existingDb);
          setMemoryCachedDb(existingDb);
        }
      } catch {}
    }
  } catch (txErr: any) {
    await recordSetupFailureAudit({
      txErr,
      dbTenantId,
      idempotencyKey,
      attemptVersion,
      authoritativeRunId,
      secrets: options.secrets,
      createPoolFn: options.createPoolFn
    });
    throw txErr;
  }

  return {
    success: true,
    tenantId: dbTenantId,
    setupRunId: authoritativeRunId,
    attemptVersion,
    industryId,
    status: 'COMPLETED',
    completedAt: committedCompletedAt
  };
}
