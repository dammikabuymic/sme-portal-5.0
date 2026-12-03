import { Config, Order, Product, ViewportKey } from '../types';
import {
  isHomeSectionVisibleAnywhere,
  isHomeSectionVisibleOnViewport
} from './storefrontLayoutConfig';

export type RecentOrdersPopupSource = 'random' | 'actual';

export interface RecentOrderHighlight {
  productId: string;
  productName?: any;
  customerDisplayName: string;
  location: string;
  createdAt?: string;
}

export function isRecentOrdersPopupEnabled(
  config?: Partial<Config> | null,
  viewport?: ViewportKey
): boolean {
  if (viewport) {
    return isHomeSectionVisibleOnViewport(config, 'recentOrdersPopup', viewport);
  }
  return isHomeSectionVisibleAnywhere(config, 'recentOrdersPopup');
}

export function getRecentOrdersPopupSource(config?: Partial<Config> | null): RecentOrdersPopupSource {
  return config?.recentOrdersPopupSource === 'actual' ? 'actual' : 'random';
}

/**
 * Formats a raw customer name into a privacy-safe format (e.g. "Thilini Alwis" -> "Thilini A.")
 */
export function formatOrderCustomerDisplayName(fullName?: string): string {
  if (!fullName || typeof fullName !== 'string') return 'Customer';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Customer';
  if (parts.length === 1) return parts[0];
  const firstName = parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${firstName} ${lastInitial}.`;
}

/**
 * Extracts only the city or district from an order without exposing full street address PII.
 */
export function extractOrderCity(order: Pick<Order, 'district' | 'shippingAddress'>): string {
  if (order.district && order.district !== 'Islandwide Flat-Rate' && order.district !== 'Default') {
    return order.district;
  }
  if (order.shippingAddress) {
    const segments = order.shippingAddress
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (segments.length > 0) {
      return segments[segments.length - 1];
    }
  }
  return 'Sri Lanka';
}

/**
 * Calculates human-readable elapsed time from an ISO timestamp.
 */
export function formatOrderElapsedTime(createdAt?: string): string {
  if (!createdAt) return 'Recently';
  const orderTime = new Date(createdAt).getTime();
  if (isNaN(orderTime)) return 'Recently';

  const diffSecs = Math.max(1, Math.floor((Date.now() - orderTime) / 1000));
  if (diffSecs < 120) return 'Just now';
  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return `${Math.floor(diffDays / 7)}w ago`;
}

/**
 * Builds privacy-sanitized recent order highlights from persisted store orders.
 */
export function buildSanitizedRecentOrderHighlights(orders: Order[] | undefined, limit = 12): RecentOrderHighlight[] {
  if (!Array.isArray(orders) || orders.length === 0) return [];
  return orders
    .filter((o): o is Order => Boolean(o && Array.isArray(o.items) && o.items.length > 0 && o.status !== 'cancelled'))
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, limit)
    .map((order) => {
      const firstItem = order.items[0];
      return {
        productId: firstItem.productId,
        productName: firstItem.name,
        customerDisplayName: formatOrderCustomerDisplayName(order.customerName),
        location: extractOrderCity(order),
        createdAt: order.createdAt
      };
    });
}

/**
 * Fisher-Yates shuffle returning a new array for client-side random catalog display.
 */
export function shuffleItemsDeterministically<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const RANDOM_ORDER_BUYERS = [
  'Nadeesha P.',
  'Kasun R.',
  'Dilani S.',
  'Malith K.',
  'Ruwan W.',
  'Ayesha F.',
  'Tharindu M.',
  'Sanduni G.'
];

const RANDOM_ORDER_CITIES = [
  'Colombo',
  'Kandy',
  'Galle',
  'Negombo',
  'Gampaha',
  'Kurunegala',
  'Matara',
  'Kegalle'
];

const RANDOM_ORDER_TIMESTAMPS = [
  '3m ago',
  '9m ago',
  '14m ago',
  '22m ago',
  '31m ago',
  '45m ago',
  '1h ago',
  '2h ago'
];

export interface RandomOrderPopupMeta {
  product: Product;
  customerDisplayName: string;
  location: string;
  timeLabel: string;
}

export function buildRandomOrderPopupEntry(product: Product, index: number): RandomOrderPopupMeta {
  return {
    product,
    customerDisplayName: RANDOM_ORDER_BUYERS[index % RANDOM_ORDER_BUYERS.length],
    location: RANDOM_ORDER_CITIES[(index * 3 + 1) % RANDOM_ORDER_CITIES.length],
    timeLabel: RANDOM_ORDER_TIMESTAMPS[index % RANDOM_ORDER_TIMESTAMPS.length]
  };
}
