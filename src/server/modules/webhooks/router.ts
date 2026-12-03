import { Hono } from 'hono';
import { NormalizedPaymentStatus } from '../../providers/types';
import { logSanitizedEvent, getNeonSql, isUseNeon } from '../../kernel';
import { isProductionEnvironment } from '../../core/environment';
import { globalProviderRegistry } from '../../providers/registry';
import { InventoryReservationService } from '../../services/checkoutService';
import { EdgeAuthService } from '../../../services/authService';
import { OrderRepository } from '../../database/repositories/orderRepository';
import {
  type WebhookTestStage,
  type WebhookTestContext,
  setWebhookTestHook,
  clearWebhookTestHook,
  getIdempotencyRecord,
  setIdempotencyRecord,
  clearIdempotencyRecord,
  resolveDeterministicWebhookKey,
  IDEMPOTENCY_STORE,
  PermanentWebhookRejectionError,
  StaleWebhookWorkerError,
  TransientWebhookError,
  recordWebhookRejection,
  recordTransientWebhookFailure
} from './webhookHelpers';
import { claimOrShortCircuitWebhook } from './webhookClaimHelper';
import { executeWebhookTransaction } from './webhookTransactionProcessor';

export {
  type WebhookTestStage,
  type WebhookTestContext,
  setWebhookTestHook,
  clearWebhookTestHook,
  getIdempotencyRecord,
  setIdempotencyRecord,
  clearIdempotencyRecord,
  resolveDeterministicWebhookKey
};

