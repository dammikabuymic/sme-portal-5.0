import { INITIAL_DATABASE } from '../../data';
import { ensureTemplateSettings } from '../../utils/templateHelper';
import { stripTemplateSettingsAliases } from '../../utils/industry/industryFooterDefaults';
import { isProductionEnvironment } from './environment';
import {
  getCachedDb,
  setCachedDb,
  isUseNeon,
  getNeonSql,
  getMemoryCachedDb,
  setMemoryCachedDb
} from './dbState';
import { invalidateAppCache } from './cache';
import { rebuildCatalogIndexes, invalidateCatalogIndex } from './catalogIndexCache';
import { invalidateCategoryCache } from './categoryCache';
import { generateReferralTrackId, generateStoreDbId } from '../../utils/idGenerator';
import { ensureStoreDatabaseSchema } from '../database/migrations';

export function validateAndCleanDatabase(data: any): any {
  if (!data) return data;
  
  if (Array.isArray(data.categories)) {
    data.categories = data.categories.filter((cat: any) => {
      if (!cat.id || !cat.name || (!cat.name.en && !cat.name.si && !cat.name.ta)) {
        return false;
      }
      return true;
    });
  }

  if (Array.isArray(data.products)) {
    data.products = data.products.filter((prod: any) => {
      if (!prod.id || !prod.name || (!prod.name.en && !prod.name.si && !prod.name.ta)) {
        return false;
      }
      return true;
    });
  }

  return data;
}

export async function readDatabaseFile(): Promise<any> {
  const isProd = isProductionEnvironment();
  if (isProd || (isUseNeon() && getNeonSql())) {
    // PostgreSQL is the sole authoritative store; db.json is NEVER read
    return null;
  }
  const cached = getCachedDb();
  if (cached) return cached;
  const memCached = getMemoryCachedDb();
  if (memCached) return memCached;

  if (typeof process !== 'undefined' && process.release?.name === 'node') {
    try {
      const fs = await import('node:fs');
      const path = await import('node:path');
      const dbPath = path.join(process.cwd(), 'db.json');
      if (fs.existsSync(dbPath)) {
        const fileContent = fs.readFileSync(dbPath, 'utf-8');
        const parsed = JSON.parse(fileContent);
        setMemoryCachedDb(parsed);
        return parsed;
      }
    } catch (e) {
      console.warn('[Storage] Node fs database read failed or not supported:', e);
    }
  }
  return null;
}

export async function writeDatabaseFile(data: any): Promise<void> {
  setMemoryCachedDb(data);
  const isProd = isProductionEnvironment();
  if (isProd || (isUseNeon() && getNeonSql())) {
    // PostgreSQL is the sole authoritative store; file writes are disabled
    return;
  }
  if (typeof process !== 'undefined' && process.release?.name === 'node') {
    try {
      const fs = await import('node:fs');
      const path = await import('node:path');
      const dbPath = path.join(process.cwd(), 'db.json');
      fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.warn('[Storage] Node fs database write failed or not supported:', e);
    }
  }
}

export function readDatabase() {
  const isProd = isProductionEnvironment();
  if (isProd && (!isUseNeon() || !getNeonSql())) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }

  let cached = getCachedDb();
  if (!cached) {
    if (isProd) {
      throw new Error('FAIL_CLOSED: Authoritative PostgreSQL database state is not initialized in production.');
    }
    if (isUseNeon() && getNeonSql()) {
      cached = {
        id: 'default',
        categories: [],
        products: [],
        orders: [],
        customers: [],
        coupons: [],
        staff: [],
        districts: [],
        couriers: [],
        pickupLocations: [],
        auditLogs: [],
        glossary: [],
        systemConfiguration: [],
        config: {}
      };
    } else {
      const memCached = getMemoryCachedDb();
      if (memCached) {
        cached = memCached;
      } else if (typeof process !== 'undefined' && process.release?.name === 'node' && typeof require === 'function') {
        try {
          const fs = require('node:fs');
          const path = require('node:path');
          const dbPath = path.join(process.cwd(), 'db.json');
          if (fs.existsSync(dbPath)) {
            cached = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
            setMemoryCachedDb(cached);
          }
        } catch (e) {}
      }
      if (!cached) {
        cached = JSON.parse(JSON.stringify(INITIAL_DATABASE));
      }
      if (
        !cached._sampleDataRemoved &&
        (!Array.isArray(cached.products) ||
          cached.products.length === 0 ||
          !Array.isArray(cached.categories) ||
          cached.categories.length === 0 ||
          !Array.isArray(cached.glossary) ||
          cached.glossary.length === 0 ||
          !Array.isArray(cached.districts) ||
          cached.districts.length === 0)
      ) {
        try {
          const { fillMissingSeedArrays } = require('../database/seedInitializer');
          fillMissingSeedArrays(cached);
        } catch {
          // Safe fallback if dynamic require is unavailable in bundled edge runtime
        }
      }
    }
  }

  cached = ensureTemplateSettings(cached);
  setCachedDb(cached);
  try {
    rebuildCatalogIndexes(cached);
  } catch (err) {}
  return cached;
}

