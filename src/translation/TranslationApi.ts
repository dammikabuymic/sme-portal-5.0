import { TranslationMemoryItem } from './TranslationTypes';
import { SystemConfig } from './SystemConfig';

export class TranslationApi {
  private static getBaseUrl(db?: any): string {
    return SystemConfig.getCtsBaseUrl();
  }

  private static getLocalBaseUrl(): string {
    return SystemConfig.getLocalBaseUrl();
  }

  private static getTimeout(db?: any): number {
    return SystemConfig.getNumber(db, 'CTS_TIMEOUT', 2000);
  }

  private static getApiVersion(db?: any): string {
    return SystemConfig.get(db, 'CTS_API_VERSION', 'v1');
  }

  /**
   * Helper to perform fetch with a timeout
   */
  private static async fetchWithTimeout(
    url: string,
    options: RequestInit,
    timeoutMs: number
  ): Promise<Response> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(id);
      return response;
    } catch (err) {
      clearTimeout(id);
      throw err;
    }
  }

  /**
   * Helper to perform fetch with retries and local fallback
   */
  private static async fetchWithRetry(
    url: string,
    options: RequestInit,
    db?: any,
    retries?: number
  ): Promise<Response> {
    const finalRetries = retries !== undefined ? retries : SystemConfig.getNumber(db, 'CTS_RETRY_COUNT', 1);
    const timeout = this.getTimeout(db);
    const baseUrl = this.getBaseUrl(db);
    const localBaseUrl = this.getLocalBaseUrl();
    let lastError: any = null;

    // Try primary URL
    for (let attempt = 0; attempt <= finalRetries; attempt++) {
      try {
        const response = await this.fetchWithTimeout(url, options, timeout);
        if (response.ok) {
          return response;
        }
        if (response.status >= 400) {
          // If remote returned 4xx or 5xx, break to attempt local fallback
          lastError = new Error(`HTTP error ${response.status}`);
          break;
        }
      } catch (err: any) {
        lastError = err;
        if (SystemConfig.isNetworkOrDnsError(err)) {
          // Break immediately to attempt local fallback
          break;
        }
        if (attempt === finalRetries) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }

    // Failover to local CTS service if remote baseUrl was used
    if (baseUrl !== localBaseUrl && url.startsWith(baseUrl)) {
      const localUrl = url.replace(baseUrl, localBaseUrl);
      try {
        const localResponse = await this.fetchWithTimeout(localUrl, options, timeout);
        if (localResponse.ok) {
          console.log('[CTS API Client] Remote CTS endpoint unavailable. Falling back seamlessly to local CTS service.');
          return localResponse;
        }
      } catch (localErr) {
        lastError = localErr;
      }
    }

    throw lastError || new Error('Request failed after retries');
  }

  /**
   * Check health of Central Translation Service (CTS)
   */
  public static async healthCheck(db?: any): Promise<boolean> {
    const baseUrl = this.getBaseUrl(db);
    const localBaseUrl = this.getLocalBaseUrl();
    const version = this.getApiVersion(db);

    const urlsToTry = [`${baseUrl}/api/${version}/translation/health`];
    if (baseUrl !== localBaseUrl) {
      urlsToTry.push(`${localBaseUrl}/api/${version}/translation/health`);
    }

    for (const url of urlsToTry) {
      try {
        const response = await this.fetchWithTimeout(url, { method: 'GET' }, this.getTimeout(db));
        if (response.ok) {
          const data = await response.json();
          if (data.status === 'ok') {
            return true;
          }
        }
      } catch {
        continue;
      }
    }

    return false;
  }

  /**
   * Lookup translation from CTS
   */
  public static async lookupTranslation(
    text: string,
    fromLang: string,
    toLang: string,
    db?: any
  ): Promise<{ found: boolean; translatedText?: string; confidence?: number; version?: number } | null> {
    try {
      const baseUrl = this.getBaseUrl(db);
      const version = this.getApiVersion(db);
      const url = `${baseUrl}/api/${version}/translation/lookup`;

      const response = await this.fetchWithRetry(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          text,
          from: fromLang,
          to: toLang,
        }),
      }, db);

      if (response.ok) {
        const data = await response.json();
        return {
          found: !!data.found,
          translatedText: data.translatedText,
          confidence: data.confidence || 0.95,
          version: data.version || 1,
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Submit new translation suggestion to CTS for review
   */
  public static async submitTranslation(
    text: string,
    translatedText: string,
    fromLang: string,
    toLang: string,
    source: string,
    confidence: number,
    db?: any
  ): Promise<boolean> {
    try {
      const baseUrl = this.getBaseUrl(db);
      const version = this.getApiVersion(db);
      const url = `${baseUrl}/api/${version}/translation/submit`;

      const response = await this.fetchWithRetry(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          text,
          translatedText,
          from: fromLang,
          to: toLang,
          source,
          confidence,
        }),
      }, db);

      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Sync translations from central database
   */
  public static async syncTranslations(
    lastSyncTimestamp: string | null,
    localVersion: number,
    db?: any
  ): Promise<{ translations: any[]; currentVersion: number } | null> {
    try {
      const baseUrl = this.getBaseUrl(db);
      const version = this.getApiVersion(db);
      const url = `${baseUrl}/api/${version}/translation/sync?since=${lastSyncTimestamp || ''}&version=${localVersion}`;

      const response = await this.fetchWithRetry(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      }, db);

      if (response.ok) {
        return await response.json();
      }
      return { translations: [], currentVersion: localVersion };
    } catch {
      console.log('[CTS API Client] Central Translation Service is in offline mode. Operating with local translation cache.');
      return { translations: [], currentVersion: localVersion };
    }
  }
}
