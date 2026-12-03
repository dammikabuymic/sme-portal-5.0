import { isUseNeon, getNeonSql, getCachedDb, readDatabase, writeDatabase } from '../../kernel';
import { isProdEnv, OrderEntity, OrderStatusHistoryItem } from './orderQueryHelpers';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { assertStoreOnboardingCompleted } from '../../middleware/tenantGuard';
import type { DbTransactionClient } from '../transaction';

export async function syncOrderToCacheRecord(updated: OrderEntity, tenantId: string = 'default-tenant'): Promise<void> {
  const db = getCachedDb() || readDatabase();
  if (Array.isArray(db.orders)) {
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    db.orders = db.orders.map((o: any) => (o.id === updated.id && resolveCanonicalTenantId(o.tenantId) === canonicalTenantId) ? updated : o);
    await writeDatabase(db);
  }
}

export async function updateOrderStatusRecord(
  id: string,
  nextStatus: string,
  nextFulfillmentStatus: string,
  getOrderById: (id: string, tenantId?: string, tx?: DbTransactionClient) => Promise<OrderEntity | null>,
  tenantId: string = 'default-tenant',
  note: string = '',
  paymentStatus?: string,
  options?: { tx?: DbTransactionClient; skipCacheSync?: boolean }
): Promise<OrderEntity> {
  const tx = options?.tx;
  const existing = await getOrderById(id, tenantId, tx);
  if (!existing) {
    throw new Error(`Order with ID '${id}' not found`);
  }

  const historyEntry: OrderStatusHistoryItem = {
    status: nextStatus,
    fulfillment_status: nextFulfillmentStatus,
    timestamp: new Date().toISOString(),
    note: note || `Status transitioned to ${nextStatus}`
  };

  const updatedHistory = [...(existing.statusHistory || []), historyEntry];

  const updated: OrderEntity = {
    ...existing,
    status: nextStatus,
    fulfillment_status: nextFulfillmentStatus,
    payment_status: paymentStatus || existing.payment_status || 'pending',
    statusHistory: updatedHistory
  };

  const isDeliveredTransition = nextStatus === 'delivered' || nextFulfillmentStatus === 'delivered' || nextFulfillmentStatus === 'customer_received';
  if (isDeliveredTransition && !existing.deliveredAt) {
    updated.deliveredAt = new Date().toISOString();
  }

  if (isUseNeon() && (tx || getNeonSql())) {
    const neonSql = getNeonSql();
    const targetTenant = resolveCanonicalTenantId(existing.tenantId || tenantId);
    const deliveredAtParam = isDeliveredTransition ? new Date().toISOString() : null;
    const historyParam = JSON.stringify(updatedHistory);
    try {
      if (tx) {
        if (paymentStatus) {
          await tx.query(
            `UPDATE orders SET
              status = $1,
              fulfillment_status = $2,
              payment_status = $3,
              delivered_at = COALESCE(delivered_at, $4),
              status_history = $5,
              updated_at = CURRENT_TIMESTAMP
            WHERE id = $6 AND tenant_id = $7`,
            [nextStatus, nextFulfillmentStatus, paymentStatus, deliveredAtParam, historyParam, id, targetTenant]
          );
        } else {
          await tx.query(
            `UPDATE orders SET
              status = $1,
              fulfillment_status = $2,
              delivered_at = COALESCE(delivered_at, $3),
              status_history = $4,
              updated_at = CURRENT_TIMESTAMP
            WHERE id = $5 AND tenant_id = $6`,
            [nextStatus, nextFulfillmentStatus, deliveredAtParam, historyParam, id, targetTenant]
          );
        }
      } else if (paymentStatus) {
        await neonSql`
          UPDATE orders SET
            status = ${nextStatus},
            fulfillment_status = ${nextFulfillmentStatus},
            payment_status = ${paymentStatus},
            delivered_at = COALESCE(delivered_at, ${deliveredAtParam}),
            status_history = ${historyParam},
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ${id} AND tenant_id = ${targetTenant};
        `;
      } else {
        await neonSql`
          UPDATE orders SET
            status = ${nextStatus},
            fulfillment_status = ${nextFulfillmentStatus},
            delivered_at = COALESCE(delivered_at, ${deliveredAtParam}),
            status_history = ${historyParam},
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ${id} AND tenant_id = ${targetTenant};
        `;
      }
    } catch (err: any) {
      console.error('[OrderRepository] Error updating order status in Neon:', err.message);
      throw new Error('FAIL_CLOSED: Failed to update order status in PostgreSQL: ' + err.message);
    }
  } else if (isProdEnv()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  if (!options?.skipCacheSync) {
    await syncOrderToCacheRecord(updated, tenantId);
  }

  return updated;
}

export async function updateOrderRecord(
  id: string,
  updates: Partial<OrderEntity>,
  getOrderById: (id: string, tenantId?: string, tx?: DbTransactionClient) => Promise<OrderEntity | null>,
  tenantId: string = 'default-tenant'
): Promise<OrderEntity> {
  await assertStoreOnboardingCompleted(tenantId, 'updating orders');
  const existing = await getOrderById(id, tenantId);
  if (!existing) {
    throw new Error(`Order with ID '${id}' not found`);
  }

  const merged: OrderEntity = {
    ...existing,
    ...updates,
    id: existing.id
  };

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    const dbTenantId = resolveCanonicalTenantId(tenantId);
    try {
      await neonSql`
        UPDATE orders SET
          courier = ${merged.courier || ''},
          tracking_number = ${merged.trackingNumber || ''},
          notes = ${merged.notes || ''},
          status = ${merged.status},
          fulfillment_status = ${merged.fulfillment_status || 'pending_acceptance'},
          payment_status = ${merged.payment_status || 'pending'},
          bank_slip_url = COALESCE(${merged.bankSlipUrl || null}, bank_slip_url),
          bank_slip_timing = COALESCE(${merged.bankSlipTiming || null}, bank_slip_timing),
          bank_slip_uploaded_at = COALESCE(${merged.bankSlipUploadedAt || null}, bank_slip_uploaded_at),
          bank_slip_details = COALESCE(${merged.bankSlipDetails ? JSON.stringify(merged.bankSlipDetails) : null}, bank_slip_details),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ${id} AND tenant_id = ${dbTenantId};
      `;
    } catch (err: any) {
      console.error('[OrderRepository] Error updating order in Neon:', err.message);
      if (isProdEnv()) {
        throw new Error('FAIL_CLOSED: Failed to update order in PostgreSQL: ' + err.message);
      }
    }
  } else if (isProdEnv()) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  const db = getCachedDb() || readDatabase();
  if (Array.isArray(db.orders)) {
    const canonicalTenantId = resolveCanonicalTenantId(tenantId);
    db.orders = db.orders.map((o: any) => (o.id === id && resolveCanonicalTenantId(o.tenantId) === canonicalTenantId) ? merged : o);
    await writeDatabase(db);
  }

  return merged;
}
