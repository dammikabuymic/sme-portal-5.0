import { useState, useEffect } from 'react';
import { CentralManagementProps } from './types';
import { getPortalAuthHeaders } from '../../../../utils/superAdminAuthHeaders';

export function useCentralState({ db, onSaveDb, triggerStatus }: CentralManagementProps) {
  const [centralUrl, setCentralUrl] = useState(db.config?.centralConfig?.centralUrl || '');
  const [heartbeatInterval, setHeartbeatInterval] = useState(db.config?.centralConfig?.heartbeatIntervalMinutes || 15);
  const [autoSyncFeatures, setAutoSyncFeatures] = useState(db.config?.centralConfig?.autoSyncFeatures ?? true);
  const [autoSyncSchema, setAutoSyncSchema] = useState(db.config?.centralConfig?.autoSyncSchema ?? true);
  const [telemetrySharing, setTelemetrySharing] = useState(db.config?.centralConfig?.telemetrySharing ?? true);
  const [updateChannel, setUpdateChannel] = useState<'stable' | 'beta' | 'enterprise'>(db.config?.centralConfig?.updateChannel || 'enterprise');

  const [isConnected, setIsConnected] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(new Date().toLocaleTimeString());
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isSyncingFeatures, setIsSyncingFeatures] = useState(false);
  const [isSyncingDb, setIsSyncingDb] = useState(false);
  const [isDeployingUpdate, setIsDeployingUpdate] = useState(false);
  const [merchantNoticeText, setMerchantNoticeText] = useState('');

  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    `[${new Date().toLocaleTimeString()}] Central Management Client initialised.`,
    ...(centralUrl ? [`[${new Date().toLocaleTimeString()}] Central server endpoint: ${centralUrl}`] : [])
  ]);

  const [dbMetrics, setDbMetrics] = useState<any>({
    useNeon: true,
    schemaVersion: '',
    tablesCount: 18,
    productsCount: db.products?.length || 0,
    categoriesCount: db.categories?.length || 0,
    ordersCount: db.orders?.length || 0,
    customersCount: db.customers?.length || 0,
    staffCount: db.staff?.length || 0
  });

  const [featureFlags, setFeatureFlags] = useState<any[]>(db.config?.featureFlags || []);
  const [activeTabSection, setActiveTabSection] = useState<'vendors' | 'connection' | 'features' | 'database' | 'updates'>('vendors');

  const appendLog = (msg: string) => {
    setTerminalLogs(prev => [...prev.slice(-40), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const fetchCentralStatus = async () => {
    try {
      const res = await fetch('/api/v1/central/status', {
        headers: getPortalAuthHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsConnected(data.connected);
        if (data.config) {
          setCentralUrl(data.config.centralUrl || '');
          setHeartbeatInterval(data.config.heartbeatIntervalMinutes || 15);
          setAutoSyncFeatures(data.config.autoSyncFeatures ?? true);
          setAutoSyncSchema(data.config.autoSyncSchema ?? true);
          setTelemetrySharing(data.config.telemetrySharing ?? true);
          setUpdateChannel(data.config.updateChannel || 'enterprise');
          if (data.config.lastSyncTimestamp) {
            setLastSyncTime(new Date(data.config.lastSyncTimestamp).toLocaleTimeString());
          }
        }
        if (data.dbMetrics) setDbMetrics(data.dbMetrics);
        if (Array.isArray(data.featureFlags)) setFeatureFlags(data.featureFlags);
      } else {
        appendLog(`Central status error (${res.status}): ${data?.error || 'Unauthorized'}`);
      }
    } catch (err: any) {
      appendLog(`Central status fetch notice: ${err.message}`);
    }
  };

  useEffect(() => {
    fetchCentralStatus();
  }, []);

  const handleConnectCentral = async () => {
    try {
      setIsConnecting(true);
      appendLog(`Initiating TLS 1.3 handshake with ${centralUrl || 'default central node'}...`);
      const res = await fetch('/api/v1/central/connect', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ centralUrl })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsConnected(true);
        setLastSyncTime(new Date().toLocaleTimeString());
        if (data.config && onSaveDb) {
          onSaveDb({
            ...db,
            config: {
              ...db.config,
              centralConfig: data.config
            }
          });
        }
        appendLog('Handshake successful. Central Node authenticated.');
        triggerStatus('Connected to Central HQ Server successfully', 'success');
      } else {
        appendLog(`Handshake failed: ${data.error || res.status}`);
        triggerStatus(`Connection failed: ${data.error || res.status}`, 'error');
      }
    } catch (err: any) {
      appendLog(`Handshake error: ${err.message}`);
      triggerStatus(`Handshake Error: ${err.message}`, 'error');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSaveCentralConfig = async () => {
    try {
      setIsSavingConfig(true);
      const res = await fetch('/api/v1/central/config', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          centralUrl,
          heartbeatIntervalMinutes: heartbeatInterval,
          autoSyncFeatures,
          autoSyncSchema,
          telemetrySharing,
          updateChannel
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLastSyncTime(new Date().toLocaleTimeString());
        if (data.config && onSaveDb) {
          onSaveDb({
            ...db,
            config: { ...db.config, centralConfig: data.config }
          });
        }
        appendLog('Saved Central Management settings to authoritative store.');
        triggerStatus('Central Management settings saved.', 'success');
      } else {
        triggerStatus(data?.error || 'Failed to save Central configuration.', 'error');
      }
    } catch (err: any) {
      triggerStatus(`Save config failed: ${err.message}`, 'error');
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleSyncFeatures = async () => {
    try {
      setIsSyncingFeatures(true);
      appendLog('Synchronizing remote feature flag matrix...');
      const res = await fetch('/api/v1/central/sync-features', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (Array.isArray(data.featureFlags)) {
          setFeatureFlags(data.featureFlags);
          if (onSaveDb) {
            onSaveDb({
              ...db,
              config: { ...db.config, featureFlags: data.featureFlags }
            });
          }
        }
        setLastSyncTime(new Date().toLocaleTimeString());
        appendLog(`Synchronized ${data.totalFlagsSynced ?? 0} feature flags (${data.activeFlagsCount ?? 0} active).`);
        triggerStatus(data.message || 'Feature matrix synchronized.', 'success');
      } else {
        triggerStatus(data?.error || 'Feature sync failed.', 'error');
      }
    } catch (err: any) {
      triggerStatus(`Feature sync error: ${err.message}`, 'error');
    } finally {
      setIsSyncingFeatures(false);
    }
  };

  const handleToggleFeatureFlag = async (featureKey: string, enabled: boolean) => {
    try {
      setIsSyncingFeatures(true);
      const res = await fetch(`/api/admin/features/${encodeURIComponent(featureKey)}`, {
        method: 'PUT',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ enabled, updatedBy: 'SuperAdmin' })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        triggerStatus(data?.error || 'Feature toggle rejected.', 'error');
        return;
      }
      if (Array.isArray(data.allFlags)) {
        setFeatureFlags(data.allFlags);
        if (onSaveDb) {
          onSaveDb({
            ...db,
            config: { ...db.config, featureFlags: data.allFlags }
          });
        }
      }
      appendLog(`Feature '${featureKey}' set to ${enabled ? 'ENABLED' : 'DISABLED'}.`);
      triggerStatus(data.message || `Updated '${featureKey}'`, 'success');
    } catch (err: any) {
      triggerStatus(`Toggle error: ${err.message}`, 'error');
    } finally {
      setIsSyncingFeatures(false);
    }
  };

  const handleSyncDatabase = async () => {
    try {
      setIsSyncingDb(true);
      appendLog('Running PostgreSQL schema verification & index ANALYZE...');
      const res = await fetch('/api/v1/central/sync-db', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (Array.isArray(data.syncLogs)) {
          data.syncLogs.forEach((l: string) => setTerminalLogs(prev => [...prev.slice(-40), l]));
        }
        setLastSyncTime(new Date().toLocaleTimeString());
        await fetchCentralStatus();
        triggerStatus(data.message || 'Database schema verified & optimized.', 'success');
      } else {
        triggerStatus(data?.error || 'Database sync failed.', 'error');
      }
    } catch (err: any) {
      triggerStatus(`Database sync error: ${err.message}`, 'error');
    } finally {
      setIsSyncingDb(false);
    }
  };

  const handleDeployUpdate = async () => {
    try {
      setIsDeployingUpdate(true);
      appendLog(`Saving update channel '${updateChannel}' and deploying core update...`);
      await fetch('/api/v1/central/config', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ updateChannel })
      });
      const res = await fetch('/api/v1/central/apply-update', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ updateChannel })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (Array.isArray(data.updateLogs)) {
          data.updateLogs.forEach((l: string) => setTerminalLogs(prev => [...prev.slice(-40), l]));
        }
        setLastSyncTime(new Date().toLocaleTimeString());
        triggerStatus(data.message || 'Core update applied successfully.', 'success');
      } else {
        triggerStatus(data?.error || 'Core update deployment failed.', 'error');
      }
    } catch (err: any) {
      triggerStatus(`Update deploy error: ${err.message}`, 'error');
    } finally {
      setIsDeployingUpdate(false);
    }
  };

  return {
    centralUrl, setCentralUrl,
    heartbeatInterval, setHeartbeatInterval,
    autoSyncFeatures, setAutoSyncFeatures,
    autoSyncSchema, setAutoSyncSchema,
    telemetrySharing, setTelemetrySharing,
    updateChannel, setUpdateChannel,
    isConnected, setIsConnected,
    lastSyncTime, setLastSyncTime,
    isConnecting, setIsConnecting,
    isSavingConfig,
    isSyncingFeatures, setIsSyncingFeatures,
    isSyncingDb, setIsSyncingDb,
    isDeployingUpdate, setIsDeployingUpdate,
    merchantNoticeText, setMerchantNoticeText,
    terminalLogs, setTerminalLogs,
    dbMetrics, setDbMetrics,
    featureFlags, setFeatureFlags,
    activeTabSection, setActiveTabSection,
    appendLog,
    fetchCentralStatus,
    handleConnectCentral,
    handleSaveCentralConfig,
    handleSyncFeatures,
    handleToggleFeatureFlag,
    handleSyncDatabase,
    handleDeployUpdate
  };
}