export function processOrderReferrals(data: any) {
  if (!Array.isArray(data.orders)) return;
  if (!Array.isArray(data.referralPromoters)) return;
  if (!Array.isArray(data.referralTracking)) data.referralTracking = [];

  for (const order of data.orders) {
    if (!order.couponCode) continue;
    
    const alreadyTracked = data.referralTracking.some((t: any) => t.orderId === order.id);
    if (alreadyTracked) continue;

    const promoter = data.referralPromoters.find(
      (p: any) => p.referralCode.trim().toUpperCase() === order.couponCode.trim().toUpperCase() && p.isActive
    );

    if (promoter) {
      const commissionAmount = Math.round((order.total * promoter.commissionRate) / 100);
      
      const newTrack = {
        id: generateReferralTrackId(),
        promoterId: promoter.id,
        customerName: order.customerName || 'Anonymous Customer',
        orderId: order.id,
        orderNo: order.id.replace('ord-', ''),
        orderTotal: order.total,
        couponCode: order.couponCode.toUpperCase(),
        commissionAmount,
        status: 'PENDING' as const,
        createdAt: new Date().toISOString()
      };

      data.referralTracking.push(newTrack);
      promoter.totalEarnings = (promoter.totalEarnings || 0) + commissionAmount;
    }
  }
}

export async function writeDatabase(data: any) {
  try {
    processOrderReferrals(data);
  } catch (err: any) {
    console.error('[Ceylon Organics] Error in processOrderReferrals:', err.message);
  }

  data = validateAndCleanDatabase(data);
  if (data && data.config) {
    data.config = stripTemplateSettingsAliases(data.config);
  }

  if (data && data.config && data.config.layoutTemplate) {
    if (!Array.isArray(data.systemConfiguration)) {
      data.systemConfiguration = [];
    }
    const currentTheme = data.config.layoutTemplate;
    const sysKeys = ['layout_template', 'active_theme'];
    sysKeys.forEach(key => {
      const idx = data.systemConfiguration.findIndex((sc: any) => sc.config_key === key);
      if (idx >= 0) {
        data.systemConfiguration[idx].config_value = currentTheme;
        data.systemConfiguration[idx].last_updated = new Date().toISOString();
      } else {
        data.systemConfiguration.push({
          config_key: key,
          config_value: currentTheme,
          last_updated: new Date().toISOString()
        });
      }
    });
  }

  setCachedDb(data);
  invalidateAppCache();
  try {
    rebuildCatalogIndexes(data);
    invalidateCategoryCache();
  } catch (err) {}
  
  try {
    await writeDatabaseFile(data);
  } catch (err) {
    console.error('[Ceylon Organics] Failed to write fallback db.json:', err);
  }

  const isProd = isProductionEnvironment();
  const useNeon = isUseNeon();
  const neonSql = getNeonSql();
  if (useNeon && neonSql) {
    try {
      await neonSql`
        INSERT INTO store_database (id, store_key, data, updated_at)
        VALUES (${generateStoreDbId()}, 'default', ${JSON.stringify(data)}, CURRENT_TIMESTAMP)
        ON CONFLICT (store_key) DO UPDATE SET
          id = COALESCE(store_database.id, EXCLUDED.id),
          data = EXCLUDED.data,
          updated_at = CURRENT_TIMESTAMP;
      `;
    } catch (err: any) {
      if (err.message && (err.message.includes('store_key') || err.message.includes('store_database'))) {
        try {
          await ensureStoreDatabaseSchema(neonSql);
          await neonSql`
            INSERT INTO store_database (id, store_key, data, updated_at)
            VALUES (${generateStoreDbId()}, 'default', ${JSON.stringify(data)}, CURRENT_TIMESTAMP)
            ON CONFLICT (store_key) DO UPDATE SET
              id = COALESCE(store_database.id, EXCLUDED.id),
              data = EXCLUDED.data,
              updated_at = CURRENT_TIMESTAMP;
          `;
          return;
        } catch (retryErr: any) {
          try {
            await neonSql`
              INSERT INTO store_database (id, data, updated_at)
              VALUES ('SDB-MAIN-001', ${JSON.stringify(data)}, CURRENT_TIMESTAMP)
              ON CONFLICT (id) DO UPDATE SET
                data = EXCLUDED.data,
                updated_at = CURRENT_TIMESTAMP;
            `;
            return;
          } catch {}
        }
      }
      console.error('[Ceylon Organics] Neon PostgreSQL database persistence failed:', err.message);
      if (isProd) {
        throw new Error('FAIL_CLOSED: Failed to persist store database in authoritative PostgreSQL: ' + err.message);
      }
    }
  } else if (isProd) {
    throw new Error('FAIL_CLOSED: Authoritative Neon PostgreSQL database connection is unavailable in production.');
  }
}
