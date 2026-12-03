export interface CentralConfig {
  centralUrl: string;
  connected: boolean;
  lastSyncTimestamp: string | null;
  heartbeatIntervalMinutes: number;
  autoSyncFeatures: boolean;
  autoSyncSchema: boolean;
  telemetrySharing: boolean;
  updateChannel: 'stable' | 'beta' | 'enterprise';
  serverSignature: string;
  licenseKey: string;
  tier: string;
  maintenanceMode: boolean;
}

export const DEFAULT_CENTRAL_CONFIG: CentralConfig = {
  centralUrl: '',
  connected: false,
  lastSyncTimestamp: null,
  heartbeatIntervalMinutes: 15,
  autoSyncFeatures: true,
  autoSyncSchema: true,
  telemetrySharing: false,
  updateChannel: 'stable',
  serverSignature: '',
  licenseKey: '',
  tier: 'free_trial',
  maintenanceMode: false
};

export const getCentralConfig = (db: any): CentralConfig => {
  return {
    ...DEFAULT_CENTRAL_CONFIG,
    ...(db.config?.centralConfig || {}),
    tier: db.config?.tier || (process.env.STORE_PLAN ? String(process.env.STORE_PLAN) : DEFAULT_CENTRAL_CONFIG.tier),
    licenseKey: db.config?.licenseKey || DEFAULT_CENTRAL_CONFIG.licenseKey
  };
};
