interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const appCache = new Map<string, CacheEntry<any>>();

export function getAppCache<T>(key: string): T | null {
  const entry = appCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    appCache.delete(key);
    return null;
  }
  return entry.value;
}

export function setAppCache<T>(key: string, value: T, ttlMs: number = 30000): void {
  if (appCache.size > 500) {
    const firstKey = appCache.keys().next().value;
    if (firstKey) appCache.delete(firstKey);
  }
  appCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function invalidateAppCache(keyPrefix?: string): void {
  if (!keyPrefix) {
    appCache.clear();
    return;
  }
  for (const k of appCache.keys()) {
    if (k.startsWith(keyPrefix)) {
      appCache.delete(k);
    }
  }
}
