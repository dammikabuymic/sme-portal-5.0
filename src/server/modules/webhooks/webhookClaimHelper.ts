import { Context } from 'hono';
import { logSanitizedEvent } from '../../kernel';
import { generateWebhookEventId } from '../../../utils/idGenerator';
import {
  WEBHOOK_LEASE_TTL_MS,
  getIdempotencyRecord,
  resolveRejectionMetadata
} from './webhookHelpers';

export async function claimOrShortCircuitWebhook(params: {
  c: Context;
  sql: any;
  useNeon: boolean;
  providerId: string;
  eventType: string;
  effectiveIdempotencyKey: string;
  reqId: string;
}): Promise<{ earlyResponse?: Response; claimedAttemptVersion: number }> {
  const { c, sql, useNeon, providerId, eventType, effectiveIdempotencyKey, reqId } = params;
  let claimedAttemptVersion = 1;
  const leaseExpiresAt = new Date(Date.now() + WEBHOOK_LEASE_TTL_MS).toISOString();

  if (useNeon && sql) {
    try {
      const inspectAndHandleExisting = async (row: any) => {
        if (row.status === 'completed') {
          return c.json({
            success: true,
            status: 'IDEMPOTENT_SUCCESS',
            message: 'Webhook event was previously processed successfully.',
            event_id: effectiveIdempotencyKey
          }, 200);
        }
        if (row.status === 'failed') {
          const rejected = resolveRejectionMetadata(row.failure_reason, getIdempotencyRecord(effectiveIdempotencyKey)?.result);
          logSanitizedEvent('info', 'webhook_duplicate_rejected_hit', `Duplicate rejected webhook event blocked for key '${effectiveIdempotencyKey}'`, {
            provider: providerId,
            idempotencyKey: effectiveIdempotencyKey,
            code: rejected.code
          });
          return c.json({
            success: false,
            status: 'REJECTED',
            duplicate: true,
            code: rejected.code,
            error: rejected.code,
            message: rejected.message,
            failureReason: row.failure_reason || rejected.message,
            event_id: effectiveIdempotencyKey
          }, rejected.statusCode);
        }

        const canAttemptReclaim = row.status === 'retry_pending' || row.status === 'processing';
        if (canAttemptReclaim) {
          const prevVersion = Number(row.attempt_version || 1);
          const reclaimRes = await sql`
            UPDATE webhook_events
            SET status = 'processing',
                attempt_version = COALESCE(attempt_version, 1) + 1,
                lease_expires_at = ${leaseExpiresAt},
                request_id = ${reqId},
                failure_reason = NULL,
                failure_classification = NULL,
                updated_at = CURRENT_TIMESTAMP
            WHERE idempotency_key = ${effectiveIdempotencyKey}
              AND COALESCE(attempt_version, 1) = ${prevVersion}
              AND (
                status = 'retry_pending'
                OR (
                  status = 'processing'
                  AND (lease_expires_at IS NULL OR lease_expires_at < CURRENT_TIMESTAMP)
                )
              )
            RETURNING id, attempt_version, status;
          `;
          if (reclaimRes && reclaimRes.length > 0) {
            claimedAttemptVersion = Number(reclaimRes[0].attempt_version || (prevVersion + 1));
            return null;
          }
        }

        return c.json({
          success: false,
          status: 'IN_PROGRESS',
          message: 'Webhook event is currently being processed by another worker.',
          event_id: effectiveIdempotencyKey
        }, 409);
      };

      const existingRows = await sql`
        SELECT status, failure_reason, failure_classification, attempt_version, lease_expires_at
        FROM webhook_events
        WHERE idempotency_key = ${effectiveIdempotencyKey}
        LIMIT 1;
      `;

      if (existingRows && existingRows.length > 0) {
        const earlyResponse = await inspectAndHandleExisting(existingRows[0]);
        if (earlyResponse) return { earlyResponse, claimedAttemptVersion };
      } else {
        const webhookUid = generateWebhookEventId(providerId);
        const insertRes = await sql`
          INSERT INTO webhook_events (
            id, webhook_uid, provider, event_id, event_type, idempotency_key, status, request_id, attempt_version, lease_expires_at
          )
          VALUES (
            ${webhookUid}, ${webhookUid}, ${providerId}, ${effectiveIdempotencyKey}, ${eventType}, ${effectiveIdempotencyKey}, ${'processing'}, ${reqId}, ${1}, ${leaseExpiresAt}
          )
          ON CONFLICT (idempotency_key) DO NOTHING
          RETURNING id, attempt_version, status;
        `;

        if (!insertRes || insertRes.length === 0) {
          const checkAgain = await sql`
            SELECT status, failure_reason, failure_classification, attempt_version, lease_expires_at
            FROM webhook_events
            WHERE idempotency_key = ${effectiveIdempotencyKey}
            LIMIT 1;
          `;
          if (checkAgain && checkAgain.length > 0) {
            const earlyResponse = await inspectAndHandleExisting(checkAgain[0]);
            if (earlyResponse) return { earlyResponse, claimedAttemptVersion };
          }
          return {
            earlyResponse: c.json({
              success: false,
              status: 'IN_PROGRESS',
              message: 'Webhook event is currently being processed by another worker.',
              event_id: effectiveIdempotencyKey
            }, 409),
            claimedAttemptVersion
          };
        }

        claimedAttemptVersion = Number(insertRes[0].attempt_version || 1);
      }
      return { claimedAttemptVersion };
    } catch (claimErr: any) {
      logSanitizedEvent('error', 'webhook_claim_transient_error', claimErr?.message || 'Database error during webhook claim', {
        provider: providerId,
        idempotencyKey: effectiveIdempotencyKey,
        reqId
      });
      return {
        earlyResponse: c.json({
          success: false,
          status: 'TRANSIENT_FAILURE',
          retryable: true,
          code: 'DATABASE_UNAVAILABLE',
          error: 'DATABASE_UNAVAILABLE',
          message: 'Webhook database claim failed due to a transient error. Safe to retry.',
          event_id: effectiveIdempotencyKey
        }, 503),
        claimedAttemptVersion
      };
    }
  }

  const existing = getIdempotencyRecord(effectiveIdempotencyKey);
  if (existing) {
    logSanitizedEvent('info', 'webhook_idempotency_hit', `Duplicate webhook event detected for key '${effectiveIdempotencyKey}'`, {
      provider: providerId,
      idempotencyKey: effectiveIdempotencyKey,
      status: existing.status
    });
    if (existing.status === 'completed') {
      return {
        earlyResponse: c.json({
          success: true,
          status: 'IDEMPOTENT_SUCCESS',
          message: 'Webhook event was previously processed successfully.',
          event_id: effectiveIdempotencyKey,
          data: existing.result
        }, 200),
        claimedAttemptVersion
      };
    }
    if (existing.status === 'processing') {
      return {
        earlyResponse: c.json({
          success: false,
          status: 'IN_PROGRESS',
          message: 'Webhook event is currently being processed by another worker.',
          event_id: effectiveIdempotencyKey
        }, 409),
        claimedAttemptVersion
      };
    }
    if (existing.status === 'failed') {
      const rejected = resolveRejectionMetadata(existing.result?.reason, existing.result);
      return {
        earlyResponse: c.json({
          success: false,
          status: 'REJECTED',
          duplicate: true,
          code: rejected.code,
          error: rejected.code,
          message: rejected.message,
          failureReason: existing.result?.reason || rejected.message,
          event_id: effectiveIdempotencyKey
        }, rejected.statusCode),
        claimedAttemptVersion
      };
    }
  }

  return { claimedAttemptVersion };
}
