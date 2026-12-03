import { transitionPaymentState } from '../../providers/stateMachine';
import { NormalizedPaymentStatus } from '../../providers/types';
import { CheckoutService } from '../../services/checkoutService';
import { OrderRepository, OrderEntity } from '../../database/repositories/orderRepository';
import { resolveTenantOnboardingState } from '../../middleware/tenantGuard';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { withDatabaseTransaction, DbTransactionClient } from '../../database/transaction';
import {
  PermanentWebhookRejectionError,
  StaleWebhookWorkerError,
  TransientWebhookError,
  triggerWebhookTestHook
} from './webhookHelpers';

export async function executeWebhookTransaction(params: {
  useNeon: boolean;
  isProd: boolean;
  reqSecrets: Record<string, any> | undefined;
  providerId: string;
  eventType: string;
  effectiveIdempotencyKey: string;
  claimedAttemptVersion: number;
  reqId: string;
  payload: any;
  executionResult: any;
  targetOrderId: string;
  targetStatus: NormalizedPaymentStatus;
}): Promise<{ committedOrderEntity: OrderEntity | null; committedTenantId: string | undefined }> {
  const {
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
  } = params;

  const hookBaseCtx = {
    idempotencyKey: effectiveIdempotencyKey,
    attemptVersion: claimedAttemptVersion,
    orderId: targetOrderId,
    providerId
  };

  let committedOrderEntity: OrderEntity | null = null;
  let committedTenantId: string | undefined;

  await triggerWebhookTestHook('AFTER_CLAIM', hookBaseCtx);

  await withDatabaseTransaction(async (tx: DbTransactionClient) => {
    if (useNeon) {
      const preLockRes = await tx.query(
        `SELECT id, status, attempt_version FROM webhook_events WHERE idempotency_key = $1 LIMIT 1${tx.isTransactional ? ' FOR UPDATE' : ''}`,
        [effectiveIdempotencyKey]
      );
      const preLockRow = preLockRes.rows?.[0];
      if (
        !preLockRow ||
        preLockRow.status !== 'processing' ||
        Number(preLockRow.attempt_version || 1) !== claimedAttemptVersion
      ) {
        throw new StaleWebhookWorkerError(
          `Webhook attempt v${claimedAttemptVersion} superseded before processing (current status=${preLockRow?.status}, v=${preLockRow?.attempt_version}).`
        );
      }
    }

    if (!targetOrderId || targetOrderId.toLowerCase() === 'unknown') {
      throw new PermanentWebhookRejectionError(
        'ORDER_NOT_FOUND',
        404,
        'Webhook payload is missing a valid order identifier.',
        'ORDER_NOT_FOUND: Webhook payload is missing a valid order identifier.',
        { orderId: targetOrderId || 'unknown' }
      );
    }

    const order = await OrderRepository.getOrderById(targetOrderId, undefined, useNeon ? tx : undefined);
    if (!order) {
      throw new PermanentWebhookRejectionError(
        'ORDER_NOT_FOUND',
        404,
        `Order '${targetOrderId}' does not exist.`,
        `ORDER_NOT_FOUND: Persisted order '${targetOrderId}' was not found.`,
        { orderId: targetOrderId }
      );
    }

    if (!order.tenantId || String(order.tenantId).trim() === '') {
      throw new PermanentWebhookRejectionError(
        'INVALID_TENANT',
        403,
        `Order '${targetOrderId}' does not belong to a resolved merchant store.`,
        `INVALID_TENANT: Order '${targetOrderId}' has unresolved tenant_id.`,
        { orderId: targetOrderId }
      );
    }

    const owningTenantId = resolveCanonicalTenantId(order.tenantId);
    committedTenantId = owningTenantId;

    const payloadTenantRaw = payload?.tenant_id ?? payload?.tenantId;
    if (payloadTenantRaw !== undefined && payloadTenantRaw !== null && String(payloadTenantRaw).trim() !== '') {
      const payloadCanonicalTenant = resolveCanonicalTenantId(String(payloadTenantRaw));
      if (payloadCanonicalTenant !== owningTenantId) {
        throw new PermanentWebhookRejectionError(
          'TENANT_MISMATCH',
          403,
          'Webhook tenant identifier does not match persisted order store.',
          `TENANT_MISMATCH: Payload tenant '${payloadCanonicalTenant}' does not match order store '${owningTenantId}'.`,
          { orderId: targetOrderId, tenantId: owningTenantId }
        );
      }
    }

    const onboardingResolution = await resolveTenantOnboardingState(owningTenantId, useNeon ? tx : undefined);
    if (onboardingResolution.unavailable) {
      throw new TransientWebhookError(
        'ONBOARDING_STATUS_UNAVAILABLE',
        503,
        onboardingResolution.message || 'Unable to verify store onboarding status.'
      );
    }

    if (!onboardingResolution.completed) {
      const code = onboardingResolution.reason === 'MISSING_TENANT' && isProd ? 'INVALID_TENANT' : 'STORE_SETUP_REQUIRED';
      const message =
        code === 'STORE_SETUP_REQUIRED'
          ? 'Store setup must be completed before payment webhooks can be processed.'
          : `Owning store '${owningTenantId}' is unavailable or inactive.`;
      throw new PermanentWebhookRejectionError(
        code,
        403,
        message,
        `${code}: Order '${targetOrderId}' belongs to store '${owningTenantId}' with onboarding status '${onboardingResolution.status || 'MISSING'}'.`,
        { orderId: targetOrderId, tenantId: owningTenantId }
      );
    }

    if (targetStatus === 'PAID') {
      const rawIncomingAmount = payload.payhere_amount ?? payload.amount ?? executionResult.amount;
      const incomingAmount = Number(rawIncomingAmount ?? 0);
      const incomingCurrency = String(payload.payhere_currency || payload.currency || executionResult.currency || 'LKR').toUpperCase();

      if (
        rawIncomingAmount !== undefined &&
        rawIncomingAmount !== null &&
        (Number.isNaN(incomingAmount) || incomingAmount <= 0 || Math.abs(incomingAmount - order.total) > 0.01)
      ) {
        throw new PermanentWebhookRejectionError(
          'AMOUNT_MISMATCH',
          400,
          'Payment amount does not match authoritative order total.',
          `AMOUNT_MISMATCH: Expected ${order.total}, received ${incomingAmount} for order '${targetOrderId}'.`,
          { orderId: targetOrderId, tenantId: owningTenantId }
        );
      }

      const expectedCurrency = String((order as any).currency || 'LKR').toUpperCase();
      if (incomingCurrency !== expectedCurrency) {
        throw new PermanentWebhookRejectionError(
          'CURRENCY_MISMATCH',
          400,
          'Payment currency does not match authoritative order currency.',
          `CURRENCY_MISMATCH: Expected ${expectedCurrency}, received ${incomingCurrency} for order '${targetOrderId}'.`,
          { orderId: targetOrderId, tenantId: owningTenantId }
        );
      }
    }

    await triggerWebhookTestHook('BEFORE_PAYMENT_UPDATE', hookBaseCtx);
    const stateTransition = await transitionPaymentState({
      paymentId: effectiveIdempotencyKey,
      orderId: targetOrderId,
      tenantId: owningTenantId,
      currentState: 'PENDING',
      requestedState: targetStatus,
      providerId,
      transactionId: executionResult.transactionId,
      requestId: reqId,
      webhookEventId: effectiveIdempotencyKey,
      reason: `Verified webhook notification: ${eventType}`,
      tx: useNeon ? tx : undefined
    });

    if (!stateTransition.success) {
      const errMsg = stateTransition.error || 'Payment state transition was rejected.';
      if (errMsg.includes('ONBOARDING_STATUS_UNAVAILABLE')) {
        throw new TransientWebhookError('ONBOARDING_STATUS_UNAVAILABLE', 503, errMsg);
      }
      if (errMsg.includes('ORDER_NOT_FOUND')) {
        throw new PermanentWebhookRejectionError('ORDER_NOT_FOUND', 404, errMsg, errMsg, { orderId: targetOrderId, tenantId: owningTenantId });
      }
      if (errMsg.includes('STORE_SETUP_REQUIRED')) {
        throw new PermanentWebhookRejectionError('STORE_SETUP_REQUIRED', 403, errMsg, errMsg, { orderId: targetOrderId, tenantId: owningTenantId });
      }
      throw new PermanentWebhookRejectionError(
        'STATE_TRANSITION_BLOCKED',
        409,
        errMsg,
        `STATE_TRANSITION_BLOCKED: ${errMsg}`,
        { orderId: targetOrderId, tenantId: owningTenantId }
      );
    }

    await triggerWebhookTestHook('BEFORE_ORDER_UPDATE', hookBaseCtx);
    if (targetStatus === 'PAID') {
      committedOrderEntity = await OrderRepository.updateOrderStatus(
        targetOrderId,
        'processing',
        'processing',
        owningTenantId,
        'Payment verified via webhook',
        'paid',
        { tx: useNeon ? tx : undefined, skipCacheSync: true }
      );
    } else if (targetStatus === 'FAILED' || targetStatus === 'CANCELLED' || targetStatus === 'EXPIRED') {
      committedOrderEntity = await OrderRepository.updateOrderStatus(
        targetOrderId,
        'cancelled',
        'cancelled',
        owningTenantId,
        `Payment ${targetStatus.toLowerCase()} via webhook notification`,
        'failed',
        { tx: useNeon ? tx : undefined, skipCacheSync: true }
      );
    }

    await triggerWebhookTestHook('BEFORE_INVENTORY_MUTATION', hookBaseCtx);
    if (targetStatus === 'PAID') {
      const invCommitted = await CheckoutService.commitInventoryReservation(targetOrderId, {
        tx: useNeon ? tx : undefined,
        skipLocalSync: true
      });
      if (!invCommitted) {
        throw new PermanentWebhookRejectionError(
          'STORE_SETUP_REQUIRED',
          403,
          'Inventory reservation commit was blocked.',
          `STORE_SETUP_REQUIRED: Inventory commit blocked for order '${targetOrderId}'.`,
          { orderId: targetOrderId, tenantId: owningTenantId }
        );
      }
    } else if (targetStatus === 'FAILED' || targetStatus === 'CANCELLED' || targetStatus === 'EXPIRED') {
      const invReleased = await CheckoutService.releaseInventoryReservation(targetOrderId, targetStatus, {
        tx: useNeon ? tx : undefined,
        skipLocalSync: true
      });
      if (!invReleased) {
        throw new PermanentWebhookRejectionError(
          'STORE_SETUP_REQUIRED',
          403,
          'Inventory reservation release was blocked.',
          `STORE_SETUP_REQUIRED: Inventory release blocked for order '${targetOrderId}'.`,
          { orderId: targetOrderId, tenantId: owningTenantId }
        );
      }
    }

    await triggerWebhookTestHook('BEFORE_WEBHOOK_COMPLETE', hookBaseCtx);
    if (useNeon) {
      const lockCheckRes = await tx.query(
        `SELECT id, status, attempt_version FROM webhook_events WHERE idempotency_key = $1 LIMIT 1${tx.isTransactional ? ' FOR UPDATE' : ''}`,
        [effectiveIdempotencyKey]
      );
      const lockRow = lockCheckRes.rows?.[0];
      if (
        !lockRow ||
        lockRow.status !== 'processing' ||
        Number(lockRow.attempt_version || 1) !== claimedAttemptVersion
      ) {
        throw new StaleWebhookWorkerError(
          `Webhook attempt v${claimedAttemptVersion} was superseded before commit (current status=${lockRow?.status}, v=${lockRow?.attempt_version}).`
        );
      }

      const compUpdRes = await tx.query(
        `UPDATE webhook_events
         SET status = 'completed',
             lease_expires_at = NULL,
             failure_reason = NULL,
             failure_classification = NULL,
             updated_at = CURRENT_TIMESTAMP
         WHERE idempotency_key = $1
           AND COALESCE(attempt_version, 1) = $2
           AND status = 'processing'
         RETURNING id, status`,
        [effectiveIdempotencyKey, claimedAttemptVersion]
      );
      if (!compUpdRes.rows || compUpdRes.rows.length === 0) {
        throw new StaleWebhookWorkerError(
          `Webhook attempt v${claimedAttemptVersion} completion update matched zero active rows.`
        );
      }
    }
  }, { secrets: reqSecrets });

  return { committedOrderEntity, committedTenantId };
}
