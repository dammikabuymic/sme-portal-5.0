import {
  ID_PREFIX,
  extractDomainCode,
  generateDeterministicSystemId,
  isValidStandardSystemId,
  normalizeCustomId
} from '../../../../utils/idGenerator';
import type { ExactIdOverridesMap, Migration029Utils } from './shared';

export async function runPhase2CoreIds(
  sql: any,
  utils: Migration029Utils,
  overrides: ExactIdOverridesMap
): Promise<void> {
  const { tableExists, safeExec, extractLabel } = utils;

  // 2a. Users
  if (await tableExists('users')) {
    await safeExec(async () => {
      const uRows = await sql`SELECT id, email, role FROM users;`;
      for (const r of uRows || []) {
        const oldId = String(r?.id || '');
        if (!oldId) continue;
        const byEmail = overrides.users.get(oldId)
          || (r.email === 'superadmin@ceylonorganics.com' ? 'USR-SYS-0001'
            : r.email === 'admin@ceylonorganics.com' ? 'USR-ADM-0002'
            : r.email === 'staff@ceylonorganics.com' ? 'USR-STF-0003'
            : r.email === 'anura@example.com' ? 'USR-CST-0004'
            : undefined);
        if (isValidStandardSystemId(oldId, ID_PREFIX.USER) && (!byEmail || oldId === byEmail)) continue;

        const newId = byEmail || generateDeterministicSystemId(ID_PREFIX.USER, oldId, extractLabel(r.role) || 'ACC');
        if (newId === oldId) continue;
        const existing = await sql`SELECT id FROM users WHERE id = ${newId} LIMIT 1;`;
        if (existing && existing.length > 0) continue;

        let savedHist: any[] = [];
        if (await tableExists('password_history')) {
          savedHist = (await sql`SELECT id, password_hash, created_at FROM password_history WHERE user_id = ${oldId};`) || [];
          if (savedHist.length > 0) {
            await sql`DELETE FROM password_history WHERE user_id = ${oldId};`;
          }
        }
        if (await tableExists('orders')) {
          await safeExec(() => sql`UPDATE orders SET user_id = ${newId} WHERE user_id = ${oldId};`, 'cascade orders.user_id');
        }
        if (await tableExists('audit_logs')) {
          await safeExec(() => sql`UPDATE audit_logs SET user_id = ${newId} WHERE user_id = ${oldId};`, 'cascade audit_logs.user_id');
        }
        if (await tableExists('migration_jobs')) {
          await safeExec(() => sql`UPDATE migration_jobs SET created_by = ${newId} WHERE created_by = ${oldId};`, 'cascade migration_jobs.created_by');
        }
        if (await tableExists('migration_audit_logs')) {
          await safeExec(() => sql`UPDATE migration_audit_logs SET initiator_user_id = ${newId} WHERE initiator_user_id = ${oldId};`, 'cascade migration_audit_logs.initiator_user_id');
        }

        await sql`UPDATE users SET id = ${newId}, updated_at = CURRENT_TIMESTAMP WHERE id = ${oldId};`;

        for (const h of savedHist) {
          const histId = isValidStandardSystemId(h.id, ID_PREFIX.PASSWORD_HISTORY)
            ? h.id
            : generateDeterministicSystemId(ID_PREFIX.PASSWORD_HISTORY, `${newId}:${h.id}`, 'PWD');
          await sql`
            INSERT INTO password_history (id, user_id, password_hash, created_at)
            VALUES (${histId}, ${newId}, ${h.password_hash}, ${h.created_at || new Date()})
            ON CONFLICT (id) DO NOTHING;
          `;
        }
      }
    }, 'reformat users IDs');
  }

  // 2b. Staff
  if (await tableExists('staff')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, role, email FROM staff;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.STAFF)) continue;
        const newId = overrides.staff.get(oldId)
          || generateDeterministicSystemId(ID_PREFIX.STAFF, oldId, extractLabel(r.role) || 'STF');
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM staff WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        await sql`UPDATE staff SET id = ${newId} WHERE id = ${oldId};`;
      }
    }, 'reformat staff IDs');
  }

  // 2c. Districts
  if (await tableExists('districts')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, name, province FROM districts;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.DISTRICT)) continue;
        const newId = overrides.districts.get(oldId)
          || generateDeterministicSystemId(ID_PREFIX.DISTRICT, oldId, extractLabel(r.name) || extractLabel(r.province) || 'DIST');
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM districts WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        await sql`UPDATE districts SET id = ${newId} WHERE id = ${oldId};`;
      }
    }, 'reformat districts IDs');
  }

  // 2d. Couriers
  if (await tableExists('couriers')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, name FROM couriers;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.COURIER)) continue;
        const newId = overrides.couriers.get(oldId)
          || generateDeterministicSystemId(ID_PREFIX.COURIER, oldId, extractLabel(r.name) || 'COUR');
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM couriers WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        await sql`UPDATE couriers SET id = ${newId} WHERE id = ${oldId};`;
      }
    }, 'reformat couriers IDs');
  }

  // 2e. Pickup Locations
  if (await tableExists('pickup_locations')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, name FROM pickup_locations;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.PICKUP)) continue;
        const newId = overrides.pickup_locations.get(oldId)
          || generateDeterministicSystemId(ID_PREFIX.PICKUP, oldId, extractLabel(r.name) || 'HUB');
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM pickup_locations WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;
        await sql`UPDATE pickup_locations SET id = ${newId} WHERE id = ${oldId};`;
      }
    }, 'reformat pickup_locations IDs');
  }

  // 2f. Categories -> Cascade products.category_id
  const categoryIdMap = new Map<string, string>();
  if (await tableExists('categories')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, name, custom_id, seed_industry_id, seed_identifier FROM categories;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.CATEGORY)) continue;
        const newId = overrides.categories.get(oldId)
          || generateDeterministicSystemId(
            ID_PREFIX.CATEGORY,
            oldId,
            extractDomainCode(r.seed_industry_id || extractLabel(r.name), 'CAT', 4)
          );
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM categories WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) {
          categoryIdMap.set(oldId, newId);
          continue;
        }
        const customCatId = r.custom_id || normalizeCustomId(oldId) || null;
        await sql`
          UPDATE categories
          SET id = ${newId},
              seed_identifier = COALESCE(seed_identifier, ${oldId}),
              custom_id = COALESCE(custom_id, ${customCatId})
          WHERE id = ${oldId};
        `;
        categoryIdMap.set(oldId, newId);
      }
    }, 'reformat categories IDs');
  }

  if (categoryIdMap.size > 0 && (await tableExists('products'))) {
    await safeExec(async () => {
      for (const [oldCatId, newCatId] of categoryIdMap.entries()) {
        await sql`UPDATE products SET category_id = ${newCatId} WHERE category_id = ${oldCatId};`;
      }
    }, 'cascade products.category_id');
  }

  // 2g. Products -> Cascade inventory_reservations, defective_stock_logs, orders.items, customers.wishlist
  const productIdMap = new Map<string, string>();
  if (await tableExists('products')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, name, sku, custom_id, category_id, seed_industry_id FROM products;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId || isValidStandardSystemId(oldId, ID_PREFIX.PRODUCT)) continue;
        const newId = overrides.products.get(oldId)
          || generateDeterministicSystemId(
            ID_PREFIX.PRODUCT,
            oldId,
            extractDomainCode(r.seed_industry_id || extractLabel(r.name) || r.sku, 'ITEM', 4)
          );
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM products WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) {
          productIdMap.set(oldId, newId);
          continue;
        }
        const customProdId = r.custom_id || normalizeCustomId(r.sku) || normalizeCustomId(oldId) || null;
        if (await tableExists('inventory_reservations')) {
          await safeExec(() => sql`UPDATE inventory_reservations SET product_id = ${newId} WHERE product_id = ${oldId};`, 'cascade inventory_reservations.product_id');
        }
        if (await tableExists('defective_stock_logs')) {
          await safeExec(() => sql`UPDATE defective_stock_logs SET product_id = ${newId} WHERE product_id = ${oldId};`, 'cascade defective_stock_logs.product_id');
        }
        await sql`
          UPDATE products
          SET id = ${newId},
              seed_identifier = COALESCE(seed_identifier, ${oldId}),
              custom_id = COALESCE(custom_id, ${customProdId})
          WHERE id = ${oldId};
        `;
        productIdMap.set(oldId, newId);
      }
    }, 'reformat products IDs');
  }

  // 2h. Customers -> Cascade referral_tracking.customer_id and update wishlist product IDs
  const customerIdMap = new Map<string, string>();
  if (await tableExists('customers')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, name, address, wishlist FROM customers;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId) continue;
        let updatedWishlist = r.wishlist;
        let wishlistChanged = false;
        if (productIdMap.size > 0 && Array.isArray(r.wishlist)) {
          const mapped = r.wishlist.map((pid: any) => {
            const repl = productIdMap.get(String(pid));
            if (repl) {
              wishlistChanged = true;
              return repl;
            }
            return pid;
          });
          updatedWishlist = mapped;
        }

        if (isValidStandardSystemId(oldId, ID_PREFIX.CUSTOMER)) {
          if (wishlistChanged) {
            await sql`UPDATE customers SET wishlist = ${JSON.stringify(updatedWishlist)}::jsonb WHERE id = ${oldId};`;
          }
          continue;
        }

        const newId = overrides.customers.get(oldId)
          || generateDeterministicSystemId(ID_PREFIX.CUSTOMER, oldId, extractDomainCode(r.address || r.name, 'CUST', 4));
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM customers WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) {
          customerIdMap.set(oldId, newId);
          continue;
        }
        if (await tableExists('referral_tracking')) {
          await safeExec(() => sql`UPDATE referral_tracking SET customer_id = ${newId} WHERE customer_id = ${oldId};`, 'cascade referral_tracking.customer_id');
        }
        await sql`
          UPDATE customers
          SET id = ${newId},
              wishlist = ${JSON.stringify(Array.isArray(updatedWishlist) ? updatedWishlist : [])}::jsonb
          WHERE id = ${oldId};
        `;
        customerIdMap.set(oldId, newId);
      }
    }, 'reformat customers IDs');
  }

  // 2i. Orders -> Cascade payments, shipments, inventory_reservations, return_requests, defective_stock_logs, referral_tracking, payment_audit_logs
  if (await tableExists('orders')) {
    await safeExec(async () => {
      const rows = await sql`SELECT id, items FROM orders;`;
      for (const r of rows || []) {
        const oldId = String(r?.id || '');
        if (!oldId) continue;
        let updatedItems = r.items;
        let itemsChanged = false;
        if (productIdMap.size > 0 && Array.isArray(r.items)) {
          updatedItems = r.items.map((it: any) => {
            if (!it || typeof it !== 'object') return it;
            const next = { ...it };
            if (next.productId && productIdMap.has(String(next.productId))) {
              next.productId = productIdMap.get(String(next.productId));
              itemsChanged = true;
            }
            if (next.id && productIdMap.has(String(next.id))) {
              next.id = productIdMap.get(String(next.id));
              itemsChanged = true;
            }
            return next;
          });
        }

        if (isValidStandardSystemId(oldId, ID_PREFIX.ORDER)) {
          if (itemsChanged) {
            await sql`UPDATE orders SET items = ${JSON.stringify(updatedItems)}::jsonb WHERE id = ${oldId};`;
          }
          continue;
        }

        const newId = overrides.orders.get(oldId)
          || generateDeterministicSystemId(ID_PREFIX.ORDER, oldId, '2607');
        if (newId === oldId) continue;
        const exists = await sql`SELECT id FROM orders WHERE id = ${newId} LIMIT 1;`;
        if (exists && exists.length > 0) continue;

        for (const childTbl of [
          'payments', 'shipments', 'inventory_reservations', 'return_requests',
          'defective_stock_logs', 'referral_tracking', 'payment_audit_logs'
        ]) {
          if (await tableExists(childTbl)) {
            if (childTbl === 'payments') {
              await safeExec(() => sql`UPDATE payments SET order_id = ${newId} WHERE order_id = ${oldId};`, 'cascade payments.order_id');
            } else if (childTbl === 'shipments') {
              await safeExec(() => sql`UPDATE shipments SET order_id = ${newId} WHERE order_id = ${oldId};`, 'cascade shipments.order_id');
            } else if (childTbl === 'inventory_reservations') {
              await safeExec(() => sql`UPDATE inventory_reservations SET order_id = ${newId} WHERE order_id = ${oldId};`, 'cascade inventory_reservations.order_id');
            } else if (childTbl === 'return_requests') {
              await safeExec(() => sql`UPDATE return_requests SET order_id = ${newId} WHERE order_id = ${oldId};`, 'cascade return_requests.order_id');
            } else if (childTbl === 'defective_stock_logs') {
              await safeExec(() => sql`UPDATE defective_stock_logs SET order_id = ${newId} WHERE order_id = ${oldId};`, 'cascade defective_stock_logs.order_id');
            } else if (childTbl === 'referral_tracking') {
              await safeExec(() => sql`UPDATE referral_tracking SET order_id = ${newId} WHERE order_id = ${oldId};`, 'cascade referral_tracking.order_id');
            } else if (childTbl === 'payment_audit_logs') {
              await safeExec(() => sql`UPDATE payment_audit_logs SET order_id = ${newId} WHERE order_id = ${oldId};`, 'cascade payment_audit_logs.order_id');
            }
          }
        }

        if (itemsChanged) {
          await sql`UPDATE orders SET id = ${newId}, items = ${JSON.stringify(updatedItems)}::jsonb WHERE id = ${oldId};`;
        } else {
          await sql`UPDATE orders SET id = ${newId} WHERE id = ${oldId};`;
        }
      }
    }, 'reformat orders IDs');
  }
}
