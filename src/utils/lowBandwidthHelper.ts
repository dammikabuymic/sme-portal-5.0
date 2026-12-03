/**
 * Low-Bandwidth & Data-Saver Utility Module
 * Specifically engineered for SMEs operating in remote/rural areas with limited or intermittent connectivity.
 */

export type NetworkQuality = 'online_fast' | 'online_slow' | 'offline';
import { generateQueueId, generateAuditLogId } from './idGenerator';

export interface OfflineAction {
  id: string;
  type: 'PLACE_ORDER' | 'UPDATE_STOCK' | 'UPDATE_ORDER_STATUS' | 'SAVE_CONFIG';
  payload: any;
  timestamp: string;
  status: 'pending' | 'synced' | 'failed';
}

const STORAGE_KEY_BANDWIDTH = 'ceylon_low_bandwidth';
const STORAGE_KEY_OFFLINE_QUEUE = 'ceylon_offline_queue';

/**
 * Get current low-bandwidth / data-saver mode preference
 */
export function getIsLowBandwidthMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const val = localStorage.getItem(STORAGE_KEY_BANDWIDTH);
    if (val !== null) {
      return val === 'true';
    }
    // Auto-detect ultra-slow connection (2g, slow-2g, or explicit save-data flag)
    const conn = (navigator as any).connection;
    if (conn) {
      if (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') {
        return true;
      }
    }
  } catch (e) {
    console.error('Failed to read low bandwidth state:', e);
  }
  return false;
}

/**
 * Set low bandwidth mode preference
 */
export function setIsLowBandwidthMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_BANDWIDTH, String(enabled));
    window.dispatchEvent(new CustomEvent('lowBandwidthChanged', { detail: enabled }));
  } catch (e) {
    console.error('Failed to set low bandwidth state:', e);
  }
}

/**
 * Monitor network quality
 */
export function getNetworkQuality(): NetworkQuality {
  if (typeof window === 'undefined') return 'online_fast';
  if (!navigator.onLine) return 'offline';

  const conn = (navigator as any).connection;
  if (conn) {
    if (conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g' || conn.rtt > 800 || conn.downlink < 0.8) {
      return 'online_slow';
    }
  }
  return 'online_fast';
}

import type React from 'react';
import {
  LOCAL_PRODUCT_PLACEHOLDER_PATH,
  INLINE_PRODUCT_PLACEHOLDER_DATA_URI,
  sanitizeImageUrl
} from './image/imagePlaceholder';

/**
 * Generate responsive and optimized image URLs.
 * In Low-Bandwidth mode: Generates a lightweight SVG inline placeholder (~200 bytes).
 * For Cloudinary assets: Applies auto-format, auto-quality, and responsive width transformations.
 * For Unsplash assets: Applies WebP formatting, quality optimization, and target width/crop.
 */
