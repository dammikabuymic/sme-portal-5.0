import { Customer } from '../types/order.types';
import { getAuthHeaders } from './catalogService';

export class CustomerService {
  /**
   * Fetch customers from API-first endpoint
   */
  static async fetchCustomers(search?: string): Promise<Customer[]> {
    const query = new URLSearchParams();
    if (search) query.set('search', search);

    const url = `/api/v1/customers${query.toString() ? `?${query.toString()}` : ''}`;
    const headers = { ...getAuthHeaders(), 'X-Portal-Scope': 'admin' };
    const res = await fetch(url, {
      method: 'GET',
      headers,
      credentials: 'include'
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch customers: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.customers || [];
  }

  /**
   * Fetch a single customer by ID
   */
  static async fetchCustomerById(id: string): Promise<Customer | null> {
    const headers = { ...getAuthHeaders(), 'X-Portal-Scope': 'admin' };
    const res = await fetch(`/api/v1/customers/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers,
      credentials: 'include'
    });

    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Failed to fetch customer: HTTP ${res.status}`);
    const data = await res.json();
    return data.customer || null;
  }

  /**
   * Save (create or update) customer in PostgreSQL database
   */
  static async saveCustomer(customer: Partial<Customer>): Promise<Customer> {
    const headers = { ...getAuthHeaders(), 'X-Portal-Scope': 'admin' };
    let res: Response;

    if (customer.id) {
      res = await fetch(`/api/v1/customers/${encodeURIComponent(customer.id)}`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify(customer)
      });
    } else {
      res = await fetch('/api/v1/customers', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(customer)
      });
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to save customer: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.customer;
  }

  /**
   * Toggle customer blacklist status
   */
  static async toggleBlacklist(id: string, isBlacklisted: boolean): Promise<boolean> {
    const headers = { ...getAuthHeaders(), 'X-Portal-Scope': 'admin' };
    const res = await fetch(`/api/v1/customers/${encodeURIComponent(id)}/blacklist`, {
      method: 'PATCH',
      headers,
      credentials: 'include',
      body: JSON.stringify({ isBlacklisted })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to toggle customer blacklist: HTTP ${res.status}`);
    }

    return true;
  }

  /**
   * Fetch authenticated customer's own authoritative profile
   */
  static async fetchOwnProfile(): Promise<Customer | null> {
    const token = (() => {
      try { return sessionStorage.getItem('customerToken') || ''; } catch { return ''; }
    })();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch('/api/v1/auth/customer/profile', {
      method: 'GET',
      credentials: 'include',
      headers
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.profile || null;
  }

  /**
   * Update authenticated customer's own granular profile (server enforces mobile lock)
   */
  static async updateOwnProfile(profile: Partial<Customer>): Promise<Customer> {
    const token = (() => {
      try { return sessionStorage.getItem('customerToken') || ''; } catch { return ''; }
    })();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch('/api/v1/auth/customer/profile', {
      method: 'PUT',
      credentials: 'include',
      headers,
      body: JSON.stringify(profile)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || data.message || `Failed to update profile: HTTP ${res.status}`);
    }
    return data.profile;
  }

  /**
   * Customer submits request to change locked mobile number
   */
  static async requestMobileChange(requestedPhone: string, reason: string): Promise<Customer> {
    const token = (() => {
      try { return sessionStorage.getItem('customerToken') || ''; } catch { return ''; }
    })();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch('/api/v1/auth/customer/mobile-change-request', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({ requestedPhone, reason })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || data.message || `Failed to request mobile change: HTTP ${res.status}`);
    }
    return data.profile;
  }

  /**
   * Admin approves, unlocks, rejects, locks, or clears/resets customer mobile number
   */
  static async decideMobileChange(
    id: string,
    action: 'approve_apply' | 'approve_unlock' | 'reject' | 'lock' | 'clear' | 'reset',
    phone?: string
  ): Promise<Customer> {
    const headers = { ...getAuthHeaders(), 'X-Portal-Scope': 'admin' };
    const res = await fetch(`/api/v1/customers/${encodeURIComponent(id)}/mobile-change`, {
      method: 'PATCH',
      headers,
      credentials: 'include',
      body: JSON.stringify({ action, phone })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || data.error || `Failed to process mobile change decision: HTTP ${res.status}`);
    }
    return data.customer;
  }

  /**
   * Delete customer
   */
  static async deleteCustomer(id: string): Promise<boolean> {
    const headers = { ...getAuthHeaders(), 'X-Portal-Scope': 'admin' };
    const res = await fetch(`/api/v1/customers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers,
      credentials: 'include'
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete customer: HTTP ${res.status}`);
    }

    return true;
  }
}
