import { getCachedDb, readDatabase } from '../kernel';
import { resolveTenantOnboardingState } from '../middleware/tenantGuard';
import { InMemoryReservation, CalculatedCheckoutItem } from './checkoutTypes';
import { generateReservationId, resolveCanonicalTenantId } from '../../utils/idGenerator';
import type { DbTransactionClient } from '../database/transaction';

export async function validateOrderAndStoreForInventoryMutation(
  sql: any,
  orderId: string,
  tx?: DbTransactionClient
): Promise<'OK' | 'ORDER_NOT_FOUND' | 'STORE_SETUP_REQUIRED' | 'ONBOARDING_STATUS_UNAVAILABLE'> {
  let orderRows: any[];
  let resRows: any[];
  if (tx) {
    const ordRes = await tx.query(`SELECT id, tenant_id FROM orders WHERE id = $1 LIMIT 1`, [orderId]);
    const invRes = await tx.query(`SELECT tenant_id FROM inventory_reservations WHERE order_id = $1 LIMIT 1`, [orderId]);
    orderRows = ordRes.rows || [];
    resRows = invRes.rows || [];
  } else {
    orderRows = await sql`
      SELECT id, tenant_id FROM orders WHERE id = ${orderId} LIMIT 1;
    `;
    resRows = await sql`
      SELECT tenant_id FROM inventory_reservations WHERE order_id = ${orderId} LIMIT 1;
    `;
  }

  const hasOrder = Boolean(orderRows && orderRows.length > 0);
  const hasReservation = Boolean(resRows && resRows.length > 0);
  if (!hasOrder && !hasReservation) {
    return 'ORDER_NOT_FOUND';
  }

  const tenantToCheck = hasOrder && orderRows[0].tenant_id
    ? resolveCanonicalTenantId(orderRows[0].tenant_id)
    : (hasReservation && resRows[0].tenant_id ? resolveCanonicalTenantId(resRows[0].tenant_id) : null);

  if (!tenantToCheck) {
    return 'STORE_SETUP_REQUIRED';
  }

  const resolution = await resolveTenantOnboardingState(tenantToCheck, tx);
  if (resolution.unavailable) {
    return 'ONBOARDING_STATUS_UNAVAILABLE';
  }
  if (!resolution.completed) {
    return 'STORE_SETUP_REQUIRED';
  }

  return 'OK';
}

export async function reserveInventoryInPostgres(params: {
  sql: any;
  orderId: string;
  tenantId: string;
  items: CalculatedCheckoutItem[];
  expiresAt: string;
}): Promise<string[]> {
  const { sql, orderId, tenantId, items, expiresAt } = params;
  const onboardingResolution = await resolveTenantOnboardingState(resolveCanonicalTenantId(tenantId));
  if (onboardingResolution.unavailable) {
    throw new Error(`ONBOARDING_STATUS_UNAVAILABLE: ${onboardingResolution.message}`);
  }
  if (!onboardingResolution.completed) {
    throw new Error(`STORE_SETUP_REQUIRED: Store setup must be completed before reserving inventory (status: ${onboardingResolution.status || 'UNKNOWN'}).`);
  }

  const reservationIds: string[] = [];
  try {
    const existingSqlRes = await sql`
      SELECT id FROM inventory_reservations
      WHERE order_id = ${orderId} AND tenant_id = ${tenantId} AND status = 'RESERVED' AND expires_at > CURRENT_TIMESTAMP;
    `;
    if (existingSqlRes && existingSqlRes.length >= items.length && items.length > 0) {
      return existingSqlRes.map((r: any) => String(r.id));
    }

    for (const item of items) {
      const reservationUid = generateReservationId();
      const resRows = await sql`
        WITH locked_product AS (
          SELECT id, stock 
          FROM products 
          WHERE id = ${item.productId} AND tenant_id = ${tenantId}
          FOR UPDATE
        )
        INSERT INTO inventory_reservations (id, reservation_id, order_id, tenant_id, product_id, quantity, status, expires_at)
        SELECT ${reservationUid}, ${reservationUid}, ${orderId}, ${tenantId}, lp.id, ${item.quantity}, 'RESERVED', ${expiresAt}
        FROM locked_product lp
        WHERE (
          lp.stock - COALESCE((
            SELECT SUM(quantity) 
            FROM inventory_reservations 
            WHERE product_id = lp.id 
              AND tenant_id = ${tenantId} 
              AND status = 'RESERVED' 
              AND expires_at > CURRENT_TIMESTAMP
          ), 0)
        ) >= ${item.quantity}
        RETURNING id;
      `;

      if (!resRows || resRows.length === 0) {
        throw new Error(`OUT_OF_STOCK: Insufficient stock for product '${item.title || item.productId}'. Requested: ${item.quantity}`);
      }

      if (resRows[0]?.id) reservationIds.push(String(resRows[0].id));
    }
    return reservationIds;
  } catch (reserveErr: any) {
    try {
      await sql`
        DELETE FROM inventory_reservations
        WHERE order_id = ${orderId} AND status = 'RESERVED';
      `;
    } catch {}
    throw reserveErr;
  }
}

export function reserveInventoryInMemory(params: {
  inMemoryReservations: InMemoryReservation[];
  orderId: string;
  tenantId: string;
  items: CalculatedCheckoutItem[];
  now: number;
}): string[] {
  const { inMemoryReservations, orderId, tenantId, items, now } = params;
  const reservationIds: string[] = [];

  const existingMemRes = inMemoryReservations.filter(
    r => r.orderId === orderId && r.tenantId === tenantId && r.status === 'RESERVED' && r.expiresAt > now
  );
  if (existingMemRes.length >= items.length && items.length > 0) {
    return existingMemRes.map(r => r.id);
  }

  const db = getCachedDb() || readDatabase();
  const pendingAllocations: InMemoryReservation[] = [];

  for (const item of items) {
    const product = (db.products || []).find((p: any) => p.id === item.productId);
    const catalogStock = product ? (product.stock ?? 50) : 50;

    const activeReservedQty = inMemoryReservations
      .filter(r => r.tenantId === tenantId && r.productId === item.productId && r.status === 'RESERVED' && r.expiresAt > now)
      .reduce((sum, r) => sum + r.quantity, 0);

    const availableStock = catalogStock - activeReservedQty;
    if (availableStock < item.quantity) {
      throw new Error(`OUT_OF_STOCK: Insufficient stock for product '${item.title || item.productId}'. Requested: ${item.quantity}, Available: ${Math.max(0, availableStock)}`);
    }

    const resId = generateReservationId();
    pendingAllocations.push({
      id: resId,
      orderId,
      tenantId,
      productId: item.productId,
      quantity: item.quantity,
      status: 'RESERVED',
      expiresAt: Date.now() + 15 * 60 * 1000
    });
  }

  for (const alloc of pendingAllocations) {
    inMemoryReservations.push(alloc);
    reservationIds.push(alloc.id);
  }

  return reservationIds;
}
