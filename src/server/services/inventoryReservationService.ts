import { logSanitizedEvent, isUseNeon, getNeonSql, getCachedDb, readDatabase, writeDatabase, invalidateAppCache } from '../kernel';
import { isProductionEnvironment } from '../core/environment';
import { InMemoryReservation, CalculatedCheckoutItem } from './checkoutTypes';
import type { DbTransactionClient } from '../database/transaction';
import {
  validateOrderAndStoreForInventoryMutation,
  reserveInventoryInPostgres,
  reserveInventoryInMemory
} from './inventoryReservationHelpers';

const inMemoryReservations: InMemoryReservation[] = [];

export class InventoryReservationService {
  private static validateOrderAndStoreForInventoryMutation = validateOrderAndStoreForInventoryMutation;

  /**
   * Reserves inventory in DB with expiration timestamp (15 minutes TTL) to prevent overselling.
   * Employs atomic conditional reservation and strict tenant-isolated concurrency locks.
   */
  static async reserveInventory(
    orderId: string,
    tenantId: string,
    items: CalculatedCheckoutItem[]
  ): Promise<{ reserved: boolean; reservationIds: string[] }> {
    const isProd = isProductionEnvironment();
    const useNeon = isUseNeon();
    const sql = getNeonSql();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const now = Date.now();
    for (const r of inMemoryReservations) {
      if (r.status === 'RESERVED' && r.expiresAt <= now) {
        r.status = 'RELEASED';
      }
    }

    if (isProd && (!useNeon || !sql)) {
      throw new Error('FAIL_CLOSED: Authoritative database is unavailable for inventory reservation in production.');
    }

    if (useNeon && sql) {
      const reservationIds = await reserveInventoryInPostgres({
        sql,
        orderId,
        tenantId,
        items,
        expiresAt
      });
      return { reserved: true, reservationIds };
    }

    const reservationIds = reserveInventoryInMemory({
      inMemoryReservations,
      orderId,
      tenantId,
      items,
      now
    });
    return { reserved: true, reservationIds };
  }

  static async syncLocalCommittedOrder(orderId: string): Promise<void> {
    const isProd = isProductionEnvironment();
    const hasMemReserved = inMemoryReservations.some(r => r.orderId === orderId && r.status === 'RESERVED');
    for (const r of inMemoryReservations) {
      if (r.orderId === orderId && r.status === 'RESERVED') {
        r.status = 'COMMITTED';
      }
    }
    if (!isProd && hasMemReserved) {
      try {
        const db = getCachedDb() || readDatabase();
        const order = (db.orders || []).find((o: any) => o.id === orderId);
        if (order && Array.isArray(order.items)) {
          for (const item of order.items) {
            const prod = (db.products || []).find((p: any) => p.id === item.productId || p.id === item.id);
            if (prod && typeof prod.stock === 'number') {
              prod.stock = Math.max(0, prod.stock - (item.quantity || 1));
            }
          }
          await writeDatabase(db);
        }
      } catch (localErr: any) {
        console.warn('[InventoryCommit] Local stock sync notice:', localErr.message);
      }
    }
  }

  static syncLocalReleasedOrder(orderId: string): void {
    for (const r of inMemoryReservations) {
      if (r.orderId === orderId && r.status === 'RESERVED') {
        r.status = 'RELEASED';
      }
    }
  }

