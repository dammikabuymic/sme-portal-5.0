import { StoreDatabase } from '../../../types';

export interface OverviewTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  setActiveTab: (tab: any) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  triggerCentralUpgrade: () => void;
  revertToDemoLimits: () => void;
  setUserManagementSubTab?: (subTab: 'staff' | 'customers') => void;
  setConfigSubTab?: (subTab: 'banks' | 'couriers' | 'pickups' | 'districts' | 'general' | 'variants' | 'limits' | 'data_integrity' | 'audit_matrix') => void;
}