export function createWebhookRouter() {
  const router = new Hono();

  // Provider-Neutral Webhook Endpoint with Signature Verification, Atomic Processing & Fencing
  router.post('/:provider', async (c) => {
    const providerId = c.req.param('provider').toLowerCase();
    const signature = c.req.header('X-Webhook-Signature') || c.req.header('X-Signature') || '';
    const idempotencyKey = c.req.header('Idempotency-Key') || c.req.header('X-Idempotency-Key') || c.req.header('X-Event-ID') || '';
    const reqId = c.req.header('X-Request-ID') || 'unknown';

    let payload: any = {};
    try {
      payload = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON_PAYLOAD', message: 'Malformed JSON payload.' }, 400);
    }

    const effectiveIdempotencyKey = resolveDeterministicWebhookKey(providerId, idempotencyKey, payload);

    const providerAdapter = globalProviderRegistry.getPaymentProvider(providerId);
    let isVerified = false;
    let webhookResult: any = null;

    if (providerAdapter) {
      const headersMap: Record<string, string> = {
        'x-webhook-signature': signature,
        'x-signature': signature
      };
      webhookResult = await providerAdapter.handleWebhook(headersMap, payload);
      isVerified = Boolean(webhookResult?.signatureVerified);
    }

    if (!isVerified) {
      logSanitizedEvent('warn', 'webhook_signature_failure', `Webhook signature verification failed for provider '${providerId}'`, {
        provider: providerId,
        idempotencyKey: effectiveIdempotencyKey,
        reqId
      });
      return c.json({ error: 'UNAUTHORIZED_WEBHOOK', message: 'Webhook signature verification failed.' }, 401);
    }

    const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
    const eventType = webhookResult?.eventType || payload.event || payload.type || 'payment_notification';
    const sql = getNeonSql();
    const useNeon = isUseNeon();
    const isProd = isProductionEnvironment(reqSecrets);

    if (isProd && (!useNeon || !sql)) {
      return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative database connection is unavailable in production.' }, 503);
    }

    const claim = await claimOrShortCircuitWebhook({
      c,
      sql,
      useNeon,
      providerId,
      eventType,
      effectiveIdempotencyKey,
      reqId
    });
    if (claim.earlyResponse) {
      return claim.earlyResponse;
    }

    const claimedAttemptVersion = claim.claimedAttemptVersion;
    setIdempotencyRecord(effectiveIdempotencyKey, 'processing');

    const executionResult = webhookResult || {
      processed: true,
      provider: providerId,
      eventType,
      paymentStatus: payload.status === 'PAID' ? 'PAID' : 'PENDING',
      orderId: payload.order_id || payload.merchantRef || 'unknown',
      transactionId:
        payload.payment_id ||
        payload.txnId ||
        payload.transaction_id ||
        payload.koko_txn_id ||
        `TXN-${providerId}-${payload.order_id || payload.merchantRef || 'unknown'}`,
      timestamp: new Date().toISOString()
    };

    const targetOrderId = String(executionResult.orderId || '').trim();
    const targetStatus = (executionResult.paymentStatus || 'PENDING') as NormalizedPaymentStatus;

    try {
      const { committedOrderEntity, committedTenantId } = await executeWebhookTransaction({
        useNeon,
        isProd,
        reqSecrets,
        providerId,
        eventType,
        effectiveIdempotencyKey,
        claimedAttemptVersion,
        reqId,
        payload,
        executionResult,
        targetOrderId,
        targetStatus
      });

      setIdempotencyRecord(effectiveIdempotencyKey, 'completed', executionResult);
      if (committedOrderEntity && committedTenantId) {
        await OrderRepository.syncOrderToCache(committedOrderEntity, committedTenantId);
      }
      if (targetStatus === 'PAID') {
        await InventoryReservationService.syncLocalCommittedOrder(targetOrderId);
      } else if (targetStatus === 'FAILED' || targetStatus === 'CANCELLED' || targetStatus === 'EXPIRED') {
        InventoryReservationService.syncLocalReleasedOrder(targetOrderId);
      }

      logSanitizedEvent('info', 'webhook_processed', `Verified webhook '${eventType}' processed for provider '${providerId}'`, {
        provider: providerId,
        eventType,
        idempotencyKey: effectiveIdempotencyKey,
        paymentStatus: executionResult.paymentStatus || 'PAID',
        reqId
      });

      return c.json({
        success: true,
        status: 'PROCESSED',
        provider: providerId,
        eventType,
        idempotencyKey: effectiveIdempotencyKey,
        paymentStatus: executionResult.paymentStatus || 'PAID',
        message: `Webhook event '${eventType}' processed successfully.`
      }, 200);
    } catch (procErr: any) {
      if (procErr instanceof StaleWebhookWorkerError || procErr?.code === 'FENCING_TOKEN_SUPERSEDED') {
        return c.json({
          success: false,
          status: 'STALE_WORKER_FENCED',
          code: 'FENCING_TOKEN_SUPERSEDED',
          error: 'FENCING_TOKEN_SUPERSEDED',
          message: procErr?.message || 'Stale webhook worker attempt was fenced out.',
          event_id: effectiveIdempotencyKey
        }, 409);
      }

      if (procErr instanceof PermanentWebhookRejectionError) {
        await recordWebhookRejection({
          sql,
          isProd,
          providerId,
          eventType,
          effectiveIdempotencyKey,
          claimedAttemptVersion,
          reqId,
          orderId: procErr.orderId || targetOrderId || 'unknown',
          tenantId: procErr.tenantId,
          code: procErr.code,
          message: procErr.message,
          detail: procErr.detail,
          httpStatus: procErr.httpStatus
        });
        return c.json({
          success: false,
          status: 'REJECTED',
          code: procErr.code,
          error: procErr.code,
          message: procErr.message,
          event_id: effectiveIdempotencyKey
        }, procErr.httpStatus);
      }

      const transientCode = procErr?.code || 'WEBHOOK_TRANSIENT_FAILURE';
      const transientMsg = procErr?.message || 'Unexpected error processing webhook event.';
      const httpStatus: 500 | 503 = procErr instanceof TransientWebhookError ? procErr.httpStatus : 503;

      await recordTransientWebhookFailure({
        sql,
        isProd,
        providerId,
        eventType,
        effectiveIdempotencyKey,
        claimedAttemptVersion,
        reqId,
        orderId: targetOrderId || 'unknown',
        code: transientCode,
        detail: `${transientCode}: ${transientMsg}`
      });

      return c.json({
        success: false,
        status: 'TRANSIENT_FAILURE',
        retryable: true,
        code: transientCode,
        error: transientCode,
        message: transientMsg,
        event_id: effectiveIdempotencyKey
      }, httpStatus);
    }
  });

  router.get('/status/audit', EdgeAuthService.middleware('Staff'), async (c) => {
    const providerStatuses = globalProviderRegistry.getHealthSummary();
    return c.json({
      status: 'ok',
      idempotencyRecordCount: IDEMPOTENCY_STORE.size,
      supportedProviders: providerStatuses.map(p => p.id),
      providerHealth: providerStatuses,
      timestamp: new Date().toISOString()
    }, 200);
  });

  return router;
}