  /**
   * Commits reserved stock on successful payment (PAID state) and decrements product inventory.
   */
  static async commitInventoryReservation(
    orderId: string,
    options?: { tx?: DbTransactionClient; skipLocalSync?: boolean }
  ): Promise<boolean> {
    if (!orderId || String(orderId).trim().toLowerCase() === 'unknown') {
      return false;
    }

    const isProd = isProductionEnvironment();
    const useNeon = isUseNeon();
    const sql = getNeonSql();
    const tx = options?.tx;

    if (isProd && (!useNeon || (!tx && !sql))) {
      throw new Error('FAIL_CLOSED: Authoritative database is unavailable for inventory commit in production.');
    }

    if (useNeon && (tx || sql)) {
      const guardResult = await this.validateOrderAndStoreForInventoryMutation(sql, orderId, tx);
      if (guardResult === 'ONBOARDING_STATUS_UNAVAILABLE') {
        throw new Error(`ONBOARDING_STATUS_UNAVAILABLE: Unable to verify store onboarding status for inventory commit on order '${orderId}'.`);
      }
      if (guardResult !== 'OK') {
        logSanitizedEvent(
          'warn',
          guardResult === 'ORDER_NOT_FOUND' ? 'inventory_commit_blocked_unknown_order' : 'inventory_commit_blocked_incomplete_store',
          `Blocked inventory commit (${guardResult}) for order '${orderId}'`,
          { orderId, reason: guardResult }
        );
        return false;
      }

      const commitSqlText = `
        WITH committed_items AS (
          UPDATE inventory_reservations
          SET status = 'COMMITTED', updated_at = CURRENT_TIMESTAMP
          WHERE order_id = $1 AND status = 'RESERVED'
          RETURNING product_id, quantity
        ),
        decremented_stock AS (
          UPDATE products p
          SET stock = GREATEST(0, p.stock - ci.total_qty)
          FROM (
            SELECT product_id, SUM(quantity)::int as total_qty
            FROM committed_items
            GROUP BY product_id
          ) ci
          WHERE p.id = ci.product_id
          RETURNING p.id
        )
        SELECT COUNT(*)::int as count FROM committed_items;
      `;

      try {
        if (tx) {
          await tx.query(commitSqlText, [orderId]);
        } else {
          await sql`
            WITH committed_items AS (
              UPDATE inventory_reservations
              SET status = 'COMMITTED', updated_at = CURRENT_TIMESTAMP
              WHERE order_id = ${orderId} AND status = 'RESERVED'
              RETURNING product_id, quantity
            ),
            decremented_stock AS (
              UPDATE products p
              SET stock = GREATEST(0, p.stock - ci.total_qty)
              FROM (
                SELECT product_id, SUM(quantity)::int as total_qty
                FROM committed_items
                GROUP BY product_id
              ) ci
              WHERE p.id = ci.product_id
              RETURNING p.id
            )
            SELECT COUNT(*)::int as count FROM committed_items;
          `;
        }
      } catch (err: any) {
        console.error('[InventoryCommit] Failed to decrement Neon relational stock:', err.message);
        throw new Error('FAIL_CLOSED: Failed to commit inventory reservation in authoritative PostgreSQL: ' + err.message);
      }

      invalidateAppCache('catalog_prods:');
      if (!options?.skipLocalSync) {
        await this.syncLocalCommittedOrder(orderId);
      }
      return true;
    }

    if (isProd) {
      throw new Error('FAIL_CLOSED: Authoritative database is unavailable for inventory commit in production.');
    }

    // In-memory reservations (development/non-Neon fallback)
    const hasMemReserved = inMemoryReservations.some(r => r.orderId === orderId && r.status === 'RESERVED');
    const memAlreadyCommitted = inMemoryReservations.some(r => r.orderId === orderId && r.status === 'COMMITTED');

    if (memAlreadyCommitted && !hasMemReserved) {
      return true;
    }

    invalidateAppCache('catalog_prods:');
    if (!options?.skipLocalSync) {
      await this.syncLocalCommittedOrder(orderId);
    }

    return true;
  }

  /**
   * Releases reserved stock on payment failure/cancelation/expiry.
   */
  static async releaseInventoryReservation(
    orderId: string,
    reason = 'PAYMENT_FAILED',
    options?: { tx?: DbTransactionClient; skipLocalSync?: boolean }
  ): Promise<boolean> {
    if (!orderId || String(orderId).trim().toLowerCase() === 'unknown') {
      return false;
    }

    const isProd = isProductionEnvironment();
    const useNeon = isUseNeon();
    const sql = getNeonSql();
    const tx = options?.tx;

    if (isProd && (!useNeon || (!tx && !sql))) {
      throw new Error('FAIL_CLOSED: Authoritative database is unavailable for inventory release in production.');
    }

    if (useNeon && (tx || sql)) {
      const guardResult = await this.validateOrderAndStoreForInventoryMutation(sql, orderId, tx);
      if (guardResult === 'ONBOARDING_STATUS_UNAVAILABLE') {
        throw new Error(`ONBOARDING_STATUS_UNAVAILABLE: Unable to verify store onboarding status for inventory release on order '${orderId}'.`);
      }
      if (guardResult !== 'OK') {
        logSanitizedEvent(
          'warn',
          guardResult === 'ORDER_NOT_FOUND' ? 'inventory_release_blocked_unknown_order' : 'inventory_release_blocked_incomplete_store',
          `Blocked inventory release (${guardResult}) for order '${orderId}'`,
          { orderId, reason: guardResult, releaseReason: reason }
        );
        return false;
      }

      try {
        if (tx) {
          await tx.query(
            `UPDATE inventory_reservations
             SET status = 'RELEASED', updated_at = CURRENT_TIMESTAMP
             WHERE order_id = $1 AND status = 'RESERVED'`,
            [orderId]
          );
        } else {
          await sql`
            UPDATE inventory_reservations
            SET status = 'RELEASED', updated_at = CURRENT_TIMESTAMP
            WHERE order_id = ${orderId} AND status = 'RESERVED';
          `;
        }
      } catch (err: any) {
        console.error('[InventoryRelease] Failed to release inventory in Neon:', err.message);
        throw new Error('FAIL_CLOSED: Failed to release inventory reservation in authoritative PostgreSQL: ' + err.message);
      }

      if (!options?.skipLocalSync) {
        this.syncLocalReleasedOrder(orderId);
      }

      logSanitizedEvent('info', 'inventory_released', `Inventory reservations released for order '${orderId}' due to ${reason}`, { orderId, reason });
      return true;
    }

    if (isProd) {
      throw new Error('FAIL_CLOSED: Authoritative database is unavailable for inventory release in production.');
    }

    if (!options?.skipLocalSync) {
      this.syncLocalReleasedOrder(orderId);
    }

    logSanitizedEvent('info', 'inventory_released', `Inventory reservations released for order '${orderId}' due to ${reason}`, { orderId, reason });
    return true;
  }
}