export function getOptimizedImageUrl(
  originalUrl: string | undefined, 
  itemTitle: string = 'Item',
  isLowBandwidth: boolean = false,
  width: number = 600,
  crop: 'limit' | 'fill' = 'limit'
): string {
  const safeUrl = sanitizeImageUrl(originalUrl);
  if (isLowBandwidth) {
    // Generate lightweight SVG micro data-uri (approx 200 bytes)
    const titleText = (itemTitle ? itemTitle.substring(0, 18) : 'SME Product').replace(/[<>&"']/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <rect width="100%" height="100%" fill="#f1f5f9"/>
      <rect x="20" y="20" width="260" height="260" rx="16" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="2"/>
      <path d="M110 160 L150 110 L190 160 L220 130 L250 170 L50 170 Z" fill="#94a3b8"/>
      <circle cx="100" cy="100" r="18" fill="#cbd5e1"/>
      <text x="150" y="220" font-family="sans-serif" font-size="14" font-weight="bold" fill="#475569" text-anchor="middle">DATA SAVER MODE</text>
      <text x="150" y="242" font-family="sans-serif" font-size="12" fill="#64748b" text-anchor="middle">${titleText}</text>
    </svg>`;

    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  if (!safeUrl) {
    return LOCAL_PRODUCT_PLACEHOLDER_PATH;
  }

  if (
    safeUrl.startsWith('data:') ||
    safeUrl.endsWith('.svg') ||
    safeUrl.includes('/bank_deposit_slips') ||
    safeUrl.includes('/raw/upload/') ||
    safeUrl.toLowerCase().includes('.pdf') ||
    safeUrl.includes('/api/cloudinary/receipt-file')
  ) {
    return safeUrl;
  }

  const targetWidth = Math.max(60, Math.round(width));

  // Cloudinary image transformation (auto-format, auto-quality, responsive box width/crop)
  if (safeUrl.includes('res.cloudinary.com') && safeUrl.includes('/upload/')) {
    const transform = crop === 'fill'
      ? `f_auto,q_auto,w_${targetWidth},h_${targetWidth},c_fill,g_auto`
      : `f_auto,q_auto,w_${targetWidth},c_limit`;
    const [prefix, rest] = safeUrl.split('/upload/');
    const parts = rest.split('/');
    // Strip existing single transform segment if present (before version/public_id)
    if (parts.length > 1 && /(^|,)(f_|q_|w_|h_|c_|g_|dpr_)/.test(parts[0])) {
      parts.shift();
    }
    return `${prefix}/upload/${transform}/${parts.join('/')}`;
  }

  // Unsplash image responsive query parameters
  if (safeUrl.includes('images.unsplash.com')) {
    try {
      const url = new URL(safeUrl);
      url.searchParams.set('auto', 'format');
      url.searchParams.set('fit', 'crop');
      url.searchParams.set('q', '80');
      url.searchParams.set('w', String(targetWidth));
      if (crop === 'fill') {
        url.searchParams.set('h', String(targetWidth));
      } else {
        url.searchParams.delete('h');
      }
      return url.toString();
    } catch {
      return safeUrl;
    }
  }

  return safeUrl;
}

/**
 * Build responsive srcSet string when source URL supports dynamic CDN resizing.
 */
export function getOptimizedSrcSet(
  originalUrl: string | undefined,
  itemTitle: string = 'Item',
  isLowBandwidth: boolean = false,
  widths: number[] = [240, 450, 600],
  crop: 'limit' | 'fill' = 'limit'
): string | undefined {
  if (isLowBandwidth) return undefined;
  const safeUrl = sanitizeImageUrl(originalUrl);
  if (
    !safeUrl ||
    safeUrl.startsWith('data:') ||
    safeUrl.endsWith('.svg') ||
    safeUrl.includes('/bank_deposit_slips') ||
    safeUrl.includes('/raw/upload/') ||
    safeUrl.toLowerCase().includes('.pdf')
  ) {
    return undefined;
  }
  const isResizable =
    (safeUrl.includes('res.cloudinary.com') && safeUrl.includes('/upload/')) ||
    safeUrl.includes('images.unsplash.com');
  if (!isResizable) return undefined;

  return widths
    .map((w) => `${getOptimizedImageUrl(safeUrl, itemTitle, false, w, crop)} ${w}w`)
    .join(', ');
}

/**
 * Loop-safe image error fallback handler for standard <img> tags.
 */
export function handleImageFallbackError(e: React.SyntheticEvent<HTMLImageElement>): void {
  const img = e.currentTarget;
  const stage = img.dataset.fallbackStage || '0';
  img.removeAttribute('srcset');
  img.removeAttribute('sizes');

  if (stage === '0') {
    img.dataset.fallbackStage = '1';
    img.src = LOCAL_PRODUCT_PLACEHOLDER_PATH;
  } else if (stage === '1') {
    img.dataset.fallbackStage = '2';
    img.src = INLINE_PRODUCT_PLACEHOLDER_DATA_URI;
  } else {
    img.dataset.fallbackStage = '3';
    img.onerror = null;
  }
}

/**
 * Offline Action Queue Manager for Remote SME Field Operations
 */
export function getOfflineQueue(): OfflineAction[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_OFFLINE_QUEUE);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function queueOfflineAction(type: OfflineAction['type'], payload: any): OfflineAction {
  const queue = getOfflineQueue();
  const action: OfflineAction = {
    id: generateQueueId(),
    type,
    payload,
    timestamp: new Date().toISOString(),
    status: 'pending'
  };
  queue.push(action);
  try {
    localStorage.setItem(STORAGE_KEY_OFFLINE_QUEUE, JSON.stringify(queue));
    window.dispatchEvent(new CustomEvent('offlineQueueUpdated', { detail: queue }));
  } catch (e) {
    console.error('Failed to persist offline queue action:', e);
  }
  return action;
}

export function clearOfflineQueue(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY_OFFLINE_QUEUE);
    window.dispatchEvent(new CustomEvent('offlineQueueUpdated', { detail: [] }));
  } catch (e) {}
}

/**
 * Flushes offline queue and synchronizes to server
 */
export async function flushOfflineQueue(
  saveDbCallback: (updatedDb: any) => void,
  currentDb: any
): Promise<{ syncedCount: number; errors: number }> {
  const queue = getOfflineQueue();
  if (queue.length === 0) return { syncedCount: 0, errors: 0 };

  let syncedCount = 0;
  let errors = 0;
  let updatedDb = JSON.parse(JSON.stringify(currentDb));

  for (const item of queue) {
    try {
      if (item.type === 'PLACE_ORDER' && item.payload) {
        if (!Array.isArray(updatedDb.orders)) updatedDb.orders = [];
        const exists = updatedDb.orders.some((o: any) => o.id === item.payload.id);
        if (!exists) {
          updatedDb.orders.unshift(item.payload);
        }
        syncedCount++;
      } else if (item.type === 'UPDATE_STOCK' && item.payload) {
        const { productId, newStock } = item.payload;
        const prod = (updatedDb.products || []).find((p: any) => p.id === productId);
        if (prod) {
          prod.stock = newStock;
          syncedCount++;
        }
      } else if (item.type === 'UPDATE_ORDER_STATUS' && item.payload) {
        const { orderId, newStatus } = item.payload;
        const ord = (updatedDb.orders || []).find((o: any) => o.id === orderId);
        if (ord) {
          ord.status = newStatus;
          syncedCount++;
        }
      }
    } catch (err) {
      errors++;
    }
  }

  if (syncedCount > 0) {
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'SME Field Operator (Offline Sync)',
      action: 'Offline Actions Flushed',
      details: `Successfully synchronized ${syncedCount} queued field operations from remote offline cache.`,
      timestamp: new Date().toISOString()
    });
    saveDbCallback(updatedDb);
    clearOfflineQueue();
  }

  return { syncedCount, errors };
}

/**
 * Format SMS / WhatsApp Plaintext Order string for 0KB payload ordering
 */
export function formatPlaintextSmsOrder(order: any, storeTitle: string = 'SME Store'): string {
  if (!order) return '';
  const lines = [
    `📦 *NEW ORDER #${order.id || 'TEMP'}* - ${storeTitle}`,
    `Customer: ${order.customerName || 'N/A'} (${order.phone || 'N/A'})`,
    `Address: ${order.address || 'N/A'}`,
    `----------------------------`,
    `Items:`
  ];

  if (Array.isArray(order.items)) {
    order.items.forEach((item: any, idx: number) => {
      lines.push(`${idx + 1}. ${item.title || item.name} x ${item.quantity || 1} = LKR ${((item.price || 0) * (item.quantity || 1)).toLocaleString()}`);
    });
  }

  lines.push(`----------------------------`);
  lines.push(`Total: LKR ${(order.total || 0).toLocaleString()}`);
  lines.push(`Payment: ${order.paymentMethod || 'COD'}`);
  lines.push(`Status: ${order.status || 'pending'}`);

  return lines.join('\n');
}
