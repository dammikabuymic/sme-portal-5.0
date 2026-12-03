import { generateDeterministicSystemId } from '../../../utils/idGenerator';
import { withDatabaseTransaction, DbTransactionClient } from '../../database/transaction';
import { sanitizeSetupError, triggerSetupTestHook } from './setupTypesAndMapping';

export async function claimInitialSetupRun(params: {
  candidateRunId: string;
  dbTenantId: string;
  idempotencyKey: string;
  industryId: string;
  templateVersion: string;
  userId: string;
  secrets?: Record<string, any> | null;
  createPoolFn?: (connectionString: string) => any;
}) {
  const { candidateRunId, dbTenantId, idempotencyKey, industryId, templateVersion, userId, secrets, createPoolFn } = params;

  return await withDatabaseTransaction(async (claimTx: DbTransactionClient) => {
    const claimRes = await claimTx.query(
      `INSERT INTO store_initial_setup_runs (
         id, tenant_id, idempotency_key, industry_id, template_version,
         status, user_id, attempt_version, started_at, lease_expires_at
       )
       VALUES (
         $1, $2, $3, $4, $5,
         'RUNNING', $6, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '10 minutes'
       )
       ON CONFLICT (tenant_id, idempotency_key)
       DO UPDATE SET
         industry_id = EXCLUDED.industry_id,
         template_version = EXCLUDED.template_version,
         status = 'RUNNING',
         user_id = EXCLUDED.user_id,
         attempt_version = store_initial_setup_runs.attempt_version + 1,
         started_at = CURRENT_TIMESTAMP,
         lease_expires_at = CURRENT_TIMESTAMP + INTERVAL '10 minutes',
         failed_at = NULL,
         error_code = NULL,
         error_message = NULL
       WHERE store_initial_setup_runs.status IN ('FAILED', 'PENDING')
          OR (
            store_initial_setup_runs.status = 'RUNNING'
            AND (
              store_initial_setup_runs.started_at < NOW() - INTERVAL '10 minutes'
              OR (
                store_initial_setup_runs.lease_expires_at IS NOT NULL
                AND store_initial_setup_runs.lease_expires_at < CURRENT_TIMESTAMP
              )
            )
          )
       RETURNING id, attempt_version, status`,
      [candidateRunId, dbTenantId, idempotencyKey, industryId, templateVersion, userId]
    );

    if (!claimRes.rows || claimRes.rows.length === 0) {
      const existingRes = await claimTx.query(
        `SELECT id, status, attempt_version, industry_id, completed_at
         FROM store_initial_setup_runs
         WHERE tenant_id = $1 AND idempotency_key = $2
         LIMIT 1`,
        [dbTenantId, idempotencyKey]
      );
      const existing = existingRes.rows?.[0];
      if (existing?.status === 'SUCCESS') {
        return {
          claimed: false as const,
          alreadySucceeded: true as const,
          existing
        };
      }
      if (existing?.status === 'RUNNING') {
        throw new Error('TRANSACTION_IN_PROGRESS: A store setup run is currently in progress for this idempotency key.');
      }
      throw new Error('SETUP_CONCURRENCY_CONFLICT: Could not acquire setup run execution lock for this idempotency key.');
    }

    const claimedRow = claimRes.rows[0];
    const authoritativeRunId = String(claimedRow.id || candidateRunId);
    const attemptVersion = Number(claimedRow.attempt_version);
    const attemptId = generateDeterministicSystemId(
      'SETAT',
      `${dbTenantId}:${idempotencyKey}:v${attemptVersion}`,
      `V${attemptVersion}`
    );

    await claimTx.query(
      `INSERT INTO store_initial_setup_attempts (
         id, setup_run_id, tenant_id, idempotency_key, attempt_version,
         user_id, industry_id, template_version, status, started_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'RUNNING', CURRENT_TIMESTAMP)
       ON CONFLICT (tenant_id, idempotency_key, attempt_version) DO NOTHING`,
      [attemptId, authoritativeRunId, dbTenantId, idempotencyKey, attemptVersion, userId, industryId, templateVersion]
    );

    return {
      claimed: true as const,
      alreadySucceeded: false as const,
      authoritativeRunId,
      attemptVersion
    };
  }, { secrets, createPoolFn });
}

export async function recordSetupFailureAudit(params: {
  txErr: any;
  dbTenantId: string;
  idempotencyKey: string;
  attemptVersion: number;
  authoritativeRunId: string;
  secrets?: Record<string, any> | null;
  createPoolFn?: (connectionString: string) => any;
}): Promise<void> {
  const { txErr, dbTenantId, idempotencyKey, attemptVersion, authoritativeRunId, secrets, createPoolFn } = params;
  try {
    const { errorCode, errorMessage } = sanitizeSetupError(txErr);

    await triggerSetupTestHook('BEFORE_FAILURE_AUDIT_COMMIT', {
      tenantId: dbTenantId,
      idempotencyKey,
      attemptVersion,
      setupRunId: authoritativeRunId
    });

    await withDatabaseTransaction(async (auditTx: DbTransactionClient) => {
      await auditTx.query(
        `UPDATE store_initial_setup_runs
         SET status = 'FAILED',
             failed_at = CURRENT_TIMESTAMP,
             lease_expires_at = NULL,
             error_code = $4,
             error_message = $5
         WHERE tenant_id = $1
           AND idempotency_key = $2
           AND attempt_version = $3
           AND status = 'RUNNING'
           AND status != 'SUCCESS'`,
        [dbTenantId, idempotencyKey, attemptVersion, errorCode, errorMessage]
      );

      await auditTx.query(
        `UPDATE store_initial_setup_attempts
         SET status = 'FAILED',
             failed_at = CURRENT_TIMESTAMP,
             error_code = $4,
             error_message = $5
         WHERE tenant_id = $1
           AND idempotency_key = $2
           AND attempt_version = $3
           AND status = 'RUNNING'
           AND status != 'SUCCESS'`,
        [dbTenantId, idempotencyKey, attemptVersion, errorCode, errorMessage]
      );
    }, { secrets, createPoolFn });
  } catch (auditErr: any) {
    const safeAuditErr = sanitizeSetupError(auditErr);
    console.error('[InitialStoreSetup] Failed to record setup failure audit:', safeAuditErr.errorMessage);
  }
}
