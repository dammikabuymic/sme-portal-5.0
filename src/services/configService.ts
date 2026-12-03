import { Config } from '../types';
import { getAuthHeaders } from './catalogService';

export interface SystemConfigItem {
  config_key: string;
  config_value: string;
  last_updated?: string;
}

export class ConfigService {
  /**
   * Fetch store configuration from API
   */
  static async fetchStoreConfig(): Promise<{ config: Config; systemConfiguration: SystemConfigItem[] }> {
    const res = await fetch('/api/v1/config', {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include'
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch store configuration: HTTP ${res.status}`);
    }

    const data = await res.json();
    return {
      config: data.config,
      systemConfiguration: data.systemConfiguration || []
    };
  }

  /**
   * Save store configuration to PostgreSQL
   */
  static async saveStoreConfig(config: Partial<Config>): Promise<Config> {
    const res = await fetch('/api/v1/config', {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(config)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to save store configuration: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.config;
  }

  /**
   * Granular save of section visibility
   */
  static async saveSectionVisibility(page: string, key: string, enabled: boolean): Promise<any> {
    const res = await fetch('/api/v1/config/sections', {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ page, key, enabled })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update section visibility: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.pageSections;
  }

  /**
   * Save complete pageSections object (including per-viewport visibility and productGridColumns)
   */
  static async savePageSections(pageSections: Config['pageSections']): Promise<any> {
    const res = await fetch('/api/v1/config/sections', {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ pageSections })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update page sections configuration: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.pageSections;
  }

  /**
   * Fetch system configuration table key-value pairs
   */
  static async fetchSystemConfig(): Promise<SystemConfigItem[]> {
    const res = await fetch('/api/v1/config/system', {
      method: 'GET',
      headers: getAuthHeaders()
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch system configuration: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.systemConfiguration || [];
  }

  /**
   * Set a system configuration key-value pair
   */
  static async setSystemConfigKey(key: string, value: string): Promise<SystemConfigItem[]> {
    const res = await fetch('/api/v1/config/system', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ key, value })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to save system configuration: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.systemConfiguration || [];
  }
}
