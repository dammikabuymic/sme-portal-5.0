import { Order } from '../types/order.types';
import { getAuthHeaders } from './catalogService';

export class OrderService {
  /**
   * Fetch orders from API-first endpoint
   */
  static async fetchOrders(params: { status?: string; search?: string; limit?: number } = {}): Promise<Order[]> {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    if (params.limit) query.set('limit', String(params.limit));

    const url = `/api/v1/orders${query.toString() ? `?${query.toString()}` : ''}`;
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) {
          return data.orders;
        }
      }
    } catch (e) {
      console.warn('[OrderService] fetchOrders primary endpoint failed:', e);
    }

    try {
      const custRes = await fetch('/api/v1/customer/orders', {
        method: 'GET',
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (custRes.ok) {
        const custData = await custRes.json();
        if (Array.isArray(custData.orders)) {
          return custData.orders;
        }
      }
    } catch (e) {
      console.warn('[OrderService] fetchOrders customer fallback failed:', e);
    }

    return [];
  }

  /**
   * Fetch single order by ID
   */
  static async fetchOrderById(id: string): Promise<Order | null> {
    const res = await fetch(`/api/v1/orders/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include'
    });

    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Failed to fetch order: HTTP ${res.status}`);
    const data = await res.json();
    return data.order || null;
  }

  /**
   * Create order via domain API
   */
  static async createOrder(order: Partial<Order>): Promise<Order> {
    const res = await fetch('/api/v1/orders', {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(order)
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const error = new Error(errData.message || errData.error || `Failed to create order: HTTP ${res.status}`) as Error & { code?: string; status?: number };
      error.code = errData.code || errData.error;
      error.status = res.status;
      throw error;
    }

    const data = await res.json();
    return data.order;
  }

  /**
   * Update order details (tracking, notes, courier)
   */
  static async updateOrder(id: string, updates: Partial<Order>): Promise<Order> {
    const res = await fetch(`/api/v1/orders/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(updates)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update order: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.order;
  }

  /**
   * Update order status and fulfillment status with note
   */
  static async updateOrderStatus(
    id: string,
    status?: string,
    fulfillmentStatus?: string,
    note?: string
  ): Promise<Order> {
    const res = await fetch(`/api/v1/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ status: status || 'pending', fulfillmentStatus: fulfillmentStatus || 'pending', note })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update order status: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.order;
  }
}
