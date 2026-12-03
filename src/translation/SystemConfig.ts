import { CsrlmpConfigResponse } from './TranslationTypes';

export class SystemConfig {
  /**
   * Get the local server fallback URL
   */
  public static getLocalBaseUrl(): string {
    const isServer = typeof window === 'undefined';
    if (isServer) {
      const port = process.env.PORT || 3000;
      return `http://127.0.0.1:${port}`;
    }
    return typeof window !== 'undefined' && window.location?.origin 
      ? window.location.origin 
      : 'http://127.0.0.1:3000';
  }

  private static getClientMetaEnv(): Record<string, string | undefined> | undefined {
    try {
      // Prevent esbuild empty-import-meta warning during Node CJS bundling
      const evalEnv = (0, eval)('typeof import.meta !== "undefined" ? import.meta.env : undefined');
      return evalEnv;
    } catch {
      return undefined;
    }
  }

  /**
   * Get server base URL for Central Translation Service (CTS)
   */
  public static getCtsBaseUrl(): string {
    let url = '';
    const isServer = typeof window === 'undefined';
    if (isServer) {
      url = process.env.CTS_URL || process.env.CSRLMP_SERVER_URL || '';
    } else {
      const metaEnv = this.getClientMetaEnv();
      if (metaEnv && metaEnv.VITE_CTS_URL) {
        url = metaEnv.VITE_CTS_URL;
      } else if (metaEnv && metaEnv.VITE_CSRLMP_SERVER_URL) {
        url = metaEnv.VITE_CSRLMP_SERVER_URL;
      }
    }

    if (url) {
      url = url.trim();
      if (!/^https?:\/\//i.test(url)) {
        if (url.startsWith('localhost') || url.startsWith('127.0.0.1')) {
          url = 'http://' + url;
        } else {
          url = 'https://' + url;
        }
      }
      return url;
    }

    return this.getLocalBaseUrl();
  }

  /**
   * Get server base URL for Central Security Registration Licensing Management Platform (CSRLMP)
   */
  public static getCsrlmpBaseUrl(): string {
    let url = '';
    const isServer = typeof window === 'undefined';
    if (isServer) {
      url = process.env.CSRLMP_SERVER_URL || process.env.CTS_URL || '';
    } else {
      const metaEnv = this.getClientMetaEnv();
      if (metaEnv && metaEnv.VITE_CSRLMP_SERVER_URL) {
        url = metaEnv.VITE_CSRLMP_SERVER_URL;
      } else if (metaEnv && metaEnv.VITE_CTS_URL) {
        url = metaEnv.VITE_CTS_URL;
      }
    }

    if (url) {
      url = url.trim();
      if (!/^https?:\/\//i.test(url)) {
        if (url.startsWith('localhost') || url.startsWith('127.0.0.1')) {
          url = 'http://' + url;
        } else {
          url = 'https://' + url;
        }
      }
      return url;
    }

    return this.getLocalBaseUrl();
  }

  /**
   * Level 3 Local Database configuration lookup with Level 1 fallback
   */
  public static get(db: any, key: string, defaultValue: string): string {
    if (db && Array.isArray(db.systemConfiguration)) {
      const found = db.systemConfiguration.find((item: any) => item.config_key === key);
      if (found && found.config_value !== undefined && found.config_value !== null) {
        return found.config_value;
      }
    }

    // Level 1 Fallback (Build-Time env variables or process env)
    if (typeof process !== 'undefined' && process.env) {
      if (process.env[key] !== undefined) {
        return process.env[key]!;
      }
    }

    return defaultValue;
  }

  public static getBoolean(db: any, key: string, defaultValue: boolean): boolean {
    const val = this.get(db, key, String(defaultValue));
    return val === 'true';
  }

  public static getNumber(db: any, key: string, defaultValue: number): number {
    const val = this.get(db, key, String(defaultValue));
    const parsed = Number(val);
    return isNaN(parsed) ? defaultValue : parsed;
  }

