import { Product, Category } from '../types';

export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (typeof window !== 'undefined') {
    const token = sessionStorage.getItem('csrlmpToken') ||
                  sessionStorage.getItem('adminToken') ||
                  sessionStorage.getItem('token') ||
                  sessionStorage.getItem('customerToken') || '';
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
}

export class CatalogService {
  /**
   * Fetch all products from API-first catalog endpoint
   */
  static async fetchProducts(params: { categoryId?: string; search?: string } = {}): Promise<Product[]> {
    const query = new URLSearchParams();
    if (params.categoryId && params.categoryId !== 'all') query.set('categoryId', params.categoryId);
    if (params.search) query.set('search', params.search);

    const url = `/api/v1/products${query.toString() ? `?${query.toString()}` : ''}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch products: HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.products || [];
  }

  /**
   * Fetch a single product by ID or SKU
   */
  static async fetchProductById(id: string): Promise<Product | null> {
    const res = await fetch(`/api/v1/products/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Failed to fetch product: HTTP ${res.status}`);
    const data = await res.json();
    return data.product || null;
  }

  /**
   * Create or update a product via domain API (persisting to PostgreSQL)
   */
  static async saveProduct(product: Partial<Product>, isEdit: boolean = false): Promise<Product> {
    const headers = getAuthHeaders();
    let res: Response;

    if (isEdit && product.id) {
      res = await fetch(`/api/v1/products/${encodeURIComponent(product.id)}`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify(product)
      });
    } else {
      res = await fetch('/api/v1/products', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(product)
      });
    }

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to save product: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.product;
  }

  /**
   * Delete a product via domain API
   */
  static async deleteProduct(id: string): Promise<boolean> {
    const res = await fetch(`/api/v1/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include'
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to delete product: HTTP ${res.status}`);
    }

    return true;
  }

  /**
   * Fetch categories from API-first endpoint
   */
  static async fetchCategories(): Promise<Category[]> {
    const res = await fetch('/api/v1/categories', {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    if (!res.ok) throw new Error(`Failed to fetch categories: HTTP ${res.status}`);
    const data = await res.json();
    return data.categories || [];
  }

  /**
   * Save (create or update) category
   */
  static async saveCategory(category: Partial<Category>, isEdit: boolean = false): Promise<Category> {
    const headers = getAuthHeaders();
    let res: Response;

    if (isEdit && category.id) {
      res = await fetch(`/api/v1/categories/${encodeURIComponent(category.id)}`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify(category)
      });
    } else {
      res = await fetch('/api/v1/categories', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(category)
      });
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to save category: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.category;
  }

  /**
   * Delete category
   */
  static async deleteCategory(id: string): Promise<boolean> {
    const res = await fetch(`/api/v1/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include'
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete category: HTTP ${res.status}`);
    }

    return true;
  }
}
