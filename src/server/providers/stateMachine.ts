import { NormalizedPaymentStatus } from './types';
import { logSanitizedEvent, getNeonSql, isUseNeon } from '../kernel';
import { resolveTenantOnboardingState } from '../middleware/tenantGuard';
import { generatePaymentAuditId, resolveCanonicalTenantId } from '../../utils/idGenerator';
import type { DbTransactionClient } from '../database/transaction';

export interface PaymentStateTransitionRequest {
  paymentId: string;
  orderId: string;
  tenantId?: string;
  currentState: NormalizedPaymentStatus;
  requestedState: NormalizedPaymentStatus;
  providerId: string;
  transactionId?: string;
  requestId?: string;
  webhookEventId?: string;
  actor?: string;
  reason?: string;
  tx?: DbTransactionClient;
}

export interface PaymentStateTransitionResult {
  success: boolean;
  allowed: boolean;
  previousState: NormalizedPaymentStatus;
  newState: NormalizedPaymentStatus;
  error?: string;
}

// Valid transition mapping rules
const VALID_TRANSITIONS: Record<NormalizedPaymentStatus, NormalizedPaymentStatus[]> = {
  CREATED: ['PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
  PENDING: ['AUTHORIZED', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
  AUTHORIZED: ['PAID', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUNDED'],
  PAID: ['REFUNDED', 'PARTIALLY_REFUNDED'],
  FAILED: ['PENDING'], // Allowed only if retried via authorized payment initialization
  CANCELLED: ['PENDING'], // Allowed only if customer re-initiates payment checkout
  EXPIRED: ['PENDING'],
  REFUNDED: [],
  PARTIALLY_REFUNDED: ['REFUNDED'],
  UNKNOWN: ['CREATED', 'PENDING', 'FAILED', 'PAID']
};

export function canTransitionPaymentState(
  currentState: NormalizedPaymentStatus,
  requestedState: NormalizedPaymentStatus
): boolean {
  if (currentState === requestedState) return true; // Idempotent same-state check
  const allowedNextStates = VALID_TRANSITIONS[currentState] || [];
  return allowedNextStates.includes(requestedState);
}

function normalizePersistedPaymentState(raw?: string | null): NormalizedPaymentStatus | null {
  if (!raw) return null;
  const upper = String(raw).trim().toUpperCase() as NormalizedPaymentStatus;
  return upper in VALID_TRANSITIONS ? upper : null;
}

export async function transitionPaymentState(
  req: PaymentStateTransitionRequest
): Promise<PaymentStateTransitionResult> {
  const initialAllowed = canTransitionPaymentState(req.currentState, req.requestedState);

  if (!initialAllowed) {
    const errorMsg = `Invalid payment state transition requested: Cannot transition from '${req.currentState}' to '${req.requestedState}' for order '${req.orderId}'`;
    logSanitizedEvent('warn', 'payment_state_transition_blocked', errorMsg, {
      paymentId: req.paymentId,
      orderId: req.orderId,
      currentState: req.currentState,
      requestedState: req.requestedState,
      providerId: req.providerId
    });

    return {
      success: false,
      allowed: false,
      previousState: req.currentState,
      newState: req.currentState,
      error: errorMsg
    };
  }

  if (!req.orderId || String(req.orderId).trim().toLowerCase() === 'unknown') {
    const errorMsg = 'ORDER_NOT_FOUND: Cannot transition payment state without a valid order identifier.';
    logSanitizedEvent('warn', 'payment_state_transition_unknown_order', errorMsg, {
      paymentId: req.paymentId,
      orderId: req.orderId,
      providerId: req.providerId
    });
    return {
      success: false,
      allowed: false,
      previousState: req.currentState,
      newState: req.currentState,
      error: errorMsg
    };
  }

  const sql = getNeonSql();
  const tx = req.tx;
  let authoritativeTenantId = resolveCanonicalTenantId(req.tenantId);
  let effectivePrevState: NormalizedPaymentStatus = req.currentState;

  if (isUseNeon() && (tx || sql)) {
    const queryDb = async (sqlText: string, params: any[]): Promise<any[]> => {
      if (tx) {
        const res = await tx.query(sqlText, params);
        return res.rows || [];
      }
      if (typeof sql.query === 'function') {
        const res = await sql.query(sqlText, params);
        return Array.isArray(res) ? res : (res?.rows || []);
      }
      return await sql(sqlText, params);
    };

    const orderRows = tx
      ? await queryDb(`SELECT id, tenant_id FROM orders WHERE id = $1 LIMIT 1`, [req.orderId])
      : await sql`SELECT id, tenant_id FROM orders WHERE id = ${req.orderId} LIMIT 1;`;

    if (!orderRows || orderRows.length === 0) {
      const errorMsg = `ORDER_NOT_FOUND: Cannot transition payment state for nonexistent order '${req.orderId}'.`;
      logSanitizedEvent('warn', 'payment_state_transition_unknown_order', errorMsg, {
        paymentId: req.paymentId,
        orderId: req.orderId,
        providerId: req.providerId
      });
      return {
        success: false,
        allowed: false,
        previousState: req.currentState,
        newState: req.currentState,
        error: errorMsg
      };
    }

    authoritativeTenantId = resolveCanonicalTenantId(orderRows[0].tenant_id || req.tenantId);
    const onboardingResolution = await resolveTenantOnboardingState(authoritativeTenantId, tx);
    if (onboardingResolution.unavailable) {
      const errorMsg = `ONBOARDING_STATUS_UNAVAILABLE: Cannot verify store onboarding state for order '${req.orderId}'.`;
      logSanitizedEvent('warn', 'payment_state_transition_status_unavailable', errorMsg, {
        paymentId: req.paymentId,
        orderId: req.orderId,
        tenantId: authoritativeTenantId,
        reason: onboardingResolution.reason,
        providerId: req.providerId
      });
      return {
        success: false,
        allowed: false,
        previousState: req.currentState,
        newState: req.currentState,
        error: errorMsg
      };
    }
    if (!onboardingResolution.completed) {
      const errorMsg = `STORE_SETUP_REQUIRED: Cannot transition payment state for order '${req.orderId}' while store onboarding is '${onboardingResolution.status || 'UNVERIFIED'}'.`;
      logSanitizedEvent('warn', 'payment_state_transition_incomplete_store', errorMsg, {
        paymentId: req.paymentId,
        orderId: req.orderId,
        tenantId: authoritativeTenantId,
        onboardingStatus: onboardingResolution.status,
        reason: onboardingResolution.reason,
        providerId: req.providerId
      });
      return {
        success: false,
        allowed: false,
        previousState: req.currentState,
        newState: req.currentState,
        error: errorMsg
      };
    }

    // Lock and verify authoritative persisted payment state when present; propagate DB errors cleanly (never swallow!)
    const paymentRows = tx
      ? await queryDb(
          `SELECT id, payment_id, normalized_status FROM payments
           WHERE id = $1
              OR payment_id = $2
              OR idempotency_key = $3
              OR order_id = $4
           LIMIT 1${tx.isTransactional ? ' FOR UPDATE' : ''}`,
          [req.paymentId, req.paymentId, req.paymentId, req.orderId]
        )
      : await sql`
          SELECT id, payment_id, normalized_status FROM payments
          WHERE id = ${req.paymentId}
             OR payment_id = ${req.paymentId}
             OR idempotency_key = ${req.paymentId}
             OR order_id = ${req.orderId}
          LIMIT 1;
        `;

    const persistedState = normalizePersistedPaymentState(paymentRows?.[0]?.normalized_status);
    if (persistedState) {
      effectivePrevState = persistedState;
      if (!canTransitionPaymentState(persistedState, req.requestedState)) {
        const errorMsg = `Invalid payment state transition requested: Cannot transition from persisted state '${persistedState}' to '${req.requestedState}' for order '${req.orderId}'`;
        logSanitizedEvent('warn', 'payment_state_transition_blocked', errorMsg, {
          paymentId: req.paymentId,
          orderId: req.orderId,
          currentState: persistedState,
          requestedState: req.requestedState,
          providerId: req.providerId
        });
        return {
          success: false,
          allowed: false,
          previousState: persistedState,
          newState: persistedState,
          error: errorMsg
        };
      }
    }

    const auditId = generatePaymentAuditId(req.providerId);
    const resolvedPkId = paymentRows?.[0]?.id;
    const resolvedPaymentUid = paymentRows?.[0]?.payment_id
      ? String(paymentRows[0].payment_id)
      : (resolvedPkId !== undefined && resolvedPkId !== null ? String(resolvedPkId) : null);

    if (resolvedPaymentUid) {
      if (tx) {
        await queryDb(
          `INSERT INTO payment_audit_logs (
             id, audit_uid, payment_id, order_id, tenant_id, previous_state, new_state, provider_id, transaction_id, request_id, webhook_event_id, actor, reason
           ) VALUES (
             $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
           )`,
          [
            auditId,
            auditId,
            resolvedPaymentUid,
            req.orderId,
            authoritativeTenantId,
            effectivePrevState,
            req.requestedState,
            req.providerId,
            req.transactionId || null,
            req.requestId || null,
            req.webhookEventId || null,
            req.actor || 'SYSTEM',
            req.reason || 'State transition'
          ]
        );
        await queryDb(
          `UPDATE payments
           SET normalized_status = $1,
               transaction_id = COALESCE($2, transaction_id),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3 OR order_id = $4 OR idempotency_key = $5`,
          [req.requestedState, req.transactionId || null, resolvedPkId, req.orderId, req.paymentId]
        );
      } else {
        await sql`
          INSERT INTO payment_audit_logs (
            id, audit_uid, payment_id, order_id, tenant_id, previous_state, new_state, provider_id, transaction_id, request_id, webhook_event_id, actor, reason
          ) VALUES (
            ${auditId}, ${auditId}, ${resolvedPaymentUid}, ${req.orderId}, ${authoritativeTenantId}, ${effectivePrevState}, ${req.requestedState}, ${req.providerId}, ${req.transactionId || null}, ${req.requestId || null}, ${req.webhookEventId || null}, ${req.actor || 'SYSTEM'}, ${req.reason || 'State transition'}
          );
        `;
        await sql`
          UPDATE payments
          SET normalized_status = ${req.requestedState},
              transaction_id = COALESCE(${req.transactionId}, transaction_id),
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${resolvedPkId} OR order_id = ${req.orderId} OR idempotency_key = ${req.paymentId};
        `;
      }
    } else {
      if (tx) {
        await queryDb(
          `UPDATE payments
           SET normalized_status = $1,
               transaction_id = COALESCE($2, transaction_id),
               updated_at = CURRENT_TIMESTAMP
           WHERE order_id = $3 OR idempotency_key = $4`,
          [req.requestedState, req.transactionId || null, req.orderId, req.paymentId]
        );
      } else {
        await sql`
          UPDATE payments
          SET normalized_status = ${req.requestedState},
              transaction_id = COALESCE(${req.transactionId}, transaction_id),
              updated_at = CURRENT_TIMESTAMP
          WHERE order_id = ${req.orderId} OR idempotency_key = ${req.paymentId};
        `;
      }
    }
  }

  logSanitizedEvent('info', 'payment_state_transition', `Payment state transitioned from '${effectivePrevState}' to '${req.requestedState}'`, {
    paymentId: req.paymentId,
    orderId: req.orderId,
    currentState: effectivePrevState,
    newState: req.requestedState,
    providerId: req.providerId,
    transactionId: req.transactionId
  });

  return {
    success: true,
    allowed: true,
    previousState: effectivePrevState,
    newState: req.requestedState
  };
}
