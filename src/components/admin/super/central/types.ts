import { StoreDatabase } from '../../../../types';

export interface CentralManagementProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
  setCentralLimits: (limits: any) => void;
  onOpenOnboardingMaintenance?: (tenantId?: string) => void;
}
