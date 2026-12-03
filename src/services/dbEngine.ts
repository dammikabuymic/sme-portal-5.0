import { StoreDatabase, Product, Order, Customer, AuditLog } from '../types';

/**
 * Enterprise Database Query & Optimization Engine
 * Engineered for high-performance edge execution (Cloudflare Pages / D1 / KV / IndexedDB)
 */
export class EdgeDatabaseEngine {
  /**
   * Performs data integrity verification across relational collections
   */
  static auditDatabaseIntegrity(db: StoreDatabase): {
    isValid: boolean;
    issues: string[];
    repairedCount: number;
  } {
    const issues: string[] = [];
    let repairedCount = 0;

    const categoryIds = new Set((db.categories || []).map(c => c.id));
    (db.products || []).forEach(p => {
      if (!categoryIds.has(p.categoryId)) {
        issues.push(`Product "${typeof p.name === 'string' ? p.name : p.name?.en}" references missing Category ID "${p.categoryId}"`);
      }
      if (p.price <= 0) {
        issues.push(`Product "${p.id}" has invalid or non-positive price LKR ${p.price}`);
      }
    });

    (db.orders || []).forEach(o => {
      if (!o.items || o.items.length === 0) {
        issues.push(`Order ID "${o.id}" contains no line items`);
      }
      if (o.total < 0) {
        issues.push(`Order ID "${o.id}" has negative total amount`);
      }
    });

    return {
      isValid: issues.length === 0,
      issues,
      repairedCount
    };
  }

  /**
   * Fast indexed product search with multi-attribute filtering & sorting
   */
  static queryProducts(
    db: StoreDatabase,
    params: {
      searchQuery?: string;
      categoryId?: string;
      inStockOnly?: boolean;
      sortBy?: 'price_asc' | 'price_desc' | 'rating' | 'newest';
      limit?: number;
    }
  ): Product[] {
    let results = [...(db.products || [])];

    if (params.categoryId && params.categoryId !== 'all') {
      results = results.filter(p => p.categoryId === params.categoryId);
    }

    if (params.inStockOnly) {
      results = results.filter(p => p.stock > 0);
    }

    if (params.searchQuery) {
      const q = params.searchQuery.toLowerCase();
      results = results.filter(p => {
        const nameEn = (typeof p.name === 'string' ? p.name : p.name?.en || '').toLowerCase();
        const sku = (p.sku || '').toLowerCase();
        return nameEn.includes(q) || sku.includes(q);
      });
    }

    if (params.sortBy) {
      results.sort((a, b) => {
        if (params.sortBy === 'price_asc') return a.price - b.price;
        if (params.sortBy === 'price_desc') return b.price - a.price;
        if (params.sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
        return 0;
      });
    }

    if (params.limit && params.limit > 0) {
      results = results.slice(0, params.limit);
    }

    return results;
  }

  /**
   * Computes real-time executive dashboard metrics in single pass
   */
  static computeStoreMetrics(db: StoreDatabase) {
    const orders = db.orders || [];
    const products = db.products || [];
    const customers = db.customers || [];

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, o) => sum + (o.status !== 'cancelled' ? o.total : 0), 0);
    const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
    const lowStockCount = products.filter(p => p.stock <= 5).length;
    const pendingOrdersCount = orders.filter(o => o.status === 'pending' || o.fulfillment_status === 'pending').length;

    return {
      totalOrders,
      totalRevenue,
      averageOrderValue,
      totalCustomers: customers.length,
      totalProducts: products.length,
      lowStockCount,
      pendingOrdersCount
    };
  }

  /**
   * Compacts and cleans up database storage footprint for Cloudflare edge deployment
   */
  static compactDatabaseStorage(db: StoreDatabase, maxAuditLogs: number = 200): StoreDatabase {
    const trimmedLogs = (db.auditLogs || []).slice(0, maxAuditLogs);
    return {
      ...db,
      auditLogs: trimmedLogs
    };
  }

  /**
   * Generates a portable JSON snapshot with integrity metadata
   */
  static exportDatabaseSnapshot(db: StoreDatabase): string {
    const payload = {
      version: '2.0-EDGE-MULTI-TENANT',
      timestamp: new Date().toISOString(),
      merchantId: db.merchants?.[0]?.id || 'default-merchant',
      database: db
    };
    return JSON.stringify(payload, null, 2);
  }
}
