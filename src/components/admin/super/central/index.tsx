import React from 'react';
import { CentralManagementProps } from './types';
import { useCentralState } from './useCentralState';
import { CentralHeader } from './components/CentralHeader';
import { CentralVendorsSection } from './components/CentralVendorsSection';
import { CentralConnectionSection } from './components/CentralConnectionSection';
import { CentralFeaturesSection } from './components/CentralFeaturesSection';
import { CentralDatabaseSection } from './components/CentralDatabaseSection';
import { CentralUpdatesSection } from './components/CentralUpdatesSection';
import { CentralTerminal } from './components/CentralTerminal';

export default function CentralManagement(props: CentralManagementProps) {
  const state = useCentralState(props);

  return (
    <div className="space-y-6 pb-12">
      <CentralHeader
        activeTabSection={state.activeTabSection}
        setActiveTabSection={state.setActiveTabSection}
        isConnected={state.isConnected}
        lastSyncTime={state.lastSyncTime}
        onRefresh={state.fetchCentralStatus}
      />

      {state.activeTabSection === 'vendors' && (
        <CentralVendorsSection
          onOpenOnboardingMaintenance={props.onOpenOnboardingMaintenance}
          triggerStatus={props.triggerStatus}
        />
      )}

      {state.activeTabSection === 'connection' && (
        <CentralConnectionSection
          centralUrl={state.centralUrl}
          setCentralUrl={state.setCentralUrl}
          heartbeatInterval={state.heartbeatInterval}
          setHeartbeatInterval={state.setHeartbeatInterval}
          autoSyncFeatures={state.autoSyncFeatures}
          setAutoSyncFeatures={state.setAutoSyncFeatures}
          autoSyncSchema={state.autoSyncSchema}
          setAutoSyncSchema={state.setAutoSyncSchema}
          telemetrySharing={state.telemetrySharing}
          setTelemetrySharing={state.setTelemetrySharing}
          onConnect={state.handleConnectCentral}
          onSaveConfig={state.handleSaveCentralConfig}
          isConnecting={state.isConnecting}
          isSavingConfig={state.isSavingConfig}
        />
      )}

      {state.activeTabSection === 'features' && (
        <CentralFeaturesSection
          featureFlags={state.featureFlags}
          isSyncing={state.isSyncingFeatures}
          onSyncFeatures={state.handleSyncFeatures}
          onToggleFlag={state.handleToggleFeatureFlag}
        />
      )}

      {state.activeTabSection === 'database' && (
        <CentralDatabaseSection
          dbMetrics={state.dbMetrics}
          isSyncingDb={state.isSyncingDb}
          onSyncDb={state.handleSyncDatabase}
        />
      )}

      {state.activeTabSection === 'updates' && (
        <CentralUpdatesSection
          updateChannel={state.updateChannel}
          setUpdateChannel={state.setUpdateChannel}
          isDeploying={state.isDeployingUpdate}
          onDeployUpdate={state.handleDeployUpdate}
        />
      )}

      <CentralTerminal logs={state.terminalLogs} />
    </div>
  );
}