  /**
   * Sync configuration from Central CSRLMP (Level 2 → Level 3)
   */
  public static async syncFromCsrlmp(db: any, saveDbCallback: () => void = () => {}): Promise<boolean> {
    const configuredUrl = this.getCsrlmpBaseUrl();
    const localUrl = this.getLocalBaseUrl();
    const endpointsToTry = [configuredUrl];
    if (configuredUrl !== localUrl) {
      endpointsToTry.push(localUrl);
    }

    for (let i = 0; i < endpointsToTry.length; i++) {
      const baseUrl = endpointsToTry[i];
      try {
        const response = await fetch(`${baseUrl}/api/v1/csrlmp/config`, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
          signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(3000) : undefined
        });

        if (!response.ok) {
          if (i === 0 && endpointsToTry.length > 1) {
            continue;
          }
          break;
        }

        const config: CsrlmpConfigResponse = await response.json();

        // Map downloaded JSON structure into Level 3 Local Database (system_configuration)
        if (!db.systemConfiguration) {
          db.systemConfiguration = [];
        }

        const updatedKeys: Record<string, string> = {
          CTS_ENABLED: String(config.configuration?.translation?.enabled ?? true),
          CTS_TIMEOUT: String(config.configuration?.translation?.timeout ?? 2000),
          CTS_SYNC_INTERVAL: String(config.configuration?.translation?.syncInterval ?? 86400),
          CTS_RETRY_COUNT: String(config.configuration?.translation?.retryCount ?? 2),
          CTS_API_VERSION: String(config.configuration?.translation?.apiVersion ?? 'v1'),
          CTS_ENDPOINT: String(config.configuration?.translation?.endpoint ?? '/api/v1/translation'),
          FEATURE_TRANSLATION: String(config.features?.translation ?? true),
          FEATURE_SEO: String(config.features?.seo ?? false),
          FEATURE_AI_ASSISTANT: String(config.features?.aiAssistant ?? false),
        };

        const now = new Date().toISOString();

        // Upsert into local systemConfiguration cache
        for (const [key, val] of Object.entries(updatedKeys)) {
          const existingIdx = db.systemConfiguration.findIndex((item: any) => item.config_key === key);
          if (existingIdx >= 0) {
            db.systemConfiguration[existingIdx] = {
              ...db.systemConfiguration[existingIdx],
              config_value: val,
              last_updated: now,
            };
          } else {
            db.systemConfiguration.push({
              config_key: key,
              config_value: val,
              last_updated: now,
            });
          }
        }

        saveDbCallback();
        return true;
      } catch (err: any) {
        if (i === 0 && endpointsToTry.length > 1) {
          // Failover to local
          continue;
        }
      }
    }

    console.log('[SystemConfig] Operating with local cached system configuration.');
    return false;
  }

  /**
   * Helper to identify if an error is due to network/DNS/SSL/offline conditions.
   */
  public static isNetworkOrDnsError(err: any): boolean {
    if (!err) return false;
    const msg = String(err.message || err).toLowerCase();
    const causeMsg = err.cause ? String(err.cause.message || err.cause).toLowerCase() : '';
    const code = String(err.code || (err.cause && err.cause.code) || '').toLowerCase();
    
    return (
      msg.includes('enotfound') ||
      msg.includes('econnrefused') ||
      msg.includes('ehostunreach') ||
      msg.includes('enetunreach') ||
      msg.includes('etimeout') ||
      msg.includes('fetch failed') ||
      msg.includes('certificate') ||
      msg.includes('cert') ||
      msg.includes('abort') ||
      causeMsg.includes('enotfound') ||
      causeMsg.includes('econnrefused') ||
      causeMsg.includes('ehostunreach') ||
      causeMsg.includes('enetunreach') ||
      causeMsg.includes('etimeout') ||
      causeMsg.includes('fetch failed') ||
      causeMsg.includes('certificate') ||
      causeMsg.includes('cert') ||
      code.includes('cert') ||
      code.includes('depth_zero_self_signed_cert') ||
      code.includes('enotfound') ||
      code.includes('econnrefused')
    );
  }
}
