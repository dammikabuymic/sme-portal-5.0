import { generateRawUuid } from '../../../utils/idGenerator';
import type { DbTransactionClient } from '../../database/transaction';
import { computeChangedConfigFields } from './setupTypesAndMapping';

export async function finalizeInitialSetupRunAndRevision(params: {
  tx: DbTransactionClient;
  dbTenantId: string;
  idempotencyKey: string;
  attemptVersion: number;
  templateVersion: string;
  userId: string;
  isDefault: boolean;
  txExistingConfig: Record<string, any>;
  newStoreConfig: Record<string, any>;
  configJson: string;
}): Promise<string | null> {
  const {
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
  } = params;

  const lockRunRes = await tx.query(
    `SELECT id, status, attempt_version
     FROM store_initial_setup_runs
     WHERE tenant_id = $1 AND idempotency_key = $2
     FOR UPDATE`,
    [dbTenantId, idempotencyKey]
  );
  const lockedRun = lockRunRes.rows?.[0];
  if (!lockedRun || lockedRun.status !== 'RUNNING' || Number(lockedRun.attempt_version) !== attemptVersion) {
    throw new Error(
      `FENCING_TOKEN_SUPERSEDED: Setup attempt v${attemptVersion} was superseded before commit (current status=${lockedRun?.status}, v=${lockedRun?.attempt_version}).`
    );
  }

  const lockTenantRes = await tx.query(
    `SELECT id, onboarding_status
     FROM tenants
     WHERE id = $1 OR system_uid = $1
     FOR UPDATE`,
    [dbTenantId]
  );
  const lockedTenant = lockTenantRes.rows?.[0];
  if (!lockedTenant || lockedTenant.onboarding_status === 'COMPLETED') {
    throw new Error('ONBOARDING_ALREADY_COMPLETED: Store onboarding is already marked completed for this tenant.');
  }

  const runUpdateRes = await tx.query(
    `UPDATE store_initial_setup_runs
     SET status = 'SUCCESS',
         completed_at = CURRENT_TIMESTAMP,
         lease_expires_at = NULL,
         error_code = NULL,
         error_message = NULL
     WHERE tenant_id = $1
       AND idempotency_key = $2
       AND attempt_version = $3
       AND status = 'RUNNING'
     RETURNING id, attempt_version, completed_at`,
    [dbTenantId, idempotencyKey, attemptVersion]
  );

  if (!runUpdateRes.rows || runUpdateRes.rows.length !== 1) {
    throw new Error(
      `FENCING_TOKEN_SUPERSEDED: Could not finalize setup attempt v${attemptVersion}; ownership was lost.`
    );
  }

  const committedAt = runUpdateRes.rows[0].completed_at
    ? new Date(runUpdateRes.rows[0].completed_at).toISOString()
    : null;

  await tx.query(
    `UPDATE store_initial_setup_attempts
     SET status = 'SUCCESS',
         completed_at = CURRENT_TIMESTAMP,
         error_code = NULL,
         error_message = NULL
     WHERE tenant_id = $1
       AND idempotency_key = $2
       AND attempt_version = $3
       AND status = 'RUNNING'`,
    [dbTenantId, idempotencyKey, attemptVersion]
  );

  try {
    if (tx.isTransactional) {
      await tx.query(`SAVEPOINT sp_setup_rev`);
    }
    const changed = computeChangedConfigFields(txExistingConfig, newStoreConfig);
    await tx.query(
      `INSERT INTO store_config_revisions (
         id, tenant_id, store_key, revision_version,
         previous_data, new_data, changed_fields,
         actor_id, actor_email, actor_role, operation_mode,
         change_reason, onboarding_status_snapshot, confirmed_overwrite
       ) VALUES (
         $1, $2, $3, 1,
         $4::jsonb, $5::jsonb, $6::jsonb,
         $7, NULL, 'MerchantAdmin', 'INITIAL_SETUP',
         'Initial store setup completion', 'COMPLETED', FALSE
       )
       ON CONFLICT (tenant_id, revision_version) DO NOTHING`,
      [
        `CFGREV-${generateRawUuid().replace(/-/g, '').slice(0, 12).toUpperCase()}`,
        dbTenantId,
        isDefault ? 'default' : dbTenantId,
        JSON.stringify(txExistingConfig || {}),
        configJson,
        JSON.stringify(changed),
        userId
      ]
    );
    if (tx.isTransactional) {
      await tx.query(`RELEASE SAVEPOINT sp_setup_rev`);
    }
  } catch {
    if (tx.isTransactional) {
      await tx.query(`ROLLBACK TO SAVEPOINT sp_setup_rev`).catch(() => {});
    }
  }

  await tx.query(
    `UPDATE tenants
     SET onboarding_status = 'COMPLETED',
         onboarding_completed_at = CURRENT_TIMESTAMP,
         setup_template_version = $2,
         lifecycle_status = 'ACTIVE',
         onboarding_invitation_token = NULL,
         onboarding_invitation_expires_at = NULL
     WHERE id = $1 OR system_uid = $1`,
    [dbTenantId, templateVersion]
  );

  return committedAt;
}
